![me](github/banner.png)

A **single-page link-in-bio site** for [me.wiputdanai.com](https://me.wiputdanai.com), built with **Astro**, **Tailwind CSS** and **Motion**, and served from **Cloudflare Workers**.

The page knows where you came from: open it from LinkedIn and the links come first, open it from Instagram and the Instagram button steps aside. It speaks **English**, **Thai** and **Chinese**, and everything you read on it lives in two Markdown files.

---

## Features

- **Reorders by traffic source**: detected from the referrer or in-app browser, or forced with `?from=linkedin`
- **Three languages**: picks the visitor's language, remembers their choice
- **Signature animation**: written along its strokes, with a loader that writes and erases it on slow connections
- **Save contact**: a generated vCard (`.vcf`) with phone, email and socials
- **Share**: native share sheet, or the page's own (LINE, Facebook, X, WhatsApp, email, copy link) where the browser has none
- **Link preview**: a banner, title and bio when the link is shared in chats and social apps
- **Accessible**: keyboard friendly, screen reader labels, reduced-motion support, no-JS fallback
- **Self-hosted fonts**: no Google Fonts or third-party CDNs

## Project Structure

```
.
├── me.md                     # name, bio, phone, email, social and link URLs
├── src/
│   ├── site.md               # labels (en/th/zh), languages, section order per source
│   ├── pages/
│   │   ├── index.astro       # the page
│   │   └── [file].vcf.ts     # vCard download
│   ├── scripts/              # language, source, header, share, animation
│   ├── lib/                  # i18n, vCard and signature helpers
│   ├── styles/global.css
│   └── assets/               # photo, signature, icons, fonts
├── scripts/
│   └── subset-zh-font.mjs    # trims the Chinese font on every build
├── public/
│   ├── og.png                # link preview banner (1200×630)
│   └── _headers
└── wrangler.jsonc            # Cloudflare deploy and custom domain
```

## Usage

### Edit Content

No code changes needed. Edit and push, and the site rebuilds.

- `me.md`: name, bio, phone, email, social and link URLs. An empty social link hides its button.
- `src/site.md`: button labels in each language, share sheet options, and which section comes first for each source.

### Run Locally

Install dependencies:

```bash
npm install
```

Start the dev server at http://localhost:4321:

```bash
npm run dev
```

Build to `./dist` and type check:

```bash
npm run build
npm run check
```

Try the source rules with `?from=linkedin` (also `github`, `instagram`, `threads`, `x`, `youtube`).

## Credits

Thanks to:

- [IBM Plex Sans](https://github.com/IBM/plex) and [IBM Plex Sans SC](https://github.com/IBM/plex) by IBM, for Latin and Chinese text
- [Anuphan](https://github.com/cadsondemak/Anuphan) by Cadson Demak, for Thai text
- [Iconoir](https://iconoir.com) by Luca Burgio, for the icons

The fonts are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org) (licence files in `src/assets/fonts`), and Iconoir under the [MIT License](https://github.com/iconoir-icons/iconoir/blob/main/LICENSE).

## License

The source code is released under the [MIT License](LICENSE). The photo, signature, banners and personal details are not covered by it and remain all rights reserved.
