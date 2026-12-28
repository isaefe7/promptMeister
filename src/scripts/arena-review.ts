import type strings from '../i18n/tr/arena';

interface Answer {
  name: string;
  settings: string;
  text: string;
  warning: string;
}

export function setupReview(root: HTMLElement, t: typeof strings) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-review]')!;
  const heading = dialog.querySelector('h2')!;
  const question = dialog.querySelector<HTMLElement>('[data-question]')!;
  const cards = [...dialog.querySelectorAll('article')];
  const verdict = dialog.querySelector<HTMLElement>('[data-verdict]')!;
  const progress = dialog.querySelector<HTMLElement>('[data-rated]')!;
  const reveal = dialog.querySelector<HTMLButtonElement>('[data-reveal]')!;
  const radios = [...dialog.querySelectorAll<HTMLInputElement>('input')];
  const count = t.criteria.length * 2;
  let answers: Answer[] = [];
  let restore: (() => void) | undefined;

  function update() {
    const rated = radios.filter(r => r.checked).length;
    progress.textContent = t.scoreProgress + ' · ' + rated + '/' + count;
    reveal.disabled = rated !== count;
  }

  dialog.onchange = update;
  dialog.querySelector<HTMLButtonElement>('[data-end]')!.onclick = () => dialog.close();
  dialog.onclose = () => {
    answers = [];
    for (const radio of radios) {
      radio.checked = false;
      radio.disabled = false;
    }
    dialog.querySelectorAll('[data-identity],[data-settings],[data-content],[data-warning],[data-question],[data-verdict]')
      .forEach(el => el.textContent = '');
    restore?.();
    restore = undefined;
  };

  reveal.onclick = () => {
    const totals = cards.map((card,i) => {
      const total = [...card.querySelectorAll<HTMLInputElement>('input:checked')]
        .reduce((sum, radio) => sum + Number(radio.value), 0);
      card.querySelector('[data-identity]')!.textContent = answers[i].name + ' · ' + total + '/' + count;
      card.querySelector('[data-settings]')!.textContent = answers[i].settings;
      return total;
    });
    radios.forEach(r => r.disabled = true);
    heading.textContent = t.results;
    reveal.hidden = true;
    verdict.textContent = totals[0] === totals[1] ? t.tie :
      t.higher + ' · ' + t.reply + ' ' + (totals[0] > totals[1] ? 'A' : 'B');
    verdict.focus({preventScroll:true});
    dialog.scrollTop = 0;
  };

  return (prompt: string, pair: Answer[], done: () => void) => {
    if (root.hidden || pair.length !== 2 || pair.some(a => !a.text.trim())) {
      done();
      return;
    }
    restore = done;
    answers = Math.random() < 0.5 ? pair : [pair[1],pair[0]];
    heading.textContent = t.review;
    reveal.hidden = false;
    question.textContent = prompt;
    const details = dialog.querySelector('details')!;
    details.open = false;
    details.hidden = !prompt.trim();
    cards.forEach((card,i) => {
      card.querySelector('[data-content]')!.textContent = answers[i].text;
      card.querySelector('[data-warning]')!.textContent = answers[i].warning;
    });
    update();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
