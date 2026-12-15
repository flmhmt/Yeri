import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { draw, texture, dispose, shadow, craft } from './models';
const pi = Math.PI,
  V = T.Vector3;
// Dimensions in metres, floor at y=0, rear wall at z=-2.
export function furnished(scene, renderer, cam) {
  const group = new T.Group(),
    targets = [],
    ray = new T.Raycaster(),
    walls = [];
  scene.add(group);
  let seed = 52;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function mat(color, opt = {}) {
    return new T.MeshStandardMaterial({ color, roughness: 0.88, ...opt });
  }
  function tex(color, wood = false) {
    let c = draw(512, 512),
      d = c.getContext('2d');
    d.fillStyle = color;
    d.fillRect(0, 0, 512, 512);
    for (let i = 0; i < (wood ? 3900 : 32000); i++) {
      d.fillStyle =
        rand() > 0.45 ? 'rgba(35,14,6,.08)' : 'rgba(255,251,239,.11)';
      d.fillRect(
        rand() * 610 - 98,
        rand() * 512,
        wood ? rand() * 170 : rand() * 3,
        wood ? 0.55 : 1.3,
      );
    }
    let t = texture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return mat(0xffffff, { map: t });
  }
  const oak = tex('#aa714a', true),
    dark = tex('#724731', true),
    cream = mat(0xe8dfce),
    plaster = mat(0xece4d5),
    ink = mat(0x221f1d),
    moss = tex('#73806a'),
    light = tex('#a5a990'),
    white = tex('#f6ecdb'),
    rust = tex('#c45e32'),
    brass = mat(0xc9955c, { metalness: 0.62, roughness: 0.3 }),
    teal = mat(0x233d3a),
    leaves = mat(0x3a693c);
  function mesh(g, m, x, y, z, parent = group) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  }
  function box(x, y, z, w, h, d, m, r = 0) {
    return mesh(
      r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  }
  function cyl(x, y, z, r, h, m, b = r) {
    return mesh(new T.CylinderGeometry(r, b, h, 36), m, x, y, z);
  }
  function ball(x, y, z, a, b, c, m) {
    let o = mesh(new T.SphereGeometry(1, 18, 12), m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function contact(x, z, w, d, base = 0.002, opa = 0.48) {
    let q = shadow(true);
    group.add(q);
    q.position.set(x, base, z);
    q.scale.set(w, d, 1);
    q.material.opacity = opa;
  }
  function target(o, key, normal) {
    o.userData = { key, normal };
    targets.push(o);
    return o;
  }
  function top(o, key) {
    return target(o, key, [0, 1, 0]);
  }
  const floor = tex('#d0a77e', true);
  for (let i = 0; i < 23; i++) {
    let z = -2 + ((i + 0.5) * 4) / 23;
    let start = -1.5;
    for (let w of [0.32 + rand() * 0.98, 1.35, 3]) {
      w = Math.min(w, 1.5 - start);
      if (w > 0.001) {
        let panel = box(
          start + w / 2,
          -0.033,
          z,
          w - 0.001,
          0.065,
          4 / 23 - 0.001,
          floor,
          0.002,
        );
        panel.castShadow = false;
      }
      start += w;
    }
  }
  let plane = top(box(0, -0.004, 0, 3, 0.008, 4, cream), 'Zemin');
  plane.visible = false;
  function wall(x, y, z, w, h, d, normal) {
    let o = box(x, y, z, w, h, d, plaster);
    target(o, 'Duvar', normal);
    walls.push(o);
    return o;
  }
  wall(0, 1.5, -2.045, 3.16, 3, 0.09, [0, 0, 1]);
  wall(1.545, 1.5, 0, 0.09, 3, 4, [-1, 0, 0]);
  wall(-1.545, 0.31, 0, 0.09, 0.62, 4, [1, 0, 0]);
  wall(-1.545, 2.83, 0, 0.09, 0.34, 4, [1, 0, 0]);
  for (let s of [-1, 1])
    wall(-1.545, 1.64, 1.565 * s, 0.09, 2.04, 0.87, [1, 0, 0]);
  const front = wall(0, 1.5, 2.045, 3, 3, 0.09, [0, 0, -1]);
  front.castShadow = false;
  const ceiling = box(0, 3.04, 0, 3, 0.08, 4, cream);
  ceiling.castShadow = false;
  box(0, 0.05, -1.983, 3, 0.1, 0.034, cream);
  for (let side of [-1, 1]) box(1.484 * side, 0.05, 0, 0.028, 0.1, 4, cream);
  // Window and gathered linen
  let sky = draw(512, 512),
    ctx = sky.getContext('2d'),
    g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#94c9ef');
  g.addColorStop(0.62, '#fff8e5');
  g.addColorStop(1, '#b4be99');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2300; i++) {
    let x = rand() * 530,
      y = 385 + rand() * 200 - 63 * Math.sin(x / 65);
    ctx.fillStyle = ['#56794624', '#7aa45344', '#43613533', '#e3e39742'][i % 4];
    ctx.beginPath();
    ctx.arc(x, y, rand() * 16, 0, 7);
    ctx.fill();
  }
  let outside = mesh(
    new T.PlaneGeometry(2.4, 2.2),
    new T.MeshBasicMaterial({ map: texture(sky) }),
    -1.54,
    1.65,
    0,
  );
  outside.rotation.y = pi / 2;
  outside.castShadow = false;
  for (let z of [-1.12, 0, 1.12])
    box(-1.485, 1.64, z, 0.08, 2.08, 0.062, cream);
  for (let y of [0.64, 2.09, 2.65]) box(-1.47, y, 0, 0.095, 0.059, 2.3, cream);
  box(-1.4, 0.605, 0, 0.28, 0.045, 2.41, oak);
  box(-1.33, 2.82, 0, 0.03, 0.034, 2.92, brass);
  const linen = tex('#f3e4cb');
  linen.side = T.DoubleSide;
  for (let s of [-1, 1]) {
    let geom = new T.PlaneGeometry(0.63, 2.73, 80, 16),
      p = geom.attributes.position;
    for (let k = 0; k < p.count; k++) {
      let x = p.getX(k),
        y = p.getY(k);
      p.setXYZ(
        k,
        x * (1 - 0.09 * y),
        y + 0.009 * Math.sin(45 * x),
        0.053 * Math.sin(59 * x + 0.25 * y) + 0.03 * Math.cos(y * 2),
      );
    }
    geom.computeVertexNormals();
    let curtain = mesh(geom, linen, -1.294, 1.43, s * 1.1);
    curtain.rotation.y = pi / 2;
  }
  const rug = tex('#d6c9af');
  top(box(0.03, 0.009, 0.37, 2.21, 0.018, 2.13, rug, 0.008), 'Halı');
  const stripe = tex('#9b7958');
  for (let s of [-1, 1])
    for (let v of [0.04, 0.061, 0.112]) {
      box(
        0.03,
        0.019,
        0.37 + s * (1.065 - v),
        2.21 - v * 2,
        0.001,
        0.006,
        stripe,
      );
      box(
        0.03 + s * (1.105 - v),
        0.019,
        0.37,
        0.006,
        0.001,
        2.13 - v * 2,
        stripe,
      );
    }
  // TV and walnut console
  contact(-0.25, -1.7, 3, 0.94);
  for (let x of [-1.11, 0.61])
    for (let z of [-1.86, -1.57]) cyl(x, 0.09, z, 0.021, 0.18, ink);
  box(-0.25, 0.322, -1.75, 1.96, 0.35, 0.426, dark, 0.018);
  top(box(-0.25, 0.51, -1.75, 2, 0.036, 0.47, oak, 0.009), 'TV ünitesi');
  for (let x of [-0.91, 0.41]) {
    box(x, 0.323, -1.525, 0.62, 0.324, 0.023, oak, 0.005);
    for (let i = 0; i < 22; i++)
      box(
        x - 0.29 + i * 0.0275,
        0.32,
        -1.508,
        0.014,
        0.305,
        0.024,
        dark,
        0.004,
      );
  }
  box(-0.25, 0.32, -1.525, 0.65, 0.29, 0.025, ink);
  box(-0.25, 0.32, -1.503, 0.65, 0.018, 0.06, oak);
  for (let i = 0; i < 3; i++)
    box(
      -0.38,
      0.207 + i * 0.035,
      -1.49,
      0.24,
      0.031,
      0.1,
      [white, rust, teal][i],
    );
  box(-0.25, 1.2, -1.924, 1.55, 0.9, 0.06, ink, 0.026);
  let screen = draw(768, 442),
    sd = screen.getContext('2d'),
    sg = sd.createLinearGradient(0, 0, 768, 400);
  sg.addColorStop(0, '#3e4d52');
  sg.addColorStop(0.6, '#182224');
  sg.addColorStop(1, '#121414');
  sd.fillStyle = sg;
  sd.fillRect(0, 0, 768, 442);
  sd.fillStyle = '#eef9ff11';
  sd.beginPath();
  sd.moveTo(0, 25);
  sd.lineTo(220, 0);
  sd.lineTo(220, 305);
  sd.lineTo(0, 410);
  sd.fill();
  sd.fillStyle = '#14262d80';
  sd.fillRect(112, 0, 6, 410);
  mesh(
    new T.PlaneGeometry(1.513, 0.858),
    new T.MeshBasicMaterial({ map: texture(screen) }),
    -0.25,
    1.2,
    -1.892,
  ).castShadow = false;
  box(-0.23, 0.56, -1.737, 0.84, 0.066, 0.13, ink, 0.026);
  // Desk with open knee space and a brass lamp
  top(box(1.19, 0.762, -1.23, 0.62, 0.052, 1.32, oak, 0.014), 'Çalışma masası');
  for (let x of [0.96, 1.415])
    for (let z of [-1.795, -0.67])
      box(x, 0.37, z, 0.046, 0.74, 0.046, dark, 0.009);
  box(1.39, 0.63, -1.23, 0.038, 0.17, 1.15, dark);
  for (let i = 0; i < 3; i++)
    box(
      1.21,
      0.804 + 0.034 * i,
      -0.78,
      0.31,
      0.033,
      0.225,
      [teal, cream, rust][i],
      0.005,
    );
  cyl(1.28, 0.81, -1.62, 0.106, 0.043, brass);
  cyl(1.28, 1.03, -1.62, 0.012, 0.43, brass);
  cyl(1.28, 1.265, -1.62, 0.123, 0.21, white, 0.17);
  // Sofa, piping, loose cushions
  contact(0.98, 0.685, 1.55, 2.86);
  for (let x of [0.68, 1.34])
    for (let z of [-0.25, 1.63]) cyl(x, 0.104, z, 0.036, 0.2, dark, 0.025);
  box(1.02, 0.268, 0.68, 0.95, 0.235, 2.26, moss, 0.089);
  box(1.38, 0.58, 0.68, 0.232, 0.88, 2.25, moss, 0.105);
  for (let z of [-0.338, 1.698])
    box(1.012, 0.49, z, 0.94, 0.55, 0.212, moss, 0.089);
  for (let z of [0.224, 1.136]) {
    top(box(0.929, 0.424, z, 0.76, 0.208, 0.897, moss, 0.079), 'Koltuk');
    box(1.185, 0.747, z, 0.256, 0.612, 0.88, moss, 0.119).rotation.z = -0.132;
  }
  for (let [i, z] of [
    [0, -0.018],
    [1, 0.96],
    [2, 1.45],
  ]) {
    let cushion = box(
      1.006,
      0.713,
      z,
      0.208,
      0.453,
      0.46,
      [rust, light, white][i],
      0.102,
    );
    cushion.rotation.set(i === 0 ? 0.24 : -0.22, 0.1, -0.315);
  }
  // Round coffee table
  contact(-0.245, 0.425, 1.25, 1.3, 0.021);
  cyl(-0.245, 0.215, 0.425, 0.182, 0.397, dark, 0.25);
  top(cyl(-0.245, 0.421, 0.425, 0.422, 0.048, oak), 'Sehpa');
  cyl(-0.245, 0.393, 0.425, 0.38, 0.016, brass);
  // Art over sofa
  for (let i of [0, 1]) {
    let z = 0.23 + i * 0.87;
    box(1.466, 1.805, z, 0.051, 0.98, 0.735, dark, 0.01);
    let pic = draw(360, 480),
      d = pic.getContext('2d');
    d.fillStyle = '#f8edd7';
    d.fillRect(0, 0, 360, 480);
    d.fillStyle = i ? '#304737' : '#cd5a34';
    d.beginPath();
    d.arc(180, 189, 122, 0, 2 * pi);
    d.fill();
    for (let j = 0; j < 9; j++) {
      d.strokeStyle = i ? '#cb6937' : '#354a3d';
      d.lineWidth = 8;
      d.beginPath();
      d.arc(180, 300, 128 - 12 * j, pi, 2 * pi);
      d.lineTo(308 - 12 * j, 434);
      d.stroke();
    }
    const f = mesh(
      new T.PlaneGeometry(0.69, 0.93),
      mat(0xffffff, { map: texture(pic) }),
      1.439,
      1.805,
      z,
    );
    f.rotation.y = -pi / 2;
  }
  function plant(x, y, z, s, flower) {
    let holder = new T.Group();
    group.add(holder);
    holder.position.set(x, y, z);
    holder.scale.setScalar(s);
    mesh(
      new T.CylinderGeometry(0.18, 0.13, 0.3, 32),
      flower ? cream : rust,
      0,
      0.15,
      0,
      holder,
    );
    mesh(
      new T.CylinderGeometry(0.165, 0.165, 0.014, 32),
      dark,
      0,
      0.3,
      0,
      holder,
    );
    for (let i = 0; i < 18; i++) {
      let angle = i * 2.4,
        r = 0.07 + rand() * 0.235,
        h = 0.57 + rand() * 0.63,
        v = new V(Math.cos(angle) * r, h - 0.26, Math.sin(angle) * r);
      let stem = mesh(
        new T.CylinderGeometry(0.005, 0.007, v.length(), 5),
        leaves,
        v.x / 2,
        0.26 + v.y / 2,
        v.z / 2,
        holder,
      );
      stem.quaternion.setFromUnitVectors(new V(0, 1, 0), v.clone().normalize());
      let leaf = mesh(
        new T.SphereGeometry(1, 10, 7),
        i % 3 ? leaves : teal,
        v.x,
        h,
        v.z,
        holder,
      );
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -angle;
      leaf.rotation.z = -0.92;
      leaf.scale.set(0.081, 0.19, 0.022);
      if (flower && i % 2 === 0) {
        for (let j = 0; j < 6; j++) {
          let a = (j * pi) / 3,
            o = mesh(
              new T.SphereGeometry(1, 8, 6),
              i % 4 ? white : rust,
              v.x + 0.062 * Math.cos(a),
              h + 0.105 + 0.056 * Math.sin(a),
              v.z,
              holder,
            );
          o.scale.set(0.05, 0.033, 0.029);
          o.rotation.z = a;
        }
        mesh(
          new T.SphereGeometry(0.036, 10, 6),
          brass,
          v.x,
          h + 0.105,
          v.z + 0.024,
          holder,
        );
      }
    }
  }
  plant(-1.016, 0.528, -1.708, 0.415, true);
  plant(-1.012, 0, 1.435, 1.04, false);
  contact(-1, 1.43, 0.82, 0.82);
  const sun = new T.DirectionalLight(0xffe7c8, 1.52);
  sun.position.set(-4, 5, -1.7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -3.2,
    right: 3.2,
    top: 3.2,
    bottom: -3.2,
    near: 0.1,
    far: 14,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.009;
  sun.shadow.radius = 3;
  group.add(sun);
  const lamp = new T.PointLight(0xffb164, 0.51, 1.6);
  lamp.position.set(1.15, 1.17, -1.62);
  group.add(lamp);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const oldLights = scene.children
    .filter((a) => a.isLight)
    .map((l) => [l, l.intensity]);
  for (let [l, i] of oldLights) l.intensity = i * 0.61;
  const old = scene.background;
  scene.background = new T.Color(0xefe9e0);
  const views = [
    [[-0.74, 1.74, 3.98], [0.0, 0.93, -0.4], 75],
    [[-0.83, 1.37, 0.79], [1.13, 0.83, -1.18], 54],
    [[-0.26, 1.34, 1.26], [-0.25, 1.12, -1.82], 74],
    [[-1.22, 1.57, 1.62], [0.97, 1.03, 0.43], 68],
    [[0.4, 1.52, 1.46], [-0.32, 0.44, 0.13], 56],
    [[0, 6.6, 0.01], [0, 0, 0], 58],
    [[1.37, 1.43, 0.1], [-1.4, 1.35, 0], 85],
  ];
  function set(index) {
    let [p, t, f] = views[index];
    cam.position.fromArray(p);
    cam.rotation.order = 'YXZ';
    cam.lookAt(...t);
    cam.fov = f;
    ceiling.visible = index !== 5;
    update();
  }
  function update() {
    front.visible = cam.position.z < 1.99 && cam.position.y < 3;
    ceiling.visible = cam.position.y < 3;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  function drag(x, y) {
    cam.rotation.y -= x * 0.004;
    cam.rotation.x = T.MathUtils.clamp(
      cam.rotation.x - y * 0.004,
      -1.565,
      1.45,
    );
    update();
  }
  function walk(d) {
    const v = cam.getWorldDirection(new V());
    v.y = 0;
    v.normalize();
    cam.position.addScaledVector(v, d);
    cam.position.x = T.MathUtils.clamp(cam.position.x, -1.39, 1.39);
    cam.position.z = T.MathUtils.clamp(cam.position.z, -1.86, 1.92);
    cam.position.y = Math.min(cam.position.y, 1.57);
    update();
  }
  function hit(x, y) {
    ray.setFromCamera({ x: 2 * x - 1, y: 1 - 2 * y }, cam);
    let a = ray.intersectObjects(targets, false).find((r) => {
      const o = r.object,
        n = new V(...o.userData.normal);
      return (
        (o.visible || o === plane) &&
        r.face.normal.dot(n) > 0.86 &&
        r.point.y < 3.005
      );
    });
    if (!a) return null;
    return {
      pt: a.point.clone(),
      normal: new V(...a.object.userData.normal),
      name: a.object.userData.key,
    };
  }
  set(0);
  return {
    set,
    drag,
    walk,
    hit,
    update,
    stop() {
      for (let [l, i] of oldLights) l.intensity = i;
      renderer.shadowMap.enabled = false;
      scene.background = old;
      scene.remove(group);
      sun.shadow.dispose();
      dispose(group);
    },
  };
}
