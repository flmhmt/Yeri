import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const pi = Math.PI;
export function draw(w, h) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export function texture(c) {
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function mat(color, metalness = 0.03, roughness = 0.4) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
function make(o, g, m, x = 0, y = 0, z = 0) {
  let obj = new T.Mesh(g, m);
  obj.position.set(x, y, z);
  o.add(obj);
  return obj;
}
function rect(o, x, y, z, w, h, d, m, r = 0.008) {
  return make(o, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
}
function spin(o, profile, m) {
  return make(
    o,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      96,
    ),
    m,
  );
}
export function illuminate(renderer, scene) {
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.57;
  pm.dispose();
  room.dispose();
  const l = new T.DirectionalLight(0xfff0dc, 1.28);
  l.position.set(-3, 5, 3);
  scene.add(l, new T.HemisphereLight(0xfffcf8, 0xe1d6c8, 0.8));
  return l;
}
export function craft(key) {
  let o = new T.Group();
  if (key === 'lamba') {
    let m = mat(0xf0470a, 0.18, 0.24);
    spin(
      o,
      [
        [0, 0],
        [0.105, 0],
        [0.114, 0.004],
        [0.117, 0.01],
        [0.117, 0.018],
        [0.115, 0.024],
        [0.107, 0.029],
        [0.088, 0.035],
        [0.075, 0.049],
        [0.064, 0.075],
        [0.055, 0.13],
        [0.043, 0.26],
        [0.042, 0.35],
        [0, 0.35],
      ],
      m,
    );
    spin(
      o,
      [
        [0, 0.305],
        [0.211, 0.305],
        [0.217, 0.307],
        ...Array.from({ length: 40 }, (_, i) => [
          0.218 * Math.cos((i * pi) / 78),
          0.31 + 0.185 * Math.sin((i * pi) / 78),
        ]),
      ],
      m,
    );
    make(
      o,
      new T.SphereGeometry(0.069, 32, 16),
      new T.MeshBasicMaterial({ color: 0xffefd1 }),
      0,
      0.294,
    );
  } else if (key === 'vazo') {
    let profile = [
      [0, 0],
      [0.056, 0.0],
      [0.066, 0.004],
      [0.069, 0.01],
    ];
    for (let i = 0; i <= 42; i++) {
      let t = i / 42;
      profile.push([
        0.07 + 0.031 * Math.sin(t * pi * 1.22) - 0.025 * t,
        0.014 + 0.22 * t,
      ]);
    }
    profile.push(
      [0.024, 0.249],
      [0.025, 0.256],
      [0.027, 0.259],
      [0.026, 0.262],
      [0.021, 0.262],
      [0.019, 0.258],
      [0.02, 0.225],
      [0.006, 0.195],
      [0, 0.19],
    );
    let v = spin(o, profile, mat(0x5a6c4f, 0.11, 0.27));
    let p = v.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let f = 1 + 0.023 * Math.cos(24 * Math.atan2(p.getX(i), p.getZ(i)));
      p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f);
    }
    v.geometry.computeVertexNormals();
  } else if (key === 'tablo') {
    rect(o, 0, 0.36, -0.014, 0.55, 0.72, 0.026, mat(0x432717), 0.002);
    let c = draw(660, 872),
      d = c.getContext('2d');
    d.fillStyle = '#f1e6d2';
    d.fillRect(0, 0, 660, 872);
    function circle(x, y, r, col) {
      d.beginPath();
      d.fillStyle = col;
      d.arc(x, y, r, 0, 2 * pi);
      d.fill();
    }
    circle(417, 251, 146, '#cd4820');
    for (let j = 0; j < 13; j++) {
      d.beginPath();
      d.strokeStyle = '#233932';
      d.lineWidth = 13;
      d.moveTo(70 + 19 * j, 790);
      d.lineTo(70 + 19 * j, 498);
      d.arc(330, 498, 260 - j * 19, pi, 2 * pi);
      d.lineTo(590 - j * 19, 790);
      d.stroke();
    }
    make(
      o,
      new T.PlaneGeometry(0.525, 0.695),
      new T.MeshBasicMaterial({ map: texture(c) }),
      0,
      0.36,
      0,
    );
  } else if (key === 'sehpa') {
    let m = mat(0x845438, 0.12, 0.31);
    spin(
      o,
      [
        [0, 0.425],
        [0.32, 0.425],
        [0.34, 0.43],
        [0.35, 0.44],
        [0.35, 0.452],
        [0.345, 0.458],
        [0.339, 0.46],
        [0, 0.46],
      ],
      m,
    );
    for (let i = 0; i < 3; i++) {
      let a = (i * pi * 2) / 3;
      let leg = make(
        o,
        new T.CylinderGeometry(0.05, 0.032, 0.448, 32),
        m,
        0.205 * Math.cos(a),
        0.214,
        0.205 * Math.sin(a),
      );
      leg.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(-0.24 * Math.cos(a), 1, -0.24 * Math.sin(a)).normalize(),
      );
    }
  } else {
    let torus = make(
      o,
      new T.TorusKnotGeometry(0.081, 0.024, 192, 28, 2, 3),
      mat(0xbd8133, 0.86, 0.2),
      0,
      0.152,
      0,
    );
    torus.rotation.x = 0.42;
    rect(o, 0, 0.014, 0, 0.17, 0.028, 0.13, mat(0x262420));
  }
  return o;
}
export function clock(face, strap = '#302e2a', mask = false) {
  const o = new T.Group(),
    silver = mat(0xbac0c2, 0.94, 0.19),
    rim = mat(0x989b94, 0.97, 0.32),
    leather = mat(strap, 0.02, 0.52);
  function disc(r, depth, z, m) {
    let mesh = make(o, new T.CylinderGeometry(r, r, depth, 96), m, 0, 0, z);
    mesh.rotation.x = pi / 2;
    return mesh;
  }
  for (let side of [-1, 1])
    for (let j of [-1, 1])
      rect(o, 0.46 * side, 0.261 * j, 0.455, 0.24, 0.077, 0.15, rim, 0.027);
  disc(0.5, 0.18, 0.57, silver);
  disc(0.486, 0.047, 0.675, rim);
  disc(0.452, 0.024, 0.707, silver);
  const c = draw(720, 720),
    d = c.getContext('2d');
  if (face) {
    let edge = Math.min(face.width, face.height);
    d.drawImage(
      face,
      (face.width - edge) / 2,
      (face.height - edge) / 2,
      edge,
      edge,
      0,
      0,
      720,
      720,
    );
  } else {
    d.translate(360, 360);
    let g = d.createRadialGradient(-190, -200, 0, 0, 0, 480);
    g.addColorStop(0, '#3a4a44');
    g.addColorStop(1, '#090f10');
    d.fillStyle = g;
    d.fillRect(-360, -360, 720, 720);
    for (let i = 0; i < 60; i++) {
      d.fillStyle = '#fff6dc';
      d.fillRect(i % 5 ? -2 : -7, -337, i % 5 ? 4 : 14, i % 5 ? 18 : 56);
      d.rotate(pi / 30);
    }
    d.fillStyle = '#fff6dc';
    d.font = 'bold 38px sans-serif';
    d.textAlign = 'center';
    d.fillText('Y E R İ', 0, -140);
    d.font = '20px sans-serif';
    d.fillText('A U T O M A T I C', 0, 146);
    d.fillStyle = '#dcd7c7';
    d.fillRect(204, -25, 57, 50);
    d.fillStyle = '#141414';
    d.font = 'bold 35px sans-serif';
    d.fillText('14', 233, 13);
    for (let j = 0; j < 200; j++) {
      d.strokeStyle = 'rgba(255,255,255,.045)';
      d.lineWidth = 0.8;
      d.beginPath();
      d.moveTo(0, 0);
      d.lineTo(350, 0);
      d.stroke();
      d.rotate(pi / 100);
    }
    function hand(a, w, l, col) {
      d.save();
      d.rotate(a);
      d.fillStyle = col;
      d.fillRect(-w / 2, -l, w, l + 44);
      d.restore();
    }
    hand(-0.98, 23, 173, '#f8edcd');
    hand(1.05, 15, 260, '#fff4df');
    hand(2.86, 7, 293, '#ff5825');
  }
  make(
    o,
    new T.CircleGeometry(0.438, 100),
    new T.MeshBasicMaterial({ map: texture(c) }),
    0,
    0,
    0.723,
  );
  make(
    o,
    new T.CylinderGeometry(0.065, 0.065, 0.1, 24),
    rim,
    0.511,
    0,
    0.587,
  ).rotation.z = pi / 2;
  let groove = mat(0x363839, 0.8, 0.25);
  for (let i = 0; i < 32; i++) {
    let a = (i * pi) / 16;
    let link = rect(
      o,
      0.803 * Math.sin(a),
      0,
      0.556 * Math.cos(a),
      0.125,
      0.48,
      0.039,
      rim,
      0.01,
    );
    link.rotation.y = Math.atan2(0.69 * Math.sin(a), Math.cos(a));
    let center = rect(
      o,
      0.827 * Math.sin(a),
      0,
      0.579 * Math.cos(a),
      0.109,
      0.195,
      0.025,
      silver,
      0.012,
    );
    center.rotation.y = link.rotation.y;
  }
  let ringEdge = make(
    o,
    new T.TorusGeometry(0.447, 0.012, 8, 80),
    silver,
    0,
    0,
    0.72,
  );
  for (let j = 0; j < 6; j++)
    make(
      o,
      new T.CylinderGeometry(0.068, 0.068, 0.008, 24),
      groove,
      0.48 + 0.014 * j,
      0,
      0.587,
    ).rotation.z = pi / 2;
  let band = make(
    o,
    new T.CylinderGeometry(0.8, 0.8, 0.48, 96, 1, true),
    leather,
  );
  band.scale.z = 0.69;
  leather.side = T.DoubleSide;
  for (let y of [-0.22, 0.22]) {
    let ring = make(
      o,
      new T.TorusGeometry(0.797, 0.019, 8, 96),
      leather,
      0,
      y,
      0,
    );
    ring.rotation.x = pi / 2;
    ring.scale.y = 0.69;
  }
  rect(o, 0, 0, -0.56, 0.44, 0.51, 0.06, rim, 0.03);
  if (mask) {
    let occ = make(
      o,
      new T.CylinderGeometry(0.762, 0.762, 2.1, 64),
      new T.MeshBasicMaterial({ colorWrite: false }),
    );
    occ.scale.z = 0.67;
    occ.renderOrder = -10;
  }
  return o;
}
export function shirt(col = '#405a49') {
  const c = draw(640, 700),
    d = c.getContext('2d');
  d.fillStyle = '#17241d';
  d.beginPath();
  d.ellipse(320, 72, 112, 54, 0, 0, 2 * pi);
  d.fill();
  d.save();
  d.clip(
    new Path2D(
      'M225 31 Q320 160 415 31 L535 80 Q557 86 566 105 L637 268 L528 321 L506 264 L518 666 Q320 695 122 666 L134 264 L112 321 L3 268 L74 105 Q83 86 105 80 Z',
    ),
  );
  d.fillStyle = col;
  d.fillRect(0, 0, 640, 700);
  for (let [x, a, s] of [
    [5, 200, '#0005'],
    [120, 32, '#0007'],
    [174, 80, '#fff2'],
    [260, 90, '#0002'],
    [333, 82, '#fff1'],
    [479, 57, '#0004'],
    [518, 30, '#0007'],
    [565, 60, '#fff2'],
  ]) {
    let g = d.createLinearGradient(x - a, 0, x + a, 0);
    g.addColorStop(0, 'transparent');
    g.addColorStop(0.5, s);
    g.addColorStop(1, 'transparent');
    d.fillStyle = g;
    d.fillRect(x - a, 0, 2 * a, 700);
  }
  d.strokeStyle = '#0004';
  d.lineWidth = 5;
  d.stroke(
    new Path2D(
      'M203 25 Q320 197 437 25 M113 651 Q320 680 522 651 M-3 246 L122 303 M644 246 L519 303 M111 70 Q153 96 134 264 M529 70 Q487 96 506 264',
    ),
  );
  d.restore();
  return c;
}
export function imagePlane(c) {
  const o = new T.Group();
  make(
    o,
    new T.PlaneGeometry(c.width / c.height, 1),
    new T.MeshBasicMaterial({
      map: texture(c),
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.03,
    }),
    0,
    0.5,
  );
  return o;
}
export function shadow(ground) {
  const c = draw(256, 256),
    d = c.getContext('2d');
  let g = d.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, '#190e08ed');
  g.addColorStop(0.51, '#190e0866');
  g.addColorStop(1, '#190e0800');
  d.fillStyle = g;
  d.fillRect(0, 0, 256, 256);
  const sh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: texture(c),
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  if (ground) sh.rotation.x = -pi / 2;
  sh.renderOrder = -1;
  return sh;
}
export async function loadGLB(buf) {
  let v = new DataView(buf);
  if (
    v.getUint32(0, true) !== 0x46546c67 ||
    v.getUint32(4, true) !== 2 ||
    v.getUint32(12, true) > 5000000
  )
    throw Error('Geçerli bir GLB 2.0 dosyası seç.');
  let header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 20, v.getUint32(12, true))),
  );
  if (
    [...(header.buffers || []), ...(header.images || [])].some(
      (x) => x.uri && !x.uri.startsWith('data:'),
    )
  )
    throw Error('Dış dosyası olmayan, gömülü dokulu GLB seç.');
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (!/^(blob:|data:)/.test(url)) throw Error('Dış kaynak engellendi.');
    return url;
  });
  let scene = (await new GLTFLoader(manager).parseAsync(buf, '')).scene;
  scene.traverse((o) => {
    if (o.material?.map) o.material.map.anisotropy = 8;
  });
  return scene;
}
export function dispose(obj) {
  obj.traverse((n) => {
    n.geometry?.dispose();
    for (let m of [n.material].flat())
      if (m) {
        for (let t of Object.values(m)) if (t?.isTexture) t.dispose();
        m.dispose();
      }
  });
}
