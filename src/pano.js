import { draw } from './models';
import { bitmap, blob, thumb, clamp, titles, validPins } from './roomdata';
const full = () => [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const axes = {
  right: 'Sağa →',
  down: 'Aşağı ↓',
  left: 'Sola ←',
  up: 'Yukarı ↑',
};
const button = (a, label, cls = 'rbtn') =>
  `<button data-pan="${a}" class="${cls}">${label}</button>`;
export function panorama({ root, room, start, tour, native, toast, exit }) {
  const deferred = [];
  let reviewing = false,
    face = start,
    axis,
    frames,
    changes,
    pins,
    stream,
    working = false,
    ended = false,
    auto = false,
    serial = 0,
    guide = 0,
    preview,
    index = 1,
    liveBusy = false,
    dirty = false;
  const worker = new Worker('stitch8.js'),
    jobs = new Map();
  native?.roomRotation?.(true);
  root.scrollTop = 0;
  root.innerHTML = `<section id="pano"><header>${button('back', '‹', 'rBack')}<strong></strong><span id="pCount"></span></header>
 <main><div id="pLive"><video muted autoplay playsinline></video><canvas id="pGhost"></canvas><i></i></div>
 <div id="pControls"><small id="pTip"></small><div class="pRow"><select id="pAxis">${Object.entries(
   axes,
 )
   .map(([k, v]) => `<option value="${k}">${v}</option>`)
   .join(
     '',
   )}</select>${button('auto', 'Otomatik') + button('undo', 'Sonu sil')}</div>
 <div class="pRow">${button('pick', 'Galeri') + button('snap', 'Çek', 'primary') + button('join', 'Birleştir', 'rOn')}</div>
 <button data-pan="next" class="rbtn" hidden></button>
 <input type="file"  accept="image/*" multiple hidden></div></main>
 <article hidden><canvas id="pView"></canvas><p id="pInfo"></p><div id="pFine"></div>
 <div class="pair">${button('more', 'Çekime dön') + button('whole', 'Tam çerçeve')}</div>${button('save', 'Kaydet', 'primary')}</article>
 <aside hidden></aside></section>`;
  const el = root.firstChild,
    $ = (s) => el.querySelector(s),
    btn = (k) => $(`[data-pan="${k}"]`),
    video = $('video'),
    tip = $('#pTip'),
    view = $('#pView'),
    ghost = $('#pGhost'),
    progress = $('aside');
  const msg = (s) => (tip.textContent = s);
  const resize = () => {
    if (!video.videoWidth) return;
    const w = video.clientWidth,
      h = video.clientHeight,
      r = video.videoWidth / video.videoHeight;
    ghost.style.width = Math.min(w, h * r) + 'px';
    ghost.style.height = Math.min(h, w / r) + 'px';
  };
  const ro = new ResizeObserver(resize);
  ro.observe(video);
  video.onresize = resize;
  worker.onmessage = ({ data: m }) => {
    if (m.progress) {
      progress.textContent =
        'Eşleştiriliyor · ' + m.progress + ' / ' + frames.length;
      return;
    }
    let j = jobs.get(m.seq);
    if (!j) return;
    jobs.delete(m.seq);
    if (m.error) j.no(Error(m.error));
    else j.ok(m.result);
  };
  worker.onerror = () => {
    for (const job of jobs.values())
      job.no(Error('Birleştirme başlatılamadı.'));
    jobs.clear();
  };
  const request = (data) =>
    new Promise((ok, no) => {
      const seq = ++serial;
      jobs.set(seq, { ok, no });
      worker.postMessage({ ...data, seq });
    });
  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }
  let opening = false;
  async function camera() {
    if (ended || document.hidden || $('main').hidden || opening) return;
    opening = true;
    try {
      if (!stream?.active) {
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });
        if (ended || document.hidden) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        video.srcObject = s;
      }
      await video.play();
      resize();
    } catch {
      msg('Kamera açılamadı. Galeriden sırayla birden çok kare seçebilirsin.');
    } finally {
      opening = false;
    }
  }
  function visibility() {
    if (document.hidden) {
      stop();
      setAuto(false);
    } else camera();
  }
  document.addEventListener('visibilitychange', visibility);
  function leave() {
    ended = true;
    clearInterval(timer);
    guide++;
    stop();
    worker.terminate();
    preview?.image.close();
    ro.disconnect();
    document.removeEventListener('visibilitychange', visibility);
    native?.roomRotation?.(false);
    exit(face);
  }
  function back() {
    if (working) return;
    if (!progress.hidden) {
      progress.hidden = true;
      return;
    }
    if (!$('article').hidden) return capture();
    if (dirty || deferred.length) {
      progress.innerHTML = `<p>Onaylanmamış kareler silinsin mi? Onayladığın yüzeyler oda formunda kalır.</p><div class="pair">${button('stay', 'Devam et') + button('quit', 'Çık', 'danger')}</div>`;
      progress.hidden = false;
    } else leave();
  }
  function count() {
    $('strong').textContent =
      titles[face] + (tour ? ' · ' + (face + 1) + '/4' : '');
    $('#pCount').textContent = frames.length + ' kare';
    btn('next').hidden = !tour || face === 3 || reviewing;
    btn('next').textContent = 'Köşeye geldim → ' + titles[face + 1];
    btn('join').textContent =
      deferred.length && !reviewing ? 'İncele' : 'Birleştir';
    btn('next').disabled =
      btn('join').disabled =
      btn('undo').disabled =
        !frames.length;
  }
  function reset() {
    const prev = room.photos[face],
      p = prev?.panorama;
    frames = p ? [...p.frames] : prev ? [prev.file] : [];
    axis = p?.axis || 'right';
    changes = structuredClone(p?.changes || []);
    pins = prev ? structuredClone(prev.pins) : full();
    index = 1;
    dirty = false;
    $('#pAxis').value = axis;
    capture();
  }
  function capture() {
    preview?.image.close();
    preview = null;
    $('article').hidden = true;
    $('main').hidden = false;
    count();
    camera();
    last();
    msg(
      (face < 4
        ? 'Sol köşeden başla, saat yönünde ilerle.'
        : 'Üst kenarı A duvarına yönelt. Telefonu yüzeye paralel tut.') +
        ' Karelerin yaklaşık yarısı örtüşsün. Aynı yönde tut.',
    );
  }
  async function last() {
    let stamp = ++guide;
    ghost.width = 1;
    if (!frames.length) return;
    try {
      const c = await bitmap(await frames.at(-1), 600);
      if (stamp === guide && !ended) reference(c);
    } catch {
      msg('Son kare okunamadı. Silip yeniden çek.');
    }
  }
  function reference(c) {
    guide++;
    let r = Math.min(1, 500 / Math.max(c.width, c.height)),
      w = (ghost.width = Math.round(c.width * r)),
      h = (ghost.height = Math.round(c.height * r));
    const d = ghost.getContext('2d');
    d.drawImage(
      c,
      axis === 'right' ? -0.56 * w : axis === 'left' ? 0.56 * w : 0,
      axis === 'down' ? -0.56 * h : axis === 'up' ? 0.56 * h : 0,
      w,
      h,
    );
    if (auto) track(c, true);
  }
  function setAuto(on) {
    auto = on;
    btn('auto').className = on ? 'rOn' : 'rbtn';
    btn('auto').textContent = on ? 'Oto açık' : 'Otomatik';
    if (on) {
      last();
      msg(
        frames.length
          ? 'Yavaşça ilerle.'
          : 'Başlamak için ilk kareyi Çek ile al.',
      );
    } else {
      guide++;
      msg('Elle çekim · Yaklaşık yarım kare ilerle.');
    }
  }
  let lastSnap = 0;
  function snap() {
    if (working || !video.videoWidth || video.readyState < 2)
      return msg('Kamera hazırlanıyor. Galeriden de ekleyebilirsin.');
    const k = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
    const c = draw(
      Math.round(video.videoWidth * k),
      Math.round(video.videoHeight * k),
    );
    c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
    lastSnap = performance.now();
    frames.push(blob(c, 'image/jpeg', 0.93).catch(() => null));
    dirty = true;
    pins = full();
    reference(c);
    count();
    msg(
      'Kare ' +
        frames.length +
        ' alındı · ' +
        axes[axis] +
        ' · Köşede ' +
        (btn('next').hidden ? 'incele.' : 'diğer duvara geç.') +
        '',
    );
    $('#pLive').animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 200 });
  }
  async function track(img, first) {
    const stamp = guide;
    if (!first) liveBusy = true;
    try {
      const w = img.videoWidth || img.width,
        h = img.videoHeight || img.height,
        k = 520 / Math.max(w, h),
        c = draw(Math.round(w * k), Math.round(h * k)),
        d = c.getContext('2d');
      d.drawImage(img, 0, 0, c.width, c.height);
      const { center: p } = await request({
        action: 'live',
        first,
        data: d.getImageData(0, 0, c.width, c.height),
      });
      if (first || ended || !auto || stamp !== guide || working) return;
      if (!p) return msg('Ortak ayrıntı yok. Biraz geri dön veya elle çek.');
      const x = p[0] - 0.5,
        y = p[1] - 0.5,
        along = { right: x, left: -x, down: y, up: -y }[axis],
        cross = ['right', 'left'].includes(axis) ? y : x;
      if (Math.abs(cross) > 0.21) return msg('Önceki karenin hizasına dön.');
      if (along > 0.68) return msg('Fazla ilerledin. Biraz geri dön.');
      if (along >= 0.43) snap();
      else
        msg(
          axes[axis] +
            ' · ' +
            Math.round(clamp(along / 0.43) * 100) +
            '% · Yavaşça ilerle',
        );
    } catch {
      if (!ended) {
        setAuto(false);
        msg('Otomatik takip açılamadı. Çek ile devam et.');
      }
    } finally {
      if (!first) liveBusy = false;
    }
  }
  const timer = setInterval(() => {
    if (
      auto &&
      frames.length &&
      !working &&
      !liveBusy &&
      video.readyState >= 2 &&
      performance.now() - lastSnap > 750
    )
      track(video, false);
  }, 370);
  async function run(label, fn) {
    if (working || ended) return;
    working = true;
    progress.hidden = false;
    progress.textContent = label;
    try {
      await fn();
    } catch (e) {
      toast(e.message || 'Görüntü okunamadı.');
    } finally {
      progress.hidden = true;
      working = false;
    }
  }
  function paint() {
    const { image, outline } = preview,
      d = view.getContext('2d');
    view.width = image.width;
    view.height = image.height;
    d.drawImage(image, 0, 0);
    const scale = view.width / Math.max(1, view.clientWidth);
    function path(points, color, width) {
      d.beginPath();
      for (let [x, y] of points) d.lineTo(x * view.width, y * view.height);
      d.closePath();
      d.strokeStyle = color;
      d.lineWidth = width * scale;
      d.stroke();
    }
    if (outline[index]) {
      d.setLineDash([6 * scale, 4 * scale]);
      path(outline[index], '#ff7929', 2);
      d.setLineDash([]);
    }
    path(pins, '#102b24', 4);
    path(pins, validPins(pins) ? 'white' : 'red', 2);
    pins.forEach(([x, y]) => {
      d.beginPath();
      d.arc(x * view.width, y * view.height, 10 * scale, 0, 7);
      d.fillStyle = '#ff6521';
      d.fill();
      d.stroke();
    });
  }
  let drag = -1;
  function point(e) {
    const r = view.getBoundingClientRect();
    return [
      clamp((e.clientX - r.left) / r.width),
      clamp((e.clientY - r.top) / r.height),
    ];
  }
  view.onpointerdown = (e) => {
    let [u, v] = point(e);
    let distances = pins.map(([x, y]) =>
      Math.hypot((x - u) * view.clientWidth, (y - v) * view.clientHeight),
    );
    drag = distances.indexOf(Math.min(...distances));
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove = (e) => {
    if (drag >= 0) {
      pins[drag] = point(e);
      dirty = true;
      paint();
    }
  };
  view.onlostpointercapture = () => (drag = -1);
  function fine() {
    const panel = $('#pFine');
    if (frames.length < 2) {
      panel.innerHTML = '';
      return;
    }
    const e = changes[index] || {};
    panel.innerHTML = `<div class="pRow"><select id="pWhich">${frames
      .slice(1)
      .map(
        (_, i) =>
          `<option value="${i + 1}" ${i + 1 === index ? 'selected' : ''}>${i + 2}. kare ${preview.weak.includes(i + 1) ? '· kontrol' : ''}</option>`,
      )
      .join('')}</select>${button('approve', 'Hizayı onayla')}</div>
 <details ${preview.weak.includes(index) || e.open ? 'open' : ''}><summary>Hizayı düzelt</summary><div class="pair">${[
   ['x', 'Yatay', -120, 120],
   ['y', 'Dikey', -120, 120],
   ['turn', 'Açı', -45, 45],
   ['k', 'Ölçek', 45, 190],
 ]
   .map(
     ([key, name, min, max]) =>
       `<label>${name}<input type="range" data-adjust="${key}" min="${min}" max="${max}" value="${key === 'turn' ? e.turn || 0 : Math.round(100 * (e[key] ?? (key === 'k' ? 1 : 0)))}"></label>`,
   )
   .join(
     '',
   )}${button('straight', 'Düz diz') + button('reset', 'İlk eşleşme')}</div></details>`;
    $('#pWhich').onchange = (e) => {
      index = +e.target.value;
      fine();
      paint();
    };
    panel.querySelectorAll('input').forEach(
      (input) =>
        (input.onchange = () => {
          let k = input.dataset.adjust;
          adjust({
            ...e,
            open: true,
            [k]: +input.value / (k === 'turn' ? 1 : 100),
          });
        }),
    );
  }
  async function review(initial) {
    const result = await request({
      files: initial ? frames : undefined,
      changes,
      axis,
    });
    preview?.image.close();
    preview = result;
    if (initial) index = result.weak[0] || 1;
    video.pause();
    $('main').hidden = true;
    $('article').hidden = false;
    paint();
    fine();
    $('#pInfo').textContent =
      (result.weak.length
        ? 'Hizayı kontrol et · ' +
          result.weak.map((i) => i + 1).join(', ') +
          '. kare. '
        : '') +
      'Beyaz çerçevenin köşelerini yüzeye sürükle. ' +
      (result.gaps > 0.007 ? 'Boş kenarları dışarıda bırak. ' : '') +
      (frames.length > 1 ? 'Turuncu kesikler seçili kareyi gösterir.' : '');
    btn('save').disabled = !!result.weak.length;
    btn('save').textContent =
      tour && face < 3
        ? 'Onayla → ' + titles[face + 1]
        : 'Yüzeyi oda formuna ekle';
  }
  function adjust(edit) {
    run('Hiza güncelleniyor…', async () => {
      const prev = changes[index];
      changes[index] = edit;
      dirty = true;
      try {
        await review(false);
      } catch (e) {
        changes[index] = prev;
        fine();
        throw e;
      }
    });
  }
  async function nextDraft() {
    const draft = deferred.shift();
    ({ face, axis, frames, pins, changes } = draft);
    dirty = true;
    $('#pAxis').value = axis;
    capture();
    await assemble();
  }
  async function assemble() {
    setAuto(false);
    frames = await Promise.all(frames);
    if (frames.some((f) => !f))
      throw Error('Bir kare kaydedilemedi. Son kareyi silip tekrar çek.');
    await review(true);
  }
  const input = $('input');
  input.onchange = () => {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length) return;
    run('Kareler alınıyor…', async () => {
      setAuto(false);
      for (let file of files) {
        const c = await bitmap(file, 1920);
        frames.push(await blob(c, 'image/jpeg', 0.94));
        reference(c);
        dirty = true;
        count();
        pins = full();
      }
      msg('Kareler seçim sırasıyla eklendi. Birleştir ile kontrol et.');
    });
  };
  $('#pAxis').onchange = (e) => {
    axis = e.target.value;
    last();
    msg(axes[axis] + ' · Kareleri yarı yarıya örtüştür.');
  };
  el.onclick = (e) => {
    const a = e.target.closest('[data-pan]')?.dataset.pan;
    if (!a || working) return;
    if (a === 'back') return back();
    if (a === 'stay') progress.hidden = true;
    if (a === 'quit') leave();
    if (a === 'auto') setAuto(!auto);
    if (a === 'snap') snap();
    if (a === 'pick') input.click();
    if (a === 'undo') {
      frames.pop();
      changes.length = Math.min(changes.length, frames.length);
      pins = full();
      dirty = true;
      count();
      last();
      msg('Son kare kaldırıldı.');
    }
    if (a === 'next') {
      const enabled = auto;
      deferred.push({ face, axis, frames, pins, changes });
      face++;
      reset();
      if (enabled) setAuto(true);
      msg(
        titles[face] +
          ' · Yeni duvarın ilk karesini Çek ile al. ' +
          deferred.length +
          ' duvar inceleme bekliyor.',
      );
    }
    if (a === 'join')
      run('Kareler hazırlanıyor…', async () => {
        if (deferred.length && !reviewing) {
          deferred.push({ face, axis, frames, pins, changes });
          reviewing = true;
          await nextDraft();
        } else await assemble();
      });
    if (a === 'approve') adjust({ ...changes[index], touched: true });
    if (a === 'straight') adjust({ reset: true, open: true });
    if (a === 'reset') adjust({});
    if (a === 'more') capture();
    if (a === 'whole') {
      pins = full();
      dirty = true;
      paint();
    }
    if (a === 'save') {
      if (!validPins(pins)) return toast('Köşeler kesişmemeli.');
      run('Yüzey oluşturuluyor…', async () => {
        const result =
          frames.length === 1
            ? { file: frames[0], mats: preview.mats }
            : await request({ changes, axis, high: true });
        room.photos[face] = {
          file: result.file,
          pins,
          thumb: thumb(preview.image),
          panorama: { frames, mats: result.mats, changes, axis },
        };
        if (deferred.length) {
          await nextDraft();
        } else if (tour && face < 3) {
          reviewing = false;
          face++;
          reset();
        } else leave();
      });
    }
  };
  reset();
  return { back };
}
