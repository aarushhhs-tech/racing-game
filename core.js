'use strict';
const T = THREE,
  V = T.Vector3,
  { PI, sin, cos, abs, sqrt, max, min, round, floor, hypot, atan2 } = Math,
  TAU = PI * 2;
const clamp = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  delta = (a) => atan2(sin(a), cos(a)),
  approach = (a, b, k, t) => mix(a, b, 1 - Math.exp(-k * t));
const $ = (id) => document.getElementById(id),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  angleTo = (a, b) => atan2(b.x - a.x, a.z - b.z);
const money = (n) => '$' + round(n).toLocaleString('en-US'),
  timer = (t) => floor(max(0, t) / 60) + ':' + (max(0, t) % 60).toFixed(2).padStart(5, '0');
function seedRand(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rand = seedRand(52771),
  pick = (list) => list[floor(rand() * list.length)];
function read(key, d) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? d;
  } catch {
    return d;
  }
}
const engines = [
  ['Turbo four', 310, 140, 7300, 4],
  ['Twin turbo six', 485, 194, 8000, 6],
  ['5.2 V8', 565, 242, 7400, 8],
  ['Blown V8', 790, 300, 6800, 8],
  ['V10', 660, 214, 9100, 10],
  ['V12', 865, 260, 8800, 12],
  ['Rotary', 405, 125, 9600, 3],
  ['Dual electric', 935, 520, 16500, 1],
];
// Name, silhouette, engine, paint, price, reputation, dry mass (kg).
const roster = [
  ['BMW M4 Competition', 'coupe', 1, '#286bff', 20000, 120, 1150],
  ['BMW M5 CS', 'saloon', 2, '#d8dddf', 33500, 260, 1110],
  ['Mercedes-AMG GT R', 'muscle', 4, '#e6eeff', 44000, 365, 1300],
  ['Porsche 911 GT3', 'wedge', 3, '#ff332a', 74000, 560, 1120],
];
const cityNames = ['Prism Core', 'Ember Lane', 'Breakwater', 'Halo Express', 'Cloudrise'];
const thresholds = [0, 100, 220, 360, 520];
const partsList = [
  ['Engine', 2600, '+12% power'],
  ['Turbo', 3400, '+11% power & response'],
  ['Tires', 2000, '+9% grip'],
  ['Nitro', 2400, '+30% capacity'],
  ['Brakes', 1600, '+15% stopping power'],
  ['Armor', 2100, '−16% crash damage'],
];
const saveKey = 'as-afterglow-imports-v1';
function fresh() {
  const data = {
    owned: roster.map((_,i)=>i),
    cash: 3500,
    rep: 0,
    car: 0,
    garage: {},
    results: {},
    quality: 1,
    weather: 0,
    sound: true,
    assist: true,
    won: [],
    camera: 0,
  };
  for (const [i,[name,shape,e,color]] of roster.entries()) {
    data.garage[i] = {
      name,
      shape,
      e,
      color,
      levels: [0, 0, 0, 0, 0, 0],
      rim: 0,
      spoiler: shape === 'wedge' ? 2 : 1,
      glow: '#13dfff',
    };
  }
  return data;
}
const ext = {};
// V18 kept the four imported models at indices 9–12. Keep its save intact for rollback.
function migrateGarage(old) {
  const next=fresh();
  if (!old) return next;
  const remap=i=>Number.isInteger(i) && i>=9 && i<=12 ? i-9 : 0;
  const migrated={...old,owned:next.owned,garage:next.garage,car:remap(old.car)};
  for (let i=0;i<roster.length;i++) {
    const cfg=old.garage?.[i+9];
    if (cfg) Object.assign(migrated.garage[i],cfg,{name:roster[i][0],shape:roster[i][1]});
  }
  if (old.afterglow?.wear) migrated.afterglow={...old.afterglow,
    wear:roster.map((_,i)=>old.afterglow.wear[i+9] || 0)};
  if (old.west?.rides) {
    migrated.west={...old.west,rides:{}};
    for (const [home,id] of Object.entries(old.west.rides))
      if (id>=9 && id<=12) migrated.west.rides[home]=remap(id);
  }
  if (old.night?.salvage) migrated.night={...old.night,salvage:{...old.night.salvage,i:remap(old.night.salvage.i)}};
  return migrated;
}
const profile = read(saveKey, null) || migrateGarage(read('as-afterglow-v1',null));
profile.cinema ??= !(
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
);
profile.vibration ??= true;
profile.sky ??= 0;
profile.traffic ??= 1;
profile.ghost ??= true;
profile.night ??= { homes: [], relics: [], completed: {}, xp: 0, logs: [] };
let storageOK = true;
function save() {
  if (ext.sandbox) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(profile));
  } catch {
    storageOK = false;
  }
}
save();
function specs(i) {
  let c = profile.garage[i],
    motor = engines[c.e],
    lv = c.levels,
    mass = roster[i][6] + motor[2],
    hp = round(motor[1] * (1 + 0.12 * lv[0] + 0.11 * lv[1]));
  let tune = c.tune || {};
  let displacement = ((PI / 4) * (tune.bore || 86) ** 2 * (tune.stroke || 86) * motor[4]) / 1e6;
  if ((tune.bore || tune.stroke || tune.compression) && motor[4] > 1)
    hp = round(
      hp * (0.84 + (0.16 * displacement) / (0.5 * motor[4])) * (1 + ((tune.compression || 10) - 10) * 0.016),
    );
  let final = tune.final || 1;
  let drag = ['suv', 'pickup'].includes(c.shape) ? 1.03 : c.shape === 'wedge' ? 0.54 : 0.68;
  return {
    hp,
    displacement,
    mass,
    maxV: Math.cbrt((hp * 630) / (0.61 * drag)) / Math.sqrt(final),
    accel: (clamp((hp * 31) / mass, 7, 17) + lv[1] * 0.5) * final,
    grip:
      (1 + 0.09 * lv[2]) *
      Math.pow(1300 / mass, 0.24) *
      (1 + (tune.springs || 0) * 0.02 - abs(tune.camber || 0) * 0.004),
    nitro: 3.6 + lv[3] * 1.08,
    braking: 21 + lv[4] * 3.15,
    armor: 1 - lv[5] * 0.16,
    redline: motor[3],
    cyl: motor[4],
  };
}
profile.autoQuality ??= true;
let state = 'home',
  clock = 0,
  worldTime = 0,
  garageIndex = profile.car;
const weatherNames = ['Clear', 'Drizzle', 'Heavy rain', 'Fog'],
  qualities = ['Low', 'Balanced', 'High'];
const home = { x: 0, z: 34, y: 0, yaw: 0 },
  workshop = { x: 140, z: 0, y: 0 };
