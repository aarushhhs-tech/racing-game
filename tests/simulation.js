'use strict';
function isShowroom() {
  return false;
}
function toast() {}
function openMenu(k) {
  state = k;
}
function menuOff() {}
profile.sound = false;
setVehicle(1);
place(home);
// Leave the road, turn in the garage lot, walk across it and reset.
const coastInput = { turn: 0, gas: 0, brake: 0, boost: false, drift: false };
place({ x: 0, z: 65 }, -PI / 2);
player.v = 16;
for (let i = 0; i < 102; i++) driveStep(1 / 60, coastInput);
assert.ok(player.x < -21 && surface(player).edge > 5 && player.damage === 0);
updateView(1 / 60);
assert.ok(rig.back > 6);
const lotYaw = player.yaw;
pad.orbit = 1;
for (let i = 0; i < 30; i++) updateView(1 / 60);
assert.ok(rig.orbit > 1.5 && player.yaw === lotYaw, 'Free look leaves steering alone');
pad.orbit = 0;
for (let i = 0; i < 60; i++) updateView(1 / 60);
assert.ok(abs(rig.orbit) < 0.01);
keys.KeyI = 1;
updateView(1 / 60);
assert.ok(!car.visible && lookPoint.x > player.x, 'Rear camera faces east when driving west');
keys.KeyI = 0;
updateView(1 / 60);
assert.ok(car.visible && rig.back > 6, 'Return to chase without clipping through car');
assert.ok(citizens.filter(a => a.k < 8).every(a => a.crossing?.reach > 0));
assert.ok(trafficStop - stopLine >= 2 && stopLine - crossingCenter > 1.1);
for (let i = 0; i < 24; i++) driveStep(1 / 60, { ...coastInput, turn: 1 });
assert.ok(delta(player.yaw - lotYaw) > 0.3 && player.damage === 0);
player.v = 0;
exitCar();
assert.ok(foot);
const origin = { ...foot };
for (let i = 0; i < 30; i++) walkStep(1 / 60, { ...coastInput, gas: 1 });
assert.ok(dist(origin, foot) > 1.3);
exitCar();
resetPosition();
assert.ok(!foot && surface(player).edge < 0);
// A building on the other side of this street must stop a boosted car.
place({ x: 18, z: 65 }, PI / 2);
player.v = 65;
for (let i = 0; i < 20; i++) driveStep(1 / 60, coastInput);
assert.ok(player.x < 33 && player.v < 0);
place(home);
assert.equal(signals.length, 168);
for (const a of signals) {
  assert.ok(surface(a.post).edge > 0.42);
  assert.ok(surface(a).edge < 0);
}
for (const a of roadLights) assert.ok(surface(a).edge > 0.42);
updateView(1 / 60);
player.yaw = 0.5;
updateView(1 / 60);
assert.ok(focusYaw > 0 && focusYaw < 0.15);
for (let k = 0; k < 60; k++) updateView(1 / 60);
assert.ok(abs(focusYaw - 0.5) < 0.01);
place(home);
assert.equal(events.length, 16);
assert.ok(mesaCircuit.length > 5000 && dist(mesaCircuit.points[0], mesaCircuit.points.at(-1)) < 0.01);
assert.ok(coreLandmarks.length >= 4);
assert.ok(routeTo(home, events[15].start).length > 15);
for (const a of traffic.filter((a) => a.crossings))
  for (let d = 0; d < a.path.length; d += 10)
    assert.ok(surface(along(a.path, d, a.lane)).edge < 1, 'Traffic lane left the road');
assert.equal(lockReason(events[0]), '');
assert.ok(lockReason(events[2]));
assert.ok(lockReason(events[3]));
assert.equal(cityNames.length, 5);
for (let e of events) {
  const dest = routeTo(home, e.start);
  for (let i = 1; i < dest.length; i++)
    assert.ok(dist(dest[i], dest[i - 1]) <= 141, 'Connected GPS path to ' + e.name);
  for (let d = 0; d < e.route.length; d += 5)
    assert.ok(surface(along(e.route, d)).edge < 0, 'Road under ' + e.name);
}
for (let i = 0; i < roster.length; i++) {
  const cfg = profile.garage[i],
    m = vehicle(cfg);
  pose(m, player, 0.016);
  assert.ok(specs(i).maxV > 0);
  assert.ok(m.userData.hullRadius > 0 && m.userData.hull[1] > 0 && m.userData.hull[2] < 0);
  assert.ok(m.userData.leds.length >= 4);
  removeCar(m);
}
const startCash = profile.cash;
addHeat(1);
for (let k = 0; k < 1200 && police.heat; k++) pursuit(1 / 60);
assert.equal(profile.cash, startCash - 800, 'Arrest fine');
addHeat(1);
cops[0].z += 510;
for (let k = 0; k < 360 && police.heat; k++) pursuit(1 / 60);
assert.equal(profile.cash, startCash - 800 + 1250, 'Evasion bonus');
const wreck = {...home,v:14};
hitWait = 0;
impact(90,wreck);
assert.ok(wreck.destroyed && wreck.v === 0 && player.damage === 0 && !explosion);
profile.playerDamage = true;
hitWait = 0;
impact(90);
hitWait = 0;
impact(90);
assert.ok(explosion > 0);
simulate(2.5, {});
assert.equal(player.damage, 0);
assert.equal(dist(player, workshop), 0);
profile.playerDamage = false;
exitCar();
assert.ok(foot);
exitCar();
assert.ok(!foot);
boostLeft = 0.2;
player.v = 20;
const other = { x: player.x, z: player.z - 10, y: player.y, yaw: 0, v: 18 };
vehicleContact(other, 0.1);
assert.ok(boostLeft > 0.2, 'Draft');
other.x += 3;
other.z = player.z - 4;
vehicleContact(other, 0.1);
other.z += 6;
vehicleContact(other, 0.1);
assert.ok(boostLeft > 1, 'Near miss');
const input = { turn: 1, gas: 1, brake: 0, drift: true, boost: false };
for (let i = 0; i < 16; i++) driveStep(1 / 60, input);
assert.ok(boostLeft > 1.04, 'Drift');
for (const e of events) {
  // Isolate eligibility from the separate progression checks. The bot uses the
  // stock starter, has no collision immunity and runs against the real field.
  if (e.d > 0) {
    profile.rep = 1000;
    profile.won = events.filter((a) => a.id < e.id).map((a) => a.id);
  }
  assert.equal(lockReason(e), '', e.name + ' unlocked');
  beginRace(e);
  race.t = 0.01;
  const cash = profile.cash,
    rep = profile.rep;
  for (let i = 0; i < (e.route === mesaCircuit ? 420 : 180) * 60 && state === 'drive'; i++) {
    const d = targetDistance(),
      path = e.route,
      p = along(path, d),
      v = player.v,
      err = delta(angleTo(player, p) - player.yaw);
    const left = dist(player, p),
      bend = abs(delta(along(path, d + 0.5).yaw - along(path, d - 0.5).yaw));
    let goal = min(
      e.d === 4 ? 33 : 66,
      (bend > 0.64 && d < path.length ? 10 : 60) + max(0, left - 12) * 0.39,
    );
    if (abs(err) > 1.1) goal = 10;
    if (e.type === 'Drag' && player.rpm / stats.redline > 0.9) shiftGear(1);
    const inputs = {
      turn: clamp(err * 3, -1, 1),
      gas: +(goal > v),
      brake: +(v > goal + 2),
      drift: e.type === 'Drift' && abs(err) > 0.26,
      boost: e.type === 'Drag' && player.gear >= 2,
    };
    worldTime += 1 / 60;
    simulate(1 / 60, inputs);
    assert.ok(race, 'Wreck on ' + e.name);
  }
  assert.equal(state, 'results', e.name);
  assert.ok(profile.cash > cash && profile.rep > rep);
  assert.equal(read(saveKey, null).cash, profile.cash);
  if (e.type === 'Drag') {
    assert.ok(race.perfect > 0);
    assert.equal(race.place, 1);
  }
  if (e.type === 'Drift') assert.ok(race.score >= e.goal);
  if (e.id === 0) {
    assert.equal(lockReason(events[2]), '');
    assert.equal(lockReason(events[3]), '');
  }
  console.log(e.name, summary.title, timer(race.t), round(player.damage) + '% damage');
}
console.log('All simulation checks passed.');
