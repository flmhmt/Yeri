import * as T from 'three';
import {
  draw,
  texture,
  craft,
  imagePlane,
  loadGLB,
  dispose,
  illuminate,
  shadow,
} from './models';
import { bitmap, clamp } from './roomdata';
import { composite } from './finish';
const V = T.Vector3,
  rad = Math.PI / 180;
export const catalog = {
  shelf: ['Duvar rafı', 100, 4, 28],
  tablo: ['Tablo', 55, 72, 3],
  wallclock: ['Duvar saati', 36, 36, 4],
  vazo: ['Vazo', 18, 26, 18],
  lamba: ['Lamba', 43, 49, 43],
  sehpa: ['Sehpa', 70, 46, 70],
  SheenChair: ['Koltuk', 77, 83, 78],
  WaterBottle: ['Matara', 8, 23, 8],
  biblo: ['Biblo', 19, 24, 18],
  Lantern: ['Fener', 16, 30, 16],
  BoomBox: ['Müzik seti', 41, 23, 15],
};
function special(type) {
  const g = new T.Group(),
    c = draw(768, 768),
    d = c.getContext('2d');
  if (type === 'shelf') {
    d.fillStyle = '#c19263';
    d.fillRect(0, 0, 768, 768);
    for (let j = 0; j < 800; j++) {
      d.strokeStyle = j % 3 ? '#5b361717' : '#fff5ce20';
      d.beginPath();
      d.moveTo(0, j);
      d.bezierCurveTo(300, j + 20 * Math.cos(j / 60), 480, j - 10, 768, j + 6);
      d.stroke();
    }
    g.add(
      new T.Mesh(
        new T.BoxGeometry(1, 1, 1),
        new T.MeshStandardMaterial({ map: texture(c), roughness: 0.7 }),
      ),
    );
  } else {
    d.fillStyle = '#f8f5ed';
    d.fillRect(0, 0, 768, 768);
    d.translate(384, 384);
    for (let i = 0; i < 60; i++) {
      d.rotate(Math.PI / 30);
      d.fillStyle = '#31271e';
      d.fillRect(-4, -336, 8, i % 5 ? 15 : 47);
    }
    for (let [angle, length, width, col] of [
      [-0.95, 190, 22, '#28231c'],
      [1.04, 285, 13, '#28231c'],
      [3.65, 302, 6, '#c56635'],
    ]) {
      d.save();
      d.rotate(angle);
      d.fillStyle = col;
      d.fillRect(-width / 2, -length, width, length + 33);
      d.restore();
    }
    const m = new T.Mesh(
      new T.CylinderGeometry(0.5, 0.5, 0.08, 96),
      new T.MeshStandardMaterial({ color: 0x453525 }),
    );
    m.rotation.x = Math.PI / 2;
    g.add(m);
    const face = new T.Mesh(
      new T.CircleGeometry(0.465, 96),
      new T.MeshBasicMaterial({ map: texture(c) }),
    );
    face.position.z = 0.041;
    g.add(face);
  }
  return g;
}
async function product(item) {
  let mesh,
    alpha = null;
  if (item.type === 'pic') {
    let c = await bitmap(item.file);
    alpha = c.getContext('2d');
    mesh = imagePlane(c);
  } else if (item.type === 'glb')
    mesh = await loadGLB(await item.file.arrayBuffer());
  else if (['shelf', 'wallclock'].includes(item.type))
    mesh = special(item.type);
  else if (
    ['WaterBottle', 'SheenChair', 'Lantern', 'BoomBox'].includes(item.type)
  )
    mesh = await loadGLB(await (await fetch(item.type + '.glb')).arrayBuffer());
  else mesh = craft(item.type);
  const bounds = new T.Box3().setFromObject(mesh, true),
    size = bounds.getSize(new V());
  if (!(size.x > 0 && size.y > 0)) throw Error('Model boyutu geçersiz.');
  mesh.position.sub(bounds.getCenter(new V()));
  const holder = new T.Group(),
    root = new T.Group(),
    shade = shadow(true);
  holder.add(mesh);
  root.add(holder, shade);
  return { root, holder, shade, alpha, size };
}
export function makeScene(canvas, geometry, bases, events) {
  const r = new T.WebGLRenderer({
    canvas,
    preserveDrawingBuffer: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(50, 1, 0.65, 60000);
  scene.background = new T.Color('#e3e5df');
  illuminate(r, scene);
  const { dims, faces } = geometry,
    models = new Map(),
    ray = new T.Raycaster();
  const roomFaces = faces.map((f) => f.map((p) => new V(...p)));
  const surfaces = roomFaces.map((f, i) => {
    const g = new T.BufferGeometry().setFromPoints(f);
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2),
    );
    g.setIndex(i === 5 ? [0, 1, 3, 1, 2, 3] : [0, 3, 1, 1, 3, 2]);
    g.computeVertexNormals();
    // Indirect light near adjoining surfaces keeps equal wall colours legible.
    const sideTone = [1, 0.9, 0.95, 0.865, 1, 0.97][i];
    const colors = [];
    for (let j = 0; j < 4; j++) {
      const light = sideTone * (j >= 2 && i < 4 ? 0.905 : 1);
      colors.push(light, light, light);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const plane = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ map: texture(bases[i]), vertexColors: true }),
    );
    plane.userData.face = i;
    scene.add(plane);
    return plane;
  });
  const dot = new T.Mesh(
    new T.RingGeometry(0.7, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xf56424,
      depthTest: false,
      side: T.DoubleSide,
      transparent: true,
    }),
  );
  dot.renderOrder = 500;
  scene.add(dot);
  const border = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry()),
    new T.LineBasicMaterial({
      color: 0xf56b27,
      transparent: true,
      opacity: 0.82,
      depthTest: false,
    }),
  );
  border.renderOrder = 501;
  scene.add(border);
  let comparing = false,
    items = [],
    target = { face: 4, u: 0.5, v: 0.5 },
    selected = null;
  const bounds = new T.Box3().setFromPoints(roomFaces.flat()),
    center = bounds.getCenter(new V()),
    size = bounds.getSize(new V());
  const radius = size.length() / 2;
  let view = { mode: 'outside', yaw: 0.48, pitch: 0.62, zoom: 1 },
    W = 0,
    H = 0,
    dead = false;
  function point(t) {
    if (t.parent) {
      let base = models.get(t.parent)?.root,
        owner = items.find((o) => o.id === t.parent);
      if (base && owner)
        return new V((t.u - 0.5) * owner.w, owner.h / 2, (t.v - 0.5) * owner.d)
          .applyQuaternion(base.quaternion)
          .add(base.position);
    }
    const [a, b, c, d] = roomFaces[t.face],
      { u, v } = t;
    return u + v <= 1
      ? a
          .clone()
          .multiplyScalar(1 - u - v)
          .addScaledVector(b, u)
          .addScaledVector(d, v)
      : c
          .clone()
          .multiplyScalar(u + v - 1)
          .addScaledVector(b, 1 - v)
          .addScaledVector(d, 1 - u);
  }
  function normal(face) {
    const [a, b] = roomFaces[face];
    return face < 4
      ? new V(a.z - b.z, 0, b.x - a.x).normalize()
      : new V(0, face === 4 ? 1 : -1, 0);
  }
  function layoutObjects() {
    for (const item of [
      ...items.filter((x) => !x.parent),
      ...items.filter((x) => x.parent),
    ]) {
      const node = models.get(item.id);
      if (!node) continue;
      const { root, holder, size, shade } = node,
        n = normal(item.face),
        wall = item.face < 4 && !item.parent;
      const owner = item.parent && models.get(item.parent)?.root;
      const turn = owner ? owner.rotation.y : wall ? Math.atan2(n.x, n.z) : 0;
      const flat =
        item.face >= 4 && !item.parent && item.type === 'pic' && item.flat;
      root.rotation.set(
        flat ? -Math.PI / 2 : 0,
        turn + item.angle * rad,
        0,
        'YXZ',
      );
      root.visible = !comparing && !item.hidden && (!owner || owner.visible);
      holder.scale.set(
        item.w / size.x,
        item.h / size.y,
        size.z > 0.00001 ? item.d / size.z : 1,
      );
      let depth = flat
        ? 0.15
        : wall
          ? (Math.abs(Math.cos(item.angle * rad)) * item.d +
              Math.abs(Math.sin(item.angle * rad)) * item.w) /
            2
          : item.h / 2;
      root.position
        .copy(point(item))
        .addScaledVector(owner ? new V(0, 1, 0) : n, depth + item.lift + 0.16);
      shade.visible =
        !wall && item.face !== 5 && item.lift < 6 && item.type !== 'pic';
      shade.position.y = -item.h / 2 + 0.04;
      shade.scale.set(item.w * 1.53, item.d * 1.5, 1);
    }
  }
  function camera() {
    let { pitch, yaw, zoom, mode, face } = view;
    cam.aspect = W / H;
    cam.fov = mode === 'inside' ? clamp(80 / zoom, 20, 115) : 50;
    const dir = new V(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    let origin = center.clone(),
      distance =
        radius /
        Math.sin(Math.atan(Math.tan(25 * rad) * Math.min(1, cam.aspect))) /
        zoom;
    if (mode === 'side') {
      origin = point({ face, u: 0.5, v: 0.5 });
      const [a, b] = dims[face];
      distance =
        (1.05 * Math.max(a / cam.aspect, b)) / 2 / Math.tan(25 * rad) / zoom;
    }
    if (mode === 'inside') {
      cam.position.copy(point({ face: 4, u: 0.5, v: 0.5 }));
      cam.position.y = Math.min(
        154,
        Math.min(...roomFaces[5].map((p) => p.y)) * 0.58,
      );
      cam.lookAt(cam.position.clone().sub(dir));
    } else {
      cam.position.copy(origin).addScaledVector(dir, distance);
      cam.lookAt(origin);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  function render(clean = false) {
    if (dead || !W || !H) return;
    camera();
    layoutObjects();
    const m = models.get(selected);
    border.visible = !clean && !!m?.root.visible;
    dot.visible = !comparing && !clean && !m && !!target;
    if (border.visible) {
      const it = items.find((o) => o.id === selected);
      border.position.copy(m.root.position);
      border.quaternion.copy(m.root.quaternion);
      border.scale.set(it.w + 0.35, it.h + 0.35, Math.max(0.25, it.d + 0.35));
    }
    if (dot.visible) {
      dot.position.copy(point(target));
      dot.quaternion.copy(cam.quaternion);
      dot.scale.setScalar(
        (cam.position.distanceTo(dot.position) *
          Math.tan((cam.fov * rad) / 2) *
          24) /
          H,
      );
    }
    r.render(scene, cam);
  }
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    r.setPixelRatio(
      Math.min(
        2.5,
        Math.max(1.25, devicePixelRatio),
        Math.sqrt(2100000 / (W * H)),
      ),
    );
    r.setSize(W, H, false);
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function setView(k) {
    if (k === 'inside') view = { mode: k, pitch: 0.03, yaw: 0, zoom: 1 };
    else if (k === 'outside')
      view = { mode: k, pitch: 0.62, yaw: 0.48, zoom: 1.02 };
    else {
      const face = Number(k),
        n = normal(face);
      view = {
        mode: 'side',
        face,
        pitch: face === 4 ? 1.57079 : face === 5 ? -1.57079 : 0,
        yaw: face < 4 ? Math.atan2(n.x, n.z) : 0,
        zoom: 1,
      };
    }
    render();
  }
  function pick(x, y, skip, onlyFace = false) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: ((x - rect.left) / W) * 2 - 1, y: 1 - ((y - rect.top) / H) * 2 },
      cam,
    );
    const hits = ray.intersectObjects(surfaces);
    let best = hits[0],
      t = best
        ? { face: best.object.userData.face, u: best.uv.x, v: 1 - best.uv.y }
        : null;
    if (onlyFace) return t;
    for (let item of items) {
      const data = models.get(item.id);
      if (
        !data?.root.visible ||
        item.id === skip ||
        (skip && item.parent === skip)
      )
        continue;
      if (skip && !['shelf', 'sehpa'].includes(item.type)) continue;
      const h = ray.intersectObject(data.holder)[0];
      if (!h || h.distance >= (best?.distance ?? Infinity)) continue;
      if (data.alpha && h.uv) {
        const d = data.alpha;
        if (
          d.getImageData(
            h.uv.x * (d.canvas.width - 1),
            (1 - h.uv.y) * (d.canvas.height - 1),
            1,
            1,
          ).data[3] < 38
        )
          continue;
      }
      best = h;
      const local = data.root.worldToLocal(h.point.clone());
      t = {
        id: item.id,
        face: item.face,
        parent: item.id,
        u: clamp(0.5 + local.x / item.w),
        v: clamp(0.5 + local.z / item.d),
      };
    }
    return t;
  }
  let fingers = new Map(),
    timer,
    dragging = false,
    start,
    changed = false;
  function cancel() {
    clearTimeout(timer);
    fingers.clear();
    dragging = false;
    start = null;
  }
  canvas.onpointerdown = (e) => {
    if (fingers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    const x = e.clientX,
      y = e.clientY;
    fingers.set(e.pointerId, { x, y });
    clearTimeout(timer);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      start.multi = true;
      start.span = Math.max(5, Math.hypot(a.x - b.x, a.y - b.y));
      start.zoom = view.zoom;
      return;
    }
    const hit = pick(x, y);
    start = { x, y, hit, yaw: view.yaw, pitch: view.pitch };
    changed = false;
    dragging = false;
    timer = setTimeout(() => {
      if (!start || changed || !hit) return;
      start.hold = true;
      if (hit.id) {
        const base = pick(x, y, hit.id),
          obj = items.find((item) => item.id === hit.id);
        if (
          base &&
          obj &&
          obj.face === base.face &&
          (obj.parent || null) === (base.parent || null)
        ) {
          start.offset = {
            face: obj.face,
            parent: obj.parent || null,
            u: obj.u - base.u,
            v: obj.v - base.v,
          };
        }
        dragging = true;
        events.begin(hit.id);
        navigator.vibrate?.(14);
      } else {
        cancel();
        events.extract(hit);
      }
    }, 440);
  };
  canvas.onpointermove = (e) => {
    if (!start || !fingers.has(e.pointerId)) return;
    const x = e.clientX,
      y = e.clientY;
    fingers.set(e.pointerId, { x, y });
    if (start.multi) {
      if (fingers.size === 2) {
        let [a, b] = [...fingers.values()];
        view.zoom = clamp(
          (start.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / start.span,
          0.38,
          6,
        );
        render();
      }
      return;
    }
    let dx = x - start.x,
      dy = y - start.y;
    if (Math.hypot(dx, dy) < 5 && !changed) return;
    clearTimeout(timer);
    changed = true;
    if (dragging) {
      const hit = pick(x, y, start.hit.id);
      if (hit) {
        const off = start.offset;
        if (
          off &&
          hit.face === off.face &&
          (hit.parent || null) === off.parent
        ) {
          hit.u = clamp(hit.u + off.u);
          hit.v = clamp(hit.v + off.v);
        }
        events.drag(start.hit.id, hit);
      }
    } else {
      view.yaw = start.yaw - dx * 0.008;
      view.pitch = clamp(start.pitch + dy * 0.007, -1.57079, 1.57079);
    }
    render();
  };
  canvas.onpointerup = (e) => {
    if (!start) return;
    fingers.delete(e.pointerId);
    clearTimeout(timer);
    if (fingers.size) return;
    const tap = !changed && !start.multi && !start.hold,
      hit = start.hit,
      drag = dragging;
    cancel();
    if (tap && hit) events.tap(hit);
    if (drag) events.end();
  };
  canvas.onpointercancel = () => {
    if (dragging) events.end();
    cancel();
  };
  const pictures = bases.slice();
  async function repaint(edits, which = [0, 1, 2, 3, 4, 5]) {
    for (let i of which) {
      if (dead) return;
      const next = await composite(bases[i], edits, i, dims);
      if (dead) return;
      const mat = surfaces[i].material;
      if (pictures[i] !== bases[i]) pictures[i].width = 1;
      pictures[i] = next;
      mat.map.dispose();
      mat.map = texture(next);
      mat.needsUpdate = true;
    }
    render();
  }
  async function update(next) {
    for (const item of next) {
      if (models.has(item.id)) continue;
      const m = await product(item);
      models.set(item.id, m);
      scene.add(m.root);
    }
    for (const [key, m] of models)
      if (!next.some((x) => x.id === key)) {
        scene.remove(m.root);
        dispose(m.root);
        models.delete(key);
      }
    items = next;
    render();
  }
  resize();
  setView('outside');
  return {
    compare(flag) {
      if (flag === comparing) return;
      comparing = flag;
      surfaces.forEach((s, i) => {
        if (pictures[i] === bases[i]) return;
        s.material.map.dispose();
        s.material.map = texture(flag ? bases[i] : pictures[i]);
        s.material.needsUpdate = true;
      });
      render();
    },
    setView,
    repaint,
    update,
    get pictures() {
      return pictures;
    },
    render,
    select(t, s) {
      target = t;
      selected = s;
      render();
    },
    get view() {
      return { ...view };
    },
    restore(v) {
      if (v) view = { ...v };
      render();
    },
    zoom(k) {
      view.zoom = clamp(view.zoom * k, 0.38, 6);
      render();
    },
    export() {
      render(true);
      const c = draw(canvas.width, canvas.height);
      c.getContext('2d').drawImage(canvas, 0, 0);
      render();
      return c;
    },
    close() {
      dead = true;
      cancel();
      observer.disconnect();
      dispose(scene);
      scene.environment?.dispose();
      r.dispose();
      r.forceContextLoss();
    },
  };
}
