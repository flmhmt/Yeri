import * as T from 'three';
const V = T.Vector3;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function inside(p, poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      ok = !ok;
  }
  return ok;
}
function crosses(a, b, c, d) {
  const turn = (p, q, r) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}
function valid(ps) {
  let area = 0;
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i],
      b = ps[(i + 1) % ps.length];
    area += a.x * b.y - a.y * b.x;
    for (let j = i + 2; j < ps.length; j++)
      if (crosses(a, b, ps[j], ps[(j + 1) % ps.length])) return false;
  }
  return Math.abs(area) > 0.0002;
}
function plane(data, index) {
  const points = data.points || data,
    vs = points.map((p) => new V(...p));
  if (vs.length < 3) return;
  let normal = new V();
  for (let i = 0; i < vs.length; i++)
    normal.add(new V().crossVectors(vs[i], vs[(i + 1) % vs.length]));
  if (normal.lengthSq() < 1e-12) return;
  normal.normalize();
  const wall = data.wall ?? Math.abs(normal.y) < 0.5;
  const drop = Math.abs(normal.x) > Math.abs(normal.z);
  const flat = (v) => ({
    x: wall ? (drop ? v.z : v.x) : v.x,
    y: wall ? v.y : v.z,
  });
  return {
    id: data.id ?? index + 1,
    merged: data.merged || [],
    points,
    wall,
    flat,
    shape: vs.map(flat),
    eq: new T.Plane().setFromNormalAndCoplanarPoint(normal, vs[0]),
  };
}
export function surfaces({ notify, drawOutline, clip, project }) {
  let selectedWall = false,
    all = [],
    filter = 'any',
    focus = null,
    drag = null,
    mode = 'select',
    id = 0,
    vertices = [],
    active = false,
    aim = null,
    cam,
    W,
    H;
  const chosen = () => all.find((x) => x.id === id || x.merged.includes(id));
  function clear() {
    mode = 'select';
    filter = 'any';
    focus = drag = aim = null;
    id = 0;
    vertices = [];
    active = false;
  }
  function update(planes, camera, w, h) {
    cam = camera;
    W = w;
    H = h;
    all = planes.map(plane).filter(Boolean);
    let p = chosen();
    if (p) {
      id = p.id;
      selectedWall = p.wall;
    }
  }
  function filtered() {
    return all.filter(
      (p) => filter === 'any' || p.wall === (filter === 'wall'),
    );
  }
  function pointOn(p, pt) {
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: (2 * pt.x) / W - 1, y: 1 - (2 * pt.y) / H }, cam);
    const v = ray.ray.intersectPlane(p.eq, new V());
    if (!v || !inside(p.flat(v), p.shape)) return null;
    return v;
  }
  function allowed(v, p = chosen()) {
    if (!p || !v) return false;
    const q = p.flat(v);
    return (
      inside(q, p.shape) &&
      (!vertices.length || inside(q, vertices.map(p.flat)))
    );
  }
  function target() {
    let p = chosen();
    if (aim === false || !active || !p || !cam) return null;
    let v = aim
      ? p.eq.projectPoint(aim, new V())
      : pointOn(p, { x: W / 2, y: H / 2 });
    if (!allowed(v, p)) return null;
    const t = project(v.toArray());
    return t && t.x >= 0 && t.y >= 0 && t.x < W && t.y < H ? v : null;
  }
  function tap(pt) {
    if (mode === 'focus') return;
    if (active || mode === 'draw') {
      const p = chosen(),
        v = p && pointOn(p, pt);
      if (active) aim = false;
      if (!v) return notify('İşaretli yüzeyin içine dokun.');
      if (active) {
        if (!allowed(v, p))
          return notify('Turuncu sınırın içinde bir nokta seç.');
        aim = v;
        return;
      }
      if (vertices.length >= 16)
        return notify('En fazla 16 köşe seçebilirsin.');
      if (vertices.some((q) => q.distanceTo(v) < 0.005))
        return notify('Biraz daha uzağa dokun.');
      vertices.push(v);
      return;
    }
    if (focus && !inside(pt, focus))
      return notify('Önce çerçevenin içindeki yüzeyi seç.');
    let hits = filtered()
      .map((p) => [p, pointOn(p, pt)])
      .filter((a) => a[1])
      .sort(
        (a, b) => a[1].distanceTo(cam.position) - b[1].distanceTo(cam.position),
      );
    if (!hits.length)
      return notify('Burada yüzey yok. Kamerayı yavaşça yana kaydır.');
    const index = hits.findIndex(([p]) => p.id === id);
    id = hits[(index + 1) % hits.length][0].id;
    vertices = [];
    focus = null;
    if (hits.length > 1)
      notify('Üst üste yüzeyler var. Geçiş için tekrar dokun.');
  }
  function start() {
    active = false;
    aim = null;
    mode = vertices.length ? 'draw' : 'select';
    focus = drag = null;
  }
  function command(action) {
    if (action === 'zoneClear') {
      clear();
      return 'leave';
    }
    if (action === 'zoneFollow') {
      aim = null;
      return 'follow';
    }
    if (action === 'zoneReset') {
      clear();
      return;
    }
    if (action === 'zoneFocus') {
      const prior = filter;
      clear();
      filter = prior;
      mode = 'focus';
      return;
    }
    if (['zoneAny', 'zoneWall', 'zoneFlat'].includes(action)) {
      filter = action.slice(4).toLowerCase();
      id = 0;
      vertices = [];
      mode = 'select';
      return;
    }
    if (action === 'zoneDraw') {
      mode = 'draw';
      vertices = [];
      return;
    }
    if (action === 'zoneUndo') {
      vertices.pop();
      return;
    }
    if (action === 'zoneFull') {
      mode = 'select';
      vertices = [];
      return;
    }
    if (action === 'zoneUse') {
      let p = chosen();
      if (!p) return notify('Seçili yüzeyi kameraya tekrar göster.');
      if (
        mode === 'draw' &&
        (vertices.length < 3 || !valid(vertices.map(p.flat)))
      )
        return notify('En az 3 köşe seç. Çizgiler kesişmesin.');
      if (vertices.some((v) => !inside(p.flat(v), p.shape)))
        return notify('Köşeler yüzey dışına çıktı. Tekrar seç.');
      selectedWall = p.wall;
      active = true;
      aim = null;
      focus = null;
      return 'use';
    }
  }
  function gesture(e) {
    const pt = { x: e.clientX, y: e.clientY };
    if (mode !== 'focus') return false;
    if (e.type === 'pointerdown') {
      drag = pt;
      focus = null;
    } else if (e.type === 'pointercancel') {
      drag = focus = null;
    } else if (drag) {
      focus = [drag, { x: pt.x, y: drag.y }, pt, { x: drag.x, y: pt.y }];
      if (e.type === 'pointerup') {
        if (Math.abs(pt.x - drag.x) < 35 || Math.abs(pt.y - drag.y) < 35) {
          focus = null;
          notify('Daha geniş bir dikdörtgen çiz.');
        } else mode = 'select';
        drag = null;
      }
    }
    return true;
  }
  function render(ctx, scanning) {
    const pick = chosen();
    ctx.save();
    if (focus && scanning) {
      const a = focus[0],
        b = focus[2];
      ctx.fillStyle = '#090d11ad';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.fill('evenodd');
      drawOutline(focus, '#fff', '#ffffff09');
      ctx.clip();
    }
    if (scanning && mode !== 'draw') {
      for (let p of filtered())
        if (p !== pick) drawOutline(clip(p.points), '#85ffeb', '#26d3aa25');
    }
    if (pick) {
      drawOutline(
        clip(pick.points),
        vertices.length ? '#86ffdd' : '#ff8c4a',
        vertices.length ? '#27dbb820' : scanning ? '#ef682538' : '#ff751410',
      );
      const ps = vertices.map((v) => project(v.toArray()));
      if (ps.length >= 3)
        drawOutline(
          clip(vertices.map((v) => v.toArray())),
          '#ff8034',
          '#ff7b2528',
        );
      if (scanning) {
        if (ps.length === 2 && ps.every(Boolean)) {
          ctx.beginPath();
          ctx.moveTo(ps[0].x, ps[0].y);
          ctx.lineTo(ps[1].x, ps[1].y);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ff8034';
          ctx.stroke();
        }
        ps.forEach((p, i) => {
          if (!p) return;
          ctx.fillStyle = '#ea501a';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 11, 0, 7);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.stroke();
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'white';
          ctx.fillText(i + 1, p.x, p.y + 4);
        });
      }
    }
    ctx.restore();
  }
  function status() {
    if (mode === 'focus') return 'Parmağını sürükle · Tarama çerçevesi çiz';
    let p = chosen();
    if (id && !p) return 'Yüzey izlenemiyor · Geri dön veya yeniden seç';
    if (active && aim === false) return 'Alan içine dokun veya Merkeze al seç';
    if (active)
      return target()
        ? aim
          ? 'Nokta seçildi · Sabitle veya başka yere dokun'
          : 'Alan içinde bir yere dokun veya sabitle'
        : 'Turuncu alana yönel veya içine dokun';
    if (p)
      return (
        (p.wall ? 'Duvar' : 'Yatay yüzey') +
        ' · ' +
        (mode === 'draw'
          ? vertices.length + ' köşe · Sınır için dokun'
          : 'Turuncu alan seçildi')
      );
    if (focus) return 'Çerçeve içinde bir yüzeye dokun';
    return filtered().length
      ? 'Yeşil yüzeye dokun · ' + filtered().length + ' yüzey'
      : 'Kamerayı yüzey boyunca yavaşça gezdir';
  }
  function ui(btn, yes, existing) {
    const b = (a, t, on) => btn('zone' + a, t, '', on ? 'on' : '');
    const options =
      mode === 'focus'
        ? b('Reset', 'Çerçeveden çık')
        : id
          ? b('Reset', 'Yeniden seç') +
            b('Full', 'Tüm yüzey', mode === 'select') +
            (mode === 'draw' ? b('Undo', 'Geri al') : b('Draw', 'Sınır çiz'))
          : b('Any', 'Tümü', filter === 'any') +
            b('Flat', 'Yatay', filter === 'flat') +
            b('Wall', 'Duvar', filter === 'wall') +
            (focus ? b('Reset', 'Temizle') : b('Focus', 'Çerçeve çiz'));
    return (
      '<div class="strip zone">' +
      options +
      '</div><div class="pair">' +
      btn('done', 'Vazgeç', 'x', 'secondary') +
      (id
        ? yes('zoneUse', existing ? 'Alanı kullan' : 'Ürün seç', 'check')
        : btn('zoneClear', 'Serbest devam', '', 'secondary')) +
      '</div>'
    );
  }
  function normal(camera) {
    const p = chosen(),
      n = p.eq.normal.clone();
    if (p.eq.distanceToPoint(camera) < 0) n.negate();
    return n.setY(0).normalize();
  }
  return {
    normal,
    get active() {
      return active;
    },
    get id() {
      return id;
    },
    get picked() {
      return !!aim;
    },
    get wall() {
      return selectedWall;
    },
    clear,
    update,
    tap,
    start,
    command,
    gesture,
    render,
    status,
    ui,
    target,
  };
}
