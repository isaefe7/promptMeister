// Keep the Lab's #context hash intact. Moving around the editor must not reset a draft.
export function initContextNav(root:HTMLElement) {
  const nav = root.querySelector<HTMLElement>('#ctx-nav')!;
  const picker = nav.querySelector<HTMLSelectElement>('#ctx-destination')!;
  const links = [...nav.querySelectorAll<HTMLButtonElement>('.jump-links button')];
  const places = [...root.querySelectorAll<HTMLElement>('[data-ctx-place]')];
  let frame = 0;
  let pending = false;
  picker.addEventListener('change',()=>{ pending = true; });

  function highlight() {
    frame = 0;
    if (root.hidden) return;
    const top = nav.getBoundingClientRect().bottom + 40;
    let current = places[0]!;
    for (const section of places) {
      if (section.getBoundingClientRect().top <= top) current = section;
    }
    // The handover section may be shorter than the remaining viewport.
    const last = places[places.length-1]!;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    if (atEnd && last.getBoundingClientRect().top < window.innerHeight) current = last;
    const focused = document.activeElement;
    if (focused?.matches('h3,h4') && root.contains(focused)) {
      const bounds = focused.getBoundingClientRect();
      if (bounds.top >= nav.getBoundingClientRect().bottom && bounds.bottom <= window.innerHeight) {
        current = focused.closest<HTMLElement>('[data-ctx-place]') ?? current;
      }
    }
    for (const link of links) {
      if (link.dataset.ctxJump === current.dataset.ctxPlace) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    if (!pending && !nav.contains(document.activeElement)) picker.value = current.dataset.ctxPlace!;
  }
  function queue() {
    if (!frame && !root.hidden) frame = requestAnimationFrame(highlight);
  }
  function jump(id:string) {
    pending = false;
    const section = places.find(el=>el.dataset.ctxPlace===id);
    if (!section) return;
    const live = section.querySelector<HTMLElement>('#wf-panel:not([hidden]) #wf-title');
    const heading = live ?? section.querySelector<HTMLElement>('h3,h4')!;
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:'instant'});
    highlight();
  }
  for (const button of nav.querySelectorAll<HTMLButtonElement>('[data-ctx-jump]')) {
    button.onclick = ()=>jump(button.dataset.ctxJump!);
  }
  nav.querySelector<HTMLButtonElement>('#ctx-go')!.onclick = ()=>jump(picker.value);
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  nav.addEventListener('focusout',event=>{
    if (event.relatedTarget instanceof Element && !nav.contains(event.relatedTarget)) pending = false;
    queue();
  });
  root.closest('[data-prompt-lab]')?.addEventListener('lab:panel',queue);
  new ResizeObserver(queue).observe(root);
  queue();
}
