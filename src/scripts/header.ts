/**
 * Show the header (small signature, backdrop, light language button) once the
 * large hero signature scrolls up into it, and hide it again on the way back.
 */
export function initHeader(): void {
  const header = document.getElementById('site-header');
  const signature = document.getElementById('hero-signature');
  if (!header || !signature) return;
  const html = document.documentElement;
  // Android and older iOS colour the status bar from theme-color: match the header
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const pageColor = themeColor?.content ?? '';
  const headerColor = getComputedStyle(html).getPropertyValue('--color-ink').trim();
  let observer: IntersectionObserver | undefined;

  const watch = () => {
    observer?.disconnect();
    // Shrink the viewport from the top by the header's height: the signature
    // "hits" the header as soon as its top edge passes the header's bottom.
    const headerBottom = header.getBoundingClientRect().bottom;
    observer = new IntersectionObserver(
      ([entry]) => {
        const hit = entry.intersectionRatio < 1 && entry.boundingClientRect.top < headerBottom;
        html.classList.toggle('show-header', hit);
        if (themeColor) themeColor.content = hit ? headerColor : pageColor;
      },
      { rootMargin: `-${Math.round(headerBottom)}px 0px 0px 0px`, threshold: [0, 1] },
    );
    observer.observe(signature);
  };

  watch();
  // Header height follows the safe area, which can change on rotation
  window.addEventListener('resize', () => watch(), { passive: true });
}
