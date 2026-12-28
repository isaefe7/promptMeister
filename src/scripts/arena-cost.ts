import { reserveMicroUSD } from '../lib/arena-budget';
import { estimateUSD, OUTPUT_LIMIT, rateFor } from '../lib/arena-pricing';
import type strings from '../i18n/tr/arena';

export function setupCost(root: HTMLElement, t: typeof strings) {
  const total = root.querySelector<HTMLElement>('[data-total]')!;
  const reserve = root.querySelector<HTMLElement>('[data-reserve]')!;
  const cards = [...root.querySelectorAll<HTMLElement>('.estimate')];
  const money = new Intl.NumberFormat(document.documentElement.lang, {
    style:'currency',currency:'USD',minimumFractionDigits:6,maximumFractionDigits:6,
  });
  let revision = 0;
  let timer: number | undefined;
  let previous = '';

  return (input: string, names: string[]) => {
    const key = JSON.stringify([input,names]);
    if (key === previous) return;
    previous = key;
    const current = ++revision;
    window.clearTimeout(timer);
    reserve.textContent = '';
    cards.forEach(card => card.hidden = true);
    if (!input.trim()) { total.textContent = t.enter; return; }
    if (input.length > 6000) { total.textContent = t.tooLong; return; }
    if (names[0] === names[1]) { total.textContent = t.choose; return; }
    const rates = names.map(rateFor);
    if (rates.some(rate => !rate)) { total.textContent = t.noRate; return; }
    const reserved = reserveMicroUSD(names,input);
    if (reserved) reserve.textContent = t.reservation.replace('{amount}', money.format(reserved / 1_000_000));
    total.textContent = t.calculating;
    timer = window.setTimeout(async () => {
      try {
        const { countTokens } = await import('../lib/syntaprompt/compiler/tokens');
        if (current !== revision) return;
        let sum = 0;
        cards.forEach((card,i) => {
          const rate = rates[i]!;
          const inputCount = countTokens(input, rate.family).tokens;
          const price = estimateUSD(rate.id, inputCount, OUTPUT_LIMIT)!;
          sum += price;
          card.querySelector('strong')!.textContent = rate.name + ' · ' + money.format(price);
          card.querySelector('p')!.textContent = t.input + ' ' + inputCount;
          card.hidden = false;
        });
        total.textContent = t.total + ' ≈ ' + money.format(sum);
      } catch {
        if (current === revision) total.textContent = t.noRate;
      }
    }, 150);
  };
}
