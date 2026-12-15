import { turned, wrapRings } from './profile';
import { contour } from './contour';
import * as T from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { draw, texture } from './models';
// View order: front, right, back, left, top, bottom. Top images have the front edge at the bottom.
export const labels = ['Ön', 'Sağ', 'Arka', 'Sol', 'Üst', 'Alt'];
export function trim(img) {
  const c = draw(img.width, img.height),
    ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const w = c.width,
    h = c.height,
    a = ctx.getImageData(0, 0, w, h).data;
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0;
  for (let k = 0; k < w * h; k++)
    if (a[4 * k + 3] > 100) {
      const x = k % w,
        y = (k / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  if (x1 - x0 < 2 || y1 - y0 < 2)
    throw Error('Ürün sınırı bulunamadı. Görseli tekrar düzenle.');
  const out = draw(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(c, -x0, -y0);
  return out;
}
function uv(side, x, y, z) {
  switch (side) {
    case 0:
      return [x, y];
    case 1:
      return [1 - z, y];
    case 2:
      return [1 - x, y];
    case 3:
      return [z, y];
    case 4:
      return [x, 1 - z];
    default:
      return [x, z];
  }
}
// Propagate colour from foreground pixels to nearby empty texels. This avoids halos along cut edges.
function extend(img) {
  const w = img.width,
    h = img.height,
    c = draw(w, h),
    d = c.getContext('2d');
  d.drawImage(img, 0, 0);
  const map = d.getImageData(0, 0, w, h),
    a = map.data,
    q = new Int32Array(w * h);
  let n = 0;
  for (let i = 0; i < w * h; i++) {
    if (a[i * 4 + 3] >= 100) {
      q[n++] = i;
      a[i * 4 + 3] = 255;
    } else a[i * 4 + 3] = 0;
  }
  function visit(i, j) {
    if (a[j * 4 + 3]) return;
    for (let k = 0; k < 4; k++) a[j * 4 + k] = a[i * 4 + k];
    q[n++] = j;
  }
  for (let k = 0; k < n; k++) {
    let i = q[k];
    if (i % w) visit(i, i - 1);
    if (i % w !== w - 1) visit(i, i + 1);
    if (i >= w) visit(i, i - w);
    if (i < w * (h - 1)) visit(i, i + w);
  }
  d.putImageData(map, 0, 0);
  return c;
}
// Estimate unseen surfaces by interpolating adjacent edge colours in a common orientation.
// Strips follow the local UV axes of each face. The front image is always available.
function synthesize(d, images, face, s) {
  const [front, right, back, left] = images;
  const flat = face >= 4;
  const pair =
    face === 1
      ? [
          [front, 1],
          [back, 0],
        ]
      : face === 2
        ? [
            [right || front, 1],
            [left || front, 0],
          ]
        : face === 3
          ? [
              [back, 1],
              [front, 0],
            ]
          : [
              [face === 4 ? back : front, face === 5],
              [face === 4 ? front : back, face === 5],
            ];
  function strip([src, end]) {
    if (!src) return null;
    const c = draw(flat ? s : 1, flat ? 1 : s),
      ctx = c.getContext('2d');
    const bw = flat ? src.width : Math.max(1, Math.round(src.width * 0.032)),
      bh = flat ? Math.max(1, Math.round(src.height * 0.032)) : src.height;
    if (flat && src === back) {
      ctx.translate(s, 0);
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      src,
      end ? src.width - bw : 0,
      end ? src.height - bh : 0,
      bw,
      bh,
      0,
      0,
      c.width,
      c.height,
    );
    return ctx.getImageData(0, 0, c.width, c.height).data;
  }
  let [a, b] = pair.map(strip);
  a = a || b;
  b = b || a;
  const patch = d.createImageData(s, s);
  for (let i = 0; i < s; i++) {
    let t = i / (s - 1);
    t = t * t * (3 - 2 * t);
    for (let j = 0; j < s; j++) {
      let offset = 4 * (flat ? i * s + j : j * s + i);
      for (let k = 0; k < 3; k++)
        patch.data[offset + k] = a[4 * j + k] * (1 - t) + b[4 * j + k] * t;
      patch.data[offset + 3] = 255;
    }
  }
  const tile = draw(s, s);
  tile.getContext('2d').putImageData(patch, 0, 0);
  d.drawImage(tile, 0, 0);
}
function atlasFor(inputs, finish, mode, high) {
  const size = high ? 768 : 512,
    pad = 6;
  const tiles = [
    [0, 0, 2],
    [0, 2, 1],
    [2, 0, 2],
    [1, 2, 1],
    [2, 2, 1],
    [3, 2, 1],
  ].map((r) => r.map((v) => v * size));
  const c = draw(size * 4, size * 3),
    d = c.getContext('2d');
  d.imageSmoothingQuality = 'high';
  const sources = inputs.map((im, i) => {
    if (!im) return null;
    const scale = Math.min(1, tiles[i][2] / Math.max(im.width, im.height));
    if (scale >= 1) return extend(im);
    const small = draw(
      Math.max(1, Math.round(im.width * scale)),
      Math.max(1, Math.round(im.height * scale)),
    );
    const ctx = small.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, 0, 0, small.width, small.height);
    return extend(small);
  });
  for (let i = 0; i < 6; i++) {
    const [left, top, step] = tiles[i];
    let img = sources[i],
      op = sources[[2, 3, 0, 1, 5, 4][i]];
    d.save();
    d.translate(left + pad, top + pad);
    d.scale((step - 2 * pad) / step, (step - 2 * pad) / step);
    if (img) d.drawImage(img, 0, 0, step, step);
    else if (
      mode === 'lamp' &&
      finish === 'auto' &&
      (i === 1 || i === 3) &&
      !op
    )
      d.drawImage(sources[0], 0, 0, step, step);
    else if (
      op &&
      (finish === 'mirror' ||
        (finish === 'auto' &&
          (i === 1 ||
            i === 3 ||
            (['round', 'lamp', 'plant'].includes(mode) && i === 2))))
    ) {
      if (i < 4) {
        d.translate(step, 0);
        d.scale(-1, 1);
      } else {
        d.translate(0, step);
        d.scale(1, -1);
      }
      d.drawImage(op, 0, 0, step, step);
    } else if (finish === 'auto') {
      synthesize(d, sources, i, step);
    } else {
      // Reuse the neighbouring border material rather than stamping a front label on an unseen face.
      let src = sources[0],
        w = src.width,
        h = src.height,
        band = Math.max(1, Math.round((i < 4 ? w : h) * 0.025));
      if (i < 4)
        d.drawImage(src, i === 1 ? w - band : 0, 0, band, h, 0, 0, step, step);
      else
        d.drawImage(src, 0, i === 4 ? 0 : h - band, w, band, 0, 0, step, step);
      const g = d.createLinearGradient(0, 0, step, step);
      g.addColorStop(0, '#ffffff18');
      g.addColorStop(1, '#0000001b');
      d.fillStyle = g;
      d.fillRect(0, 0, step, step);
    }
    d.restore();
    // Extrude the perimeter into a gutter. Mip maps then sample the same product, not a different face.
    const w = step - 2 * pad,
      r = left + step - pad,
      b = top + step - pad;
    d.drawImage(c, left + pad, top + pad, 1, w, left, top + pad, pad, w);
    d.drawImage(c, r - 1, top + pad, 1, w, r, top + pad, pad, w);
    d.drawImage(c, left, top + pad, step, 1, left, top, step, pad);
    d.drawImage(c, left, b - 1, step, 1, left, b, step, pad);
  }
  for (const im of sources) if (im) im.width = im.height = 1;
  const map = texture(c);
  map.anisotropy = 8;
  return {
    map,
    coord: (face, [u, v]) => [
      (tiles[face][0] + pad + (tiles[face][2] - 2 * pad) * u) / c.width,
      1 -
        (tiles[face][1] + pad + (tiles[face][2] - 2 * pad) * (1 - v)) /
          c.height,
    ],
  };
}
function visualHull(images, mode, high) {
  const N = high ? 100 : 72,
    S = N - 6,
    M = S + 1,
    lim = N - 3;
  const mc = new MarchingCubes(
    N,
    new T.MeshBasicMaterial(),
    false,
    false,
    high ? 185000 : 125000,
  );
  mc.isolation = 0.5;
  let masks = images.map((img, view) => {
    if (!img) return null;
    const c = draw(M, M),
      d = c.getContext('2d');
    d.imageSmoothingQuality = 'high';
    d.drawImage(img, 0, 0, M, M);
    let a = d.getImageData(0, 0, M, M).data,
      b = new Float32Array(M * M);
    for (let i = 0; i < b.length; i++) b[i] = a[4 * i + 3] / 255;
    if (mode === 'hull' && view > 0) {
      // Allow small registration errors on secondary silhouettes.
      const guarded = b.slice();
      for (let j = M + 1; j < b.length - M - 1; j++) {
        if (j % M === 0 || j % M === M - 1) continue;
        guarded[j] = Math.max(
          b[j],
          0.72 * Math.max(b[j - 1], b[j + 1], b[j - M], b[j + M]),
        );
      }
      return guarded;
    }
    return b;
  });
  // Intersect the silhouettes in a normalized volume. Coordinates are scaled to centimetres after extraction.
  const f = mc.field;
  for (let y = 0; y < M; y++) {
    let row = (S - y) * M;
    // Shape a separate elliptical cross-section for each height, including necks and tapered bases.
    const radius = (mask) => {
      let l = 0,
        r = S;
      while (l < S && mask[row + l] < 0.45) l++;
      while (r > 0 && mask[row + r] < 0.45) r--;
      return [(l + r) / 2, Math.max(0.5, (r - l + 1) / 2)];
    };
    let [cx, rx] = radius(masks[0]),
      [cz, rz] =
        masks[1] || masks[3] ? radius(masks[1] || masks[3]) : [S / 2, rx];
    if (masks[1]) cz = S - cz;
    for (let z = 0; z < M; z++)
      for (let x = 0; x < M; x++) {
        let a = masks[0][row + x];
        if (masks[1]) a = Math.min(a, masks[1][row + S - z]);
        if (masks[2]) a = Math.min(a, masks[2][row + S - x]);
        if (masks[3]) a = Math.min(a, masks[3][row + z]);
        if (masks[4]) a = Math.min(a, masks[4][z * M + x]);
        if (masks[5]) a = Math.min(a, masks[5][(S - z) * M + x]);
        if (mode === 'round')
          a = Math.min(
            a,
            Math.max(
              0,
              Math.min(
                1,
                0.5 +
                  Math.min(rx, rz) *
                    (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)),
              ),
            ),
          );
        if (
          mode === 'soft' ||
          (mode === 'hull' && !masks[1] && !masks[3] && !masks[4] && !masks[5])
        ) {
          const dx = (x - S / 2) / (S / 2),
            dy = (y - S / 2) / (S / 2),
            dz = (z - S / 2) / (S / 2);
          if (dx ** 4 + dy ** 4 + dz ** 4 > 1.03) a = 0;
        }
        f[x + 3 + (y + 3 + (z + 3) * N) * N] = a;
      }
  }
  mc.blur(mode === 'soft' ? 0.71 : 0.44);
  mc.update();
  if (mc.count < 36 || mc.count > (high ? 555000 : 375000))
    throw Error(
      'Siluetler uyuşmadı. Yönleri ve kesilen alanları kontrol et ya da Kutu seç.',
    );
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.BufferAttribute(mc.positionArray.slice(0, 3 * mc.count), 3),
  );
  g.setAttribute(
    'normal',
    new T.BufferAttribute(mc.normalArray.slice(0, 3 * mc.count), 3),
  );
  mc.geometry.dispose();
  mc.material.dispose();
  return g;
}
// Weld positions within each projection while leaving texture seams split.
// Integer keys avoid a large per-vertex string allocation on mobile.
function compact(g, faces) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    t = g.attributes.uv;
  const ids = new Uint32Array(p.count),
    seen = new Map();
  let count = 0;
  for (let i = 0; i < p.count; i++) {
    const x = Math.round((p.getX(i) + 0.5) * 65535),
      y = Math.round((p.getY(i) + 0.5) * 65535),
      z = Math.round((p.getZ(i) + 0.5) * 65535);
    let key = ((faces[Math.floor(i / 3)] * 65536 + x) * 65536 + y) * 65536 + z;
    let j = seen.get(key);
    if (j === undefined) {
      j = count++;
      seen.set(key, j);
      p.copyAt(j, p, i);
      n.copyAt(j, n, i);
      t.copyAt(j, t, i);
    }
    ids[i] = j;
  }
  const out = new T.BufferGeometry();
  for (let key of ['position', 'normal', 'uv']) {
    let a = g.attributes[key];
    out.setAttribute(
      key,
      new T.BufferAttribute(a.array.slice(0, count * a.itemSize), a.itemSize),
    );
  }
  out.setIndex(
    new T.BufferAttribute(count < 65535 ? new Uint16Array(ids) : ids, 1),
  );
  g.dispose();
  return out;
}
export function reconstruct(
  images,
  mode,
  dimensions,
  finish,
  high = true,
  strength = 1,
  pot = 0,
) {
  const curved = mode === 'plant' || mode === 'cloth' || mode === 'watch';

  const dims = dimensions.map((v) => v / 100);
  let g =
    mode === 'box'
      ? new T.BoxGeometry(1, 1, 1).toNonIndexed()
      : mode === 'lamp'
        ? turned(images, high)
        : curved
          ? contour(images, mode, high, strength, pot)
          : visualHull(images, mode, high);
  g.center();
  g.computeBoundingBox();
  const extent = g.boundingBox.getSize(new T.Vector3());
  g.scale(1 / extent.x, 1 / extent.y, 1 / extent.z);
  const atlas = atlasFor(images, finish, mode, high);
  const ring =
    mode === 'lamp'
      ? wrapRings(
          atlas.map.image.getContext('2d'),
          atlas.map.image,
          g,
          atlas.coord,
        )
      : null;
  const p = g.attributes.position,
    n = g.attributes.normal,
    t = new Float32Array(p.count * 2);
  const v = new T.Vector3(),
    faces = new Uint8Array(p.count / 3);
  for (let i = 0; i < p.count; i += 3) {
    v.set(0, 0, 0);
    for (let j = i; j < i + 3; j++) {
      v.x += n.getX(j);
      v.y += n.getY(j);
      v.z += n.getZ(j);
    }
    const ax = Math.abs(v.x),
      ay = Math.abs(v.y),
      az = Math.abs(v.z);
    let face =
      az >= ax && az >= ay
        ? v.z >= 0
          ? 0
          : 2
        : ax >= ay
          ? v.x >= 0
            ? 1
            : 3
          : v.y >= 0
            ? 4
            : 5;
    if (ring && ring(i)) {
      for (let j = i; j < i + 3; j++) t.set(ring(j), j * 2);
      faces[i / 3] = ring(i)[0] > 0.5 ? 7 : 6;
      continue;
    } else if (ring) {
      face = p.getY(i) > 0 ? 4 : 5;
    } else if (mode === 'plant' && p.getY(i) + 0.5 > pot) {
      face = v.z >= 0 ? 0 : 2;
    } else if (mode === 'lamp' && face >= 4 && !images[face]) {
      face = v.z >= 0 ? 0 : 2;
    } else if (curved) {
      // Cloth and strap textures follow curved fronts. Use a side view only for grazing surfaces.
      const front = v.z >= 0 ? 0 : 2;
      if (
        az / Math.max(0.0001, dims[2]) >
          0.6 * Math.max(ax / dims[0], ay / dims[1]) ||
        !images[face]
      )
        face = front;
    }
    faces[i / 3] = face;
    for (let j = i; j < i + 3; j++) {
      const coords = uv(
        face,
        p.getX(j) + 0.5,
        p.getY(j) + 0.5,
        p.getZ(j) + 0.5,
      );
      t.set(atlas.coord(face, coords), j * 2);
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(t, 2));
  if (mode !== 'box') g = compact(g, faces);
  g.scale(...dims);
  g.normalizeNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      map: atlas.map,
      roughness: mode === 'watch' ? 0.41 : mode === 'cloth' ? 0.94 : 0.78,
      metalness: mode === 'watch' ? 0.22 : 0,
      side: T.DoubleSide,
    }),
  );
  mesh.name = 'Yeri';
  mesh.userData = {
    sizeCm: dimensions,
    mode,
    quality: high ? 'high' : 'balanced',
    strength,
    pot,
    sources: labels.filter((_, i) => images[i]),
    estimated: labels.filter((_, i) => !images[i]),
  };
  const out = new T.Group();
  out.add(mesh);
  return out;
}
export async function encode(obj) {
  const exportGLB = () =>
    new GLTFExporter().parseAsync(obj, {
      binary: true,
      onlyVisible: true,
      maxTextureSize: 3072,
    });
  let data = await exportGLB();
  if (data.byteLength <= 25000000) return data;
  // Keep full texture dimensions for very complex photos that exceed the native file limit.
  const texture = obj.children[0].material.map;
  texture.userData.mimeType = 'image/jpeg';
  try {
    return await exportGLB();
  } finally {
    delete texture.userData.mimeType;
  }
}
