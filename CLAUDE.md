# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Single-page link-in-bio site for me.wiputdanai.com. Astro (static output, no adapter) + Tailwind CSS 4 + Motion, served from `./dist` as Cloudflare Workers static assets (`wrangler.jsonc`, custom domain attached on deploy).

## Commands

```bash
npm run dev       # dev server, http://localhost:4321
npm run build     # static build to ./dist (also subsets the Chinese font)
npm run check     # astro check: the only type/lint gate
npm run preview   # serve ./dist
npm run fonts     # run the Chinese font subset on its own
npx wrangler deploy --dry-run   # validate the Cloudflare config
```

Astro 7 runs `astro dev` as a background daemon: stop it with `npx astro dev stop`, read output with `npx astro dev logs`.

There is no test suite in the repo. Verify changes in a browser (e.g. Playwright against the dev server). Source rules can be forced with `?from=linkedin|github|instagram|threads|x|youtube`.

## Content lives in Markdown, not components

- `me.md`: the owner's personal data (names per language, bio, phone, email, social URLs, link URLs). The owner edits this file directly: never move, rename or overwrite its values. An empty social URL hides that button.
- `src/site.md`: UI labels per language, the language list, link/contact definitions (by `id`, matched to URLs in `me.md`), social names, and section `order` per traffic source.

Components must not hardcode visible text, personal info or URLs: add them to these files instead. Adding a language means adding it to `languages` and to every label map; `src/lib/i18n.ts` falls back to `en`.

## Architecture

**i18n without JS-rendered text.** `src/components/T.astro` renders every language as `<span data-l lang>`; CSS in `global.css` shows only the span matching `html[data-lang]`. Switching language just changes that attribute (plus title and `data-aria-*` labels), in `src/scripts/language.ts`.

**Pre-paint boot scripts.** `bootLanguage`, `bootSource` and `bootMotion` are self-contained functions that `index.astro` inlines into `<head>` via `Function.toString()`, so they run before first paint. Because they are stringified, they cannot reference imports or anything outside their own body. `applyOrder` is inlined the same way right after the sections.

**Traffic-source ordering** (`src/scripts/source.ts`): referrer hostname (exact or subdomain match) and in-app user-agent tokens (Threads checked before Instagram) pick a source; `?from=` overrides; the result persists in `sessionStorage`. Injected CSS sets section order and hides the visitor's own social button, then the DOM is reordered so tab order matches.

**Signature animation.** `src/lib/signature.ts` turns the Figma signature SVG into an inline SVG whose artwork (`.sig-ink`) is masked by one hand-drawn pen stroke (`.sig-pen`, borrowed from the coming soon page and scaled to fit); if the artwork changes shape, that path must be redrawn. `src/scripts/animate.ts` animates the stroke's dash offset and drops the mask once written. The same writer powers the loader (`#loader`, writes/erases until assets load) and the hero signature.

**Loading and animation flow** (`animate.ts`): `bootMotion` adds `anim` + `loading` to `<html>` (skipped for reduced motion) with a 3s safety timer that removes them if the module never starts. If assets are ready within `LOADER_DELAY_MS` there is no visible loader and the hero signature writes itself; otherwise the loader animates until load (capped at `MAX_LOADING_MS`) and the hero is shown already drawn. CSS hides the signature (`.sig-pen` undrawn) and section children while `html.anim` is set, so content must never depend on JS to become visible beyond these timers.

**Header** (`src/scripts/header.ts`): an IntersectionObserver on `#hero-signature` toggles `html.show-header` when the signature reaches the fixed header. The black `#header-backdrop` is a separate element on purpose: iOS Safari puts a flat colour behind the status bar whenever anything fixed touches the top edge, so nothing else fixed may sit at `top: 0`.

**Photo behind the iPhone status bar** (`src/scripts/bleed.ts`, inlined like the boot scripts): Safari only shows content there once the page is scrolled, so on iOS the hero has an extra `--bleed` strip of photo on top and the page opens scrolled past it. Test changes in the iOS Simulator; desktop browsers don't reproduce this.

**Protection** (`src/scripts/protect.ts` plus the "Protection" block in `global.css`): right-click, long-press menus, text selection and image dragging are disabled across the page at the owner's request.

**Responsive column.** The page is one column sized by `--col` in `global.css` (fills phones up to 480px, widens with height to 600px on tablets). Body and small text use the `text-body` / `text-small` utilities, which scale with the column (`cqw`) and keep rem minimums.

**vCard.** `src/pages/[file].vcf.ts` + `src/lib/vcard.ts` generate a vCard 3.0 (CRLF) from `me.md`; `public/_headers` sets its content type.

## Fonts and assets

- All fonts are self-hosted in `src/assets/fonts` (no Google Fonts or CDNs): IBM Plex Sans (Latin), Anuphan (Thai), IBM Plex Sans SC (Chinese).
- `scripts/subset-zh-font.mjs` is an Astro integration that subsets the Chinese font to the CJK characters in `me.md` and `src/site.md` on every build, into `src/assets/fonts/generated/` (gitignored). It runs inside `astro build`, so Cloudflare's `npx astro build` picks it up.
- Icons in `src/assets/icons` are from Iconoir: reuse them, don't redraw.
- The Figma file is a visual reference, not a pixel-exact target.

## Deploy

Cloudflare Workers Builds from GitHub: build command `npx astro build`, deploy command `npx wrangler deploy`. The repo must stay SHA-1 (Workers Builds cannot clone SHA-256 repositories).

## Licensing

Code is MIT. The photo, signature SVGs, `github/banner.png`, `public/og.png` and personal details in `me.md` / `src/site.md` are all rights reserved (see `LICENSE`).
