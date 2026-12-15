import {
  InteractiveSegmenter,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';
import { draw } from './models';
const cache = {};
export async function tracker(type, still) {
  const hand = type === 'watch',
    runningMode = still ? 'IMAGE' : 'VIDEO';
  if (!cache[type]) {
    let resolver = await FilesetResolver.forVisionTasks(
      new URL('wasm', location.href).href,
    );
    cache[type] = await (
      hand ? HandLandmarker : PoseLandmarker
    ).createFromOptions(resolver, {
      baseOptions: {
        modelAssetPath: hand
          ? 'hand_landmarker.task'
          : 'pose_landmarker_lite.task',
        delegate: 'CPU',
      },
      runningMode,
      ...(hand
        ? { numHands: 2, minHandDetectionConfidence: 0.4 }
        : { numPoses: 1, minPoseDetectionConfidence: 0.4 }),
    });
  } else await cache[type].setOptions({ runningMode });
  return cache[type];
}
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export function detect(t, type, input, W, H, front, fit) {
  let res = fit ? t.detect(input) : t.detectForVideo(input, performance.now()),
    raw = res.landmarks[0];
  if (!raw) return;
  let iw = input.videoWidth || input.naturalWidth,
    ih = input.videoHeight || input.naturalHeight;
  let s = (fit ? Math.min : Math.max)(W / iw, H / ih),
    ww = s * iw,
    hh = s * ih;
  const project = (raw) =>
    raw.map((v) => ({
      x: W / 2 + (v.x - 0.5) * ww * (front ? -1 : 1),
      y: H / 2 + (v.y - 0.5) * hh,
      z: v.z * ww,
    }));

  if (type === 'shirt') {
    const p = project(raw);
    const seen = (ids) =>
      ids.every(
        (i) =>
          raw[i].visibility > 0.43 &&
          Number.isFinite(p[i].x) &&
          Number.isFinite(p[i].y),
      );
    const torso = seen([11, 12, 23, 24]) && dist(p[11], p[12]) > 18;
    const legs = seen([23, 24, 25, 26, 27, 28]) && dist(p[23], p[24]) > 12;
    if (!torso && !legs) return;
    let data = { torso, legs };
    for (let i of [0, 11, 12, 23, 24, 25, 26, 27, 28]) {
      data['x' + i] = p[i].x;
      data['y' + i] = p[i].y;
    }
    return data;
  }
  return res.landmarks
    .map((raw, index) => {
      const p = project(raw);
      let a = p[0],
        m = p[9],
        i = p[5],
        q = p[17],
        L = dist(a, m);
      if (
        L < 12 ||
        (fit &&
          (raw[0].y + (raw[0].y - raw[9].y) * 0.32 > 1 ||
            raw[0].y + (raw[0].y - raw[9].y) * 0.32 < 0))
      )
        return;
      let w =
        Math.max(
          0.48 * L,
          Math.min(1.1 * L, Math.hypot(i.x - q.x, i.y - q.y, i.z - q.z)),
        ) * 0.53;
      let angle = Math.atan2(m.x - a.x, a.y - m.y),
        h = res.handedness?.[index]?.[0]?.categoryName;
      let side = (h === 'Left' ? 1 : -1) * (front ? -1 : 1);
      let across =
        ((i.x - q.x) * Math.cos(angle) + (i.y - q.y) * Math.sin(angle)) * side;
      let tilt = Math.atan2((i.z - q.z) * side, across);
      return {
        x: a.x + (a.x - m.x) * 0.32,
        y: a.y + (a.y - m.y) * 0.32,
        w,
        h: w,
        angle,
        tilt,
        hand: h,
      };
    })
    .filter((p) => p && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H);
}
export function clean(img, tolerance, full = false) {
  const s = Math.min(1, 1700 / Math.max(img.width, img.height)),
    w = Math.round(img.width * s),
    h = Math.round(img.height * s),
    c = draw(w, h),
    d = c.getContext('2d');
  d.drawImage(img, 0, 0, w, h);
  if (!tolerance) return c;
  let im = d.getImageData(0, 0, w, h),
    a = im.data,
    stack = new Int32Array(w * h),
    seen = new Uint8Array(w * h),
    n = 0;
  let corners = [0, w - 1, w * (h - 1), w * h - 1].map((k) =>
    a.slice(4 * k, 4 * k + 4),
  );
  function visit(k) {
    if (seen[k]) return;
    seen[k] = 1;
    let j = k * 4;
    if (
      a[j + 3] < 10 ||
      corners.some(
        (v) =>
          v[3] > 10 &&
          Math.max(
            Math.abs(v[0] - a[j]),
            Math.abs(v[1] - a[j + 1]),
            Math.abs(v[2] - a[j + 2]),
          ) < tolerance,
      )
    ) {
      a[j + 3] = 0;
      stack[n++] = k;
    }
  }
  for (let x = 0; x < w; x++) {
    visit(x);
    visit(x + w * (h - 1));
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  while (n) {
    let k = stack[--n];
    if (k % w) visit(k - 1);
    if (k % w < w - 1) visit(k + 1);
    if (k >= w) visit(k - w);
    if (k < w * (h - 1)) visit(k + w);
  }
  let left = w,
    top = h,
    right = 0,
    bottom = 0;
  for (let k = 0; k < w * h; k++)
    if (a[k * 4 + 3] > 32) {
      let x = k % w,
        y = Math.floor(k / w);
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (right <= left || bottom <= top) return c;
  d.putImageData(im, 0, 0);
  if (full) return c;
  let cut = draw(right - left + 1, bottom - top + 1);
  cut.getContext('2d').drawImage(c, -left, -top);
  return cut;
}
let magic;
export async function extract(img, x, y, previous) {
  if (!magic) {
    let resolver = await FilesetResolver.forVisionTasks(
      new URL('wasm', location.href).href,
    );
    magic = await InteractiveSegmenter.createFromOptions(resolver, {
      baseOptions: { modelAssetPath: 'magic.tflite', delegate: 'CPU' },
      outputCategoryMask: true,
      outputConfidenceMasks: false,
    });
  }
  let c = clean(img, 0),
    ctx = c.getContext('2d'),
    w = c.width,
    h = c.height;
  let result = magic.segment(c, { keypoint: { x, y } });
  try {
    let mask = result.categoryMask,
      a = mask.getAsUint8Array(),
      map = ctx.getImageData(0, 0, w, h);
    let target =
      a[Math.floor(y * mask.height) * mask.width + Math.floor(x * mask.width)];
    if (target !== 0) throw Error('Alan seçilemedi.');
    let count = 0;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let k =
          Math.floor((j * mask.height) / h) * mask.width +
          Math.floor((i * mask.width) / w);
        if (a[k] !== target) map.data[(j * w + i) * 4 + 3] = 0;
        else count++;
      }
    if (count < 30 || count > w * h * 0.997)
      throw Error('Nesne ayrılamadı. Başka bir noktaya dokun.');
    ctx.putImageData(map, 0, 0);
    if (previous) ctx.drawImage(previous, 0, 0);
    return c;
  } finally {
    result.close();
  }
}
