import { draw } from './models';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const id = () => crypto.randomUUID();
export const titles = [
  'A duvarı',
  'B duvarı',
  'C duvarı',
  'D duvarı',
  'Zemin',
  'Tavan',
];
export const cornerNames = ['D / A', 'A / B', 'B / C', 'C / D'];
export const blob = (canvas, format = 'image/png', q = 0.96) =>
  new Promise((ok, no) =>
    canvas.toBlob(
      (v) => (v ? ok(v) : no(Error('Görüntü kaydedilemedi.'))),
      format,
      q,
    ),
  );
export async function bitmap(file, limit = 1800) {
  if (!file || file.size > 35000000)
    throw Error('35 MB veya daha küçük bir görsel seç.');
  const image = new Image(),
    url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const scale = Math.min(
      1,
      limit / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const c = draw(
      Math.max(1, Math.round(image.naturalWidth * scale)),
      Math.max(1, Math.round(image.naturalHeight * scale)),
    );
    let ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function thumb(c) {
  const t = draw(288, 180),
    d = t.getContext('2d'),
    s = Math.max(t.width / c.width, t.height / c.height);
  d.drawImage(
    c,
    (288 - s * c.width) / 2,
    (180 - s * c.height) / 2,
    s * c.width,
    s * c.height,
  );
  return t.toDataURL('image/jpeg', 0.86);
}
let ready;
export async function vault(table, op, key) {
  ready ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('yeri-odalar', 1);
    open.onupgradeneeded = () => {
      for (let name of ['rooms', 'plans'])
        open.result.createObjectStore(name, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  const db = await ready;
  return new Promise((ok, no) => {
    const tx = db.transaction(
      ['rooms', 'plans'],
      ['get', 'list'].includes(op) ? 'readonly' : 'readwrite',
    );
    const s = tx.objectStore(table);
    let answer = [];
    tx.oncomplete = () => ok(answer);
    tx.onabort = () =>
      no(Error('Kayıt tamamlanamadı. Cihazdaki boş alanı kontrol et.'));
    if (op === 'list' || op === 'removeRoom') {
      const cur = (op === 'list' ? s : tx.objectStore('plans')).openCursor();
      if (op === 'removeRoom') tx.objectStore('rooms').delete(key);
      cur.onsuccess = () => {
        const c = cur.result;
        if (!c) return;
        const { id, name, cover, room, time, sides, area, items } = c.value;
        if (op === 'list')
          answer.push({
            id,
            name,
            cover,
            room,
            time,
            sides,
            area,
            count: items?.length,
          });
        else if (room === key) c.delete();
        c.continue();
      };
    } else {
      let r = s[op](key);
      r.onsuccess = () => (answer = r.result);
    }
  });
}
// Construct a convex quadrilateral from four edges and a measured diagonal, in cm.
export function layout(room) {
  const [a, b, c, d] = room.sides,
    diag = room.diag || Math.sqrt((a * a + b * b + c * c + d * d) / 2);
  if (
    !room.sides.every((n) => n >= 30 && n <= 4000) ||
    !room.heights.every((h) => h >= 30 && h <= 1500)
  )
    throw Error(
      'Duvar enlerini 30–4000 cm, köşe yüksekliklerini 30–1500 cm arasında gir.',
    );
  const x = (a * a + diag * diag - b * b) / (2 * a),
    z = Math.sqrt(diag * diag - x * x);
  const along = (d * d + diag * diag - c * c) / (2 * diag),
    perp = Math.sqrt(d * d - along * along);
  const p = [
    [0, 0],
    [a, 0],
    [x, z],
    [(along * x - perp * z) / diag, (along * z + perp * x) / diag],
  ];
  for (let i = 0; i < 4; i++) {
    let [x, y] = p[i],
      [s, t] = p[(i + 1) % 4],
      [u, v] = p[(i + 2) % 4];
    if (!((s - x) * (v - t) - (t - y) * (u - s) > 1))
      throw Error(
        'Bu ölçülerle oda kapanmıyor. Enleri ve 1–3 köşegenini kontrol et.',
      );
  }
  const avg = (k) => p.reduce((s, q) => s + q[k], 0) / 4;
  const X = avg(0),
    Z = avg(1);
  const pts = p.map(([x, z]) => [x - X, 0, z - Z]),
    top = pts.map(([x, _, z], i) => [x, room.heights[i], z]);
  const faces = pts.map((p, i) => [
    top[i],
    top[(i + 1) % 4],
    pts[(i + 1) % 4],
    p,
  ]);
  faces.push(pts, top);
  const dims = room.sides.map((v, i) => [
    v,
    (room.heights[i] + room.heights[(i + 1) % 4]) / 2,
  ]);
  const plane = [(a + c) / 2, (b + d) / 2];
  dims.push(plane, plane);
  return {
    faces,
    dims,
    area: Math.round((a * z + diag * perp) / 200) / 100,
    diag,
  };
}
// Inverse mapping from a unit square to a photographed quadrilateral. Sample each output pixel once.
export function projectPhoto(src, points, w, h) {
  const [[x, y], [a, b], [c, d], [e, f]] = points.map(([u, v]) => [
    u * (src.width - 1),
    v * (src.height - 1),
  ]);
  const k = x - a + c - e,
    l = y - b + d - f,
    den = (a - c) * (f - d) - (e - c) * (b - d);
  if (Math.abs(den) < 1) throw Error('Köşeleri birbirinden uzaklaştır.');
  const g = (k * (f - d) - (e - c) * l) / den,
    j = ((a - c) * l - k * (b - d)) / den;
  const A = a - x + g * a,
    B = e - x + j * e,
    D = b - y + g * b,
    E = f - y + j * f;
  const out = draw(w, h),
    ctx = out.getContext('2d'),
    data = ctx.createImageData(w, h),
    s = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  for (let row = 0; row < h; row++) {
    const v = (row + 0.5) / h;
    for (let col = 0; col < w; col++) {
      const u = (col + 0.5) / w,
        q = 1 / (g * u + j * v + 1);
      const xx = clamp((A * u + B * v + x) * q, 0, src.width - 1.0001),
        yy = clamp((D * u + E * v + y) * q, 0, src.height - 1.0001);
      const p = 4 * (Math.floor(xx) + Math.floor(yy) * src.width),
        r = p + 4 * src.width,
        tx = xx % 1,
        ty = yy % 1,
        o = 4 * (col + row * w);
      for (let i = 0; i < 3; i++)
        data.data[o + i] =
          ((1 - tx) * s[p + i] + tx * s[p + 4 + i]) * (1 - ty) +
          ((1 - tx) * s[r + i] + tx * s[r + 4 + i]) * ty;
      data.data[o + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return out;
}
export const quad = (p, k = 0) =>
  p.length === 4 ? p : [p[k], p[k + 1], p[4 - k], p[5 - k]];
export function validPins(p) {
  for (let k = 0; k < (p.length === 6 ? 2 : 1); k++) {
    let q = quad(p, k);
    for (let i = 0; i < 4; i++) {
      let [x, y] = q[i],
        [s, t] = q[(i + 1) % 4],
        [u, v] = q[(i + 2) % 4];
      if (!((s - x) * (v - t) - (t - y) * (u - s) > 0.001)) return false;
    }
  }
  return true;
}
export function defaults(corner) {
  return corner
    ? [
        [0, 0],
        [0.5, 0],
        [1, 0],
        [1, 1],
        [0.5, 1],
        [0, 1],
      ]
    : [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
}
export async function makeSurfaces(room, geometry) {
  let results = [];
  for (let i = 0; i < 6; i++) {
    const [w, h] = geometry.dims[i],
      s = 1600 / Math.max(w, h);
    let c = draw(
      Math.max(100, Math.round(w * s)),
      Math.max(100, Math.round(h * s)),
    );
    let ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = [
      '#e7e1d8',
      '#dbd6ce',
      '#ebe6df',
      '#d7d3cb',
      '#b99a77',
      '#f7f6f0',
    ][i];
    ctx.fillRect(0, 0, c.width, c.height);
    if (i === 4) {
      let seed = 127;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let y = 0; y < h; y += 17) {
        for (let x = -(y % 4) * 31; x < w; x += 124) {
          let rx = x * s,
            ry = y * s,
            ww = 124 * s,
            hh = 17 * s;
          let tone = 150 + random() * 19;
          ctx.fillStyle =
            'rgb(' + (tone + 35) + ',' + (tone - 2) + ',' + (tone - 43) + ')';
          ctx.fillRect(rx, ry, ww + 1, hh + 1);
          ctx.lineWidth = 1;
          ctx.strokeStyle = '#472e223c';
          ctx.strokeRect(rx, ry, ww, hh);
          for (let k = 0; k < 40; k++) {
            let v = ry + random() * hh;
            ctx.beginPath();
            ctx.moveTo(rx, v);
            ctx.bezierCurveTo(
              rx + ww * 0.3,
              v + random() * 4 - 2,
              rx + ww * 0.49,
              v + random() * 6 - 3,
              rx + ww,
              v,
            );
            ctx.strokeStyle = k % 3 ? '#613e2210' : '#fffbeb17';
            ctx.stroke();
          }
        }
      }
    }
    results.push(c);
  }
  for (let i = 0; i < 6; i++) {
    const shot = room.photos[i];
    if (!shot) continue;
    const src = await bitmap(shot.file, 2400);
    const corner = i < 4 && room.corner;
    for (let k = 0; k < (corner ? 2 : 1); k++) {
      const face = corner ? (i + 3 + k) % 4 : i,
        c = results[face],
        ctx = c.getContext('2d');
      const split = Math.floor(c.width / 2),
        left = corner && k === 0 ? split : 0,
        w = corner ? (k === 0 ? c.width - split : split) : c.width;
      const patch = projectPhoto(src, quad(shot.pins, k), w, c.height);
      ctx.drawImage(patch, left, 0);
      patch.width = 1;
    }
    src.width = 1;
  }
  return results;
}
