/** Puts text into a chat site's message box so the site's own editor (React, ProseMirror, Quill) notices it. */
import type { Site } from './sites.js';

export type Editable = HTMLTextAreaElement | HTMLInputElement | HTMLElement;

const isVisible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
const isEditable = (el: Element | null): el is Editable =>
  !!el && (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text') || (el as HTMLElement).isContentEditable);

/** The site's composer, else the last focused editable box, else the largest visible one. */
export function findComposer(doc: Document, site: Site | undefined, lastFocused?: Element | null): Editable | undefined {
  for (const sel of site?.composer ?? []) {
    const el = doc.querySelector(sel);
    if (isEditable(el)) return el;
  }
  if (isEditable(lastFocused ?? null) && lastFocused!.isConnected) return lastFocused as Editable;
  const all = [...doc.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""]')].filter(
    (el): el is Editable => isEditable(el) && isVisible(el),
  );
  return all.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
}

/** Inserts at the end of what is already there (a user may have typed a greeting). Returns false if nothing changed. */
export function insertText(el: Editable, text: string): boolean {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    const next = el.value ? `${el.value}\n\n${text}` : text;
    // React tracks the value through the prototype setter; assigning el.value directly is ignored.
    if (setter) setter.call(el, next);
    else el.value = next;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    return el.value === next;
  }
  el.focus();
  const sel = el.ownerDocument.getSelection();
  if (sel) {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const before = el.textContent ?? '';
  const prefix = before.trim() ? '\n\n' : '';
  // Rich editors handle a paste event best (they keep line breaks); execCommand is the fallback.
  const data = new DataTransfer();
  data.setData('text/plain', prefix + text);
  const handled = !el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  if (handled && (el.textContent ?? '') !== before) return true;
  if (el.ownerDocument.execCommand?.('insertText', false, prefix + text) && (el.textContent ?? '') !== before) return true;
  // Last resort: plain DOM, one paragraph per line.
  for (const line of (prefix + text).split('\n')) {
    const p = el.ownerDocument.createElement('p');
    if (line) p.textContent = line;
    else p.append(el.ownerDocument.createElement('br'));
    el.append(p);
  }
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
  return (el.textContent ?? '') !== before;
}

/** The text in a message box (line breaks kept). */
export function readText(el: Editable): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) return el.value;
  // innerText follows the rendered line breaks of <p>/<br> editors; textContent would join paragraphs.
  return (el.innerText || el.textContent || '').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/** Replaces everything in a message box. Returns false if the box did not change. */
export function replaceText(el: Editable, text: string): boolean {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, text);
    else el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    return el.value === text;
  }
  el.focus();
  const doc = el.ownerDocument;
  const selectAll = () => {
    const sel = doc.getSelection();
    if (!sel) return;
    const range = doc.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  };
  const before = el.textContent ?? '';
  const done = () => (el.textContent ?? '').replace(/\s+/g, '') === text.replace(/\s+/g, '');
  // Editors replace the selection on paste; execCommand is the fallback.
  selectAll();
  const data = new DataTransfer();
  data.setData('text/plain', text);
  const handled = !el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  if (handled && done()) return true;
  selectAll();
  if (doc.execCommand?.('insertText', false, text) && done()) return true;
  // Last resort: rebuild the content, one paragraph per line.
  el.replaceChildren(
    ...text.split('\n').map((line) => {
      const p = doc.createElement('p');
      if (line) p.textContent = line;
      else p.append(doc.createElement('br'));
      return p;
    }),
  );
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }));
  return (el.textContent ?? '') !== before || done();
}

export interface Diagnosis {
  /** Which way the message box was found. */
  found: 'selector' | 'last-focused' | 'largest-visible' | 'none';
  /** The site selector that matched, when found by selector. */
  selector?: string;
  /** Selectors tried, in order, and whether each matched an editable element. */
  tried: { selector: string; matched: boolean }[];
  element?: { tag: string; id: string; classes: string; editable: 'textarea' | 'input' | 'contenteditable'; editor: string; visible: boolean };
  textLength: number;
}

/** What findComposer sees on this page, for the diagnostics report (no page text is included, only its length). */
export function diagnose(doc: Document, site: Site | undefined, lastFocused?: Element | null): Diagnosis {
  const tried = (site?.composer ?? []).map((selector) => ({ selector, matched: isEditable(doc.querySelector(selector)) }));
  const box = findComposer(doc, site, lastFocused);
  const hit = tried.find((t) => t.matched);
  const found: Diagnosis['found'] = !box ? 'none' : hit ? 'selector' : box === lastFocused ? 'last-focused' : 'largest-visible';
  if (!box) return { found, tried, textLength: 0 };
  const cls = typeof box.className === 'string' ? box.className : '';
  const editor = box.classList.contains('ProseMirror')
    ? 'ProseMirror'
    : box.classList.contains('ql-editor')
      ? 'Quill'
      : box.closest('[data-lexical-editor]') || box.hasAttribute('data-lexical-editor')
        ? 'Lexical'
        : box instanceof HTMLTextAreaElement
          ? 'textarea'
          : 'contenteditable';
  return {
    found,
    ...(hit ? { selector: hit.selector } : {}),
    tried,
    element: {
      tag: box.tagName.toLowerCase(),
      id: box.id,
      classes: cls.split(/\s+/).filter(Boolean).slice(0, 6).join(' '),
      editable: box instanceof HTMLTextAreaElement ? 'textarea' : box instanceof HTMLInputElement ? 'input' : 'contenteditable',
      editor,
      visible: isVisible(box),
    },
    textLength: readText(box).length,
  };
}

