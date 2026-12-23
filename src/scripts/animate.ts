/**
 * Animation (Motion).
 *
 * bootMotion runs inline in <head>. Unless the visitor prefers reduced motion,
 * it adds `anim` and `loading` to <html>: CSS then shows the loader screen and
 * holds the signature and buttons in their start state, so nothing flashes
 * while assets are still arriving. If this module has not started within 3
 * seconds (script error, blocked request), both classes are removed and the
 * page shows as normal: content never stays hidden.
 *
 * initAnimations waits for the photo, fonts and images:
 * - Fast (ready within LOADER_DELAY_MS): the plain backdrop lifts unnoticed and
 *   the hero signature writes itself on the page. No loading screen.
 * - Slow: the loader appears, writing and erasing the signature until
 *   everything has loaded, then fades; the hero signature is then simply shown,
 *   since the loader already wrote it.
 * It runs after the inline source reordering, so sections already sit in
 * their final order when anything moves.
 */
import { animate, inView, press, stagger } from 'motion';

/** Loads faster than this never see the loading screen. */
const LOADER_DELAY_MS = 500;
/** Longest the loader may stay up, even if something never finishes loading. */
const MAX_LOADING_MS = 8000;

export function bootMotion(): void {
  const html = document.documentElement;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  html.classList.add('anim', 'loading');
  window.setTimeout(() => {
    if (!html.classList.contains('anim-ready')) html.classList.remove('anim', 'loading');
  }, 3000);
}

export async function initAnimations(): Promise<void> {
  const html = document.documentElement;
  if (!html.classList.contains('anim')) return; // reduced motion, or the safety timer already fired
  html.classList.add('anim-ready');

  // The page starts animating just before the loader fades, so the loader's
  // signature crossfades into the hero's instead of leaving a gap.
  await runLoader(document.getElementById('loader'), document.getElementById('loader-signature'), startPageAnimations);
}

/* ------------------------------------------------------------------ loader */

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Resolves once every image (hero photo included) and every font has loaded. */
function assetsReady(): Promise<void> {
  const loaded =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
  return Promise.all([loaded, document.fonts?.ready]).then(() => undefined);
}

/** Calls reveal(loaderShown) once assets are ready, right before the loader fades. */
async function runLoader(
  loader: HTMLElement | null,
  svg: HTMLElement | null,
  reveal: (loaderShown: boolean) => void,
): Promise<void> {
  const html = document.documentElement;
  if (!loader || !html.classList.contains('loading')) return reveal(false);

  let ready = false;
  const done = Promise.race([assetsReady(), sleep(MAX_LOADING_MS)]).then(() => {
    ready = true;
  });

  // Fast load: only the plain backdrop was up, so lift it and let the page animate.
  await Promise.race([done, sleep(LOADER_DELAY_MS)]);

  const writer = svg && !ready ? signatureWriter(svg) : null;
  if (writer) {
    // Write, pause, erase backwards, repeat, until everything has loaded.
    // Loading that finishes mid-write lets the write complete, so the full
    // signature hands over to the hero's; otherwise the loader leaves at once.
    while (!ready) {
      await writer.write(1.4);
      if (ready) break;
      await Promise.race([sleep(350), done]);
      if (ready) break;
      await writer.erase(0.9);
      await Promise.race([sleep(200), done]);
    }
  }
  await done;

  reveal(writer !== null);
  await animate(loader, { opacity: [1, 0] }, { duration: writer ? 0.4 : 0.2, ease: 'easeOut' });
  html.classList.remove('loading');
  loader.style.opacity = '';
}

/* --------------------------------------------------------- page animations */

function startPageAnimations(loaderShown: boolean): void {
  // Hero signature: written on the page, unless the loader already wrote it
  const hero = document.getElementById('hero-signature');
  if (hero) {
    const writer = signatureWriter(hero);
    if (loaderShown) writer.show();
    else void writer.write(2, 0.15);
  }

  // Swipe arrow: gentle bounce, three times (under 5s, so it needs no pause control: WCAG 2.2.2)
  const arrow = document.getElementById('swipe-arrow');
  if (arrow) {
    animate(arrow, { y: [0, 4, 0] }, { duration: 1.6, ease: 'easeInOut', repeat: 2, delay: 1 });
  }

  // Buttons: staggered fade-up as each section enters the screen
  document.querySelectorAll<HTMLElement>('[data-section]').forEach((section) => {
    inView(
      section,
      () => {
        const items = [...section.children].filter((el) => !(el as HTMLElement).hidden);
        animate(items, { opacity: [0, 1], y: [16, 0] }, { duration: 0.5, ease: 'easeOut', delay: stagger(0.07) });
      },
      { amount: 0.15 },
    );
  });

  // Press: slight scale down
  press('[data-press]', (element) => {
    animate(element, { scale: 0.97 }, { duration: 0.1 });
    return () => animate(element, { scale: 1 }, { duration: 0.2 });
  });
}

/* --------------------------------------------------------------- signature */

/**
 * Writes and erases a signature built by src/lib/signature.ts. Each mask
 * stroke follows a shape's outline, which runs out along one edge and back
 * along the other, so the ink is fully revealed about halfway through each
 * stroke: the next stroke starts at that point to keep the pen moving.
 *
 * One eased progress value (ease-in-out) drives every stroke, so the pen starts
 * slowly, speeds up through the middle and slows into the final dot, without
 * stuttering at each letter. Erasing plays the same pen backwards.
 */
function signatureWriter(svg: HTMLElement) {
  const traces = [...svg.querySelectorAll<SVGPathElement>('.sig-trace')];

  // Lay the strokes out on a shared timeline measured in pen distance
  let cursor = 0;
  const plan = traces.map((path) => {
    const length = path.getTotalLength();
    const from = path.hasAttribute('data-rev') ? -length : length;
    // Real lengths (not pathLength="1"), so dash maths stays precise and no
    // slivers show at sharp corners ahead of the pen.
    path.style.strokeDasharray = `${length} ${length + 1}`;
    path.style.strokeDashoffset = String(from);
    const step = { path, from, start: cursor, length };
    cursor += length / 2;
    return step;
  });
  const end = plan.length ? cursor + plan[plan.length - 1].length / 2 : 0;

  const draw = (pen: number) => {
    for (const { path, from, start, length } of plan) {
      const t = Math.min(Math.max((pen - start) / length, 0), 1);
      path.style.opacity = t > 0 ? '1' : '0';
      path.style.strokeDashoffset = String(from * (1 - t));
    }
  };

  // A long outline can still be on its (invisible) return edge when the pen
  // reaches the end dot: finish every stroke fully.
  const show = () => {
    for (const { path } of plan) {
      path.style.opacity = '1';
      path.style.strokeDashoffset = '0';
    }
  };

  return {
    show,
    async write(duration: number, delay = 0) {
      await animate(0, end, { duration, delay, ease: 'easeInOut', onUpdate: draw });
      show();
    },
    async erase(duration: number) {
      await animate(end, 0, { duration, ease: 'easeInOut', onUpdate: draw });
    },
  };
}
