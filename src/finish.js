import { draw } from './models';
import { clamp, bitmap } from './roomdata';
export function copy(src) {
  const c = draw(src.width, src.height);
  c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0);
  return c;
}
export function box(mask) {
  const w = mask.width,
    h = mask.height,
    a = mask.getContext('2d').getImageData(0, 0, w, h).data;
  let x = w,
    y = h,
    r = 0,
    b = 0,
    n = 0;
  for (let i = 0; i < w * h; i++)
    if (a[4 * i + 3] > 48) {
      const u = i % w,
        v = Math.floor(i / w);
      x = Math.min(x, u);
      r = Math.max(r, u);
      y = Math.min(y, v);
      b = Math.max(b, v);
      n++;
    }
  if (n < 9) throw Error('Seçim çok küçük. Çevresini işaretle.');
  const cut = draw(r - x + 1, b - y + 1);
  cut.getContext('2d').drawImage(mask, -x, -y);
  return { x, y, w: cut.width, h: cut.height, cut, portion: n / (w * h) };
}
// Repair only selected pixels. Score intact candidate patches at the boundary,
// then copy real details with integer translations. Thin gaps use the closest intact texel.
export function repair(source, mask, rect, mode, colour, origin) {
  const W = source.width,
    H = source.height,
    { x, y, w, h } = rect;
  const s = source.getContext('2d').getImageData(0, 0, W, H).data;
  const m = mask.getContext('2d').getImageData(0, 0, W, H).data;
  let out = draw(w, h),
    ctx = out.getContext('2d'),
    data = ctx.createImageData(w, h),
    a = data.data;
  let delta = null,
    score = Infinity;
  const opaque = (i) => m[i * 4 + 3] > 30;
  if (mode === 'sample')
    delta = [
      Math.round(origin[0] * W - x - w / 2),
      Math.round(origin[1] * H - y - h / 2),
    ];
  if (mode === 'auto') {
    const outline = [],
      check = [];
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        let p = j * W + i;
        if (!opaque(p)) continue;
        if (
          (i - x) % Math.max(1, Math.round(w / 20)) === 0 &&
          (j - y) % Math.max(1, Math.round(h / 20)) === 0
        )
          check.push(p);
        if (i > 0 && !opaque(p - 1)) outline.push(p - 1);
        else if (i < W - 1 && !opaque(p + 1)) outline.push(p + 1);
        else if (j > 0 && !opaque(p - W)) outline.push(p - W);
        else if (j < H - 1 && !opaque(p + W)) outline.push(p + W);
      }
    const candidates = (n, size, lo, hi) => {
      const v = new Set([0, lo, hi]);
      for (let r of [-1, 1])
        for (let i = size; i < n; i += Math.max(4, Math.round(n / 38)))
          if (i * r >= lo && i * r <= hi) v.add(i * r);
      return [...v];
    };
    const xs = candidates(W, w, -x, W - x - w),
      ys = candidates(H, h, -y, H - y - h);
    for (let dx of xs)
      for (let dy of ys) {
        if (!dx && !dy) continue;
        const shift = dy * W + dx;
        if (check.some((p) => opaque(p + shift))) continue;
        let total = 0,
          num = 0;
        for (
          let i = 0;
          i < outline.length;
          i += Math.max(1, Math.floor(outline.length / 220))
        ) {
          const p = outline[i],
            q = p + shift;
          if (
            q < 0 ||
            q >= W * H ||
            opaque(q) ||
            Math.abs((q % W) - (p % W) - dx) > 0
          )
            continue;
          for (let c = 0; c < 3; c++)
            total += Math.abs(s[p * 4 + c] - s[q * 4 + c]);
          num++;
        }
        const err = total / (num || 1) + 0.026 * Math.hypot(dx, dy);
        if (num && err < score) {
          score = err;
          delta = [dx, dy];
        }
      }
  }
  let nearest;
  function fallback(p) {
    if (!nearest) {
      nearest = new Int32Array(W * H).fill(-1);
      const q = new Int32Array(W * H);
      let t = 0;
      for (let k = 0; k < W * H; k++)
        if (!opaque(k)) {
          nearest[k] = k;
          q[t++] = k;
        }
      function add(k, i) {
        if (nearest[k] === -1) {
          nearest[k] = nearest[i];
          q[t++] = k;
        }
      }
      for (let i = 0; i < t; i++) {
        const k = q[i];
        if (k % W) add(k - 1, k);
        if (k % W < W - 1) add(k + 1, k);
        if (k >= W) add(k - W, k);
        if (k < (H - 1) * W) add(k + W, k);
      }
    }
    return nearest[p];
  }
  const tone = [1, 3, 5].map((n) => parseInt(colour.slice(n, n + 2), 16));
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = (y + j) * W + x + i,
        o = (j * w + i) * 4;
      if (!m[4 * p + 3]) continue;
      let q = -1;
      if (delta) {
        const u = x + i + delta[0],
          v = y + j + delta[1];
        if (u >= 0 && u < W && v >= 0 && v < H && !opaque(v * W + u))
          q = v * W + u;
      }
      if (q < 0 && mode !== 'solid') q = fallback(p);
      for (let c = 0; c < 3; c++) a[o + c] = q < 0 ? tone[c] : s[4 * q + c];
      a[o + 3] = m[4 * p + 3];
    }
  ctx.putImageData(data, 0, 0);
  return out;
}
export function coat(base, paint, pattern, mask, dims, start) {
  const c = copy(base),
    w = c.width,
    h = c.height,
    layer = draw(w, h),
    d = layer.getContext('2d');
  if (pattern) {
    const size = paint.tile,
      repH = (size * pattern.height) / pattern.width;
    const fill = d.createPattern(pattern, 'repeat');
    const m = new DOMMatrix()
      .scale(w / dims[0], h / dims[1])
      .translate(paint.x - start, paint.y + dims[1])
      .rotate(paint.turn)
      .scale(size / pattern.width, repH / pattern.height);
    fill.setTransform(m);
    d.fillStyle = fill;
  } else d.fillStyle = paint.colour;
  d.fillRect(0, 0, w, h);
  if (paint.shade) {
    d.globalCompositeOperation = 'luminosity';
    d.globalAlpha = 0.34;
    d.drawImage(base, 0, 0);
    d.globalAlpha = 1;
  }
  if (mask) {
    d.globalCompositeOperation = 'destination-in';
    d.drawImage(mask, 0, 0, w, h);
  }
  let ctx = c.getContext('2d');
  ctx.globalAlpha = paint.opacity / 100;
  ctx.drawImage(layer, 0, 0);
  ctx.globalAlpha = 1;
  layer.width = 1;
  return c;
}
export async function composite(base, edits, face, dims) {
  let c = base;
  for (const e of edits) {
    if (e.hidden || !e.faces.includes(face)) continue;
    if (e.type === 'patch') {
      if (c === base) c = copy(c);
      c.getContext('2d').drawImage(await bitmap(e.patch), e.x, e.y);
    } else {
      let start = e.faces
        .slice(0, e.faces.indexOf(face))
        .reduce((v, k) => v + dims[k][0], 0);
      const prev = c;
      c = coat(
        c,
        e,
        e.pattern ? await bitmap(e.pattern, 1600) : null,
        e.mask ? await bitmap(e.mask) : null,
        dims[face],
        start + (e.offset || 0),
      );
      if (prev !== base) prev.width = 1;
    }
  }
  return c;
}

// Select only the connected colour island under the user's finger, leaving detached objects alone.
export function island(source, u, v, tolerance = 36) {
  const { width: w, height: h } = source,
    ctx = source.getContext('2d'),
    buf = ctx.getImageData(0, 0, w, h),
    a = buf.data;
  const start =
    Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w));
  const [r, g, b] = a.slice(start * 4, start * 4 + 3);
  const seen = new Uint8Array(w * h),
    queue = new Int32Array(w * h);
  let count = 0;
  function visit(p) {
    if (seen[p]) return;
    seen[p] = 1;
    const k = p * 4;
    if (
      a[k + 3] > 15 &&
      Math.max(
        Math.abs(a[k] - r),
        Math.abs(a[k + 1] - g),
        Math.abs(a[k + 2] - b),
      ) <= tolerance
    ) {
      seen[p] = 2;
      queue[count++] = p;
    }
  }
  visit(start);
  for (let i = 0; i < count; i++) {
    const k = queue[i];
    if (k % w) visit(k - 1);
    if (k % w < w - 1) visit(k + 1);
    if (k >= w) visit(k - w);
    if (k < w * (h - 1)) visit(k + w);
  }
  if (count < 5) throw Error('Renk alanı çok küçük. Toleransı artır.');
  for (let k = 0; k < w * h; k++) if (seen[k] !== 2) a[4 * k + 3] = 0;
  let out = draw(w, h);
  out.getContext('2d').putImageData(buf, 0, 0);
  return out;
}
// A separable max filter expands the repair boundary without enlarging the movable cutout.
export function expand(mask, r) {
  if (!r) return mask;
  const { width: w, height: h } = mask;
  const tmp = new Uint8Array(w * h),
    buf = mask.getContext('2d').getImageData(0, 0, w, h),
    data = buf.data;
  for (let y = 0; y < h; y++) {
    let top = 0;
    for (let x = -r; x < w; x++) {
      if (x + r < w && data[(y * w + x + r) * 4 + 3] > 32) top = x + r + 1;
      if (x >= 0 && top && x - top < r) tmp[y * w + x] = 255;
    }
  }
  for (let x = 0; x < w; x++) {
    let top = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h && tmp[(y + r) * w + x]) top = y + r + 1;
      if (y >= 0) data[(y * w + x) * 4 + 3] = top && y - top < r ? 255 : 0;
    }
  }
  const out = draw(w, h);
  out.getContext('2d').putImageData(buf, 0, 0);
  return out;
}
