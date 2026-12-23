'use strict';
const roadTiles = [],
  roadGroups = new Map(),
  ads3D = [],
  blocks = [],
  streets = [],
  batches = new Map(),
  markers = [],
  graph = new Map(),
  billboards = [],
  smokestacks = [],
  signals = [],
  citizens = [],
  worldCars = [];
const unlit = new T.MeshBasicMaterial({ color: 0xffffff }),
  lit = new T.MeshLambertMaterial({ color: 0xffffff });
const dummy = new T.Object3D();
const gridKey = (x, z) => Math.round(x) + ',' + Math.round(z);
function nodeAt(p) {
  let key = gridKey(p.x, p.z);
  if (!graph.has(key)) graph.set(key, { ...p, key, links: [] });
  return graph.get(key);
}
function batch(x, y, z, w, h, l, color, ry = 0, mat = unlit, rx = 0, rz = 0) {
  let key = mat.uuid + '|' + floor(x / 280) + '|' + floor(z / 280);
  if (!batches.has(key)) batches.set(key, { mat, items: [] });
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, l);
  dummy.rotation.set(rx, ry, rz, 'YXZ');
  dummy.updateMatrix();
  batches.get(key).items.push([dummy.matrix.clone(), new T.Color(color)]);
}
function flushWorld() {
  for (let { mat, items } of batches.values()) {
    let inst = new T.InstancedMesh(cubeGeo, mat, items.length);
    items.forEach(([m, c], i) => {
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, c);
    });
    inst.computeBoundingSphere();
    scene.add(inst);
    blocks.push(inst);
  }
  batches.clear();
}
function pathPoint(x, z, y = 0) {
  return { x, z, y };
}
const point = pathPoint;
function pathLen(points) {
  let lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths.at(-1) + dist(points[i - 1], points[i]));
  return { points, lengths, length: lengths.at(-1) };
}
function along(path, d, side = 0) {
  d = clamp(d, 0, path.length);
  let j = 1;
  while (j < path.points.length - 1 && path.lengths[j] < d) j++;
  let a = path.points[j - 1],
    b = path.points[j],
    len = path.lengths[j] - path.lengths[j - 1],
    t = (d - path.lengths[j - 1]) / (len || 1);
  let yaw = angleTo(a, b);
  return {
    x: mix(a.x, b.x, t) + cos(yaw) * side,
    z: mix(a.z, b.z, t) + sin(yaw) * side,
    y: mix(a.y, b.y, t),
    yaw,
    pitch: atan2(b.y - a.y, len),
  };
}
function closest(p, a, b) {
  let x = b.x - a.x,
    z = b.z - a.z,
    t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1), 0, 1);
  let dx = p.x - a.x - t * x,
    dz = p.z - a.z - t * z;
  return { t, x: p.x - dx, z: p.z - dz, d: hypot(dx, dz), y: mix(a.y, b.y, t) };
}
const byCell = new Map(),
  cellKey = (x, z) => floor(x / 50) + 1000 * floor(z / 50);
function surface(p) {
  let best = null;
  for (let e of byCell.get(cellKey(p.x, p.z)) || streets) {
    let q = closest(p, e.a, e.b),
      edge = q.d - e.width;
    if (!best || edge < best.edge) best = { ...q, edge, e };
  }
  return best;
}
function roadStrip(points, width, id, lines = true) {
  if (width > 7) width *= width > 14 ? 1.15 : 1.3;
  let pos = [],
    ix = [];
  for (let i = 0; i < points.length; i++) {
    let a = points[i],
      b = points[i + 1],
      last = points[i - 1],
      yaw = angleTo(last || a, b || a);
    for (let s of [-1, 1])
      pos.push(a.x + s * (width + 0.4) * cos(yaw), a.y, a.z + s * (width + 0.4) * sin(yaw));
    if (!b) break;
    let k = i * 2;
    ix.push(k, k + 1, k + 2, k + 1, k + 2, k + 3);
    let len = dist(a, b),
      e = { a, b, id, width, len, heading: angleTo(a, b) };
    streets.push(e);
    let n = nodeAt(a),
      m = nodeAt(b);
    n.links.push({ n: m, len });
    m.links.push({ n, len });
    for (let x = floor((min(a.x, b.x) - width - 6) / 50); x <= floor((max(a.x, b.x) + width + 6) / 50); x++)
      for (
        let z = floor((min(a.z, b.z) - width - 6) / 50);
        z <= floor((max(a.z, b.z) + width + 6) / 50);
        z++
      ) {
        let key = x + 1000 * z;
        if (!byCell.has(key)) byCell.set(key, []);
        byCell.get(key).push(e);
      }
    if (!lines) continue;
    let cut = id === 4 ? 0 : id === 3 ? 0 : 12,
      run = len - cut * 2,
      mid = along(pathLen([a, b]), len / 2);
    function stripe(d, w, l, c, y = 0.022, h = 0.025, t = 0) {
      batch(
        mid.x + cos(mid.yaw) * d + sin(mid.yaw) * t,
        mid.y + y + (t * (b.y - a.y)) / len,
        mid.z + sin(mid.yaw) * d - cos(mid.yaw) * t,
        w,
        h,
        l,
        c,
        -mid.yaw,
        unlit,
        mid.pitch,
      );
    }
    for (let s of [-1, 1]) {
      stripe((width - 0.48) * s, 0.115, run, 0x7d879f);
      if (id === 4 || id === 3) {
        // Leave the connectors clear on the inside of the loop.
        if (id === 4 || min(abs(mid.x), abs(mid.z)) > 20 || len > 120) {
          stripe(width * s, 0.27, len + 0.32, 0x333246, 0.46, 0.81);
          stripe(width * s, 0.29, len + 0.32, id === 4 ? 0xff9259 : 0x1374e4, 0.89, 0.07);
        }
      }
    }
    if (id !== 1) {
      stripe(0, 0.14, run, 0xe09c41);
      for (let s of [-1, 1])
        for (let j = 4; j < run; j += 11)
          stripe(s * (width * 0.49), 0.12, min(3, run - j), 0x8b95b5, 0.021, 0.02, j - run / 2);
    }
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  let key = floor(points[0].x / 280) + ',' + floor(points[0].z / 280);
  if (!roadGroups.has(key)) roadGroups.set(key, []);
  roadGroups.get(key).push(g);
  return pathLen(points);
}
function painted(s, w = 512, h = 128, bg = '#151032', fg = '#87ffff') {
  let key = [s, w, h, bg, fg].join('|');
  if (cache.has(key)) return cache.get(key);
  let map = canvasMap(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.strokeStyle = fg;
    g.lineWidth = 5;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.font = 'italic 900 ' + round(h * 0.62) + 'px Arial';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(s, w / 2, h * 0.54, w * 0.9);
  });
  let mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  cache.set(key, mat);
  return mat;
}
function sign(x, y, z, yaw, w, h, text, bg, fg) {
  let o = mesh(scene, planeGeo, painted(text, 512, 128, bg, fg), x, y, z);
  o.rotation.y = yaw;
  o.scale.set(w, h, 1);
  ads3D.push(o);
  return o;
}
function windowMat(warm) {
  let map = canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = warm ? '#201825' : '#11112a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++)
      for (let k = 0; k < 20; k++) {
        g.fillStyle =
          rand() < 0.42
            ? pick(
                warm
                  ? ['#cc7644', '#96623c', '#ffcf84']
                  : ['#596aa2', '#434589', '#9dbff5', '#605689', '#3176cc', '#fac692'],
              )
            : '#191c38';
        g.fillRect(i * 23 + 4, k * 25 + 4, 16, 14);
        g.fillStyle = '#080c2255';
        g.fillRect(i * 23 + 10, k * 25 + 3, 2, 18);
      }
  });
  return new T.MeshBasicMaterial({ map });
}
const coldFacades = windowMat(false),
  warmFacades = windowMat(true);
const neon = [0x00f7fa, 0xed168b, 0x5454ff, 0xe031ff, 0x55bfff];
const ads = [
  'LUMA 24',
  'NIGHT RUN',
  '音 速',
  'PULSE',
  'RAMEN',
  'KAI WORKS',
  '電 光',
  'ORBIT',
  'NEO FM',
  'SORA',
  'MIDCITY',
];
function lampPost(x, z, y = 0, hue = 0xb1dcff, height = 7) {
  batch(x, y + height / 2, z, 0.11, height, 0.11, 0x384267);
  batch(x, y + height, z, 0.71, 0.18, 0.51, hue);
  batch(x, y + height * 0.52, z, 0.14, 1.45, 0.14, hue);
  let tint = neon[abs(floor(x * 0.13 + z * 0.07)) % neon.length];
  batch(x + 0.42, y + height * 0.72, z, 0.68, 2.1, 0.06, tint);
  batch(x, y + 0.16, z, 1.5, 0.05, 1.5, tint);
}
function building(x, z, w, l, h, id) {
  let warm = id === 1 || id === 2,
    accent = ((w *= 0.84), (l *= 0.84), warm) ? pick([0xff833e, 0xffc564, 0xf84034]) : pick(neon);
  batch(x, 0.08, z, w + 3.8, 0.27, l + 3.8, 0x272439);
  batch(x, h / 2 + 1, z, w, h, l, 0xffffff, 0, warm ? warmFacades : coldFacades);
  batch(x, 2.75, z, w + 0.45, 5.5, l + 0.45, 0x0c1027);
  batch(x, 5.59, z, w + 0.5, 0.19, l + 0.5, accent);
  batch(x, h + 1, z, w + 0.2, 0.19, l + 0.2, accent);
  batch(x, h + 2.1, z, w * 0.49, 2, l * 0.42, 0x161938);
  detailBuilding(x, z, w, l, h, warm, accent);
  for (let s of [-1, 1]) {
    batch(x + s * w * 0.495, h * 0.45 + 5, z + s * l * 0.5, 0.28, h * 0.9, 0.29, accent);
    for (let j = -2; j <= 2; j++) {
      batch(x + w * j * 0.18, 2.39, z + s * (l / 2 + 0.26), w * 0.16, 3.95, 0.08, warm ? 0xb46038 : 0x19315e);
      batch(x + s * (w / 2 + 0.26), 2.39, z + l * j * 0.18, 0.08, 3.95, l * 0.16, warm ? 0xa04a31 : 0x2b2a61);
    }
  }
}
// Extra depth: ledges, set-back crowns, blade signs, rooftop beacons and light spilling onto the pavement.
function detailBuilding(x, z, w, l, h, warm, accent) {
  const v = abs(round(x * 7 + z * 13));
  for (let y = 11; y < h - 2; y += 7 + (v % 3)) batch(x, y, z, w + 0.35, 0.22, l + 0.35, 0x20243f);
  if (h > 24) {
    const top = h * (0.16 + (v % 4) * 0.04);
    batch(x, h + 1 + top / 2, z, w * 0.66, top, l * 0.66, 0xffffff, 0, warm ? warmFacades : coldFacades);
    batch(x, h + 1 + top, z, w * 0.68, 0.25, l * 0.68, accent);
    batch(x, h + top + 4, z, 0.16, 6, 0.16, 0x59618a);
    batch(x, h + top + 7, z, 0.45, 0.45, 0.45, 0xff2448);
  }
  // Lit shopfronts with awnings along the pavement.
  for (let s of [-1, 1])
    for (let j = -2; j <= 2; j++) {
      const n = abs(v + j * 3 + s),
        glow = [0xa87c4a, 0x3f8d9e, 0x98496f, 0x222c56][n % 4],
        awning = neon[n % neon.length];
      batch(x + s * (w / 2 + 0.32), 1.9, z + l * j * 0.18, 0.06, 2.3, l * 0.12, glow);
      batch(x + s * (w / 2 + 0.6), 3.35, z + l * j * 0.18, 0.7, 0.18, l * 0.15, awning);
      batch(x + w * j * 0.18, 1.9, z + s * (l / 2 + 0.32), w * 0.12, 2.3, 0.06, glow);
      batch(x + w * j * 0.18, 3.35, z + s * (l / 2 + 0.6), w * 0.15, 0.18, 0.7, awning);
    }
  for (let s of [-1, 1]) {
    const tone = neon[(v + s + 5) % neon.length];
    batch(x + s * (w / 2 + 0.55), 9 + (v % 5), z - s * l * 0.28, 0.9, 5, 0.22, tone);
    batch(x + s * (w / 2 + 1.1), 0.24, z, 1.9, 0.03, l * 0.8, warm ? 0x6a3428 : 0x233066);
    batch(x, 0.24, z + s * (l / 2 + 1.1), w * 0.8, 0.03, 1.9, warm ? 0x6a3428 : 0x233066);
  }
}
function cornerArt(x, z, side, id) {
  let pink = side < 0,
    bright = id === 1 ? '#ffac53' : pink ? '#ff267f' : '#26dcff';
  let names = id === 1 ? ['YAKI', '屋 台', 'NOODLES', '桜 酒'] : ads;
  let y = 7 + rand() * 4;
  sign(x, y, z, (-side * PI) / 2, 13, 3.2, pick(names), '#110b28', bright);
  let q = sign(x - side * 0.96, y + 6, z + 6, pink ? 0.26 : -0.26, 6.4, 1.63, pick(names), bright, '#11122a');
  q.rotation.z = PI / 2;
  if (id === 1)
    for (let i = -3; i <= 3; i++)
      batch(x - side * 0.64, 4.28, z + i * 2, 0.56, 0.85, 0.56, i % 2 ? 0xff6123 : 0xffca6c);
  else {
    batch(x - side * 0.9, 8, z - 7, 0.4, 14, 0.4, bright);
    if (rand() < 0.46) {
      let o = sign(x - side * 1.8, y + 9, z, -side * 0.64, 12, 3.1, 'AFTERGLOW', bright, '#0b0825');
      billboards.push({ o, bright, phase: floor(rand() * 3) });
    }
  }
}
function downtown() {
  for (let i = -2; i < 2; i++)
    for (let j = -3; j < 3; j++) {
      const x = i * 140,
        z = j * 140;
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          if (a === 1 && b === 1) continue;
          let bx = x + 31 + a * 39,
            bz = z + 31 + b * 39;
          building(bx, bz, 35, 35, 18 + rand() * 69 + (a === 1 ? 29 : 0), 0);
          if (a !== 1) {
            let side = a === 0 ? 1 : -1;
            cornerArt(bx - side * 18.1, bz, side, 0);
          }
          if (b !== 1 && rand() < 0.66)
            sign(
              bx,
              8,
              bz + (b ? 18 : -18),
              b ? 0 : PI,
              19,
              4.5,
              pick(ads),
              '#1a0d31',
              pick(['#2affff', '#ff3b92', '#b39aff']),
            );
        }
    }
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      let x = i * 140,
        z = j * 140;
      if (j < 3)
        roadStrip([point(x, z), point(x, z + 140)], i === -3 ? 6.7 : 10.8, i === 3 ? 2 : i === -3 ? 1 : 0);
      if (i < 3)
        roadStrip([point(x, z), point(x + 140, z)], i === -3 ? 7.4 : 10.8, i === 2 ? 2 : i === -3 ? 1 : 0);
      if (i === -3 || i === 3) continue;
      if (j < 3) for (let s of [-1, 1]) for (let k = 0; k < 4; k++) lampPost(x + s * 15, z + 17 + 35 * k);
      for (let k = -5; k <= 5; k++)
        for (let s of [-1, 1]) {
          batch(x + 1.58 * k, 0.028, z + s * 12, 0.81, 0.034, 2.25, 0x8d95b2);
          batch(x + s * 12, 0.028, z + 1.58 * k, 2.25, 0.034, 0.81, 0x8d95b2);
        }
    }
  sign(-12.9, 4, 34, PI / 2, 20, 4.6, 'HOME    ///    GARAGE', '#13112e', '#b7ff43');
  sign(140, 5, -14, 0, 26, 5.65, 'KAI   /   WORKS', '#111328', '#64ff9e');
}
function alleys() {
  for (let j = -3; j < 3; j++) {
    let z = j * 140;
    for (let x of [-420, -350])
      for (let k of [0, 70]) {
        let side = x === -420 ? -1 : 1;
        let centerZ = z + k + 35;
        building(x + 35, centerZ, 51, 51, 16 + rand() * 16, 1);
        cornerArt(x + 35 - side * 26, centerZ, side, 1);
        for (let s of [-1, 1]) {
          let bx = -350 + 6 * s;
          lampPost(bx, centerZ - 12, 0, 0xffaa53, 4.5);
          for (let m = 0; m < 5; m++)
            batch(
              -350 + 7.6 * s,
              3.68,
              centerZ - 11 + m * 5.8,
              0.63,
              0.95,
              0.65,
              m % 2 ? 0xff4a18 : 0xffbd5c,
            );
        }
        if (x === -420) {
          roadStrip([point(-350, z + k), point(-350, z + k + 70)], 5.6, 1);
          batch(-350, 5.85, centerZ, 14, 0.047, 0.07, 0x423439);
          for (let m = -4; m <= 4; m++)
            batch(
              -350 + m * 1.42,
              5.47 + abs(m) * 0.07,
              centerZ,
              0.51,
              0.78,
              0.51,
              m % 2 ? 0xff6821 : 0xffdf79,
            );
        }
      }
    roadStrip([point(-420, z + 70), point(-350, z + 70), point(-280, z + 70)], 5.65, 1);
  }
}
function docks() {
  let paints = [0x922b38, 0x1c6684, 0xcc5515, 0x214b57, 0xc4973c, 0x2a4666];
  for (let j = -3; j < 3; j++) {
    let z = j * 140 + 70;
    batch(350, 0.1, z, 117, 0.26, 117, 0x302d38);
    batch(328, 7, z - 23, 65, 14, 61, 0x18253a);
    for (let k = 0; k < 7; k++) {
      batch(298 + k * 9.9, 6, z + 7.7, 8, 9, 0.3, 0x414252);
      batch(298 + k * 9.9, 11.2, z + 8, 7.9, 0.18, 0.38, 0xffbb51);
    }
    sign(328, 14, z + 8, 0, 35, 6, 'BAY  0' + (j + 4), '#281f22', '#ffe17c');
    for (let i = 0; i < 48; i++) {
      let bx = 301 + (i % 8) * 13,
        bz = z + 17 + floor(i / 8) * 7;
      for (let k = 0; k < 1 + floor(rand() * 3); k++) {
        batch(bx, 1.8 + k * 3.32, bz, 12.76, 3.24, 5.72, pick(paints), 0, lit);
        batch(bx, 3.27 + k * 3.32, bz, 12.83, 0.14, 5.87, 0x787171);
      }
    }
    for (let k = 0; k < 4; k++) {
      let bz = z - 53 + k * 35;
      lampPost(408, bz, 0, 0xff9c3a, 9);
      lampPost(432, bz, 0, 0xffbe51, 9);
      batch(431.4, 0.46, bz, 1, 0.88, 35, 0x7f6652);
      batch(431.4, 0.92, bz, 1, 0.09, 34.6, 0xff7f18);
    }
    smokestacks.push(point(408, z + 27, 1));
    let cx = 450;
    for (let k of [-1, 1]) batch(cx + k * 5, 14, z, 2, 28, 4, 0xdd5221, 0, lit, 0, k * 0.23);
    batch(cx + 14, 27, z, 58, 2, 3, 0xc86428);
    batch(cx, 32, z, 4, 12, 4, 0xc26120);
    batch(cx + 19, 32, z, 40, 0.19, 0.19, 0xffbf86, 0, unlit, 0, -0.24);
    batch(cx + 36, 19, z, 0.21, 14, 0.22, 0x617584);
    batch(cx, 38, z, 0.73, 0.62, 0.73, 0xff120a);
  }
  batch(493, -1.76, 0, 122, 1, 875, 0x0c1931);
  for (let k = 0; k < 95; k++)
    batch(444 + rand() * 98, -1.22, rand() * 840 - 420, 2 + rand() * 15, 0.02, 0.15, 0x55567b);
}
function makeLoop() {
  let coords = [];
  function line(x, z) {
    coords.push(point(x, z));
  }
  for (let x = -420; x <= 420; x += 35) line(x, -560);
  function turn(x, z, t) {
    for (let j = 1; j <= 12; j++) {
      let a = t + (j * PI) / 24;
      line(x + 140 * cos(a), z + 140 * sin(a));
    }
  }
  turn(420, -420, -PI / 2);
  for (let z = -385; z <= 420; z += 35) line(560, z);
  turn(420, 420, 0);
  for (let x = 385; x >= -420; x -= 35) line(x, 560);
  turn(-420, 420, PI / 2);
  for (let z = 385; z >= -420; z -= 35) line(-560, z);
  turn(-420, -420, PI);
  let path = roadStrip(coords, 14.5, 3);
  for (let k of [-1, 1]) {
    roadStrip([point(420 * k, 0), point(560 * k, 0)], 10.8, 3);
    roadStrip([point(0, 420 * k), point(0, 560 * k)], 10.8, 3);
  }
  for (let i = 0; i < coords.length; i++) {
    let p = coords[i],
      tunnel = p.x === -560 && abs(p.z) < 363 && abs(p.z) > 50;
    if (i % 2 === 0 && min(abs(p.x), abs(p.z)) > 16)
      for (let s of [-1, 1]) {
        let yaw = angleTo(p, coords[(i + 1) % coords.length]);
        lampPost(p.x + cos(yaw) * 18 * s, p.z + sin(yaw) * 18 * s, 0, 0x79dfff, 9);
      }
    if (tunnel) {
      batch(p.x, 9, p.z, 33, 1, 35.3, 0x171a2b);
      for (let s of [-1, 1]) {
        batch(p.x + s * 15.4, 4, p.z, 1.47, 9.3, 35.4, 0x282340);
        batch(p.x + s * 14.56, 2, p.z, 0.19, 0.28, 35.3, 0x22aaff);
        batch(p.x + s * 7, 8.4, p.z, 0.47, 0.31, 32, 0xc4d6ff);
      }
    }
  }
  // The two viaducts mark the south exit.
  for (let x of [-210, 210]) {
    batch(x, 10, 495, 18, 2, 212, 0x343652);
    for (let z of [451, 522, 592]) {
      batch(x, 4.5, z, 3, 9, 3, 0x2e2f44);
      batch(x, 8.8, z, 17, 0.18, 0.49, 0x86ccff);
    }
    sign(x - 9.1, 12.6, 560, -PI / 2, 25, 5, 'HALO   /   EXIT 01', '#074669', '#e2ffee');
  }
  return path;
}
function makeClimb() {
  let anchors = [
    [0, -560, 0],
    [0, -654, 3],
    [-45, -751, 11],
    [-193, -799, 23],
    [-262, -899, 36],
    [-126, -972, 48],
    [104, -916, 63],
    [228, -1015, 75],
    [84, -1094, 91],
    [-52, -1172, 105],
    [30, -1241, 114],
    [212, -1269, 124],
    [333, -1184, 136],
    [322, -1050, 143],
  ];
  let curve = new T.CatmullRomCurve3(anchors.map(([x, z, y]) => new V(x, y, z)));
  let pts = curve.getSpacedPoints(158).map((p) => point(p.x, p.z, p.y));
  let path = roadStrip(pts, 9, 4);
  for (let i = 1; i < pts.length; i++) {
    let p = pts[i],
      q = pts[i - 1],
      a = angleTo(q, p);
    batch((q.x + p.x) / 2, (p.y + q.y) / 2 - 2, (p.z + q.z) / 2, 19, 3, dist(p, q) + 0.8, 0x282c48, -a);
    if (i % 5 === 0) {
      batch(p.x, p.y / 2 - 2, p.z, 4, max(1, p.y - 2), 4, 0x2a3045);
      lampPost(p.x + 13 * cos(a), p.z + 13 * sin(a), p.y, 0xffd399, 6);
    }
    if (i % 2 === 0) {
      let offset = 16 + rand() * 40;
      let side = cos(a) > 0 ? -1 : 1;
      let x = p.x + cos(a) * side * offset,
        z = p.z + sin(a) * side * offset;
      if (surface({ x, z }).edge < 7) continue;
      batch(x, p.y * 0.5 - 5, z, 14, p.y + 10, 14, 0x252640);
      batch(x, p.y - 1, z, 2, 9, 2, 0x1a192c);
      batch(x, p.y + 4, z, 7, 9, 7, 0x112339, 0.3, lit);
    }
  }
  let end = pts.at(-1);
  batch(end.x, end.y - 1, end.z, 37, 1.58, 30, 0x152137);
  sign(end.x + 11.3, end.y + 3.5, end.z + 9, PI - 0.3, 10, 2.4, 'CLOUDRISE  /  143 M', '#282334', '#ffc880');
  return path;
}
function avenue(x, z) {
  if (z < -575) return 4;
  if (abs(x) > 470 || abs(z) > 470) return 3;
  if (x < -288) return 1;
  if (x > 285) return 2;
  return 0;
}
downtown();
alleys();
docks();
// The central towers stand in the courtyards inside the downtown blocks.
// Their crowns make the street grid recognizable from Cloudrise.
function skyline() {
  const rng = seedRand(800);
  function tower(x, z, w, h, c) {
    let tiers = Math.ceil(h / 68);
    for (let j = 0; j < tiers; j++) {
      let sw = w * (1 - (0.32 * j) / tiers),
        y = (h / tiers) * (j + 0.5);
      batch(x, y, z, sw, h / tiers, sw, 0xffffff, 0, coldFacades);
      batch(x, y + h / tiers / 2, z, sw + 0.5, 1.6, sw + 0.5, c);
      if (j >= tiers - 2)
        for (let s of [-1, 1]) batch(x + s * (sw / 2), y, z - sw / 2, 1.25, h / tiers, 1.25, c);
    }
    batch(x, h + 4, z, w * 0.55, 8, w * 0.55, 0x272342);
    batch(x, h + 9, z, w * 0.56, 2, w * 0.56, c);
    for (let s of [-1, 1]) batch(x, h * 0.62, z + s * (w / 2 + 0.3), w * 0.5, h * 0.09, 0.3, c);
    if (h > 218) {
      batch(x, h + 26, z, 1.6, 42, 1.6, c);
      batch(x, h + 47, z, 3, 3, 3, 0xff1956);
    }
  }
  for (let i = -2; i < 2; i++)
    for (let j = -3; j < 2; j++) {
      const x = i * 140 + 70,
        z = j * 140 + 70;
      let h = i === 0 && j === -2 ? 338 : 120 + rng() * 172;
      tower(x, z, 38, h, neon[floor(rng() * neon.length)]);
    }
  for (let x = -460; x <= 472; x += 47) {
    if (abs(x) < 30) continue;
    tower(x, -459 - rng() * 43, 22 + rng() * 19, 96 + rng() * 158, neon[floor(rng() * neon.length)]);
  }
}
skyline();

// Slow sweeping searchlights over downtown.
const beams = [[-210, -350], [70, -210], [210, 70], [-70, 140]].map(([x, z], i) => {
  const geo = new T.CylinderGeometry(16, 1.5, 420, 12, 1, true);
  geo.translate(0, 210, 0);
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ color: i % 2 ? 0x55e8ff : 0xff55c8, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
  );
  m.position.set(x, 110, z);
  m.onBeforeRender = () => {
    let t = performance.now() / 4000 + i * 1.7;
    m.rotation.set(Math.sin(t) * 0.45, 0, Math.cos(t * 0.8) * 0.45);
    m.updateMatrixWorld();
  };
  scene.add(m);
  return m;
});

const loopPath = makeLoop(),
  climbPath = makeClimb();
// Join mid-block alley shortcuts to the navigation graph.
for (let [key, n] of graph)
  if (n.x >= -420 && n.x <= -280) {
    for (let [dx, dz] of [
      [70, 0],
      [0, 70],
      [-70, 0],
      [0, -70],
    ]) {
      let other = graph.get(gridKey(n.x + dx, n.z + dz));
      if (other && !n.links.some((a) => a.n === other)) n.links.push({ n: other, len: 70 });
    }
  }
function routeTo(a, b) {
  let start,
    end,
    sd = Infinity,
    ed = Infinity;
  for (let n of graph.values()) {
    let d = dist(a, n);
    if (d < sd) {
      start = n;
      sd = d;
    }
    d = dist(b, n);
    if (d < ed) {
      end = n;
      ed = d;
    }
  }
  let todo = [start],
    cost = new Map([[start, 0]]),
    prev = new Map();
  while (todo.length) {
    todo.sort((x, y) => cost.get(y) - cost.get(x));
    let p = todo.pop();
    if (p === end) break;
    for (let l of p.links) {
      let alt = cost.get(p) + l.len;
      if (alt < (cost.get(l.n) ?? Infinity)) {
        cost.set(l.n, alt);
        prev.set(l.n, p);
        todo.push(l.n);
      }
    }
  }
  let pts = [b];
  while (end) {
    pts.unshift(end);
    end = prev.get(end);
  }
  if (pts.length > 1 && dist(a, pts[1]) < dist(pts[0], pts[1])) pts.shift();
  return pts;
}
// Open countryside west of the city: a long loop, a cross road and room to drive off-road.
const wild = [[-750,0],[-900,-450],[-1250,-750],[-1650,-450],[-1700,200],[-1400,700],[-950,600],[-750,0]].map(([x, z]) => point(x, z));
roadStrip([point(-560, 0), point(-750, 0)], 11, 3);
roadStrip(wild, 12, 3);
roadStrip([point(-750, 0), point(-1150, -80), point(-1700, 200)], 9, 3);
{
  const grass = mesh(scene, planeGeo, material(0x17302c, false), -1240, -0.12, -25);
  grass.rotation.x = -PI / 2;
  grass.scale.set(1280, 2100, 1);
  const rng = seedRand(77);
  for (let i = 0; i < 700; i++) {
    let x = -1850 + rng() * 1220,
      z = -1000 + rng() * 1950;
    if (surface({ x, z }).edge < 9) continue;
    let h = 4 + rng() * 7;
    batch(x, h * 0.2, z, 0.7, h * 0.4, 0.7, 0x3a2a24);
    for (let k = 0; k < 3; k++)
      batch(x, h * (0.45 + k * 0.22), z, h * (0.55 - k * 0.14), h * 0.24, h * (0.55 - k * 0.14), [0x1f6b52, 0x27805c, 0x33996a][k], rng());
  }
  for (let i = 0; i < 2200; i++) {
    let x = -1840 + rng() * 1220,
      z = -1000 + rng() * 1940;
    if (surface({ x, z }).edge < 3) continue;
    let s = 0.5 + rng() * 2;
    batch(x, 0, z, s, i % 9 ? 0.25 : s, s, i % 9 ? (i % 2 ? 0x2c5a45 : 0x45703c) : 0x66708c, rng() * 3);
  }
  // Ridge line on the horizon.
  for (let i = 0; i < 26; i++) {
    let z = -1150 + i * 90,
      h = 60 + rng() * 130;
    for (let k = 0; k < 5; k++)
      batch(-1960 - rng() * 40, (h / 5) * (k + 0.5), z, 160 - k * 28, h / 5, 150 - k * 24, k === 4 ? 0xbfd0ff : 0x252b55);
  }
}
// Festival balloons drifting over the island.
[[-750,-220],[-1200,300],[-300,500],[350,-500],[-1500,-500]].forEach(([x, z], i) => {
  const g = new T.Group(),
    hue = [0xff4f7b, 0xffc83d, 0x3df0e0, 0xa46bff, 0x8dff57][i];
  const bag = new T.Mesh(new T.SphereGeometry(16, 14, 10), new T.MeshBasicMaterial({ color: hue }));
  bag.scale.y = 1.2;
  const basket = new T.Mesh(new T.BoxGeometry(5, 4, 5), new T.MeshBasicMaterial({ color: 0x5a3a2a }));
  basket.position.y = -25;
  g.add(bag, basket);
  g.position.set(x, 90 + i * 12, z);
  bag.onBeforeRender = () => (g.position.y = 90 + i * 12 + Math.sin(performance.now() / 2500 + i) * 6);
  scene.add(g);
});

function prepareCity() {
  // Keep the terrain below the driving surface and out of the mirror camera.
  const ground = mesh(scene, planeGeo, material(0x101328, false), 0, -1.96, -300);
  ground.rotation.x = -PI / 2;
  ground.position.x = -623.5;
  ground.scale.set(2453, 3800, 1);
  const east = mesh(scene, planeGeo, ground.material, 1226.5, -11, -300);
  east.rotation.x = -PI / 2;
  east.scale.set(1247, 3800, 1);
  east.layers.set(1);
  ground.layers.set(1);
  for (let list of roadGroups.values()) {
    let xyz = [];
    for (let g of list) {
      let a = g.getAttribute('position');
      for (let j of g.index.array) xyz.push(a.getX(j), a.getY(j), a.getZ(j));
      g.dispose();
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    let m = mesh(scene, g, wet);
    m.layers.set(1);
    roadTiles.push(m);
  }
  roadGroups.clear();
  for (let i = 0; i < 95; i++) {
    let x = rand() * 1450 - 725,
      z = rand() * 1180 - 590;
    if (surface({ x, z }).edge < 40 || x < -600 || max(abs(x), abs(z)) < 626 || (x > 584 && abs(z) < 73)) continue;
    let h = 20 + rand() * 160;
    batch(x, h * 0.5, z, 22 + rand() * 30, h, 35, 0x767a95, 0, coldFacades);
    batch(x, h, z, 19, 0.7, 35, pick(neon));
  }
  flushWorld();
}
prepareCity();
