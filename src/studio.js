import { maskTool } from './mask';
import { cropTool } from './crop';
import * as T from 'three';
import { draw, dispose, illuminate, loadGLB } from './models';
import { clean, extract } from './vision';
import { reconstruct, labels, trim, encode } from './hull';

let dbReady;
function db() {
  if (!dbReady)
    dbReady = new Promise((resolve, reject) => {
      const r = indexedDB.open('yeri-atolye', 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore('models', { keyPath: 'id' });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  return dbReady;
}
async function store(method, data) {
  const conn = await db();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction(
      'models',
      method === 'get' ? 'readonly' : 'readwrite',
    );
    const r = tx.objectStore('models')[method](data);
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () => reject(tx.error || Error('Model kaydedilemedi.'));
  });
}
async function entries() {
  let conn = await db();
  return new Promise((resolve, reject) => {
    let out = [],
      r = conn
        .transaction('models')
        .objectStore('models')
        .openCursor(null, 'prev');
    r.onsuccess = () => {
      let c = r.result;
      if (!c) return resolve(out);
      let { id, name, dims, thumb } = c.value;
      out.push({ id, name, dims, thumb });
      c.continue();
    };
    r.onerror = () => reject(r.error);
  });
}
const $ = (id) => document.getElementById(id),
  esc = (t) =>
    String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const titles = [
  'Dış hatlardan',
  'Lamba · dönel',
  'Bitki · ince dal',
  'Giyim · kumaş',
  'Saat · oval',
  'Kutu / tablo',
  'Yuvarlak',
  'Yumuşak kenar',
];
const modes = [
  'hull',
  'lamp',
  'plant',
  'cloth',
  'watch',
  'box',
  'round',
  'soft',
];
const btn = (id, t, cls = 'secondary') =>
  '<button data-lab="' + id + '" class="' + cls + '">' + t + '</button>';
const opt = (v, t, on) =>
  '<option value="' + v + '" ' + (on ? 'selected' : '') + '>' + t + '</option>';
const cm = (v) => Math.round(v * 10) / 10;
export function createStudio(api) {
  const lab = $('lab'),
    multi = $('shots');
  let high = true,
    pot = 0,
    strength = 1,
    manualSize = false,
    shots = [],
    mode = 'hull',
    finish = 'auto',
    dims = [40, 30, 15],
    name = '',
    source = null,
    busy = false,
    screen = '',
    current = null,
    buffer = null,
    record = null,
    selection = -1,
    editor,
    renderer,
    scene,
    camera,
    spin,
    dist,
    generation = 0;
  const open = () => !lab.hidden;
  const say = api.toast;
  function clear() {
    if (current) {
      spin.remove(current);
      dispose(current);
      current = null;
    }
    buffer = null;
    record = null;
  }
  function close() {
    generation++;
    clear();
    lab.hidden = true;
    lab.replaceChildren();
    shots = [];
    editor = null;
    screen = '';
    api.returning();
  }
  function page(title, body, key) {
    $('toast').hidden = true;
    screen = key;
    lab.hidden = false;
    lab.innerHTML =
      '<header class="labtop">' +
      btn('back', '‹', 'labback') +
      '<h2>' +
      title +
      '</h2>' +
      btn('end', '×', 'labback') +
      '</header><div class="labbody">' +
      body +
      '</div>';
    lab.scrollTop = 0;
  }
  function back() {
    if (busy) return say('İşlem bitince geri dönebilirsin.');
    if (screen === 'edit') {
      if (editor?.maskTool) return editor.maskTool.cancel();
      editor = null;
      return form();
    }
    if (screen === 'delete') return showResult();
    if (screen === 'result' && shots.length) {
      clear();
      return form();
    }
    if (screen === 'result' || screen === 'delete') {
      clear();
      return library();
    }
    if (screen === 'form' && source === 'list') return library();
    close();
  }
  function reset(src) {
    source = src;
    pot = 0;
    manualSize = false;
    shots = [];
    mode = 'hull';
    strength = 1;
    finish = 'auto';
    dims = [40, 30, 15];
    name = '';
    selection = -1;
    clear();
    form();
  }
  function form() {
    let slots = shots
      .map(
        (s, i) =>
          '<div class="shot"><button data-lab="edit' +
          i +
          '"><img src="' +
          s.thumb +
          '"><b>Kes / düzenle</b></button><select aria-label="Görsel yönü" id="side' +
          i +
          '">' +
          labels.map((l, j) => opt(j, l, s.side === j)).join('') +
          '</select>' +
          btn('drop' + i, '×', 'drop') +
          '</div>',
      )
      .join('');
    let names = labels.filter((_, i) => !shots.some((s) => s.side === i));
    page(
      '3B atölye',
      '<div class="labline"><b>Ürün fotoğrafları</b><strong>' +
        shots.length +
        ' / 6</strong></div>' +
        '<p>Ön görünüşü ve en az bir farklı yönü seç. Aynı nesneyi düz açıdan çek. Her fotoğrafın altından yönünü doğrula.</p>' +
        '<div class="shotgrid">' +
        slots +
        (shots.length < 6
          ? btn('pick', '<strong>＋</strong>Fotoğraf ekle', 'addshot')
          : '') +
        '</div>' +
        (shots.length
          ? '<small>' +
            (names.length
              ? 'Tahmini yüzler · ' + names.join(', ')
              : 'Altı yön de seçildi.') +
            '</small>'
          : '<small>Şeffaf PNG veya sade bir zemin en iyi sonucu verir. Karmaşık zeminlerde Kes / düzenle ile ürünü ayır.</small>') +
        (shots.some((s) => s.auto)
          ? '<small>Düz arka plan otomatik silindi. Kes / düzenle içinden orijinaline dönebilirsin.</small>'
          : '') +
        '<label>Model adı<input maxlength="45" id="modelName" placeholder="Örn. Salon tablosu" value="' +
        esc(name) +
        '"></label>' +
        '<div class="pair"><label>Gövde<select id="shape">' +
        modes.map((m, i) => opt(m, titles[i], m === mode)).join('') +
        '</select></label><label>Eksik yüzler<select id="finish">' +
        opt('auto', 'Otomatik', finish === 'auto') +
        opt('mirror', 'Simetri', finish === 'mirror') +
        opt('border', 'Kenar dokusu', finish === 'border') +
        '</select></label></div>' +
        '<small id="tip"></small><label id="potLabel" hidden><span>Saksı yüksekliği · <b id="potVal"></b></span><div id="potImage"><img alt="Ön kesim"><i></i></div><input id="pot" type="range" min="0" max="75" value="' +
        Math.round(pot * 100) +
        '"></label><label>Model kalitesi<select id="meshQuality">' +
        opt('high', 'Yüksek · ince ayrıntılar', high) +
        opt('balanced', 'Dengeli · daha az bellek', !high) +
        '</select></label>' +
        '<label id="reliefLabel" hidden><span>Yüzey kıvrımı · <b id="reliefOut">' +
        Math.round(strength * 100) +
        '%</b></span><input type="range" min="0" max="150" step="5" value="' +
        Math.round(strength * 100) +
        '" id="relief"></label>' +
        '<details><summary>Fotoğrafları nasıl çekmeliyim?</summary><p>Ön ve sağdan başla. Ürün tam kadraja girsin, kamerayı yüzeye paralel tut. Yan fotoğrafta ürünü dik tut. Üstten çekerken ürünün önü fotoğrafın altına, alttan çekerken üstüne gelsin. Arka plan kalırsa her görselde Kes / düzenle ile ürüne dokun.</p><p>Otomatik tamamlama, yanlarda simetriyi ve komşu yüzlerin renklerini kullanır. Yazılar ve görünmeyen ayrıntılar güvenilir biçimde üretilemez.</p></details><div class="labline"><b>Ürün ölçüsü</b>' +
        btn('ratios', 'Oranları al', 'textbtn') +
        '</div><div class="grid3">' +
        ['En', 'Boy', 'Derinlik']
          .map(
            (l, i) =>
              '<label>' +
              l +
              ' (cm)<input id="dim' +
              i +
              '" type="number" step="any" min=".1" max="2000" inputmode="decimal" value="' +
              dims[i] +
              '"></label>',
          )
          .join('') +
        '</div>' +
        '<small>Başlangıç ölçüleri tahminidir. Gerçek boyutları kontrol et.</small>' +
        btn('make', '3B model oluştur', 'primary') +
        btn('library', 'Modellerim'),
      'form',
    );
    $('meshQuality').onchange = (e) => (high = e.target.value === 'high');
    $('relief').oninput = (e) => {
      strength = +e.target.value / 100;
      $('reliefOut').textContent = e.target.value + '%';
    };
    function potGuide() {
      $('potVal').textContent = pot ? Math.round(pot * 100) + '%' : 'Saksı yok';
      let photo = shots.find((s) => s.side === 0);
      $('potImage').hidden = !photo;
      if (photo) {
        const img = $('potImage').firstChild;
        if (!img.hasAttribute('src'))
          img.src = photo.cut.toDataURL('image/png');
        $('potImage').lastChild.style.bottom = pot * 100 + '%';
      }
    }
    $('pot').oninput = (e) => {
      pot = e.target.value / 100;
      potGuide();
    };
    function tip() {
      $('potLabel').hidden = mode !== 'plant';
      if (mode === 'plant') potGuide();
      $('reliefLabel').hidden = !['watch', 'cloth', 'plant'].includes(mode);
      $('tip').textContent = {
        lamp: 'Dairesel başlık, ince boyun ve taban için. Arka planı temizle. Ön ve yan çekimleri aynı yükseklikten yap. Üst ve alt fotoğraflar kapak dokusuna yardım eder.',
        plant:
          'Ön kesim yaprakları ve aradaki boşlukları belirler. Yan görünümden derinlik tahmin edilir. Saksı varsa çizgiyi saksının üstüne getir.',
        cloth:
          'Ön fotoğrafta giysiyi zeminden ayır. Dış hat ve yerel tonlar kıvrımları belirler. Baskı kabarık görünürse kıvrımı azalt.',
        watch:
          'Kadran üstten görünsün. Kordon varsa açık ve düz çek, zemini sil. Oval kasa ve kordon eğrisi tahminidir. Yan fotoğraf kalınlığa yardım eder.',
        hull: 'Genel ürünlerde her yöndeki siluet hacmi belirler. Ön ve yan fotoğraf önerilir.',
        box: 'Tablo, kitap, TV ve kutular için. Fotoğrafları ürün sınırından kırp. Düz yanlar için Kenar dokusu seç.',
        round: 'Şişe ve vazolar için yuvarlatılmış yatay kesit.',
        soft: 'Oyuncak, minder ve kıyafet gibi nesnelerde köşeleri yumuşatır.',
      }[mode];
    }
    tip();
    $('shape').onchange = (e) => {
      mode = e.target.value;
      if (!manualSize) {
        dims[0] = mode === 'watch' ? 4.2 : mode === 'cloth' ? 50 : 40;
        if (shots.some((s) => s.side === 0)) {
          ratios();
          return;
        }
        $('dim0').value = dims[0];
      }
      tip();
    };
    $('finish').onchange = (e) => (finish = e.target.value);
    $('modelName').oninput = (e) => (name = e.target.value);
    for (let i = 0; i < 3; i++)
      $('dim' + i).oninput = (e) => {
        dims[i] = +e.target.value;
        manualSize = true;
      };
    shots.forEach(
      (s, i) =>
        ($('side' + i).onchange = (e) => {
          let other = shots.find((o) => o.side === +e.target.value);
          if (other) other.side = s.side;
          s.side = +e.target.value;
          refreshForm();
        }),
    );
    lab.querySelector('[data-lab="make"]').disabled = shots.length < 2;
  }
  function refreshForm() {
    if (!manualSize && shots.some((s) => s.side === 0)) ratios();
    else form();
  }
  function ratios() {
    const f = shots.find((s) => s.side === 0)?.cut,
      r = shots.find((s) => s.side === 1 || s.side === 3)?.cut,
      up = shots.find((s) => s.side === 4 || s.side === 5)?.cut;
    if (!f || !dims[0]) return say('Ön fotoğrafı ve ürün enini belirle.');
    let h = cm((dims[0] * f.height) / f.width);
    dims = [
      dims[0],
      h,
      r
        ? cm((h * r.width) / r.height)
        : up
          ? cm((dims[0] * up.height) / up.width)
          : manualSize
            ? dims[2]
            : mode === 'watch'
              ? 1.1
              : mode === 'lamp'
                ? dims[0]
                : mode === 'cloth'
                  ? 4
                  : 15,
    ];
    form();
  }
  async function read(file) {
    if (file.size > 25000000)
      throw Error('Tek fotoğraf en fazla 25 MB olabilir.');
    const url = URL.createObjectURL(file),
      img = new Image();
    try {
      img.src = url;
      await img.decode();
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)),
        original = draw(
          Math.max(1, Math.round(img.width * k)),
          Math.max(1, Math.round(img.height * k)),
        );
      const ctx = original.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, original.width, original.height);
      return original;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function initialCut(original) {
    // Only strip uniform backgrounds with four opaque, very similar corners.
    const w = original.width,
      h = original.height,
      d = original.getContext('2d');
    let colors = [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ].map(([x, y]) => d.getImageData(x, y, 1, 1).data);
    if (
      colors.some(
        (c) =>
          c[3] < 250 ||
          [0, 1, 2].some((i) => Math.abs(c[i] - colors[0][i]) > 12),
      )
    )
      return original;
    let full = clean(original, 18, true),
      c;
    try {
      c = trim(full);
    } catch {
      return original;
    }
    return c.width * c.height > w * h * 0.04 &&
      c.width * c.height < w * h * 0.96
      ? full
      : original;
  }
  function setCut(s, c) {
    let cut = trim(c),
      thumb = draw(192, 192),
      k = Math.min(180 / cut.width, 180 / cut.height);
    thumb
      .getContext('2d')
      .drawImage(
        cut,
        (192 - k * cut.width) / 2,
        (192 - k * cut.height) / 2,
        k * cut.width,
        k * cut.height,
      );
    s.full = c;
    s.cut = cut;
    s.thumb = thumb.toDataURL();
  }
  async function task(label, fn) {
    if (busy) return;
    busy = true;
    let status = $('labwait');
    status.textContent = label;
    status.hidden = false;
    try {
      await new Promise((r) => setTimeout(r, 40));
      await fn();
    } catch (e) {
      console.error(e);
      say(e.message || 'İşlem yapılamadı.');
    } finally {
      status.hidden = true;
      busy = false;
    }
  }
  multi.onchange = () => {
    const files = [...multi.files];
    multi.value = '';
    if (!files.length) return;
    if (files.length + shots.length > 6)
      return say('Bir model için en fazla 6 fotoğraf seçebilirsin.');
    task('Fotoğraflar hazırlanıyor…', async () => {
      let added = [];
      for (let file of files) {
        let original = await read(file),
          side = labels.findIndex(
            (_, i) => ![...shots, ...added].some((s) => s.side === i),
          );
        let s = { side, original };
        let cut = initialCut(original);
        s.auto = cut !== original;
        setCut(s, cut);
        added.push(s);
      }
      shots.push(...added);
      refreshForm();
    });
  };
  function edit(i) {
    selection = i;
    let s = shots[i];
    editor = {
      base: s.original,
      current: s.full || s.original,
      action: 'segment',
      points: [],
      result: null,
    };
    page(
      'Görseli düzenle',
      '<p id="editTip">Ürünün ortasına dokun. Yapay zekâ seçtiğin bölümü cihazda ayırır. Eksik bölümlere tekrar dokunabilirsin.</p><canvas id="maskView"></canvas><div class="pair">' +
        btn('segment', 'Ürünü ayır') +
        btn('crop', 'Elle kırp') +
        '</div>' +
        btn('contour', 'Hassas kesim · Nokta ve fırça', 'primary') +
        '<label>Tek renkli arka planı sil<input id="removeBg" type="range" min="0" max="100" value="0"></label><div class="labline"><b>Sonuç</b>' +
        btn('original', 'Orijinaline dön', 'textbtn') +
        '</div><div class="cutout" id="cutout"></div>' +
        btn('useMask', 'Bu görüntüyü kullan', 'primary'),
      'edit',
    );
    const view = $('maskView'),
      src = s.original;
    view.width = src.width;
    view.height = src.height;
    view.getContext('2d').drawImage(src, 0, 0);
    editor.crop = cropTool(view, src, (cut, x, y) => {
      const image = draw(src.width, src.height),
        ctx = image.getContext('2d');
      ctx.drawImage(editor.cropBase || src, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillRect(x, y, cut.width, cut.height);
      editor.current = image;
      paint();
    });
    view.onclick = (e) => {
      if (busy) return;
      let b = view.getBoundingClientRect(),
        x = (e.clientX - b.left) / b.width,
        y = (e.clientY - b.top) / b.height;
      if (editor.action === 'crop') return;
      task('Ürün ayrılıyor…', async () => {
        editor.result = await extract(src, x, y, editor.result);
        editor.current = editor.result;
        paint();
      });
    };
    $('removeBg').onchange = (e) => {
      editor.crop(false);
      editor.action = 'segment';
      $('editTip').textContent = 'Arka planı ayarlamak için sürgüyü kullan.';
      editor.current = clean(src, +e.target.value, true);
      editor.result = null;
      paint();
    };
    paint();
  }
  function paint() {
    try {
      $('cutout').replaceChildren(trim(editor.current));
    } catch {
      $('cutout').textContent =
        'Ürün görünmüyor. Kesimi genişlet veya orijinaline dön.';
    }
  }
  function render() {
    renderer.render(scene, camera);
  }
  function preview() {
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(Math.min(2.75, Math.max(1.5, devicePixelRatio)));
      scene = new T.Scene();
      illuminate(renderer, scene);
      spin = new T.Group();
      scene.add(spin);
      camera = new T.PerspectiveCamera(38, 1, 0.0001, 300);
    }
    const canvas = renderer.domElement,
      div = $('modelview');
    div.append(canvas);
    renderer.setSize(div.clientWidth, div.clientHeight);
    camera.aspect = div.clientWidth / div.clientHeight;
    camera.updateProjectionMatrix();
    let box = new T.Box3().setFromObject(current, true);
    dist =
      (box.getSize(new T.Vector3()).length() * 1.61) /
      Math.min(1, camera.aspect);
    spin.add(current);
    spin.rotation.set(0.16, -0.39, 0, 'XYZ');
    camera.position.z = dist;
    const touches = new Map(),
      slider = $('zoomModel');
    const span = () => {
      const [a, b] = touches.values();
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    };
    const zoom = (value) => {
      slider.value = value;
      camera.position.z = dist / +slider.value;
      render();
    };
    canvas.onpointerdown = (e) => {
      if (touches.size === 2) return;
      canvas.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    canvas.onpointermove = (e) => {
      const prev = touches.get(e.pointerId);
      if (!prev) return;
      const before = touches.size === 2 ? span() : 0;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (before) return zoom((+slider.value * span()) / before);
      spin.rotation.y += (e.clientX - prev.x) * 0.014;
      spin.rotation.x += (e.clientY - prev.y) * 0.014;
      render();
    };
    canvas.onpointerup = canvas.onpointercancel = (e) =>
      touches.delete(e.pointerId);
    slider.oninput = (e) => zoom(e.target.value);
    render();
  }
  function showResult() {
    let missing =
      current.children[0].userData.estimated || record?.missing || [];
    page(
      '3B önizleme',
      '<div class="labline"><b>' +
        esc(name || 'Yeni model') +
        '</b></div><div id="modelview"></div><label>Sürükleyerek çevir · İki parmakla yakınlaştır<input type="range" id="zoomModel" min=".65" max="3" step=".005" value="1"></label><b>' +
        dims.join(' × ') +
        ' cm</b><small>' +
        (missing.length
          ? 'Tahmini yüzler · ' + missing.join(', ')
          : 'Altı yönden görüntü kullanıldı.') +
        ' İç kısımlar ve derinlik yaklaşık olarak hesaplanır.</small>' +
        (current.children[0].userData.mode
          ? '<small>' +
            titles[modes.indexOf(current.children[0].userData.mode)] +
            ' · ' +
            (current.children[0].userData.quality === 'high'
              ? 'Yüksek'
              : 'Dengeli') +
            ' kalite</small>'
          : '') +
        (record ? '' : btn('keep', 'Modellerime kaydet', 'primary')) +
        (api.inScene() ? btn('place', 'Sahneye ekle', 'primary') : pairUse()) +
        btn('export', 'GLB dosyasını indir') +
        (record
          ? btn('delete', 'Modeli sil', 'danger')
          : btn('form', 'Fotoğrafları düzenle')),
      'result',
    );
    preview();
  }
  function pairUse() {
    return (
      '<div class="pair">' +
      btn('placeDemo', 'Odada dene', 'primary') +
      btn('placeAR', 'Canlı AR', 'primary') +
      '</div><small>Canlı AR, Google Play AR Hizmetleri üzerinden sensör verilerini işler. policies.google.com/privacy</small>'
    );
  }
  async function bytes() {
    if (!buffer) {
      // Export a fresh parent without the inspection camera's rotation.
      buffer = await encode(current);
      if (buffer.byteLength > 25000000) {
        buffer = null;
        throw Error(
          'Model 25 MB sınırını aştı. Dengeli kaliteyle tekrar oluştur.',
        );
      }
    }
    return buffer;
  }
  async function library() {
    let id = ++generation;
    clear();
    shots = [];
    source = 'list';
    page(
      'Modellerim',
      btn('new', '＋  Yeni 3B model', 'primary') +
        '<div id="saved"><p>Modeller yükleniyor…</p></div>',
      'list',
    );
    let rows = await entries();
    if (generation !== id || !$('saved')) return;
    $('saved').innerHTML = rows.length
      ? rows
          .map(
            (r) =>
              '<button class="saved" data-lab="load' +
              r.id +
              '"><img src="' +
              r.thumb +
              '"><span>' +
              esc(r.name) +
              '<small>' +
              r.dims.join(' × ') +
              ' cm</small></span>›</button>',
          )
          .join('')
      : '<p>Henüz kayıtlı model yok. İlk modelin için aynı ürünün en az iki yönden fotoğrafını ekle.</p>';
  }
  async function use(where) {
    if (where === 'placeAR' && !window.Yeri)
      return say('Canlı AR Android uygulamasında kullanılabilir.');
    let object = current,
      size = dims.slice(),
      label = name || 'Modelim';
    spin.remove(object);
    current = null;
    close();
    await api.use(object, size, where, label);
  }
  lab.onclick = async (e) => {
    const a = e.target.closest('[data-lab]')?.dataset.lab;
    if (!a || busy) return;
    try {
      if (a === 'back') return back();
      if (a === 'end') return close();
      if (a === 'new') return reset('list');
      if (a === 'library') return await library();
      if (a === 'pick') return multi.click();
      if (a === 'ratios') return ratios();
      if (a === 'form') {
        clear();
        form();
        return;
      }
      if (a.startsWith('edit')) return edit(+a.slice(4));
      if (a.startsWith('drop')) {
        shots.splice(+a.slice(4), 1);
        return refreshForm();
      }
      if (a === 'original' || a === 'crop' || a === 'segment') {
        editor.action = a === 'crop' ? 'crop' : 'segment';
        editor.points = [];
        editor.result = null;
        $('editTip').textContent =
          a === 'crop'
            ? 'Turuncu noktaları sürükleyerek kırp. Çerçeveyi taşımak için ortasından tut.'
            : 'Ürünün ortasına dokunarak arka planı ayır.';
        if (a === 'crop' && !$('maskView').classList.contains('cropping'))
          editor.cropBase = editor.current;
        editor.crop(a === 'crop');
        $('removeBg').value = 0;
        if (a === 'segment' || a === 'original') {
          editor.current = editor.base;
          $('removeBg').value = 0;
          paint();
        }
        return;
      }
      if (a === 'contour') {
        editor.maskTool = maskTool(
          lab,
          editor.base,
          editor.current,
          (result) => {
            editor.maskTool = null;
            if (!result) return;
            editor.current = result;
            editor.result = result;
            editor.action = 'segment';
            editor.crop(false);
            $('editTip').textContent =
              'Kesim hazır. Sonucu kontrol et veya eksik parçaya dokunarak ekle.';
            paint();
            $('cutout').scrollIntoView({ block: 'center' });
          },
          say,
          task,
        );
        return;
      }
      if (a === 'useMask') {
        try {
          setCut(shots[selection], editor.current);
        } catch (err) {
          return say(err.message);
        }
        shots[selection].auto = false;
        editor = null;
        return refreshForm();
      }
      if (a === 'make') {
        if (shots.length < 2 || shots.length > 6)
          return say('2–6 fotoğraf seç.');
        if (!shots.some((s) => s.side === 0))
          return say('Fotoğraflardan birini Ön olarak işaretle.');
        if (!dims.every((x) => x >= 0.1 && x <= 2000))
          return say('Her ölçüyü 0,1 ile 2000 cm arasında gir.');
        return task('Hacim ve yüzey dokuları hazırlanıyor…', async () => {
          let images = labels.map(
            (_, i) => shots.find((s) => s.side === i)?.cut || null,
          );
          clear();
          current = reconstruct(
            images,
            mode,
            dims,
            finish,
            high,
            strength,
            mode === 'plant' ? pot : 0,
          );
          showResult();
        });
      }
      if (a === 'keep')
        return task('Model kaydediliyor…', async () => {
          const data = await bytes();
          render();
          const c = draw(160, 160);
          c.getContext('2d').drawImage(renderer.domElement, 0, 0, 160, 160);
          const id = Date.now();
          let value = {
            id,
            dims,
            name: name.trim() || 'Model ' + new Date().toLocaleString('tr-TR'),
            missing: current.children[0].userData.estimated,
            data,
            thumb: c.toDataURL('image/png'),
          };
          await store('put', value);
          record = value;
          name = value.name;
          showResult();
          say('Model bu cihazda kaydedildi.');
        });
      if (a.startsWith('load'))
        return task('Model açılıyor…', async () => {
          record = await store('get', +a.slice(4));
          buffer = record.data;
          current = await loadGLB(buffer);
          name = record.name;
          dims = record.dims;
          showResult();
        });
      if (a === 'delete')
        return page(
          'Model silinsin mi?',
          '<p>' +
            esc(name) +
            ' bu cihazdan kaldırılacak. Dışa aktarılan GLB dosyaları korunur.</p>' +
            btn('really', 'Sil', 'danger') +
            btn('stay', 'Vazgeç'),
          'delete',
        );
      if (a === 'stay') return showResult();
      if (a === 'really') {
        await store('delete', record.id);
        return library();
      }
      if (a.startsWith('place')) return await use(a);
      if (a === 'export')
        return task('GLB hazırlanıyor…', async () => {
          let file = new Blob([await bytes()], { type: 'model/gltf-binary' });
          if (window.Yeri) {
            let reader = new FileReader();
            reader.onload = () =>
              window.Yeri.saveGLB(reader.result.split(',')[1]);
            reader.readAsDataURL(file);
          } else {
            let a = document.createElement('a');
            a.href = URL.createObjectURL(file);
            a.download = 'Yeri.glb';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 20000);
          }
        });
    } catch (err) {
      say(err.message || 'İşlem tamamlanamadı.');
      console.error(err);
    }
  };
  return { open, back, library, start: () => reset('start') };
}
export const savedModels = entries;
export const savedModel = (id) => store('get', id);
