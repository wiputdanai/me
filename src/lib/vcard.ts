import { frontmatter as me } from '../../me.md';

/** Contact card owner name (always English) and the matching .vcf file name. */
export const cardName = String(me.name?.en ?? '').trim();
export const vcardFile = `${cardName.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'contact'}.vcf`;

const escape = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

/** vCard 3.0 built from me.md. Lines end in CRLF as the spec requires. */
export function buildVcard(): string {
  const parts = cardName.split(/\s+/);
  const family = parts.length > 1 ? parts.pop()! : '';
  const given = parts.join(' ');
  const phone = String(me.phone ?? '').replace(/\s+/g, '');
  const email = String(me.email ?? '').trim();
  const website = me.links?.website ? String(me.links.website) : '';
  const social = Object.entries((me.social ?? {}) as Record<string, string | null>).filter(([, url]) => url);

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escape(family)};${escape(given)};;;`,
    `FN:${escape(cardName)}`,
    phone && `TEL;TYPE=CELL:${phone}`,
    email && `EMAIL;TYPE=INTERNET:${email}`,
    website && `URL:${website}`,
    ...social.map(([network, url]) => `X-SOCIALPROFILE;TYPE=${network}:${url}`),
    'END:VCARD',
  ].filter(Boolean);
  return lines.join('\r\n') + '\r\n';
}
