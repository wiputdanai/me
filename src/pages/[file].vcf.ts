import type { APIRoute, GetStaticPaths } from 'astro';
import { buildVcard, vcardFile } from '../lib/vcard';

// One static file, named after name.en in me.md (e.g. /Wiputdanai-Pinkaew.vcf)
export const getStaticPaths = (() => [{ params: { file: vcardFile.replace(/\.vcf$/, '') } }]) satisfies GetStaticPaths;

export const GET: APIRoute = () =>
  new Response(buildVcard(), {
    headers: { 'Content-Type': 'text/vcard; charset=utf-8' },
  });
