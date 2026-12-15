import * as T from 'three';
import { draw } from './models';

// Fit a continuous stack of sections instead of cutting a narrow neck by intersecting side masks.
// Only vertical views determine the silhouette. The top and bottom provide cap colours.
function sections(img, height, mirror = false) {
  if (!img) return null;
  const width = Math.min(960, Math.max(img.width, 320)),
    canvas = draw(width, height),
    ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const rows = [];
  let opaque = 0,
    gaps = 0,
    prev = -1;
  for (let y = 0; y < height; y++) {
    let l = width,
      r = -1;
    for (let i = 0; i < width; i++)
      if (pixels[(y * width + i) * 4 + 3] > 64) {
        opaque++;
        l = Math.min(l, i);
        r = i;
      }
    if (r < l) {
      rows.push(null);
      continue;
    }
    const row = [
      ((l + r + 1) / width - 1) * (mirror ? -0.5 : 0.5),
      (r - l + 1) / (2 * width),
    ];
    rows.push(row);
    gaps = Math.max(gaps, y - prev - 1);
    for (let j = prev + 1; j < y; j++) {
      let t = (j - prev) / (y - prev);
      rows[j] = row.map((v, i) =>
        prev < 0 ? v : v * t + (1 - t) * rows[prev][i],
      );
    }
    prev = y;
  }
  if (prev < 0 || gaps > height * 0.048 || opaque > height * width * 0.987)
    return null;
  for (let j = prev + 1; j < height; j++) rows[j] = rows[prev];
  // Median rejects isolated specks. A bilateral weight keeps a hard rim at changes of diameter.
  const cleaned = rows.map((r, i) =>
    r.map((v, j) => {
      const a = rows[Math.max(0, i - 1)][j],
        b = rows[Math.min(height - 1, i + 1)][j];
      return Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
    }),
  );
  return cleaned.map((r, i) => {
    let x = 0,
      rad = 0,
      weight = 0;
    for (let j = Math.max(0, i - 3); j <= Math.min(height - 1, i + 3); j++) {
      let a = cleaned[j],
        k =
          (4 - Math.abs(i - j)) *
          Math.exp(
            -(((a[1] - r[1]) / 0.025) ** 2 + ((a[0] - r[0]) / 0.025) ** 2),
          );
      x += a[0] * k;
      rad += a[1] * k;
      weight += k;
    }
    return [x / weight, rad / weight];
  });
}
export function turned(images, high) {
  const rows = high ? 360 : 184,
    n = high ? 128 : 72;
  const front = sections(images[0], rows),
    back = sections(images[2], rows, true),
    right = sections(images[1], rows, true),
    left = sections(images[3], rows);
  if (!front)
    throw Error(
      'Ön görüntüde kesintisiz bir profil bulunamadı. Arka planı ayır ve kopuk gövdeyi Geri boya ile tamamla.',
    );
  function merge(a, b) {
    if (!a) return b;
    if (!b) return a;
    return a.map((v, j) =>
      Math.abs(v - b[j]) < 0.045 ? 0.7 * v + 0.3 * b[j] : v,
    );
  }
  const positions = [],
    indices = [];
  let cap;
  for (let i = 0; i < rows; i++) {
    const [cx, rx] = merge(front[i], back?.[i]),
      side = merge(right?.[i], left?.[i]);
    // A circular section is a stronger prior than a contradictory side view of a thin stem.
    const rz = side ? Math.max(rx * 0.74, Math.min(rx * 1.32, side[1])) : rx;
    const cz = side ? side[0] : 0;
    for (let j = 0; j < n; j++) {
      const theta = (2 * Math.PI * j) / n;
      positions.push(
        cx + rx * Math.sin(theta),
        0.5 - i / (rows - 1),
        cz + rz * Math.cos(theta),
      );
      let a = i * n + j,
        b = i * n + ((j + 1) % n);
      if (i < rows - 1) indices.push(a, a + n, b, b, a + n, b + n);
    }
    if (i === 0) cap = [cx, 0.5, cz];
    if (i === rows - 1) positions.push(...cap, cx, -0.5, cz);
  }
  for (let j = 0; j < n; j++) {
    let k = (j + 1) % n,
      last = (rows - 1) * n;
    indices.push(rows * n, j, k, rows * n + 1, last + k, last + j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  out.userData = { n, rows };
  return out;
}

// Bake a continuous texture around each ring. Cross-fade adjacent views at grazing angles
// so a highlight or white-balance difference cannot create a straight edge on the shade.
export function wrapRings(ctx, canvas, g, coord) {
  const { rows, n } = g.userData;
  const pos = g.attributes.position;
  const width = canvas.width,
    height = width / 2;
  const pixels = ctx.getImageData(0, 0, width, canvas.height).data;
  const out = ctx.createImageData(width, height);
  const grid = [0, 1, 2, 3].map((face) => {
    const [x, y] = coord(face, [0, 1]),
      [r, b] = coord(face, [1, 0]);
    return [
      width * x,
      (1 - y) * canvas.height,
      width * (r - x),
      (y - b) * canvas.height,
    ];
  });
  const lut = Array.from({ length: width }, (_, i) => {
    let a = ((i - 1) * 4) / (width - 3),
      k = Math.floor(a),
      t = ((a - k) * Math.PI) / 2;
    const sn = Math.sin(t),
      cs = Math.cos(t),
      blend = sn ** 4 / (sn ** 4 + cs ** 4);
    const l = (k + 4) % 4,
      r = (k + 5) % 4;
    return { l, r, left: grid[l], right: grid[r], blend, sn, cs };
  });
  const limits = [];
  for (let i = 0; i < rows; i++) {
    let index = i * n * 6;
    const at = (j) =>
      i === rows - 1 ? index - n * 6 + 6 * j + 1 : index + 6 * j;
    let x1 = pos.getX(at(n / 4)),
      x0 = pos.getX(at((3 * n) / 4)),
      z1 = pos.getZ(at(0)),
      z0 = pos.getZ(at(n / 2));
    limits.push([
      0.5 + (x1 + x0) / 2,
      0.5 - (z1 + z0) / 2,
      0.5 - (x1 + x0) / 2,
      0.5 + (z1 + z0) / 2,
      (x1 - x0) / 2,
      (z1 - z0) / 2,
    ]);
  }
  const offset = (f, x, y) =>
    4 * (Math.round(f[0] + x * f[2]) + width * Math.round(f[1] + f[3] * y));
  for (let y = 0; y < height; y++) {
    const v = Math.min(1, Math.max(0, (y - 4) / (height - 9))),
      h = v * (rows - 1),
      a = Math.floor(h),
      t = h - a;
    let m = limits[a].map(
      (x, j) => x + (limits[Math.min(rows - 1, a + 1)][j] - x) * t,
    );
    for (let i = 0; i < width; i++) {
      let { l, r, left, right, blend, sn, cs } = lut[i];
      const p = offset(left, m[l] + sn * m[4 + (l % 2)], v),
        q = offset(right, m[r] - cs * m[4 + (r % 2)], v);
      const j = 4 * (y * width + i);
      for (let c = 0; c < 3; c++)
        out.data[j + c] =
          pixels[p + c] + (pixels[q + c] - pixels[p + c]) * blend;
      out.data[j + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const count = (rows - 1) * n * 6;
  return (i) => {
    if (i >= count) return null;
    const j = (Math.floor(i / 6) % n) + ([2, 3, 5].includes(i % 6) ? 1 : 0);
    return [
      (1 + (j / n) * (width - 3)) / width,
      1 - (4 + (0.5 - pos.getY(i)) * (height - 9)) / canvas.height,
    ];
  };
}
