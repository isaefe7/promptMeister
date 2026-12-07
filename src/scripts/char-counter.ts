/**
 * Live character limit and bottom-right `xxxx/max` counter for prompt and profile text boxes.
 * Uses DOM methods and textContent only (strict CSP, zero innerHTML or inline styles).
 */

export const PROMPT_MAX_CHARS = 3000;

const updaters = new WeakMap<HTMLTextAreaElement | HTMLInputElement, () => void>();

/** Code-point count, matching how people count characters (and emojis). */
export function countCharacters(value: string): number {
  return Array.from(value).length;
}

/** Enforces a hard code-point cap when pasting or typing surrogate pairs. */
function clampCharacters(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length > max ? chars.slice(0, max).join('') : value;
}

/**
 * Wraps `control` (if not already wrapped in `.input-counted`), sets `maxLength = max`,
 * and renders a live `xxxx/<max>` badge in the bottom-right corner of the text box.
 */
export function attachCharCounter(
  control: HTMLTextAreaElement | HTMLInputElement,
  max: number = PROMPT_MAX_CHARS,
): void {
  if (updaters.has(control)) {
    updaters.get(control)?.();
    return;
  }

  control.maxLength = max;

  let wrapper = control.parentElement;
  if (!wrapper || !wrapper.classList.contains('input-counted')) {
    const created = document.createElement('div');
    created.className = 'input-counted';
    control.before(created);
    created.append(control);
    wrapper = created;
  }

  let badge = wrapper.querySelector<HTMLElement>('[data-char-counter]');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'char-counter';
    badge.setAttribute('aria-hidden', 'true');
    badge.dataset.charCounter = 'true';
    wrapper.append(badge);
  }

  const counterEl = badge;
  const nearThreshold = Math.floor(max * 0.9);

  const sync = () => {
    const clamped = clampCharacters(control.value, max);
    if (clamped !== control.value) {
      control.value = clamped;
    }
    const count = countCharacters(control.value);
    counterEl.textContent = `${count}/${max}`;
    if (count >= max) {
      counterEl.dataset.state = 'max';
    } else if (count >= nearThreshold) {
      counterEl.dataset.state = 'near';
    } else {
      delete counterEl.dataset.state;
    }
  };

  control.addEventListener('input', sync);
  updaters.set(control, sync);
  sync();
}

/** Attaches counters to every `[data-char-limit]` element under `scope` and syncs existing ones. */
export function initCharCounters(scope: ParentNode = document): void {
  scope
    .querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('[data-char-limit]')
    .forEach((control) => {
      const parsed = Number(control.dataset.charLimit);
      const max = Number.isFinite(parsed) && parsed > 0 ? parsed : PROMPT_MAX_CHARS;
      attachCharCounter(control, max);
    });
}

/** Re-computes counter text after scripts write `.value` programmatically (templates, examples, saved prompts). */
export function refreshCharCounters(scope: ParentNode = document): void {
  scope
    .querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea.input, input.input')
    .forEach((control) => {
      updaters.get(control)?.();
    });
}
