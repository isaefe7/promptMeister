import { ICON_PATHS, type IconName } from '../components/ui/icons';
import { copyWithNotice } from './clipboard';
import { initCharCounters } from './char-counter';
import tr from '../i18n/tr/text-fields';
import en from '../i18n/en/text-fields';

const strings = () => document.documentElement.lang.startsWith('en') ? en : tr;

function icon(name: IconName) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [key, value] of Object.entries({
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(key, value);
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function action(name: IconName, title: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'writing-action';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.append(icon(name));
  return button;
}

function wrap(node: HTMLElement, className: string) {
  const box = document.createElement('span');
  box.className = className;
  node.before(box);
  box.append(node);
  return box;
}

function fieldIcon(input: HTMLInputElement): IconName {
  if (input.type === 'password') return 'lock';
  if (input.type === 'email') return 'mail';
  if (input.type === 'number') return isPrice(input) ? 'dollar' : 'hash';
  if (input.type === 'url' || input.id === 'profile-github') return 'link';
  if (input.id.includes('nickname')) return 'at';
  if (input.hasAttribute('data-var-input')) return 'braces';
  if (input.id === 'profile-models') return 'layers';
  if (input.closest('[data-manual]')) return 'sliders';
  return input.matches('#lab-title,#ctx-name,#lab-x-title') ? 'pen' : 'user';
}

function isPrice(input: HTMLInputElement) {
  return input.matches('[data-in-rate],[data-out-rate],#lab-x-pin,#lab-x-pout');
}

function enhanceInput(input: HTMLInputElement) {
  if (input.matches('[data-otp-input],[data-status-input]')) return;
  const label = input.labels?.[0];
  const toggle = input.closest('.auth-field')?.querySelector<HTMLButtonElement>('[data-password-toggle]');
  const box = wrap(input, 'writing-line');
  if (input.type === 'search') {
    box.classList.add('writing-search');
    if (label) {
      label.classList.add('writing-search-label');
      label.prepend(icon('search'));
    }
    const clear = action('close', strings().clear);
    clear.onclick = () => {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    };
    box.append(clear);
    return;
  }
  box.prepend(icon(fieldIcon(input)));
  if (input.type === 'text' && input.maxLength > 0 && input.id !== 'profile-github' && !input.closest('.input-counted')) {
    const limit = document.createElement('span');
    limit.className = 'writing-unit writing-limit';
    limit.setAttribute('aria-hidden', 'true');
    const sync = () => limit.textContent = input.value.length + '/' + input.maxLength;
    input.addEventListener('focus', sync);
    input.addEventListener('input', sync);
    box.append(limit);
  }
  if (toggle) {
    toggle.title = toggle.textContent!.trim();
    toggle.setAttribute('aria-label', toggle.title);
    toggle.replaceChildren(icon('eye'));
    toggle.className = 'writing-action';
    box.append(toggle);
  }
  if (input.type === 'number' && !input.matches('#lab-x-rpd,[data-requests]')) {
    const unit = document.createElement('span');
    unit.className = 'writing-unit';
    unit.setAttribute('aria-hidden', 'true');
    unit.textContent = isPrice(input) ? strings().price : strings().tokens;
    box.append(unit);
  }
}

function count(area: HTMLTextAreaElement) {
  return area.maxLength > 0 ? area.value.length + ' / ' + area.maxLength :
    area.value.length + ' ' + strings().characters;
}

export function refreshFieldCount(area: HTMLTextAreaElement) {
  const counter = area.closest('.writing-box')?.querySelector('[data-length]');
  if (counter) counter.textContent = count(area);
}

// Keep the original field in its form. Only applying edits emits an input event.
function expandField(area: HTMLTextAreaElement, title: string) {
  const t = strings();
  const dialog = document.createElement('dialog');
  dialog.className = 'writing-dialog';
  const heading = document.createElement('h2');
  heading.id = 'writing-dialog-title';
  heading.textContent = title;
  dialog.setAttribute('aria-labelledby', heading.id);
  const draft = document.createElement('textarea');
  draft.className = 'input';
  draft.setAttribute('aria-labelledby', heading.id);
  draft.autocomplete = 'off';
  draft.spellcheck = area.spellcheck;
  if (area.maxLength >= 0) draft.maxLength = area.maxLength;
  draft.value = area.value;
  const footer = document.createElement('div');
  const counter = document.createElement('span');
  counter.textContent = count(draft);
  draft.oninput = () => counter.textContent = count(draft);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn--secondary btn--sm';
  cancel.textContent = t.cancel;
  cancel.onclick = () => dialog.close();
  const apply = document.createElement('button');
  apply.type = 'button';
  apply.className = 'btn btn--primary btn--sm';
  apply.textContent = t.apply;
  apply.onclick = () => {
    if (area.isConnected && !area.disabled && !area.readOnly && draft.value !== area.value) {
      area.value = draft.value;
      area.dispatchEvent(new Event('input', { bubbles: true }));
    }
    dialog.close();
  };
  footer.append(counter, cancel, apply);
  dialog.append(heading, draft, footer);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  draft.focus();
}

let generatedId = 0;
function enhanceArea(area: HTMLTextAreaElement) {
  const label = area.labels?.[0];
  const editor = !!area.closest('[data-prompt-lab]') && !area.hasAttribute('data-var');
  const node = area.closest<HTMLElement>('.input-counted') ?? area;
  // Implicit labels must not contain the toolbar's buttons.
  if (label?.contains(node)) {
    if (!area.id) area.id = 'writing-area-' + ++generatedId;
    label.htmlFor = area.id;
    label.after(node);
  }
  const box = wrap(node, 'writing-box');
  if (editor && label) {
    box.classList.add('writing-editor');
    const header = document.createElement('span');
    header.className = 'writing-caption';
    const glyph = area.matches('[data-example-input],[data-example-output]') ? 'switch' :
      area.matches('#wf-reply,[data-manual] textarea') ? 'chat' :
      area.matches('#ctx-source,#opt-input,#lab-x-source') ? 'file' :
      area.matches('[id^="ctx-"],#wf-action') ? 'list' : 'spark';
    header.append(icon(glyph), label);
    box.prepend(header);
  }
  const t = strings();
  const title = () => label?.textContent?.trim() || t.edit;
  const footer = document.createElement('span');
  footer.className = 'writing-tools';
  const expand = action('expand', t.expand);
  expand.onclick = () => expandField(area, title());
  const copy = action('copy', t.copy);
  copy.onclick = () => { void copyWithNotice(copy, area.value); };
  footer.append(expand, copy);
  const existing = box.querySelector('[data-char-counter]') ??
    (area.id === 'contact-message' ? document.getElementById('contact-message-counter') : null);
  if (existing) footer.append(existing);
  else {
    const counter = document.createElement('span');
    counter.dataset.length = '';
    footer.append(counter);
    area.addEventListener('input', () => refreshFieldCount(area));
  }
  box.append(footer);
  refreshFieldCount(area);
}

export function enhanceFields(scope: ParentNode) {
  initCharCounters(scope);
  for (const input of scope.querySelectorAll<HTMLInputElement>('input.input')) {
    if (!input.closest('.writing-line')) enhanceInput(input);
  }
  for (const area of scope.querySelectorAll<HTMLTextAreaElement>('textarea.input:not([readonly])')) {
    if (!area.closest('.writing-box')) enhanceArea(area);
  }
}
