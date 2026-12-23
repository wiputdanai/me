// Builds a small IBM Plex Sans SC subset holding only the Chinese characters the
// site actually shows (taken from me.md and src/site.md), so visitors never
// download the full 3.6 MB font. Runs from an Astro integration on every
// `astro dev` / `astro build`, and can be run alone with `npm run fonts`.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const root = new URL('../', import.meta.url);
const source = new URL('src/assets/fonts/source/ibm-plex-sans-sc-400.woff2', root);
const output = new URL('src/assets/fonts/generated/ibm-plex-sans-sc-400-subset.woff2', root);
export const contentFiles = ['me.md', 'src/site.md'].map((f) => fileURLToPath(new URL(f, root)));

export async function subsetZhFont() {
  const text = (await Promise.all(contentFiles.map((f) => readFile(f, 'utf8')))).join('');
  // CJK ideographs, CJK punctuation and full-width forms.
  const chars = [
    ...new Set(text.match(/[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/gu) ?? []),
  ];
  const subset = await subsetFont(await readFile(source), chars.join(''), { targetFormat: 'woff2' });
  await mkdir(new URL('.', output), { recursive: true });
  await writeFile(output, subset);
  return { chars: chars.length, bytes: subset.length };
}

/** Astro integration: regenerate the subset at startup and when content changes in dev. */
export default function zhFontSubset() {
  return {
    name: 'zh-font-subset',
    hooks: {
      'astro:config:setup': async ({ logger, addWatchFile }) => {
        const { chars, bytes } = await subsetZhFont();
        logger.info(`IBM Plex Sans SC subset: ${chars} characters, ${(bytes / 1024).toFixed(1)} KB`);
        contentFiles.forEach((f) => addWatchFile(f));
      },
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chars, bytes } = await subsetZhFont();
  console.log(`IBM Plex Sans SC subset: ${chars} characters, ${(bytes / 1024).toFixed(1)} KB`);
}
