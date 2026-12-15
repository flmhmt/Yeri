import { extract } from './vision';
import { draw } from './models';
import { trim } from './hull';

// Store the selection at source resolution. Zooming and moving the view never resamples it.
export function maskTool(lab, source, initial, save, say, task) {
  const w = source.width,
    h = source.height,
    work = draw(w, h),
    ink = work.getContext('2d', { willReadFrequently: true });
  ink.drawImage(initial, 0, 0);
  const root = document.createElement('section');
  root.id = 'tracer';
  const b = (k, t) => '<button data-cut="' + k + '">' + t + '</button>';
  root.innerHTML =
    '<header>' +
    b('cancel', 'Vazgeç') +
    '<strong>Hassas kesim</strong>' +
    b('done', 'Uygula') +
    '</header><canvas id="traceView"></canvas><div id="traceInfo"></div><footer><div>' +
    b('path', 'Nokta') +
    b('erase', 'Silgi') +
    b('paint', 'Geri boya') +
    b('fill', 'Bölge sil') +
    b('pan', 'Taşı') +
    '</div><div id="traceOps">' +
    b('smooth', 'Kavisli') +
    b('clear', 'Temizle') +
    b('keep', 'İçini tut') +
    b('hole', 'İçini sil') +
    b('add', 'Ekle') +
    '</div><div id="traceSize"><span></span><input aria-label="Araç boyutu" type="range" min="2" max="90" value="24"></div><div><output>1×</output><input aria-label="Büyütme" id="traceZoom" type="range" min="1" max="10" step=".1" value="1">' +
    b('fit', 'Sığdır') +
    '</div><div>' +
    b('undo', '↶ Geri al') +
    b('smart', 'Nesne sil') +
    b('reset', 'Orijinal') +
    b('preview', 'Kesimi gör') +
    '</div></footer>';
  lab.append(root);
  const el = (s) => root.querySelector(s),
    key = (k) => el('[data-cut="' + k + '"]'),
    canvas = el('canvas'),
    view = canvas.getContext('2d'),
    slider = el('#traceSize input'),
    zoom = el('#traceZoom');
  let tool = 'path',
    dots = [],
    smooth = true,
    preview = false,
    drag,
    history = [],
    dx = 0,
    dy = 0,
    s = 1,
    W,
    H,
    frame = 0;
  const clamp = (a, l, h) => Math.max(l, Math.min(h, a));
  function path() {
    let p = new Path2D(),
      n = dots.length;
    if (!n) return p;
    p.moveTo(dots[0].x, dots[0].y);
    if (n < 3 || !smooth) for (let a of dots) p.lineTo(a.x, a.y);
    else
      for (let i = 0; i < n; i++) {
        let a = dots[(i + n - 1) % n],
          b = dots[i],
          c = dots[(i + 1) % n],
          d = dots[(i + 2) % n];
        // Limit tangents near closely spaced control points.
        let len = (l, r) => Math.hypot(l.x - r.x, l.y - r.y),
          span = len(b, c);
        let u = span / (3 * (span + len(a, b)) || 1),
          v = span / (3 * (span + len(c, d)) || 1);
        p.bezierCurveTo(
          b.x + (c.x - a.x) * u,
          b.y + (c.y - a.y) * u,
          c.x - (d.x - b.x) * v,
          c.y - (d.y - b.y) * v,
          c.x,
          c.y,
        );
      }
    if (n >= 3) p.closePath();
    return p;
  }
  function refresh() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function render() {
    frame = 0;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    let r = Math.min(3, devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(W * r) ||
      canvas.height !== Math.round(H * r)
    ) {
      canvas.width = Math.round(W * r);
      canvas.height = Math.round(H * r);
    }
    s = Math.min((W - 22) / w, (H - 22) / h) * zoom.value;
    dx = clamp(dx, (-w * s) / 2, (w * s) / 2);
    dy = clamp(dy, (-h * s) / 2, (h * s) / 2);
    view.setTransform(r, 0, 0, r, 0, 0);
    view.clearRect(0, 0, W, H);
    view.translate(W / 2 + dx, H / 2 + dy);
    view.scale(s, s);
    view.translate(-w / 2, -h / 2);
    if (!preview) {
      view.fillStyle = '#472823';
      view.fillRect(0, 0, w, h);
      view.globalAlpha = 0.34;
      view.drawImage(source, 0, 0);
      view.globalAlpha = 1;
    }
    view.drawImage(work, 0, 0);
    if (!preview) {
      const dot = (p, n, color) => {
        view.beginPath();
        view.arc(p.x, p.y, n / s, 0, Math.PI * 2);
        view.fillStyle = color;
        view.fill();
        view.lineWidth = 1.6 / s;
        view.strokeStyle = '#fff';
        view.stroke();
      };
      if (dots.length) {
        let p = path();
        view.fillStyle = '#ff732328';
        view.fill(p, 'evenodd');
        view.lineWidth = 3.6 / s;
        view.strokeStyle = '#511a0f';
        view.stroke(p);
        view.lineWidth = 1.9 / s;
        view.strokeStyle = '#ff9b5f';
        view.stroke(p);
        dots.forEach((a, i) => dot(a, 5, i ? '#fa6228' : '#247a69'));
      }
      if (drag && ['paint', 'erase'].includes(tool))
        dot(drag.p, slider.value / 2, '#ff7e4336');
    }
    for (let k of ['path', 'erase', 'paint', 'fill', 'pan', 'smart'])
      key(k).classList.toggle('active', tool === k);
    key('clear').disabled = !dots.length;
    key('smooth').textContent = smooth ? 'Kavisli' : 'Düz çizgi';
    key('preview').textContent = preview ? 'Düzenle' : 'Kesimi gör';
    key('preview').classList.toggle('active', preview);
    el('output').textContent = Number(zoom.value).toLocaleString('tr-TR') + '×';
    el('#traceOps').hidden = !['path', 'pan', 'smart'].includes(tool);
    el('#traceSize').hidden = !el('#traceOps').hidden;
    el('#traceSize span').textContent =
      (tool === 'fill' ? 'Renk toleransı ' : 'Fırça çapı ') + slider.value;
    for (let k of ['keep', 'hole', 'add']) key(k).disabled = dots.length < 3;
    key('undo').disabled = !history.length;
    el('#traceInfo').textContent = preview
      ? 'Damalı kısımlar modelden çıkarılır.'
      : {
          path:
            dots.length < 3
              ? 'Çevreye dokun. Noktaları tutup sürükleyebilirsin.'
              : dots.length + ' nokta · Alanın içini tut, sil veya geri ekle.',
          erase: 'İstenmeyen kısımları sürükleyerek sil.',
          paint: 'İnce dalları ve eksik yerleri geri boya.',
          pan: 'Görseli kaydır. Düzenlemeye dönmek için araç seç.',
          smart: 'İstenmeyen nesneye dokun. Sonucu kontrol et.',
          fill: 'Aynı renkteki bitişik alanı silmek için dokun.',
        }[tool];
  }
  function checkpoint(pixels) {
    let alpha;
    if (pixels) {
      let m = ink.getImageData(0, 0, w, h).data;
      alpha = new Uint8ClampedArray(w * h);
      for (let i = 0; i < w * h; i++) alpha[i] = m[i * 4 + 3];
    }
    history.push({ dots: dots.map((p) => ({ ...p })), alpha });
    if (history.length > 80) history.shift();
    if (history.filter((x) => x.alpha).length > 7)
      history.splice(0, history.findIndex((x) => x.alpha) + 1);
  }
  function apply(k) {
    checkpoint(true);
    ink.save();
    if (k === 'keep') ink.clearRect(0, 0, w, h);
    if (k === 'hole') {
      ink.globalCompositeOperation = 'destination-out';
      ink.fill(path(), 'evenodd');
    } else {
      ink.clip(path(), 'evenodd');
      ink.drawImage(source, 0, 0);
    }
    ink.restore();
    dots = [];
  }
  function brush(p, q) {
    ink.save();
    ink.strokeStyle = ink.fillStyle =
      tool === 'paint' ? ink.createPattern(source, 'no-repeat') : '#000';
    if (tool === 'erase') ink.globalCompositeOperation = 'destination-out';
    ink.lineWidth = slider.value / s;
    ink.lineCap = 'round';
    ink.beginPath();
    ink.moveTo(p.x, p.y);
    ink.lineTo(q.x, q.y);
    ink.stroke();
    ink.beginPath();
    ink.arc(q.x, q.y, slider.value / (2 * s), 0, Math.PI * 2);
    ink.fill();
    ink.restore();
  }
  function region(p) {
    const data = ink.getImageData(0, 0, w, h),
      a = data.data,
      first =
        Math.min(w - 1, Math.floor(p.x)) + w * Math.min(h - 1, Math.floor(p.y)),
      base = a.slice(first * 4, first * 4 + 3),
      tol = +slider.value;
    const stack = new Int32Array(w * h);
    let n = 0;
    function check(k) {
      const j = k * 4;
      if (
        !a[j + 3] ||
        Math.max(
          Math.abs(a[j] - base[0]),
          Math.abs(a[j + 1] - base[1]),
          Math.abs(a[j + 2] - base[2]),
        ) > tol
      )
        return;
      a[j + 3] = 0;
      stack[n++] = k;
    }
    check(first);
    while (n) {
      let k = stack[--n];
      if (k % w) check(k - 1);
      if (k % w < w - 1) check(k + 1);
      if (k >= w) check(k - w);
      if (k < w * (h - 1)) check(k + w);
    }
    ink.putImageData(data, 0, 0);
  }
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left - W / 2 - dx) / s + w / 2, 0, w),
      y: clamp((e.clientY - rect.top - H / 2 - dy) / s + h / 2, 0, h),
    };
  }
  canvas.onpointerdown = (e) => {
    if (drag || preview || !W) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    let p = point(e);
    if (tool === 'smart') {
      task('Seçilen nesne ayrılıyor…', async () => {
        let selected = await extract(
          source,
          Math.min(0.9999, p.x / w),
          Math.min(0.9999, p.y / h),
          null,
        );
        if (!root.isConnected) return;
        checkpoint(true);
        ink.save();
        ink.globalCompositeOperation = 'destination-out';
        ink.drawImage(selected, 0, 0);
        ink.restore();
        preview = true;
        refresh();
        say('Kesimi kontrol et. Gerekirse Geri al veya Geri boya.');
      });
      return;
    }
    drag = { id: e.pointerId, p, x: e.clientX - dx, y: e.clientY - dy };
    if (tool !== 'pan') checkpoint(tool !== 'path');
    if (tool === 'path') {
      let dist = 15 / s,
        i = -1;
      dots.forEach((v, j) => {
        let f = Math.hypot(p.x - v.x, p.y - v.y);
        if (f < dist) {
          i = j;
          dist = f;
        }
      });
      drag.index = i < 0 ? dots.push(p) - 1 : i;
    } else if (tool === 'fill') region(p);
    else if (tool !== 'pan') brush(p, p);
    refresh();
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const p = point(e);
    if (tool === 'pan') {
      dx = e.clientX - drag.x;
      dy = e.clientY - drag.y;
    } else if (tool === 'path') dots[drag.index] = p;
    else if (tool !== 'fill') brush(drag.p, p);
    drag.p = p;
    refresh();
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === drag?.id) {
          drag = null;
          refresh();
        }
      };
  let lastZoom = 1;
  function magnify() {
    dx *= zoom.value / lastZoom;
    dy *= zoom.value / lastZoom;
    lastZoom = +zoom.value;
    refresh();
  }
  zoom.oninput = magnify;
  slider.oninput = refresh;
  const observer = new ResizeObserver(refresh);
  observer.observe(canvas);
  function finish(result) {
    observer.disconnect();
    cancelAnimationFrame(frame);
    root.remove();
    save(result);
  }
  root.onclick = (e) => {
    const k = e.target.closest('button')?.dataset.cut;
    if (!k || drag) return;
    if (k === 'cancel') return finish(null);
    if (k === 'done') {
      if (dots.length)
        return say(
          'Önce içini tut, sil veya ekle. Gereksiz noktaları geri al.',
        );
      try {
        trim(work);
      } catch (err) {
        return say(err.message);
      }
      return finish(work);
    }
    if (k === 'preview') preview = !preview;
    else if (k === 'fit') {
      dx = dy = 0;
      zoom.value = 1;
      magnify();
    } else {
      preview = false;
      if (['path', 'erase', 'paint', 'pan', 'fill', 'smart'].includes(k))
        tool = k;
      if (k === 'smooth') smooth = !smooth;
      if (k === 'clear') {
        checkpoint(false);
        dots = [];
      }
      if (['keep', 'hole', 'add'].includes(k)) apply(k);
      if (k === 'reset') {
        checkpoint(true);
        ink.clearRect(0, 0, w, h);
        ink.drawImage(source, 0, 0);
        dots = [];
      }
      if (k === 'undo' && history.length) {
        let prev = history.pop();
        dots = prev.dots;
        if (prev.alpha) {
          let data = source.getContext('2d').getImageData(0, 0, w, h);
          for (let i = 0; i < w * h; i++) data.data[i * 4 + 3] = prev.alpha[i];
          ink.putImageData(data, 0, 0);
        }
      }
    }
    refresh();
  };
  refresh();
  return { cancel: () => finish(null) };
}
