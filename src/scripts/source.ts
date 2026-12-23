/**
 * Where the visitor came from, and what that changes.
 *
 * bootSource runs inline in <head> before first paint: it detects the source,
 * then injects CSS that orders the sections and hides the matching social
 * button, so nothing jumps. applyOrder runs inline right after the sections
 * are parsed and moves them in the DOM, so keyboard and screen reader order
 * match what is shown. Both are serialized with toString: keep them
 * self-contained (no imports, no outer variables).
 */

export type SourceConfig = {
  /** Section order per source, from site.md; `default` for everything else. */
  order: Record<string, string[]>;
  /** The section that is always first. */
  first: string;
};

export function bootSource(config: SourceConfig): void {
  // [source, referrer hostnames (exact or subdomain), in-app user agent tokens]
  // Order matters: Threads' in-app browser also says "Instagram".
  const rules: [string, string[], string[]][] = [
    ['linkedin', ['linkedin.com', 'lnkd.in', 'com.linkedin.android'], ['LinkedInApp']],
    ['github', ['github.com'], []],
    ['threads', ['threads.net', 'threads.com'], ['Barcelona']],
    ['instagram', ['instagram.com'], ['Instagram']],
    ['x', ['t.co', 'x.com', 'twitter.com'], ['Twitter']],
    ['youtube', ['youtube.com', 'youtu.be'], []],
  ];
  const known = rules.map((rule) => rule[0]);

  let source = '';
  let param: string | null = null;
  try {
    // Testing only: ?from=linkedin overrides detection (any other value means default).
    param = new URLSearchParams(location.search).get('from');
  } catch {
    /* ignore */
  }

  if (param !== null) {
    source = known.indexOf(param) >= 0 ? param : 'default';
  } else {
    try {
      const saved = sessionStorage.getItem('from');
      if (saved && (saved === 'default' || known.indexOf(saved) >= 0)) source = saved;
    } catch {
      /* ignore */
    }
  }

  if (!source) {
    const ua = navigator.userAgent || '';
    for (const rule of rules) {
      if (rule[2].some((token) => ua.indexOf(token) >= 0)) {
        source = rule[0];
        break;
      }
    }
  }

  if (!source && document.referrer) {
    let host = '';
    try {
      host = new URL(document.referrer).hostname.toLowerCase();
    } catch {
      /* ignore */
    }
    for (const rule of rules) {
      if (rule[1].some((domain) => host === domain || host.slice(-(domain.length + 1)) === '.' + domain)) {
        source = rule[0];
        break;
      }
    }
  }

  source = source || 'default';
  try {
    sessionStorage.setItem('from', source);
  } catch {
    /* ignore */
  }

  const list = config.order[source] || config.order['default'] || [];
  const order = [config.first].concat(list.filter((id) => id !== config.first));

  const html = document.documentElement;
  html.setAttribute('data-from', source);
  html.setAttribute('data-order', order.join(' '));

  // `source` is always a known id or "default", so it is safe in a selector.
  let css = order.map((id, i) => '[data-section="' + id + '"]{order:' + i + '}').join('');
  if (source !== 'default') css += '[data-social="' + source + '"]{display:none!important}';
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

export function applyOrder(): void {
  const html = document.documentElement;
  const wrap = document.getElementById('sections');
  if (!wrap) return;
  (html.getAttribute('data-order') || '').split(' ').forEach((id) => {
    const section = wrap.querySelector('[data-section="' + id + '"]');
    if (section) wrap.appendChild(section);
  });
  const from = html.getAttribute('data-from');
  if (from && from !== 'default') {
    wrap.querySelectorAll('[data-social="' + from + '"]').forEach((el) => el.setAttribute('hidden', ''));
  }
}
