// Normalized coordinates in [0,1] for each frame. Image registration and resampling stay off the UI thread.
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function mul(a, b) {
  return a.map((_, i) => {
    let r = i - (i % 3),
      c = i % 3;
    return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6];
  });
}
const move = (x, y) => [1, 0, x, 0, 1, y, 0, 0, 1],
  scale = (x, y) => [x, 0, 0, 0, y, 0, 0, 0, 1];
function inv([a, b, c, d, e, f, g, h, i]) {
  const m = [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ];
  const det = a * m[0] + b * m[3] + c * m[6];
  if (Math.abs(det) < 1e-10) throw Error('Geçersiz dönüşüm.');
  return m.map((x) => x / det);
}
function at(m, x, y) {
  const d = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / d, (m[3] * x + m[4] * y + m[5]) / d];
}
const corners = (m) =>
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([u, v]) => at(m, u, v));
function valid(m) {
  const p = corners(m);
  return p.every(([x, y], i) => {
    const [a, b] = p[(i + 1) % 4],
      [c, d] = p[(i + 2) % 4];
    const span = Math.hypot(a - x, b - y);
    return (
      Number.isFinite(x + y) &&
      Math.abs(x) < 5 &&
      Math.abs(y) < 5 &&
      span > 0.34 &&
      span < 2.85 &&
      (a - x) * (d - b) - (b - y) * (c - a) > 0.14
    );
  });
}
function median(a) {
  a.sort((x, y) => x - y);
  return a[Math.floor(a.length / 2)];
}
let cvReady, cvApi;
function startCV() {
  if (!cvReady)
    cvReady = new Promise((yes, no) => {
      importScripts('opencv-4.10.js');
      const done = () => {
        cvApi = self.cv;
        yes(true);
      };
      if (self.cv.Mat) done();
      else self.cv.onRuntimeInitialized = done;
    });
  return cvReady;
}
async function photo(file, limit) {
  const im = await createImageBitmap(file);
  const s = Math.min(1, limit / Math.max(im.width, im.height));
  const w = Math.max(2, Math.round(im.width * s)),
    h = Math.max(2, Math.round(im.height * s));
  const c = new OffscreenCanvas(w, h),
    d = c.getContext('2d', { willReadFrequently: true });
  d.imageSmoothingQuality = 'high';
  d.drawImage(im, 0, 0, w, h);
  im.close();
  let pixels = d.getImageData(0, 0, w, h);
  c.width = 1;
  return pixels;
}
function features(data, quick = false) {
  let cv = cvApi,
    bag = [],
    use = (o) => {
      bag.push(o);
      return o;
    };
  try {
    const src = use(cv.matFromImageData(data)),
      gray = use(new cv.Mat()),
      mask = use(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    const orb = use(new cv.ORB(quick ? 540 : 1700, 1.2, 8, 16, 0, 2));
    const keys = use(new cv.KeyPointVector()),
      desc = use(new cv.Mat());
    orb.detectAndCompute(gray, mask, keys, desc);
    const pts = [];
    for (let i = 0; i < keys.size(); i++) {
      let p = keys.get(i).pt;
      pts.push([p.x / data.width, p.y / data.height]);
    }
    return { pts, desc: desc.clone(), w: data.width, h: data.height };
  } finally {
    bag.reverse().forEach((x) => x.delete());
  }
}
function align(a, b) {
  let cv = cvApi,
    bag = [],
    use = (o) => {
      bag.push(o);
      return o;
    };
  if (a.pts.length < 9 || b.pts.length < 9) return null;
  try {
    const matcher = use(new cv.BFMatcher(cv.NORM_HAMMING, false)),
      matches = use(new cv.DMatchVectorVector());
    matcher.knnMatch(b.desc, a.desc, matches, 2);
    const pairs = [],
      used = new Set();
    for (let i = 0; i < matches.size(); i++) {
      const row = matches.get(i);
      if (row.size() === 2) {
        const u = row.get(0),
          v = row.get(1);
        if (
          u.distance < 0.76 * v.distance &&
          u.distance < 70 &&
          !used.has(u.trainIdx)
        ) {
          pairs.push([...b.pts[u.queryIdx], ...a.pts[u.trainIdx]]);
          used.add(u.trainIdx);
        }
      }
      row.delete();
    }
    if (pairs.length < 8) return null;
    let tx = median(pairs.map((p) => p[2] - p[0])),
      ty = median(pairs.map((p) => p[3] - p[1]));
    const straight = pairs.filter(
      ([x, y, u, v]) => Math.hypot(u - x - tx, v - y - ty) < 0.009,
    );
    if (straight.length >= 8 && straight.length >= pairs.length * 0.68)
      return { M: move(tx, ty), good: straight.length };
    let p = use(
      cv.matFromArray(
        pairs.length,
        1,
        cv.CV_32FC2,
        pairs.flatMap((p) => p.slice(0, 2)),
      ),
    );
    let q = use(
      cv.matFromArray(
        pairs.length,
        1,
        cv.CV_32FC2,
        pairs.flatMap((p) => p.slice(2)),
      ),
    );
    const mask = use(new cv.Mat());
    const H = use(cv.findHomography(p, q, cv.RANSAC, 0.009, mask));
    if (H.empty()) return null;
    let inliers = pairs.filter((_, i) => mask.data[i]);
    if (inliers.length < 10 || inliers.length < pairs.length * 0.38)
      return null;
    let m = Array.from(H.data64F);
    const spread = (i) =>
      Math.max(...inliers.map((p) => p[i])) -
      Math.min(...inliers.map((p) => p[i]));
    if (
      !valid(m) ||
      spread(0) < 0.065 ||
      spread(1) < 0.065 ||
      Math.abs(m[6]) + Math.abs(m[7]) > 0.88
    )
      return null;
    return { M: m, good: inliers.length };
  } finally {
    bag.reverse().forEach((x) => x.delete());
  }
}
let files = [],
  pairList = [],
  ratios = [],
  lastLive,
  opencvOK = true;
async function register(input) {
  files = input;
  pairList = [];
  ratios = [];
  if (files.length > 1)
    try {
      await startCV();
    } catch {
      opencvOK = false;
    }
  let prev = null;
  for (let i = 0; i < files.length; i++) {
    let data = await photo(files[i], 870);
    ratios.push(data.width / data.height);
    let f = null,
      res = null;
    if (opencvOK && files.length > 1) {
      try {
        f = features(data);
        if (prev) res = align(prev, f);
      } catch (e) {
        console.warn('Registration', String(e).slice(0, 110));
        opencvOK = false;
      }
    }
    prev?.desc.delete();
    prev = f;
    if (!i) pairList.push({ M: I, good: -1 });
    else pairList.push(res || { M: null, good: 0 });
    self.postMessage({ progress: i + 1 });
  }
  prev?.desc.delete();
  return pairList;
}
function layout(changes, axis) {
  const matrices = [],
    weak = [],
    count = files.length,
    base = Math.floor((count - 1) / 2);
  for (let i = 0; i < count; i++) {
    const e = changes[i] || {};
    let m = pairList[i].M;
    if (!m || e.reset) {
      const dx = axis === 'left' ? -0.63 : axis === 'right' ? 0.63 : 0,
        dy = axis === 'up' ? -0.63 : axis === 'down' ? 0.63 : 0;
      m = move(dx, dy);
      if (i && !e.touched) weak.push(i);
    } else if (i && !e.touched) {
      const [x, y] = at(m, 0.5, 0.5);
      if (Math.hypot(x - 0.5, y - 0.5) < 0.045) weak.push(i);
    }
    if (i === 0) m = I;
    let theta = ((e.turn || 0) * Math.PI) / 180,
      s = e.k || 1,
      a = Math.cos(theta) * s,
      b = Math.sin(theta) * s;
    const r = ratios[i],
      adjust = [a, -b / r, 0, b * r, a, 0, 0, 0, 1];
    const local = mul(
      move(e.x || 0, e.y || 0),
      mul(m, mul(move(0.5, 0.5), mul(adjust, move(-0.5, -0.5)))),
    );
    matrices.push(i ? mul(matrices[i - 1], local) : local);
  }
  // Rebase to the middle frame to minimize perspective magnification near the ends.
  const ref = inv(matrices[base]),
    out = [];
  for (let i = 0; i < count; i++) {
    let m = mul(scale(ratios[base], 1), mul(ref, matrices[i]));
    let points = corners(m),
      den = [m[8], m[6] + m[8], m[7] + m[8], m[6] + m[7] + m[8]];
    if (
      Math.min(...den) * Math.max(...den) <= 0 ||
      points.some((p) =>
        p.some((x) => !Number.isFinite(x) || Math.abs(x) > 250),
      )
    )
      throw Error(
        'Perspektif çok geniş. Kamerayı yüzeye paralel tut veya düz dizimi kullan.',
      );
    out.push(m);
  }
  const ps = out.flatMap(corners),
    xs = ps.map((p) => p[0]),
    ys = ps.map((p) => p[1]),
    x = Math.min(...xs),
    y = Math.min(...ys);
  const w = Math.max(...xs) - x,
    h = Math.max(...ys) - y;
  return {
    mats: out.map((m) => mul(scale(1 / w, 1 / h), mul(move(-x, -y), m))),
    aspect: w / h,
    weak,
  };
}
async function compose(changes, axis, high) {
  const { mats, aspect, weak } = layout(changes, axis);
  const longest = high ? Math.min(5200, 1890 + files.length * 525) : 1040;
  let w = Math.max(2, Math.round(longest * Math.min(aspect, 1))),
    h = Math.max(2, Math.round(longest * Math.min(1 / aspect, 1)));
  if (w * h > 6800000) {
    let k = Math.sqrt(6800000 / (w * h));
    w = Math.floor(w * k);
    h = Math.floor(h * k);
  }
  const canvas = new OffscreenCanvas(w, h),
    ctx = canvas.getContext('2d');
  const dest = ctx.createImageData(w, h),
    dst = dest.data,
    weights = new Uint8Array(w * h);
  for (let i = 0; i < files.length; i++) {
    let data = await photo(files[i], high ? 2100 : 880),
      src = data.data,
      W = data.width,
      H = data.height;
    const mat = inv(mats[i]),
      p = corners(mats[i]),
      xs = p.map((x) => x[0] * w),
      ys = p.map((x) => x[1] * h);
    const x0 = Math.max(0, Math.floor(Math.min(...xs))),
      x1 = Math.min(w, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys))),
      y1 = Math.min(h, Math.ceil(Math.max(...ys)));
    for (let y = y0; y < y1; y++) {
      const v = (y + 0.5) / h;
      for (let x = x0; x < x1; x++) {
        const u = (x + 0.5) / w,
          div = 1 / (mat[6] * u + mat[7] * v + mat[8]);
        const s = (mat[0] * u + mat[1] * v + mat[2]) * div,
          t = (mat[3] * u + mat[4] * v + mat[5]) * div;
        if (!(s >= 0 && s <= 1 && t >= 0 && t <= 1)) continue;
        const k = y * w + x,
          j = k * 4,
          weight = 1 + Math.floor(500 * Math.min(s, t, 1 - s, 1 - t));
        const blend = weights[k]
          ? Math.min(1, Math.max(0, 0.5 + (weight - weights[k]) / 22))
          : 1;
        if (!blend) continue;
        const xx = s * (W - 1.001),
          yy = t * (H - 1.001),
          a = xx | 0,
          b = yy | 0,
          dx = xx - a,
          dy = yy - b;
        const l = 4 * (b * W + a),
          r = l + 4 * W;
        for (let c = 0; c < 3; c++) {
          let value =
            (src[l + c] * (1 - dx) + src[l + c + 4] * dx) * (1 - dy) +
            (src[r + c] * (1 - dx) + src[r + c + 4] * dx) * dy;
          dst[j + c] = dst[j + c] * (1 - blend) + value * blend;
        }
        dst[j + 3] = 255;
        weights[k] = Math.max(weight, weights[k]);
      }
    }
  }
  let gaps = 0;
  for (let i = 0; i < weights.length; i++) if (!weights[i]) gaps++;
  ctx.putImageData(dest, 0, 0);
  const payload = {
    mats,
    weak,
    gaps: gaps / (w * h),
    outline: mats.map(corners),
    scores: pairList.map((p) => p.good),
  };
  if (!high) return { ...payload, image: canvas.transferToImageBitmap() };
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#dedbd4';
  ctx.fillRect(0, 0, w, h);
  return {
    ...payload,
    file: await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.96 }),
  };
}
self.onmessage = async ({ data: m }) => {
  try {
    let result;
    if (m.action === 'live') {
      await startCV();
      let f = features(m.data, true);
      if (m.first) {
        lastLive?.desc.delete();
        lastLive = f;
        result = { base: true };
      } else {
        try {
          let match = lastLive && align(lastLive, f);
          result = { center: match ? at(match.M, 0.5, 0.5) : null };
        } finally {
          f.desc.delete();
        }
      }
    } else {
      if (m.files) await register(m.files);
      result = await compose(m.changes, m.axis, m.high);
    }
    self.postMessage(
      { seq: m.seq, result },
      result.image ? [result.image] : [],
    );
  } catch (e) {
    self.postMessage({
      seq: m.seq,
      error:
        typeof e === 'object'
          ? e.message
          : 'Kareler bağlanamadı. Farklı bir örtüşme dene.',
    });
  }
};
