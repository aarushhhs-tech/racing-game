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
  ['Sora GT', 'fastback', 4, '#ff603a', 52000, 400, 1180],
  ['Kairo S1', 'coupe', 1, '#1ce3fa', 0, 0, 1100],
  ['Vandal 52', 'muscle', 2, '#7960ff', 14000, 80, 1350],
  ['Pico RS', 'hatch', 0, '#ffde53', 8000, 0, 935],
  ['Alto XR', 'suv', 3, '#68fff1', 18000, 100, 1640],
  ['Ferro XT', 'pickup', 3, '#ef805a', 12000, 50, 1720],
  ['Nami RX', 'coupe', 6, '#ed3375', 21000, 145, 925],
  ['Aster LM', 'wedge', 5, '#c6fc43', 88000, 680, 1210],
  ['Volt Zero', 'fastback', 7, '#96a6f7', 35000, 315, 1190],
  ['Brava 3', 'saloon', 1, '#286bff', 20000, 120, 1150],
  ['Brava CS', 'saloon', 2, '#d8dddf', 33500, 260, 1110],
  ['Rhein R', 'muscle', 4, '#e6eeff', 44000, 365, 1300],
  ['Furia LX', 'wedge', 3, '#ff332a', 74000, 560, 1120],
  ['Vela 12', 'wedge', 5, '#f97733', 96000, 735, 1040],
  ['Sora X', 'fastback', 3, '#c38aff', 65000, 470, 1125],
  ['Your build', 'coupe', 0, '#ff4381', 0, 0, 1180],
];
const shapes = ['coupe', 'fastback', 'muscle', 'saloon', 'hatch', 'wedge', 'suv', 'pickup'];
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
const saveKey = 'as-afterglow-v1';
function fresh() {
  let old = read('midnight-career-1', null),
    v = read('apex-v1', {}),
    owned = [...new Set([1, 15, ...(old?.owned || [])])];
  let data = {
    owned,
    cash: old?.cash ?? 3500,
    rep: (old?.wins || 0) * 100,
    car: owned.includes(v.p) ? v.p : 1,
    garage: {},
    results: {},
    quality: 1,
    weather: 0,
    sound: true,
    assist: true,
    won: [],
    camera: 0,
    imported: !!old,
  };
  for (let i = 0; i < roster.length; i++) {
    let [name, shape, e, color] = roster[i],
      parts = old?.parts?.[i] || [0, 0, 0, 0];
    if (i === v.p && old) {
      if (engines[v.e]) e = v.e;
      if (/^#[0-9a-f]{6}$/i.test(v.c)) color = v.c;
      if (i === 15) {
        name = (v.name || 'Your build').slice(0, 24);
        shape = ['coupe', 'wedge', 'muscle', 'hatch', 'suv', 'pickup'][v.b] || 'coupe';
      }
    }
    data.garage[i] = {
      name,
      shape,
      e,
      color,
      levels: [0, parts[0], parts[1], 0, parts[2], parts[3]],
      rim: 0,
      spoiler: shape === 'wedge' ? 2 : 1,
      glow: '#13dfff',
    };
  }
  return data;
}
const ext = {};
const profile = read(saveKey, null) || fresh();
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
let state = 'home',
  clock = 0,
  worldTime = 0,
  garageIndex = profile.car;
const weatherNames = ['Clear', 'Drizzle', 'Heavy rain', 'Fog'],
  qualities = ['Low', 'Balanced', 'High'];
const home = { x: 0, z: 34, y: 0, yaw: 0 },
  workshop = { x: 140, z: 0, y: 0 };
