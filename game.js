'use strict';
const rawPath = (...pts) => pathLen(pts.map(([x, z, y = 0]) => point(x, z, y)));
const coreCircuit = rawPath([0, 0], [0, -280], [280, -280], [280, 140], [0, 140], [0, 0]);
const alleyCourse = rawPath(
  [-350, 140],
  [-350, -140],
  [-420, -140],
  [-420, -350],
  [-280, -350],
  [-280, -70],
  [-350, -70],
  [-350, 140],
);
const dockCircuit = rawPath([420, 210], [420, -280], [280, -280], [280, 280], [420, 280], [420, 210]);
const reversePath = (p) => pathLen([...p.points].reverse());
const events = [];
function eventDef(d, name, type, route, laps, prize, rep, boss = '', goal = 0) {
  const e = { id: events.length, d, name, type, route, laps, prize, rep, boss, goal, start: route.points[0] };
  e.distance = route.length * laps;
  events.push(e);
}
eventDef(0, 'Prism Grand Prix', 'Circuit', coreCircuit, 2, 12500, 110);
eventDef(0, 'Laser Line', 'Drag', rawPath([-140, 420], [-140, -420]), 1, 8500, 100);
eventDef(
  0,
  'After Hours',
  'Sprint',
  rawPath([140, 140], [140, -140], [-140, -140], [-140, 280], [280, 280]),
  1,
  18500,
  130,
  'Vex',
);
eventDef(
  1,
  'Lantern Dash',
  'Sprint',
  rawPath([-420, 350], [-420, 70], [-350, 70], [-350, -280], [-140, -280]),
  1,
  14500,
  120,
);
eventDef(
  1,
  'Paper Tigers',
  'Drift',
  rawPath([-280, 280], [-280, -70], [-420, -70], [-420, -280], [-350, -280], [-350, 210]),
  1,
  17500,
  120,
  '',
  650,
);
eventDef(1, 'Needle Eye', 'Circuit', alleyCourse, 1, 21500, 145, 'Aya');
eventDef(2, 'Freight Train', 'Drag', rawPath([420, -420], [420, 420]), 1, 15500, 140);
eventDef(2, 'Crane Chase', 'Circuit', dockCircuit, 2, 18500, 160);
eventDef(
  2,
  'Deep Water',
  'Sprint',
  rawPath([280, -420], [420, -420], [420, 140], [280, 140], [280, -140], [0, -140]),
  1,
  25500,
  175,
  'Kestrel',
);
eventDef(3, 'Halo Rush', 'Highway', loopPath, 1, 24000, 175);
eventDef(
  3,
  'Overdrive',
  'Highway',
  pathLen([...loopPath.points.slice(36, -1), ...loopPath.points.slice(0, 37)].reverse()),
  1,
  35000,
  210,
  'Flux',
);
eventDef(4, 'Cloud Nine', 'Drift', climbPath, 1, 23500, 190, '', 1300);
eventDef(4, 'The Last Light', 'Sprint', reversePath(climbPath), 1, 50000, 300, 'Sol');
const midPath = (...n) => rawPath(...n.map(([i, j]) => midNode(i, j)));
eventDef(0, 'Broadway Run', 'Sprint', midPath([0, 0], [1, 2], [2, 4], [3, 6], [4, 8]), 1, 14000, 120);
eventDef(
  0,
  'Midtown Loop',
  'Circuit',
  midPath([1, 2], [2, 2], [3, 2], [3, 3], [3, 4], [2, 4], [1, 4], [1, 3], [1, 2]),
  2,
  16000,
  130,
);

eventDef(0, 'Mesa Park GP', 'Circuit', mesaCircuit, 2, 42000, 250);
const rivalStyles = [
  { name: 'Nova', speed: 44, corner: 0.78, accel: 7.8, color: '#ff3765', label: 'late braker' },
  { name: 'Echo', speed: 42, corner: 1.12, accel: 7.3, color: '#fba638', label: 'corner specialist' },
  { name: 'Zephyr', speed: 47, corner: 0.72, accel: 8.7, color: '#ad61ff', label: 'sprinter' },
];
function lockReason(e) {
  if (profile.rep < thresholds[e.d]) return thresholds[e.d] + ' REP required';
  if (e.boss && !events.some((a) => a.d === e.d && !a.boss && profile.won.includes(a.id)))
    return 'Win a local event first';
  return '';
}
const player = {
  ...home,
  v: 0,
  drift: 0,
  steer: 0,
  damage: 0,
  roll: 0,
  pitch: 0,
  boost: false,
  gear: 1,
  rpm: 900,
  brake: false,
};
let car,
  stats,
  driver = null,
  foot = null,
  focusYaw = 0,
  explosion = 0,
  shake = 0,
  hitWait = 0,
  boostLeft = 0,
  bonusTime = 0,
  bonusText = '',
  selected = 0,
  gps = null,
  navPath = [],
  navWait = 0,
  gamepadActive = false,
  keys = {},
  pad = {},
  race = null,
  summary = null,
  previousButtons = [];
const cops = [],
  traffic = [],
  rivals = [],
  particles = [],
  police = { heat: 0, escape: 0, busted: 0, pressure: 0, trail: [], alert: 0 };
const driverPos = () => foot || player;
function setVehicle(i) {
  removeCar(car);
  car = vehicle(profile.garage[i]);
  stats = specs(i);
  boostLeft = stats.nitro;
  pose(car, player, 0);
}
function place(p, yaw = p.yaw || 0) {
  Object.assign(player, {
    x: p.x,
    z: p.z,
    y: p.y || 0,
    vy: 0,
    spring: 0,
    springV: 0,
    burnout: false,
    launch: 0,
    surge: 0,
    yaw,
    v: 0,
    load: 0,
    drift: 0,
    bite: 0, rollV: 0, squat: 0, squatV: 0,
    steer: 0,
    roll: 0,
    pitch: p.pitch || 0,
    boost: false,
    rpm: 900,
    gear: 1,
    brake: false,
  });
  focusYaw = yaw;
  resetRig();
  hitWait = 0.8;
  shake = 0;
  car.visible = true;
  foot = null;
  if (driver) driver.visible = false;
  frameNum = 0;
  pose(car, player, 0);
}
function aimAt(target) {
  gps = target;
  navWait = 0;
  navPath = [];
}
function clearRace() {
  ext.clear?.();
  for (let r of rivalPool) scene.remove(r);
  rivals.length = 0;
  race = null;
  raceGate.visible = false;
}
function enterCity(reset = true) {
  if (reset) {
    clearRace();
    resetPolice();
    setVehicle(profile.car);
    player.damage = 0;
    place(ext.homePosition?.() || home);
    aimAt((events[selected] || events[0]).start);
  }
  state = 'drive';
  keys = {};
  menuOff();
  audioOn();
  if (reset) {
    if (!ext.homePosition?.()) ext.depart?.();
    toast('M  City map    /    T  City guide    /    V  Photo', 3);
  }
}
function currentHint() {
  let p = driverPos();
  if (ext.meetNear?.(p)) return { name: 'B1 • Car meet', type: 'meet' };
  const venue = ext.near?.(p);
  if (venue) return venue;
  if (dist(p, workshop) < 17) return { type: 'shop', name: 'Kai Works • Parts' };
  if (dist(p, home) < 13) return { type: 'garage', name: 'Home garage' };
  let e = events.find((e) => dist(p, e.start) < 17);
  return e ? { type: 'event', e, name: e.name } : null;
}
function interact() {
  if (race || explosion) return;
  if (police.heat) {
    toast('Lose your tail first');
    return;
  }
  let area = currentHint();
  if (area?.type === 'meet') return ext.meetNow();
  if (area?.type === 'venue') return ext.visit(area.site);
  if (foot && dist(player, foot) > 17) {
    toast('Bring your car closer first');
    return;
  }
  if (!area) {
    openMenu('map');
    return;
  }
  if (area.type === 'event') {
    selected = area.e.id;
    openMenu('map');
  } else if (area.type === 'garage') backHome();
  else {
    player.v = 0;
    openMenu('parts');
  }
}
function exitCar() {
  if (race || explosion || police.heat) return toast('Finish the run first');
  if (foot) {
    if (dist(foot, player) > 4.5) return toast('Move closer to the car or press R');
    foot = null;
    driver.visible = false;
    focusYaw = player.yaw;
    return;
  }
  if (abs(player.v) > 2) return toast('Stop before getting out');
  player.v = 0;
  player.boost = false;
  foot = {
    x: player.x + 1.75 * cos(player.yaw),
    z: player.z + 1.75 * sin(player.yaw),
    yaw: player.yaw,
    v: 0,
    load: 0,
    y: player.y,
  };
  if (!openGround(foot, surface(foot)) || obstruction(foot.x, foot.z, foot.y, 0.32)) {
    foot.x -= 3.5 * cos(player.yaw);
    foot.z -= 3.5 * sin(player.yaw);
  }
  if (!openGround(foot, surface(foot)) || obstruction(foot.x, foot.z, foot.y, 0.32)) {
    foot = null;
    return toast('Move the car for door clearance');
  }
  driver.visible = true;
  toast('On foot  /  F to enter • Shift to sprint');
}
function beginRace(e) {
  if (!e) return;
  let reason = ext.sandbox || e.custom ? '' : lockReason(e);
  if (reason) return toast(reason);
  if (police.heat) return toast('Escape pursuit first');
  clearRace();
  resetPolice();
  explosion = 0;
  selected = e.id;
  aimAt(null);
  const route = e.route,
    drag = e.type === 'Drag',
    slide = e.type === 'Drift';
  const checkpoints = [];
  for (let i = 1; i < route.points.length; i++) {
    const t = route.lengths[i];
    if (
      i === route.points.length - 1 ||
      t - (checkpoints.at(-1) || 0) >= (route === mesaCircuit ? 28 : 68) ||
      dist(route.points[i], route.points[i + 1]) > 58
    )
      checkpoints.push(t);
  }
  race = {
    e,
    t: -3,
    lap: 1,
    lapTime: 0,
    lapStart: 0,
    bestLap: Infinity,
    score: 0,
    progress: 0,
    cp: 0,
    checkpoints,
    place: 1,
    shiftTime: 0,
    perfect: 0,
  };
  let n = slide || e.solo ? 0 : e.boss || drag ? 1 : 3;
  let gap = e.d === 1 ? 2.5 : 3.45;
  let start = along(route, 0, n === 3 ? gap * 0.5 : n ? gap : 0);
  place(start);
  player.damage = 0;
  boostLeft = stats.nitro;
  bonusTime = 0;
  particles.length = 0;
  for (let i = 0; i < n; i++) {
    let style = { ...rivalStyles[e.opponent ?? i] };
    if (e.boss && e.opponent==null) Object.assign(style, { name: e.boss, speed: 54, corner: 1.12, accel: 10, color: '#ff2478' });
    let lane = n === 1 ? -gap : [-1.5 * gap, -0.5 * gap, 1.5 * gap][i];
    let model = rivalPool[i];
    model.visible = true;
    scene.add(model);
    model.userData.original.set(style.color);
    let r = {
      ...along(route, 0, lane),
      ...style,
      car: model,
      lane,
      run: 0,
      v: 0,
      load: 0,
      done: false,
      damage: 0,
      delay: i * 0.17 + 0.19,
    };
    pose(model, r, 0);
    rivals.push(r);
  }
  for (let a of traffic)
    if (dist(a, player) < 34) {
      a.s = (a.s + 100) % a.path.length;
      moveTraffic(a);
    }
  keys = {};
  state = 'drive';
  menuOff();
  audioOn();
  updateGate();
  ext.start?.(race);
}
// Read the bend beyond the gate, including the seam between laps.
function approachingTurn() {
  if (!race) return null;
  let e = race.e,
    path = e.route,
    d = targetDistance();
  if (e.type === 'Drag' || e.type === 'Highway' || (d === path.length && race.lap === e.laps)) return null;
  let q = along(path, d),
    out = along(path, d === path.length ? 5 : d + 5);
  let bend = delta(out.yaw - along(path, d - 5).yaw);
  if (abs(bend) < 0.57) return null;
  let left = dist(q, player),
    target = (e.d === 1 ? 12.2 : 17.5) * stats.grip;
  return {
    bend,
    left,
    limit: sqrt(target * target + 2 * stats.braking * 0.96 * max(0, left - (e.d === 1 ? 12 : 17))),
  };
}
function targetDistance() {
  let r = race;
  return r.checkpoints[r.cp];
}
function updateGate() {
  let path = race.e.route,
    d = targetDistance(),
    q = along(path, d);
  raceGate.position.set(q.x, q.y, q.z);
  raceGate.rotation.y = -q.yaw;
  raceGate.visible = true;
  const finish = race.lap === race.e.laps && race.cp === race.checkpoints.length - 1;
  gateTitle.material = painted(
    finish ? 'FINISH' : 'CHECKPOINT',
    512,
    112,
    '#101829',
    finish ? '#fff383' : '#bcff43',
  );
}
function resetPosition() {
  if (explosion) return;
  if (foot) {
    foot = null;
    driver.visible = false;
    focusYaw = player.yaw;
    return;
  }
  if (race) {
    let d = race.cp ? race.checkpoints[race.cp - 1] : 0;
    place(along(race.e.route, min(d + 0.25, race.e.route.length)));
    if (race.t >= 0) {
      race.t += 2;
      for (let rival of rivals) for (let i = 0; i < 60; i++) moveRival(rival, 1 / 30);
    }
    toast('Checkpoint reset • +2 s');
  } else {
    let hit = surface(player),
      a = hit.e.heading;
    if (abs(delta(player.yaw - a)) > PI / 2) a += PI;
    if (dist(player, climbPath.points.at(-1)) < 21) a = along(climbPath, climbPath.length).yaw + PI;
    place(hit, a);
    if (police.heat) police.busted = min(2.4, police.busted + 0.5);
  }
}
function shiftGear(dir) {
  if (!race && ext.manual?.() && !foot && !ext.activeJob?.()) {
    player.gear = clamp(player.gear + dir, 1, 6);
    return;
  }
  if (!race || race.e.type !== 'Drag' || race.t < 0 || race.shiftTime > 0) return;
  let gear = clamp(player.gear + dir, 1, 6);
  if (gear === player.gear) return;
  let great = dir > 0 && player.rpm / stats.redline >= 0.82 && player.rpm / stats.redline <= 1;
  player.gear = gear;
  race.shiftTime = great ? 0.07 : 0.23;
  if (great) {
    race.perfect++;
    boostLeft = min(stats.nitro, boostLeft + 0.42);
    awardFX('Perfect shift');
  }
}
function moveRival(r, dt) {
  if (r.done || race.t < r.delay) return;
  if (r.destroyed) {
    slideVehicle(r,dt);
    return;
  }
  let path = race.e.route,
    type = race.e.type,
    local = r.run % path.length;
  let speed = type === 'Drag' ? 67 : type === 'Highway' ? r.speed * 1.47 : r.speed;
  for (let ahead = 0; ahead <= 84; ahead += 7) {
    let d = local + ahead;
    if (d >= path.length && race.e.laps === 1) break;
    let sample = (t) =>
      along(path, t > path.length && race.e.laps > 1 ? t % path.length : min(t, path.length));
    let bend = abs(delta(sample(d).yaw - sample(d + 13).yaw));
    if (bend > 0.018) speed = min(speed, sqrt((260 * r.corner) / bend + 25 * ahead));
  }
  if (type === 'Drag') r.accel = race.e.d === 0 ? 8.3 : 9.2;
  speed *= 1 - (r.damage || 0)*0.003;
  r.v = clamp(speed, r.v - dt * 17, r.v + dt * r.accel);
  r.run += r.v * dt;
  r.done = r.run >= race.e.distance;
  if (r.done) r.finish = race.t;
  let d = r.done ? path.length : r.run % path.length,
    lead = along(path, min(d + 10, path.length));
  let q = along(path, d, r.lane * clamp(1 - abs(delta(lead.yaw - along(path, d).yaw)) * 0.45, 0.28, 1));
  r.x = approach(r.x - (r.kick?.x || 0), q.x, 15, dt);
  r.z = approach(r.z - (r.kick?.z || 0), q.z, 15, dt);
  r.y = q.y;
  r.pitch = q.pitch;
  r.yaw -= r.kick?.angle || 0;
  r.yaw += delta(q.yaw - r.yaw) * min(1, dt * 7);
  slideVehicle(r,dt,true);
  r.brake = speed < r.v;
  if (r.done) r.car.visible = false;
}
function finishRace() {
  let r = race,
    e = r.e,
    drift = e.type === 'Drift',
    win = drift ? r.score >= e.goal : r.place === 1;
  let factor = win ? 1 : drift ? 0.17 : [0, 1, 0.53, 0.33, 0.22][r.place];
  let cash = round(e.prize * factor),
    rep = round(e.rep * factor);
  let old = profile.results[e.id],
    achieved = drift ? floor(r.score) : r.t,
    record = !e.custom && (!old || (drift ? achieved > old : achieved < old));
  if (record && !e.custom) profile.results[e.id] = achieved;
  if (win && !e.custom && !profile.won.includes(e.id)) profile.won.push(e.id);
  let unlocked = cityNames.filter(
    (_, i) => profile.rep < thresholds[i] && profile.rep + rep >= thresholds[i],
  );
  profile.cash += cash;
  profile.rep += rep;
  save();
  summary = {
    win,
    record,
    unlocked,
    name: e.name,
    title: win ? (e.boss ? 'Boss defeated' : 'Victory') : drift ? 'Finish' : 'Place ' + r.place,
    detail:
      (drift
        ? floor(r.score) + ' / ' + e.goal + ' drift points'
        : timer(r.t) + (e.laps > 1 ? ' • Best lap ' + timer(r.bestLap) : '')) +
      (record ? ' • Personal best' : ''),
    cash,
    rep,
    note: e.custom
      ? win
        ? 'Street challenge cleared'
        : 'Challenge finished'
      : unlocked.length
        ? 'Unlocked ' + unlocked.join(' & ')
        : win && e.boss
          ? 'Crown earned • ' + cityNames[e.d]
          : win
            ? 'District boss available'
            : drift
              ? 'Slide through bends to reach the target'
              : 'Try a later braking point',
  };
  ext.seriesResult?.(r, summary);
  if (!ext.done?.(r, summary)) openMenu('results');
}
function advanceRace(dt) {
  const r = race,
    e = r.e,
    path = e.route;
  r.lapTime = r.t - r.lapStart;
  for (let a of rivals) moveRival(a, dt);
  let d = targetDistance(),
    last = r.cp ? r.checkpoints[r.cp - 1] : 0;
  let q = along(path, d),
    away = dist(q, player);
  r.progress = (r.lap - 1) * path.length + clamp(d - away, last, d);
  r.place = 1 + rivals.filter((a) => a.run > r.progress + 0.15).length;
  if (away > (e.d === 1 ? 9 : 13)) return;
  if (r.cp === r.checkpoints.length - 1 && r.lap === e.laps) {
    const toLine = (q.x - player.x) * sin(q.yaw) - (q.z - player.z) * cos(q.yaw);
    if (toLine > 2.4 && away > 3) return;
  }
  ext.gate?.(r);
  if (r.cp === r.checkpoints.length - 1) {
    r.bestLap = min(r.bestLap, r.lapTime);
    if (r.lap === e.laps) {
      r.place = 1 + rivals.filter((a) => a.done).length;
      finishRace();
      return;
    }
    r.lap++;
    r.lapStart = r.t;
    r.cp = 0;
    toast('Final lap');
  } else r.cp++;
  updateGate();
}
// Style chain: drifts, near misses and clean shifts build points. Damage drops the chain.
const chain = { points: 0, idle: 0, damage: 0 };
const chainMult = () => min(5, 1 + floor(chain.points / 500));
function chainAdd(n) {
  chain.points += n;
  chain.idle = 0;
}
function chainStep(dt) {
  const p = player;
  // Only new damage breaks the chain. A repair just updates the reference.
  if ((p.hits || 0) > chain.damage) {
    if (chain.points >= 100) awardFX('Chain lost');
    chain.points = 0;
  }
  chain.damage = p.hits || 0;
  if (abs(p.drift) > 0.14 && p.v > 7) chainAdd(dt * p.v * 5);
  if (!chain.points || (chain.idle += dt) < 2.5) return;
  const cash = round(chain.points * chainMult() * 0.15);
  if (cash >= 20) {
    profile.cash += cash;
    profile.rep += floor(cash / 100);
    save();
    awardFX('Chain banked  +' + money(cash));
  }
  chain.points = 0;
}
function awardFX(t) {
  if (t.startsWith('Near miss')) chainAdd(250);
  if (t === 'Perfect shift') chainAdd(150);
  if (t === 'Drafting') chainAdd(60);
  bonusText = t;
  bonusTime = 1.04;
}
function refill(rate, tag) {
  if (!player.boost) boostLeft = min(stats.nitro, boostLeft + rate);
  if (tag && bonusTime < 0.15) awardFX(tag);
}
const forwardRatios = [0.24, 0.405, 0.58, 0.74, 0.895, 1.05];
function driveStep(dt, input) {
  let p = player,
    v = p.v,
    vPrev = v,
    speed = abs(v),
    manual = !race && !ext.activeJob?.() && ext.manual?.(),
    gearbox = manual || race?.e.type === 'Drag';
  const feel = ext.dynamics?.(p, speed) || { grip: 1, brake: 1 };
  let turn = input.turn,
    gas = input.gas,
    brake = input.brake;
  chainStep(dt);
  const mode = profile.garage[profile.car].tune?.drive || 0;
  const staging = speed < 1.8 && gas > 0.5 && brake > 0.5;
  p.burnout = !race && input.drift && gas > 0.55 && speed < 7 && !staging;
  p.launch = staging ? min(1, (p.launch || 0) + dt * 1.5) : 0;
  if (p.launch === 1) p.surge = 0.85;
  else p.surge = max(0, (p.surge || 0) - dt);
  let drift = input.drift && v > 7,
    boost = input.boost && boostLeft > 0 && gas > 0.2 && v >= 0 && !staging && !p.burnout;
  // Assist only on sharp, marked bends. Boost, handbrake and manual braking override it.
  let turnInfo =
    race && profile.assist !== false && v > 11 && !brake && !boost && !drift ? approachingTurn() : null;
  if (turnInfo && v > turnInfo.limit) {
    gas = 0;
    brake = 1;
  }
  p.boost = !!boost;
  p.brake = !!(brake || drift);
  if (boost) boostLeft = max(0, boostLeft - dt);
  const ratios = profile.garage[profile.car].tune?.gears;
  const lastGear = p.gear;
  if (!gearbox)
    p.gear = clamp(
      forwardRatios.findIndex((r, i) => speed < stats.maxV * r * (ratios?.[i] || 1) * 0.94) + 1 || 6,
      1,
      6,
    );
  if (p.gear !== lastGear && speed > 4) ext.rumble?.(0.16, 60);
  let cap = stats.maxV * forwardRatios[p.gear - 1] * (ratios?.[p.gear - 1] || 1);
  p.rpm = stats.redline * clamp(speed / cap + (speed < 3 ? 0.13 + gas * 0.11 : 0), 0.14, 1);
  if (race) race.shiftTime = max(0, race.shiftTime - dt);
  let power = stats.accel * (1 - p.damage * 0.0028) * (1 - Math.pow(speed / stats.maxV, 2.2));
  let drive = profile.garage[profile.car].tune?.drive;
  if (drive === 2) power *= v < 21 ? 1.13 : 0.97;
  if (drive === 1) power *= v < 16 ? 0.93 : 1.06;
  power /= Math.sqrt(ratios?.[p.gear - 1] || 1);
  if (gearbox) {
    if (race?.shiftTime > 0) power = 0;
    else power *= clamp((speed / cap) * 1.4 + 0.25, 0.45, 1);
  }
  if (mode === 3) power *= v < 18 ? 0.92 : 1;
  if (!staging && p.surge > 0 && gas > 0.5) power *= 1 + p.surge * 0.46;
  if (staging || p.burnout) {
    p.v = 0;
    p.rpm = stats.redline * (p.burnout ? 0.87 : 0.49 + 0.19 * p.launch);
    if (p.burnout && abs(turn) > 0.22) {
      const angle = turn * dt * (mode === 3 ? 1.35 : 2.2),
        radius = mode === 3 ? -1 : 1;
      const x = p.x + radius * (sin(p.yaw + angle) - sin(p.yaw)),
        z = p.z + radius * (cos(p.yaw) - cos(p.yaw + angle));
      if (!obstruction(x, z, p.y, 1.4)) {
        p.x = x;
        p.z = z;
        p.yaw = delta(p.yaw + angle);
      }
    }
    return;
  }
  v +=
    (gas * (v < 0 ? 22 : power) - brake * (v > 0 ? stats.braking * feel.brake : 7) + (boost ? 14 : 0)) * dt;
  if (gearbox && v > cap + (p.gear === 6 ? 15 : 0)) v = max(cap + (p.gear === 6 ? 15 : 0), v - dt * 26);
  let drag = 0.65 + (gas < 0.01 ? 1.55 : 0) + (drift ? 6.3 : 0) + abs(p.steer) * speed * 0.082;
  v = Math.sign(v) * max(0, abs(v) - drag * dt);
  p.v = clamp(v, -13, stats.maxV + 16);
  p.load = approach(p.load || 0, clamp((p.v - vPrev) / dt, -27, 27) * 0.002, 8, dt);
  // Let small stick movements trim a line without reducing full steering lock.
  const flowing = race?.e.type !== 'Highway';
  const command = flowing ? turn * (0.82 + 0.18 * abs(turn)) : turn;
  const release = abs(command) < abs(p.steer) || command * p.steer < 0;
  p.steer = approach(
    p.steer,
    command,
    !flowing ? (drift ? 6 : 10) : drift ? 7.4 : release ? 13 : mix(11.5, 9.4, clamp(speed / 56, 0, 1)),
    dt,
  );
  let steerRate = clamp(2.15 / (1 + speed * 0.025), 0.56, 1.95) * stats.grip * feel.grip;
  const transfer = clamp(-(p.load || 0) * 2, -0.075, 0.1);
  if (!race || mode) steerRate *= 1 + transfer - (mode === 3 ? 0.15 * gas * min(speed / 22, 1) : 0);
  if (gearbox && !manual) steerRate *= 0.4;
  // Tyre limit: ask for more cornering than the tyres have and the car washes wide gradually.
  const free = !race && !drift;
  const limit = 24 * stats.grip * feel.grip * (profile.weather === 2 ? 0.78 : 1) * (1 + speed / 220);
  const over = free ? clamp((abs(p.steer) * steerRate * speed) / limit - 0.8, 0, 0.6) : 0;
  steerRate *= 1 - over * (mode === 1 ? 0.12 : mode === 2 ? 0.34 : 0.22);
  // Throttle in a corner: rear drive steps out, front drive pushes, all-wheel drive stays planted.
  const throttle = free && v > 6 ? gas * abs(p.steer) * clamp(1 - speed / 48, 0, 1) : 0;
  if (mode === 2) steerRate *= 1 - throttle * 0.16;
  const slide = throttle * (mode === 1 ? 0.2 : mode === 0 ? 0.07 : 0) + (mode === 1 ? over * 0.12 : 0);
  // The handbrake slide builds over a moment instead of snapping to full angle.
  p.bite = approach(p.bite || 0, drift ? 1 : 0, drift ? 4.5 : 8, dt);
  let steering = p.steer * clamp(v / 6, -1, 1);
  const driftRate=max(1.72, steerRate * 1.37);
  const yawRate=steering*(race ? (drift ? driftRate : steerRate) :
    mix(steerRate,driftRate,p.bite)*(1-.22*max(0,-p.drift*steering)));
  p.yaw = delta(p.yaw + yawRate * dt);
  p.drift = approach(
    p.drift,
    (drift
      ? mix(0.42, [0.57, 0.71, 0.43, 0.32][mode], p.bite)
      : (!flowing ? 0.048 : mix(0.04, 0.062, clamp(speed / 42, 0, 1))) + slide) *
      p.steer *
      (profile.weather === 2 ? 1.13 : 1),
    p.steer * p.drift < 0 ? 8.4 : drift ? 4.4 : 6.5,
    dt,
  );
  const spring = (key, target) => {
    const step = min(dt, 0.033);
    p[key + 'V'] = (p[key + 'V'] || 0) + ((target - (p[key] || 0)) * 90 - (p[key + 'V'] || 0) * 9) * step;
    p[key] = (p[key] || 0) + p[key + 'V'] * step;
  };
  spring('roll', p.steer * min(0.095, speed * 0.003));
  spring('squat', clamp((p.load || 0) * 1.1, -0.055, 0.03));
  if (abs(p.drift) > 0.17 && v > 7) {
    refill(dt * 0.8, 'Drift');
    if (race?.e.type === 'Drift') race.score += abs(p.drift) * v * dt * 68;
  }
  let heading = p.yaw - p.drift;
  // Small steps prevent tunnelling through thin dividers at boost speed.
  const steps = max(1, Math.ceil((abs(v) * dt) / 0.65));
  let q;
  for (let k = 0; k < steps; k++) {
    const x = p.x,
      z = p.z;
    p.x += (sin(heading) * dt * p.v) / steps;
    p.z -= (cos(heading) * dt * p.v) / steps;
    q = surface(p);
    // Only the elevated, continuously railed Cloudrise deck constrains steering.
    if (q.e.id === 4 && abs(q.y - p.y) < 2 && q.edge > -0.98 && q.y > 0.25) {
      const nx = (p.x - q.x) / q.d,
        nz = (p.z - q.z) / q.d;
      p.x = q.x + nx * (q.e.width - 1.02);
      p.z = q.z + nz * (q.e.width - 1.02);
      const hit = (nx * sin(heading) - nz * cos(heading)) * p.v;
      if (hit > 0) {
        impact(hit, null, true);
        let tangent = q.e.heading;
        if (abs(delta(tangent - p.yaw)) > PI / 2) tangent += PI;
        p.yaw = delta(p.yaw + delta(tangent - p.yaw) * 0.74);
        p.v *= 0.79;
        p.drift = 0;
      }
      q = surface(p);
      break;
    }
    if (!openGround(p, q)) {
      p.x = x;
      p.z = z;
      p.v *= -0.16;
      p.drift = 0;
      q = surface(p);
      break;
    }
    if (p.y > 1.5 && q.e.id === 4) continue;
    let normalSpeed = 0;
    for (const offset of car.userData.hull) {
      const hit = obstruction(p.x + sin(p.yaw) * offset, p.z - cos(p.yaw) * offset, p.y, car.userData.hullRadius);
      if (!hit) continue;
      p.x += hit.nx * hit.depth;
      p.z += hit.nz * hit.depth;
      normalSpeed = max(normalSpeed, (hit.nz * cos(heading) - hit.nx * sin(heading)) * p.v);
    }
    if (normalSpeed > 0) {
      impact(normalSpeed, null, true);
      p.v *= normalSpeed > abs(p.v) * 0.82 ? -0.12 : 1 - (0.52 * normalSpeed) / max(0.1, abs(p.v));
      p.drift *= 0.6;
      q = surface(p);
      break;
    }
  }
  // A short impulse on each curb crossing drives a damped suspension.
  const driveway = p.x < -12 && p.x > -16 && abs(p.z - 65) < 2.85;
  const curb = !driveway && abs(q.edge) < 0.48 && q.e.id < 3;
  if (curb && !p.curb) p.springV = min(1.6, abs(p.v) * 0.075);
  p.curb = curb;
  p.springV = ((p.springV || 0) - (p.spring || 0) * 145 * dt) * Math.exp(-9 * dt);
  p.spring = clamp((p.spring || 0) + p.springV * dt, -0.065, 0.1);
  if (ext.deck?.(p) == null && q.edge > 0.4 && p.x < -600 && !(p.z > 1230 && p.x < -1010)) {
    p.v = clamp(p.v, -12, max(30, abs(p.v) - 28 * dt));
    // Dirt mounds every so often launch the car.
    const bump = Math.hypot((((p.x % 140) + 140) % 140) - 70, (((p.z % 140) + 140) % 140) - 70) < 7;
    if (bump && p.y <= ground(p.x, p.z) + 0.1 && p.v > 18) p.vy = p.v * 0.28;
    p.vy = (p.vy || 0) - 24 * dt;
    p.y += p.vy * dt;
    const floorY = ground(p.x, p.z);
    if (p.y <= floorY) {
      p.vy = clamp((floorY - p.y) / max(dt, 0.001), 0, 12);
      p.y = floorY;
    }
    if (inLake(p.x, p.z)) p.v = clamp(p.v, -6, 9);
    p.pitch = atan2(p.vy, max(8, p.v)) * 0.6;
    return;
  }
  p.vy = 0;
  p.y = driveHeight(p, q);
  const paved = q.edge <= 0.4 && abs(p.y - q.y) < 0.4;
  const parking = p.x >= -37.5 && p.x <= -14 && abs(p.z - 65) <= 8;
  if (!paved && !parking && p.y === 0) p.v *= Math.exp(-dt * (q.edge < 3 ? 0.12 : 0.38));
  p.pitch = approach(
    p.pitch,
    paved ? atan2(q.e.b.y - q.e.a.y, q.e.len) * cos(p.yaw - q.e.heading) : 0,
    14,
    dt,
  );
}
function walkStep(dt, input) {
  foot.yaw += input.turn * dt * 2.75;
  foot.v = approach(
    foot.v,
    (input.gas - input.brake) * (input.boost ? 8 + min(4, profile.night.xp * 0.1) : 4.6),
    13,
    dt,
  );
  foot.jump = Math.max(0, (foot.jump || 0) - dt);
  foot.gait = (foot.gait || 0) + foot.v * dt * 2.35;
  let next = { x: foot.x + sin(foot.yaw) * foot.v * dt, z: foot.z - cos(foot.yaw) * foot.v * dt };
  let q = surface(next);
  next.y = foot.y;
  if (openGround(next, q) && !obstruction(next.x, next.z, foot.y, 0.32) && dist(player, next) > 1.06)
    Object.assign(foot, next, { y: driveHeight(next, q) });
}
// Closed form damped spring. The camera follows travel direction independently of steering.
let rig = {};
function resetRig() {
  rig = {};
}
function updateView(dt) {
  let p = driverPos(),
    ratio = clamp(abs(p.v) / stats.maxV, 0, 1.3),
    first = profile.camera === 2 && !foot && !explosion;
  const chase = !first && !foot && !explosion,
    mode = foot ? 'walk' : explosion ? 'wreck' : profile.camera;
  const target = p.yaw - (p.drift || 0) * 0.83;
  if (rig.mode !== mode || rig.owner !== p || hypot(p.x - rig.x, p.z - rig.z) > 18) {
    rig = { mode, owner: p, velocity: 0, pitch: p.pitch || 0, lift: p.y, back: Infinity };
    focusYaw = target;
  }
  rig.x = p.x;
  rig.z = p.z;
  const freq = chase ? [9.6, 15, 7.4][profile.follow || 0] + min(4, ratio * 4) : 19;
  const err = delta(focusYaw - target),
    b = rig.velocity + freq * err,
    decay = Math.exp(-freq * dt);
  rig.velocity = (rig.velocity - freq * b * dt) * decay;
  focusYaw = delta(target + clamp((err + b * dt) * decay, -0.62, 0.62));
  // Orbit independently of steering. Release to blend back to the driving line.
  const rear = !explosion && !foot && (keys.KeyI || pad.rear);
  const orbit = chase && !rear ? (pad.orbit || 0) : 0;
  rig.orbit = orbit ? delta((rig.orbit || 0) + orbit * dt * 3.6)
    : approach(rig.orbit || 0, 0, 7, dt);
  rig.liftAngle = approach(rig.liftAngle || 0, chase ? pad.lift || 0 : 0, 7, dt);
  const yaw = rear ? p.yaw + PI : first ? p.yaw : focusYaw + rig.orbit;
  const aim = yaw + (chase && !rear ? 0.26 * delta(target - focusYaw) : 0);
  rig.pitch = approach(rig.pitch, p.pitch || 0, 10, dt);
  rig.lift = approach(rig.lift, p.y, 16, dt);
  const altitude = first ? p.y : clamp(rig.lift, p.y - 0.28, p.y + 0.32);
  const pitch = rear ? -(p.pitch || 0) : first ? p.pitch || 0 : rig.pitch;
  let back = explosion ? 11 : foot ? 4.9 : [7.75, 10.5, -0.87][profile.camera],
    height = explosion ? 4.7 : foot ? 2.65 : [3, 5.45, 1.35][profile.camera];
  let look = foot ? 5 : first ? 25 : 12 + ratio * 6;
  if (rear) {
    back = 0;
    height = 1.65;
    look = 22;
  } else if (chase) {
    height += rig.liftAngle * 1.6;
    look *= 1 - 0.88 * min(1, abs(rig.orbit) * 1.8);
  }
  const vista = !rear && !foot && !first && !race ? clamp((p.y - 136) / 6, 0, 1) * clamp(1 - abs(p.v) / 17, 0, 1) : 0;
  back += vista * 4.1;
  height += vista * 4.7;
  look += vista * 9;
  // Sweep the boom for solid scenery, then ease back out.
  if (back > 2.5) {
    for (let d = 1.4; d <= back + 0.4; d += 0.4) {
      if (
        obstruction(
          p.x - sin(yaw) * d,
          p.z + cos(yaw) * d,
          p.y + 0.65 + ((height - 0.65) * d) / back,
          0.34,
          0.35,
        )
      ) {
        back = max(1.55, d - 0.42);
        break;
      }
    }
  }
  if (!rear) {
    rig.back = back < rig.back ? back : approach(rig.back, back, 4.8, dt);
    back = rig.back;
  }
  let jiggle = !profile.cinema ? 0 : (shake + (p.boost ? 0.023 : 0)) * ((Math.random() - 0.5) * 2);
  cam.position.set(
    p.x - sin(yaw) * back + jiggle,
    altitude + height - back * pitch + jiggle * 0.52,
    p.z + cos(yaw) * back,
  );
  lookPoint.set(
    p.x + sin(aim) * look,
    altitude + (foot ? 1.25 : first ? 1.35 : 0.42) + look * pitch,
    p.z - cos(aim) * look,
  );
  cam.fov = approach(cam.fov, (foot ? 63 : 62 + ratio * 11) + (p.boost ? 13 : 0) + 8*(ext.shock||0) + (W < H ? 13 : 0), 6, dt);
  cam.updateProjectionMatrix();
  car.visible = !first && !rear;
  headlight.position.copy(car.position);
  headlight.position.y += 0.79;
  headlight.target.position.set(p.x + 12 * sin(p.yaw), p.y + 0.1, p.z - 12 * cos(p.yaw));
  headlight.visible = !profile.lightsOff && !foot && profile.quality > 0;
}
