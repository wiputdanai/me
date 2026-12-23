/**
 * "Share my profile": opens the device's native share sheet. Browsers without
 * one (Firefox, some Chromium browsers, plain http) get the page's own share
 * sheet instead: share targets from src/site.md plus "Copy link".
 */
import { animate, type AnimationPlaybackControls } from 'motion';

/** Share URL per target in src/site.md. `u` is the page URL, `t` the page title (both encoded). */
const TARGETS: Record<string, (u: string, t: string) => string> = {
  line: (u) => `https://social-plugins.line.me/lineit/share?url=${u}`,
  facebook: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  x: (u, t) => `https://x.com/intent/post?url=${u}&text=${t}`,
  whatsapp: (u, t) => `https://wa.me/?text=${t}%20${u}`,
  email: (u, t) => `mailto:?subject=${t}&body=${u}`,
};

export function initShare(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-action="share"]');
  const menu = document.getElementById('share-menu');
  const backdrop = document.getElementById('share-backdrop');
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toast-text') as HTMLTemplateElement | null;
  if (!button) return;

  // Share the clean page URL, never test parameters such as ?from=.
  const url = location.origin + location.pathname;
  let hideTimer: number | undefined;

  // The toast is an always-present live region; filling it makes screen readers announce it.
  const showToast = () => {
    if (!toast || !toastText) return;
    window.clearTimeout(hideTimer);
    toast.replaceChildren(toastText.content.cloneNode(true));
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    hideTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      hideTimer = window.setTimeout(() => toast.replaceChildren(), 300);
    }, 2000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older browsers: copy through a temporary text field
      const field = document.createElement('textarea');
      field.value = url;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    showToast();
  };

  const sheet = menu && backdrop ? createSheet(button, menu, backdrop, url, copy) : null;
  if (!navigator.share) {
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-controls', 'share-menu');
    button.setAttribute('aria-expanded', 'false');
  }

  button.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return; // user closed the sheet
        // Any other failure (blocked, unsupported here): use our own sheet
      }
    }
    if (sheet) sheet.open();
    else await copy();
  });
}

/** The page's own share sheet: a bottom sheet menu with keyboard support. */
function createSheet(
  button: HTMLElement,
  menu: HTMLElement,
  backdrop: HTMLElement,
  url: string,
  copy: () => Promise<void>,
) {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opened = false;
  let running: AnimationPlaybackControls | undefined;

  const fillLinks = () => {
    const u = encodeURIComponent(url);
    const t = encodeURIComponent(document.title);
    menu.querySelectorAll<HTMLAnchorElement>('[data-share-target]').forEach((link) => {
      const build = TARGETS[link.dataset.shareTarget!];
      if (!build) return;
      link.href = build(u, t);
      // Email opens the mail app in place; the rest open in a new tab
      if (link.href.startsWith('mailto:')) link.removeAttribute('target');
    });
  };

  const open = () => {
    if (opened) return;
    opened = true;
    fillLinks(); // the title follows the current language
    running?.stop();
    menu.hidden = false;
    backdrop.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (!reduceMotion()) {
      running = animate(menu, { y: ['100%', '0%'] }, { duration: 0.28, ease: [0.22, 1, 0.36, 1] });
      animate(backdrop, { opacity: [0, 1] }, { duration: 0.2 });
    }
    items[0]?.focus();
  };

  const close = (returnFocus = true) => {
    if (!opened) return;
    opened = false;
    button.setAttribute('aria-expanded', 'false');
    if (returnFocus) button.focus({ preventScroll: true });
    running?.stop();
    if (reduceMotion()) {
      menu.hidden = true;
      backdrop.hidden = true;
      return;
    }
    animate(backdrop, { opacity: 0 }, { duration: 0.18 });
    const closing = animate(menu, { y: '100%' }, { duration: 0.2, ease: 'easeIn' });
    running = closing;
    closing.then(() => {
      if (opened) return;
      menu.hidden = true;
      backdrop.hidden = true;
    });
  };

  items.forEach((item, index) => {
    item.addEventListener('click', async (event) => {
      if (item.hasAttribute('data-share-copy')) {
        event.preventDefault();
        close();
        await copy();
      } else {
        close(false);
      }
    });
    item.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        items[(index + step + items.length) % items.length].focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        items[event.key === 'Home' ? 0 : items.length - 1].focus();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        close();
      }
    });
  });

  backdrop.addEventListener('click', () => close());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  return { open, close };
}
