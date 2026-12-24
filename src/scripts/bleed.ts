/**
 * Photo behind the iPhone status bar.
 *
 * At scroll position 0, Safari (iOS 26+) always fills the area around the
 * Dynamic Island with a flat colour; page content only shows there once it has
 * scrolled up into it. So on iOS the hero gets an extra strip of photo on top
 * (--bleed in global.css), the page opens scrolled past that strip, and it
 * settles back there whenever a scroll ends inside it. Elsewhere --bleed is 0
 * and this does nothing.
 *
 * Inlined by index.astro via toString(): it must not use anything outside its body.
 */
export function bootBleed(): void {
  const bleed = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bleed'), 10);
  if (!bleed) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settle = (behavior: ScrollBehavior) => {
    if (window.scrollY < bleed) window.scrollTo({ top: bleed, behavior });
  };
  settle('instant');
  window.addEventListener('pageshow', () => settle('instant'));
  window.addEventListener('scrollend', () => settle(reduced ? 'instant' : 'smooth'));
}
