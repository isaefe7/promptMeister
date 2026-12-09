/**
 * Section switching & Workspace Sidebar / Mobile Slide-Over Drawer for Prompt Laboratuvarı
 * (src/components/lab/LabNav.astro, src/views/PromptLabView.astro).
 *
 * Preserves:
 * - URL hashes (#build, #paste, #adapt, #cost, #saved) & browser back/forward (popstate)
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

  const setMobileOpen = (open: boolean) => {
    const effectiveOpen = open && !desktopQuery.matches;
    nav.toggleAttribute('data-mobile-closed', !effectiveOpen);
    workspace.toggleAttribute('data-drawer-open', effectiveOpen);
    mobileButton?.setAttribute('aria-expanded', String(effectiveOpen));
    document.body.classList.toggle('is-scroll-locked', effectiveOpen);
    if (effectiveOpen) {
      const activeLink = links.find((l) => l.getAttribute('aria-current') === 'true') ?? links[0];
      window.requestAnimationFrame(() => activeLink?.focus());
    }
  };

  const show = (id: string, { focus = false } = {}) => {
    const target = ids.includes(id) ? id : ids[0]!;
    for (const panel of panels) panel.hidden = panel.dataset.labPanel !== target;
    for (const link of links) {
      if (link.dataset.labNavLink === target) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const activeLink = links.find((l) => l.dataset.labNavLink === target);
    const name = activeLink?.querySelector('.lab-nav__name')?.textContent ?? '';
    const hint = activeLink?.querySelector('.lab-nav__hint')?.textContent ?? '';
    if (mobileLabel) mobileLabel.textContent = template.replace('{name}', name);
    if (activeTitle && name) activeTitle.textContent = name;
    if (activeHint) activeHint.textContent = hint;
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
    if (event.matches) setMobileOpen(false);
  });

  collapse?.addEventListener('click', () => {
    const collapsed = !workspace.hasAttribute('data-nav-collapsed');
    workspace.toggleAttribute('data-nav-collapsed', collapsed);
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', (collapsed ? nav.dataset.expandLabel : nav.dataset.collapseLabel) ?? '');
  });

  window.addEventListener('pagehide', () => {
    document.body.classList.remove('is-scroll-locked');
  });

  show(fromHash());
}
