/**
 * Keeps the page feeling like an app: no right-click or long-press menu, and no
 * dragging images or links out. Text selection, iOS callouts and direct presses
 * on images are turned off in global.css ("Protection").
 *
 * This only deters casual saving: the browser has to download the photo to show it.
 */
export function initProtection(): void {
  for (const type of ['contextmenu', 'dragstart']) {
    document.addEventListener(type, (event) => event.preventDefault());
  }
}
