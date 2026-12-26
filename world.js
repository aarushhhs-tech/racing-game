const footprints = [];
// Countryside features. They live up here so driving, scenery and the race map share them.

const hills = [],
  lakes = [],
  forests = [];
const ground = (x, z) =>
  hills.reduce((y, h) => {
    const d = Math.hypot(x - h.x, z - h.z);
    return d < h.r ? Math.max(y, h.h * Math.cos((d / h.r) * (Math.PI / 2)) ** 2) : y;
  }, 0);
// Lake shores wobble with the angle, and never reach past the lake's nominal radius.
const shore = (l, a) => (l.r * (1 + 0.22 * Math.sin(3 * a + l.x) + 0.12 * Math.sin(5 * a + l.z))) / 1.34;
const inLake = (x, z, gap = 0) =>
  lakes.some((l) => Math.hypot(x - l.x, z - l.z) < shore(l, Math.atan2(z - l.z, x - l.x)) + gap);
// Coastlines: the old city, Midtown and the mainland, with water in the channels between.
const coasts = [
  [[-590,-1330],[-330,-1400],[-80,-1360],[220,-1410],[440,-1290],[600,-1060],[545,-800],[640,-520],[575,-230],[625,60],[560,330],[650,600],[610,930],[380,1000],[90,975],[-240,1005],[-590,985]],
  [[-600,1135],[-330,1118],[-60,1150],[220,1112],[470,1140],[610,1125],[665,1330],[625,1560],[680,1780],[610,2020],[640,2230],[470,2390],[190,2360],[-30,2440],[-270,2370],[-480,2430],[-620,2250],[-570,1980],[-640,1700],[-565,1450]],
  [[-2600,-1400],[-590,-1330],[-640,-1050],[-585,-760],[-615,-430],[-575,-120],[-600,240],[-570,560],[-590,985],[-760,1045],[-960,1110],[-905,1400],[-1010,1700],[-870,2000],[-960,2300],[-900,2550],[-2600,2550]],
];
const curve = (list, step = 45) => {
  const out = [list[0]];
  for (let k = 0; k < list.length - 1; k++) {
    const p0 = list[k - 1] || list[k],
      p1 = list[k],
      p2 = list[k + 1],
      p3 = list[k + 2] || p2,
      n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let m = 1; m <= n; m++) {
      const t = m / n;
      out.push(
        m === n
          ? p2
          : [0, 1].map(
              (i) =>
                0.5 * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t * t * t),
            ),
      );
    }
  }
  return out;
};
'use strict';
// Shared approach dimensions for paint, pedestrians and traffic stopping distance.
const crossingCenter = 15.9, stopLine = 18, trafficStop = stopLine + 2.5;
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
// Index actual ground-level geometry, never map icons or entire parcels.
// A padded cell holds every obstacle that a local collision probe can hit.
const solids = new Map();
function registerSolid(x, y, z, w, h, l, angle) {
  const bottom = y - h / 2,
    top = y + h / 2;
  if (
    bottom > 1.55 ||
    (top < 0.5 && !(x > 600 && bottom < -3 && top > -8.55)) ||
    h < 0.42 ||
    w < 0.15 ||
    l < 0.15 ||
    (w < 0.65 && l < 0.65)
  )
    return;
  const c = cos(angle),
    s = sin(angle),
    u = w / 2,
    v = l / 2;
  const dx = abs(c) * u + abs(s) * v + 1.6,
    dz = abs(s) * u + abs(c) * v + 1.6;
  const box = { x, z, c, s, u, v, bottom, top };
  for (let i = floor((x - dx) / 24); i <= floor((x + dx) / 24); i++)
    for (let j = floor((z - dz) / 24); j <= floor((z + dz) / 24); j++) {
      const key = i + 1000 * j;
      if (!solids.has(key)) solids.set(key, []);
      solids.get(key).push(box);
    }
}
function obstruction(x, z, y, r, head = 1.35) {
  const cell = solids.get(floor(x / 24) + 1000 * floor(z / 24));
  if (!cell) return null;
  let best = null;
  for (const b of cell) {
    if (b.bottom > y + head || b.top < y + 0.38) continue;
    const dx = x - b.x,
      dz = z - b.z,
      a = dx * b.c - dz * b.s,
      t = dx * b.s + dz * b.c;
    if (abs(a) >= b.u + r || abs(t) >= b.v + r) continue;
    let u = a - clamp(a, -b.u, b.u),
      v = t - clamp(t, -b.v, b.v),
      d = hypot(u, v);
    if (d >= r) continue;
    if (d) {
      u /= d;
      v /= d;
    } else if (b.u - abs(a) < b.v - abs(t)) {
      u = a < 0 ? -1 : 1;
      d = abs(a) - b.u;
    } else {
      v = t < 0 ? -1 : 1;
      d = abs(t) - b.v;
    }
    if (!best || r - d > best.depth) best = { nx: u * b.c + v * b.s, nz: v * b.c - u * b.s, depth: r - d };
  }
  return best;
}
const shorelines = coasts.map((c) => curve([...c, c[0]], 60));
function onLand(x, z) {
  if (abs(x) < 510 && (abs(z) < 950 || (z > 1160 && z < 2210))) return true;
  return shorelines.some((loop) => {
    let inside = false;
    for (let i = 1; i < loop.length; i++) {
      const a = loop[i - 1],
        b = loop[i];
      if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])) inside = !inside;
    }
    return inside;
  });
}
function driveHeight(p, q) {
  const deck=ext.deck?.(p);if(deck!=null)return deck;
  if (p.y < -6 && p.x >= 695 && abs(p.z) <= 40) return -9;
  if (q.edge <= 0.42 && (abs(q.y - p.y) < 2 || !q.y)) return q.y;
  if (p.x < -600) return ground(p.x, p.z);
  return 0;
}
function openGround(p, q) {
  if(ext.westBlock?.(p))return false;
  if (q.edge <= 0.4 && abs(q.y - p.y) < 2) return true;
  if (p.y < -1) return p.x > 695 && p.x < 828 && abs(p.z) < 40;
  if (p.y > 1 && q.e.id === 4 && abs(p.y - q.y) < 2) return false;
  return onLand(p.x, p.z);
}

// Keep a handle to each movable part in the existing static instance batches.
const breakawayPosts = [];
let assemblingPost = null;
function startPost(x,y,z) {
  assemblingPost = {x,y,z,parts:[],extras:[]};
  breakawayPosts.push(assemblingPost);
  return assemblingPost;
}
function batch(x, y, z, w, h, l, color, ry = 0, mat = unlit, rx = 0, rz = 0, solid = true) {
  if (!assemblingPost && !rx && !rz && solid) registerSolid(x, y, z, w, h, l, ry);
  let key = mat.uuid + '|' + floor(x / 280) + '|' + floor(z / 280);
  if (!batches.has(key)) batches.set(key, { mat, items: [] });
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, l);
  dummy.rotation.set(rx, ry, rz, 'YXZ');
  dummy.updateMatrix();
  batches.get(key).items.push([dummy.matrix.clone(), new T.Color(color), assemblingPost]);
}
function flushWorld() {
  if (typeof flushKit === 'function') flushKit();
  for (let { mat, items } of batches.values()) {
    let inst = new T.InstancedMesh(cubeGeo, mat, items.length);
    items.forEach(([m, c, post], i) => {
      if (post) post.parts.push({mesh:inst,i,m});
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
    // At stacked crossings choose a reachable deck before comparing widths.
    const penalty=p.y!=null && abs(q.y-p.y)>=2 ? 100 : 0;
    if (!best || edge+penalty < best.score) best = { ...q, edge, e, score:edge+penalty };
  }
  return best;
}
function roadStrip(points, width, id, lines = true) {
  if (width > 7) width *= width > 14 ? 1.15 : 1.3;
  const paintPath = lines ? pathLen(points) : null;
  const markings=[], style=[];
  const setback=id===3 || id===4?0:
    abs(points[0].x)<=420 && abs(points[0].z)<=420 && width>=8 ? stopLine+.5 : 15;
  let pos = [],
    ix = [];
  for (let i = 0; i < points.length; i++) {
    let a = points[i],
      b = points[i + 1],
      last = points[i - 1],
      yaw = angleTo(last || a, b || a);
    // Miter the pavement with the same join on both sides of a bend.
    let join=1;
    if(last && b){
      const incoming=angleTo(last,a), half=delta(angleTo(a,b)-incoming)*.5;
      yaw=incoming+half;
      join=min(1.42,1/max(.01,cos(half)));
    }
    for (let side of [-1,1]){
      const offset=side*(width+.4);
      pos.push(a.x+offset*join*cos(yaw),a.y,a.z+offset*join*sin(yaw));
      markings.push(offset,lines?width:0,paintPath?.lengths[i]||0,paintPath?.length||0);
      style.push(id,setback);
    }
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
    // Trim paint at intersections, not at every bend in a continuous road.
    const trim=setback;
    const start = max(0, trim - paintPath.lengths[i]),
      end = max(0, trim - (paintPath.length - paintPath.lengths[i + 1]));
    const run = len - start - end,
      center = (start - end) / 2;
    if (run < 0.1) continue;
    const mid = along(pathLen([a, b]), len / 2);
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

      if (id === 4) {
        // Leave the common mouth of the elevated return loop open to both lanes.
        if(mid.y>51 && mid.x>1600 && mid.x<1695){
          const x=mid.x+s*width*cos(mid.yaw),z=mid.z+s*width*sin(mid.yaw);
          const loop=points[0].y>50;
          if(loop ? x>=1648 && abs(z+125-(x-1650)*.15)<14 :
            abs(hypot(x-1650,z+150)-25)<14)continue;
        }
        stripe(width * s, 0.27, len + 0.32, 0x333246, 0.46, 0.81);
        stripe(width * s, 0.29, len + 0.32, 0xff9259, 0.89, 0.07);
      }
    }
    // Ground-level streets get paved sidewalks, district-colored curbs, road studs and drain covers.
    if (mid.y === 0 && a.y === b.y && id !== 3 && id !== 4) {
      const kerb = [0x3fbfd0, 0xc8566a, 0x4f9c84, 0xd5b24a, 0xd9d8e6][avenue(mid.x, mid.z)];
      for (let s of [-1, 1]) {
        stripe(s * (width + 1.9), 2.7, run, 0x565570, 0.02, 0.03, center);
        stripe(s * (width + 0.5), 0.24, run, kerb, 0.07, 0.13, center);
        for (let j = 4; j < run; j += 6) stripe(s * (width + 1.9), 2.7, 0.07, 0x37364c, 0.038, 0.008, center + j - run / 2);
        for (let j = 8; j < run; j += 14) stripe(s * (width - 0.95), 0.16, 0.3, 0xffc85a, 0.045, 0.03, center + j - run / 2);
      }
      for (let j = 17; j < run; j += 43) stripe(width * 0.27, 1.05, 1.05, 0x252737, 0.027, 0.012, center + j - run / 2);
    }
    if (id === 1) continue;
    if(id===3)continue;
    // White lane arrows on long urban approaches, aligned with right-hand traffic.
    if (run > 65 && width >= 9 && width < 16 && id !== 4 && mid.y === 0) {
      for (let side of [-1, 1]) {
        const arrow = along(pathLen([a, b]), side > 0 ? len - 29 : 29, side * width * 0.26);
        const dir = side > 0 ? arrow.yaw : arrow.yaw + PI;
        batch(arrow.x, 0.041, arrow.z, 0.27, 0.02, 4.3, 0xc9cfde, -dir);
        for (let hand of [-1, 1]) {
          const off = hand * 0.48;
          batch(
            arrow.x + cos(dir) * off + sin(dir) * 1.48,
            0.042,
            arrow.z + sin(dir) * off - cos(dir) * 1.48,
            0.27,
            0.02,
            1.92,
            0xc9cfde,
            -dir + hand * 0.56,
          );
        }
      }
    }
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('roadData',new T.Float32BufferAttribute(markings,4));
  g.setAttribute('uv',new T.Float32BufferAttribute(style,2));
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
  // Make the reverse side of a double-sided street sign readable in a single draw.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      T.ShaderChunk.map_fragment.replace('vMapUv', '(gl_FrontFacing ? vMapUv : vec2(1.-vMapUv.x,vMapUv.y))'),
    );
  };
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
// Extra facade styles, so neighbouring buildings do not share one window pattern.
function styleMat(bg, lights, cw, ch, gx, gy, odds) {
  const r = seedRand(cw * 31 + ch);
  const map = canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let x = gx / 2; x < w; x += cw + gx)
      for (let y = gy / 2; y < h; y += ch + gy) {
        g.fillStyle = r() < odds ? lights[floor(r() * lights.length)] : '#171b33';
        g.fillRect(x, y, cw, ch);
      }
  });
  return new T.MeshBasicMaterial({ map });
}
const facades = [
  coldFacades,
  warmFacades,
  styleMat('#10202e', ['#7ff0ff', '#4ab8d0'], 250, 12, 6, 14, 0.55), // ribbon windows
  styleMat('#211a2e', ['#ffe0a0', '#d9a860'], 10, 500, 16, 12, 0.6), // tall fins
  styleMat('#4a2c2a', ['#ffcf84', '#e89a5c'], 22, 34, 30, 30, 0.45), // brick, small windows
  styleMat('#2c3350', ['#d6e4ff', '#8fa8e0'], 56, 40, 8, 10, 0.4), // office grid
  styleMat('#141030', ['#ff7ac0', '#a98bff', '#62e6ff'], 26, 18, 6, 8, 0.3), // neon flats
];
// A different rooftop for each roll: tank, spire, stepped peak, helipad, garden or plant room.
function rooftop(x, y, z, w, l, kind, tint) {
  const put = (dx, dy, dz, sw, sh, sl, c, ry = 0) => batch(x + dx, y + dy + sh / 2, z + dz, sw, sh, sl, c, ry);
  put(0, 0, 0, w + 0.6, 0.6, l + 0.6, tint);
  if (kind === 0) {
    for (let s of [-1, 1]) for (let t of [-1, 1]) put(s * 2, 0.6, t * 2, 0.4, 4, 0.4, 0x2a2024);
    put(0, 4.6, 0, 6, 5, 6, 0x8a5a3c);
    put(0, 4.6, 0, 6, 5, 6, 0x7a4c34, PI / 4);
  } else if (kind === 1) {
    put(0, 0.6, 0, w * 0.3, 4, l * 0.3, 0x39406a);
    put(0, 4.6, 0, 0.7, 16, 0.7, 0xc8d4ff);
    put(0, 20.6, 0, 1.4, 1.4, 1.4, 0xff2448);
  } else if (kind === 2) {
    for (let k = 0; k < 6; k++) put(0, 0.6 + k * 1.8, 0, w * (0.9 - k * 0.15), 1.8, l * (0.9 - k * 0.15), tint);
  } else if (kind === 3) {
    put(0, 0.6, 0, w * 0.7, 0.3, l * 0.7, 0x565c74);
    for (let s of [-1, 1]) put(s * 2.5, 0.9, 0, 1, 0.1, 8, 0xffd23f);
    put(0, 0.9, 0, 5, 0.1, 1, 0xffd23f);
  } else if (kind === 4) {
    put(0, 0.6, 0, w * 0.85, 0.4, l * 0.85, 0x2f7a52);
    for (let s of [-1, 1]) for (let t of [-1, 1]) put(s * w * 0.3, 1, t * l * 0.3, 2.6, 2.6, 2.6, 0x3fa06a, 0.6);
  } else {
    put(-w * 0.2, 0.6, 0, w * 0.3, 2.2, l * 0.4, 0x8a90a8);
    put(w * 0.22, 0.6, l * 0.15, w * 0.25, 3.5, l * 0.25, 0x5a607a);
  }
}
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
// Resolve fixture anchors after every road has been laid, including the mountain and track.
const requestedLights=[],roadLights=[];
function lampPost(x,z,y=0,hue=0xb1dcff,height=7){
  requestedLights.push({x,z,y,hue,height});
}
function vacantCurb(x,z){
  // Keep the two east expansion links clear of lamp posts.
  if (x > 565 && (abs(z) < 32 || abs(z - 315) < 32)) return false;
  return surface({x,z}).edge>.42 &&
    !footprints.some(([u,v,w,l])=>abs(x-u)<w/2+.44&&abs(z-v)<l/2+.44);
}
function installLamps(){
  for(let a of requestedLights){
    const q=surface(a);
    if(q.d<.1||q.edge>9||abs(q.y-a.y)>2)continue;
    let nx=(q.x-a.x)/q.d,nz=(q.z-a.z)/q.d;
    const shift=max(0,.85-q.edge);
    const x=a.x-nx*shift,z=a.z-nz*shift,y=q.y,h=a.height;
    if(!vacantCurb(x,z)||roadLights.some(p=>hypot(x-p.x,z-p.z)<12))continue;
    const reach=min(2.9,h*.32),yaw=atan2(nx,nz);
    const fixture = startPost(x,y,z);
    batch(x,y+.38,z,.38,.76,.38,0x212a42);
    batch(x,y+h/2,z,.14,h,.14,0x556584);
    batch(x+nx*reach/2,y+h,z+nz*reach/2,.16,.17,reach+.15,0x69748f,yaw);
    const u=x+nx*reach,v=z+nz*reach;
    batch(u,y+h,v,.68,.21,1.23,0x212b41,yaw);
    batch(u,y+h-.13,v,.55,.085,1.04,a.hue,yaw);
    assemblingPost = null;
    roadLights.push({fixture,x,z,y,u:u+nx*1.5,v:v+nz*1.5,hue:a.hue});
  }
}
// Plantings and seats face the nearest road and share the lamp instance batches.
function furnishCurbs() {
  const random = seedRand(8196);
  for (const lamp of roadLights) {
    if (abs(lamp.y)>.08 || random()>.66) continue;
    const yaw=atan2(lamp.u-lamp.x,lamp.v-lamp.z);
    const dx=cos(yaw), dz=-sin(yaw);
    for (const side of [-1,1]) {
      const x=lamp.x+dx*side*4.5+dz*2.4, z=lamp.z+dz*side*4.5-dx*2.4;
      if (worldCars.some(p=>hypot(p.x-x,p.z-z)<4) || (x>-46 && x<13 && z>24 && z<86) || !onLand(x,z) || ground(x,z)>.1 ||
          surface({x,z}).edge<2 || obstruction(x,z,0,2,5) ||
          breakawayPosts.some(p=>abs(x-p.x)+abs(z-p.z)<4)) continue;
      const post=startPost(x,0,z);
      const piece=(h,w,b,d,color,offset=0,angle=0)=>
        batch(x-dz*offset,h,z+dx*offset,w,b,d,color,yaw+angle,lit);
      if (side<0) {
        post.kind='planter';
        post.radius=.64;
        piece(.27,1.13,.54,1.13,0x929290);
        piece(.56,1.22,.12,1.22,0xb7b1a4);
        piece(1.55,.24,2,.24,0x75513b);
        const h=2.6+random()*.6;
        piece(h,2.1,1.65,1.9,0x226051,0,.4);
        piece(h+.6,1.72,1.4,1.79,random()>.5?0x508449:0x308568,0,-.3);
        piece(h+1.32,1.15,.55,1.17,0x719954,0,.2);
      } else if (random()<.5) {
        post.kind='bin';
        post.radius=.39;
        piece(.5,.63,1,.63,0x344853);
        piece(.87,.66,.09,.66,0xc3a45e);
        piece(1.08,.73,.13,.73,0x657e80);
      } else {
        post.kind='bench';
        post.radius=.36;
        post.ends=[dx*.68,dz*.68];
        for (const sign of [-1,1])
          batch(x+dx*sign*.7,.23,z+dz*sign*.7,.11,.46,.55,0x364050,yaw,lit);
        piece(.49,2,.12,.63,0xb67949);
        piece(.73,2,.44,.09,0x905536,-.27);
      }
      assemblingPost=null;
    }
  }
}
// New York style wooden water tower: steel legs, a round banded tank and a pointed roof.
function waterTower(x, y, z) {
  for (const a of [-0.9, 0.9]) for (const b of [-0.9, 0.9]) batch(x + a, y + 1.3, z + b, 0.18, 2.6, 0.18, 0x2a2d3d);
  // Two crossed boxes read as an eight-sided tank.
  for (const turn of [0, PI / 4]) {
    batch(x, y + 4.3, z, 2.4, 3.4, 2.4, 0x8a5a3c, turn);
    for (const band of [3.2, 4.3, 5.4]) batch(x, y + band, z, 2.5, 0.12, 2.5, 0x33262a, turn);
    [2.7, 1.9, 1.1, 0.4].forEach((s, i) => batch(x, y + 6.15 + i * 0.32, z, s, 0.32, s, 0x4a3a40, turn));
  }
}
function building(x, z, w, l, h, id) {
  const d = avenue(x, z);
  let warm = id === 1 || id === 2,
    accent = ((w *= 0.84), (l *= 0.84), warm) ? pick([0xff833e, 0xffc564, 0xf84034]) : pick(neon);
  footprints.push([x, z, w, l, h + 3]);
  if (typeof kitLot === 'function' && kitLot(x, z, w, l, h, d)) {
    if (d === 1) {
      districtStyle(x,z,w,l,h,d,accent);
      const i=abs(round(z/70))%4, side=x<-350?1:-1;
      const colors=['#ff4ba1','#53f7ff','#db8dff','#ffcf61'];
      const dx=x+side*(w/2+.55);
      sign(dx,8,z,side*PI/2,15,3.4,['KAI   /   夜','SORA  24H','LUMA  CLUB','YUME   /   夢'][i],'#170d29',colors[i]);
      batch(dx,5.9,z,.28,.14,15.6,parseInt(colors[i].slice(1),16));
    }
    if (d===0 && h>30) batch(x,h+.45,z,w,.28,l,0x49baff);
    return;
  }
  batch(x, 0.08, z, w + 3.8, 0.27, l + 3.8, 0x272439);


  batch(x, h / 2 + 1, z, w, h, l, [0xc4e4ff, 0xffc9a8, 0x9fc4b4, 0xffedb0, 0xffffff][d], 0, facades[abs(round(x * 3 + z)) % 7]);
  accent = [0x00f7fa, 0xff4f6d, 0x33d1a0, 0xffd23f, 0xf4f1ff][d];
  batch(x, 2.75, z, w + 0.45, 5.5, l + 0.45, 0x0c1027);
  batch(x, 5.59, z, w + 0.5, 0.19, l + 0.5, accent);
  batch(x, h + 1, z, w + 0.2, 0.19, l + 0.2, accent);
  batch(x, h + 2.1, z, w * 0.49, 2, l * 0.42, 0x161938);
  detailBuilding(x, z, w, l, h, warm, accent);
  districtStyle(x, z, w, l, h, d, accent);
  for (let s of [-1, 1]) {
    batch(x + s * w * 0.495, h * 0.45 + 5, z + s * l * 0.5, 0.28, h * 0.9, 0.29, accent);
    for (let j = -2; j <= 2; j++) {
      batch(x + w * j * 0.18, 2.39, z + s * (l / 2 + 0.26), w * 0.16, 3.95, 0.08, warm ? 0xb46038 : 0x19315e);
      batch(x + s * (w / 2 + 0.26), 2.39, z + l * j * 0.18, 0.08, 3.95, l * 0.16, warm ? 0xa04a31 : 0x2b2a61);
    }
  }
}
// Prism Core spires, Ember Lane marquees, Breakwater stacks, Halo stripes, Cloudrise gardens.
function districtStyle(x, z, w, l, h, d, accent) {
  for (const s of [-1, 1]) {
    const fz = z + s * (l / 2 + 0.45),
      fx = x + s * (w / 2 + 0.45);
    if (d === 0) {
      batch(x + s * w * 0.3, h / 2 + 3, fz, 0.3, h - 6, 0.2, accent);
    } else if (d === 1) {
      batch(x, 6.6, fz, w * 0.85, 1.5, 0.3, 0x8a1f4d);
      for (let j = -4; j <= 4; j++) batch(x + w * j * 0.09, 6.6, fz + s * 0.2, 0.45, 0.45, 0.12, 0xffd58a);
      batch(fx, h * 0.5 + 3, z + l * 0.3, 0.4, h * 0.5, 1.6, 0xff4fa3);
    } else if (d === 2) {
      for (let y = 8; y < h; y += 4.5) batch(x, y, fz, w, 1.3, 0.18, 0x9a5236);
      batch(x + s * w * 0.25, h + 5, z, 2, 8, 2, 0x8b5a48);
      batch(x + s * w * 0.25, h + 9.2, z, 2.3, 0.6, 2.3, 0xe8e0d0);
    } else if (d === 3) {
      for (let j = -4; j <= 4; j++) batch(x + w * j * 0.1, 6.5, fz, w * 0.06, 1.4, 0.2, j % 2 ? 0x15151c : 0xffd23f);
    } else {
      for (let y = 9; y < h - 2; y += 6) {
        batch(x, y, fz + s * 0.4, w * 0.8, 0.2, 1.3, 0xf4f1ff);
        batch(x, y + 0.7, fz + s, w * 0.8, 1, 0.1, 0x9fdcff);
      }
      batch(x + s * w * 0.28, h + 2, z - l * 0.3, 0.4, 2, 0.4, 0x6b4a35);
      batch(x + s * w * 0.28, h + 3.8, z - l * 0.3, 2.6, 2, 2.6, 0x3fae62);
    }
  }
  if (d === 0) batch(x, h + 9, z, 0.7, 15, 0.7, accent);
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
  // Window mullions, framed doorways, a roof parapet, air units and water tanks.
  for (let s of [-1, 1]) {
    for (let j of [-0.3, -0.1, 0.1, 0.3]) {
      batch(x + w * j, h / 2 + 3.6, z + s * (l / 2 + 0.07), 0.16, h - 5, 0.12, 0x2d3252);
      batch(x + s * (w / 2 + 0.07), h / 2 + 3.6, z + l * j, 0.12, h - 5, 0.16, 0x2d3252);
    }
    batch(x, 1.65, z + s * (l / 2 + 0.38), 1.9, 3.1, 0.12, 0x8c93b8);
    batch(x, 1.5, z + s * (l / 2 + 0.46), 1.5, 2.8, 0.1, 0x10142a);
    batch(x + 0.45, 1.5, z + s * (l / 2 + 0.54), 0.08, 0.5, 0.06, 0xffd58a);
    batch(x + s * w * 0.48, h + 1.5, z, 0.25, 0.9, l, 0x343a60);
    batch(x, h + 1.5, z + s * l * 0.48, w, 0.9, 0.25, 0x343a60);
    batch(x + s * w * 0.38, h + 1.6, z + s * l * 0.3, 1.8, 1.1, 1.4, 0x777f9e);
    batch(x + s * w * 0.38, h + 2.2, z + s * l * 0.3, 1.2, 0.12, 0.9, 0x22263d);
  }
  if (v % 3 === 0) {
    waterTower(x - w * 0.3, h + 1, z + l * 0.28);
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
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      let x = i * 140,
        z = j * 140;
      if (j < 3)
        roadStrip(coreLink(false,x,z), i === -3 ? 6.7 : 10.8, i === 3 ? 2 : i === -3 ? 1 : 0);
      if (i < 3)
        roadStrip(coreLink(true,x,z), i === -3 ? 7.4 : 10.8, i === 2 ? 2 : i === -3 ? 1 : 0);
      if (i === -3 || i === 3) continue;
      if (j < 3) {
       const path=pathLen(coreLink(false,x,z));
       for(let s of [-1,1])for(let k=0;k<4;k++){
        const p=along(path,path.length*(k+.5)/4,s*15);
        if(surface(p).edge>.4)lampPost(p.x,p.z)
       }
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
    if (!(typeof kitLot === 'function' && kitLot(328,z-23,65,61,17+(j+3)%3*3,2))) batch(328, 7, z - 23, 65, 14, 61, 0x18253a);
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
      if(abs(bz)<35 || abs(abs(bz)-280)<36)continue;
      batch(431.4, 0.46, bz, 1, 0.88, 35, 0x7f6652);
      batch(431.4, 0.92, bz, 1, 0.09, 34.6, 0xff7f18);
    }
    if (window.KIT?.['construction-barrier0']) for (const dx of [367,373,379]) {
      kitPlace('construction-barrier0',dx,z-48,1,1.15,3,1,0xffffff,.2,true);
      registerSolid(dx,.7,z-48,3,1,1,0);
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
// Freeway interchanges: a street link plus curved slip roads in both directions, with exit signs.
function makeExits() {
  const sides = [
    [(d, t) => point(d, t), 0],
    [(d, t) => point(-d, t), 0],
    [(d, t) => point(t, d), PI / 2],
    [(d, t) => point(t, -d), PI / 2],
  ];
  // Skip any interchange that would run through a building.
  const clear = (path) =>
    path.slice(1).every((b, i) => {
      const a = path[i];
      return [0, 0.2, 0.4, 0.6, 0.8, 1].every((k) => {
        const x = a.x + (b.x - a.x) * k,
          z = a.z + (b.z - a.z) * k;
        return !footprints.some(([u, v, w, l]) => abs(x - u) < w / 2 + 9 && abs(z - v) < l / 2 + 9);
      });
    });
  let exit = 1;
  for (const [at, turn] of sides)
    for (const o of [-280, 280]) {
      const paths = [[at(420, o), at(490, o), at(560, o)]];
      for (const k of [-1, 1])
        paths.push(
          [[490, 0], [505, 8], [525, 28], [545, 52], [560, 70]].map(([d, t]) => at(d, o + k * t)),
        );
      if (!paths.every(clear)) continue;
      paths.forEach((path, i) => roadStrip(path, i ? 6.6 : 9, 3));
      const board = at(582, o - 90);
      sign(board.x, 7, board.z, turn, 15, 4, 'EXIT ' + exit++ + '  ///  CITY', '#0d5c3a', '#ffffff');
    }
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
  makeExits();
  for (let i = 0; i < coords.length; i++) {
    let p = coords[i],
      tunnel = p.x === -560 && abs(p.z) < 363 && abs(p.z) > 50;
    if (i % 2 === 0 && min(abs(p.x), abs(p.z)) > 16)
      for (let s of [-1, 1]) {
        let yaw = angleTo(p, coords[(i + 1) % coords.length]);
        const lx = p.x + cos(yaw) * 18 * s,
          lz = p.z + sin(yaw) * 18 * s;
        if (surface({ x: lx, z: lz }).edge > 1) lampPost(lx, lz, 0, 0x79dfff, 9);
      }
    if (tunnel) {
      batch(p.x, 9, p.z, 33, 1, 35.3, 0x171a2b);
      for (let s of [-1, 1]) {
        if(s===1 && abs(abs(p.z)-280)<=70)continue;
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
buildMetro();
alleys();
docks();
// The central towers stand in the courtyards inside the downtown blocks.
// Their crowns make the street grid recognizable from Cloudrise.
function skyline() {
  const rng = seedRand(800);
  function tower(x, z, w, h, c) {
    if(abs(abs(x)-280)<36)return;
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
// Midtown: long avenues, short cross streets and a diagonal Broadway, reached by a winding country road.
const midX = [-420, -235, -20, 170, 420],
  midZ = [1200, 1310, 1450, 1550, 1700, 1810, 1970, 2070, 2200];
// Streets wander a little so no two blocks match; the north corners stay put for the bridges.
const midNode = (i, j) =>
  j === 0 && (i === 0 || i === 4) ? [midX[i], 1200] : [midX[i] + 30 * sin(j * 0.8 + i) + Math.max(0, j - 3) * 16, midZ[j] + 22 * sin(i * 1.7 + j * 0.4)];
// Long stretches are split up, because GPS expects road nodes at most 140 m apart.
const midRoad = (list, width, id = 0) => {
  const out = [list[0]];
  for (let k = 1; k < list.length; k++) {
    const [ax, az] = list[k - 1],
      [bx, bz] = list[k],
      n = Math.ceil(Math.hypot(bx - ax, bz - az) / 130);
    for (let m = 1; m <= n; m++) out.push([ax + ((bx - ax) * m) / n, az + ((bz - az) * m) / n]);
  }
  roadStrip(out.map(([x, z]) => point(x, z)), width, id);
};
for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) midRoad([midNode(i, j), midNode(i + 1, j)], 6.5);
for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) midRoad([midNode(i, j), midNode(i, j + 1)], 9);
for (let i = 0; i < 4; i++) midRoad([midNode(i, i * 2), midNode(i + 1, i * 2 + 2)], 8);
midRoad(curve([[-950, 600], [-915, 760], [-935, 900], [-870, 1070], [-730, 1190], [-570, 1230], midNode(0, 0)]), 8, 3);
// Two more bridges from the South Coast, then a curving waterfront highway around the east and south.
midRoad(curve([[-600, 900], [-562, 1060], [-500, 1165], midNode(0, 0)]), 9, 3);
midRoad(curve([[600, 900], [582, 1060], [530, 1165], midNode(4, 0)]), 9, 3);
midRoad(curve([midNode(4, 0), [545, 1340], [590, 1600], [560, 1900], [545, 2150], [430, 2300], [200, 2270], [-20, 2340], [-250, 2270], midNode(0, 8)]), 9, 3);
midRoad([midNode(4, 8), [545, 2150]], 8);
// Village lanes and a switchback road into the western foothills.
midRoad(curve([[-900, -450], [-1010, -335], [-1140, -345], [-1240, -230]]), 6.5);
midRoad(curve([[-1700, 200], [-1580, 270], [-1450, 215], [-1340, 320]]), 6.5);
midRoad(curve([[-1400, 700], [-1345, 560], [-1200, 530], [-1105, 410]]), 6.5);
midRoad(curve([[-1650, -450], [-1790, -500], [-1830, -640], [-1740, -730], [-1835, -840], [-1760, -930], [-1840, -990]]), 6.5);
const wild = [[-750,0],[-835,-190],[-815,-330],[-900,-450],[-1040,-640],[-1250,-750],[-1430,-690],[-1520,-520],[-1650,-450],[-1735,-240],[-1640,-40],[-1700,200],[-1570,430],[-1555,610],[-1400,700],[-1210,640],[-1090,680],[-950,600],[-850,420],[-890,210],[-750,0]].map(([x, z]) => point(x, z));
midRoad([[-560, 0], [-750, 0]], 11, 3);
midRoad(curve(wild.map((p) => [p.x, p.z])), 12, 3);
midRoad(curve([[-750, 0], [-950, -90], [-1150, -40], [-1420, 90], [-1700, 200]]), 9, 3);
{
  const rng = seedRand(4242);
  const roadGap = (x, z) => Math.min(...streets.map((s) => Math.hypot(x - closest({ x, z }, s.a, s.b).x, z - closest({ x, z }, s.a, s.b).z) - s.width));
  // Drop features at random spots that are clear of roads, villages and each other.
  const scatter = (list, count, min, max, margin, extra) => {
    for (let n = 0; n < 1500 && list.length < count; n++) {
      const r = min + rng() * (max - min),
        x = -1820 + r * 0.3 + rng() * (1150 - r * 0.6),
        z = -970 + rng() * 1880;
      if ([...lakes, ...hills, ...forests].some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r + 8) || roadGap(x, z) < r + margin) continue;
      list.push({ x, z, r, ...extra(r) });
    }
  };
  scatter(lakes, 5, 35, 75, 30, () => ({}));
  scatter(hills, 14, 40, 95, 34, (r) => ({ h: r * (0.2 + rng() * 0.12) }));
  scatter(forests, 12, 30, 80, 12, () => ({}));
  // Neighbouring summits overlap the first ones, so hills form ridges.
  for (let h of [...hills]) {
    const a = rng() * 6.28;
    for (let k of [1, 2]) {
      const r = h.r * (1 - k * 0.2),
        x = h.x + cos(a) * h.r * 0.75 * k,
        z = h.z + sin(a) * h.r * 0.75 * k;
      if (roadGap(x, z) > r + 30 && !inLake(x, z, r)) hills.push({ x, z, r, h: h.h * (1 - k * 0.22) });
    }
  }
  // Woods spill out of the western foothills.
  for (let z = -950; z <= 900; z += 90) {
    const r = 35 + rng() * 45,
      x = -1900 + r + rng() * 40;
    if (roadGap(x, z) > r + 8 && !inLake(x, z, r)) forests.push({ x, z, r });
  }
  const flat = (x, z, r, y, color) => {
    const o = mesh(scene, new T.CircleGeometry(r, 28), material(color, false), x, y, z);
    o.rotation.x = -PI / 2;
  };
  const patch = (l, grow, y, color) => {
    const pts = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * PI * 2,
        d = shore(l, a) + grow;
      pts.push(new T.Vector2(l.x + cos(a) * d, -(l.z + sin(a) * d)));
    }
    const o = mesh(scene, new T.ShapeGeometry(new T.Shape(pts)), material(color, false), 0, y, 0);
    o.rotation.x = -PI / 2;
  };
  for (let l of lakes) {
    patch(l, 5, 0, 0x8f7a58);
    patch(l, 0, 0.08, 0x1d6688);
    for (let i = 0; i < 10; i++)
      batch(l.x + (rng() - 0.5) * l.r * 0.8, 0.12, l.z + (rng() - 0.5) * l.r * 0.8, 3 + rng() * 9, 0.04, 0.3, 0x67b9d0);
  }
  // Streams run down from the mountains into each lake, passing under the roads.
  for (let l of lakes) {
    const path = curve([[-1960, l.z - 160], [(-1960 + l.x) / 2, l.z - 40], [l.x, l.z]], 30);
    for (let k = 1; k < path.length; k++) {
      const [ax, az] = path[k - 1],
        [bx, bz] = path[k];
      batch((ax + bx) / 2, -0.03, (az + bz) / 2, 7, 0.06, Math.hypot(bx - ax, bz - az) + 3, 0x1d6688, Math.atan2(bx - ax, bz - az));
    }
  }
  const slope = new T.MeshLambertMaterial({ color: 0x4a8a58, flatShading: true, side: T.DoubleSide });
  for (let h of hills) {
    const profile_ = [];
    for (let k = 10; k >= 0; k--) profile_.push(new T.Vector2((h.r * k) / 10, h.h * Math.cos((k / 10) * (PI / 2)) ** 2 - 0.1));
    mesh(scene, new T.LatheGeometry(profile_, 24), slope, h.x, 0, h.z);
  }
  for (let f of forests)
    for (let i = 0; i < f.r * 1.3; i++) {
      const a = rng() * 6.28,
        d = Math.sqrt(rng()) * f.r,
        x = f.x + cos(a) * d,
        z = f.z + sin(a) * d,
        h = 7 + rng() * 9;
      if(x < -1710 && z>20 && z<380)continue;
      if (window.KIT?.Pine_50 && i % 3 === 0) {
        const color = [0xbde0fa,0x94deb5,0xe4f6cb][i%5%3];
        for (const part of ['Pine_50','Pine_51'])
          kitPlace(part,x,z,h*.73,h,h*.71,2*a/PI,color,0,true);
        registerSolid(x,h*.15,z,.8,h*.3,.8,0);
        if (i%12===0) {
          kitPlace('Rock_Medium_10',x+2,z,3.4,1.8,3,2*a/PI,0xbdd2ec,-.24,true);
          registerSolid(x+2,.6,z,2.7,1.2,2.4,a);
        }
        continue;
      }
      batch(x, h * 0.15, z, 0.8, h * 0.3, 0.8, 0x3a2a24);
      for (let k = 0; k < 3; k++) batch(x, h * (0.38 + k * 0.23), z, h * (0.48 - k * 0.13), h * 0.25, h * (0.48 - k * 0.13), [0x174f3e, 0x1f6b52, 0x2a8260][k], a);
    }
  // Ploughed and planted fields with hay bales.
  const fields = [];
  const lanes = streets.filter((e) => e.id === 0 && e.a.x < -950 && e.width < 9);
  for (let n = 0; n < 900 && fields.length < 16; n++) {
    const e = lanes[floor(rng() * lanes.length)],
      r = 24 + rng() * 16,
      x = e.a.x + (rng() - 0.5) * 220,
      z = e.a.z + (rng() - 0.5) * 220;
    if (roadGap(x, z) > r + 26 && !inLake(x, z, r) && ![...fields, ...hills, ...forests].some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r))
      fields.push({ x, z, r });
  }
  for (let f of fields) {
    const s = f.r * 1.3,
      crop = [0x9a8440, 0x4d7a36, 0x6e4a34][floor(rng() * 3)];
    batch(f.x, -0.04, f.z, s, 0.08, s, 0x40362a);
    for (let k = -s / 2 + 3; k < s / 2; k += 5) batch(f.x + k, 0.2, f.z, 1.8, 0.4, s - 3, crop);
    for (let k = 0; k < 3; k++) batch(f.x - s / 2 - 2, 1, f.z - 8 + k * 7, 2.6, 2, 2.6, 0xd8b85a, rng());
  }
}
{
    const rng = seedRand(77);
  for (let i = 0; i < 700; i++) {
    let x = -1850 + rng() * 1220,
      z = -1000 + rng() * 1950;
    if ((x< -1710&&z>20&&z<380)||surface({ x, z }).edge < 9 || inLake(x, z, 8)) continue;
    let h = 4 + rng() * 7,
      g = ground(x, z);
    batch(x, g + h * 0.2, z, 0.7, h * 0.4, 0.7, 0x3a2a24);
    for (let k = 0; k < 3; k++)
      batch(x, g + h * (0.45 + k * 0.22), z, h * (0.55 - k * 0.14), h * 0.24, h * (0.55 - k * 0.14), [0x1f6b52, 0x27805c, 0x33996a][k], rng());
  }
  for (let i = 0; i < 2200; i++) {
    let x = -1840 + rng() * 1220,
      z = -1000 + rng() * 1940;
    if (surface({ x, z }).edge < 3 || inLake(x, z, 4)) continue;
    let s = 0.5 + rng() * 2;
    batch(x, ground(x, z), z, s, i % 9 ? 0.25 : s, s, i % 9 ? (i % 2 ? 0x2c5a45 : 0x45703c) : 0x66708c, rng() * 3);
  }
  for (let x = -1750; x <= -630; x += 140)
    for (let z = -910; z <= 910; z += 140)
      if (surface({ x, z }).edge > 3 && !inLake(x, z, 9) && ground(x, z) < 0.5) {
        batch(x, 0.2, z, 12, 0.5, 12, 0x8a6a44, PI / 4);
        batch(x, 0.55, z, 7, 0.6, 7, 0xb08a58, PI / 4, unlit, 0, 0, false);
      }
}
// Mountain ranges: clusters of uneven peaks behind darker green foothills. No fog, so they read from far away.
{
  const rng = seedRand(91),
    cone = new T.ConeGeometry(1, 1, 7),
    tint = (color) => new T.MeshLambertMaterial({ color, flatShading: true, fog: false, emissive: 0x0c1230 }),
    rock = [0x26305c, 0x2f3b6b, 0x3a4677, 0x453d6e].map(tint),
    hill = [0x1c4a42, 0x23564a].map(tint),
    snow = new T.MeshBasicMaterial({ color: 0xb9c8f2, fog: false });
  const peak = (x, z, h, r, mat) => {
    const o = mesh(scene, cone, mat, x, h / 2 - 3, z),
      spin = rng() * 6,
      squash = 0.6 + rng() * 0.6;
    o.scale.set(r, h, r * squash);
    o.rotation.y = spin;
    if (h > 190) {
      const cap = mesh(scene, cone, snow, x, h * 0.86 - 3, z);
      cap.scale.set(r * 0.285, h * 0.285, r * squash * 0.285);
      cap.rotation.y = spin;
    }
  };
  const range = (x, z) => {
    const h = 90 + rng() * rng() * 260;
    peak(x, z, h, h * (0.7 + rng() * 0.6), rock[floor(rng() * 4)]);
    for (let k = 0; k < 2; k++) peak(x + rng() * 160 - 80, z + rng() * 220 - 110, h * (0.4 + rng() * 0.35), h * 0.55, rock[floor(rng() * 4)]);
  };
  for (let z = -1200; z <= 2400; z += 130 + rng() * 150) range((z>-500&&z<930?-2920:-2230) - rng() * 220, z);
  for (let x = -1900; x <= -900; x += 150 + rng() * 120) range(x, 1700 + rng() * 260);
  for (let z = -1050; z <= 1000; z += 60 + rng() * 90) {
    const h = 18 + rng() * 32;
    peak((z>-90&&z<500?-2665:-1985) - rng() * 60, z, h, h * 2, hill[floor(rng() * 2)]);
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

// Neighbourhoods on every open lot, kept clear of roads and venues.
{
  const rng = seedRand(555);
  const venues = [[0,-64],[-350,104],[140,-75],[-140,79],[140,46],[0,98],[-140,-205],[420,57],[-280,194],[140,198],[420,-208],[0,715],[-378,762],[370,747],[-140,349]];
  const clear = (x, z, gap) => surface({ x, z }).edge > gap && !venues.some(([a, b]) => Math.hypot(x - a, z - b) < 55);
  for (let x = -590; x <= 570; x += 34)
    for (let z = -1000; z <= 540; z += 34) {
      if ((abs(x)<286&&abs(z)<432)||!clear(x, z, 24)) continue;
      if (rng() < 0.2) {
        batch(x, 0.15, z, 28, 0.3, 28, 0x1f5a43);
        for (let k = 0; k < 6; k++) {
          let tx = x - 10 + rng() * 20,
            tz = z - 10 + rng() * 20;
          batch(tx, 1.5, tz, 0.6, 3, 0.6, 0x4a342a);
          batch(tx, 4, tz, 3.4, 2.8, 3.4, rng() < 0.3 ? 0xff7fb8 : 0x2f9a68, rng());
        }
        continue;
      }
      let h = 8 + rng() * 26;
      footprints.push([x, z, 22, 22]);
      batch(x, h / 2, z, 22, h, 22, 0xffffff, 0, facades[floor(rng() * 7)]);
      rooftop(x, h, z, 22, 22, floor(rng() * 6), neon[floor(rng() * neon.length)]);
    }
  // Villages line their lanes, houses facing the road with gaps between them.
  for (let e of streets.filter((s) => s.id === 0 && s.a.x < -950 && s.a.x > -1720 && s.width < 9))
    for (let d = 14; d < e.len; d += 24)
      for (let side of [-1, 1]) {
        const t = d / e.len,
          off = (20 + rng() * 6) * side,
          x = e.a.x + (e.b.x - e.a.x) * t + cos(e.heading) * off,
          z = e.a.z + (e.b.z - e.a.z) * t + sin(e.heading) * off;
        if (!clear(x, z, 9)) continue;
        const h = 4 + rng() * 5,
          yaw = -e.heading;
        footprints.push([x, z, 11, 11]);
        if (typeof kitLot === 'function' && window.KIT) {
          const name = kitNames('s:building')[floor(rng()*kitNames('s:building').length)];
          kitPlace(name,x,z,11,h+2,11,(yaw+side*PI/2)*2/PI,0xffebd7);
          registerSolid(x,h/2,z,10,h,11,yaw);
          const u = cos(e.heading)*side, v = sin(e.heading)*side;
          kitPlace('s:tree-small',x-u*6-v*5,z-v*6+u*5,3,4+rng()*3,3,0,0xffffff);
          const length=abs(off)-e.width-5.5, center=5.5+length/2;
          if (window.KIT['road-straight0'])
            kitPlace('road-straight0',x-u*center,z-v*center,length,.1,4,2*yaw/PI,0xb8bdd3,0,true);
          else batch(x-u*center,.06,z-v*center,length,.1,4,0x686577,yaw);
          rng();
          continue;
        }
        batch(x, h / 2, z, 10, h, 11, [0xd9774f, 0xe0c068, 0x6aa0c8, 0xb873b0][floor(rng() * 4)], yaw);
        const style = floor(rng() * 3),
          roof = [0x4a2838, 0x8a3b32, 0x2f4a6a, 0x3d5a3a][floor(rng() * 4)];
        if (style === 0) batch(x, h + 0.9, z, 12, 1.6, 13, roof, yaw);
        else if (style === 1)
          for (let k = 0; k < 4; k++) batch(x, h + 0.4 + k * 0.8, z, 11 - k * 2.8, 0.8, 12.4, roof, yaw);
        else {
          batch(x, h + 0.3, z, 11, 0.6, 12, roof, yaw);
          batch(x, h + 2.4, z, 6, 3.6, 7, 0xe8dcc0, yaw);
          batch(x, h + 4.5, z, 7, 0.8, 8, roof, yaw);
        }
        batch(x + 3, h + 2.6, z + 2, 1.2, 3, 1.2, 0x6b5a58, yaw);
        batch(x - cos(e.heading) * 5.1 * side, h * 0.4, z - sin(e.heading) * 5.1 * side, 0.2, h * 0.6, 2, 0xffe29a, yaw);
      }
}

// Highway furniture: guardrails, lane dashes, tall lamps and overhead signs.
{
  let run = 0,
    n = 0;
  for (let e of streets.filter((s) => s.id === 3)) {
    const c = cos(e.heading),
      s = sin(e.heading),
      yaw = -e.heading;
    for (let d = 0; d < e.len; d += 6, run += 6, n++) {
      const t = d / e.len,
        x = e.a.x + (e.b.x - e.a.x) * t,
        z = e.a.z + (e.b.z - e.a.z) * t,
        y = e.a.y + (e.b.y - e.a.y) * t;
      for (let side of [-1, 1]) {
        const at = (o) => ({ x: x + c * o * side, z: z + s * o * side });
        const edge = at(e.width + 1);
        if (n % 10 === 0 && surface(edge).edge>.4) lampPost(at(e.width + 2).x, at(e.width + 2).z, y, 0xffc46a, 11);
        if (!(abs(x-560)<5 && abs(z-315)<20) && (x>-745 || z>975) && surface(edge).edge > 0.4 && hypot(edge.x+880,edge.z-1075)>17 && !(abs(x)<21 && abs(z-560)<24) && !(abs(z)<24&&abs(abs(x)-560)<24) && !(abs(z-900)<25&&abs(x)>570&&abs(x)<625)) {
          batch(edge.x, y + 0.65, edge.z, 0.25, 0.65, 6.2, 0x626e8b, yaw);
          batch(edge.x, y + 1, edge.z, 0.27, 0.07, 6.2, n%5 ? 0x376393 : 0x7ce1ff, yaw);
          batch(edge.x, y + 0.4, edge.z, 0.3, 0.8, 0.3, 0x4a5478, yaw);

        }

      }
      if (n % 45 === 20 && [-1, 1].every((k) => surface({ x: x + c * (e.width + 1) * k, z: z + s * (e.width + 1) * k }).edge > 0.4)) {
        if (window.KIT?.['sign-highway-wide0']) {
          kitPlace('sign-highway-wide0',x,z,2.4,12,e.width*2+3,1+2*yaw/PI,0xffffff,y,true);
          for (let side of [-1,1]) {
            registerSolid(x+c*(e.width+1)*side,y+4.5,z+s*(e.width+1)*side,.65,9,.65,yaw);
            const label=x < -800 ? 'WESTLINE' : z > 900 ? 'MIDTOWN' : x > 300 ? 'HARBOR' : 'PORT LUMA';
            sign(x-s*1.25*side,y+10.35,z+c*1.25*side,yaw+(side<0?PI:0),e.width*1.38,2.7,label+'   /   EXPRESS','#0c414a','#e3ffec');
          }
          continue;
        }
        for (let side of [-1, 1]) batch(x + c * (e.width + 1) * side, y + 4.5, z + s * (e.width + 1) * side, 0.6, 9, 0.6, 0x8792b4, yaw);
        batch(x, y + 9, z, e.width * 2 + 2.6, 0.6, 0.6, 0x8792b4, yaw);
        for (let side of [-1, 1]) {
          batch(x + c * e.width * 0.45 * side, y + 10.4, z + s * e.width * 0.45 * side, e.width * 0.7, 2.6, 0.4, 0x12704e, yaw);
          batch(x + c * e.width * 0.45 * side, y + 10.4, z + s * e.width * 0.45 * side, e.width * 0.5, 0.35, 0.5, 0xffffff, yaw);
        }
      }
    }
  }
}

// Midtown buildings: art deco setbacks, glass towers, brownstone rows and brick lofts with water tanks.
{
  const rng = seedRand(1931),
    tone = (list) => list[floor(rng() * list.length)];
  const fits = (x, z, w, l) =>
    surface({ x, z }).edge > 16 &&
    [-1, 1].every((s) => [-1, 1].every((t) => surface({ x: x + (s * w) / 2, z: z + (t * l) / 2 }).edge > 1));
  const add = (x, y, z, w, h, l, c, mat) => batch(x, y + h / 2, z, w, h, l, c, 0, mat);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++)
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 3; b++) {
          const u = 0.17 + a * 0.22,
            v = 0.24 + b * 0.26,
            [p, q, r0, t0] = [midNode(i, j), midNode(i + 1, j), midNode(i, j + 1), midNode(i + 1, j + 1)],
            x = (p[0] * (1 - u) + q[0] * u) * (1 - v) + (r0[0] * (1 - u) + t0[0] * u) * v,
            z = (p[1] * (1 - u) + q[1] * u) * (1 - v) + (r0[1] * (1 - u) + t0[1] * u) * v,
            w = 24 + rng() * 9,
            l = 21 + rng() * 6,
            core = Math.max(0, 1 - Math.hypot(x, z - 1700) / 520),
            r = rng();
          // Landmarks use a fixed, compact lot so random sizing never drops one.
          const key = [i, j, a, b].join(),
            fixed = ['1,3,1,1', '2,4,1,1', '2,2,0,1', '1,5,3,1', '2,3,3,1'].includes(key);
          if (!fits(x, z, fixed ? 22 : w, fixed ? 20 : l)) continue;
          footprints.push([x, z, w, l]);
          const mark = ['1,3,1,1', '2,4,1,1', '2,2,0,1', '1,5,3,1', '2,3,3,1'].indexOf([i, j, a, b].join());
          if (mark >= 0) {
            add(x, 0, z, w + 5, 0.3, l + 5, 0x55586e);
            if (mark === 0)
              // Twisting glass tower.
              for (let k = 0; k < 26; k++) batch(x, k * 8 + 4, z, 22, 7.4, 22, 0x9fe8ff, k * 0.09, facades[2]);
            else if (mark === 1) {
              // Wedge tower, narrow as a ship's bow.
              for (let k = 0; k < 9; k++) add(x, 0, z - 12 + k * 3, 4 + k * 3.2, 105, 3.1, 0xf0d8b0, facades[4]);
              for (let k = 0; k < 9; k++) add(x, 105, z - 12 + k * 3, 5 + k * 3.2, 2, 3.1, 0xd9c08a);
            } else if (mark === 2) {
              // Gateway: two legs joined by a sky bridge.
              for (let s of [-1, 1]) add(x + s * 11, 0, z, 10, 170, 18, 0xffffff, facades[5]);
              add(x, 140, z, 32, 30, 18, 0xffffff, facades[5]);
              add(x, 170, z, 34, 2, 20, 0xff537d);
            } else if (mark === 3) {
              // Pyramid tower.
              for (let k = 0; k < 16; k++) add(x, k * 9, z, 32 - k * 1.9, 9, 28 - k * 1.65, 0xffffff, facades[3]);
              add(x, 144, z, 3, 14, 3, 0xffd24a);
            } else {
              // Needle with an observation disc, the tallest thing in Midtown.
              add(x, 0, z, 9, 300, 9, 0xffffff, facades[6]);
              for (let r2 of [0, PI / 4]) batch(x, 250, z, 26, 8, 26, 0x55f8f7, r2);
              add(x, 300, z, 1.2, 45, 1.2, 0xff537d);
            }
            continue;
          }
          add(x, 0, z, w + 5, 0.3, l + 5, 0x34364a);
          const tall = core > 0.2 && r < 0.7;
          if (typeof kitLot === 'function' && kitLot(x, z, w, l, tall ? 45 + rng() * 80 + core * 110 : 13 + rng() * 16, 0)) continue;
          if (core > 0.35 && r < 0.4) {
            let y = 0;
            for (let [f, part] of [[1, 0.5], [0.74, 0.3], [0.48, 0.2]]) {
              const h = (90 + core * 150) * part;
              add(x, y, z, w * f, h, l * f, 0xffd9a8, facades[(i + a) % 2 ? 1 : 3]);
              y += h;
              add(x, y, z, w * f + 1, 0.8, l * f + 1, 0xd9c08a);
            }
            rooftop(x, y, z, w * 0.48, l * 0.48, rng() < 0.5 ? 1 : 2, 0xd9c08a);
          } else if (core > 0.2 && r < 0.7) {
            const h = 45 + rng() * 80 + core * 80,
              glass = tone([0x9fe8ff, 0xb9c4ff, 0x8fffd8]);
            add(x, 0, z, w * 0.82, h, l * 0.82, glass, facades[tone([0, 2, 5, 6])]);
            for (let s of [-1, 1]) add(x + s * w * 0.41, 0, z, 0.5, h, 1.5, glass);
            rooftop(x, h, z, w * 0.82, l * 0.82, tone([1, 2, 3, 5]), glass);
          } else if (r < 0.85) {
            for (let k = -1; k <= 1; k++) {
              const h = 13 + rng() * 6,
                bx = x + k * w * 0.33;
              add(bx, 0, z, w * 0.31, h, l, tone([0x7a3b32, 0x8f5a43, 0x5e3440, 0xa8765a]));
              add(bx, h, z, w * 0.33, 0.8, l + 1, 0x2a2230);
              for (let s of [-1, 1]) {
                for (let y = 4; y < h - 2; y += 4)
                  for (let dx of [-3, 0, 3]) add(bx + dx, y, z + s * (l / 2 + 0.05), 1.5, 2.2, 0.1, rng() < 0.55 ? 0xffd58a : 0x1b2038);
                add(bx - 3, 0, z + s * (l / 2 + 1.2), 3, 1.2, 2.4, 0x6b6470);
              }
            }
          } else {
            const h = 20 + rng() * 22;
            add(x, 0, z, w, h, l, tone([0xd98a6a, 0xc0c4d8, 0xe0b890]), facades[tone([1, 4, 5])]);
            rooftop(x, h, z, w, l, tone([0, 3, 4, 5]), 0x4a2a2c);
          }
        }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 8; j++) {
      const [p, q] = [midNode(i, j), midNode(i, j + 1)];
      for (let t of [0.25, 0.55, 0.85])
        for (let s of [-1, 1]) {
          const x = p[0] + (q[0] - p[0]) * t + s * 14,
            z = p[1] + (q[1] - p[1]) * t;
          if (surface({ x, z }).edge > 1) lampPost(x, z, 0, 0xffc46a);
        }
    }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 8; j++) {
      const [p, q] = [midNode(i, j), midNode(i, j + 1)];
      for (let t of [0.4, 0.7])
        for (let s of [-1, 1]) {
          const x = p[0] + (q[0] - p[0]) * t + s * 14.5,
            z = p[1] + (q[1] - p[1]) * t;
          if (surface({ x, z }).edge < 1.5) continue;
          batch(x, 1.4, z, 0.5, 2.8, 0.5, 0x4a342a);
          batch(x, 3.8, z, 3, 2.6, 3, 0x2f9a68, t * s);
        }
    }
  // Low houses thin the city out beyond its edges.
  for (let n = 0; n < 260; n++) {
    const west = n % 3 === 0,
      x = west ? -480 - rng() * 110 : -430 + rng() * 940,
      z = west ? 1300 + rng() * 950 : 2250 + rng() * 150,
      h = 5 + rng() * 9;
    if (!fits(x, z, 13, 13)) continue;
    footprints.push([x, z, 13, 13]);
    if (typeof kitLot === 'function' && kitLot(x,z,13,13,h,3)) {

      rng();
      continue;
    }
    add(x, 0, z, 13, h, 13, tone([0x7a3b32, 0x8f5a43, 0x57506c, 0xa8765a]));
    add(x, h, z, 14, 1, 14, 0x2a2230);
    add(x, 1.5, z - 6.6, 2.4, 2.4, 0.2, 0xffd58a);
  }
  // Suspension towers on the two new bridges.
  for (let x of [-562, 582])
    for (let s of [-1, 1]) {
      batch(x + s * 15, 17, 1060, 2.4, 34, 2.4, 0x8792b4);
      batch(x + s * 15, 34.5, 1060, 3.4, 1, 3.4, 0xff537d);
    }
}

function prepareCity() {
  coasts.forEach((c, i) => {
    // Leave an opening in the land mesh where the road descends to the B1 meet.
    const outline=[];
    for(const [x,z] of shorelines[i]){
      const prev=outline.at(-1);
      if(i===0 && x>570 && prev && prev[1]<-10.5 && z>=-10.5){
        outline.push([x,-10.5],[603,-10.5],[603,10.5],[x,10.5]);
      }
      if(i!==0 || x<570 || abs(z)>10.5)outline.push([x,z]);
    }
    const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
    const land = mesh(scene, new T.ShapeGeometry(shape), material(i === 2 ? 0x17302c : 0x101328, false), 0, i === 2 ? -0.14 : -0.065, 0);
    land.rotation.x = -PI / 2;
    land.layers.set(1);
  });
  const south = mesh(scene, planeGeo, material(0x134364, false), -623.5, -1.96, 2150);
  south.rotation.x = -PI / 2;
  south.scale.set(2453, 1100, 1);
  south.layers.set(1);
  // Keep the terrain below the driving surface and out of the mirror camera.
  const ground = mesh(scene, planeGeo, material(0x134364, false), 0, -1.96, -300);
  ground.rotation.x = -PI / 2;
  ground.position.x = -623.5;
  ground.scale.set(2453, 3800, 1);
  const east = mesh(scene, planeGeo, ground.material, 1226.5, -11, -300);
  east.rotation.x = -PI / 2;
  east.scale.set(1247, 3800, 1);
  east.layers.set(1);
  ground.layers.set(1);
  for (let list of roadGroups.values()) {
    let xyz = [], marks=[], styles=[];
    for (let g of list) {
      let a = g.getAttribute('position');
      const m=g.attributes.roadData,uv=g.attributes.uv;
      for(let j of g.index.array){
        xyz.push(a.getX(j),a.getY(j),a.getZ(j));
        marks.push(m.getX(j),m.getY(j),m.getZ(j),m.getW(j));
        styles.push(uv.getX(j),uv.getY(j));
      }
      g.dispose();
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('roadData',new T.Float32BufferAttribute(marks,4));
    g.setAttribute('uv',new T.Float32BufferAttribute(styles,2));
    let m = mesh(scene, g, wet);
    m.layers.set(1);
    roadTiles.push(m);
  }
  roadGroups.clear();
  for (let i = 0; i < 95; i++) {
    let x = rand() * 1450 - 725,
      z = rand() * 1180 - 590;
    if ((x>550 && (abs(z-315)<56 || abs(z)<125)) || surface({ x, z }).edge < 40 || x < -600 || max(abs(x), abs(z)) < 626 || (x > 584 && abs(z) < 73)) continue;
    let h = 20 + rand() * 160;
    batch(x, h * 0.5, z, 22 + rand() * 30, h, 35, 0x767a95, 0, coldFacades);
    batch(x, h, z, 19, 0.7, 35, pick(neon));
  }
  // Drive-through parking apron beside the starting garage. Both ends are open.
  const apron=mesh(scene,planeGeo,wet,-26,0,65);
  apron.rotation.x=-PI/2;
  apron.scale.set(23,16,1);
  apron.layers.set(1);
  roadTiles.push(apron);
  for(let side of [-1,1]){
    for(let k=0;k<=6;k++)batch(-36+k*3.4,.031,65+side*5.35,.11,.025,4.8,0x9ea8bc);
    batch(-25.8,.031,65+side*7.7,20.5,.026,.115,0xebba6c);
  }
  // Flush driveway across the shoulder gap. Painted chevrons point into the aisle.
  const entry = mesh(scene, planeGeo, wet, -14.6, 0.009, 65);
  entry.rotation.x = -PI / 2;
  entry.scale.set(3, 5.7, 1);
  entry.layers.set(1);
  roadTiles.push(entry);
  for (const side of [-1, 1]) {
    batch(-14.8, .055, 65 + side * 2.65, 3, .02, .13, 0xf7ce67);
    for (const x of [-17.8, -32.5])
      batch(x, .05, 65 + side * .46, 1.48, .02, .19, 0xe5ebfa, -side * .72);
    for (let bay = 0; bay < 6; bay++)
      batch(-34.3 + bay * 3.4, .048, 65 + side * 7.18, 1.84, .03, .21, 0xe1b655);
  }
  installLamps();
  flushWorld();
}
const mesaCircuit=buildSpeedway();
prepareCity();
