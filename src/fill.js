// Fills in a creature drawn as an outline on white: the white areas that the points `inside`
// are in, up to the lines around them. grey: w x h bytes. Returns the masks it
// found, 255 for the creature, as { mask, size }: one, two or three of them, or none.
//
// A gap in the outline lets the sky in. So if the area has a point of `sky` in it the lines are drawn thicker and
// it is tried again. Feet and a head are often closed off by lines of their own, so small areas
// straight above or below what was found are added.
export function fill(grey, w, h, inside, sky, { dark = 0.72, least = 0.08, most = 0.6 } = {}) {
  const white = Float32Array.from(grey).sort()[(grey.length * 0.6) | 0], line = Uint8Array.from(grey, (v) => (v < white * dark ? 1 : 0));
  // Every point within `by` of a 1, by rows and then by columns
  const grow = (from, by) => { const a = new Uint8Array(w * h), b = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (from[y * w + x]) for (let d = Math.max(0, x - by); d <= Math.min(w - 1, x + by); d++) a[y * w + d] = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x]) for (let d = Math.max(0, y - by); d <= Math.min(h - 1, y + by); d++) b[d * w + x] = 1;
    return b; };
  const shrink = (from, by) => grow(from.map((v) => 1 - v), by).map((v) => 1 - v);
  const found = [];
  for (const thick of [1, 2, 3]) {
    const wall = grow(line, thick), area = new Int32Array(w * h), list = [null];
    for (let i = 0; i < wall.length; i++) if (!wall[i] && !area[i]) {
      const a = [i]; area[i] = list.length;
      for (const j of a) { const x = j % w; for (const k of [x > 0 ? j - 1 : j, x < w - 1 ? j + 1 : j, j - w, j + w]) if (k >= 0 && k < w * h && !wall[k] && !area[k]) { area[k] = list.length; a.push(k); } }
      list.push(a);
    }
    const at = ([x, y]) => area[Math.round(y * h) * w + Math.round(x * w)], air = new Set(sky.map(at));
    const mask = new Uint8Array(w * h); let size = 0, left = w, right = 0, top = h, low = 0;
    for (const n of new Set(inside.map(at))) if (n && !air.has(n)) for (const i of list[n]) { mask[i] = 1; size++; const x = i % w, y = (i / w) | 0; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); low = Math.max(low, y); }
    if (size < least * w * h || size > most * w * h) continue;
    for (const a of list) if (a && a.length < 0.02 * w * h && !mask[a[0]]) {
      const x = a.reduce((s, i) => s + (i % w), 0) / a.length, y = a.reduce((s, i) => s + ((i / w) | 0), 0) / a.length;
      const foot = y > low - h * 0.1 && y < low + h * 0.09 && x > left && x < right, head = y < top + 4 && y > top - h * 0.09 && x > left && x < right;
      if (foot || head) for (const i of a) mask[i] = 1;
    }
    // Solid, but with the lines well inside it left open, so arms and a face still show
    const solid = shrink(grow(mask, thick * 2 + 2), thick + 1), deep = shrink(solid, 6), open = grow(line, 1);
    found.push({ mask: solid.map((v, i) => (v && !(deep[i] && open[i]) ? 255 : 0)), size: solid.reduce((a, v) => a + v, 0) });
  }
  return found;
}
