/**
 * Section switching of the Prompt Laboratuvarı (src/components/lab/LabNav.astro): shows one [data-lab-panel] at a
 * time and marks its link with aria-current. The section is in the address (#build, #paste…), so the back button
 * and links work. Other scripts can ask for a section with the `lab:show-panel` event on [data-prompt-lab]
 * (detail: the section id). The collapsed state of the panel is not stored.
 */
export function initLabNav() {
  const nav = document.querySelector<HTMLElement>('[data-lab-nav]');
  const workspace = document.querySelector<HTMLElement>('[data-lab-workspace]');
  const lab = document.querySelector<HTMLElement>('[data-prompt-lab]');
  if (!nav || !workspace) return;
  const panels = [...document.querySelectorAll<HTMLElement>('[data-lab-panel]')];
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-lab-nav-link]')];
  const ids = panels.map((p) => p.dataset.labPanel!);
  const mobileButton = nav.querySelector<HTMLButtonElement>('[data-lab-nav-mobile]');
  const mobileLabel = nav.querySelector<HTMLElement>('[data-lab-nav-mobile-label]');
  const collapse = nav.querySelector<HTMLButtonElement>('[data-lab-nav-collapse]');
  const template = nav.dataset.mobileTemplate ?? '{name}';

  const setMobileOpen = (open: boolean) => {
    nav.toggleAttribute('data-mobile-closed', !open);
    mobileButton?.setAttribute('aria-expanded', String(open));
  };

  const show = (id: string, { focus = false } = {}) => {
    const target = ids.includes(id) ? id : ids[0]!;
    for (const panel of panels) panel.hidden = panel.dataset.labPanel !== target;
    for (const link of links) {
      if (link.dataset.labNavLink === target) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const name = links.find((l) => l.dataset.labNavLink === target)?.querySelector('.lab-nav__name')?.textContent ?? '';
    if (mobileLabel) mobileLabel.textContent = template.replace('{name}', name);
    setMobileOpen(false);
    if (focus) {
      const panel = panels.find((p) => p.dataset.labPanel === target);
      const heading = panel?.querySelector<HTMLElement>('h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      workspace.scrollIntoView({ block: 'start' });
    }
  };

  const fromHash = () => decodeURIComponent(window.location.hash.slice(1));

  for (const link of links) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const id = link.dataset.labNavLink!;
      const url = new URL(window.location.href);
      url.hash = id;
      window.history.pushState(window.history.state, '', url);
      show(id, { focus: true });
    });
  }
  window.addEventListener('popstate', () => show(fromHash()));
  lab?.addEventListener('lab:show-panel', (event) => {
    const id = (event as CustomEvent<string>).detail;
    const url = new URL(window.location.href);
    url.hash = id;
    window.history.replaceState(window.history.state, '', url);
    show(id, { focus: true });
  });

  mobileButton?.addEventListener('click', () => setMobileOpen(nav.hasAttribute('data-mobile-closed')));
  collapse?.addEventListener('click', () => {
    const collapsed = !workspace.hasAttribute('data-nav-collapsed');
    workspace.toggleAttribute('data-nav-collapsed', collapsed);
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', (collapsed ? nav.dataset.expandLabel : nav.dataset.collapseLabel) ?? '');
  });

  show(fromHash());
}
