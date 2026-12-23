/**
 * Turns the Figma signature (filled outline shapes) into an inline SVG that can
 * be "written" on screen: the artwork is unchanged, but it sits under a mask
 * made of strokes that follow each shape's outline. Animating those strokes
 * (stroke-dashoffset) reveals the ink along the trace of the signature.
 *
 * Mask strokes are ordered left to right, the way the signature is written, and
 * each is drawn starting from the end nearest the left.
 */
type Trace = { d: string; minX: number; maxX: number; startX: number };

type Point = [number, number];
type Segment = { cmd: 'C' | 'L'; points: Point[] }; // last point is the end point

/** Parse one closed subpath (Figma exports absolute M/C/L/Z only). */
function parse(d: string): { start: Point; segments: Segment[] } {
  const tokens = d.match(/[MCLZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let i = 0;
  const num = () => Number(tokens[i++]);
  const point = (): Point => [num(), num()];
  let start: Point = [0, 0];
  const segments: Segment[] = [];
  let cmd = '';
  while (i < tokens.length) {
    if (/[MCLZ]/i.test(tokens[i])) cmd = tokens[i++].toUpperCase();
    if (cmd === 'M') {
      start = point();
      cmd = 'L'; // extra pairs after M are lines
    } else if (cmd === 'C') segments.push({ cmd: 'C', points: [point(), point(), point()] });
    else if (cmd === 'L') segments.push({ cmd: 'L', points: [point()] });
    else if (cmd === 'Z') cmd = '';
    else i++;
  }
  return { start, segments };
}

const fmt = ([x, y]: Point) => `${+x.toFixed(4)} ${+y.toFixed(4)}`;

/**
 * Restart a closed outline at its leftmost vertex, so its mask stroke begins
 * at the left tip of the shape the way a pen would. The shape is unchanged.
 */
function traceOf(d: string): Trace {
  const { start, segments } = parse(d);
  const ends = [start, ...segments.map((s) => s.points[s.points.length - 1])];
  const xs = segments.flatMap((s) => s.points.map((p) => p[0])).concat(start[0]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  if (!segments.length) return { d, minX, maxX, startX: start[0] };

  // Close the loop explicitly so it can be rotated
  const last = ends[ends.length - 1];
  const loop = [...segments];
  if (last[0] !== start[0] || last[1] !== start[1]) loop.push({ cmd: 'L', points: [start] });
  const vertices = [start, ...loop.map((s) => s.points[s.points.length - 1])].slice(0, loop.length);

  let k = 0;
  vertices.forEach((v, idx) => {
    if (v[0] < vertices[k][0]) k = idx;
  });
  const rotated = [...loop.slice(k), ...loop.slice(0, k)];
  const newD =
    `M${fmt(vertices[k])}` + rotated.map((s) => `${s.cmd}${s.points.map(fmt).join(' ')}`).join('') + 'Z';
  return { d: newD, minX, maxX, startX: vertices[k][0] };
}

export function buildSignatureSvg(
  raw: string,
  { id, className, strokeWidth }: { id: string; className: string; strokeWidth: number },
): string {
  const maskId = `${id}-trace`;

  const traces = [...raw.matchAll(/<path[^>]*\sd="([^"]+)"/g)]
    .flatMap((m) => m[1].match(/M[^M]*/g) ?? [])
    .map(traceOf)
    .sort((a, b) => a.minX - b.minX);

  const maskPaths = traces
    .map((t) => {
      // Draw from whichever end of the outline starts nearer the left edge
      const reverse = t.startX - t.minX > t.maxX - t.startX;
      return `<path class="sig-trace"${reverse ? ' data-rev=""' : ''} d="${t.d}"/>`;
    })
    .join('');

  return raw
    .replace(
      /<svg([^>]*)>/,
      (_, attrs: string) =>
        `<svg id="${id}" class="${className}" aria-hidden="true" focusable="false"${attrs
          .replace(/\s(preserveAspectRatio|style)="[^"]*"/g, '')}>` +
        `<defs><mask id="${maskId}">` +
        `<g fill="none" stroke="#fff" stroke-width="${strokeWidth}" stroke-linecap="butt" stroke-linejoin="round">${maskPaths}</g>` +
        `</mask></defs>`,
    )
    .replace(/<g id="Vector">/, `<g mask="url(#${maskId})">`);
}
