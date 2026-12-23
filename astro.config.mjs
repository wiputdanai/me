// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import zhFontSubset from './scripts/subset-zh-font.mjs';

// Static output, no adapter: Cloudflare serves ./dist as Workers static assets.
export default defineConfig({
  output: 'static',
  integrations: [zhFontSubset()],
  vite: {
    plugins: [tailwindcss()],
  },
});
