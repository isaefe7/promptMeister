/**
 * Section switching & Workspace Sidebar / Mobile Slide-Over Drawer for Prompt Laboratuvarı
 * (src/components/lab/LabNav.astro, src/views/PromptLabView.astro).
 *
 * Preserves:
 * - URL hashes (#build, #optimize, #context, #paste, #adapt, #cost, #saved) & browser back/forward (popstate)
 * - Custom event `lab:show-panel` on [data-prompt-lab]
 * - Zero persistent browser storage (collapsed and drawer states live purely in DOM attributes)
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initLabNav() {
  const nav = document.querySelector<HTMLElement>('[data-lab-nav]');
  const workspace = document.querySelector<HTMLElement>('[data-lab-workspace]');
  const lab = document.querySelector<HTMLElement>('[data-prompt-lab]');
  if (!nav || !workspace) return;

  const panels = [...document.querySelectorAll<HTMLElement>('[data-lab-panel]')];
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-lab-nav-link]')];
  const ids = panels.map((p) => p.dataset.labPanel!);
  const mobileButton = document.querySelector<HTMLButtonElement>('[data-lab-nav-mobile]');
  const mobileClose = nav.querySelector<HTMLButtonElement>('[data-lab-nav-close]');
  const backdrop = document.querySelector<HTMLElement>('[data-lab-nav-backdrop]');
  const mobileLabel = document.querySelector<HTMLElement>('[data-lab-nav-mobile-label]');
  const activeTitle = document.querySelector<HTMLElement>('[data-lab-active-title]');
  const activeHint = document.querySelector<HTMLElement>('[data-lab-active-hint]');
  const collapse = nav.querySelector<HTMLButtonElement>('[data-lab-nav-collapse]');
  const template = nav.dataset.mobileTemplate ?? '{name}';
  const desktopQuery = window.matchMedia('(min-width: 64rem)');

  const isDrawerOpen = () => !nav.hasAttribute('data-mobile-closed') && !desktopQuery.matches;

  const background = document.querySelectorAll<HTMLElement>('.lab-main, [data-site-header], footer.site-footer');
  const setMobileOpen = (open: boolean) => {
    const effectiveOpen = open && !desktopQuery.matches;
    nav.toggleAttribute('data-mobile-closed', !effectiveOpen);
    workspace.toggleAttribute('data-drawer-open', effectiveOpen);
    mobileButton?.setAttribute('aria-expanded', String(effectiveOpen));
    if (effectiveOpen || document.body.hasAttribute('data-lab-lock')) {
      document.body.toggleAttribute('data-lab-lock', effectiveOpen);
      document.body.classList.toggle('is-scroll-locked', effectiveOpen);
      for (const element of background) element.inert = effectiveOpen;
    }
    if (effectiveOpen) {
      const activeLink = links.find((l) => l.getAttribute('aria-current') === 'true') ?? links[0];
      window.requestAnimationFrame(() => {
        if (isDrawerOpen()) activeLink?.focus();
      });
    }
  };

  const builder = workspace.querySelector<HTMLElement>('#build');
  const views = workspace.querySelectorAll<HTMLButtonElement>('[data-lab-view]');
  function selectView(output: boolean) {
    builder?.toggleAttribute('data-output', output);
    views.forEach(button => button.setAttribute('aria-pressed', String((button.dataset.labView === 'output') === output)));
  }
  views.forEach(button => button.addEventListener('click', () => selectView(button.dataset.labView === 'output')));
  workspace.querySelector('[data-lab-clear]')?.addEventListener('click', () => selectView(false), true);
  workspace.querySelector('[data-lab-load]')?.addEventListener('click', () => selectView(false));
  lab?.addEventListener('lab:load-draft', () => selectView(false));

  const show = (id: string, { focus = false } = {}) => {
    if (id === 'build') selectView(false);
    const target = ids.includes(id) ? id : ids[0]!;
    for (const panel of panels) panel.hidden = panel.dataset.labPanel !== target;
    for (const link of links) {
      if (link.dataset.labNavLink === target) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const clear = workspace.querySelector<HTMLElement>('[data-lab-clear]');
    if (clear) clear.hidden = target === 'optimize' || target === 'context' || target === 'arena';
    const activeLink = links.find((l) => l.dataset.labNavLink === target);
    const name = activeLink?.querySelector('.lab-nav__name')?.textContent ?? '';
    const hint = activeLink?.querySelector('.lab-nav__hint')?.textContent ?? '';
    if (mobileLabel) mobileLabel.textContent = template.replace('{name}', name);
    if (activeTitle && name) activeTitle.textContent = name;
    if (activeHint) activeHint.textContent = hint;
    setMobileOpen(false);
    lab?.dispatchEvent(new CustomEvent('lab:panel', { detail: target }));
    if (focus) {
      const panel = panels.find((p) => p.dataset.labPanel === target);
      const heading = panel?.querySelector<HTMLElement>('h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      (desktopQuery.matches ? workspace : heading ?? workspace).scrollIntoView({ block: 'start' });
    }
  };

  // Panel IDs are plain ASCII. Unknown or malformed fragments fall back to the builder.
  const fromHash = () => window.location.hash.slice(1);

  document.querySelector('[data-open-context]')?.addEventListener('click', () => {
    links.find(link => link.dataset.labNavLink === 'context')?.click();
  });
  document.querySelector('[data-open-optimizer]')?.addEventListener('click', () => {
    links.find(link => link.dataset.labNavLink === 'optimize')?.click();
  });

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

  mobileButton?.addEventListener('click', () => {
    const next = nav.hasAttribute('data-mobile-closed');
    setMobileOpen(next);
  });

  mobileClose?.addEventListener('click', () => {
    setMobileOpen(false);
    mobileButton?.focus();
  });

  backdrop?.addEventListener('click', () => {
    setMobileOpen(false);
    mobileButton?.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (!isDrawerOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMobileOpen(false);
      mobileButton?.focus();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = Array.from(nav.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.closest('[hidden]') && el.offsetParent !== null,
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  desktopQuery.addEventListener('change', (event) => {
    if (!event.matches) return;
    setMobileOpen(false);
    // A phone scroll offset can leave the newly visible rail behind the sticky header.
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const rail = nav.getBoundingClientRect();
    if (header && rail.bottom > header.offsetHeight && rail.top < header.getBoundingClientRect().bottom) {
      nav.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });

  collapse?.setAttribute('aria-expanded', 'false');
  collapse?.setAttribute('aria-label', nav.dataset.expandLabel ?? '');
  collapse?.addEventListener('click', () => {
    const collapsed = !workspace.hasAttribute('data-nav-collapsed');
    workspace.toggleAttribute('data-nav-collapsed', collapsed);
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', (collapsed ? nav.dataset.expandLabel : nav.dataset.collapseLabel) ?? '');
  });

  window.addEventListener('pagehide', () => {
    setMobileOpen(false);
  });

  show(fromHash());
}
