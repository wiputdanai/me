/**
 * Languages.
 *
 * bootLanguage runs inline in <head> before first paint (it is serialized with
 * toString, so it must stay self-contained: no imports, no outer variables).
 * initLanguageMenu runs as a normal module once the page has loaded.
 */

import { animate, type AnimationPlaybackControls } from 'motion';

const STORAGE_KEY = 'lang';

export type LanguageConfig = { langs: string[]; fallback: string };

export function bootLanguage(config: LanguageConfig): void {
  let lang: string | null = null;
  try {
    lang = localStorage.getItem('lang');
  } catch {
    /* storage blocked */
  }
  if (!lang || config.langs.indexOf(lang) < 0) {
    lang = null;
    const prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const pref of prefs) {
      const base = String(pref || '').toLowerCase().split('-')[0];
      if (config.langs.indexOf(base) >= 0) {
        lang = base;
        break;
      }
    }
  }
  lang = lang || config.fallback;
  const html = document.documentElement;
  html.setAttribute('data-lang', lang);
  html.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : lang);
}

/** Apply a language in place: visible text (via CSS), <html lang>, title and aria-labels. */
export function setLanguage(lang: string, save = true): void {
  const html = document.documentElement;
  html.dataset.lang = lang;
  html.lang = lang === 'zh' ? 'zh-Hans' : lang;

  const title = document.querySelector<HTMLTitleElement>('title');
  const localizedTitle = title?.getAttribute(`data-title-${lang}`);
  if (title && localizedTitle) title.textContent = localizedTitle;

  document.querySelectorAll<HTMLElement>('[data-aria-en]').forEach((el) => {
    const label = el.getAttribute(`data-aria-${lang}`) || el.getAttribute('data-aria-en');
    if (label) el.setAttribute('aria-label', label);
  });

  document.querySelectorAll<HTMLElement>('[data-lang-option]').forEach((option) => {
    option.setAttribute('aria-checked', String(option.dataset.langOption === lang));
  });

  if (save) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
  }
}

export function initLanguageMenu(): void {
  const button = document.getElementById('language-button');
  const menu = document.getElementById('language-menu');
  if (!button || !menu) return;
  const options = [...menu.querySelectorAll<HTMLButtonElement>('[data-lang-option]')];

  // Sync labels and the checked item with the language chosen before paint.
  setLanguage(document.documentElement.dataset.lang || 'en', false);

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opened = false;
  let running: AnimationPlaybackControls | undefined;

  const isOpen = () => opened;
  const open = () => {
    opened = true;
    running?.stop();
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (reduceMotion()) {
      menu.style.opacity = '';
      menu.style.transform = '';
    } else {
      running = animate(
        menu,
        { opacity: [0, 1], y: [-8, 0], scale: [0.96, 1] },
        // Movement settles quickly; the fade gets its own gentler curve so it is visible
        { duration: 0.22, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.18, ease: 'easeOut' } },
      );
    }
    (options.find((o) => o.getAttribute('aria-checked') === 'true') ?? options[0])?.focus();
  };
  const close = (returnFocus = false) => {
    if (!opened) return;
    opened = false;
    button.setAttribute('aria-expanded', 'false');
    if (returnFocus) button.focus();
    running?.stop();
    if (reduceMotion()) {
      menu.hidden = true;
      return;
    }
    const closing = animate(menu, { opacity: 0, y: -8, scale: 0.96 }, { duration: 0.14, ease: 'easeIn' });
    running = closing;
    closing.then(() => {
      if (!opened) menu.hidden = true;
    });
  };

  button.addEventListener('click', () => (isOpen() ? close() : open()));

  options.forEach((option, index) => {
    option.addEventListener('click', () => {
      setLanguage(option.dataset.langOption!);
      close(true);
    });
    option.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        options[(index + step + options.length) % options.length].focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        options[event.key === 'Home' ? 0 : options.length - 1].focus();
      } else if (event.key === 'Tab') {
        close();
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close(true);
  });
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Node;
    if (isOpen() && !menu.contains(target) && !button.contains(target)) close();
  });
}
