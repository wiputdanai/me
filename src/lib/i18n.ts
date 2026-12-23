import { frontmatter as site } from '../site.md';

export type Lang = 'en' | 'th' | 'zh';
export type Localized = Partial<Record<Lang, string | null>>;

/** Supported languages, in menu order, from site.md. */
export const LANGS = Object.keys(site.languages) as Lang[];
export const DEFAULT_LANG: Lang = site.defaultLang ?? 'en';

/** A localized value, falling back to English when empty. */
export const pick = (value: Localized | string | null | undefined, lang: Lang): string => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return String(value[lang] || value.en || '');
};

/** BCP 47 tag for <html lang> and lang attributes. */
export const langTag = (lang: Lang): string => (lang === 'zh' ? 'zh-Hans' : lang);
