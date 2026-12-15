import * as T from 'three';
// Offsets stay in millimetres, in the axes captured at placement, never the moving camera axes.
const keys = ['rightMM', 'upMM', 'depthMM', 'yaw', 'pitch', 'roll'];
const steps = [
  [5, 10, 20, 50, 100],
  [0.1, 0.5, 1, 5, 15],
];
const unit = [' mm', '°'];
const axes = [
  ['Sol', 'Sağ'],
  ['Aşağı', 'Yukarı'],
  ['Geri', 'İleri'],
  ['Sola çevir', 'Sağa çevir'],
  ['Arkaya eğ', 'Öne eğ'],
  ['Sola yatır', 'Sağa yatır'],
];
const format = (n) => Number(n.toFixed(2)).toLocaleString('tr-TR');
const values = (o) => keys.map((k) => o[k] || 0);
function restore(o, v) {
  keys.forEach((k, i) => (o[k] = v[i]));
}
export function zeroPosition(o) {
  o.rightMM = o.upMM = o.depthMM = 0;
}
export function offset(o) {
  const root = o.root;
  if (o.rightMM) root.translateX(o.rightMM / 1000);
  if (o.upMM) root.translateY(o.upMM / 1000);
  if (o.depthMM) root.translateZ(o.depthMM / 1000);
}
// Express a four-point mesh in its own basis, rotating about its centre.
export function patchBasis(g, p) {
  const x = p[1].clone().sub(p[0]).normalize(),
    y = p[0].clone().sub(p[3]),
    z = new T.Vector3().crossVectors(x, y).normalize();
  if (z.lengthSq() < 0.5)
    return { delta: new T.Vector3(), q: new T.Quaternion() };
  y.crossVectors(z, x).normalize();
  const delta = p
    .reduce((sum, v) => sum.add(v), new T.Vector3())
    .multiplyScalar(0.25)
    .sub(p[0]);
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(x, y, z),
  );
  g.translate(-delta.x, -delta.y, -delta.z);
  g.applyQuaternion(q.clone().invert());
  g.computeVertexNormals();
  return { q, delta };
}
export function precision() {
  let above = false,
    tab = 0,
    indices = [0, 1],
    initial,
    history = [];
  function open(o) {
    above = false;
    tab = 0;
    indices[0] = 0;
    history = [];
    initial = values(o);
  }
  function action(o, id, repeat = false) {
    if (id === 'fineDock') {
      above = !above;
      return;
    }
    if (id === 'fineCancel') {
      restore(o, initial);
      return true;
    }
    if (id === 'fineDone') return true;
    if (id === 'fineUndo') {
      if (history.length) restore(o, history.pop());
      return;
    }
    if (id === 'fineMove' || id === 'fineAngle') {
      tab = +(id === 'fineAngle');
      return;
    }
    if (id.startsWith('fineStep')) {
      indices[tab] = Number(id.slice(8));
      return;
    }
    if (!repeat) history.push(values(o));
    if (history.length > 120) history.shift();
    if (id === 'fineZero') zeroPosition(o);
    else if (id === 'fineLevel') {
      o.pitch = o.roll = 0;
      if (o.wall || o.patch) o.yaw = 0;
    } else if (id === 'fineReset') o.pitch = o.roll = o.yaw = 0;
    else {
      const i = Number(id.at(-1)),
        key = keys[i],
        sign = id.startsWith('fineLess') ? -1 : 1;
      let n = Number(
        ((o[key] || 0) + steps[tab][indices[tab]] * sign).toFixed(4),
      );
      if (i > 2) n = T.MathUtils.euclideanModulo(n + 180, 360) - 180;
      o[key] = Number(n.toFixed(4));
    }
  }
  function html(o) {
    const button = (id, label, cls = '') =>
      '<button data-act="fine' +
      id +
      '" class="' +
      cls +
      '">' +
      label +
      '</button>';
    const row = (i) => {
      const v = o[keys[i]] || 0;
      let pair = axes[i];
      if (i === 2)
        pair = o.wall || o.patch ? ['İçeri', 'Dışarı'] : ['Uzağa', 'Yakına'];
      return (
        '<div class="faxis">' +
        button('Less' + i, '<b>−</b>' + pair[0]) +
        '<output id="fineVal' +
        i +
        '">' +
        (v > 0 ? '+' : '') +
        format(v) +
        unit[tab] +
        '</output>' +
        button('More' + i, pair[1] + '<b>+</b>') +
        '</div>'
      );
    };
    return (
      '<section class="fine' +
      (above ? ' docked' : '') +
      '"><div class="fnav">' +
      button('Move', 'Konum', !tab ? 'chosen' : '') +
      button('Angle', 'Açı', tab ? 'chosen' : '') +
      button('Undo', '↶ Geri al', history.length ? '' : 'muted') +
      button('Dock', above ? '↓ Alta' : '↑ Üste', 'dock') +
      '</div><div class="fsteps">' +
      steps[tab]
        .map((n, i) =>
          button(
            'Step' + i,
            format(n) + unit[tab],
            indices[tab] === i ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div>' +
      [0, 1, 2].map((i) => row(3 * tab + i)).join('') +
      '<div class="fend">' +
      button('Cancel', 'Vazgeç') +
      (tab
        ? button('Level', 'Düzleştir') + button('Reset', 'Sıfırla')
        : button('Zero', 'Konumu sıfırla')) +
      button('Done', 'Uygula', 'apply') +
      '</div></section>'
    );
  }
  function bind(panel, getItem, render) {
    let held = null,
      timer = 0;
    function stop() {
      clearTimeout(timer);
      held = null;
    }
    function run(repeat) {
      const h = held;
      if (!h || !h.el.isConnected || document.hidden || getItem() !== h.item)
        return stop();
      action(h.item, h.id, repeat);
      const i = Number(h.id.at(-1)),
        v = h.item[keys[i]] || 0;
      document.getElementById('fineVal' + i).textContent =
        (v > 0 ? '+' : '') + format(v) + unit[tab];
      panel.querySelector('[data-act="fineUndo"]').classList.remove('muted');
      render();
      timer = setTimeout(
        () => run(true),
        !repeat ? 380 : performance.now() - h.time > 1600 ? 80 : 140,
      );
    }
    panel.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.faxis button');
      if (!el || held || e.button !== 0 || !getItem()) return;
      e.preventDefault();
      held = {
        el,
        item: getItem(),
        id: el.dataset.act,
        pid: e.pointerId,
        time: performance.now(),
      };
      el.setPointerCapture(e.pointerId);
      run(false);
    });
    panel.addEventListener(
      'click',
      (e) => {
        if (
          e.target.closest('.faxis button') &&
          (e.detail > 0 ||
            e.pointerType ||
            e.sourceCapabilities?.firesTouchEvents)
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    panel.addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.pid) return;
      const b = held.el.getBoundingClientRect();
      if (
        e.clientX < b.left - 10 ||
        e.clientX > b.right + 10 ||
        e.clientY < b.top - 10 ||
        e.clientY > b.bottom + 10
      )
        stop();
    });
    for (let type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      panel.addEventListener(type, (e) => {
        if (e.pointerId === held?.pid) stop();
      });
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', stop);
  }
  return { open, action, html, bind };
}
