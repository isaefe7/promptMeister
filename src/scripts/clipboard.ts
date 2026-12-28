import tr from '../i18n/tr/text-fields';
import en from '../i18n/en/text-fields';

/**
 * Copies text to the clipboard. Uses the async Clipboard API in secure contexts and
 * falls back to a temporary <textarea> with execCommand('copy') elsewhere.
 */
async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or document not focused: try the fallback.
    }
  }

  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.insetBlockStart = '-9999px';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  textarea.remove();
  active?.focus();
  return copied;
}

let dismiss: (() => void) | undefined;
let sequence = 0;

/** Keep a single notice outside overflow-clipped cards and editor toolbars. */
export async function copyWithNotice(anchor: HTMLElement, text: string, success?: string, failure?: string) {
  const ticket = ++sequence;
  dismiss?.();
  const ok = await copyText(text);
  if (ticket !== sequence || !anchor.getClientRects().length) return ok;

  const labels = document.documentElement.lang.startsWith('en') ? en : tr;
  const message = ok ? success ?? labels.copied : failure ?? labels.failed;
  const live = document.querySelector<HTMLElement>('[data-copy-announcement]');
  const notice = document.createElement('div');
  notice.className = 'copy-notice';
  notice.toggleAttribute('data-error', !ok);
  const mark = document.createElement('span');
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = ok ? '✓' : '!';
  notice.append(mark, message);
  const events = new AbortController();
  const { signal } = events;
  let timer: number | undefined;
  function close() {
    if (signal.aborted) return;
    events.abort();
    window.clearTimeout(timer);
    if (notice.contains(document.activeElement)) anchor.focus({ preventScroll: true });
    notice.remove();
    if (live) live.textContent = '';
    dismiss = undefined;
  }
  dismiss = close;
  if (!ok) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', labels.dismiss);
    button.textContent = '×';
    button.onclick = close;
    notice.append(button);
  }
  document.body.append(notice);

  function position() {
    const rect = anchor.getBoundingClientRect();
    if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return close();
    const gap = 9;
    const above = rect.top - notice.offsetHeight - gap;
    const top = above >= gap ? above : rect.bottom + gap;
    const left = Math.min(rect.left, document.documentElement.clientWidth - notice.offsetWidth - gap);
    notice.style.left = Math.max(gap, left) + 'px';
    notice.style.top = Math.max(gap, Math.min(top, innerHeight - notice.offsetHeight - gap)) + 'px';
  }
  window.addEventListener('scroll', position, { signal, capture: true, passive: true });
  window.addEventListener('resize', position, { signal });
  window.addEventListener('pagehide', close, { signal });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); }, { signal });
  document.addEventListener('click', event => {
    if (event.target instanceof Node && !notice.contains(event.target) && !anchor.contains(event.target)) close();
  }, { signal, capture: true });
  position();
  requestAnimationFrame(() => { if (live && !signal.aborted) live.textContent = message; });
  if (ok) timer = window.setTimeout(close, 2000);
  return ok;
}
