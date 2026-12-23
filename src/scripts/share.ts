/** "Share my profile": native share sheet, falling back to copying the link. */
export function initShare(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-action="share"]');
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

  button.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return; // user closed the sheet
      }
    }
    await copy();
  });
}
