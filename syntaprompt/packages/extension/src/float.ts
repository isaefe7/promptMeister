/**
 * A small "improve" button that sits at the top-right corner of the chat box while the visitor writes.
 * Own closed shadow root and constructable stylesheet (page CSS and CSP do not apply); positioned with CSSOM.
 */
import type { Messages } from './i18n.js';
import type { Editable } from './inject.js';

declare const __SHADOW_MODE__: ShadowRootMode | undefined;

const CSS = `
:host { all: initial; }
button {
  position: fixed; z-index: 2147483646; display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; font: 600 12px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  color: #f8fafb; background: #1c2430; border: 1px solid #1c2430; border-radius: 6px; cursor: pointer;
  box-shadow: 0 2px 8px rgba(28, 36, 48, 0.25); opacity: 0.92;
}
button:hover { opacity: 1; }
button:focus-visible { outline: 2px solid #2457c5; outline-offset: 2px; }
button[hidden] { display: none; }
b { font-family: ui-monospace, Menlo, Consolas, monospace; color: #6fd3c2; }
`;

export interface FloatOptions {
  /** The chat box to follow, or undefined when there is none. */
  composer(): Editable | undefined;
  onClick(): void;
  /** Minimum text length before the button shows. */
  minLength: number;
  read(el: Editable): string;
  text: Pick<Messages, 'floatTitle' | 'floatLabel' | 'floatText'>;
}

export interface FloatButton {
  setEnabled(enabled: boolean): void;
  /** Title, label and text in the UI language. */
  setText(t: Pick<Messages, 'floatTitle' | 'floatLabel' | 'floatText'>): void;
  destroy(): void;
}

export function createFloatButton(o: FloatOptions): FloatButton {
  const host = document.createElement('syntaprompt-float');
  const root = host.attachShadow({ mode: typeof __SHADOW_MODE__ !== 'undefined' ? __SHADOW_MODE__ : 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  root.adoptedStyleSheets = [sheet];
  const button = document.createElement('button');
  button.type = 'button';
  button.hidden = true;
  const mark = document.createElement('b');
  mark.textContent = '{ }';
  const label = document.createTextNode('');
  button.append(mark, label);
  const setText: FloatButton['setText'] = (t) => {
    button.title = t.floatTitle;
    button.setAttribute('aria-label', t.floatLabel);
    label.data = t.floatText;
  };
  setText(o.text);
  // mousedown would move focus away from the chat box and hide the button before the click lands.
  button.addEventListener('mousedown', (e) => e.preventDefault());
  button.addEventListener('click', () => o.onClick());
  root.append(button);
  document.documentElement.append(host);

  let enabled = true;
  let frame = 0;
  const place = () => {
    frame = 0;
    const box = enabled ? o.composer() : undefined;
    const r = box?.getBoundingClientRect();
    const visible = !!box && !!r && r.width > 120 && r.height > 0 && o.read(box).trim().length >= o.minLength;
    button.hidden = !visible;
    if (!visible || !r) return;
    const width = button.offsetWidth || 90;
    button.style.top = `${Math.max(4, r.top - 30)}px`;
    button.style.left = `${Math.max(4, Math.min(window.innerWidth - width - 8, r.right - width))}px`;
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };
  const events = ['input', 'keyup', 'focusin', 'scroll', 'resize'] as const;
  for (const e of events) window.addEventListener(e, schedule, true);
  // Chat apps re-render their message box; check now and then even without events.
  const timer = window.setInterval(schedule, 1500);
  schedule();

  return {
    setEnabled(value) {
      enabled = value;
      schedule();
    },
    setText,
    destroy() {
      for (const e of events) window.removeEventListener(e, schedule, true);
      window.clearInterval(timer);
      host.remove();
    },
  };
}
