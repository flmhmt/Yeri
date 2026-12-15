// Keep the crop in original image pixels. Handle hit areas stay finger-sized on screen.
import { draw } from './models';
export function cropTool(canvas, src, commit) {
  const ctx = canvas.getContext('2d'),
    w = src.width,
    h = src.height;
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  let rect = null,
    drag,
    active = false;
  function position(e) {
    const b = canvas.getBoundingClientRect();
    return [
      clamp(((e.clientX - b.left) * w) / b.width, 0, w),
      clamp(((e.clientY - b.top) * h) / b.height, 0, h),
    ];
  }
  function paint() {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(src, 0, 0);
    if (!active || !rect) return;
    const [x, y, r, b] = rect,
      s = w / canvas.getBoundingClientRect().width;
    ctx.save();
    ctx.fillStyle = '#0b161bb0';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(x, y, r - x, b - y);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#fff9';
    ctx.lineWidth = s;
    for (let i of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(x + (r - x) * i, y);
      ctx.lineTo(x + (r - x) * i, b);
      ctx.moveTo(x, y + (b - y) * i);
      ctx.lineTo(r, y + (b - y) * i);
      ctx.stroke();
    }
    ctx.lineWidth = 2 * s;
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(x, y, r - x, b - y);
    ctx.fillStyle = '#fa5925';
    for (let u of [x, (x + r) / 2, r])
      for (let v of [y, (y + b) / 2, b]) {
        if (u !== x && u !== r && v !== y && v !== b) continue;
        ctx.beginPath();
        ctx.arc(
          u,
          v,
          (u === x || u === r) && (v === y || v === b) ? 7 * s : 5 * s,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
    ctx.restore();
  }
  function apply() {
    const [x, y, r, b] = rect.map(Math.round);
    let out = draw(Math.max(1, r - x), Math.max(1, b - y));
    out.getContext('2d').drawImage(src, -x, -y);
    commit(out, x, y);
  }
  canvas.onpointerdown = (e) => {
    if (!active || drag) return;
    e.preventDefault();
    const [x, y] = position(e),
      [l, t, r, b] = rect;
    const k = (w / canvas.getBoundingClientRect().width) * 23;
    const ax = Math.min(k, (r - l) * 0.34),
      ay = Math.min(k, (b - t) * 0.34);
    const edgeX = Math.abs(x - l) < ax ? -1 : Math.abs(x - r) < ax ? 1 : 0;
    const edgeY = Math.abs(y - t) < ay ? -1 : Math.abs(y - b) < ay ? 1 : 0;
    const outside = x < l - k || y < t - k || x > r + k || y > b + k;
    drag = { id: e.pointerId, x, y, edgeX, edgeY, outside, base: rect.slice() };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = position(e),
      [l, t, r, b] = drag.base,
      dx = x - drag.x,
      dy = y - drag.y;
    const { edgeX: a, edgeY: c } = drag,
      m = Math.min(
        w / 3,
        h / 3,
        Math.max(4, (w * 24) / canvas.getBoundingClientRect().width),
      );
    if (drag.outside) {
      if (Math.abs(dx) < m || Math.abs(dy) < m) return;
      rect = [
        Math.min(x, drag.x),
        Math.min(y, drag.y),
        Math.max(x, drag.x),
        Math.max(y, drag.y),
      ];
    } else if (a || c) {
      rect = [
        a < 0 ? clamp(l + dx, 0, r - m) : l,
        c < 0 ? clamp(t + dy, 0, b - m) : t,
        a > 0 ? clamp(r + dx, l + m, w) : r,
        c > 0 ? clamp(b + dy, t + m, h) : b,
      ];
    } else {
      const u = clamp(dx, -l, w - r),
        v = clamp(dy, -t, h - b);
      rect = [l + u, t + v, r + u, b + v];
    }
    paint();
  };
  canvas.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    canvas.onpointermove(e);
    drag = null;
    apply();
  };
  canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) {
      rect = drag.base;
      drag = null;
      paint();
    }
  };
  return (on) => {
    active = on;
    drag = null;
    canvas.classList.toggle('cropping', on);
    if (on) {
      rect ??= [0.09 * w, 0.09 * h, 0.91 * w, 0.91 * h];
      apply();
    } else rect = null;
    paint();
  };
}
