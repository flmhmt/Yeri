import { planner } from './planner';
import { seat } from './contact.mjs';
import { surfaces } from './surface';
import { precision, offset, patchBasis, zeroPosition } from './precision';
const fine = precision();
import {
  garment,
  fitGarment,
  dress,
  clearFit,
  landmarks,
  prompts,
  validate,
} from './garment';
let wrists = [],
  intro = false,
  lower = false,
  combined = false,
  editPoint = -1,
  fitWasPlaying = false,
  savedVisibility;
import { createStudio } from './studio';
import { furnished } from './room';
let interior = null,
  destination = null,
  roomView = 0,
  walkMoved = false;
const demo = () => kind === 'demo';
function spot(x, y) {
  let hit = interior.hit(x / W, y / H);
  if (!hit)
    return toast('Zemin, duvar, masa, koltuk veya ünitenin üstüne dokun.');
  destination = hit;
  surface = hit.normal.y === 0 ? 'wall' : 'floor';
  return hit;
}
function locate(o, hit) {
  o.place = hit;
  o.wall = hit.normal.y === 0;
  o.sh.rotation.x = o.wall ? 0 : -Math.PI / 2;
  let v = o.wall ? hit.normal.clone() : cam.position.clone().sub(hit.pt);
  v.y = 0;
  if (v.lengthSq() < 0.00001) v.set(0, 0, 1);
  o.facing = Math.atan2(v.x, v.z);
  o.obj.traverse((n) => {
    if (n.isMesh) n.castShadow = true;
  });
}
function roomUI(B) {
  let list = ['Genel', 'Masa', 'TV', 'Koltuk', 'Sehpa', 'Üstten', 'Pencere'];
  return (
    '<div class="strip angles">' +
    list
      .map((n, i) => btn('view' + i, n, '', roomView === i ? 'on' : ''))
      .join('') +
    '</div><div class="bar">' +
    B('forward', 'İleri', 'arrow-up-right') +
    B('backward', 'Geri', 'arrow-left') +
    B('pickSpot', 'Ürün ekle', 'plus') +
    B('models', 'Modellerim', 'box') +
    '</div>'
  );
}
import * as T from 'three';
import {
  craft,
  clock,
  imagePlane,
  shadow,
  illuminate,
  loadGLB,
  dispose,
  draw,
} from './models';
import { tracker, detect, clean, extract } from './vision';
import {
  createIcons,
  Scan,
  Box,
  CircleHelp,
  ArrowUpRight,
  Camera,
  Image,
  Armchair,
  ShieldCheck,
  ArrowLeft,
  Download,
  X,
  ChevronRight,
  ScanLine,
  ScanFace,
  Layers,
  Plus,
  Check,
  SwitchCamera,
  RotateCw,
  SlidersHorizontal,
  Move,
  Ruler,
  Trash2,
  Link,
  Images,
  RefreshCw,
  Shirt,
  Watch,
  Hand,
  Sun,
  PanelTop,
  Focus,
  GalleryHorizontal,
  Package,
  FlipHorizontal,
  Grid2x2,
  ArrowLeftRight,
  TriangleAlert,
  Undo2,
  RectangleHorizontal,
  Settings2,
  ScanSearch,
  PencilLine,
} from 'lucide';
const icons = () =>
  createIcons({
    icons: {
      Scan,
      Box,
      CircleHelp,
      ArrowUpRight,
      Camera,
      Image,
      Armchair,
      ShieldCheck,
      ArrowLeft,
      Download,
      X,
      ChevronRight,
      ScanLine,
      ScanFace,
      Layers,
      Plus,
      Check,
      SwitchCamera,
      RotateCw,
      SlidersHorizontal,
      Move,
      Ruler,
      Trash2,
      Link,
      Images,
      RefreshCw,
      Shirt,
      Watch,
      Hand,
      Sun,
      PanelTop,
      Focus,
      GalleryHorizontal,
      Package,
      FlipHorizontal,
      Grid2x2,
      ArrowLeftRight,
      TriangleAlert,
      Undo2,
      RectangleHorizontal,
      Settings2,
      ScanSearch,
      PencilLine,
    },
  });
const $ = (id) => document.getElementById(id),
  home = $('home'),
  stage = $('stage'),
  shade = $('shade'),
  sheet = $('sheet'),
  panel = $('panel'),
  live = $('live'),
  photo = $('photo'),
  guide = $('guide'),
  gc = guide.getContext('2d', { willReadFrequently: true }),
  view = $('view'),
  native = window.Yeri;
const tx = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  },
  msg = (v) => tx('status', v),
  icon = (k) => '<i data-lucide="' + k + '"></i>';
const btn = (a, t, i = '', cls = '') =>
    '<button data-act="' +
    a +
    '" class="' +
    cls +
    '">' +
    (i ? icon(i) : '') +
    t +
    '</button>',
  yes = (action, label, i) => btn(action, label, i, 'primary'),
  row = (inner) => '<div class="row">' + inner + '</div>',
  pair = (inner) => '<div class="pair">' + inner + '</div>';
const choice = (a, i, t, h) =>
  btn(
    a,
    '<span>' + t + '<small>' + h + '</small></span>' + icon('chevron-right'),
    i,
    'item',
  );
const num = (id, t, v, min = 0.1, max = 2000) =>
  '<label>' +
  t +
  '<input type="number" step="any" inputmode="decimal" min="' +
  min +
  '" max="' +
  max +
  '" id="' +
  id +
  '" value="' +
  v +
  '"></label>';
const slider = (id, l, v, min, max, step = 1) =>
  '<div class="row"><span>' +
  l +
  '</span><input aria-label="' +
  l.replace(/<[^>]*>/g, '') +
  '" id="' +
  id +
  '" type="range" value="' +
  v +
  '" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '"></div>';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  rnd = (x) => Math.round(x * 10) / 10,
  rad = Math.PI / 180;
const get = (id) => {
  let v = $(id);
  if (!v.value || !v.checkValidity()) {
    v.focus();
    throw Error('Ölçüleri kontrol et.');
  }
  return +v.value;
};
let timer,
  modal = '',
  ticket = 0,
  loadingURL = false;
function toast(v, time = 3250) {
  clearTimeout(timer);
  $('toast').hidden = false;
  tx('toast', v);
  timer = setTimeout(() => ($('toast').hidden = true), time);
}
function show(title, html, key = 'basic') {
  $('toast').hidden = true;
  modal = key;
  sheet.oninput = null;
  shade.hidden = false;
  sheet.innerHTML =
    '<div class="head"><h2>' +
    title +
    '</h2>' +
    btn('dismiss', '', 'x', 'round soft') +
    '</div>' +
    html;
  sheet.scrollTop = 0;
  icons();
}
function hide() {
  delete actions.moreMask;
  delete actions.noMask;
  modal = '';
  shade.hidden = true;
  sheet.oninput = null;
  sheet.replaceChildren();
}
const models = { BoomBox: 41, WaterBottle: 7.5, SheenChair: 77, Lantern: 16 };
const names = {
  BoomBox: 'Müzik seti',
  WaterBottle: 'Matara',
  SheenChair: 'Koltuk',
  Lantern: 'Fener',
  lamba: 'Lamba',
  vazo: 'Vazo',
  tablo: 'Tablo',
  sehpa: 'Sehpa',
  biblo: 'Biblo',
  saat: 'Saat',
  tisort: 'Tişört',
  img: 'Görsel',
  glb: '3B model',
  made: 'Modelim',
};
let kind = '',
  surface = 'floor',
  front = false,
  stream,
  renderer,
  scene,
  light,
  cam,
  W,
  H,
  ppm = 400,
  calibrated = false,
  points = [],
  tool = '',
  seq = 0,
  items = [],
  sel = null,
  pending = 0,
  location2d,
  okAR = false,
  ambient = 1,
  asset = null,
  incoming = '',
  profile = JSON.parse(
    localStorage.profile ||
      '{"height":175,"kg":75,"chest":0,"wrist":17,"room":[400,500,270]}',
  );
const wear = () => ['watch', 'shirt'].includes(kind),
  ar = () => kind === 'ar',
  still = () => kind === 'photo' || (wear() && !photo.hidden);
let detectModel,
  auto = true,
  sample,
  lastDetection = 0,
  lastSeen = 0,
  badTracking = false,
  lastTime = -1,
  offsetX = 0,
  offsetY = 0;
function init() {
  if (!renderer) {
    renderer = new T.WebGLRenderer({
      canvas: view,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        2.6,
        Math.sqrt(2400000 / (innerWidth * innerHeight)),
      ),
    );
    scene = new T.Scene();
    light = illuminate(renderer, scene);
  }
  cam =
    ar() || demo()
      ? new T.PerspectiveCamera(61, innerWidth / innerHeight, 0.02, 75)
      : new T.OrthographicCamera();
  cam.matrixAutoUpdate = !ar();
  resize();
}
function resize() {
  if (!kind) return;
  W = innerWidth;
  H = innerHeight;
  renderer.setSize(W, H, false);
  guide.width = W;
  guide.height = H;
  if (demo()) {
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
  } else if (!ar()) {
    Object.assign(cam, {
      left: -W / 2,
      right: W / 2,
      top: H / 2,
      bottom: -H / 2,
      near: 0.01,
      far: 60000,
    });
    cam.position.z = 30000;
    cam.updateProjectionMatrix();
  }
  guides();
  render();
}
window.addEventListener('resize', resize);
function release() {
  intro = false;
  wrists = [];
  lower = combined = fitWasPlaying = false;
  editPoint = -1;
  stage.classList.remove('fitting');
  interior?.stop();
  interior = null;
  destination = null;
  roomView = 0;
  lastCamera = lastRot = lastPick = mark = holding = null;
  zone.clear();
  free = measuring = estimate = false;
  pinId = firstSeen = 0;
  fingers.clear();
  multi = false;
  useDepth = false;
  measureA = measureB = spanCM = 0;
  if (occluder) occluder.visible = false;
  depthTick = 0;
  cornerClean();
  if (ar()) native?.stopAR();
  stopVideo();
  for (let o of items) {
    unpatch(o);
    scene.remove(o.root);
    dispose(o.root);
  }
  if (asset?.obj) dispose(asset.obj);
  items = [];
  sel = asset = sample = detectModel = null;
  pending = 0;
  tool = '';
  points = [];
  auto = true;
  lastSeen = lastDetection = 0;
  lastTime = -1;
  offsetX = offsetY = 0;
  badTracking = okAR = calibrated = false;
  ambient = 1;
  front = false;
  surface = 'floor';
  kind = '';
  photo.removeAttribute('src');
  photo.hidden = live.hidden = true;
  panel.innerHTML = '';
  msg('');
  ticket++;
}
function stopVideo() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  live.srcObject = null;
}
function close() {
  hide();
  release();
  stage.hidden = true;
  home.hidden = false;
  $('toast').hidden = true;
}
async function video() {
  let token = ticket;
  stopVideo();
  try {
    let s = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: front ? 'user' : 'environment' },
        width: { ideal: 1600 },
        height: { ideal: 1200 },
      },
      audio: false,
    });
    if (token !== ticket) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    live.srcObject = s;
    live.style.transform = front ? 'scaleX(-1)' : '';
    live.hidden = false;
    photo.hidden = true;
    await live.play();
  } catch (e) {
    if (token === ticket) {
      msg('Kamera açılamadı');
      show(
        'Kamera izni gerekli',
        '<p>Android ayarlarında Yeri için kamera iznini kontrol et. Fotoğrafla da devam edebilirsin.</p>' +
          yes('retry', 'Tekrar dene', 'camera') +
          btn(
            wear() ? 'bodyphoto' : 'bg',
            'Fotoğraf seç',
            'image',
            'secondary',
          ),
        'permission',
      );
    }
  }
}
async function begin(k, img, pants = false) {
  hide();
  release();
  kind = k;
  lower = pants;
  intro = k === 'shirt' && !img;
  let token = ticket;
  stage.hidden = false;
  home.hidden = true;
  stage.classList.toggle('ar', ar());
  try {
    init();
  } catch (e) {
    close();
    toast('3B motor açılamadı. Android System WebView uygulamasını güncelle.');
    return;
  }
  ppm = W * 1.04;
  location2d = { x: W / 2, y: H * 0.61 };
  if (demo()) {
    interior = furnished(scene, renderer, cam);
    msg('Bakmak için kaydır · Yerleştirmek için dokun');
    bar();
    render();
    return;
  }
  if (img) {
    photo.src = img;
    photo.hidden = false;
    await photo.decode();
    if (ticket !== token) return;
    front = false;
  }
  if (ar()) {
    msg('AR kamerası açılıyor…');
    native.startAR();
  } else if (!img) {
    front = kind === 'shirt';
    video();
  }
  if (wear()) {
    setWear();
    msg(
      k === 'shirt'
        ? 'Üst veya alt seç · Noktalarla hizala'
        : 'Takip hazırlanıyor…',
    );
    try {
      let m = await tracker(k, !!img);
      if (ticket !== token) return;
      detectModel = m;
      trackLoop(token);
    } catch (e) {
      if (ticket === token) {
        badTracking = true;
        auto = false;
        if (!stage.classList.contains('fitting'))
          msg('Takip açılamadı · Elle hizala');
        bar();
        render();
      }
    }
  } else if (!ar()) msg('Ürünün geleceği yere dokun');
  bar();
  render();
}

function setWear(c) {
  const watch = kind === 'watch';
  const prev = items.find((o) => watch || o.lower === lower);
  const obj = watch ? clock(c, '#302e2a', true) : garment(lower, c);
  if (prev) {
    scene.remove(prev.root);
    dispose(prev.root);
    items.splice(items.indexOf(prev), 1);
  }
  const o = base(obj, watch ? 'saat' : lower ? 'pantolon' : 'tisort');
  o.lower = lower;
  o.lined = true;
  o.dx = o.dy = 0;
  o.size = watch ? [4.2, 4.2, 0] : lower ? [40, 105, 0] : [55, 70, 0];
  o.factor = 1;
  if (prev)
    for (let key of [
      'correction',
      'lockWidth',
      'factor',
      'yaw',
      'roll',
      'pitch',
      'lastWatch',
      'manual',
      'basis',
      'lastPose',
      'reference',
      'lined',
      'dx',
      'dy',
    ])
      o[key] = prev[key];
  if (!prev) offsetX = offsetY = 0;
  items.push(o);
  sel = o;
  tool = '';
  bar();
  render();
}
function choosePart(pants) {
  intro = false;
  if (kind !== 'shirt') return;
  sel.dx = offsetX;
  sel.dy = offsetY;
  lower = pants;
  let target = items.find((x) => x.lower === lower);
  if (!target) setWear();
  else {
    sel = target;
    offsetX = target.dx;
    offsetY = target.dy;
  }
  sel.hidden = false;
  tool = '';
  bar();
  render();
  msg(
    lower
      ? 'Bel, diz ve ayak bileklerini hizala'
      : 'Omuz, bel, boyun ve çeneyi hizala',
  );
}
function startFitting(watch) {
  if (photo.hidden && (live.hidden || live.readyState < 2))
    return toast('Kamera hazır olduğunda tekrar dene.');
  intro = false;
  fitWasPlaying = !live.hidden && !live.paused;
  if (fitWasPlaying) live.pause();
  savedVisibility = sel.hidden;
  sel.hidden = false;
  tool = watch ? 'fitWrist' : 'fitBody';
  stage.classList.add('fitting');
  points = [];
  mark = null;
  editPoint = -1;
  if (watch) msg('1 / 2 · Bileğinin ekranda soldaki kenarına dokun');
  else bodyHint();
  bar();
  render();
}
function bodyHint() {
  msg(
    points.length === 6
      ? 'Noktaları sürükleyerek düzelt, sonra uygula'
      : points.length +
          1 +
          ' / 6 · ' +
          prompts[+lower][points.length] +
          ' dokun',
  );
}
function finishFitting() {
  stage.classList.remove('fitting');
  tool = '';
  points = [];
  mark = null;
  editPoint = -1;
  if (fitWasPlaying && !live.hidden)
    live
      .play()
      .catch(() => toast('Kamerayı tekrar başlatmak için Kamera’ya dokun.'));
  fitWasPlaying = false;
}
function bodyGuide() {
  const pos = points.slice();
  if (editPoint === pos.length && mark) pos.push(mark);
  gc.save();
  gc.strokeStyle = '#ff733a';
  gc.lineWidth = 2;
  gc.setLineDash([6, 4]);
  for (let [i, j] of lower
    ? [
        [0, 1],
        [0, 2],
        [1, 3],
        [2, 4],
        [3, 5],
      ]
    : [
        [0, 1],
        [0, 2],
        [1, 3],
        [2, 3],
        [4, 5],
      ]) {
    if (!pos[j]) continue;
    gc.beginPath();
    gc.moveTo(pos[i].x, pos[i].y);
    gc.lineTo(pos[j].x, pos[j].y);
    gc.stroke();
  }
  gc.setLineDash([]);
  pos.forEach(({ x, y }, i) => {
    gc.beginPath();
    gc.arc(x, y, i === editPoint ? 15 : 11, 0, 7);
    gc.fillStyle = i === editPoint ? '#16362b' : '#e44b13';
    gc.fill();
    gc.lineWidth = 2;
    gc.strokeStyle = 'white';
    gc.stroke();
    gc.font = 'bold 13px sans-serif';
    gc.fillStyle = 'white';
    gc.textAlign = 'center';
    gc.fillText(i + 1, x, y + 4.5);
  });
  gc.restore();
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function wristPosition(o) {
  const fallback = {
    x: W / 2,
    y: H * 0.45,
    w: W * 0.31,
    h: W * 0.31,
    angle: 0,
    tilt: 0,
  };
  let current = auto ? sample : holding;
  if (!current) return o.lastWatch || holding || fallback;
  let { x, y, w, angle, tilt } = current;
  if (auto && o.correction) {
    let q = o.correction;
    x += w * (q.x * Math.cos(angle) - q.y * Math.sin(angle));
    y += w * (q.x * Math.sin(angle) + q.y * Math.cos(angle));
    angle += q.turn;
    tilt -= q.bias;
  }
  if (
    ![x, y, w, angle, tilt].every(Number.isFinite) ||
    x < 0 ||
    x > W ||
    y < 0 ||
    y > H
  )
    return o.lastWatch || fallback;
  return (o.lastWatch = { x, y, w, h: w, angle, tilt });
}
function trackLoop(token) {
  if (ticket !== token) return;
  requestAnimationFrame(() => trackLoop(token));
  if (
    document.hidden ||
    tool === 'fitWrist' ||
    tool === 'fitBody' ||
    !auto ||
    !detectModel ||
    performance.now() - lastDetection < 64 ||
    (!photo.hidden && lastTime === -2) ||
    (photo.hidden && (live.readyState < 2 || lastTime === live.currentTime))
  )
    return;
  lastDetection = performance.now();
  lastTime = photo.hidden ? live.currentTime : -2;
  try {
    let next = detect(
      detectModel,
      kind,
      photo.hidden ? live : photo,
      W,
      H,
      front,
      !photo.hidden,
    );
    if (kind === 'watch') {
      wrists = next || [];
      let anchor = sample || sel.lastWatch;
      let candidates = sel.correction?.hand
        ? wrists.filter((p) => p.hand === sel.correction.hand)
        : wrists.slice();
      if (anchor) candidates.sort((a, b) => gap(a, anchor) - gap(b, anchor));
      next = candidates[0];
      if (
        sel.correction &&
        sample &&
        next &&
        gap(next, sample) > Math.max(100, sample.w * 3.5)
      )
        next = null;
    }
    if (next) {
      if (sample && lastDetection - lastSeen < 370) {
        for (let key of Object.keys(next)) {
          if (typeof next[key] !== 'number') continue;
          let delta = next[key] - sample[key];
          if (['angle', 'tilt'].includes(key))
            delta = Math.atan2(Math.sin(delta), Math.cos(delta));
          let size = key === 'w' || key === 'h';
          let dead = size
            ? Math.max(0.6, sample[key] * 0.025)
            : key === 'x' || key === 'y'
              ? 1
              : 0.018;
          next[key] =
            sample[key] +
            (Math.abs(delta) < dead
              ? 0
              : delta * (size ? 0.2 : Math.abs(delta) > 12 ? 0.82 : 0.42));
        }
      }
      sample = next;
      lastSeen = lastDetection;
      msg(
        intro
          ? 'Nereden başlamak istersin?'
          : kind === 'shirt'
            ? sel.manual && !sel.basis
              ? 'Elle hizalı · Takip için yeniden hizala'
              : !landmarks(sample, lower)
                ? 'Noktalarla hizala'
                : !sel.manual
                  ? 'Noktalarla hizala veya otomatik dene'
                  : ''
            : '',
      );
    } else if (!photo.hidden || lastDetection - lastSeen > 300) {
      sample = null;
      msg(
        intro
          ? 'Nereden başlamak istersin?'
          : kind === 'watch'
            ? sel.correction
              ? 'Takip kesildi · Son konum korunuyor'
              : 'Elini göster veya Bileğe oturt’a dokun'
            : sel.manual
              ? 'Takip yok · Elle hizalama korunuyor'
              : lower
                ? 'Bel ve bacaklarını göster veya noktalarla hizala'
                : 'Omuz ve belini göster veya noktalarla hizala',
      );
      if (!photo.hidden) {
        auto = false;
        msg('Takip noktası bulunamadı · Elle hizala');
        bar();
      }
    }
    render();
  } catch (e) {
    badTracking = true;
    auto = false;
    msg('Elle hizala');
    bar();
    render();
  }
}
const V = T.Vector3;
function base(obj, key) {
  let root = new T.Group(),
    pivot = new T.Group(),
    size = new T.Box3().setFromObject(obj, true),
    v = size.getSize(new V()),
    c = size.getCenter(new V());
  if (![v.x, v.y, v.z].every(Number.isFinite) || v.x <= 0 || v.y <= 0)
    throw Error('Modelin boyutları okunamadı.');
  const nat = [v.x * 100, v.y * 100, v.z * 100];
  if (!wear()) obj.position.sub(new V(c.x, size.min.y, c.z));
  let holder = new T.Group();
  holder.add(obj);
  pivot.add(holder);
  root.add(pivot);
  scene.add(root);
  let wall = surface === 'wall',
    sh = shadow(!wall);
  if (!wear()) root.add(sh);
  return {
    key,
    root,
    pivot,
    holder,
    obj,
    sh,
    wall,
    nat,
    size: nat.slice(),
    yaw: 0,
    roll: 0,
    pitch: 0,
    opacity: 0.5,
    bright: 1,
    anchor: null,
    id: 0,
  };
}
function appearance(o) {
  o.obj.traverse((x) => {
    for (let m of [x.material].flat())
      if (m?.color) {
        if (!m.userData.yeriBase?.isColor)
          m.userData.yeriBase = m.color.clone();
        m.color
          .copy(m.userData.yeriBase)
          .multiplyScalar(o.bright * (ar() ? ambient : 1));
      }
  });
}
function transform(o) {
  let {
    root,
    pivot,
    holder,
    sh,
    wall,
    size: [w, h, d],
    nat,
  } = o;

  if (wear()) {
    root.visible = !intro && !o.hidden && (o === sel || combined);
    if (!root.visible) return;
    if (kind === 'shirt') {
      dress(
        o,
        auto ? sample : holding,
        W,
        H,
        o === sel ? offsetX : o.dx,
        o === sel ? offsetY : o.dy,
        profile,
      );
      for (const [i, m] of o.obj.children.entries())
        m.material.opacity = tool === 'fitBody' ? (i ? 0 : 0.22) : 1;
      return;
    }
    const pose = wristPosition(o);
    let { x, y, angle, tilt, w: width } = pose;
    const fitting = tool === 'fitWrist';
    if (fitting && points[0] && mark) {
      const a = points[0],
        span = Math.hypot(mark.x - a.x, mark.y - a.y);
      if (span > 12) {
        x = (mark.x + a.x) / 2;
        y = (mark.y + a.y) / 2;
        angle = Math.atan2(mark.y - a.y, mark.x - a.x);
        tilt = 0;
      }
    }
    root.position.set(x + offsetX - W / 2, H / 2 - y - offsetY, 0);
    pivot.rotation.set(
      o.pitch * rad,
      tilt + o.yaw * rad,
      -angle - o.roll * rad,
      'ZXY',
    );
    let scale =
      (o.lockWidth || width) * (w / 4.2) * (17 / profile.wrist) * o.factor;
    if (fitting && points[0] && mark) {
      const span = Math.hypot(mark.x - points[0].x, mark.y - points[0].y);
      if (span > 12) scale = span / 1.6;
    }
    holder.scale.setScalar(scale);
    return;
  }
  if (tool === 'corners' && o === sel) {
    root.visible = false;
    return;
  }
  if (o.patch) {
    pivot.position.set(0, 0, 0);
    o.contactKey = null;
    root.visible = !ar() || !!(o.anchor && okAR);
    if (ar() && o.anchor) root.position.setFromMatrixPosition(o.anchor);
    if (!ar()) root.position.copy(o.patch.org);
    root.scale.setScalar(1);
    if (ar() && o.patch.frame) {
      root.position.add(o.patch.frame.delta);
      root.quaternion.copy(o.patch.frame.q);
      offset(o);
      pivot.rotation.set(o.pitch * rad, o.yaw * rad, -o.roll * rad, 'YXZ');
    } else {
      root.rotation.set(0, 0, 0);
      pivot.rotation.set(0, 0, 0);
    }
    holder.scale.setScalar(1);
    holder.position.set(0, 0, 0);
    sh.visible = false;
    appearance(o);
    return;
  }
  if (ar()) {
    if (o.floating) {
      if (tool === 'scan') {
        root.visible = false;
        return;
      }
      centerPreview(o);
      if (zone.active) {
        let spot = okAR && zone.target();
        if (!spot) {
          root.visible = false;
          return;
        }
        o.anchor.setPosition(spot);
        if (o.wall) o.forward = zone.normal(cam.position);
      }
    }
    if (!o.anchor || (!okAR && !o.floating)) {
      root.visible = false;
      return;
    }
    root.visible = true;
    root.position.setFromMatrixPosition(o.anchor);
    let z =
      wall && o.plane && !o.floating
        ? new V().setFromMatrixColumn(o.anchor, 1)
        : o.forward;
    if (!z || Math.abs(z.y) > 0.95 || z.lengthSq() < 1e-8)
      z = o.forward || new V(0, 0, 1);
    if (wall && o.plane && !o.floating) z = z.clone().setY(0).normalize();
    let right = new V().crossVectors(new V(0, 1, 0), z).normalize(),
      up = new V().crossVectors(z, right).normalize();
    if (o.orientation && !o.floating) root.quaternion.copy(o.orientation);
    else {
      root.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(right, up, z),
      );
      if (!o.floating) o.orientation = root.quaternion.clone();
    }
    if (!o.floating) offset(o);
    root.scale.setScalar(1);
  } else if (demo()) {
    if (!o.place) {
      root.visible = false;
      return;
    }
    root.visible = true;
    root.position.copy(o.place.pt);
    root.rotation.set(0, o.facing, 0);
    offset(o);
    root.scale.setScalar(1);
  } else {
    root.position.set(o.x - W / 2, H / 2 - o.y, 0);
    root.scale.setScalar(ppm);
    root.rotation.set(wall ? 0 : 0.185, 0, 0);
  }
  holder.scale.set(w / nat[0], h / nat[1], nat[2] > 0.001 ? d / nat[2] : 1);
  pivot.rotation.set(o.pitch * rad, o.yaw * rad, -o.roll * rad, 'YXZ');
  holder.position.set(0, wall ? -h / 200 : 0, wall ? d / 200 + 0.003 : 0);
  seat(o, demo() || (ar() && (!o.floating || zone.active)));
  sh.material.opacity = o.opacity;
  sh.scale.set(w * 0.0165, (wall ? h : Math.max(w * 0.34, d)) * 0.016, 1);
  sh.position.set(w * 0.00065, wall ? -h * 0.0006 : 0.0005, wall ? 0.001 : 0);
  appearance(o);
}
function render() {
  if (!kind || !cam) return;
  for (let o of items) transform(o);
  renderer.render(scene, cam);
  if (ar()) drawAR();
}
let occluder,
  depthTick = 0,
  useDepth = false,
  measureA = 0,
  measureB = 0,
  spanCM = 0;
function applyDepth(raw) {
  if (!occluder) {
    const tex = new T.DataTexture(
      new Uint8Array(80 * 144 * 2),
      80,
      144,
      T.RGFormat,
      T.UnsignedByteType,
    );
    let mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { realDepth: { value: tex } },
        colorWrite: false,
        depthWrite: true,
        depthTest: true,
        vertexShader:
          'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          'uniform sampler2D realDepth; varying vec2 st;void main(){vec2 c=texture2D(realDepth,st).rg;float z=dot(c,vec2(255.,65280.))*.001;if(z<.15||z>10.)discard;z+=max(.055,z*.045);gl_FragDepth=80./(80.-.025)*(1.-.025/z);gl_FragColor=vec4(0.);}',
      }),
    );
    mesh.renderOrder = -200;
    mesh.frustumCulled = false;
    scene.add(mesh);
    occluder = mesh;
  }
  if (raw) {
    let str = atob(raw),
      tex = occluder.material.uniforms.realDepth.value;
    for (let i = 0; i < str.length; i++) tex.image.data[i] = str.charCodeAt(i);
    tex.needsUpdate = true;
    depthTick = performance.now();
  }
  occluder.visible =
    useDepth && !!depthTick && performance.now() - depthTick < 350;
}
let cornerIds = [],
  cornerPts = [],
  cornerWorld = [],
  cornerApprox = false;
function startCorners() {
  cornerIds = [];
  cornerPts = [];
  cornerWorld = [];
  cornerApprox = false;
  mark = null;
  tool = 'corners';
  bar();
  render();
  cornerHint();
}
function cornerHint() {
  let order = ['sol üst', 'sağ üst', 'sağ alt', 'sol alt'];
  msg(
    cornerPts.length === 4
      ? cornerApprox
        ? 'Tahmini konum · Alanı kontrol et'
        : 'Alanı kontrol et'
      : cornerPts.length +
          1 +
          '/4 · ' +
          order[cornerPts.length] +
          ' köşeye dokun',
  );
}
function undoCorner() {
  if (pinId) return;
  if (cornerIds.length) native.remove(cornerIds.pop());
  cornerPts.pop();
  cornerWorld.pop();
  mark = null;
  bar();
  render();
  cornerHint();
}
function cornerClean() {
  gc.clearRect(0, 0, guide.width, guide.height);
  for (let id of cornerIds) native?.remove(id);
  cornerIds = [];
  cornerPts = [];
  cornerWorld = [];
  mark = null;
  pinId = 0;
}
function cornerGuide() {
  gc.clearRect(0, 0, W, H);
  if (cornerPts.some((p) => !p)) return;
  gc.save();
  if (cornerPts.length > 2) outline(cornerPts, '#ff8c5b', '#ff613335');
  gc.strokeStyle = '#ff7944';
  gc.lineWidth = 3;
  gc.beginPath();
  cornerPts.forEach((p) => gc.lineTo(p.x, p.y));
  gc.stroke();
  if (cornerPts.length < 4 && cornerPts.length > 0 && mark) {
    gc.setLineDash([4, 5]);
    gc.lineTo(mark.x, mark.y);
    gc.stroke();
    gc.setLineDash([]);
  }
  gc.font = 'bold 14px sans-serif';
  gc.textAlign = 'center';
  cornerPts.forEach((p, i) => {
    gc.fillStyle = '#f05622';
    gc.strokeStyle = '#fff';
    gc.lineWidth = 2;
    gc.beginPath();
    gc.arc(p.x, p.y, 12, 0, 7);
    gc.fill();
    gc.stroke();
    gc.fillStyle = 'white';
    gc.fillText(i + 1, p.x, p.y + 5);
  });
  gc.restore();
}
function applyCorners() {
  if (cornerPts.length !== 4 || cornerPts.some((p) => !p))
    return toast('Dört köşeyi kadraja al.');
  const turn = cornerPts.map((a, i) => {
    let b = cornerPts[(i + 1) % 4],
      c = cornerPts[(i + 2) % 4];
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  });
  if (turn.some((d) => d < 30))
    return toast('Köşeleri sol üstten başlayarak saat yönünde seç.');
  const p = ar()
    ? cornerWorld.map((x) => x.clone())
    : cornerPts.map((q) => new V(q.x - W / 2, H / 2 - q.y, 0));
  if (p.length !== 4 || p.some((q) => !q))
    return toast('Dört noktanın takibi gerekli.');
  const org = p[0].clone();
  if (ar()) {
    if (sel.id) native.remove(sel.id);
    sel.id = cornerIds.shift();
    sel.fixed = org.clone();
    sel.anchor = new T.Matrix4().makeTranslation(...org.toArray());
    sel.floating = false;
    sel.approx = cornerApprox;
  }
  const g = new T.PlaneGeometry(1, 1, 24, 24),
    pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = (i % 25) / 24,
      v = Math.floor(i / 25) / 24;
    let pt = p[0]
      .clone()
      .lerp(p[1], u)
      .lerp(p[3].clone().lerp(p[2], u), v)
      .sub(org);
    pos.setXYZ(i, pt.x, pt.y, pt.z);
  }
  const mesh = sel.obj.children[0];
  sel.patch = {
    original: mesh.geometry,
    org,
    geometry: g,
    frame: ar() ? patchBasis(g, p) : null,
  };
  zeroPosition(sel);
  sel.yaw = sel.pitch = sel.roll = 0;
  mesh.geometry = g;
  mesh.position.set(0, 0, 0);
  sel.obj.position.set(0, 0, 0);
  cornerClean();
  tool = '';
  msg('');
  bar();
  render();
}
function unpatch(o) {
  if (!o?.patch) return;
  let mesh = o.obj.children[0];
  mesh.geometry.dispose();
  mesh.geometry = o.patch.original;
  mesh.position.y = 0.5;
  o.patch = null;
  o.sh.visible = true;
  o.holder.position.set(0, 0, 0);
  o.x = W / 2;
  o.y = H / 2;
}

let free = false,
  manualCM = 65,
  pinId = 0,
  lockTime = 0,
  lastPick = null,
  measuring = false,
  estimate = false,
  mark = null,
  lastCamera = null,
  lastRot = null,
  holding = null,
  firstSeen = 0;
const zone = surfaces({
  notify: toast,
  drawOutline: outline,
  clip: clipPlane,
  project,
});
fine.bind(panel, () => (tool === 'precision' ? sel : null), render);
function pick(id, p) {
  if (!okAR)
    return toast('Kamera takibi hazır olana kadar telefonu yavaşça gezdir.');
  if (pinId && performance.now() - lockTime < 1600) return;
  pinId = id;
  lockTime = performance.now();
  lastPick = p;
  if (free) native.manual(id, p.x / W, p.y / H, manualCM / 100);
  else
    native.hit(
      id,
      p.x / W,
      p.y / H,
      sel?.floating ? sel.wall : surface === 'wall',
    );
}
function project(a) {
  const v = new V().fromArray(a).project(cam);
  if (v.z > 1 || v.z < -1 || !isFinite(v.x + v.y)) return null;
  return { x: ((v.x + 1) * W) / 2, y: ((1 - v.y) * H) / 2 };
}
function outline(pts, color, fill) {
  if (!pts.length || pts.some((p) => !p)) return;
  gc.beginPath();
  pts.forEach((p) => gc.lineTo(p.x, p.y));
  gc.closePath();
  gc.fillStyle = fill;
  gc.fill();
  gc.lineWidth = 1.5;
  gc.strokeStyle = color;
  gc.stroke();
}
function edge(a, b, label = '', dotted = false) {
  if (!a || !b) return;
  gc.save();
  gc.lineCap = 'round';
  gc.beginPath();
  gc.moveTo(a.x, a.y);
  gc.lineTo(b.x, b.y);
  if (dotted) gc.setLineDash([8, 6]);
  gc.strokeStyle = '#15171396';
  gc.lineWidth = 6;
  gc.stroke();
  gc.lineWidth = 3;
  gc.strokeStyle = '#ff7c39';
  gc.stroke();
  gc.setLineDash([]);
  for (let [p, k] of [
    [a, 'A'],
    [b, dotted ? '' : 'B'],
  ]) {
    gc.font = 'bold 12px sans-serif';
    gc.textAlign = 'center';
    gc.fillStyle = '#f45a1d';
    gc.strokeStyle = '#fff';
    gc.lineWidth = 2;
    gc.beginPath();
    gc.arc(p.x, p.y, k ? 11 : 6, 0, 7);
    gc.fill();
    gc.stroke();
    gc.fillStyle = '#fff';
    gc.fillText(k, p.x, p.y + 4);
  }
  if (label) {
    let x = clamp((a.x + b.x) / 2, 74, W - 74),
      y = clamp((a.y + b.y) / 2 - 34, 112, H - 180);
    gc.fillStyle = '#141715ed';
    gc.beginPath();
    gc.roundRect(x - 70, y - 15, 140, 30, 14);
    gc.fill();
    gc.font = 'bold 14px sans-serif';
    gc.fillStyle = '#fff';
    gc.fillText(label, x, y + 5);
  }
  gc.restore();
}
function clipPlane(poly) {
  // Clip against the near plane, then draw the visible part of the AR hull.
  const ps = poly.map((a) =>
      new V().fromArray(a).applyMatrix4(cam.matrixWorldInverse),
    ),
    result = [];
  const add = (v) => {
    const r = v.clone().applyMatrix4(cam.projectionMatrix);
    result.push({ x: ((1 + r.x) * W) / 2, y: ((1 - r.y) * H) / 2 });
  };
  ps.forEach((v, i) => {
    let b = ps[(i + 1) % ps.length];
    if (v.z <= -0.04) add(v);
    if (v.z <= -0.04 !== b.z <= -0.04)
      add(v.clone().lerp(b, (-0.04 - v.z) / (b.z - v.z)));
  });
  return result;
}
function drawAR() {
  if (!ar()) return;
  if (tool === 'corners') {
    cornerGuide();
    return;
  }
  gc.clearRect(0, 0, W, H);
  if (tool === 'scan') {
    if (okAR) zone.render(gc, true);
    return;
  }
  if (zone.active && okAR && (sel?.floating || !sel)) zone.render(gc, false);
  let mid = { x: W / 2, y: H / 2 };
  if (tool === 'measure') {
    let [a, b] = points;
    if (!a && lastPick && pinId === measureA) a = lastPick;
    if (a)
      edge(
        a,
        b || mark || mid,
        b ? (estimate ? 'Tahmini ' : '≈ ') + spanCM + ' cm' : '',
        !b,
      );
    if (!a && points.length) msg('Başlangıç noktasına geri dön');
    return;
  }
  if (sel?.floating || !sel) {
    let p = mid;
    if (sel?.floating && sel.root.visible) {
      let q = new V().setFromMatrixPosition(sel.root.matrixWorld);
      p = project(q.toArray()) || mid;
    }
    gc.save();
    gc.lineWidth = 2;
    gc.strokeStyle = '#fff';
    gc.shadowColor = '#101611';
    gc.shadowBlur = 4;
    gc.beginPath();
    gc.arc(p.x, p.y, 12, 0, 7);
    gc.stroke();
    gc.fillStyle = okAR ? '#fb6929' : '#fff';
    gc.beginPath();
    gc.arc(p.x, p.y, 4, 0, 7);
    gc.fill();
    gc.restore();
  }
}
function syncFlags() {
  if (ar()) native?.options?.(tool === 'scan' || zone.active, useDepth);
}
function centerPreview(o) {
  const P = cam.projectionMatrix.elements;
  if (!firstSeen) {
    o.root.visible = false;
    return;
  }
  let z = free
    ? manualCM / 100
    : Math.max(0.23, (P[0] * o.baseSize[0]) / 116, (P[5] * o.baseSize[1]) / 75);
  if (!isFinite(z) || z <= 0) z = 0.75;
  const lift = o.wall ? 0 : o.size[1] / 200;
  // The crosshair is the contact point. Keep the centre at the optical axis.
  const v = new V().setFromMatrixPosition(cam.matrix);
  const forward = new V(0, 0, 1).applyQuaternion(cam.quaternion);
  forward.y = 0;
  if (forward.lengthSq() < 1e-6) forward.set(0, 0, 1);
  forward.normalize();
  o.forward = forward;
  let step = new V().unproject(cam).sub(v).normalize();
  let origin = v.addScaledVector(step, z).add(new V(0, -lift, 0));
  o.anchor = new T.Matrix4().makeTranslation(origin.x, origin.y, origin.z);
}
window.frameAR = (
  ok,
  P,
  VW,
  anchors,
  hit,
  intensity,
  depth,
  source = 1,
  planes = [],
) => {
  if (!ar()) return;
  firstSeen = performance.now();
  if (useDepth || occluder) applyDepth(useDepth ? depth : null);
  okAR = ok;
  ambient = clamp(ambient * 0.93 + intensity * 0.07, 0.6, 1.18);
  cam.projectionMatrix.fromArray(P);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const raw = new T.Matrix4().fromArray(VW).invert();
  let pos = new V().setFromMatrixPosition(raw),
    rot = new T.Quaternion().setFromRotationMatrix(raw);
  if (!lastCamera || !ok) {
    lastCamera = pos;
    lastRot = rot;
  } else {
    let ds = lastCamera.distanceTo(pos),
      da = lastRot.angleTo(rot);
    if (ds > 0.0012) lastCamera.lerp(pos, ds > 0.015 ? 0.96 : 0.36);
    if (da > 0.00075) lastRot.slerp(rot, da > 0.009 ? 0.98 : 0.55);
  }
  cam.matrix.compose(lastCamera, lastRot, new V(1, 1, 1));
  cam.matrix.decompose(cam.position, cam.quaternion, cam.scale);
  cam.matrixWorldNeedsUpdate = true;
  cam.updateMatrixWorld(true);
  if (zone.active || tool === 'scan') zone.update(planes, cam, W, H);
  if (pinId && performance.now() - lockTime > 2300 && !hit) pinId = 0;
  if (hit && Math.abs(hit) === pinId) {
    pinId = 0;
    if (hit < 0) {
      lastPick = null;
      if (zone.active) toast('Seçilen yüzey doğrulanamadı. Alanı tekrar tara.');
      else if (!free && ok) {
        free = true;
        bar();
        toast('Nokta algılanmadı. Uzaklığı ayarla ve yeniden seç.', 3800);
      } else
        toast('Takip zayıf. Telefonu yavaşça hareket ettirip tekrar dene.');
    } else if (tool === 'corners') {
      cornerIds.push(hit);
      cornerApprox = cornerApprox || source === 4 || source === 3;
      mark = null;
      bar();
    } else if (tool === 'measure') {
      estimate = estimate || source === 4 || source === 3;
      mark = null;
    } else {
      let o = items.find((x) => x.id === hit);
      if (o) {
        zone.clear();
        o.floating = false;
        o.orientation = null;
        o.plane = source === 1;
        o.anchor = null;
        o.approx = source === 4;
        o.fixed = null;
        tool = '';
        bar();
        toast(
          o.approx
            ? 'Elle seçilen uzaklıkta sabitlendi'
            : 'Sabitlendi · Küçük düzeltmeler için İnce ayar',
          1800,
        );
      }
    }
  }
  for (let o of items) {
    if (o.floating) continue;
    let a = anchors[o.id];
    if (!a) {
      o.anchor = null;
      continue;
    }
    const at = new V().fromArray(a, 12);
    if (!o.fixed || at.distanceTo(o.fixed) > 0.06) o.fixed = at;
    else if (o.fixed.distanceTo(at) > 0.003) o.fixed.lerp(at, 0.22);
    o.anchor = new T.Matrix4().fromArray(a).setPosition(o.fixed);
    if (!o.forward) {
      o.forward = cam.position.clone().sub(o.fixed);
      o.forward.y = 0;
      o.forward.normalize();
    }
  }
  if (tool === 'corners') {
    cornerWorld = cornerIds.map((id) =>
      ok && anchors[id] ? new V().fromArray(anchors[id], 12) : null,
    );
    cornerPts = cornerWorld.map((v) => (v ? project(v.toArray()) : null));
    if (hit > 0) bar();
    if (cornerPts.some((p) => !p)) msg('Noktalar kadraja girene kadar bekle');
    else cornerHint();
    render();
    return;
  }
  if (tool === 'measure') {
    const A = anchors[measureA],
      B = anchors[measureB];
    points = A && ok ? [project(A.slice(12, 15))] : [];
    if (A && B && ok) {
      const length =
        new V().fromArray(A, 12).distanceTo(new V().fromArray(B, 12)) * 100;
      spanCM = rnd(length);
      points.push(project(B.slice(12, 15)));
      if (!measuring) {
        measuring = true;
        bar();
      }
      msg(
        points.every(Boolean)
          ? 'Çizgiyi kontrol et · B noktasını değiştirebilirsin'
          : 'İki noktayı da kadraja al',
      );
    } else
      msg(
        !ok ? 'Takip aranıyor' : A ? 'B noktasına dokun' : 'A noktasına dokun',
      );
  } else if (!ok) msg('Takip aranıyor · Telefonu yavaşça gezdir');
  else if (tool === 'scan' || (zone.active && sel?.floating))
    msg(zone.status());
  else if (sel?.floating)
    msg(
      free
        ? 'Elle uzaklık · Turuncu noktaya sabitle'
        : 'Önizleme · Turuncu nokta yerleşim yeri',
    );
  else if (!items.length) msg('Ürün seç veya iki nokta arasını ölç');
  else if (!sel?.anchor) msg('Konum aranıyor · Sabitlediğin alana dön');
  else msg('');
  if (shade.hidden || hit || tool === 'measure') render();
};
function endMeasure() {
  measuring = estimate = false;
  pinId = 0;
  mark = lastPick = null;
  if (measureA) native?.remove(measureA);
  if (measureB) native?.remove(measureB);
  measureA = measureB = 0;
  tool = '';
  points = [];
  msg('');
}
function guides() {
  if (tool === 'corners') {
    cornerGuide();
    return;
  }
  if (ar()) {
    drawAR();
    return;
  }
  gc.clearRect(0, 0, W, H);
  gc.strokeStyle = '#fff';
  gc.fillStyle = '#f35b27';
  gc.lineWidth = 2;
  if (tool === 'fitBody') return bodyGuide();
  if (tool === 'fitWrist') {
    if (points[0]) edge(points[0], mark || points[0], '', true);
    return;
  }
  if (tool === 'scale') {
    gc.beginPath();
    for (let p of points) gc.lineTo(p.x, p.y);
    gc.stroke();
    for (let p of points) {
      gc.beginPath();
      gc.arc(p.x, p.y, 7, 0, Math.PI * 2);
      gc.fill();
      gc.stroke();
    }
  } else if (!demo() && !wear() && (!items.length || tool === 'add')) {
    gc.strokeStyle = '#fff';
    gc.shadowColor = '#0008';
    gc.shadowBlur = 5;
    gc.beginPath();
    gc.arc(W / 2, H / 2, 18, 0, Math.PI * 2);
    gc.stroke();
    gc.beginPath();
    gc.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
    gc.fill();
    gc.shadowBlur = 0;
  }
}
function bar() {
  if (!kind) return;
  let content = '',
    m = ar()
      ? 'Canlı AR'
      : kind === 'photo'
        ? 'Fotoğraf'
        : kind === 'camera'
          ? 'Canlı · 2B'
          : kind === 'watch'
            ? 'Saat'
            : intro
              ? 'Giyim'
              : lower
                ? 'Alt giyim'
                : 'Üst giyim';
  tx('mode', demo() ? '12 m² · 3 × 4 × 3 m' : m);
  const B = (a, t, i) => btn(a, t, i, tool === a ? 'accent' : '');
  syncFlags();
  const distanceUI = () =>
    '<div class="tools">' +
    row(
      btn('toggleFree', free ? 'Elle uzaklık' : 'Otomatik', 'focus', 'on') +
        btn('floor', surface === 'floor' ? '✓ Yatay' : 'Yatay') +
        btn('wall', surface === 'wall' ? '✓ Dikey' : 'Dikey'),
    ) +
    (free
      ? slider(
          'rangeCM',
          'Mesafe <b id="cmOut">' + manualCM + '</b> cm',
          manualCM,
          12,
          500,
        )
      : '') +
    '</div>';
  if (tool === 'precision' && sel) content = fine.html(sel);
  else if (demo() && (!sel || tool === 'add' || tool === 'move')) {
    content =
      roomUI(B) + (sel ? btn('cancel', 'Vazgeç', 'x', 'secondary') : '');
  } else if (tool === 'corners') {
    content =
      (ar() && cornerPts.length < 4 ? distanceUI() : '') +
      '<div class="bar">' +
      B('cancel', 'Vazgeç', 'x') +
      B('undoCorner', 'Geri al', 'undo-2') +
      (cornerPts.length === 4
        ? B('applyCorners', 'Alanı uygula', 'check')
        : '') +
      '</div>';
  } else if (tool === 'fitWrist' || tool === 'fitBody') {
    content =
      '<div class="bar">' +
      B('cancel', 'Vazgeç', 'x') +
      B('undoFit', 'Geri al', 'undo-2') +
      (points.length === 6
        ? btn('applyBody', 'Uygula', 'check', 'accent')
        : '') +
      '</div>';
  } else if (tool === 'scan') {
    content = zone.ui(btn, yes, sel?.floating);
  } else if (tool === 'measure') {
    content =
      distanceUI() +
      pair(
        btn('cancel', 'Kapat', 'x', 'secondary') +
          (measuring
            ? yes('measured', 'Tamam', 'check')
            : btn('remeasure', 'Baştan', 'undo-2', 'primary')),
      );
  } else if (sel?.patch && tool !== 'scan') {
    content =
      '<div class="bar">' +
      B('add', 'Ekle', 'plus') +
      (ar() ? B('precision', 'İnce ayar', 'sliders-horizontal') : '') +
      B('unlock', 'Çöz', 'move') +
      B('remove', 'Sil', 'trash-2') +
      '</div>';
    if (items.length > 1)
      content =
        '<div class="strip" style="justify-content:flex-start">' +
        items
          .map((o, i) =>
            btn(
              'select' + i,
              i + 1 + ' · ' + names[o.key],
              '',
              o === sel ? 'on' : '',
            ),
          )
          .join('') +
        '</div>' +
        content;
  } else if (ar() && !sel) {
    content =
      distanceUI() +
      yes('choose', 'Ürün seç', 'plus') +
      '<div class="bar">' +
      B('scan', 'Alanı tara', 'scan') +
      B('measure', 'Aralık ölç', 'scan-line') +
      B('room', 'Oda', 'ruler') +
      B('recover', 'Kamera', 'refresh-cw') +
      '</div>';
  } else if (tool === 'scale') {
    content = btn('cancel', 'İptal', 'x', 'secondary');
  } else if (!sel || tool === 'add') {
    content =
      '<div class="strip">' +
      btn('floor', 'Masa / Zemin', 'layers', surface === 'floor' ? 'on' : '') +
      btn('wall', 'Duvar', 'panel-top', surface === 'wall' ? 'on' : '') +
      '</div>';
    content +=
      '<div class="bar">' +
      B('room', 'Oda', 'ruler') +
      (ar()
        ? B('measure', 'Aralık ölç', 'scan-line') +
          B('flat', '2B kamera', 'camera')
        : B('scale', 'Ölçek', 'scan-line')) +
      (sel ? B('cancel', 'Vazgeç', 'x') : B('here', 'Merkeze ekle', 'plus')) +
      '</div>';
  } else {
    if (!wear() && items.length > 1 && !sel?.floating && tool !== 'adjust')
      content +=
        '<div class="strip" style="justify-content:flex-start">' +
        items
          .map((o, i) =>
            btn(
              'select' + i,
              i + 1 + ' · ' + names[o.key],
              '',
              o === sel ? 'on' : '',
            ),
          )
          .join('') +
        '</div>';
    if (demo() && tool !== 'adjust') {
      content +=
        '<div class="strip locked">' +
        btn('precision', 'İnce ayar', '', 'launchFine') +
        btn('relocate', 'Taşı', 'move') +
        btn('views', 'Bakış', 'scan') +
        btn('forward', 'İleri') +
        btn('backward', 'Geri') +
        '</div>';
    }
    if (ar() && tool !== 'adjust') {
      if (sel.floating)
        content +=
          (zone.active
            ? '<div class="strip zone">' +
              btn('zoneFollow', 'Merkeze al') +
              btn('zoneClear', 'Serbest') +
              '</div>'
            : distanceUI()) +
          '<div class="pair">' +
          btn(
            'scan',
            zone.active ? 'Alanı düzenle' : 'Alanı tara',
            'scan',
            'secondary',
          ) +
          yes('pin', 'Sabitle', 'focus') +
          '</div>';
      else
        content +=
          '<div class="strip locked">' +
          btn('precision', 'İnce ayar', '', 'launchFine') +
          btn('unlock', 'Çöz', 'move') +
          btn('measure', 'Ölç', 'ruler') +
          btn('scan', 'Tara', 'scan') +
          btn('recover', 'Yenile', '') +
          '</div>';
    }
    if (intro) {
      content =
        '<div class="strip fitmenu">' +
        btn('fitBody', 'Üstü hizala', '', 'fitbtn') +
        btn('startLower', 'Altı hizala', '', 'fitbtn') +
        btn('autoFit', 'Otomatik') +
        '</div>';
    } else if (kind === 'shirt' && tool !== 'adjust') {
      content =
        '<div class="strip fitmenu">' +
        btn('upper', 'Üst', '', !lower ? 'on' : '') +
        btn('lower', 'Alt', '', lower ? 'on' : '') +
        btn('fitBody', 'Hizala', 'scan-line', 'fitbtn') +
        btn('lining', sel.lined ? 'İç katman ✓' : 'İç katman') +
        (items.length > 1
          ? btn('both', combined ? 'Birlikte ✓' : 'Birlikte')
          : '') +
        '</div>';
    }
    if (kind === 'watch' && tool !== 'adjust')
      content =
        '<div class="strip">' +
        btn('fitWrist', 'Bileğe oturt', 'scan-line') +
        btn(
          'sizeHold',
          sel.lockWidth ? 'Boyutu bırak' : 'Boyutu kilitle',
          'ruler',
        ) +
        '</div>';
    if (tool === 'adjust') {
      content +=
        '<div class="tools">' +
        ((ar() && !sel.floating) || demo()
          ? btn('precision', 'İnce ayar · mm ve derece', '', 'accent')
          : '') +
        (wear()
          ? slider('factor', 'Ölçek', sel.factor, 0.4, 2, 0.01)
          : slider(
              'sz',
              'En (cm)',
              sel.size[0],
              0.5,
              Math.max(120, Math.ceil(sel.size[0] * 2)),
              0.1,
            ));
      content += slider(
        'rotation',
        'Döndür',
        sel.wall || wear() ? sel.roll : sel.yaw,
        -180,
        180,
      );
      if (!wear())
        content += slider(
          'turn',
          sel.wall ? 'Sağa / sola' : 'Yatır',
          sel.wall ? sel.yaw : sel.roll,
          -180,
          180,
        );
      if (kind !== 'shirt')
        content += slider('pitch', 'Eğim', sel.pitch, -90, 90);
      if (!wear())
        content +=
          slider('shadeVal', 'Gölge', sel.opacity, 0, 1, 0.01) +
          slider('lightVal', 'Işık', sel.bright, 0.25, 1.8, 0.01);
      if (kind === 'watch')
        content += slider('tilt', 'Kordon', sel.yaw, -180, 180);
      content +=
        row(
          btn('reset', 'Sıfırla', 'undo-2') +
            btn('done', 'Bitti', 'check', 'accent'),
        ) + '</div>';
    }
    if (intro)
      content +=
        '<div class="bar">' +
        B('wearitem', 'Ürün', 'shirt') +
        B('switch', 'Kamera', 'switch-camera') +
        B('bodyphoto', 'Fotoğraf', 'image') +
        '</div>';
    else
      content +=
        '<div class="bar">' +
        (wear()
          ? B('wearitem', 'Ürün', 'shirt') +
            B('switch', 'Kamera', 'switch-camera') +
            B(
              'auto',
              auto ? 'Takip' : live.hidden ? 'Elle' : 'Otomatik',
              'hand',
            )
          : (sel.floating ? '' : B('add', 'Ekle', 'plus')) +
            B('replace', 'Değiştir', 'refresh-cw')) +
        (sel.key === 'img' && !demo() && tool !== 'adjust'
          ? B('corners', '4 köşe', 'scan')
          : '') +
        B('adjust', 'Ayarla', 'sliders-horizontal') +
        B('details', 'Ölçüler', 'ruler') +
        (!wear()
          ? B('remove', 'Sil', 'trash-2')
          : B(
              'clearWear',
              sel.hidden ? 'Göster' : 'Gizle',
              sel.hidden ? 'plus' : 'x',
            )) +
        '</div>';
  }
  guide.style.opacity =
    [
      'scan',
      'scale',
      'measure',
      'fitWrist',
      'fitBody',
      'corners',
      'add',
    ].includes(tool) ||
    !sel ||
    sel.floating
      ? '1'
      : '0';
  panel.innerHTML = content;
  icons();
  guides();
  if ($('rangeCM'))
    $('rangeCM').oninput = (e) => {
      manualCM = +e.target.value;
      tx('cmOut', manualCM);
      render();
    };
  if ($('sz'))
    $('sz').oninput = (e) => {
      rescale(+e.target.value);
      render();
    };
  for (let [id, key] of [
    ['rotation', sel?.wall || wear() ? 'roll' : 'yaw'],
    ['pitch', 'pitch'],
    ['turn', sel?.wall ? 'yaw' : 'roll'],
    ['shadeVal', 'opacity'],
    ['lightVal', 'bright'],
    ['factor', 'factor'],
    ['tilt', 'yaw'],
  ])
    if ($(id))
      $(id).oninput = (e) => {
        sel[key] = +e.target.value;
        render();
      };
}
function rescale(w) {
  let r = clamp(w, 0.1, 2000) / sel.size[0];
  sel.size = sel.size.map((v) => v * r);
}
function catalog() {
  const gallery = (keys) =>
    '<div class="grid3 catalog">' +
    keys
      .map((k) => btn('obj' + k, '<img src="' + k + '.png">' + names[k]))
      .join('') +
    '</div>';
  const link = btn('url', 'Bağlantı', 'link', 'secondary');
  if (wear()) {
    let watch = kind === 'watch';
    show(
      watch ? 'Saat seç' : lower ? 'Alt giyim seç' : 'Üst giyim seç',
      '<p>' +
        (watch
          ? 'Önden çekilmiş, kare kırpılmış bir kadran seç. Görselin ortası yuvarlak kadrana uygulanır. Kasa ve kordon temsilidir.'
          : (lower
              ? 'Önden çekilmiş pantolon veya etek seç. Bel, diz ve ayak bileklerini hizala.'
              : 'Önden çekilmiş bir üst seç. Omuz, bel, boyun ve çene noktalarını hizala.') +
            ' Şeffaf PNG önerilir. İç katman opak bir örtü ekler. Kıyafetin dışarı taşan kısımları görünebilir.') +
        '</p>' +
        pair(btn('image', 'Galeri', 'images', 'secondary') + link) +
        choice(
          'standard',
          watch ? 'watch' : 'shirt',
          'Örnek ürüne dön',
          watch
            ? 'Yuvarlak kadran · 42 mm'
            : lower
              ? 'Lacivert pantolon'
              : 'Yeşil tişört',
        ) +
        choice(
          'bodyphoto',
          'image',
          'Kendi fotoğrafında dene',
          'Canlı kamera yerine sabit görüntü kullan.',
        ),
      'catalog',
    );
    return;
  }
  show(
    'Ürün seç',
    pair(
      btn('models', 'Modellerim', 'box', 'secondary') +
        btn('atelier', '3B oluştur', 'plus', 'secondary'),
    ) +
      pair(btn('image', 'Görsel', 'image', 'secondary') + link) +
      choice(
        'glb',
        'box',
        '3B model yükle',
        'Gömülü dokulu .glb · En fazla 25 MB',
      ) +
      '<h3>Hazır 3B ürünler</h3>' +
      gallery(
        surface === 'wall'
          ? ['tablo', 'Lantern', 'BoomBox', 'WaterBottle', 'SheenChair', 'vazo']
          : [
              'Lantern',
              'WaterBottle',
              'BoomBox',
              'SheenChair',
              'tablo',
              'vazo',
              'lamba',
              'sehpa',
              'biblo',
            ],
      ) +
      '<small>Fotoğraf düz bir yüzey olarak görünür. Farklı açılar için 3B model seç.</small>',
    'catalog',
  );
}
function dismiss() {
  let old = modal;

  hide();
  if (old === 'catalog' && zone.active && !sel?.floating) {
    zone.start();
    tool = 'scan';
    bar();
    return;
  }
  if (old === 'catalog' || old === 'import' || old === 'url') {
    if (asset?.obj) dispose(asset.obj);
    asset = null;
    if (pending && !items.some((x) => x.id === pending))
      native?.remove(pending);
    pending = 0;
    tool = '';
    bar();
  }
  if (old === 'measure' || old === 'scaleInput') {
    tool = '';
    msg(sel ? '' : 'Ürünün geleceği yere dokun');
    bar();
    render();
  }
  if (old === 'failed' || old === 'permission') close();
}
function placeHere(p) {
  if (items.length >= 8) return toast('En fazla 8 ürün ekleyebilirsin.');
  if (pending) native?.remove(pending);
  pending = ++seq;
  location2d = p;
  if (ar()) {
    if (!okAR) return toast('Önce yüzeyi yavaşça tara.');
    native.hit(pending, p.x / W, p.y / H, surface === 'wall');
  } else catalog();
}
function insert(key, obj, custom = null) {
  if (!kind) {
    asset = null;
    hide();
    release();
    kind = 'ar';
    stage.hidden = false;
    home.hidden = true;
    stage.classList.add('ar');
    init();
    location2d = { x: W / 2, y: H / 2 };
    surface = key === 'tablo' ? 'wall' : 'floor';
    native.startAR();
  }
  let old = tool === 'replace' ? sel : null;
  if (old) surface = old.wall ? 'wall' : 'floor';
  let o = base(obj, key);
  o.id = old ? old.id : pending || ++seq;
  o.x = old?.x ?? location2d.x;
  o.y = old?.y ?? location2d.y;
  if (custom) o.size = custom;
  o.baseSize = o.size.slice();
  if (demo()) {
    let target = old?.place ||
      destination || {
        pt: new V(-0.245, 0.445, 0.425),
        normal: new V(0, 1, 0),
        name: 'Sehpa',
      };
    locate(o, target);
    if (old) o.facing = old.facing;
    destination = null;
  }
  if (ar()) {
    o.floating = old ? old.floating : true;
    o.plane = old?.plane;
    o.fixed = old?.fixed;
    o.pitch = old?.pitch || 0;
  }
  if (ar() && zone.active && o.floating) {
    o.wall = zone.wall;
    surface = o.wall ? 'wall' : 'floor';
    o.sh.rotation.x = o.wall ? 0 : -Math.PI / 2;
  } else if (ar() && !old && key === 'tablo') {
    surface = 'wall';
    o.wall = true;
    o.sh.rotation.x = 0;
  }
  if (old) {
    o.orientation = old.orientation;
    o.rightMM = old.rightMM;
    o.upMM = old.upMM;
    o.depthMM = old.depthMM;
    o.pitch = old.pitch;
    o.anchor = old.anchor;
    o.forward = old.forward;
    o.yaw = old.yaw;
    o.roll = old.roll;
    items[items.indexOf(old)] = o;
    scene.remove(old.root);
    dispose(old.root);
  } else items.push(o);
  sel = o;
  asset = null;
  pending = 0;
  tool = '';
  hide();
  bar();
  msg('');
  render();
  if (demo()) {
    toast(o.place.name + ' · ' + o.size.map(rnd).join(' × ') + ' cm');
    return;
  }
  toast(
    ar()
      ? 'İki parmakla büyüt veya döndür'
      : 'Sürükleyerek taşı · İki parmakla ölçekle',
    2000,
  );
}
function picker(purpose) {
  incoming = purpose;
  let input = $(purpose === 'glb' ? 'model' : 'pick');
  input.value = '';
  input.click();
}
async function readFile(blob, purpose, meta = {}) {
  if (blob.size > 25000000) throw Error('25 MB veya daha küçük dosya seç.');
  if (purpose === 'glb') {
    if (wear()) throw Error('Bu modda ürün görseli kullan.');
    let obj = await loadGLB(await blob.arrayBuffer()),
      b = new T.Box3().setFromObject(obj, true).getSize(new V());
    if (!b.x || !b.y) throw Error('Model okunamadı.');
    asset = { obj };
    let dims = b.toArray().map((v) => clamp(rnd(v * 100), 0.1, 2000));
    show(
      'Model ölçüleri',
      '<p>GLB birimi metre kabul edildi. Ürün bilgileriyle kontrol et.</p>' +
        dimFields(dims) +
        yes('accept', 'Yerleştir', 'check'),
      'import',
    );
    return;
  }
  let url = URL.createObjectURL(blob),
    img = new window.Image();
  try {
    img.src = url;
    await img.decode();
    if (purpose === 'bg' || purpose === 'bodyphoto') {
      await begin(
        purpose === 'bg' ? 'photo' : kind,
        url,
        purpose === 'bodyphoto' && lower,
      );
      return;
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  asset = { img };
  let watch = kind === 'watch',
    w =
      (watch && meta.width > 10 ? 4.2 : meta.width) ||
      (kind === 'shirt' ? (lower ? 40 : 55) : watch ? 4.2 : 40);
  let h =
    meta.height ||
    (kind === 'shirt' ? (lower ? 105 : 70) : rnd((w * img.height) / img.width));
  show(
    watch ? 'Kadranı kontrol et' : 'Görseli hazırla',
    '<canvas class="preview" id="preview"></canvas>' +
      (watch
        ? '<p>Orta bölüm kadrana alınır. Kadranın merkezine dokun. Çemberi kadrana göre ayarla.</p><label>Çember boyutu<input type="range" id="dial" min="10" max="100" value="85"></label>'
        : '<small id="ai">Arka planı ayırmak için görselde ürüne dokun.</small><div id="maskActions" hidden class="pair">' +
          btn('moreMask', 'Parça ekle', 'plus', 'secondary') +
          btn('noMask', 'Geri al', 'undo-2', 'secondary') +
          '</div><label>Tek renkli zemini sil · 0 orijinal<input type="range" id="cut" min="0" max="110" value="0"></label>') +
      (meta.width || meta.height
        ? '<small>Mağazadaki yapılandırılmış ölçüleri kontrol et. Eksik değerler örnektir.</small>'
        : '<small>Ölçüler başlangıç değeridir. Ürüne göre düzenle.</small>') +
      (watch
        ? num('dw', 'Kasa çapı (cm)', w, 1, 10)
        : pair(num('dw', 'En (cm)', w) + num('dh', 'Boy (cm)', h))) +
      yes('accept', wear() ? 'Üzerimde dene' : 'Yerleştir', 'check'),
    'import',
  );
  const redraw = (source) => {
    let c = source || clean(img, +($('cut')?.value || 0));
    asset.cut = c;
    let p = $('preview');
    p.width = c.width;
    p.height = c.height;
    p.getContext('2d').drawImage(c, 0, 0);
    if (!watch && kind !== 'shirt' && !meta.height)
      $('dh').value = rnd((+$('dw').value * c.height) / c.width);
  };
  if (watch) {
    let whole = clean(img, 0),
      p = $('preview'),
      x = whole.width / 2,
      y = whole.height / 2;
    function crop() {
      let side = (Math.min(whole.width, whole.height) * +$('dial').value) / 100;
      let cx = clamp(x, side / 2, whole.width - side / 2),
        cy = clamp(y, side / 2, whole.height - side / 2);
      let c = draw(640, 640);
      c.getContext('2d').drawImage(
        whole,
        cx - side / 2,
        cy - side / 2,
        side,
        side,
        0,
        0,
        640,
        640,
      );
      asset.cut = c;
      p.width = whole.width;
      p.height = whole.height;
      let d = p.getContext('2d');
      d.drawImage(whole, 0, 0);
      d.beginPath();
      d.arc(cx, cy, side / 2, 0, Math.PI * 2);
      d.strokeStyle = '#ff5928';
      d.lineWidth = whole.width / 120;
      d.stroke();
    }
    p.onclick = (e) => {
      let b = p.getBoundingClientRect(),
        s = Math.min(b.width / p.width, b.height / p.height);
      x = (e.clientX - b.left - b.width / 2) / s + p.width / 2;
      y = (e.clientY - b.top - b.height / 2) / s + p.height / 2;
      crop();
    };
    $('dial').oninput = crop;
    crop();
    return;
  }
  if (!watch) {
    let orig = asset;
    actions.moreMask = () => {
      orig.done = false;
      redraw();
      tx('ai', 'Eklemek istediğin parçaya dokun.');
    };
    actions.noMask = () => {
      orig.done = false;
      orig.combined = null;
      $('cut').value = 0;
      $('maskActions').hidden = true;
      redraw();
      tx('ai', 'Arka planı ayırmak için görselde ürüne dokun.');
    };
    $('cut').onchange = () => {
      orig.done = false;
      orig.combined = null;
      $('maskActions').hidden = true;
      redraw();
      tx('ai', 'Arka planı ayırmak için görselde ürüne dokun.');
    };
    if (kind !== 'shirt' && !meta.height)
      $('dw').onchange = () => redraw(asset.cut);
    $('preview').onclick = async (e) => {
      if (orig.busy) return;
      if (orig.done) {
        toast('Başka bölüm için Parça ekle’yi seç.');
        return;
      }
      let b = e.target.getBoundingClientRect(),
        s = Math.min(b.width / img.width, b.height / img.height);
      let x = 0.5 + (e.clientX - b.left - b.width / 2) / (s * img.width),
        y = 0.5 + (e.clientY - b.top - b.height / 2) / (s * img.height);
      if (x < 0 || x >= 1 || y < 0 || y >= 1)
        return toast('Görseldeki ürüne dokun.');
      tx('ai', 'Ürün cihazda ayrılıyor…');
      orig.busy = true;
      try {
        let result = await extract(img, x, y, orig.combined);
        if (asset !== orig || !$('ai')) return;
        orig.done = true;
        orig.combined = result;
        redraw(clean(result, 1));
        $('maskActions').hidden = false;
        tx('ai', 'Gerekirse eksik parçaları da ekle.');
      } catch (e) {
        if (asset === orig && $('ai'))
          tx('ai', 'Ayrılamadı. Başka bir noktayı veya kaydırıcıyı dene.');
        console.warn(e);
      } finally {
        orig.busy = false;
      }
    };
  }
  redraw();
}
function dimFields(d) {
  return (
    '<div class="grid3">' +
    ['En', 'Boy', 'Derinlik']
      .map((s, i) =>
        i === 2 && !d[i]
          ? ''
          : num(['dw', 'dh', 'dd'][i], s + ' (cm)', rnd(d[i])),
      )
      .join('') +
    '</div>'
  );
}
function accept() {
  if (asset?.busy) return toast('Ürün ayrılıyor, kısa bir süre bekle.');
  let w = get('dw'),
    h = $('dh') ? get('dh') : w,
    d = $('dd') ? get('dd') : 0;
  if (wear()) {
    intro = false;
    let c = asset.cut;
    asset = null;
    hide();
    setWear(c);
    sel.size = [w, h, 0];
    render();
  } else
    insert(asset.obj ? 'glb' : 'img', asset.obj || imagePlane(asset.cut), [
      w,
      h,
      d,
    ]);
}
function details() {
  let w = kind === 'watch',
    s = kind === 'shirt';
  let fields = w
    ? pair(
        num('dw', 'Saat çapı (cm)', sel.size[0], 1, 10) +
          num('wrist', 'Bilek çevresi (cm)', profile.wrist, 8, 40),
      )
    : dimFields(sel.size);
  if (s)
    fields +=
      '<h3>Vücut ölçüleri</h3>' +
      pair(
        num('height', 'Boy (cm)', profile.height, 80, 250) +
          num('kg', 'Kilo (kg)', profile.kg, 15, 350),
      ) +
      (lower
        ? num(
            'waist',
            'Bel çevresi (cm) · 0 otomatik',
            profile.waist || 0,
            0,
            220,
          )
        : num(
            'chest',
            'Göğüs çevresi (cm) · 0 otomatik',
            profile.chest,
            0,
            220,
          )) +
      '<small>Boy ve çevre ölçüleri ilk ölçeği etkiler. Noktalarla hizalarsan elle seçtiğin konumlar esas alınır. Kilo yalnızca not olarak saklanır. Beden veya kalıp tahmini yapılmaz.</small>';
  if (w)
    fields +=
      '<small>Görüntüden bilek konumu tahmin edilir. Ölçek ve kordon görünümü yaklaşık sonuç verir.</small>';
  if (!wear())
    fields +=
      '<small>' +
      (demo()
        ? 'Ölçüler 3 × 4 metrelik odada santimetre olarak uygulanır.'
        : ar()
          ? 'Ölçüler AR sahnesinde santimetre olarak uygulanır.'
          : calibrated
            ? 'Ölçek, işaretlediğin referansla aynı uzaklıkta geçerlidir.'
            : 'Bir referans seçene kadar ekrandaki ölçek temsilidir.') +
      '</small>';
  if (ar() && spanCM)
    fields +=
      '<small>Son ölçülen aralık ' +
      spanCM +
      ' cm. ' +
      (sel.size[0] > spanCM
        ? 'Ürün eni bu aralığı aşıyor.'
        : 'Ürün eni bu aralıkta kalıyor.') +
      '</small>';
  if (ar())
    fields +=
      '<label class="switch"><input type="checkbox" id="depthToggle" ' +
      (useDepth ? 'checked' : '') +
      '>Derinlik algılanırsa öndeki eşyaları göster</label>';
  show(
    'Ürün ölçüleri',
    fields +
      yes('apply', 'Uygula', 'check') +
      (!wear() && !demo()
        ? pair(
            (ar()
              ? btn('measure', 'Aralık ölç', 'scan-line', 'secondary')
              : btn('scale', 'Ölçek kur', 'scan-line', 'secondary')) +
              btn('room', 'Oda', 'ruler', 'secondary'),
          )
        : ''),
  );
}
function room() {
  show(
    'Oda ölçüleri',
    '<p>Ürünün oda sınırlarını aşıp aşmadığını ölçüler üzerinden kontrol et.</p><div class="grid3">' +
      ['En', 'Derinlik', 'Yükseklik']
        .map((n, i) => num('r' + i, n + ' (cm)', profile.room[i], 1, 10000))
        .join('') +
      '</div><p id="fit"></p><small>Bu kontrol boş alanı ve diğer eşyaları hesaba katmaz. Oda ölçüleri tek başına fotoğrafın perspektifini belirlemez.</small>' +
      yes('saveRoom', 'Kaydet', 'check') +
      (!ar()
        ? btn('scale', 'Fotoğrafta mesafe işaretle', 'ruler', 'secondary')
        : ''),
    'room',
  );
  function fit() {
    if (sel) {
      let v = [$('r0').value, $('r2').value, $('r1').value];
      tx(
        'fit',
        names[sel.key] +
          ' · ' +
          sel.size.map(rnd).join(' × ') +
          ' cm. ' +
          (sel.size.some((x, i) => x > +v[i])
            ? 'Bu yönde oda sınırını aşıyor.'
            : 'Verilen oda sınırları içinde.'),
      );
    }
  }
  sheet.oninput = fit;
  fit();
}
function apply() {
  if ($('depthToggle')) useDepth = $('depthToggle').checked;
  let w = get('dw'),
    h = $('dh') ? get('dh') : w,
    d = $('dd') ? get('dd') : 0;
  if (kind === 'watch') profile.wrist = get('wrist');
  if (kind === 'shirt')
    Object.assign(profile, {
      height: get('height'),
      kg: get('kg'),
      chest: lower ? profile.chest : get('chest'),
      waist: lower ? get('waist') : profile.waist,
    });
  localStorage.profile = JSON.stringify(profile);
  sel.size = [w, h, d];
  hide();
  bar();
  render();
}
function scale() {
  hide();
  points = [];
  tool = 'scale';
  bar();
  msg('Bilinen bir uzunluğun ilk ucuna dokun');
}
function snap() {
  if (!items.length) return toast('Önce bir ürün yerleştir.');
  if (!sel?.root.visible) return toast('Önce ürünün görünmesini bekle.');
  render();
  let c = draw(view.width, view.height),
    g = c.getContext('2d');
  if (!ar() && !demo()) {
    let input = photo.hidden ? live : photo,
      iw = input.videoWidth || input.naturalWidth,
      ih = input.videoHeight || input.naturalHeight;
    if (!iw) return toast('Görüntü hazır değil.');
    let s = (photo.hidden ? Math.max : Math.min)(c.width / iw, c.height / ih);
    g.fillStyle = '#181917';
    g.fillRect(0, 0, c.width, c.height);
    g.save();
    g.translate(c.width / 2, c.height / 2);
    if (front) g.scale(-1, 1);
    g.drawImage(input, (-iw * s) / 2, (-ih * s) / 2, iw * s, ih * s);
    g.restore();
  }
  g.drawImage(view, 0, 0);
  let url = c.toDataURL(ar() ? 'image/png' : 'image/jpeg', 0.97);
  if (native) native.save(url.split(',')[1], ar());
  else {
    let a = document.createElement('a');
    a.href = url;
    a.download = 'Yeri.jpg';
    a.click();
  }
}
function info() {
  show(
    'Yeri nasıl kullanılır?',
    '<p><b>Odalarım</b> · Dört köşeden veya duvarlara karşıdan fotoğraf çek. En ve yükseklikleri santimetre olarak gir. Eşyaya basılı tutarak ayır ve taşı. Boşluğu gerçek doku ile tamamlamak için eşyanın kaldırıldığı bir kare yükleyebilirsin. Yüzeye dokunup Kapla ile boya veya desen uygula. İlk hali düğmesini basılı tutarak karşılaştır. Kaydet ile aynı odaya ayrı tasarımlar ekle.</p><p><b>3B atölye</b> · 2–6 farklı açıdan çekilmiş fotoğraf ekle. Kes / düzenle ile ürüne dokun. Hassas kesim içinde Nesne sil ile istemediğin parçaya dokun veya çevresine noktalar koyup İçini sil seç. Geri boya ile eksikleri tamamla. Uygula ve Bu görüntüyü kullan ile bitir.</p><p><b>Lamba ve bitki</b> · Gövde listesinden uygun türü seç. Lamba için başlığı ve tabanı kesmeden önden ve yandan çek. Bitkilerde ön fotoğraf yaprak aralarını belirler. Saksı yüksekliği çizgisini saksının üstüne getir. Ölçüleri kontrol et ve modeli döndürerek incele.</p><p><b>Örnek oda</b> · Bakmak için kaydır, yakınlaşmak için iki parmağını aç. Yüzeye dokunarak ürün ekle. Taşı ile başka bir noktaya al.</p><p><b>Canlı AR</b> · Alanı tara ile telefonu yavaşça gezdir. Çerçeve çiz ile seçimi daralt. Yeşil yüzeye dokun. Tamamını seçebilir veya Sınır çiz ile en az üç köşe belirleyebilirsin. Ürünün temas noktasını turuncu alanın içinde seç. Sabitle ile konumu kilitle. İnce ayar her açılışta 5 mm ile başlar. Sürekli hareket için yönü basılı tut. Geri al tek basışın tamamını geri alır. Çöz ile taşı. İki parmağınla döndür, açarak büyüt veya birlikte kaydırarak eğ. Ayarla içinde tek parmakla da yön ver. Düzlem bulunmazsa Elle uzaklık seç. Tahmini mesafeyi kontrol et.</p><p><b>Fotoğraf</b> · Ölçek için bilinen bir uzunluğun uçlarını işaretle. Ürünü aynı uzaklığa yerleştir. Yaklaşık sonuç verir.</p><p><b>Üzerinde dene</b> · Saat için bileğinin iki kenarına dokun. Giyim ekranında Üst veya Alt seçip Hizala’ya dokun. Altı noktayı işaretle, gerekirse sürükle ve uygula. İç katman opak bir atlet veya kısa şort ekler. Birlikte ile iki parçayı aynı anda dene.</p><p>Sağ üstten sonucu kaydet. Çıkınca sahne temizlenir.</p>' +
      btn('privacy', 'Gizlilik ve kullanım', 'shield-check', 'secondary') +
      '<small>Yeri · 0.8.0 · Kişisel deneme sürümü</small>',
  );
}
function privacy() {
  show(
    'Gizlilik ve kullanım',
    '<p>Kamera ve fotoğraflar Yeri tarafından bir sunucuya yüklenmez. El ve vücut takibi telefonda çalışır. Kaydettiğin sonuçlar galeriye, 3B modeller uygulama içine, indirdiğin GLB dosyaları ise İndirilenler klasörüne yazılır.</p><p>Bağlantı içe aktarılırken mağaza ve görsel sunucusuna internet isteği yapılır. Ölçü tercihleri bu cihazda tutulur.</p><p>Canlı AR, Google Play AR Hizmetleri tarafından sağlanır. Google, hizmeti sunmak için AR sensör verileri gibi bilgileri işler. Ayrıntılar için policies.google.com/privacy adresine bak.</p>' +
      btn(
        'policy',
        'Google Gizlilik Politikası',
        'arrow-up-right',
        'secondary',
      ) +
      btn('clear', 'Kayıtlı ölçüleri sıfırla', 'trash-2', 'secondary') +
      yes('dismiss', 'Kapat', 'check'),
  );
}
function place() {
  show(
    'Nasıl yerleştirelim?',
    choice(
      'prepare',
      'box',
      'Önce ürün seç',
      'Fotoğraf, bağlantı veya model hazırla. Sonra kamera açılır.',
    ) +
      choice('ar', 'scan', 'Canlı AR', 'Önce alanı tara veya aralık ölç') +
      choice('flat', 'camera', '2B kamera', 'Ekrana göre elle hizala') +
      choice('bg', 'image', 'Fotoğraf', 'Galeriden bir alan seç') +
      '<small>Canlı AR, Google Play AR Hizmetleri (Google Play Services for AR) ile çalışır. Google, AR sensör verileri gibi bilgileri işler. policies.google.com/privacy</small>' +
      btn(
        'policy',
        'Google Gizlilik Politikası',
        'arrow-up-right',
        'secondary',
      ),
  );
}
function back() {
  if (rooms.active()) return rooms.back();
  if (studio.open()) return studio.back();
  if (!shade.hidden) {
    dismiss();
    return;
  }
  if (!kind) return native?.leave();
  if (tool) {
    actions.cancel();
    return;
  }
  if (intro) return close();
  if (items.length)
    show(
      'Denemeyi kapat?',
      '<p>Kaydetmediğin yerleşim silinecek. Galerideki fotoğraflar korunur.</p>' +
        pair(btn('dismiss', 'Devam et', '', 'secondary') + yes('exit', 'Çık')),
    );
  else close();
}
window.back = back;
window.notice = async (k, v) => {
  if (k === 'stall' && ar() && shade.hidden)
    show(
      'Kamera yanıt vermiyor',
      yes('resumeAR', 'Yeniden başlat', 'refresh-cw') +
        btn('exit', 'Ana ekrana dön', 'arrow-left', 'secondary'),
    );
  if (k === 'toast') toast(v);
  if (k === 'ready' && ar()) {
    syncFlags();
    msg('Yüzeyi yavaşça tara');
  }
  if (k === 'arerr' && ar())
    show(
      'Canlı AR açılamadı',
      '<p>' +
        v +
        '</p>' +
        yes('flat', '2B kamerayı aç', 'camera') +
        btn('bg', 'Fotoğraf seç', 'image', 'secondary'),
      'failed',
    );
  if (k === 'product' || k === 'urlerr') {
    loadingURL = false;
    if (modal !== 'url') return;
    if ($('importBtn')) $('importBtn').disabled = false;
    if (k === 'urlerr') {
      tx('urlStatus', v);
      return;
    }
    try {
      let m = JSON.parse(v);
      let data = await (await fetch(m.path)).blob();
      await readFile(data, m.glb ? 'glb' : 'image', m);
    } catch (e) {
      toast(e.message || 'Dosya okunamadı.');
    }
  }
};
const studio = createStudio({
  toast,
  inScene: () => !!kind,
  returning: () => {
    if (kind) {
      bar();
      render();
    }
  },
  async use(obj, size, where, label) {
    if (where === 'placeDemo') {
      await begin('demo');
      if (!demo()) {
        dispose(obj);
        return;
      }
      if (size[2] < 0.18 * size[0])
        destination = {
          pt: new V(-0.25, 2.19, -1.997),
          normal: new V(0, 0, 1),
          name: 'Duvar',
        };
      else if (size[0] > 68 || size[1] > 80 || size[2] > 60)
        destination = {
          pt: new V(-0.43, 0, 1.38),
          normal: new V(0, 1, 0),
          name: 'Zemin',
        };
    }
    if (items.length >= 8 && tool !== 'replace') {
      dispose(obj);
      return toast('En fazla 8 ürün ekleyebilirsin.');
    }
    insert('made', obj, size);
    if (ar() && !zone.active && sel?.floating && size[2] < 0.18 * size[0])
      actions.wall();
  },
});
const rooms = planner({ toast, icons, native });
const actions = {
  rooms: rooms.open,
  atelier() {
    hide();
    studio.start();
  },
  async models() {
    hide();
    if (demo() && !sel && !destination) destination = interior.hit(0.5, 0.55);
    await studio.library();
  },
  place,
  prepare() {
    if (!native) return toast('Android uygulamasını aç.');
    catalog();
  },
  scan() {
    if (pinId) return toast('Önce konumun alınmasını bekle.');
    zone.start();
    tool = 'scan';
    bar();
    render();
  },
  resumeAR() {
    hide();
    actions.recover();
  },
  recover() {
    native.restartAR();
    toast('Kamera yeniden başlatılıyor…');
  },
  toggleFree() {
    free = !free;
    bar();
    render();
  },
  choose() {
    if (items.length >= 8) return toast('En fazla 8 ürün.');
    tool = '';
    bar();
    catalog();
  },
  pin() {
    if (!sel?.floating) return;
    if (zone.active) {
      const v = okAR && zone.target();
      if (!v) return toast('İşaretli alanda bir nokta seç.');
      if (pinId) return;
      pinId = sel.id;
      lockTime = performance.now();
      native.surfaceHit(pinId, zone.id, v.x, v.y, v.z);
      return;
    }
    let p = project(
      new V().setFromMatrixPosition(sel.root.matrixWorld).toArray(),
    );
    if (!p || p.x < 0 || p.x > W || p.y < 0 || p.y > H)
      return toast(
        'Ürün tabanı kadraj dışında. Boyutu küçült veya mesafeyi artır.',
      );
    pick(sel.id, p);
  },
  undoCorner,
  applyCorners,
  corners: startCorners,
  unlock() {
    unpatch(sel);
    if (!ar()) {
      bar();
      render();
      return;
    }
    native.remove(sel.id);
    zeroPosition(sel);
    sel.orientation = null;
    sel.floating = true;
    sel.fixed = null;
    sel.plane = false;
    surface = sel.wall ? 'wall' : 'floor';
    bar();
    render();
  },
  remeasure() {
    endMeasure();
    actions.measure();
  },
  measured() {
    endMeasure();
    bar();
    toast('Son ölçüm · ' + spanCM + ' cm');
  },
  clearWear() {
    sel.hidden = !sel.hidden;
    bar();
    render();
  },
  info,
  privacy,
  back,
  exit: close,
  dismiss,
  save: snap,
  room,
  details,
  apply,
  accept,
  scale,
  policy() {
    native?.policy();
  },
  clear() {
    localStorage.removeItem('profile');
    profile = {
      height: 175,
      kg: 75,
      chest: 0,
      wrist: 17,
      room: [400, 500, 270],
    };
    hide();
    toast('Ölçüler sıfırlandı.');
  },
  ar() {
    if (!native) return toast('Canlı AR için Android uygulamasını aç.');
    return begin('ar');
  },
  flat: () => begin('camera'),
  demo: () => begin('demo'),
  forward() {
    interior.walk(0.29);
    roomView = -1;
    bar();
    render();
  },
  backward() {
    interior.walk(-0.29);
    roomView = -1;
    bar();
    render();
  },
  views() {
    show(
      'Odaya bak',
      '<div class="grid3">' +
        ['Genel', 'Masa', 'TV', 'Koltuk', 'Sehpa', 'Üstten', 'Pencere']
          .map((v, i) => btn('view' + i, v, '', 'secondary'))
          .join('') +
        '</div>',
    );
  },
  pickSpot() {
    if (items.length >= 8) return toast('En fazla 8 ürün eklenebilir.');
    tool = 'add';
    destination = interior.hit(0.5, 0.55) || null;
    surface = destination?.normal.y === 0 ? 'wall' : 'floor';
    catalog();
  },
  relocate() {
    tool = 'move';
    msg('Yeni konuma dokun');
    bar();
  },

  watch: () => begin('watch'),
  shirt: () => begin('shirt'),
  retry() {
    hide();
    return video();
  },
  bg: () => picker('bg'),
  glb: () => picker('glb'),
  image: () => picker('image'),
  bodyphoto: () => picker('bodyphoto'),
  async switch() {
    if (kind === 'shirt') items.forEach(clearFit);
    if (sel) {
      sel.correction = sel.lastWatch = null;
      sel.lockWidth = 0;
      sel.hidden = false;
    }
    holding = null;
    wrists = [];
    front = photo.hidden ? !front : kind === 'shirt';
    sample = null;
    lastTime = -1;
    auto = !badTracking;
    offsetX = offsetY = 0;
    bar();
    let id = ticket,
      prev = detectModel;
    detectModel = null;
    await video();
    if (id !== ticket) return;
    try {
      if (prev) await prev.setOptions({ runningMode: 'VIDEO' });
      if (id === ticket) detectModel = prev;
    } catch {
      auto = false;
      bar();
    }
  },
  standard() {
    hide();
    setWear();
  },
  wearitem() {
    intro = false;
    bar();
    render();
    catalog();
  },

  autoFit() {
    intro = false;
    msg('');
    bar();
    render();
  },
  startLower() {
    choosePart(true);
    startFitting(false);
  },
  upper() {
    choosePart(false);
  },
  lower() {
    choosePart(true);
  },
  both() {
    combined = !combined;
    bar();
    render();
  },
  lining() {
    sel.lined = !sel.lined;
    bar();
    render();
    toast(sel.lined ? 'Opak iç katman açık' : 'İç katman kapalı');
  },
  fitBody() {
    startFitting(false);
  },
  undoFit() {
    points.pop();
    mark = null;
    editPoint = -1;
    if (tool === 'fitBody') bodyHint();
    else msg('1 / 2 · Bileğinin sol kenarına dokun');
    bar();
    render();
  },
  applyBody() {
    if (points.length !== 6) return;
    let err = validate(points, lower);
    if (err) return toast(err);
    fitGarment(sel, points, auto ? sample : null);
    offsetX = offsetY = 0;
    finishFitting();
    msg(
      sel.basis
        ? 'Hizalandı · Takip açık'
        : 'Elle hizalandı · Sürükleyerek taşı',
    );
    bar();
    render();
  },
  fitWrist() {
    startFitting(true);
  },
  sizeHold() {
    sel.lockWidth = sel.lockWidth ? 0 : wristPosition(sel).w;
    bar();
    render();
  },
  auto() {
    if (badTracking) {
      if (!live.hidden) live.play().catch(() => {});
      return toast('Otomatik takip açılamadı. Elle hizala.');
    }
    if (auto) holding = kind === 'watch' ? { ...wristPosition(sel) } : sample;
    auto = !auto;
    if (auto && kind === 'shirt' && sel.manual && !sel.basis) {
      clearFit(sel);
      sel.reference = null;
    }
    if (!live.hidden && live.paused) live.play().catch(() => {});
    sel.hidden = false;
    lastTime = -1;
    msg(auto ? 'Takip aranıyor…' : 'Elle hizala · Sürükleyerek taşı');
    bar();
    render();
  },
  floor() {
    if (sel?.floating) {
      sel.wall = false;
      sel.sh.rotation.x = -Math.PI / 2;
    }
    surface = 'floor';
    bar();
  },
  wall() {
    if (sel?.floating) {
      sel.wall = true;
      sel.sh.rotation.x = 0;
    }
    surface = 'wall';
    bar();
  },
  here() {
    placeHere({ x: W / 2, y: H / 2 });
  },
  measure() {
    hide();
    if (sel) surface = sel.wall ? 'wall' : 'floor';
    tool = 'measure';
    measureA = ++seq;
    measureB = ++seq;
    points = [];
    bar();
    msg('İlk noktaya dokun');
  },
  precision() {
    if (!sel || !(demo() || (ar() && !sel.floating))) return;
    fine.open(sel);
    tool = 'precision';
    fingers.clear();
    multi = false;
    bar();
    render();
  },
  cancel() {
    if (tool === 'scan') zone.clear();
    if (tool === 'precision') fine.action(sel, 'fineCancel');
    if (tool === 'corners') cornerClean();
    if (tool === 'measure') endMeasure();
    if (tool === 'fitWrist' || tool === 'fitBody') {
      sel.hidden = savedVisibility;
      finishFitting();
    }
    tool = '';
    render();
    points = [];
    msg(sel ? '' : 'Ürünün geleceği yere dokun');
    bar();
    render();
  },
  add() {
    if (ar()) return actions.choose();
    tool = 'add';
    msg('Yeni ürünün yerini seç');
    bar();
  },
  replace() {
    tool = 'replace';
    surface = sel.wall ? 'wall' : 'floor';
    catalog();
  },
  adjust() {
    tool = tool === 'adjust' ? '' : 'adjust';
    bar();
  },
  done() {
    if (tool === 'scan') zone.clear();
    tool = '';
    bar();
  },
  reset() {
    if (kind === 'shirt') {
      clearFit(sel);
      sel.reference = null;
    }
    sel.correction = null;
    sel.lockWidth = 0;
    sel.pitch = sel.roll = sel.yaw = offsetX = offsetY = 0;
    sel.factor = sel.bright = 1;
    sel.opacity = 0.5;
    bar();
    render();
  },
  remove() {
    if (sel.floating) zone.clear();
    native?.remove(sel.id);
    unpatch(sel);
    scene.remove(sel.root);
    dispose(sel.root);
    items.splice(items.indexOf(sel), 1);
    sel = items.at(-1);
    tool = '';
    bar();
    render();
    if (!sel) msg('Ürünün geleceği yere dokun');
  },
  saveRoom() {
    profile.room = [0, 1, 2].map((i) => get('r' + i));
    localStorage.profile = JSON.stringify(profile);
    hide();
    toast('Oda ölçüleri kaydedildi.');
  },
  setScale() {
    ppm =
      (Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) * 100) /
      get('cm');
    calibrated = true;
    hide();
    actions.cancel();
    render();
    toast('Ölçek güncellendi.');
  },
  url() {
    show(
      'Ürün bağlantısı',
      '<label>Ürün sayfası veya doğrudan dosya adresi<input id="url" type="url" placeholder="https://…" autocomplete="off"></label><p id="urlStatus">Herkese açık HTTPS bağlantısı kullan. Mağaza paylaşmışsa ürün fotoğrafı ve ölçüler okunur.</p><button id="importBtn" data-act="fetch" class="primary">Bağlantıyı tara</button>' +
        btn('image', 'Galeriden seç', 'image', 'secondary'),
      'url',
    );
  },
  fetch() {
    if (!native) return toast('Bu özellik Android uygulamasında çalışır.');
    let u = $('url').value.trim();
    u = u.match(/https:\/\/[^\s<>"]+/i)?.[0] || u;
    if (!/^https:\/\//i.test(u))
      return toast('https:// ile başlayan bağlantı gir.');
    if (loadingURL) return toast('Önceki işlem sürüyor.');
    loadingURL = true;
    $('importBtn').disabled = true;
    tx('urlStatus', 'Ürün bilgileri aranıyor…');
    native.product(u);
  },
};
document.addEventListener('click', async (e) => {
  let a = e.target.closest('[data-act]')?.dataset.act;
  if (e.target === shade) return dismiss();
  if (!a) return;
  $('toast').hidden = true;
  try {
    if (a.startsWith('zone')) {
      const state = zone.command(a);
      if (state === 'leave') tool = '';
      if (state === 'use') {
        free = false;
        surface = zone.wall ? 'wall' : 'floor';
        tool = '';
        if (sel?.floating) {
          sel.wall = zone.wall;
          sel.sh.rotation.x = sel.wall ? 0 : -Math.PI / 2;
        } else {
          bar();
          actions.choose();
          return;
        }
      }
      bar();
      render();
      return;
    }
    if (a.startsWith('fine') && tool === 'precision') {
      if (fine.action(sel, a)) {
        tool = '';
        if (a === 'fineDone') toast('Uygulandı · Konum sabit');
      }
      bar();
      render();
      return;
    }
    if (/^view[0-6]$/.test(a)) {
      hide();
      roomView = +a.slice(4);
      interior.set(roomView);
      bar();
      render();
      return;
    }
    if (a.startsWith('obj')) {
      let k = a.slice(3);
      if (!models[k]) return insert(k, craft(k));
      let key = ticket;
      const button = e.target.closest('button');
      button.disabled = true;
      try {
        let obj = await loadGLB(await (await fetch(k + '.glb')).arrayBuffer());
        if (key !== ticket || !button.isConnected) {
          dispose(obj);
          return;
        }
        let size = new T.Box3().setFromObject(obj, true).getSize(new V());
        let dims = size.toArray().map((x) => rnd((models[k] * x) / size.x));
        return insert(k, obj, dims);
      } finally {
        button.disabled = false;
      }
    }
    if (a.startsWith('select')) {
      sel = items[+a.slice(6)];
      surface = sel.wall ? 'wall' : 'floor';
      bar();
      return;
    }
    await actions[a]?.();
  } catch (err) {
    console.error(err);
    toast(err.message || 'İşlem tamamlanamadı.');
  }
});
for (let id of ['pick', 'model'])
  $(id).onchange = async (e) => {
    let file = e.target.files[0];
    if (file)
      try {
        await readFile(file, incoming);
      } catch (err) {
        console.error(err);
        toast(
          err.message?.includes('GLB')
            ? err.message
            : 'Dosya açılamadı. JPEG, PNG veya sıkıştırılmamış GLB dene.',
        );
      }
  };
let fingers = new Map(),
  start,
  dist0,
  before,
  multi = false;
const fingerGap = () => {
  let [a, b] = [...fingers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
guide.addEventListener('touchstart', (e) => e.preventDefault(), {
  passive: false,
});
let twist = 0,
  roll0 = 0,
  pitch0 = 0,
  yaw0 = 0,
  cx0 = 0,
  cy0 = 0;
function pairPose() {
  let [a, b] = [...fingers.values()];
  return [Math.atan2(b.y - a.y, b.x - a.x), (a.x + b.x) / 2, (a.y + b.y) / 2];
}
guide.onpointerdown = (e) => {
  if (tool === 'scan') {
    guide.setPointerCapture(e.pointerId);
    zone.gesture(e);
    return;
  }
  if (tool === 'precision') return;
  if (tool === 'fitBody') {
    if (editPoint !== -1) return;
    guide.setPointerCapture(e.pointerId);
    const p = { x: e.clientX, y: e.clientY };
    let closest = points.length === 6 ? 25 : 9;
    points.forEach((q, i) => {
      if (gap(p, q) < closest) {
        editPoint = i;
        closest = gap(p, q);
      }
    });
    if (editPoint < 0 && points.length < 6) editPoint = points.length;
    if (editPoint >= 0) {
      mark = p;
      guides();
    }
    return;
  }
  if (intro) return;
  if (tool === 'measure') mark = { x: e.clientX, y: e.clientY };
  if (sel) {
    pitch0 = sel.pitch;
    yaw0 = sel.yaw;
  }

  guide.setPointerCapture(e.pointerId);
  let p = { x: e.clientX, y: e.clientY };
  fingers.set(e.pointerId, p);
  if (fingers.size === 1) {
    walkMoved = false;
    multi = false;
    start = {
      ...p,
      ox: wear() ? offsetX : sel?.x,
      oy: wear() ? offsetY : sel?.y,
    };
  }
  if (demo() && fingers.size === 2 && tool !== 'adjust') {
    multi = true;
    dist0 = fingerGap();
    before = cam.fov;
    return;
  }
  if (fingers.size === 2 && sel) {
    multi = true;
    dist0 = fingerGap();
    [twist, cx0, cy0] = pairPose();
    roll0 = sel.roll;
    before = wear() ? sel.factor : sel.size[0];
  }
};
guide.onpointermove = (e) => {
  if (tool === 'scan') {
    if (zone.gesture(e)) drawAR();
    return;
  }
  if (tool === 'precision') return;
  if (tool === 'fitBody') {
    if (editPoint < 0 || !guide.hasPointerCapture(e.pointerId)) return;
    mark = { x: e.clientX, y: e.clientY };
    if (editPoint < points.length) points[editPoint] = mark;
    guides();
    return;
  }
  if (demo() && tool !== 'adjust' && fingers.has(e.pointerId)) {
    const prev = fingers.get(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) {
      cam.fov = clamp((before * dist0) / Math.max(1, fingerGap()), 25, 88);
      interior.update();
    } else if (!multi) {
      if (Math.hypot(start.x - e.clientX, start.y - e.clientY) > 5)
        walkMoved = true;
      if (!walkMoved) return;
      interior.drag(e.clientX - prev.x, e.clientY - prev.y);
    }
    render();
    return;
  }

  if (tool === 'corners') {
    mark = { x: e.clientX, y: e.clientY };
    cornerGuide();
    return;
  }
  if (sel?.patch) return;
  if (tool === 'fitWrist') {
    mark = { x: e.clientX, y: e.clientY };
    render();
    guides();
    return;
  }
  if (tool === 'measure' && fingers.has(e.pointerId)) {
    mark = { x: e.clientX, y: e.clientY };
    drawAR();
    return;
  }
  if (ar() && sel && !sel.floating && tool !== 'adjust') return;

  if (
    !fingers.has(e.pointerId) ||
    !sel ||
    tool === 'measure' ||
    tool === 'scale' ||
    tool === 'add'
  )
    return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2 && dist0) {
    let [angle, x, y] = pairPose();
    sel.roll =
      roll0 +
      Math.atan2(Math.sin(angle - twist), Math.cos(angle - twist)) / rad;
    if (!wear()) {
      sel.pitch = clamp(pitch0 + (y - cy0) * 0.38, -90, 90);
      sel.yaw = yaw0 + (x - cx0) * 0.45;
    }
    let v = (before * fingerGap()) / dist0;
    if (wear()) sel.factor = clamp(v, 0.4, 2);
    else rescale(v);
    render();
  } else if (!multi && !wear() && tool === 'adjust') {
    sel.yaw = yaw0 + (e.clientX - start.x) * 0.5;
    sel.pitch = clamp(pitch0 + (e.clientY - start.y) * 0.43, -90, 90);
    render();
  } else if (!multi && !ar()) {
    let dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (wear()) {
      offsetX = start.ox + dx;
      offsetY = start.oy + dy;
    } else {
      sel.x = start.ox + dx;
      sel.y = start.oy + dy;
    }
    render();
  }
};
guide.onpointercancel = (e) => {
  if (tool === 'scan') zone.gesture(e);
  fingers.delete(e.pointerId);
  editPoint = -1;
  mark = null;
  guides();
};
guide.onpointerup = (e) => {
  if (tool === 'scan') {
    if (!zone.gesture(e) && okAR) zone.tap({ x: e.clientX, y: e.clientY });
    bar();
    render();
    return;
  }
  if (tool === 'precision') return;
  if (tool === 'fitBody') {
    if (editPoint < 0 || !guide.hasPointerCapture(e.pointerId)) return;
    points[editPoint] = { x: e.clientX, y: e.clientY };
    editPoint = -1;
    mark = null;
    bodyHint();
    bar();
    return;
  }
  if (intro) return;
  fingers.delete(e.pointerId);
  if (multi || fingers.size) {
    if (!fingers.size) bar();
    return;
  }
  let p = { x: e.clientX, y: e.clientY };
  if (tool === 'corners') {
    if (cornerPts.length === 4)
      return toast('Alanı uygula veya son noktayı geri al.');
    mark = null;
    if (ar()) pick(++seq, p);
    else {
      cornerPts.push(p);
      bar();
      cornerHint();
    }
    return;
  }
  if (tool === 'fitWrist') {
    if (!points.length) {
      points = [p];
      mark = p;
      msg('2 / 2 · Bileğinin diğer kenarına dokun');
      guides();
      return;
    }
    let a = points[0],
      dx = p.x - a.x,
      dy = p.y - a.y,
      span = Math.hypot(dx, dy);
    if (span < 18) return toast('Bileğin diğer kenarına dokun.');
    let width = ((((span / 1.6) * profile.wrist) / 17) * 4.2) / sel.size[0];
    holding = {
      x: (p.x + a.x) / 2,
      y: (p.y + a.y) / 2,
      w: width,
      h: width,
      angle: Math.atan2(dy, dx),
      tilt: 0,
      sway: 0,
    };
    sel.correction = null;
    sel.lastWatch = holding;
    const nearest = wrists
      .slice()
      .sort((a, b) => gap(a, holding) - gap(b, holding))[0];
    if (
      (auto || performance.now() - lastSeen < 500) &&
      nearest &&
      gap(nearest, holding) < Math.max(48, span * 1.2, nearest.w * 2.1)
    )
      sample = nearest;
    else sample = null;
    if (!badTracking && sample && sample.w > 0) {
      let x = (holding.x - sample.x) / sample.w,
        y = (holding.y - sample.y) / sample.w,
        c = Math.cos(sample.angle),
        s = Math.sin(sample.angle);
      sel.correction = {
        x: x * c + y * s,
        y: y * c - x * s,
        turn: holding.angle - sample.angle,
        bias: sample.tilt,
        hand: sample.hand,
      };
    }
    sel.lockWidth = width;
    sel.yaw = sel.pitch = sel.roll = offsetX = offsetY = 0;
    sel.factor = 1;
    auto = !!(sel.correction && !live.hidden && !badTracking);
    finishFitting();
    msg(
      auto
        ? 'Bileğe hizalandı · Boyut kilitli'
        : 'Bileğe hizalandı · Elle taşıyabilirsin',
    );
    bar();
    render();
    return;
  }
  if (tool === 'measure') {
    mark = null;
    pick(points.length ? measureB : measureA, p);
    return;
  }
  if (tool === 'scale') {
    if (points.length && Math.hypot(p.x - points[0].x, p.y - points[0].y) < 18)
      return toast('Biraz daha uzak bir nokta seç.');
    points.push(p);
    guides();
    if (points.length === 1) msg('Şimdi diğer uca dokun');
    else
      show(
        'Referans uzunluğu',
        num('cm', 'İki nokta arası (cm)', 100, 0.1, 10000) +
          yes('setScale', 'Ölçeği uygula', 'check'),
        'scaleInput',
      );
  } else if (demo()) {
    if (walkMoved || tool === 'adjust') return;
    if (sel && tool !== 'move' && tool !== 'add') {
      toast('Konumu değiştirmek için Taşı seç.');
      return;
    }
    if (!spot(p.x, p.y)) return;
    if (tool === 'move' && sel) {
      zeroPosition(sel);
      locate(sel, destination);
      destination = null;
      tool = '';
      msg('');
      bar();
      render();
      return;
    }
    placeHere(p);
  } else if (ar()) {
    if (tool === 'scan') return;
    if (zone.active && sel?.floating && tool === '' && okAR) {
      zone.tap(p);
      render();
      return;
    }
    if (!sel) actions.choose();
    else if (!sel.floating && tool !== 'adjust')
      toast('Sabit · İnce ayar ile konum ve açı değiştir');
  } else if (!sel || tool === 'add') placeHere(p);
};
icons();
