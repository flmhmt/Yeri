import * as T from 'three';
import { draw, imagePlane, shirt } from './models';
export const prompts = [
  [
    'Ekranda soldaki omuz ucuna',
    'Sağdaki omuz ucuna',
    'Belinin sol kenarına',
    'Belinin sağ kenarına',
    'Boynunun göğüsle birleştiği yere',
    'Çenenin alt ucuna',
  ],
  [
    'Belinin sol kenarına',
    'Belinin sağ kenarına',
    'Soldaki diz kapağına',
    'Sağdaki diz kapağına',
    'Soldaki ayak bileğine',
    'Sağdaki ayak bileğine',
  ],
];
const V = T.Vector2,
  mid = (a, b) => a.clone().lerp(b, 0.5);
const limit = (x, a, b) => Math.max(a, Math.min(x, b));
export function validate(p, lower) {
  const gap = (a, b) => p[b].y - p[a].y;
  for (let i = 0; i < (lower ? 6 : 4); i += 2)
    if (p[i + 1].x - p[i].x < 10)
      return i + 1 + ' ve ' + (i + 2) + '. noktaları soldan sağa ayır.';
  if (gap(0, 2) < 15 || gap(1, 3) < 15)
    return lower
      ? 'Dizler belin altında olmalı.'
      : 'Bel noktaları omuzların altında olmalı.';
  if (lower && (gap(2, 4) < 12 || gap(3, 5) < 12))
    return 'Ayak bilekleri dizlerin altında olmalı.';
  if (
    !lower &&
    (gap(5, 4) < 3 ||
      p[4].x < p[0].x ||
      p[4].x > p[1].x ||
      p[4].y > Math.min(p[2].y, p[3].y))
  )
    return 'Boyun noktasını çenenin altına, omuzların arasına taşı.';
  return '';
}
function trousers() {
  const c = draw(560, 980),
    d = c.getContext('2d');
  d.clip(
    new Path2D(
      'M63 13 Q280 34 497 13 L523 154 539 956 340 964 279 284 220 964 21 956 37 154Z',
    ),
  );
  let g = d.createLinearGradient(25, 0, 540, 0);
  [
    '#152639',
    '#30485e',
    '#3f5973',
    '#22354a',
    '#182535',
    '#334d66',
    '#425b74',
    '#273e57',
    '#152639',
  ].forEach((s, i) => g.addColorStop(i / 8, s));
  d.fillStyle = g;
  d.fillRect(0, 0, 560, 980);
  d.strokeStyle = '#bf9975';
  d.lineWidth = 2;
  d.stroke(
    new Path2D(
      'M14 66Q280 90 560 66 M48 196Q165 178 176 69 M385 69Q390 174 526 193 M280 74V249 Q320 231 320 193V74 M15 928L229 938 M335 938L541 928 M61 190L45 950 M500 190L517 950',
    ),
  );
  for (let x of [128, 418]) {
    d.fillStyle = '#253b51';
    d.fillRect(x, 9, 23, 80);
    d.strokeRect(x, 9, 23, 80);
  }
  d.fillStyle = '#ba9664';
  d.beginPath();
  d.arc(283, 52, 11, 0, 7);
  d.fill();
  for (let i = 0; i < 1200; i++) {
    d.fillStyle = i % 2 ? '#0000000a' : '#ffffff09';
    d.fillRect(0, (i * 67) % 980, 560, 1);
  }
  return c;
}
function lining(lower) {
  const c = draw(512, 640),
    d = c.getContext('2d');
  const g = d.createLinearGradient(60, 0, 445, 0);
  g.addColorStop(0, '#343a40');
  g.addColorStop(0.5, '#626a72');
  g.addColorStop(1, '#333941');
  d.fillStyle = g;
  d.fill(
    new Path2D(
      lower
        ? 'M63 10Q256 28 449 10L477 205L285 214L256 135L227 214L35 205Z'
        : 'M117 75L180 45Q253 170 332 45L395 75Q365 180 411 206L405 615H107L101 206Q147 180 117 75Z',
    ),
  );
  return c;
}
const N = 32;
export function garment(lower, c) {
  const obj = imagePlane(c || (lower ? trousers() : shirt()));
  let layer = imagePlane(lining(lower)).children[0];
  obj.add(layer);
  for (const [i, m] of obj.children.entries()) {
    m.geometry.dispose();
    m.geometry = new T.PlaneGeometry(1, 1, N, N);
    m.position.set(0, 0, 0);
    m.frustumCulled = false;
    m.material.depthWrite = false;
    m.material.depthTest = false;
    m.renderOrder = (lower ? 4 : 2) - i;
  }
  return obj;
}
export function landmarks(s, lower) {
  if (!s || !(lower ? s.legs : s.torso)) return null;
  let p = (i) => new V(s['x' + i], s['y' + i]);
  const [l, r] = [p(11), p(12)].sort((a, b) => a.x - b.x);
  const [a, b] = [p(23), p(24)].sort((a, b) => a.x - b.x);
  const u = a.clone().lerp(l, s.torso ? 0.13 : 0),
    v = b.clone().lerp(r, s.torso ? 0.13 : 0);
  const pad = v.clone().sub(u).multiplyScalar(0.19);
  u.sub(pad);
  v.add(pad);
  if (lower) {
    let pair = [25, 26].sort((a, b) => p(a).x - p(b).x);
    return [u, v, ...pair.map(p), ...pair.map((i) => p(i + 2))];
  }
  const neck = mid(l, r).lerp(p(0), 0.08);
  return [l, r, u, v, neck, neck.clone().lerp(p(0), 0.52)];
}
function fallback(w, h, lower) {
  const coords = lower
    ? [
        [0.3, 0.26],
        [0.7, 0.26],
        [0.37, 0.5],
        [0.63, 0.5],
        [0.36, 0.77],
        [0.64, 0.77],
      ]
    : [
        [0.27, 0.33],
        [0.73, 0.33],
        [0.3, 0.61],
        [0.7, 0.61],
        [0.5, 0.32],
        [0.5, 0.27],
      ];
  return coords.map(([x, y]) => new V(x * w, y * h));
}
export function fitGarment(o, pts, sample) {
  o.manual = pts.map((p) => new V(p.x, p.y));
  o.basis = landmarks(sample, o.lower);
  o.lastPose = null;
  o.factor = 1;
  o.roll = 0;
  o.dx = o.dy = 0;
  o.reference = o.size.slice();
}
export function clearFit(o) {
  o.reference = o.manual = o.basis = o.lastPose = null;
  o.dx = o.dy = 0;
}
function resolved(o, s, w, h) {
  let target = landmarks(s, o.lower);
  if (o.manual) {
    if (!o.basis) return o.manual;
    if (target) {
      let span = (p) => p[1].clone().sub(p[0]),
        a = span(o.basis),
        b = span(target),
        k = limit(b.length() / Math.max(1, a.length()), 0.4, 2.5);
      let angle = b.angle() - a.angle();
      target = target.map((p, i) =>
        p.add(
          o.manual[i]
            .clone()
            .sub(o.basis[i])
            .rotateAround(new V(), angle)
            .multiplyScalar(k),
        ),
      );
    }
  }
  if (target) o.lastPose = target;
  return o.lastPose || o.manual || fallback(w, h, o.lower);
}
export function dress(o, s, w, h, offX, offY, profile) {
  const lower = o.lower;
  const [a, b, c, d, e, f] = resolved(o, s, w, h);
  const top = mid(a, b),
    base = mid(c, d),
    pivot = mid(top, lower ? mid(e, f) : base);
  o.root.position.set(pivot.x + offX - w / 2, h / 2 - pivot.y - offY, 0);
  o.pivot.rotation.z = (-o.roll * Math.PI) / 180;
  const [width, height] =
    o.reference ||
    (lower
      ? [profile.waist ? profile.waist / 2 : 40, profile.height * 0.6]
      : [
          (profile.chest || profile.height * 0.56) * 0.56,
          profile.height * 0.4,
        ]);
  const sx = limit(o.size[0] / width, 0.25, 3) * o.factor,
    sy = limit(o.size[1] / height, 0.25, 3) * o.factor;
  const across = b.clone().sub(a),
    down = base.clone().sub(top);
  const neck = lower ? null : e.clone().lerp(f, 0.12).sub(top);
  const point = new V(),
    branch = new V();
  for (let k = 0; k < 2; k++) {
    const m = o.obj.children[k];
    m.visible = !k || o.lined;
    if (!m.visible) continue;
    const attr = m.geometry.attributes.position;
    for (let row = 0; row <= N; row++) {
      let t = row / N;
      let axis, span, left, right;
      if (!lower) {
        const v = (t - 0.113) / 0.83;
        axis = top.clone().addScaledVector(down, v);
        span = across
          .clone()
          .lerp(d.clone().sub(c), limit(v, 0, 1))
          .multiplyScalar(1.55);
      } else {
        const leg = (start, knee, ankle) =>
          t < 0.51
            ? start.clone().lerp(knee, (t - 0.02) / 0.49)
            : knee.clone().lerp(ankle, (t - 0.51) / 0.46);
        left = leg(a.clone().lerp(b, 0.217), c, e);
        right = leg(b.clone().lerp(a, 0.217), d, f);
      }
      for (let col = 0; col <= N; col++) {
        const u = col / N - 0.5;
        if (!lower) {
          point.copy(axis).addScaledVector(span, u);
          const influence =
            Math.max(0, 1 - Math.abs(u) * 3.4) * Math.max(0, 1 - t * 3);
          point.addScaledVector(neck, influence);
        } else {
          const ratio = limit((t - 0.15) * 5, 0, 1);
          point.copy(left).lerp(right, 0.5 + u / 0.566);
          branch
            .copy(u < 0 ? left : right)
            .addScaledVector(
              across,
              (u < 0 ? u + 0.283 : u - 0.283) * (1.22 - 0.28 * t),
            );
          point.lerp(branch, ratio * limit(Math.abs(u) * 14, 0, 1));
        }
        attr.setXYZ(
          row * (N + 1) + col,
          (point.x - pivot.x) * (k ? 1 : sx),
          (pivot.y - point.y) * (k ? 1 : sy) +
            (lower && !k ? (pivot.y - top.y) * (1 - sy) : 0),
          0,
        );
      }
    }
    attr.needsUpdate = true;
  }
}
