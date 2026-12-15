import { scanner } from './detection';
import { panorama } from './pano';
import { draw } from './models';
import { savedModels, savedModel } from './studio';
import { maskTool } from './mask';
import { extract } from './vision';
import {
  vault,
  id,
  bitmap,
  blob,
  thumb,
  layout,
  titles,
  cornerNames,
  validPins,
  defaults,
  makeSurfaces,
  clamp,
} from './roomdata';
import { makeScene, catalog } from './roomscene';
import { box, copy, coat, repair, island, expand } from './finish';
const $ = (k) => document.getElementById(k);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ico = (k) => '<i data-lucide="' + k + '"></i>';
const b = (cmd, label, cls = 'rbtn', icon = '') =>
  '<button data-r="' +
  cmd +
  '" class="' +
  cls +
  '">' +
  (icon ? ico(icon) : '') +
  label +
  '</button>';
const backButton = b('back', '‹', 'rBack');
const input = (key, label, val, kind = 'number') =>
  '<label>' +
  label +
  '<input id="r' +
  key +
  '" ' +
  (kind === 'number' ? 'inputmode="decimal" step="any"' : 'maxlength="55"') +
  ' type="' +
  kind +
  '" value="' +
  esc(val) +
  '"></label>';
const opt = (v, t, on) =>
  '<option value="' +
  v +
  '" ' +
  (on ? 'selected' : '') +
  '>' +
  esc(t) +
  '</option>';
const num = (k) => Number($('r' + k).value);
const val = (k) => $('r' + k).value.trim();
const fmt = (n) => +n.toFixed(2);
const pos = (face, u = 0.5, v = 0.5, parent = null) => ({ face, u, v, parent });

const wait = () => new Promise((ok) => setTimeout(ok, 28));
export function planner({ toast, icons, native }) {
  const root = $('rooms');
  let seed = null,
    byColour = false,
    tol = 42;
  let state = '',
    room,
    design,
    geo,
    scene,
    plans = [],
    target,
    sel = null,
    dirty = false,
    undo = [],
    redo = [],
    modal = '',
    tool,
    stream,
    busy = false,
    shot = 0,
    pins,
    photo,
    mask,
    source,
    selected,
    fill,
    paint,
    material,
    face,
    origin,
    move = null,
    changes,
    queue;
  const active = () => !root.hidden;
  const error = (e) => toast(e.message || 'İşlem tamamlanamadı.');
  const byId = (k) => design.items.find((i) => i.id === k);
  const current = () => byId(sel);
  function stop() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  function page(kind, title, content) {
    stop();
    state = kind;
    modal = '';
    root.innerHTML =
      '<section class="rPage"><header>' +
      backButton +
      '<h2>' +
      esc(title) +
      '</h2></header>' +
      content +
      '</section>';
    root.scrollTop = 0;
    icons();
  }
  async function task(message, fn) {
    if (busy) return;
    busy = true;
    const el = $('labwait');
    el.hidden = false;
    el.textContent = message;
    try {
      await wait();
      return await fn();
    } catch (e) {
      error(e);
    } finally {
      busy = false;
      el.hidden = true;
    }
  }
  function dialog(key, title, html) {
    cancelAnimationFrame(queue);
    $('rSheet').oninput = null;
    modal = key;
    $('rSheet').innerHTML =
      '<header><h3>' +
      esc(title) +
      '</h3>' +
      b('dismiss', '×', 'rBack') +
      '</header>' +
      html;
    $('rModal').hidden = false;
    $('rSheet').scrollTop = 0;
    icons();
  }
  function dismiss() {
    cancelAnimationFrame(queue);
    $('rSheet').oninput = null;
    $('rSheet').refreshPaint = null;
    modal = '';
    $('rModal').hidden = true;
    $('rSheet').replaceChildren();
  }
  function clear() {
    stop();
    cancelAnimationFrame(queue);
    photoFile = fill = null;
    scene?.close();
    scene = null;
    source = mask = selected = paint = material = tool = photo = null;
    undo = [];
    redo = [];
    design = null;
    dirty = false;
    move = null;
    changes = null;
  }
  async function open() {
    clear();
    room = null;
    root.hidden = false;
    const list = (await vault('rooms', 'list')).sort((a, b) => b.time - a.time);
    plans = (await vault('plans', 'list')).sort((a, b) => b.time - a.time);
    page(
      'list',
      'Odalarım',
      '<div class="rIntro"><span>ODA STÜDYOSU</span><h1>Kendi odanı tasarla</h1><p>Fotoğraflarını ve ölçülerini kaydet. Aynı odada farklı yerleşimler dene.</p>' +
        b('new', 'Yeni oda', 'primary', 'plus') +
        '</div><div class="rLine"><h3>Kayıtlı odalar</h3><small>' +
        list.length +
        ' oda</small></div>' +
        (list
          .map(
            (o) =>
              '<article class="rCard"><button data-r="open:' +
              o.id +
              '"><img src="' +
              o.cover +
              '"><span>' +
              esc(o.name) +
              '<small>' +
              o.area +
              ' m² · ' +
              plans.filter((p) => p.room === o.id).length +
              ' tasarım</small></span>' +
              ico('chevron-right') +
              '</button></article>',
          )
          .join('') ||
          '<p>İlk odanı oluşturduğunda tasarımları burada göreceksin.</p>'),
    );
  }
  function fresh() {
    room = {
      id: id(),
      name: 'Salon',
      sides: [400, 300, 400, 300],
      heights: [280, 280, 280, 280],
      diag: 0,
      corner: true,
      photos: Array(6).fill(null),
    };
    form();
  }
  function form() {
    state = 'form';
    const cards = room.photos.map(
      (p, i) =>
        '<article class="rShot"><button data-r="shot:' +
        i +
        '">' +
        (p ? '<img src="' + p.thumb + '">' : ico('camera')) +
        '<span>' +
        (room.corner && i < 4
          ? i + 1 + '. köşe · ' + cornerNames[i]
          : titles[i]) +
        (p?.panorama ? ' · ' + p.panorama.frames.length + ' kare' : '') +
        '</span></button></article>',
    );
    page(
      'form',
      'Yeni oda',
      input('Name', 'Oda adı', room.name, 'text') +
        '<div class="rDiagram"><svg viewBox="0 0 300 147"><path d="M55 25H245V122H55Z" fill="#dbe6de" stroke="#234639" stroke-width="3"/><path d="M55 25L245 122" stroke="#eb682b" stroke-dasharray="5 5"/><g text-anchor="middle" fill="#203d34" stroke="none" font-size="13" font-weight="750"><text x="150" y="16">A</text><text x="265" y="78">B</text><text x="150" y="141">C</text><text x="35" y="78">D</text>' +
        [
          [55, 25],
          [245, 25],
          [245, 122],
          [55, 122],
        ]
          .map(
            ([x, y], i) =>
              '<circle cx="' +
              x +
              '" cy="' +
              y +
              '" r="11" fill="#21473c"/><text x="' +
              x +
              '" y="' +
              (y + 4) +
              '" fill="white">' +
              (i + 1) +
              '</text>',
          )
          .join('') +
        '</g></svg></div>' +
        '<div class="rLine"><h3>Ölçüler · cm</h3>' +
        b('equal', 'Karşılıklı eşitle', 'rLink') +
        '</div><div class="rMeasures"><b>Duvar</b><b>En</b><b>Köşe yüksekliği</b>' +
        room.sides
          .map(
            (v, i) =>
              '<strong>' +
              'ABCD'[i] +
              '</strong>' +
              input('s' + i, '', v) +
              '<div class="rHeight"><small>' +
              (i + 1) +
              '.</small>' +
              input('h' + i, '', room.heights[i]) +
              '</div>',
          )
          .join('') +
        '</div>' +
        input('Diag', '1–3 köşegeni · isteğe bağlı', room.diag || '') +
        '<small id="rArea"></small><h3>Fotoğraflar</h3>' +
        b('tour', 'Panorama · Tam tur', 'primary', 'camera') +
        '<p>A’dan D’ye saat yönünde çek. Her duvara dilediğin kadar kare ekle. Tek bir yüzey için 4 duvarı seçip ilgili karta dokun.</p><div class="pair">' +
        b('corners', '4 köşe', room.corner ? 'rOn' : 'rbtn') +
        b('walls', '4 duvar', !room.corner ? 'rOn' : 'rbtn') +
        '</div><p>' +
        (room.corner
          ? 'Odanın ortasından 1. köşeyle başla. Her karede iki duvarın yarısı görünsün. Saat yönünde ilerle.'
          : 'Her duvarı tek kare veya parçalar halinde çek. Yüzeyin dört köşesini işaretle.') +
        '</p><div class="pair">' +
        cards.slice(0, 4).join('') +
        '</div><h3>Zemin ve tavan · isteğe bağlı</h3><div class="pair">' +
        cards.slice(4).join('') +
        '</div><p>Fotoğrafsız yüzeyler sade oluşturulur. Kaydettikten sonra ölçüleri ve çekimleri değiştirmek için oda kopyası oluşturabilirsin.</p>' +
        b('create', 'Odayı kaydet ve aç', 'primary', 'check'),
    );
    root.querySelectorAll('input').forEach((e) => (e.oninput = readForm));
    readForm();
  }
  function readForm() {
    room.name = val('Name');
    room.sides = room.sides.map((_, i) => num('s' + i));
    room.heights = room.heights.map((_, i) => num('h' + i));
    room.diag = num('Diag');
    try {
      const g = layout(room);
      $('rArea').textContent =
        g.area +
        ' m² · ' +
        (room.diag ? 'Girilen' : 'Hesaplanan') +
        ' köşegen ' +
        fmt(g.diag) +
        ' cm';
    } catch (e) {
      $('rArea').textContent = e.message;
    }
  }
  function file(what, fn) {
    let input = document.createElement('input');
    input.type = 'file';
    input.hidden = true;
    input.accept = what;
    root.append(input);
    input.onchange = () => {
      let f = input.files[0];
      input.remove();
      if (f) task('Dosya hazırlanıyor…', () => fn(f));
    };
    input.oncancel = () => input.remove();
    input.click();
  }
  let photoFile, pano, meta;
  function launch(start, tour = false) {
    stop();
    state = 'panorama';
    pano = panorama({
      root,
      room,
      start,
      tour,
      native,
      toast,
      exit: (i) => {
        pano = null;
        form();
        root
          .querySelector('[data-r="shot:' + i + '"]')
          .scrollIntoView({ block: 'center' });
      },
    });
  }

  async function shotPage(i, file, direct = null) {
    shot = i;
    let prev = room.photos[i],
      corner = room.corner && i < 4;
    photoFile = file || prev?.file;
    meta = file ? null : prev?.panorama;
    photo = direct || (photoFile ? await bitmap(photoFile, 1900) : null);
    pins = !file && prev ? structuredClone(prev.pins) : defaults(corner);
    page(
      'shot',
      corner ? i + 1 + '. köşe · ' + cornerNames[i] : titles[i],
      '<div class="pair">' +
        b('camera', 'Fotoğraf çek', 'rbtn', 'camera') +
        b('album', 'Galeriden', 'rbtn', 'image') +
        '</div>' +
        (!corner
          ? b(
              'parts',
              meta
                ? 'Parçaları düzenle · ' + meta.frames.length + ' kare'
                : 'Parçalı çek · Panorama',
              'rOn',
              'camera',
            )
          : '') +
        (photo
          ? '<p>' +
            (corner
              ? 'Ortadaki turuncu noktaları iki duvarın birleşimine, dıştakileri her duvarın orta hizasına sürükle.'
              : 'Çerçeveyi yüzeyin dört köşesine sürükle. Üst kenar ' +
                (i > 3 ? 'A duvarına' : 'tavana') +
                ' baksın.') +
            '</p><canvas id="rPins"></canvas><div class="rLine">' +
            b('resetPins', 'Sıfırla', 'rLink') +
            b('removePhoto', 'Fotoğrafı kaldır', 'rLink') +
            '</div>' +
            b('useShot', 'Bu fotoğrafı kullan', 'primary', 'check')
          : '<p>Dik ve yatay fotoğraf kullanabilirsin. Kenarlar kadraja sığsın. Fotoğrafı çektikten sonra köşeleri ayarla.</p>'),
    );
    if (!photo) return;
    const view = $('rPins'),
      d = view.getContext('2d');
    view.width = photo.width;
    view.height = photo.height;
    let drag;
    function show() {
      const ratio = view.width / view.clientWidth;
      d.drawImage(photo, 0, 0);
      d.beginPath();
      pins.forEach(([x, y]) => d.lineTo(x * view.width, y * view.height));
      d.closePath();
      d.fillStyle = '#1f473042';
      d.fill();
      if (corner) {
        d.moveTo(pins[1][0] * view.width, pins[1][1] * view.height);
        d.lineTo(pins[4][0] * view.width, pins[4][1] * view.height);
      }
      d.lineWidth = ratio * 3;
      d.strokeStyle = '#12312d';
      d.stroke();
      d.lineWidth = ratio * 1.7;
      d.strokeStyle = validPins(pins) ? '#fff' : 'red';
      d.stroke();
      pins.forEach(([x, y], i) => {
        d.beginPath();
        d.arc(x * view.width, y * view.height, 10 * ratio, 0, 7);
        d.fillStyle = corner && [1, 4].includes(i) ? '#ff6725' : '#195744';
        d.fill();
        d.stroke();
      });
    }
    function point(e) {
      let r = view.getBoundingClientRect();
      return [
        clamp((e.clientX - r.x) / r.width),
        clamp((e.clientY - r.y) / r.height),
      ];
    }
    view.onpointerdown = (e) => {
      let [x, y] = point(e);
      const dist = ([a, b]) =>
        Math.hypot((a - x) * view.clientWidth, (b - y) * view.clientHeight);
      let i = pins.reduce(
        (best, p, i) => (dist(p) < dist(pins[best]) ? i : best),
        0,
      );
      if (dist(pins[i]) > 44) return;
      drag = i;
      view.setPointerCapture(e.pointerId);
    };
    view.onpointermove = (e) => {
      if (drag != null) {
        pins[drag] = point(e);
        show();
      }
    };
    view.onpointerup = view.onpointercancel = () => (drag = null);
    show();
    root.querySelector('[data-r=resetPins]').onclick = () => {
      pins = defaults(corner);
      show();
    };
  }
  async function camera() {
    page(
      'camera',
      'Fotoğraf çek',
      '<video id="rVideo" autoplay muted playsinline></video><p>Telefonu düz tut. Kenarların görünür olduğundan emin ol.</p>' +
        b('snap', 'Çek', 'primary', 'camera'),
    );
    const video = $('rVideo');
    try {
      let s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      if (!video.isConnected) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = s;
      video.srcObject = s;
      await video.play();
    } catch {
      stop();
      await shotPage(shot);
      toast('Kamera açılamadı. Galeriden görsel seçebilirsin.');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'camera' && active()) {
      stop();
      shotPage(shot).catch(error);
    }
  });
  async function detail(key) {
    clear();
    room = await vault('rooms', 'get', key);
    plans = (await vault('plans', 'list'))
      .filter((p) => p.room === key)
      .sort((a, b) => b.time - a.time);
    page(
      'detail',
      room.name,
      '<div class="rCover"><img src="' +
        room.cover +
        '"><span>' +
        room.area +
        ' m² · ' +
        room.photos.filter(Boolean).length +
        ' fotoğraf</span></div>' +
        '<div class="rLine"><h3>Orijinal oda</h3>' +
        b('clone', 'Ölçü ve fotoğrafları kopyala', 'rLink') +
        '</div><small>' +
        room.sides.map((x, i) => 'ABCD'[i] + ' ' + x).join(' · ') +
        ' cm</small>' +
        b('base', 'İlk haliyle aç', 'primary', 'box') +
        '<h3>Tasarımlar · ' +
        plans.length +
        '</h3>' +
        (plans
          .map(
            (p) =>
              '<article class="rCard"><button data-r="plan:' +
              p.id +
              '"><img src="' +
              p.cover +
              '"><span>' +
              esc(p.name) +
              '<small>' +
              p.count +
              ' nesne · ' +
              new Date(p.time).toLocaleDateString('tr-TR') +
              '</small></span>' +
              ico('chevron-right') +
              '</button>' +
              b('drop:' + p.id, '', 'rTrash', 'trash-2') +
              '</article>',
          )
          .join('') ||
          '<p>İlk haliyle açıp bir değişiklik yap. Kaydettiğin tasarımlar burada toplanacak.</p>') +
        b('dropRoom', 'Odayı sil', 'rLink'),
    );
  }
  function nextName() {
    let n = 1;
    while (plans.some((p) => p.name === room.name + ' tasarım ' + n)) n++;
    return room.name + ' tasarım ' + n;
  }
  async function enter(record) {
    clear();
    geo = layout(room);
    const bases = await makeSurfaces(room, geo);
    design = record || {
      room: room.id,
      items: [],
      edits: [],
      name: nextName(),
    };
    target = pos(4);
    sel = null;
    state = 'edit';
    modal = '';
    root.innerHTML =
      '<section class="rWork"><div id="rTop">' +
      backButton +
      '<strong>' +
      esc(record?.name || room.name) +
      '</strong>' +
      b('export', '', 'rBack', 'download') +
      b('save', 'Kaydet', 'rOn') +
      '</div><div id="rCanvas"><canvas id="rScene"></canvas><div id="rViews">' +
      [
        ['outside', '3B'],
        ['inside', 'İçeri'],
        ['4', 'Üstten'],
        ['0', 'A'],
        ['1', 'B'],
        ['2', 'C'],
        ['3', 'D'],
        ['5', 'Tavan'],
      ]
        .map(([k, t]) => b('view:' + k, t, ''))
        .join('') +
      '</div><div id="rZoom">' +
      b('in', '+') +
      b('out', '−') +
      '</div><button id="rCompare">İlk hali</button><div id="rHint"></div></div><div id="rDock"></div></section><div hidden id="rModal"><section id="rSheet"></section></div>';
    try {
      scene = makeScene($('rScene'), geo, bases, {
        tap: (hit) => {
          if (move) {
            let k = move;
            move = null;
            if (hit.id && !['sehpa', 'shelf'].includes(byId(hit.id).type)) {
              toast('Boş bir yere, rafa veya sehpaya dokun.');
              move = k;
              return;
            }
            change(() => relocate(k, hit));
            return;
          }
          if (hit.id) {
            sel = hit.id;
            target = contact(current());
          } else {
            target = hit;
            sel = null;
          }
          dock();
        },
        begin: (k) => {
          sel = k;
          move = null;
          changes = snapshot();
          dock();
        },
        drag: (k, hit) => {
          relocate(k, hit);
          scene.select(target, sel);
        },
        end: () => {
          if (changes) {
            saveUndo(changes);
            changes = null;
          }
          dock();
        },
        extract: (t) => {
          target = t;
          sel = null;
          dock();
          task('Nesne aranıyor…', () => isolate(t, true));
        },
      });
      const compare = $('rCompare');
      compare.onpointerdown = (e) => {
        compare.setPointerCapture(e.pointerId);
        scene.compare(true);
        compare.textContent = 'Orijinal';
      };
      compare.onpointercancel =
        compare.onpointerup =
        compare.onlostpointercapture =
          () => {
            scene?.compare(false);
            compare.textContent = 'İlk hali';
          };
      await scene.update(design.items);
      await scene.repaint(design.edits, [
        ...new Set(design.edits.flatMap((e) => e.faces)),
      ]);
      scene.restore(record?.view);
      if (record?.view?.mode === 'side') target = pos(record.view.face);
      dock();
    } catch (e) {
      await detail(room.id);
      throw e;
    }
  }
  function contact(o) {
    return pos(o.face, o.u, o.v, o.parent);
  }
  function relocate(k, t) {
    let o = byId(k);
    if (!o || k === t.id) return;
    if (t.parent) {
      const support = byId(t.parent);
      if (
        !support ||
        !['shelf', 'sehpa'].includes(support.type) ||
        ['shelf', 'sehpa'].includes(o.type)
      )
        return;
    }
    Object.assign(o, pos(t.face, t.u, t.v, t.parent), { lift: 0 });
    target = contact(o);
    sel = k;
  }
  function snapshot() {
    return {
      measurements: [...(design.measurements || [])],
      items: design.items.map((i) => ({ ...i })),
      edits: design.edits.map((e) => ({ ...e })),
      target: { ...target },
      sel,
    };
  }
  function saveUndo(s) {
    undo.push(s);
    if (undo.length > 28) undo.shift();
    redo = [];
    dirty = true;
  }
  function change(fn) {
    let prev = snapshot();
    fn();
    saveUndo(prev);
    dock();
  }
  async function restore(stack, other) {
    if (!stack.length) return;
    const s = stack.pop(),
      before = snapshot();
    other.push(before);
    Object.assign(design, {
      measurements: s.measurements,
      items: s.items,
      edits: s.edits,
    });
    sel = s.sel;
    target = s.target;
    dirty = true;
    move = null;
    await scene.update(design.items);
    const changed =
      before.edits.length !== s.edits.length ||
      s.edits.some(
        (x, i) =>
          x.id !== before.edits[i].id || x.hidden !== before.edits[i].hidden,
      );
    if (changed)
      await scene.repaint(s.edits, [
        ...new Set([...before.edits, ...s.edits].flatMap((e) => e.faces)),
      ]);
    dock();
  }
  function dock() {
    if (!scene) return;
    scene.select(target, sel);
    const item = current();
    $('rCompare').hidden = !design.items.length && !design.edits.length;
    $('rHint').textContent = move
      ? 'Yeni konuma dokun'
      : item
        ? 'Basılı tutup taşı · ' + item.name
        : 'Bakmak için kaydır · Eşyayı ayırmak için basılı tut';
    for (let e of $('rViews').children)
      e.classList.toggle(
        'chosen',
        e.dataset.r === 'view:' + (scene.view.face ?? scene.view.mode),
      );
    const quick = (a, t, i) => b(a, t, 'rAction', i);
    $('rDock').innerHTML =
      '<div class="rLine">' +
      b('target', esc(item?.name || titles[target.face]), 'rLink', 'focus') +
      '<div class="rSide">' +
      b('undo', '', 'rBack', 'undo-2') +
      b('redo', '', 'rBack flip', 'undo-2') +
      (item ? b('release', 'Bırak', 'rbtn') : '') +
      '</div></div>' +
      '<div class="rTools">' +
      (item
        ? quick('add', 'Ekle', 'plus') +
          quick('move', 'Taşı', 'move') +
          quick('adjust', 'Ayarla', 'sliders-horizontal') +
          quick('layers', 'Katman', 'layers') +
          quick('remove', 'Sil', 'trash-2')
        : quick('add', 'Ekle', 'plus') +
          quick('extract', 'Eşya ayır', 'scan-search') +
          quick('paint', 'Kapla', 'panel-top') +
          quick('layers', 'Katman', 'layers') +
          quick('detect', 'Eşya tara', 'ruler')) +
      '</div>';
    root.querySelector('[data-r="undo"]').disabled = !undo.length;
    root.querySelector('[data-r="redo"]').disabled = !redo.length;
    icons();
  }
  function targetPanel() {
    dialog(
      'target',
      'Yerleşim yüzeyi',
      '<p>Bir yüzeye geç ve eklemek istediğin noktaya dokun.</p><div class="pair">' +
        titles
          .map((t, i) =>
            b('surface:' + i, t, i === target.face ? 'rOn' : 'rbtn'),
          )
          .join('') +
        '</div>',
    );
  }
  function placement() {
    let it = current();
    if (it && ['shelf', 'sehpa'].includes(it.type))
      return pos(it.face, 0.5, 0.5, it.id);
    return { ...target };
  }
  async function addPanel() {
    const list = await savedModels(),
      t = placement();
    dialog(
      'add',
      'Nesne ekle',
      '<p>Hedef · ' +
        esc(t.parent ? byId(t.parent).name + ' üstü' : titles[t.face]) +
        '</p><div class="pair">' +
        b('addPhoto', 'Görsel', 'rbtn', 'image') +
        b('glb', 'GLB dosyası', 'rbtn', 'box') +
        '</div>' +
        (list.length
          ? '<h3>Modellerim</h3><div class="rProducts">' +
            list
              .map((m) =>
                b(
                  'saved:' + m.id,
                  '<img src="' + m.thumb + '">' + esc(m.name),
                  'rProduct',
                ),
              )
              .join('') +
            '</div>'
          : '') +
        '<h3>Hazır nesneler</h3><div class="rProducts">' +
        Object.entries(catalog)
          .map(([k, [title]]) =>
            b(
              'product:' + k,
              (k === 'shelf'
                ? '<span class="rShelf"></span>'
                : k === 'wallclock'
                  ? '<span class="rClock">◷</span>'
                  : '<img src="' + k + '.png">') + title,
              'rProduct',
            ),
          )
          .join('') +
        '</div>',
    );
  }
  function createItem(type, name, [w, h, d], at, file) {
    return {
      id: id(),
      type,
      name,
      w: fmt(w),
      h: fmt(h),
      d: fmt(d),
      ...at,
      file,
      lift: 0,
      angle: 0,
    };
  }
  async function insert(item, patch) {
    if (design.items.length >= 36)
      throw Error('Bu tasarımda en fazla 36 bağımsız nesne kullanılabilir.');
    const before = snapshot(),
      next = [...design.items, item];
    await scene.update(next);
    design.items = next;
    sel = item.id;
    target = contact(item);
    if (patch) {
      design.edits.push(patch);
      await scene.repaint(design.edits, patch.faces);
    }
    saveUndo(before);
    dismiss();
    dock();
  }
  async function builtin(k) {
    let [name, ...dims] = catalog[k],
      at = placement();
    if (!at.parent) {
      if (['shelf', 'tablo', 'wallclock'].includes(k) && at.face >= 4) {
        at = pos(0);
        scene.setView('0');
      }
      if (['SheenChair', 'sehpa'].includes(k) && at.face !== 4) at = pos(4);
    }
    await insert(createItem(k, name, dims, at));
  }
  async function addFile(f) {
    if (f.size > 25000000) throw Error('GLB dosyası 25 MB sınırını aşıyor.');
    const { loadGLB, dispose } = await import('./models');
    const T = await import('three');
    const object = await loadGLB(await f.arrayBuffer()),
      size = new T.Box3().setFromObject(object, true).getSize(new T.Vector3());
    dispose(object);
    const dims = size.toArray().map((v) => clamp(v * 100, 0.1, 3000));
    await insert(createItem('glb', f.name.slice(0, 55), dims, placement(), f));
  }
  function adjust() {
    const o = current();
    let supports = design.items.filter(
      (s) =>
        ['shelf', 'sehpa'].includes(s.type) &&
        !s.parent &&
        !s.hidden &&
        s !== o &&
        !['shelf', 'sehpa'].includes(o.type),
    );
    dialog(
      'adjust',
      'Nesneyi ayarla',
      input('Object', 'Ad', o.name, 'text') +
        '<label>Dayanak<select id="rAttach">' +
        titles.map((t, i) => opt(i, t, !o.parent && o.face === i)).join('') +
        supports
          .map((s) => opt(s.id, s.name + ' üstü', o.parent === s.id))
          .join('') +
        '</select></label>' +
        '<div class="grid3">' +
        input('W', 'En · cm', o.w) +
        input('H', 'Boy · cm', o.h) +
        input('D', 'Derinlik · cm', o.d) +
        '</div>' +
        (o.type === 'pic'
          ? '<label class="rCheck"><input id="rFlat" type="checkbox" ' +
            (o.flat ? 'checked' : '') +
            '>Zeminde veya tavanda yüzeye yatır</label>'
          : '') +
        '<div class="pair">' +
        input('Angle', 'Döndür · °', o.angle) +
        input('Lift', 'Yüzeyden · cm', o.lift) +
        '</div>' +
        '<div class="pair">' +
        input('U', 'Soldan · cm', fmt(o.u * span(o)[0])) +
        input(
          'V',
          o.parent || o.face >= 4 ? 'Üstten · cm' : 'Tavandan · cm',
          fmt(o.v * span(o)[1]),
        ) +
        '</div>' +
        '<div class="rNudge"><strong>5 mm</strong>' +
        ['←', '→', '↑', '↓']
          .map(
            (arrow, i) =>
              '<button aria-label="' +
              ['Sol', 'Sağ', 'Yukarı', 'Aşağı'][i] +
              '" data-nudge="' +
              i +
              '">' +
              arrow +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<small>Yönü basılı tutarak ilerle. Konum merkezden ölçülür. Dayanak değişirse nesne yeni yüzeyin ortasına yerleşir.</small>' +
        b('applyObject', 'Uygula', 'primary') +
        b('duplicate', 'Nesneyi kopyala'),
    );
    let repeat;
    const row = root.querySelector('.rNudge');
    const stop = () => clearTimeout(repeat);
    row.onpointerdown = (e) => {
      const b = e.target.closest('[data-nudge]');
      if (!b || e.button !== 0) return;
      e.preventDefault();
      stop();
      b.setPointerCapture(e.pointerId);
      const n = Number(b.dataset.nudge),
        dir = n % 2 === 0 ? -1 : 1;
      const key = n < 2 ? 'U' : 'V';
      const step = (first) => {
        if (
          !row.isConnected ||
          document.hidden ||
          !b.hasPointerCapture(e.pointerId)
        )
          return;
        $('r' + key).value = fmt(
          clamp(num(key) + dir * 0.5, 0, span(o)[n < 2 ? 0 : 1]),
        );
        repeat = setTimeout(() => step(false), first ? 380 : 120);
      };
      step(true);
    };
    row.onpointerup = row.onpointercancel = row.onlostpointercapture = stop;
    row.onpointermove = (e) => {
      const b = e.target.closest('[data-nudge]');
      if (!b) return;
      const r = b.getBoundingClientRect();
      if (
        e.clientX < r.left - 10 ||
        e.clientX > r.right + 10 ||
        e.clientY < r.top - 10 ||
        e.clientY > r.bottom + 10
      )
        stop();
    };
  }
  function span(item) {
    const parent = byId(item.parent);
    return parent ? [parent.w, parent.d] : geo.dims[item.face];
  }
  function adjustApply() {
    const o = current(),
      w = num('W'),
      h = num('H'),
      d = num('D'),
      angle = num('Angle'),
      lift = num('Lift');
    if (
      ![w, h, d].every((n) => n >= 0.01 && n <= 4000) ||
      Math.abs(angle) > 3600 ||
      Math.abs(lift) > 4000
    )
      throw Error('Ölçü ve açıları kontrol et.');
    let chosen = val('Attach'),
      same = chosen === String(o.parent || o.face),
      t = same
        ? contact(o)
        : byId(chosen)
          ? pos(byId(chosen).face, 0.5, 0.5, chosen)
          : pos(+chosen);
    if (same) {
      const [x, y] = span(o);
      t.u = clamp(num('U') / x);
      t.v = clamp(num('V') / y);
    }
    change(() => {
      Object.assign(
        o,
        {
          name: val('Object') || o.name,
          w,
          h,
          d,
          angle,
          lift,
          flat: $('rFlat')?.checked || false,
        },
        t,
      );
      target = t;
    });
    dismiss();
  }
  function layers() {
    dialog(
      'layers',
      'Katmanlar',
      '<p>Nesneyi seçerek taşıyabilir, Gizle ile görünümden kaldırabilirsin. Silinen fotoğraf alanlarını aşağıdan geri açabilirsin.</p>' +
        '<h3>Nesneler</h3>' +
        ([...design.items]
          .reverse()
          .map(
            (o) =>
              '<div class="rLayer">' +
              b(
                'choose:' + o.id,
                esc(o.name) +
                  '<small>' +
                  esc(
                    o.parent
                      ? byId(o.parent)?.name || 'Destek'
                      : titles[o.face],
                  ) +
                  '</small>',
                'rLayerName',
              ) +
              b('visibility:' + o.id, o.hidden ? 'Göster' : 'Gizle') +
              b('delete:' + o.id, '', 'rBack', 'trash-2') +
              '</div>',
          )
          .join('') || '<small>Eklenmiş nesne yok.</small>') +
        '<h3>Yüzey işlemleri</h3>' +
        ([...design.edits]
          .reverse()
          .map(
            (e) =>
              '<div class="rLayer"><span>' +
              esc(e.name) +
              '<small>' +
              e.faces.map((i) => titles[i]).join(' · ') +
              '</small></span>' +
              b('toggle:' + e.id, e.hidden ? 'Göster' : 'Gizle') +
              b('erase:' + e.id, '', 'rBack', 'trash-2') +
              '</div>',
          )
          .join('') || '<small>Yüzeyler ilk halinde.</small>'),
    );
  }
  async function remove(k) {
    if (design.items.some((o) => o.parent === k))
      return toast('Önce üzerindeki nesneleri taşı veya kaldır.');
    saveUndo(snapshot());
    design.items = design.items.filter((o) => o.id !== k);
    sel = null;
    target = pos(
      byId(target.parent) ? target.face : target.parent ? 4 : target.face,
    );
    await scene.update(design.items);
    dismiss();
    dock();
  }
  function askSave(asNew = false) {
    const fresh = !design.id || asNew;
    dialog(
      'save',
      fresh ? 'Yeni tasarım' : 'Tasarımı kaydet',
      input('Design', 'Tasarım adı', fresh ? nextName() : design.name, 'text') +
        '<p>' +
        esc(room.name) +
        ' altında saklanır. İlk oda kaydı korunur.</p>' +
        b(
          fresh ? 'copy' : 'update',
          fresh ? 'Yeni tasarım olarak kaydet' : 'Bu tasarımı güncelle',
          'primary',
        ) +
        (!fresh ? b('asNew', 'Farklı kaydet') : ''),
    );
  }
  async function persist(fresh) {
    const title = val('Design');
    if (
      !title ||
      plans.some((p) => p.name === title && (fresh || p.id !== design.id))
    )
      throw Error('Bu oda için farklı bir tasarım adı gir.');
    const value = {
      ...design,
      name: title,
      id: fresh ? id() : design.id,
      cover: thumb(scene.export()),
      time: Date.now(),
      view: scene.view,
    };
    await vault('plans', 'put', value);
    design = value;
    plans = [...plans.filter((p) => p.id !== value.id), value];
    dirty = false;
    root.querySelector('#rTop strong').textContent = title;
    dismiss();
    toast('Kaydedildi · ' + title);
  }
  function trace(src, initial, then) {
    tool = maskTool(
      root,
      src,
      initial || src,
      (v) => {
        tool = null;
        if (v)
          try {
            then(v);
          } catch (e) {
            error(e);
          }
      },
      toast,
      task,
    );
  }
  function preview(c) {
    let out = $('rPreview');
    if (!out) return;
    out.width = c.width;
    out.height = c.height;
    out.getContext('2d').drawImage(c, 0, 0);
  }
  function localPoint(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      clamp((e.clientX - r.x) / r.width, 0, 0.9999),
      clamp((e.clientY - r.y) / r.height, 0, 0.9999),
    ];
  }
  function photoSelection(upload = false) {
    dialog(
      'select',
      upload ? 'Görsel ekle' : titles[face] + ' · Eşya ayır',
      '<p>Ürünün ortasına dokun veya Hassas kesim ile çevresini çiz. Seçtiğin kısım aydınlık kalır.</p><canvas id="rPreview"></canvas><div class="pair">' +
        b('smartSelect', 'Akıllı seçim', !byColour ? 'rOn' : 'rbtn') +
        b('colourSelect', 'Renkten seç', byColour ? 'rOn' : 'rbtn') +
        '</div>' +
        (byColour
          ? '<label>Renk toleransı<input id="rTol" type="range" value="' +
            tol +
            '" min="3" max="145"></label>'
          : '') +
        '<div class="pair">' +
        b('trace', 'Hassas kesim', 'rOn', 'pencil-line') +
        b('unmask', 'Baştan seç') +
        '</div>' +
        (mask
          ? b(
              upload ? 'usePicture' : 'repair',
              upload ? 'Görseli ekle' : 'Seçimi kontrol et',
              'primary',
            )
          : '') +
        (upload && !mask
          ? b('usePicture', 'Görselin tamamını ekle', 'primary')
          : ''),
    );
    let c = copy(source),
      d = c.getContext('2d');
    if (mask) {
      d.fillStyle = 'rgba(12,16,16,.74)';
      d.fillRect(0, 0, c.width, c.height);
      d.drawImage(mask, 0, 0);
    }
    preview(c);
    if (byColour)
      $('rTol').onchange = () => {
        tol = num('Tol');
        if (seed) pickPart();
      };
    function pickPart() {
      const [x, y] = seed;
      if (byColour) {
        try {
          mask = island(source, x, y, tol);
          photoSelection(upload);
        } catch (e) {
          error(e);
        }
        return;
      }
      task('Nesne ayrılıyor…', async () => {
        mask = await extract(source, x, y, null);
        photoSelection(upload);
      });
    }
    $('rPreview').onclick = (e) => {
      seed = localPoint(e);
      pickPart();
    };
  }
  let estimate;
  async function scanRoom() {
    face = target.face;
    const wall = face;
    dialog(
      'detect',
      titles[wall] + ' · Eşya tara',
      '<div id="detect8" class="detect8"></div>',
    );
    await scanner({
      host: $('detect8'),
      face: wall,
      src: scene.pictures[wall],
      photo: room.photos[wall],
      dims: geo.dims[wall],
      saved: design.measurements || [],
      toast,
      save: (o, remove) =>
        change(() => {
          design.measurements = (design.measurements || []).filter(
            (m) => m.id !== o.id,
          );
          if (!remove) design.measurements.push(o);
        }),
      cut: (o, m) => {
        source = scene.pictures[wall];
        face = wall;
        mask = m;
        estimate = o;
        byColour = false;
        seed = null;
        photoSelection();
      },
    });
  }
  async function isolate(t, quick) {
    estimate = null;
    face = t.face;
    source = scene.pictures[face];
    mask = null;
    seed = quick ? [t.u, t.v] : null;
    byColour = false;
    if (quick) {
      try {
        mask = await extract(
          source,
          clamp(t.u, 0, 0.9999),
          clamp(t.v, 0, 0.9999),
          null,
        );
      } catch {
        toast('Otomatik seçim yapılamadı. Hassas kesim ile sınırı çiz.');
      }
    }
    photoSelection();
  }
  function repairPanel() {
    selected = box(mask);
    if (selected.portion > 0.94)
      throw Error('Yüzeyin neredeyse tamamı seçildi. Seçimi daralt.');
    fill = { mode: 'auto', colour: '#e4ddcf' };
    origin = [0.5, 0.5];
    dialog(
      'repair',
      'Boşluğu tamamla',
      '<canvas id="rPreview"></canvas><p id="rExplain"></p><select id="rFill">' +
        opt('auto', 'Çevreden doku al', true) +
        opt('photo', 'Boş halinin fotoğrafını kullan') +
        opt('sample', 'Kaynağa dokunarak kopyala') +
        opt('solid', 'Düz renk') +
        '</select><div hidden id="rPatch">' +
        b('cleanImage', 'Temiz doku yükle', 'secondary', 'image') +
        '<label>Büyütme<input type="range" id="rFactor" min="10" max="400" value="100"></label><div class="grid3">' +
        input('PX', 'Yatay · px', 0) +
        input('PY', 'Dikey · px', 0) +
        input('PA', 'Açı · °', 0) +
        '</div></div><input hidden id="rColour" type="color" value="' +
        fill.colour +
        '"><label><span>Dolgu kenar payı · <output id="rPadVal"></output></span><input id="rPad" type="range" min="0" max="16" value="2"></label>' +
        input('Part', 'Nesne adı', estimate?.name || 'Ayrılan parça', 'text') +
        '<div class="pair">' +
        b('correct', 'Kesimi düzelt') +
        b('cutDelete', 'Sadece sil', 'danger') +
        '</div>' +
        b('cutMove', 'Ayır ve taşı', 'primary', 'move') +
        '<small>Gizli alan tahmin edilir. Parça iki boyutludur. Başka fotoğrafta da görünüyorsa orada ayrıca sil.</small>',
    );
    function update() {
      fill.mode = val('Fill');
      fill.colour = val('Colour');
      $('rColour').hidden = fill.mode !== 'solid';
      $('rExplain').textContent =
        fill.mode === 'sample'
          ? 'Görselde kopyalamak istediğin temiz dokunun ortasına dokun.'
          : 'Bu önizleme seçilen eşyanın yerinde kalacak alanı gösteriyor.';
      const edge = num('Pad'),
        expanded = expand(mask, edge);
      $('rPadVal').textContent = edge + ' px';
      fill.rect = edge ? box(expanded) : selected;
      $('rPatch').hidden = fill.mode !== 'photo';
      if (fill.mode === 'photo') {
        $('rExplain').textContent =
          'Aynı yerin eşya kaldırıldıktan sonraki fotoğrafını yükle. Görseli sürükle ve büyütmeyi ayarla.';
        fill.stencil = expanded;
        preview(source);
        stamp();
        return;
      }
      $('rPreview').style.touchAction = '';
      fill.patch = repair(
        source,
        expanded,
        fill.rect,
        fill.mode,
        fill.colour,
        origin,
      );
      preview(source);
      $('rPreview')
        .getContext('2d')
        .drawImage(fill.patch, fill.rect.x, fill.rect.y);
    }
    function stamp() {
      fill.patch = null;
      if (!fill.image || fill.mode !== 'photo') return;
      const { x, y, w, h } = fill.rect,
        ratio = num('Factor') / 100;
      const patch = draw(w, h),
        d = patch.getContext('2d', { willReadFrequently: true });
      d.save();
      d.translate(
        source.width / 2 + num('PX') - x,
        source.height / 2 + num('PY') - y,
      );
      d.rotate((num('PA') * Math.PI) / 180);
      d.scale(ratio, ratio);
      d.imageSmoothingQuality = 'high';
      d.drawImage(
        fill.image,
        -source.width / 2,
        -source.height / 2,
        source.width,
        source.height,
      );
      d.restore();
      d.globalCompositeOperation = 'destination-in';
      d.drawImage(fill.stencil, -x, -y);
      fill.patch = patch;
      const view = $('rPreview');
      view.style.touchAction = 'none';
      const ctx = view.getContext('2d');
      ctx.drawImage(source, 0, 0);
      ctx.drawImage(patch, x, y);
    }
    fill.refresh = stamp;
    let drag;
    const target = $('rPreview');
    target.onpointerdown = (e) => {
      if (fill.mode !== 'photo' || !fill.image) return;
      target.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, num('PX'), num('PY')];
    };
    target.onpointermove = (e) => {
      if (!drag) return;
      $('rPX').value = Math.round(
        drag[2] + ((e.clientX - drag[0]) * source.width) / target.clientWidth,
      );
      $('rPY').value = Math.round(
        drag[3] + ((e.clientY - drag[1]) * source.height) / target.clientHeight,
      );
      stamp();
    };
    target.onpointerup = target.onpointercancel = () => (drag = null);
    $('rPatch').oninput = stamp;
    $('rPreview').onclick = (e) => {
      if (fill.mode === 'sample') {
        origin = localPoint(e);
        update();
      }
    };
    $('rFill').onchange = $('rColour').onchange = $('rPad').onchange = update;
    update();
  }
  async function cutAction(transfer) {
    if (fill.mode === 'photo') {
      if (!fill.patch) throw Error('Önce boş alanın fotoğrafını seç.');
      const { x, y, w, h } = fill.rect;
      const a = fill.patch.getContext('2d').getImageData(0, 0, w, h).data,
        b = fill.stencil.getContext('2d').getImageData(x, y, w, h).data;
      for (let i = 3; i < b.length; i += 4)
        if (b[i] > a[i] + 16)
          throw Error(
            'Fotoğraf boşluğun tamamını örtmüyor. Büyüt veya kaydır.',
          );
    }
    const { x, y, w, h, cut } = selected,
      [a, b] = geo.dims[face];
    const name = val('Part') || 'Ayrılan parça';
    const edit = {
      type: 'patch',
      id: id(),
      name: name + ' · dolgu',
      faces: [face],
      x: fill.rect.x,
      y: fill.rect.y,
      patch: await blob(fill.patch),
    };
    const t = pos(
      face,
      (x + w / 2) / source.width,
      (y + h / 2) / source.height,
    );
    if (transfer) {
      const item = createItem(
        'pic',
        name,
        estimate
          ? [estimate.values[0], estimate.values[face >= 4 ? 2 : 1], 0.1]
          : [(w * a) / source.width, (h * b) / source.height, 0.1],
        t,
        await blob(cut),
      );
      item.flat = face >= 4;
      await insert(item, edit);
      move = item.id;
      dock();
      toast('Yeni yerine dokun veya parçayı basılı tutup taşı.');
    } else {
      saveUndo(snapshot());
      design.edits.push(edit);
      await scene.repaint(design.edits, [face]);
      dismiss();
      dock();
    }
    selected = source = mask = fill = null;
  }
  function previousPaper() {
    if (face > 3) return null;
    return [...design.edits]
      .reverse()
      .find((e) => e.pattern && !e.hidden && e.faces.at(-1) === (face + 3) % 4);
  }
  async function continuePaper() {
    const prev = previousPaper();
    if (!prev) return;
    const offset =
      (prev.offset || 0) + prev.faces.reduce((s, i) => s + geo.dims[i][0], 0);
    material = await bitmap(prev.pattern, 1600);
    paint = { ...prev, id: id(), faces: [face], mask: null, offset };
    paintPanel();
  }
  function startPaint() {
    face = target.face;
    paint = {
      type: 'coat',
      id: id(),
      colour: '#749183',
      turn: 0,
      opacity: 100,
      shade: false,
      tile: 53,
      x: 0,
      y: 0,
      faces: [face],
    };
    mask = null;
    material = null;
    paintPanel();
  }
  function paintPanel() {
    const previous = previousPaper();
    source = scene.pictures[face];
    dialog(
      'paint',
      titles[face] + ' · Kaplama',
      '<canvas id="rPreview"></canvas><div class="rLine">' +
        b('region', mask ? 'Alanı düzelt' : 'Alan çiz', 'rOn', 'pencil-line') +
        b('allArea', 'Tüm yüzey') +
        b('protect', 'Koru') +
        '</div><small id="rPaintHelp">Alan çiz ile sınırı belirle. Koru ile kapı, pencere veya eşyanın üstüne dokun.</small>' +
        '<div class="rLine"><input type="color" aria-label="Boya rengi" id="rPaint" value="' +
        paint.colour +
        '">' +
        ['#ede6d6', '#b3ac9d', '#c67551', '#749183', '#284753', '#333538']
          .map((col) =>
            b(
              'tone:' + col,
              '<i style="background:' + col + '"></i>',
              'rSwatch',
            ),
          )
          .join('') +
        '</div>' +
        '<div class="pair">' +
        b('paper', 'Duvar kâğıdı', 'rbtn', 'image') +
        b('colour', 'Boya', material ? 'rbtn' : 'rOn') +
        '</div>' +
        (previous
          ? b(
              'continuePaper',
              'Önceki duvardan deseni devam ettir',
              'rLink',
              'arrow-left-right',
            )
          : '') +
        (!material
          ? '<label>Renk kodu<input id="rHex" type="text" maxlength="7" value="' +
            paint.colour +
            '"></label>'
          : '') +
        (material
          ? '<div class="pair">' +
            input('Tile', 'Desen eni · cm', paint.tile) +
            input('Turn', 'Desen açısı · °', paint.turn) +
            input('X', 'Yatay kaydır · cm', paint.x) +
            input('Y', 'Dikey kaydır · cm', paint.y) +
            '</div>'
          : '') +
        '<label>Örtücülük <output id="rPercent"></output><input id="rOpacity" type="range" min="5" max="100" value="' +
        paint.opacity +
        '"></label>' +
        '<label class="rCheck"><input type="checkbox" id="rShade" ' +
        (paint.shade ? 'checked' : '') +
        '>Işık ve gölgeyi kısmen koru</label>' +
        (face < 4 && !mask
          ? '<label>Köşeden kesintisiz devam<select id="rWrap">' +
            [1, 2, 3, 4]
              .map((n) =>
                opt(
                  n,
                  n === 1
                    ? 'Bu duvar'
                    : Array.from(
                        { length: n },
                        (_, i) => 'ABCD'[(i + face) % 4],
                      ).join(' → '),
                  paint.faces.length === n,
                ),
              )
              .join('') +
            '</select></label>'
          : '') +
        b('coat', 'Kaplamayı uygula', 'primary', 'check'),
    );
    let protect = false;
    function refresh() {
      if (!$('rPaint') || modal !== 'paint') return;
      paint.colour = val('Paint');
      paint.opacity = num('Opacity');
      paint.shade = $('rShade').checked;
      paint.faces = Array.from(
        { length: $('rWrap') ? num('Wrap') : 1 },
        (_, i) => (i + face) % 4,
      );
      if (face >= 4) paint.faces = [face];
      if (material) {
        paint.tile = clamp(num('Tile'), 1, 5000);
        paint.turn = num('Turn');
        paint.x = num('X');
        paint.y = num('Y');
      }
      $('rPercent').textContent = paint.opacity + '%';
      let scale = Math.min(1, 780 / Math.max(source.width, source.height)),
        small = draw(
          Math.round(source.width * scale),
          Math.round(source.height * scale),
        );
      small.getContext('2d').drawImage(source, 0, 0, small.width, small.height);
      const result = coat(
        small,
        paint,
        material,
        mask,
        geo.dims[face],
        paint.offset || 0,
      );
      preview(result);
      small.width = result.width = 1;
    }
    $('rSheet').oninput = (e) => {
      if (modal !== 'paint') return;
      if (e.target.id === 'rHex') {
        const v = val('Hex').replace('#', '');
        if (!/^[a-f0-9]{6}$/i.test(v)) return;
        $('rPaint').value = '#' + v;
      }
      if (e.target.id === 'rPaint' && $('rHex')) $('rHex').value = val('Paint');
      if (e.target.id === 'rPaint' && material) {
        paint.colour = val('Paint');
        material = null;
        paintPanel();
        return;
      }
      cancelAnimationFrame(queue);
      queue = requestAnimationFrame(refresh);
    };
    $('rPreview').onclick = (e) => {
      if (!protect) return;
      const [x, y] = localPoint(e);
      task('Korunacak alan ayrılıyor…', async () => {
        const except = await extract(source, x, y, null);
        mask = copy(mask || source);
        const ink = mask.getContext('2d');
        ink.globalCompositeOperation = 'destination-out';
        ink.drawImage(except, 0, 0);
        ink.globalCompositeOperation = 'source-over';
        paintPanel();
      });
    };
    root.querySelector('[data-r=protect]').onclick = () => {
      protect = !protect;
      if (protect) {
        preview(source);
        $('rPaintHelp').textContent =
          'Boyanmayacak pencere, kapı veya nesneye dokun.';
      } else paintPanel();
    };
    refresh();
    $('rSheet').refreshPaint = refresh;
  }
  async function applyPaint() {
    if ($('rHex') && !/^#?[a-f0-9]{6}$/i.test(val('Hex')))
      throw Error('Altı haneli bir renk kodu gir.');
    $('rSheet').refreshPaint();
    if (mask) box(mask);
    let alpha;
    if (mask) {
      const stencil = copy(mask),
        d = stencil.getContext('2d');
      d.globalCompositeOperation = 'source-in';
      d.fillStyle = '#fff';
      d.fillRect(0, 0, mask.width, mask.height);
      alpha = await blob(stencil);
      stencil.width = 1;
    }
    let edit = {
      ...paint,
      name: material ? 'Duvar kâğıdı' : 'Boya · ' + paint.colour,
      pattern: material ? await blob(material) : null,
      mask: alpha || null,
    };
    const edits = [...design.edits, edit];
    await scene.repaint(edits, edit.faces);
    saveUndo(snapshot());
    design.edits = edits;
    source = mask = material = paint = null;
    dismiss();
    dock();
  }
  async function back() {
    if (busy) return;
    if (pano) return pano.back();
    if (state === 'resetTour') return form();
    if (tool) return tool.cancel();
    if (modal) {
      dismiss();
      return;
    }
    if (state === 'edit') {
      if (dirty)
        return dialog(
          'leave',
          'Kaydedilmemiş değişiklikler',
          b('save', 'Kaydet', 'primary') +
            b('leave', 'Kaydetmeden çık', 'danger'),
        );
      return detail(room.id);
    }
    if (state === 'pending') return form();
    if (state === 'confirm') return detail(room.id);
    if (state === 'camera') return shotPage(shot);
    if (state === 'shot') return form();
    if (state === 'form' && room.photos.some(Boolean)) {
      page(
        'pending',
        'Taslak kapatılsın mı?',
        '<p>Henüz kaydedilmeyen fotoğraf ve ölçüler silinir.</p>' +
          b('resumeForm', 'Düzenlemeye dön', 'primary') +
          b('discard', 'Taslağı sil', 'danger'),
      );
      return;
    }
    if (state === 'list') {
      root.hidden = true;
      root.replaceChildren();
      state = '';
      return;
    }
    await open();
  }
  async function action(cmd) {
    const [a, k] = cmd.split(':');
    if (a === 'back') return back();
    if (a === 'new') return fresh();
    if (a === 'resumeForm') return form();
    if (a === 'discard') return open();
    if (a === 'open') return task('Oda açılıyor…', () => detail(k));
    if (a === 'dropRoom' || a === 'drop') {
      const key = room.id;
      const label = k
        ? plans.find((p) => p.id === k).name
        : room.name + ' ve tüm tasarımları';
      page(
        'confirm',
        'Kaydı sil',
        '<p><b>' +
          esc(label) +
          '</b> silinecek. Bu işlem geri alınamaz.</p>' +
          b('confirm:' + (k || 'room'), 'Kalıcı olarak sil', 'danger') +
          b('open:' + key, 'Vazgeç'),
      );
      return;
    }
    if (a === 'confirm') {
      if (k === 'room') {
        await vault('rooms', 'removeRoom', room.id);
        return open();
      }
      await vault('plans', 'delete', k);
      return detail(room.id);
    }
    if (a === 'clone') {
      room = { ...room, id: id(), name: room.name + ' kopya' };
      return form();
    }
    if (a === 'equal') {
      $('rs2').value = room.sides[0];
      $('rs3').value = room.sides[1];
      for (let i = 1; i < 4; i++) $('rh' + i).value = room.heights[0];
      readForm();
      return;
    }
    if (a === 'parts') return launch(shot);
    if (a === 'tour' || a === 'startTour') {
      if (room.corner && room.photos.slice(0, 4).some(Boolean)) {
        if (a === 'tour')
          return page(
            'resetTour',
            'Tam tur',
            '<p>Bu taslaktaki köşe çekimleri kaldırılacak. Zemin ve tavan korunacak.</p>' +
              b('startTour', 'Köşeleri kaldır ve başla', 'primary') +
              b('resumeForm', 'Vazgeç'),
          );
        room.photos.fill(null, 0, 4);
      }
      room.corner = false;
      return launch(0, true);
    }
    if (a === 'walls' || a === 'corners') {
      if (a === 'corners' && room.photos.slice(0, 4).some((f) => f?.panorama))
        return toast('Önce duvar kartlarındaki panoramaları kaldır.');
      if (room.corner === (a === 'corners')) return;
      let y = root.scrollTop;
      room.corner = a === 'corners';
      for (let p of room.photos.slice(0, 4))
        if (p) p.pins = defaults(room.corner);
      form();
      root.scrollTop = y;
      return;
    }
    if (a === 'shot') return shotPage(+k);
    if (a === 'camera') return camera();
    if (a === 'snap') {
      const v = $('rVideo');
      if (!v.videoWidth) return toast('Kamera hazırlanıyor.');
      const scale = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight));
      const c = draw(
        Math.round(v.videoWidth * scale),
        Math.round(v.videoHeight * scale),
      );
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      stop();
      return shotPage(shot, blob(c, 'image/jpeg', 0.93), c);
    }
    if (a === 'album') return file('image/*', (f) => shotPage(shot, f));
    if (a === 'removePhoto') {
      room.photos[shot] = null;
      form();
      return;
    }
    if (a === 'useShot') {
      if (!validPins(pins))
        return toast('Köşeleri kontrol et. Kenarlar kesişmemeli.');
      const currentPhoto = photo;
      const encoded = await photoFile;
      if (state !== 'shot' || currentPhoto !== photo) return;
      photoFile = encoded;
      room.photos[shot] = {
        panorama: meta,
        file:
          photoFile instanceof File
            ? new Blob([await photoFile.arrayBuffer()], {
                type: photoFile.type,
              })
            : photoFile,
        pins,
        thumb: thumb(photo),
      };
      photo = photoFile = null;
      form();
      root
        .querySelector('[data-r="shot:' + shot + '"]')
        .scrollIntoView({ block: 'center' });
      return;
    }
    if (a === 'create')
      return task('Oda kaydediliyor…', async () => {
        readForm();
        if (!room.name) throw Error('Oda adını gir.');
        let { area } = layout(room);
        if ((await vault('rooms', 'list')).some((o) => o.name === room.name))
          throw Error('Bu ad kullanılıyor. Başka bir oda adı gir.');
        const empty = draw(300, 185),
          d = empty.getContext('2d');
        d.fillStyle = '#e2ded4';
        d.fillRect(0, 0, 300, 185);
        d.fillStyle = '#315344';
        d.strokeStyle = '#315344';
        d.lineWidth = 6;
        d.strokeRect(54, 29, 192, 127);
        d.font = 'bold 24px sans-serif';
        d.textAlign = 'center';
        d.fillText(area + ' m²', 150, 101);
        Object.assign(room, {
          area,
          cover: room.photos.find(Boolean)?.thumb || thumb(empty),
          time: Date.now(),
        });
        await vault('rooms', 'put', room);
        plans = [];
        await enter(null);
        toast('Oda kaydedildi · ' + room.name);
      });
    if (a === 'base' || a === 'plan')
      return task('Üç boyutlu oda açılıyor…', async () =>
        enter(k ? await vault('plans', 'get', k) : null),
      );
    if (state !== 'edit') return;
    if (a === 'dismiss') return dismiss();
    if (a === 'leave') return detail(room.id);
    if (a === 'undo' || a === 'redo')
      return task('Düzenleniyor…', () =>
        a === 'undo' ? restore(undo, redo) : restore(redo, undo),
      );
    if (a === 'save' || a === 'asNew') return askSave(a === 'asNew');
    if (a === 'copy' || a === 'update')
      return task('Tasarım kaydediliyor…', () => persist(a === 'copy'));
    if (a === 'export') {
      const url = scene.export().toDataURL('image/jpeg', 0.97);
      if (native) native.save(url.split(',')[1], false);
      else {
        const a = document.createElement('a');
        a.download = 'Yeri-oda.jpg';
        a.href = url;
        a.click();
      }
      return;
    }
    if (a === 'target') return targetPanel();
    if (a === 'surface' || a === 'view') {
      if (modal) dismiss();
      if (!isNaN(+k) && !move) {
        sel = null;
        target = pos(+k);
      }
      scene.setView(k);
      dock();
      return;
    }
    if (a === 'in' || a === 'out')
      return scene.zoom(a === 'in' ? 1.22 : 1 / 1.22);
    if (a === 'release') {
      sel = move = null;
      target = target.parent
        ? pos(target.face)
        : pos(target.face, target.u, target.v);
      dock();
      return;
    }
    if (a === 'move') {
      move = move ? null : sel;
      dock();
      return;
    }
    if (a === 'adjust') {
      move = null;
      return adjust();
    }
    if (a === 'applyObject') return adjustApply();
    if (a === 'duplicate') {
      const item = current();
      return task('Kopyalanıyor…', () =>
        insert({
          ...item,
          id: id(),
          name: item.name + ' kopya',
          u: clamp(item.u + (item.u < 0.5 ? 0.1 : -0.1)),
        }),
      );
    }
    if (a === 'add') {
      move = null;
      return task('Ürünler açılıyor…', addPanel);
    }
    if (a === 'glb') return file('', addFile);
    if (a === 'addPhoto')
      return file('image/*', async (f) => {
        face = -1;
        source = await bitmap(f, 1600);
        mask = null;
        seed = null;
        byColour = false;
        photoSelection(true);
      });
    if (a === 'product') return task('Nesne ekleniyor…', () => builtin(k));
    if (a === 'saved')
      return task('Model ekleniyor…', async () => {
        let r = await savedModel(+k);
        await insert(
          createItem('glb', r.name, r.dims, placement(), new Blob([r.data])),
        );
      });
    if (a === 'usePicture')
      return task('Görsel hazırlanıyor…', async () => {
        let c = mask ? box(mask).cut : source;
        await insert(
          createItem(
            'pic',
            'Görsel',
            [50, (50 * c.height) / c.width, 0.2],
            placement(),
            await blob(c),
          ),
        );
        source = mask = null;
      });
    if (a === 'layers') return layers();
    if (a === 'choose') {
      sel = k;
      if (current().hidden) {
        saveUndo(snapshot());
        current().hidden = false;
      }
      target = contact(current());
      dismiss();
      dock();
      return;
    }
    if (a === 'visibility') {
      change(() => {
        let o = byId(k);
        o.hidden = !o.hidden;
        sel = null;
        target = pos(o.face);
      });
      return layers();
    }
    if (a === 'remove' || a === 'delete') return remove(k || sel);
    if (a === 'erase' || a === 'toggle')
      return task('Yüzey güncelleniyor…', async () => {
        const e = design.edits.find((x) => x.id === k);
        saveUndo(snapshot());
        if (a === 'erase')
          design.edits = design.edits.filter((x) => x.id !== k);
        else e.hidden = !e.hidden;
        await scene.repaint(design.edits, e.faces);
        layers();
        dock();
      });
    if (a === 'detect') return scanRoom();
    if (a === 'extract') return isolate(target, false);
    if (a === 'smartSelect' || a === 'colourSelect') {
      byColour = a === 'colourSelect';
      seed = null;
      mask = null;
      photoSelection(face === -1);
      return;
    }
    if (a === 'unmask') {
      seed = null;
      mask = null;
      return photoSelection(face === -1);
    }
    if (a === 'trace' || a === 'correct')
      return trace(source, mask, (result) => {
        mask = result;
        seed = null;
        photoSelection(face === -1);
      });
    if (a === 'cleanImage')
      return file('image/*', async (f) => {
        fill.image = await bitmap(f, 2400);
        fill.refresh();
      });
    if (a === 'repair') return repairPanel();
    if (a === 'cutMove' || a === 'cutDelete')
      return task('Düzenleme uygulanıyor…', () => cutAction(a === 'cutMove'));
    if (a === 'paint') return startPaint();
    if (a === 'region')
      return trace(source, mask, (result) => {
        mask = result;
        paintPanel();
      });
    if (a === 'allArea') {
      mask = null;
      paintPanel();
      return;
    }
    if (a === 'tone' || a === 'colour') {
      material = null;
      if (k) paint.colour = k;
      return paintPanel();
    }
    if (a === 'continuePaper') return task('Desen hizalanıyor…', continuePaper);
    if (a === 'paper')
      return file('image/*', async (f) => {
        paint.offset = 0;
        material = await bitmap(f, 1600);
        paintPanel();
      });
    if (a === 'coat') return task('Kaplama uygulanıyor…', applyPaint);
  }
  root.addEventListener('click', (e) => {
    if (busy || tool) return;
    if (e.target.id === 'rModal') return dismiss();
    const cmd = e.target.closest('[data-r]')?.dataset.r;
    if (cmd) action(cmd).catch(error);
  });
  return { open, active, back: () => back().catch(error) };
}
