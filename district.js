'use strict';
// Venues are shared by the city guide, the minimap, and the in-world entrances.
const sites = [
  ['club', 'Club Ion', 'Rooftop dance floor', 0, -64, 1, '#ff3485'],
  ['ramen', 'Miso 24', 'Ramen counter', -350, 104, -1, '#ff9c47'],
  ['casino', 'Lucky Gate', 'Cards & race betting', 140, -75, -1, '#ffd95c'],
  ['arcade', 'Pixel Pier', 'Arcade & sports', -140, 79, 1, '#21f4ff'],
  ['shop', 'Kai Works', 'Build lab & dyno', 140, 46, 1, '#40ffbc'],
  ['dealer', 'Autoworks', 'Dealership & car meet', 0, 98, 1, '#b9ff46'],
  ['courts', 'Southside', 'Basketball & gym', -140, -205, -1, '#fc815b'],
  ['pier', 'Breakwater', 'Fishing pier', 420, 57, 1, '#31c6ff'],
  ['cinema', 'Kino', 'Cinema & replays', -280, 194, 1, '#ff667f'],
  ['home', 'The Loft', 'Apartment & garage', 140, 198, 1, '#ce9bff'],
  ['yard', 'Iron Yard', 'Salvage & flip cars', 420, -208, -1, '#ff8545'],
  ['park', 'Sunset Wheel', 'Boardwalk rides', 0, 715, -1, '#ff51b3'],
  ['hangar', 'Aero Strip', 'Airport speed trials', -378, 762, -1, '#44e4ff'],
  ['villa', 'Coral Villa', 'Beach house & garage', 370, 747, 1, '#ffca78'],
  ['gas', 'Apex Fuel', 'Night jobs & nitro', -140, 349, 1, '#70fedb'],
].map(([id, name, info, x, z, s, c]) => ({ id, name, info, x, z, s, c, y: 0 }));
const siteBy = (id) => sites.find((v) => v.id === id);
const south = (...a) =>
  roadStrip(
    a.map(([x, z]) => point(x, z)),
    10.4,
    0,
  );
const coastal = south(
  [0, 560],
  [0, 650],
  [0, 715],
  [0, 790],
  [95, 812],
  [208, 832],
  [312, 815],
  [370, 779],
  [370, 705],
  [342, 648],
  [281, 624],
  [174, 619],
  [82, 634],
  [0, 650],
  [-86, 630],
  [-203, 628],
  [-311, 652],
  [-378, 695],
  [-378, 762],
  [-312, 788],
  [-160, 790],
  [0, 790],
);
const runway = roadStrip(
  [-600, -490, -378, -252, -126, 0, 123, 246, 370, 485, 600].map((x) => point(x, 900)),
  19,
  0,
);
south([-378, 762], [-378, 900]);
south([0, 790], [0, 900]);
south([370, 779], [370, 900]);
function paveNew() {
  for (let list of roadGroups.values())
    for (let g of list) {
      const m = mesh(scene, g, wet);
      m.layers.set(1);
      roadTiles.push(m);
    }
  roadGroups.clear();
}
paveNew();
const randomDistrict = seedRand(67271),
  pr = (r) => randomDistrict() * r;
const townies = [],
  souvenirs = [],
  venues = [],
  chairs = [];
const neonTint = (c, g = 1) => new T.Color(c).multiplyScalar(g);
function native(x, z, role, yaw = 0, base = 0) {
  townies.push({
    x,
    z,
    role,
    phase: pr(TAU),
    coat: pick([0xf35e80, 0x316ca4, 0xffb731, 0x91dbce, 0x6255aa, 0xceefff]),
    yaw,
    base,
  });
}
function sideSign(v) {
  let { x, z, s, c, name } = v;
  let edge = v.id === 'ramen' ? 7.65 : 12.6;
  const xx = x + s * edge,
    dir = (-s * PI) / 2;
  const at = (d, h, a, w, l, b, color) => batch(xx + s * d, h, z + a, w, l, b, color);
  at(0.48, 2.6, 0, 1.03, 5.2, 16, 0x0c0e21);
  at(-0.5, 4.37, 0, 2.1, 0.19, 16.1, c);
  at(-0.46, 0.13, 0, 2, 0.2, 16, 0x252138);
  at(0, 2.27, 0, 0.4, 4.37, 3, 0x080f25);
  for (let m of [-1, 1]) {
    at(-0.22, 2.26, 1.64 * m, 0.096, 4.31, 0.11, c);
    at(-0.14, 2.22, 5 * m, 0.08, 3.74, 6, neonTint(c, 0.4));
    for (let b = 0; b < 6; b++) at(-0.21, 2.35, m * (2.07 + b), 0.09, 3.91, 0.067, 0x0c1423);
    at(-0.22, 1.24, m * 5, 0.13, 0.07, 6.03, c);
    at(-0.28, 2.24, m * 0.73, 0.17, 3.56, 1.37, 0x253d5e);
    at(-0.39, 2.1, m * 0.31, 0.05, 0.55, 0.06, c);
  }
  let title = sign(xx - s * 0.48, 5.69, z, dir, 15.8, 2.45, name.toUpperCase(), '#0b0921', c);
  title.material.color.multiplyScalar(1.4);
  for (let face of [-1, 1])
    sign(
      xx - s * 1.6,
      5.85,
      z + face * 6.51,
      face === 1 ? 0 : PI,
      3.9,
      1.54,
      name.split(' ')[0].toUpperCase(),
      c,
      '#0c0b1b',
    );
  let pool = mesh(
    scene,
    planeGeo,
    new T.MeshBasicMaterial({
      map: softDot,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.45,
      color: c,
      depthWrite: false,
    }),
    xx - s * 2,
    0.044,
    z,
  );
  pool.rotation.x = -PI / 2;
  pool.scale.set(13, 21, 1);
  pool.layers.set(1);
  venues.push({ v, xx, pool });
  for (let i = 0; i < 5; i++) {
    let k = i + 2;
    native(xx - s * (0.7 + pr(0.93)), z + k + pr(0.55), i % 2 ? 'phone' : 'chat', i % 2 ? 0 : PI);
    if (v.id === 'club') native(xx - s * (1.2 + pr(0.95)), z - k, 'dance', dir);
  }
  if (v.id === 'club' || v.id === 'casino') {
    for (let i = 0; i < 7; i++) at(-2.5, 0.68, i - 7, 0.13, 1.24, 0.13, 0xccae5c);
    at(-2.5, 0.94, -4, 0.08, 0.05, 6, 0xfa2553);
    let taxi = vehicle({ ...profile.garage[1], trafficVariant:4, color: '#ffc832' }, false);
    box(taxi, 0, 1.5, 0, 0.71, 0.16, 0.26, 0xffc447, false);
    let p = { x: x + s * 8.8, z: z + 12, y: 0, yaw: 0, car: taxi };
    pose(taxi, p, 0);
    worldCars.push(p);
  }
  if (v.id === 'ramen') {
    at(-1, 1, -4, 1, 0.1, 6, 0xe86842);
    for (let m = -6; m <= -2; m += 2) {
      at(-1.55, 0.38, m, 0.56, 0.74, 0.6, 0x713139);
      at(-1.1, 1.15, m, 0.28, 0.17, 0.33, 0xffeab4);
      native(xx - s * 1.63, z + m, 'eat', (s * PI) / 2);
      smokestacks.push(point(xx - s * 1.04, z + m, 1.3));
    }
    for (let i = -6; i <= 6; i += 2) at(-1.13, 3.7, i, 0.45, 0.68, 0.45, i % 4 ? 0xff4825 : 0xffab4b);
  }
}
for (let s of sites) sideSign(s);
function bike(x, z) {
  for (let dz of [-0.64, 0.64]) {
    for (let j = 0; j < 10; j++) {
      let a = (j * TAU) / 10;
      batch(x, 0.49 + 0.39 * cos(a), z + dz + 0.39 * sin(a), 0.062, 0.054, 0.262, 0x0a0e1a, 0, unlit, a);
    }
    batch(x, 0.78, z + dz * 0.62, 0.06, 0.88, 0.066, 0xff736a, 0, unlit, -Math.sign(dz) * 0.61);
  }
  batch(x, 1.07, z, 0.069, 0.088, 1, 0x73facc);
  batch(x, 1.13, z + 0.34, 0.13, 0.09, 0.33, 0x101325);
  batch(x, 1.24, z - 0.53, 0.54, 0.066, 0.08, 0xccccee);
}
for (let v of sites)
  for (let k = 0; k < 2; k++) bike(v.x + v.s * (v.id === 'ramen' ? 6 : 11.45), v.z - 9.4 - 2.7 * k);
for (let i = -2; i <= 2; i++)
  for (let j = -3; j < 3; j++) {
    const x = i * 140 + (j % 2 ? -11.9 : 11.9),
      z = j * 140 + 45;
    if (coreBends.has('V:' + i * 140 + ':' + j * 140) || sites.some((s) => hypot(x - s.x, z - s.z) < 23))
      continue;
    batch(x, 0.53, z, 0.7, 0.18, 3.6, 0x895f51);
    batch(x, 0.33, z, 0.21, 0.5, 3.4, 0x444262);
    native(x, z - 0.65, 'sit', x < i * 140 ? PI / 2 : -PI / 2);
    for (let u = 0; u < 2; u++) native(x + (u ? 1 : -0.3), z + 5, 'chat', u ? -PI / 2 : PI / 2);
  }
// Waterfront, hill estates, palms, runway lights and an observation wheel.
batch(0, -0.57, 766, 1280, 0.7, 357, 0x222036);
batch(0, -0.68, 963, 1390, 0.75, 104, 0xa06f5e);
batch(0, -1.04, 1058, 1900, 1.1, 121, 0x134364);
// Bridge towers where the country road crosses the channel to Midtown.
for (let [x, z] of [
  [-855, 1061],
  [-862, 1109],
]) {
  batch(x, 17, z, 2.4, 34, 2.4, 0x8792b4);
  batch(x, 34.5, z, 3.4, 1, 3.4, 0xff537d);
}
for (let i = 0; i < 350; i++) batch(pr(1520) - 760, -0.45, 1000 + pr(115), 2 + pr(27), 0.02, 0.13, 0x4899b8);
for (let i = -48; i <= 48; i++)
  for (let s of [-1, 1]) {
    batch(i * 12, 0.12, 900 + s * 18.87, 0.3, 0.18, 0.36, 0x71e4ff);
    if (i % 6 === 0) batch(i * 12, 0.07, 900 + s * 12, 2.7, 0.03, 7.1, 0xdbdaff);
  }
for (let i = 0; i < 32; i++) {
  let x = i * 36 - 540,
    z = 951 + pr(34),
    h = 6 + pr(4);
  batch(x, h / 2, z, 0.45, h, 0.5, 0x4c3541);
  for (let j = 0; j < 8; j++) {
    let a = (j * PI) / 4;
    batch(x + sin(a) * 1.44, h, z + cos(a) * 1.44, 0.7, 0.32, 4.75, 0x238177, a, lit, 0.31);
  }
}
for (let i = 0; i < 29; i++) {
  const x = 58 + (i % 8) * 32,
    z = 674 + floor(i / 8) * 32;
  if (surface({ x, z }).edge < 21) continue;
  batch(x, 3.2, z, 22, 6.5, 19, 0x57506c);
  batch(x, 6.7, z, 24, 0.32, 21, 0x202238);
  for (let k = -2; k <= 2; k++)
    for (let s of [-1, 1]) batch(x + k * 4, 3.6, z + s * 9.62, 2.5, 3.6, 0.12, 0xf7a86d);
}
for (let x of [-540, -480, -420]) {
  batch(x, 9, 820, 48, 18, 65, 0x32384a);
  batch(x, 9, 852.6, 40, 15, 0.4, 0x181b2c);
  batch(x, 17, 852.9, 41, 0.39, 0.44, 0x459eea);
}
batch(-335, 18, 838, 10, 36, 11, 0x282a46);
batch(-335, 37, 838, 19, 6, 18, 0x50b1ce);
batch(-335, 40, 838, 20, 1, 19, 0x202641);
sign(-335, 26, 844, 0, 18, 5, 'AERO 09', '#0e2042', '#86fcff');
for (let x of [-145, -90]) {
  batch(x, 1.8, 842, 36, 3.5, 24, 0x262635);
  batch(x, 4, 842, 38, 0.51, 24, 0x575677);
  for (let k = -2; k <= 2; k++) batch(x + 6 * k, 1.85, 854, 1.6, 3.9, 2, 0x262028);
}
const wheel = new T.Group();
scene.add(wheel);
wheel.position.set(-48, 41, 715);
for (let s of [-1, 1]) {
  batch(-48 + s * 7, 20, 715, 1.56, 43, 2.4, 0x574b85, 0, lit, 0, s * 0.37);
  let m = mesh(
    wheel,
    new T.TorusGeometry(37 + s * 0.45, 0.27, 5, 80),
    material(s === 1 ? 0xfb478d : 0x43ddff, false),
  );
  m.position.z = s * 1.7;
}
for (let i = 0; i < 16; i++) {
  let a = (i * TAU) / 16;
  let o = box(wheel, cos(a) * 18.5, sin(a) * 18.5, 0, 37, 0.15, 0.19, 0x82c6ff, false);
  o.rotation.z = a;
  let seat = new T.Group();
  wheel.add(seat);
  seat.position.set(37 * cos(a), 37 * sin(a), 0);
  chairs.push(seat);
  box(seat, 0, -1.25, 0, 3.6, 2.1, 3.2, i % 2 ? 0xf5378e : 0x157ec7, false);
  box(seat, 0, -0.97, 0, 3.7, 0.97, 3.3, 0xdcfdff, false);
}
for (let [x, z] of [
  [-350, -47],
  [420, 310],
  [0, -336],
  [115, 790],
  [-378, 820],
  [0, -608],
]) {
  let q = surface({ x, z }),
    m = mesh(scene, new T.OctahedronGeometry(1), material(0xffdb44, false), x, q.y + 1.64, z);
  souvenirs.push(m);
  lamp(m, 0, 0, 0, 0xffce43, 3.1);
}
for (let [x, z] of [
  [-226, 677],
  [292, 691],
  [-120, 849],
  [147, 850],
  [-465, 752],
  [458, 731],
]) {
  footprints.push([x, z, 30, 24]);
  batch(x, 5, z, 30, 10, 24, 0xffffff, 0, warmFacades);
  batch(x, 10, z, 31, 0.29, 25, 0xebba44);
}
flushWorld();
ext.near = (p) => {
  const v = sites.find((s) => dist(p, s) < 15);
  return v && { type: 'venue', site: v, name: v.name };
};
ext.city = (dt) => {
  for (let { v, pool } of venues)
    pool.material.opacity = 0.39 + 0.12 * sin(worldTime * (v.id === 'club' ? 5 : 1));
  wheel.rotation.z = worldTime * 0.09;
  for (let c of chairs) c.rotation.z = -wheel.rotation.z;
  for (let i = 0; i < souvenirs.length; i++) {
    let m = souvenirs[i];
    m.visible = !profile.night.relics.includes(i);
    m.rotation.y = worldTime * 2;
    if (m.visible && state === 'drive' && !race && dist(driverPos(), m.position) < 4) {
      profile.night.relics.push(i);
      profile.cash += 1250;
      if (profile.night.relics.length === souvenirs.length) {
        profile.cash += 10000;
        toast('All six diamonds • +$10,000 bonus');
      } else toast('City diamond ' + profile.night.relics.length + '/6   +$1,250');
      save();
    }
  }
  ext.nightScene?.(dt);
};
// The old apron doubles as a closed collision arena.
south([-378, 695], [-431, 723], [-510, 723]);
roadStrip([point(-531, 723), point(-510, 723), point(-484, 723)], 52, 0, false);
paveNew();
let apron = mesh(scene, planeGeo, wet, -507.5, -0.02, 723);
apron.layers.set(1);
apron.rotation.x = -PI / 2;
apron.scale.set(155, 108, 1);
for (let side of [-1, 1])
  for (let i = 0; i < 24; i++) {
    batch(-580 + i * 6, 0.25, 723 + side * 52, 5.8, 0.5, 0.48, i % 2 ? 0x396afa : 0xe2f6fc);
    if (side < 0 || abs(i - 12) > 3)
      batch(-507.5 + side * 75, 0.22, 672 + i * 4.4, 0.4, 0.5, 4.25, i % 2 ? 0xff2266 : 0xffddce);
  }
flushWorld();

// A descending ramp leads from the east interchange to the B1 car meet.
const meetSpot = point(807, 0, -9);
roadStrip([point(560, 0), point(603, 0), point(678, 0, -9), point(713, 0, -9), meetSpot], 10, 2);
roadStrip(
  [
    point(713, 0, -9),
    point(713, -24, -9),
    point(807, -24, -9),
    meetSpot,
    point(807, 24, -9),
    point(713, 24, -9),
    point(713, 0, -9),
  ],
  10,
  2,
  false,
);
paveNew();
const carPark = mesh(scene, planeGeo, wet, 759, -9.033, 0);
carPark.layers.set(1);
carPark.rotation.x = -PI / 2;
carPark.scale.set(128, 80, 1);
batch(754, -1.04, 0, 166, 1.2, 85, 0x171629);
// A clear span over the country road, with piers outside the travel lanes.
batch(764, 16, 0, 145, 16, 84, 0x292947);
for(const x of [703,820])for(const z of [-34,34]){
  batch(x,4,z,3,8,3,0x3e4158);
  batch(x,6,z,3.1,.28,3.1,0x52deed);
}
for (let s of [-1, 1]) {
  batch(650, -3.5, s * 10.7, 97, 12, 0.8, 0x292348);
  batch(756, -5, s * 40, 172, 8, 1, 0x1d1e3c);
  batch(696, -5, s * 25, 1, 8, 30, 0x22233f);
  batch(828, -5, s * 20, 1, 8, 40, 0x202138);
  for (let x = 607; x < 693; x += 7) {
    let y = -9 * clamp((x - 603) / 75, 0, 1);
    batch(x, y + 1, s * 10.2, 6.8, 0.17, 0.16, 0x00ccff, 0, unlit, 0, x < 678 ? -0.12 : 0);
  }
  for (let i = 0; i < 19; i++) {
    let x = 723 + i * 4;
    batch(x, -8.958, s * 12, 0.11, 0.038, 5.1, 0xc9ddff);
    if (i % 4 === 0) {
      batch(x, -5.56, s * 12, 1.22, 7, 1.2, 0x56547c);
      batch(x, -6.85, s * 12, 1.27, 0.52, 1.24, 0xff355c);
    } else if (i % 3 === 0) {
      const car = vehicle({...profile.garage[(i / 3) % 4], trafficVariant:(i / 3) % 4}, false);
      let p = { car, x: x + 2, y: -9, z: s * 12, yaw: s === 1 ? 0 : PI };
      pose(car, p, 0);
      worldCars.push(p);
      native(x + 1, s * 9.56, i % 2 ? 'phone' : 'chat', s === 1 ? PI : 0, -9);
    }
  }
}
for (let x = 679; x <= 819; x += 10) {
  batch(x, -2.16, 0, 0.51, 0.31, 78, 0x424361);
  for (let z of [-25, 0, 25]) batch(x, -2.35, z, 0.34, 0.1, 8, neonTint(z ? 0xff4485 : 0x53f5ff, 2.5));
}
sign(609, 4.2, 0, -PI / 2, 18, 3.5, 'B1   /   CAR MEET', '#0f1239', '#88fffe');
sign(827, -5, 0, -PI / 2, 16, 3.6, 'LUMA  •  B1', '#11132b', '#ff619d');
for (const side of [-1, 1]) {
  const board = sign(
    688,
    -4.32,
    0,
    (side * PI) / 2,
    9,
    2.3,
    side > 0 ? 'EXIT' : 'B1  /  MEET',
    '#0d2940',
    '#d4ff64',
  );
  board.material.side = T.FrontSide;
}
flushWorld();
