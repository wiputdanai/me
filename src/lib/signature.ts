/**
 * Turns the Figma signature (filled outline shapes) into an inline SVG that can
 * be "written" on screen: the artwork is unchanged, but it sits under a mask
 * made of one pen stroke that follows the handwriting. Animating that stroke
 * (stroke-dashoffset, in animate.ts) uncovers the ink the way it was written.
 *
 * The pen stroke is the one from the coming soon page, drawn by hand over the
 * same signature at 230 x 43.333, and is scaled here to fit the artwork. If the
 * signature artwork ever changes shape, this path has to be redrawn.
 */
const PEN = {
  width: 230,
  height: 43.333,
  strokeWidth: 9,
  d: 'M.6 36.8C10 24 30 6 60 1.5S96 1 97.6 12.2 90 41 76.2 41.7 66 30 75.3 28.9 90 27 96.4 26.6L102.5 21 107.8 31.5 113 21 110 39.4 121.9 13.9 124.5 32.4 129.8 16.6 131.5 28C136 22 146 18 142 13.9S130 22 133.3 26.2 143 27 141.2 39.4C152 33 166 27 182.5 26.6H232',
};

export function buildSignatureSvg(raw: string, { id, className }: { id: string; className: string }): string {
  const maskId = `${id}-pen`;
  const [, width, height] = raw.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)!.map(Number);
  const scale = `${+(width / PEN.width).toFixed(4)} ${+(height / PEN.height).toFixed(4)}`;

  // pathLength="100" lets animate.ts treat the stroke as a percentage
  return raw
    .replace(
      /<svg([^>]*)>/,
      (_, attrs: string) =>
        `<svg id="${id}" class="${className}" aria-hidden="true" focusable="false"${attrs
          .replace(/\s(preserveAspectRatio|style)="[^"]*"/g, '')}>` +
        `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${width + 40}" height="${height + 40}">` +
        `<path class="sig-pen" transform="scale(${scale})" pathLength="100" d="${PEN.d}" fill="none" stroke="#fff" stroke-width="${PEN.strokeWidth}" stroke-linejoin="round" stroke-dasharray="100 200"/>` +
        `</mask></defs>`,
    )
    .replace(/<g id="Vector">/, `<g class="sig-ink" mask="url(#${maskId})">`);
}
