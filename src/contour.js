import * as T from 'three';
import { draw } from './models';
// A closed pair of depth surfaces. Each outline vertex is shared between the two sheets.
// Edge intersections use the alpha isocontour instead of grid cell boundaries.
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
function read(img, n) {
  const c = draw(n, n),
    d = c.getContext('2d');
  d.imageSmoothingQuality = 'high';
  d.drawImage(img, 1, 1, n - 2, n - 2);
  return d.getImageData(0, 0, n, n).data;
}
function profile(img, n, reverse) {
  if (!img) return null;
  let a = read(img, n),
    rows = [];
  for (let y = 0; y < n; y++) {
    let i = 1,
      j = n - 2;
    while (i < j && a[4 * (y * n + i) + 3] < 105) i++;
    while (j > i && a[4 * (y * n + j) + 3] < 105) j--;
    rows.push(
      j - i < 2
        ? null
        : [
            ((i + j) / (n - 1) - 1) * (reverse ? -1 : 1) * 0.5,
            (j - i) / (n - 3),
          ],
    );
  }
  return rows;
}
function boxBlur(input, n, r) {
  const tmp = new Float32Array(n * n),
    out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    let sum = 0;
    for (let x = -r; x < n; x++) {
      if (x + r < n) sum += input[y * n + x + r];
      if (x > r) sum -= input[y * n + x - r - 1];
      if (x >= 0)
        tmp[y * n + x] =
          sum / (Math.min(n - 1, x + r) - Math.max(0, x - r) + 1);
    }
  }
  for (let x = 0; x < n; x++) {
    let sum = 0;
    for (let y = -r; y < n; y++) {
      if (y + r < n) sum += tmp[(y + r) * n + x];
      if (y > r) sum -= tmp[(y - r - 1) * n + x];
      if (y >= 0)
        out[y * n + x] =
          sum / (Math.min(n - 1, y + r) - Math.max(0, y - r) + 1);
    }
  }
  return out;
}
function distance(mask, n) {
  const dist = Float32Array.from(mask, (v) => (v > 0.5 ? n : 0));
  for (let dir of [1, -1]) {
    for (let k = 0; k < n * n; k++) {
      let i = dir === 1 ? k : n * n - 1 - k;
      if (dist[i])
        dist[i] = Math.min(
          dist[i],
          1 + dist[i - dir],
          1 + dist[i - n * dir],
          Math.SQRT2 + dist[i - (n + 1) * dir],
          Math.SQRT2 + dist[i - (n - 1) * dir],
        );
    }
  }
  return dist;
}
// Match plant sections independently, so a narrow stalk and an adjacent leaf
// do not become one flat slab. A side photo is optional. Occluded branches are estimates.
function leafLayers(mask, n, side, fromRight) {
  if (!side) return null;
  const sideMap = read(side, n);
  let total = 0;
  for (let i = 3; i < sideMap.length; i += 4) if (sideMap[i] > 54) total++;
  if (total > (n - 2) ** 2 * 0.97) return null;
  function runs(y, front) {
    const row = [];
    let l = -1;
    for (let x = 0; x < n; x++) {
      const on = front
        ? mask[y * n + x] > 0.5
        : sideMap[(y * n + x) * 4 + 3] > 54;
      if (on && l < 0) l = x;
      if (!on && l >= 0) {
        row.push({
          l,
          r: x - 1,
          width: (x - l) / (n - 1),
          mid: ((x + l - 1) / (n - 1) - 1) * 0.5,
        });
        l = -1;
      }
    }
    return row;
  }
  const levels = new Float32Array(n * n),
    widths = new Float32Array(n * n);
  for (let y = 1; y < n - 1; y++) {
    const face = runs(y, true),
      views = runs(y, false);
    for (const r of face) {
      let chosen = null,
        cost = Infinity;
      for (const v of views) {
        const d =
          Math.abs(r.mid - v.mid) +
          0.34 * Math.abs(Math.log(r.width / v.width));
        if (d < cost) {
          cost = d;
          chosen = v;
        }
      }
      if (!chosen || cost > 0.82) continue;
      const sideCenter = chosen.mid * (fromRight ? -1 : 1);
      for (let x = r.l; x <= r.r; x++) {
        const i = y * n + x;
        levels[i] = sideCenter;
        widths[i] = clamp(
          chosen.width,
          r.width * 0.36,
          Math.min(0.65, r.width * 2.4),
        );
      }
    }
  }
  // Smooth only across foreground pixels to avoid pinching depth back to zero at outlines.
  function weighted(a, rad) {
    const support = boxBlur(
        Float32Array.from(widths, (v) => +(v > 0)),
        n,
        rad,
      ),
      b = boxBlur(a, n, rad);
    for (let i = 0; i < b.length; i++) b[i] /= Math.max(0.00001, support[i]);
    return b;
  }
  return { z: weighted(levels, 4), width: weighted(widths, 3) };
}
function relaxRows(profile) {
  return profile?.map((row, i) => {
    if (!row) return row;
    let count = 0,
      mid = 0,
      w = 0;
    for (
      let j = Math.max(0, i - 4);
      j <= Math.min(profile.length - 1, i + 4);
      j++
    ) {
      const a = profile[j];
      if (
        !a ||
        Math.abs(row[0] - a[0]) > 0.025 ||
        Math.abs(row[1] - a[1]) > 0.04
      )
        continue;
      let k = 5 - Math.abs(i - j);
      count += k;
      mid += a[0] * k;
      w += a[1] * k;
    }
    return [mid / count, w / count];
  });
}
export function contour(images, mode, high, strength, pot = 0) {
  const plant = mode === 'plant',
    watch = mode === 'watch',
    n = (plant ? (high ? 320 : 176) : high ? 216 : 140) + 2,
    N = n * n,
    img = images[0],
    raw = read(img, n);
  const light = new Float32Array(N),
    mask = new Float32Array(N);
  const ratio = img.width / img.height;
  let count = 0;
  for (let i = 0; i < N; i++) {
    mask[i] = raw[4 * i + 3] / 255;
    if (plant) mask[i] = Math.min(1, mask[i] * 2.4);
    if (mask[i] > 0.5) count++;
    light[i] =
      (0.2126 * raw[4 * i] +
        0.7152 * raw[4 * i + 1] +
        0.0722 * raw[4 * i + 2]) /
      255;
  }
  const full = count > (n - 2) ** 2 * 0.983;
  if (full && !watch)
    throw Error(
      plant
        ? 'Bitkinin ön fotoğrafında arka planı ayır. Yaprakların arasını Hassas kesim ile temizle.'
        : 'Kıyafetin dış hattı görünmüyor. Ön fotoğrafta Kes / düzenle ile giysiye dokunarak arka planı ayır.',
    );
  const small = boxBlur(light, n, 1),
    wide = boxBlur(small, n, Math.round(n * 0.035));
  const smooth = boxBlur(mask, n, 1);
  for (let i = 0; i < N; i++) {
    if (!mask[i]) continue;
    const x = (2 * (i % n)) / (n - 1) - 1,
      y = (2 * Math.floor(i / n)) / (n - 1) - 1;
    if (watch && full) mask[i] = clamp(0.5 + (1 - Math.hypot(x, y)) * n * 0.4);
    else if (!plant) mask[i] = mask[i] * 0.55 + smooth[i] * 0.45;
  }
  const dist = distance(mask, n);
  const side = profile(images[1] || images[3], n, !!images[1]),
    top = profile(images[4] || images[5], n, !!images[4]);
  const Z = new Float32Array(N),
    thickness = new Float32Array(N);
  const spans = plant ? relaxRows(profile(img, n, false)) : null,
    layers = plant
      ? leafLayers(mask, n, images[1] || images[3], !!images[1])
      : null,
    potProfile = plant ? relaxRows(side) : null;
  // Estimate case diameter on a watch photographed face on, with or without its strap.
  let tall = ratio <= 1,
    major = tall ? 1 / ratio : ratio;
  const curve = (v) => {
    let t = clamp(v);
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < N; i++) {
    if (mask[i] <= 0.5) continue;
    let x = i % n,
      y = Math.floor(i / n),
      u = (2 * x) / (n - 1) - 1,
      v = (2 * y) / (n - 1) - 1;
    let edge = dist[i] - 0.5;
    const sideRow = side?.[y],
      end = top?.[x];
    let depth = sideRow ? clamp(sideRow[1], 0.12, 1) : 1;
    let z = sideRow ? sideRow[0] : 0;
    if (end) depth *= 0.75 + 0.25 * end[1];
    if (watch) {
      const axial = (tall ? v : u) * major,
        cross = tall ? u : v;
      const r = Math.hypot(axial, cross),
        dial = 1 - curve((r - 0.78) / 0.23);
      const rim = Math.exp(-(((r - 0.88) / 0.052) ** 2));
      const bevel = Math.sqrt(1 - Math.max(0, 1 - edge / (n * 0.022)) ** 2);
      const belt = curve(
        (Math.abs(axial) - 0.85) / Math.max(0.25, major - 0.85),
      );
      z -= belt * 0.18 * strength;
      depth *=
        bevel *
        (0.32 + 0.62 * dial + 0.15 * rim + 0.06 * Math.max(0, 1 - r * r));
    } else if (plant) {
      // Preserve negative spaces in the front contour. Side masks constrain local depth
      // but do not cut through stems when a leaf moved between shots.
      const row = spans[y];
      let stem = clamp(edge / (n * 0.028)),
        arc = Math.sqrt(stem * (2 - stem));
      const branchZ = clamp(z, -0.38, 0.38);
      z =
        branchZ * 0.65 +
        strength *
          (u * 0.095 + clamp(small[i] - wide[i], -0.15, 0.15) * 0.34) *
          arc;
      depth = arc * clamp(depth, 0.18, 1) * (0.1 + 0.13 * stem);
      if (layers?.width[i] > 0) {
        const layer = layers.width[i];
        const matched = layers.z[i] * 0.83 + 0.17 * z;
        const slope = images[1] ? -0.33 : 0.33;
        const axis = u * slope;
        // A stem needs a stable centre even where several leaves overlap in one view.
        const mix = 0.65 * curve(Math.abs(u) * 3.1);
        z = axis + mix * clamp(matched - axis, -0.3, 0.3);
        depth = arc * layer * (0.23 + 0.44 * stem);
      }
      if (pot && row && y >= (1 - pot) * (n - 1)) {
        // Round the pot portion without sealing the gaps between individual leaves above it.
        const local = clamp((u - 2 * row[0]) / row[1], -1, 1);
        const potRow = potProfile?.[y];
        const diameter = potRow
          ? clamp(potRow[1], row[1] * 0.65, row[1] * 1.55)
          : row[1];
        z = potRow ? potRow[0] : 0;
        depth = diameter * Math.sqrt(Math.max(0.002, 1 - local * local));
      }
    } else {
      // A rounded seam at each boundary and a shallow displacement from local fabric contrast.
      const d = clamp(edge / (n * 0.11)),
        seam = Math.sqrt(1 - (1 - d) ** 2);
      const relief =
        clamp((small[i] - wide[i]) * 1.7, -0.26, 0.26) *
        curve(edge / (n * 0.055));
      depth *= seam * (0.76 + 0.24 * Math.max(0, 1 - u * u));
      z += strength * (relief + 0.055 * seam * (1 - u * u));
    }
    Z[i] = z;
    thickness[i] = depth * 0.5;
  }
  const center = boxBlur(Z, n, 1),
    radius = boxBlur(thickness, n, 1);
  if (plant) {
    const weight = boxBlur(
      Float32Array.from(mask, (v) => +(v > 0.5)),
      n,
      1,
    );
    for (let i = 0; i < N; i++) if (weight[i] > 0) center[i] /= weight[i];
    // Bound depth changes between neighboring pixels along connected branches.
    const stop = Math.floor((1 - pot) * (n - 1)) * n;
    for (let pass = 0; pass < 5; pass++) {
      const dir = pass % 2 === 0 ? 1 : -1;
      for (let step = 0; step < stop; step++) {
        const i = dir > 0 ? step : stop - step - 1;
        if (mask[i] <= 0.5) continue;
        for (let j of [i - dir, i - n * dir]) {
          if (j < 0 || j >= stop || mask[j] <= 0.5) continue;
          let d = center[i] - center[j],
            m = (d - clamp(d, -1.4 / n, 1.4 / n)) * 0.5;
          center[i] -= m;
          center[j] += m;
        }
      }
    }
  }
  let positions = [],
    triangles = [],
    inside = new Int32Array(N).fill(-1),
    edges = new Map();
  function point(i) {
    if (inside[i] !== -1) return inside[i];
    const x = (i % n) / (n - 1),
      y = 1 - Math.floor(i / n) / (n - 1);
    let index = positions.length / 3;
    const z = center[i],
      r = radius[i] * 0.6 + thickness[i] * 0.4;
    positions.push(x, y, z + r, x, y, z - r);
    inside[i] = index;
    return index;
  }
  function cross(a, b) {
    if (a > b) [a, b] = [b, a];
    const key = a * N + b;
    if (edges.has(key)) return edges.get(key);
    let t = clamp((0.5 - mask[a]) / (mask[b] - mask[a]), 0.005, 0.995);
    const x = ((1 - t) * (a % n) + t * (b % n)) / (n - 1),
      y = 1 - ((1 - t) * Math.floor(a / n) + t * Math.floor(b / n)) / (n - 1);
    const idx = positions.length / 3;
    positions.push(x, y, center[mask[a] > 0.5 ? a : b]);
    edges.set(key, idx);
    return idx;
  }
  function tri(a, b, c) {
    if (mask[a] <= 0.5 && mask[b] <= 0.5 && mask[c] <= 0.5) return;
    const front = [],
      back = [];
    for (let i of [a, b, c]) {
      let j = i === a ? b : i === b ? c : a;
      const on = mask[i] > 0.5;
      if (on) {
        let k = point(i);
        front.push(k);
        back.push(k + 1);
      }
      if (on !== mask[j] > 0.5) {
        let k = cross(i, j);
        front.push(k);
        back.push(k);
      }
    }
    for (let j = 2; j < front.length; j++) {
      triangles.push(
        front[0],
        front[j - 1],
        front[j],
        back[0],
        back[j],
        back[j - 1],
      );
    }
  }
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++) {
      let i = y * n + x;
      tri(i, i + n, i + 1);
      tri(i + 1, i + n, i + n + 1);
    }
  if (triangles.length < 36)
    throw Error('Dış hat bulunamadı. Ürün seçimini tekrar kontrol et.');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  const result = g.toNonIndexed();
  g.dispose();
  return result;
}
