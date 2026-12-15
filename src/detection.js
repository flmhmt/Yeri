import { ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision';
import { bitmap, clamp, id } from './roomdata';
import { draw } from './models';
// Width, height, depth in cm. Editable examples only.
const catalog = {
  custom: ['Diğer'],
  tv: ['TV · 65″', 144, 81, 6],
  stand: ['TV ünitesi', 180, 50, 40],
  'dining table': ['Yemek masası', 200, 75, 100],
  desk: ['Çalışma masası', 140, 75, 70],
  small: ['Sehpa · kare', 50, 45, 50],
  coffee: ['Sehpa · uzun', 70, 45, 50],
  chair: ['Sandalye', 46, 90, 50],
  couch: ['Koltuk', 210, 85, 90],
  arm: ['Berjer', 85, 90, 85],
  pillow: ['Minder', 45, 45, 14],
  bed: ['Yatak', 160, 55, 200],
  closet: ['Gardırop', 200, 220, 60],
  books: ['Kitaplık', 90, 190, 30],
  rug: ['Halı', 160, 1, 230],
  clock: ['Saat', 32, 32, 4],
  picture: ['Tablo', 70, 50, 3],
  lamp: ['Lambader', 40, 160, 40],
  mirror: ['Ayna', 60, 100, 3],
  shelf: ['Raf', 80, 4, 25],
  'potted plant': ['Saksılı bitki', 35, 65, 35],
  vase: ['Vazo', 18, 32, 18],
  laptop: ['Dizüstü bilgisayar', 36, 24, 25],
  monitor: ['Monitör', 61, 45, 21],
  keyboard: ['Klavye', 44, 4, 15],
  'cell phone': ['Telefon', 7, 15, 1],
  mouse: ['Fare', 7, 4, 12],
  remote: ['Kumanda', 5, 19, 2],
  book: ['Kitap', 15, 22, 3],
  bottle: ['Şişe', 8, 25, 8],
  cup: ['Fincan', 10, 9, 9],
  microwave: ['Mikrodalga', 49, 30, 40],
  oven: ['Fırın', 60, 60, 57],
  refrigerator: ['Buzdolabı', 70, 185, 70],
  washing: ['Çamaşır makinesi', 60, 85, 60],
  sink: ['Lavabo', 60, 22, 45],
  toilet: ['Klozet', 38, 80, 65],
  door: ['Kapı', 90, 210, 5],
  window: ['Pencere', 150, 140, 10],
  bench: ['Bank', 135, 84, 55],
  suitcase: ['Valiz', 45, 70, 29],
  person: ['Kişi'],
  cat: ['Kedi'],
  dog: ['Köpek'],
  bicycle: ['Bisiklet'],
  backpack: ['Sırt çantası'],
  handbag: ['Çanta'],
  bowl: ['Kase'],
  toaster: ['Ekmek kızartıcı'],
  'wine glass': ['Kadeh'],
  'sports ball': ['Top'],
  'teddy bear': ['Oyuncak ayı'],
  scissors: ['Makas'],
  'hair drier': ['Saç kurutma makinesi'],
  umbrella: ['Şemsiye'],
  toothbrush: ['Diş fırçası'],
};
for (let n of [32, 40, 43, 50, 55, 58, 65, 70, 75, 77, 83, 85, 98]) {
  let k = (n * 2.54) / Math.hypot(16, 9);
  catalog[n === 65 ? 'tv' : 'tv' + n] = [
    'TV · ' + n + '″',
    Math.round(k * 16),
    Math.round(k * 9),
    6,
  ];
}
// A horizontal pair below the selected screen is a proposal only, never an object label.
export function findConsole(src, [l, t, r, b]) {
  const s = Math.min(1, 800 / Math.max(src.width, src.height));
  const w = Math.round(src.width * s),
    h = Math.round(src.height * s),
    c = draw(w, h),
    d = c.getContext('2d');
  d.drawImage(src, 0, 0, w, h);
  const data = d.getImageData(0, 0, w, h).data,
    mid = ((l + r) * w) / 2,
    span = (r - l) * w,
    H = (b - t) * h;
  if (span < 25 || H < 12) return null;
  const change = (i, j) =>
    Math.max(
      Math.abs(data[i] - data[j]),
      Math.abs(data[i + 1] - data[j + 1]),
      Math.abs(data[i + 2] - data[j + 2]),
    );
  const edges = [];
  for (
    let y = Math.ceil(b * h + Math.max(2, 0.025 * H));
    y < Math.min(h - 2, b * h + 1.65 * H);
    y++
  ) {
    let row = [];
    for (
      let x = Math.max(0, Math.round(mid - span * 1.2));
      x < Math.min(w, mid + span * 1.2);
      x++
    ) {
      const dif = change(4 * ((y - 1) * w + x), 4 * ((y + 1) * w + x));
      if (dif > 19) row.push(x);
    }
    if (row.length < span * 0.56) continue;
    let start = 0;
    for (let k = 1; k <= row.length; k++) {
      if (k < row.length && row[k] - row[k - 1] < 0.06 * span + 2) continue;
      const x = row[start],
        z = row[k - 1],
        width = z - x;
      if (
        width > 0.69 * span &&
        Math.abs((x + z) / 2 - mid) < 0.28 * span &&
        k - start > 0.58 * width
      )
        edges.push({ x, z, width, y, density: (k - start) / width });
      start = k;
    }
  }
  let match = null,
    best = 0.98;
  for (let a of edges)
    for (let f of edges) {
      const height = f.y - a.y,
        delta = Math.abs(a.x - f.x) + Math.abs(a.z - f.z);
      if (height < 0.19 * H || height > 1.15 * H || delta > 0.34 * span)
        continue;
      const score =
        a.density +
        f.density -
        delta / span -
        (0.34 * (a.y / h - b)) / (b - t) -
        0.32 * Math.abs(height / H - 0.58);
      if (score > best) {
        best = score;
        match = [
          (a.x + f.x) / (2 * w),
          a.y / h,
          (a.z + f.z) / (2 * w),
          f.y / h,
        ];
      }
    }
  return match;
}

let ready;
async function model() {
  if (!ready)
    ready = FilesetResolver.forVisionTasks(new URL('wasm', location.href).href)
      .then((r) =>
        ObjectDetector.createFromOptions(r, {
          baseOptions: { modelAssetPath: 'objects.tflite', delegate: 'CPU' },
          runningMode: 'IMAGE',
          scoreThreshold: 0.295,
          maxResults: 26,
        }),
      )
      .catch((e) => {
        ready = null;
        throw e;
      });
  return ready;
}
function unpin([[x, y], [a, b], [c, d], [e, f]]) {
  const k = x - a + c - e,
    l = y - b + d - f,
    den = (a - c) * (f - d) - (e - c) * (b - d);
  const g = (k * (f - d) - (e - c) * l) / den,
    j = ((a - c) * l - k * (b - d)) / den;
  return (s, t) => {
    const A = a - x + g * (a - s),
      B = e - x + j * (e - s),
      D = b - y + g * (b - t),
      E = f - y + j * (f - t),
      det = A * E - B * D;
    return [
      ((s - x) * E - (t - y) * B) / det,
      ((t - y) * A - (s - x) * D) / det,
    ];
  };
}
function area([x, y, r, b]) {
  return (r - x) * (b - y);
}
function overlap([x, y, r, b], [i, j, m, n]) {
  return (
    Math.max(0, Math.min(r, m) - Math.max(x, i)) *
    Math.max(0, Math.min(b, n) - Math.max(y, j))
  );
}
export function toFace(m, pins, rect) {
  const cvt = unpin(pins),
    [x, y, r, b] = rect;
  const pts = [
    [x, y],
    [r, y],
    [r, b],
    [x, b],
  ].map(([s, t]) => {
    const z = m[6] * s + m[7] * t + m[8];
    return cvt(
      (m[0] * s + m[1] * t + m[2]) / z,
      (m[3] * s + m[4] * t + m[5]) / z,
    );
  });
  const u = pts.map((p) => p[0]),
    v = pts.map((p) => p[1]);
  return [Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)];
}
const fit = (rect) => rect.map((n) => clamp(n));
async function detect(src, photo, active, status) {
  const detector = await model(),
    items = [],
    p = photo?.panorama;
  function look(img, i) {
    for (let { categories, boundingBox: b } of detector.detect(img)
      .detections) {
      let { categoryName: type, score } = categories[0],
        w = img.width,
        h = img.height;
      const range = [
        b.originX / w,
        b.originY / h,
        (b.originX + b.width) / w,
        (b.originY + b.height) / h,
      ];
      const rect = i ? toFace(p.mats[i - 1], photo.pins, range) : range;
      if (!(area(rect) > 0.00002 && area(fit(rect)) >= area(rect) * 0.65))
        continue;
      const edge =
        range[0] < 0.018 ||
        range[1] < 0.018 ||
        range[2] > 0.982 ||
        range[3] > 0.982;
      const rank = score + (i ? 0.12 : 0) - (edge ? 0.38 : 0);
      items.push({
        type: catalog[type] ? type : 'custom',
        name: catalog[type]?.[0] || type,
        rect: fit(rect),
        score,
        rank,
        i,
        edge,
      });
    }
  }
  if (p)
    for (let j = 0; j < p.frames.length; j++) {
      if (!active()) return [];
      status(j + 1 + '. kare taranıyor · ' + p.frames.length + ' kare');
      const img = await bitmap(p.frames[j], 1100);
      if (!active()) return [];
      look(img, j + 1);
      img.width = 1;
      await new Promise((r) => setTimeout(r, 22));
    }
  if (!active()) return [];
  look(src, 0);
  const clean = [];
  for (let item of items.sort((a, b) => b.rank - a.rank)) {
    if (
      !clean.some((c) => {
        const common = overlap(c.rect, item.rect);
        return (
          c.type === item.type &&
          (common / Math.min(area(c.rect), area(item.rect)) > 0.56 ||
            common / (area(c.rect) + area(item.rect) - common) > 0.35)
        );
      })
    )
      clean.push(item);
  }
  return clean;
}
const cm = (n) => Math.round(n * 10) / 10;
export async function scanner({
  host,
  face,
  src,
  photo,
  dims,
  saved,
  save,
  cut,
  toast,
}) {
  const flat = face >= 4;
  const active = () => host.isConnected;
  const $ = (s) => host.querySelector(s);
  host.innerHTML = `<canvas id="dView"></canvas><small id="dStatus">Cihazdaki model yükleniyor…</small>
 <div id="dBody" class="detect8" hidden>
 <select id="dList" aria-label="Bulunan eşyalar"></select>
 <small>Kutuya dokun veya eşyayı çapraz sürükleyerek çerçevele. Köşelerden düzelt.</small>
 <select id="dKind" aria-label="Ürün türü">${Object.entries(catalog)
   .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
   .join('')}</select>
 <section id="dScale"></section><small hidden id="dWarn">Ölçü örnekten çok farklı. Kutuyu, duvar ölçüsünü ve eşyanın duvara uzaklığını kontrol et.</small><button class="rbtn" id="dSuggest" hidden></button><div class="pair"><button class="rbtn" id="dUse">Yüzeyden al</button><button class="rbtn" id="dPreset">Örneği kullan</button></div>
 <button id="dStand" class="rbtn" hidden>TV altında ünite ara</button><label>Nesne adı<input id="dName" maxlength="48"></label>
 <div class="grid3">${['En', 'Yükseklik', 'Derinlik'].map((s, i) => `<label>${s} · cm<input id="d${i}" type="number" min="0.1" max="5000" inputmode="decimal" step="any" placeholder="—"></label>`).join('')}</div>
 <small id="dNote"></small><button class="rOn" id="dSave">Ölçüyü tasarıma ekle</button>
 <div class="pair"><button class="primary" id="dCut">Kesime geç</button><button class="danger" id="dRemove">Ölçüyü sil</button></div></div>`;
  const c = $('#dView'),
    ctx = c.getContext('2d'),
    list = $('#dList'),
    kind = $('#dKind'),
    status = (text) => ($('#dStatus').textContent = text);
  c.width = src.width;
  c.height = src.height;
  ctx.drawImage(src, 0, 0);
  let found = [],
    failure = false;
  try {
    found = await detect(src, photo, active, status);
  } catch (e) {
    failure = true;
    console.warn('Eşya tarama', e.message);
  }
  if (!active()) return;
  const known = saved.filter((o) => o.face === face);
  let items = [
    ...known,
    ...found.filter(
      (o) => !known.some((k) => overlap(o.rect, k.rect) > 0.74 * area(o.rect)),
    ),
  ];
  let cur = null,
    rect = null;
  status(
    (failure
      ? 'Tarayıcı açılamadı. Elle seçebilirsin.'
      : found.length
        ? found.length + ' aday · Tür ve sınırları doğrula.'
        : 'Nesne bulunamadı. Eşyanın çevresini sürükleyerek çiz.') +
      (known.length ? ' Kayıtlı ölçü · ' + known.length : ''),
  );
  $('#dBody').hidden = false;
  const kindName = (o) => (o.type === 'tv' && !o.id ? 'TV' : o.name);
  function menu() {
    list.replaceChildren(
      ...items.map(
        (o, i) =>
          new Option(
            i +
              1 +
              '. ' +
              kindName(o) +
              ' · ' +
              (o.id
                ? 'Kayıtlı'
                : (o.i ? o.i + '. kare' : 'Yüzey') +
                  ' · %' +
                  Math.round(o.score * 100) +
                  (o.edge ? ' · kenar' : '')),
            i,
          ),
      ),
      new Option('Yeni seçim çiz', -1),
    );
    list.value = items.indexOf(cur);
  }
  function render() {
    ctx.drawImage(src, 0, 0);
    let s = c.width / Math.max(1, c.clientWidth);
    function outline([a, b, x, y], selected, n) {
      const l = a * c.width,
        t = b * c.height,
        w = (x - a) * c.width,
        h = (y - b) * c.height;
      ctx.lineWidth = (selected ? 3 : 1.5) * s;
      ctx.fillStyle = ctx.strokeStyle = selected ? '#ff6023' : '#114231';
      ctx.strokeRect(l, t, w, h);
      if (n) {
        ctx.fillRect(l, t, 21 * s, 20 * s);
        ctx.font = 'bold ' + 12 * s + 'px sans-serif';
        ctx.fillStyle = 'white';
        ctx.fillText(n, l + 4 * s, t + 14 * s);
      }
      if (selected)
        for (let u of [l, l + w])
          for (let v of [t, t + h]) {
            ctx.beginPath();
            ctx.arc(u, v, 6 * s, 0, 7);
            ctx.fillStyle = 'white';
            ctx.fill();
            ctx.stroke();
          }
    }
    items.forEach((o, i) => {
      if (cur !== o) outline(o.rect, false, i + 1);
    });
    if (rect) outline(rect, true, 0);
  }
  function projection() {
    if (!rect) return [];
    let [x, y, r, b] = rect;
    return [cm((r - x) * dims[0]), cm((b - y) * dims[1])];
  }
  function refresh() {
    const [name, w, h, d] = catalog[kind.value];
    const [a, b] = projection();
    const prof = kind.value.startsWith('tv') && !flat && a;
    const inches = Math.hypot(a, b) / 2.54;
    const diag = prof ? ' · ≈ ' + cm(inches) + '″' : '';
    const suggest = $('#dSuggest');
    suggest.hidden = !prof;
    $('#dStand').hidden = !prof;
    if (prof) {
      const nearest = Object.keys(catalog)
        .filter((k) => k.startsWith('tv'))
        .sort(
          (i, j) => Math.abs(catalog[i][1] - a) - Math.abs(catalog[j][1] - a),
        )[0];
      suggest.textContent = 'En yakın ekran örneği · ' + catalog[nearest][0];
      suggest.onclick = () => {
        kind.value = nearest;
        $('#dName').value = catalog[nearest][0];
        use(true);
      };
    }
    const ratio =
      w && a
        ? Math.max(w / a, a / w, (flat ? d : h) / b, b / (flat ? d : h))
        : 1;
    $('#dWarn').hidden = ratio < 1.45;
    $('#dScale').textContent =
      (a
        ? 'Yüzeye göre ≈ ' + a + ' × ' + b + ' cm' + diag
        : 'Önce eşyanın sınırını çiz.') +
      (w ? '\nÖrnek · ' + w + ' × ' + (flat ? d : h) + ' cm' : '');
    $('#dNote').textContent =
      (flat
        ? 'Zemin ve tavanda en ve derinlik hesaplanır.'
        : 'Duvara yakın eşyalarda en ve yükseklik daha güvenilirdir. Öndeki eşyalar büyük görünebilir.') +
      ' Üçüncü ölçü varsa örnekten gelir. Değerleri düzeltebilirsin. Tasarımı ayrıca kaydet.';
    $('#dPreset').disabled = !w;
    $('#dUse').disabled = !a;
    $('#dRemove').hidden = !cur?.id;
    $('#dSave').textContent = cur?.id
      ? 'Ölçüyü güncelle'
      : 'Ölçüyü tasarıma ekle';
    render();
  }
  function use(preset = false) {
    const [, w, h, d] = catalog[kind.value],
      [a, b] = projection();
    let dims = preset ? [w, h, d] : [a, flat ? h : b, flat ? b : d];
    dims.forEach((n, i) => ($('#d' + i).value = n || ''));
    refresh();
  }
  function select(o) {
    cur = o;
    rect = o?.rect.slice() || null;
    kind.value = o?.type || 'custom';
    $('#dName').value = o ? kindName(o) : '';
    list.value = items.indexOf(o);
    if (o?.id) {
      o.values.forEach((n, i) => ($('#d' + i).value = n || ''));
      refresh();
    } else use();
  }
  $('#dStand').onclick = () => {
    const match = findConsole(src, rect);
    if (!match)
      return toast('Belirgin iki kenar bulunamadı. Üniteyi elle çerçevele.');
    select(null);
    kind.value = 'stand';
    rect = match;
    $('#dName').value = catalog.stand[0];
    use();
    status(
      'Olası TV ünitesi · Çizgilerden önerilen sınırları doğrula. Ekran ölçüsünü ayrıca kaydet.',
    );
    c.scrollIntoView({ block: 'center' });
  };
  list.onchange = () => select(items[+list.value]);
  kind.onchange = () => {
    $('#dName').value = catalog[kind.value][0];
    use();
  };
  $('#dUse').onclick = () => use();
  $('#dPreset').onclick = () => use(true);
  let start, anchor;
  const pt = (e) => {
    const q = c.getBoundingClientRect();
    return [
      clamp((e.clientX - q.left) / q.width),
      clamp((e.clientY - q.top) / q.height),
    ];
  };
  c.onpointerdown = (e) => {
    start = pt(e);
    anchor = null;
    c.setPointerCapture(e.pointerId);
    if (rect) {
      const [x, y, r, b] = rect;
      for (let [u, v] of [
        [x, y],
        [x, b],
        [r, y],
        [r, b],
      ])
        if (
          Math.hypot(
            (u - start[0]) * c.clientWidth,
            (v - start[1]) * c.clientHeight,
          ) < 16
        )
          anchor = [x + r - u, y + b - v];
    }
  };
  c.onpointermove = (e) => {
    if (!start) return;
    const [u, v] = pt(e);
    if (!anchor) {
      if (Math.hypot(u - start[0], v - start[1]) < 0.015) return;
      anchor = start;
      if (cur) select(null);
    }
    rect = [
      Math.min(anchor[0], u),
      Math.min(anchor[1], v),
      Math.max(anchor[0], u),
      Math.max(anchor[1], v),
    ];
    use();
  };
  c.onpointerup = () => {
    if (start && !anchor) {
      const [x, y] = start;
      const hit = items
        .filter(
          ({ rect: [u, v, r, b] }) => u <= x && v <= y && x <= r && y <= b,
        )
        .sort((a, b) => area(a.rect) - area(b.rect))[0];
      if (hit) select(hit);
    }
    start = null;
  };
  c.onpointercancel = () => (start = null);
  function read() {
    const values = [0, 1, 2].map((i) => +$('#d' + i).value);
    if (
      !rect ||
      area(rect) < 0.00002 ||
      !values[0] ||
      !values[flat ? 2 : 1] ||
      values.some((v) => v < 0 || v > 5000)
    ) {
      toast('Alanı çiz ve görünen iki ölçüyü kontrol et.');
      return;
    }
    return {
      id: cur?.id || id(),
      type: kind.value,
      face,
      name: $('#dName').value.trim() || 'Nesne',
      rect: rect.slice(),
      values,
    };
  }
  $('#dSave').onclick = () => {
    const o = read();
    if (!o) return;
    save(o, false);
    if (cur) items.splice(items.indexOf(cur), 1);
    items.unshift(o);
    cur = o;
    menu();
    select(o);
    status('Ölçü eklendi. Kalıcı olması için tasarımı kaydet.');
  };
  $('#dRemove').onclick = () => {
    if (!cur?.id) return;
    save(cur, true);
    items.splice(items.indexOf(cur), 1);
    cur = null;
    menu();
    select(items[0]);
    status('Ölçü kaldırıldı.');
  };
  $('#dCut').onclick = () => {
    const o = read();
    if (!o) return;
    const mask = draw(src.width, src.height),
      d = mask.getContext('2d'),
      [a, b, x, y] = rect;
    d.beginPath();
    d.rect(
      a * src.width,
      b * src.height,
      (x - a) * src.width,
      (y - b) * src.height,
    );
    d.clip();
    d.drawImage(src, 0, 0);
    cut(o, mask);
  };
  menu();
  select(items[0]);
}
