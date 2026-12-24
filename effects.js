'use strict';
const fxCubes = new T.InstancedMesh(cubeGeo, unlit, 220);
const mistMat = new T.MeshBasicMaterial({
  map: softDot,
  transparent: true,
  opacity: 0.48,
  depthWrite: false,
});
const mist = new T.InstancedMesh(planeGeo, mistMat, 220);
const fxMatrix = new T.Matrix4();
const skids = new T.InstancedMesh(
  planeGeo,
  new T.MeshBasicMaterial({ color: 0x020208, transparent: true, opacity: 0.55, depthWrite: false }),
  600,
);
skids.count = 0;
skids.frustumCulled = false;
skids.layers.set(1);
scene.add(skids);
let skidNext = 0;
function skid(x, y, z, yaw, length) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(-PI / 2, -yaw, 0, 'YXZ');
  dummy.scale.set(0.27, length, 1);
  dummy.updateMatrix();
  skids.setMatrixAt(skidNext, dummy.matrix);
  dummy.rotation.order = 'XYZ';
  skidNext = (skidNext + 1) % 600;
  skids.count = max(skids.count, skidNext || 600);
  skids.instanceMatrix.needsUpdate = true;
}
for (let m of [fxCubes, mist]) {
  scene.add(m);
  m.layers.set(1);
  m.frustumCulled = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
}
// Preallocate a bounded pool so pileups never shift a full array or allocate bursts.
const spareParticles = Array.from({length:210},()=>({}));
let recycleParticle=0;
function debrisScale(){
  const base=[.47,.71,.88][profile.quality]||.7;
  return base*(player.frameTime>.026?.65:1)*(particles.length>80?.55:1);
}
function puff(x, y, z, color, r, life, kind = 'smoke', dx = 0, dy = 0, dz = 0) {
  const limit=player.frameTime>.032?78:[92,135,190][profile.quality]||135;
  let a;
  if(particles.length>=limit){
    if(kind==='trail'||kind==='smoke')return;
    a=particles[recycleParticle++%particles.length];
  }else{
    a=spareParticles.pop()||{};
    particles.push(a);
  }
  a.x = x; a.y = y; a.z = z; a.color = color; a.r = r;
  a.life = a.max = life; a.kind = kind; a.dx = dx; a.dy = dy; a.dz = dz;
  a.floor=y-.6;
}
function rupture(a, fire = false) {
  const count=Math.ceil((fire?46:14)*debrisScale());
  for (let i = 0; i < count; i++) {
    let c = fire && i % 2 ? 'flame' : i % 5 ? 'spark' : 'part',
      side = (Math.random() - 0.5) * 17;
    puff(
      a.x,
      a.y + 0.65,
      a.z,
      c === 'flame'
        ? pick([0xff4200, 0xffb600, 0xfff88f])
        : c === 'spark'
          ? 0xffba3d
          : pick([0x171421, 0x7b88a3, 0xff6c27]),
      c === 'flame' ? 2.3 : c === 'spark' ? 0.085 : 0.44,
      Math.random() * 0.79 + 0.45,
      c,
      side,
      Math.random() * 9,
      (Math.random() - 0.5) * 16,
    );
  }
}
function impact(speed, other, wall = false) {
  if (explosion || speed < 4) return;
  if(speed>12)ext.impactLoad=.78;
  // Every struck vehicle has its own damage state, independent of player immunity.
  if (other && !other.destroyed) {
    const previous = other.damage || 0;
    other.damage = min(100, previous + (speed - 3) * 2.55);
    if (other.damage >= 100) {
      other.destroyed = 18;
      other.v = 0;
      other.brake = true;
      rupture(other, true);
    } else if (previous < 55 && other.damage >= 55) rupture(other, false);
  }
  if (hitWait > 0 || ext.relaxed?.()) return;
  ext.impact?.(speed);
  shake = min(0.75, speed * 0.016);
  hitWait = 0.61;
  if(speed>22){
    if(profile.cinema && !calm && !race)ext.shock=min(1,speed/40);
    const shards=Math.ceil(min(17,speed*.46)*debrisScale());
    for(let i=0;i<shards;i++){
      const x=player.x+1.5*sin(player.yaw),z=player.z-1.5*cos(player.yaw);
      puff(x,player.y+.83,z,i%3?0xabdfff:0xe5ffff,.06+Math.random()*.11,
        .65+Math.random()*.59,'glass',Math.random()*15-7.5,2+Math.random()*6,Math.random()*15-7.5);
    }
  }
  if (profile.playerDamage) {
    const harm = clamp((speed-3)*(wall ? 0.77 : 1.21)*stats.armor,1,70);
    player.damage = min(100, player.damage + harm);
  }
  player.hits = (player.hits || 0) + 1;
  rupture(player, player.damage >= 100);
  if (!ext.roadCue?.(7,min(.88,speed*.023))) noise(player.damage >= 100 ? 1.38 : 0.29, 0.39);
  if (player.damage >= 100) {
    explosion = 2.4;
    player.v = 0;
    player.boost = false;
    clearRace();
    resetPolice();
    toast('Wrecked • Recovery truck dispatched', 2.4);
  }
}
const rainPos = new Float32Array(6 * 2700),
  rainGeo = new T.BufferGeometry();
rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3).setUsage(T.DynamicDrawUsage));
const rain = new T.LineSegments(
  rainGeo,
  new T.LineBasicMaterial({ color: 0x9cc7fe, transparent: true, opacity: 0.33, depthWrite: false }),
);
scene.add(rain);
rain.layers.set(1);
rain.frustumCulled = false;
const rainSeeds = Array.from({ length: 2700 }, () => [rand() * 50, rand() * 20, rand() * 50]);
function renderWeather() {
  let amount = profile.weather === 2 ? 2600 : profile.weather === 1 ? 670 : 0;
  if (abs(cam.position.x + 560) < 15 && abs(cam.position.z) > 52 && abs(cam.position.z) < 367) amount = 0;
  if (cam.position.y < 0 && cam.position.x > 672) amount = 0;
  if(ext.cover?.(cam.position)) amount=0;
  rain.visible = !!amount;
  if (!amount) return;
  if (!profile.quality) amount *= 0.5;
  let wind = profile.weather === 2 ? 0.17 : 0.03,
    len = profile.weather === 2 ? 1.1 : 0.47;
  for (let i = 0; i < amount; i++) {
    let [u, v, w] = rainSeeds[i],
      x = ((((u + worldTime * 3 - cam.position.x) % 50) + 50) % 50) - 25 + cam.position.x,
      y = ((((v - worldTime * 22) % 20) + 20) % 20) - 6 + cam.position.y,
      z = ((((w - cam.position.z) % 50) + 50) % 50) - 25 + cam.position.z;
    rainPos.set([x, y, z, x - wind, y + len, z], i * 6);
  }
  rainGeo.attributes.position.needsUpdate = true;
  rainGeo.setDrawRange(0, amount * 2);
}
let particleTimer = 0;
function effects(dt) {
  fireworks.visible = profile.weather < 2;
  fireworks.material.uniforms.t.value = worldTime;
  let p = player;
  particleTimer += dt;
  if (particleTimer > 0.027) {
    particleTimer = 0;
    if (!foot && !isShowroom()) {
      for (let side of [-1, 1]) {
        let x = p.x - 1.68 * sin(p.yaw) + side * 0.81 * cos(p.yaw),
          z = p.z + 1.68 * cos(p.yaw) + side * 0.81 * sin(p.yaw);
        if (p.burnout || (abs(p.drift) > 0.14 && p.v > 7))
          skid(x, p.y + 0.035, z, p.yaw + p.drift, max(0.5, p.v * 0.04));
        if (p.burnout || (abs(p.drift) > 0.14 && p.v > 7))
          puff(x, p.y + 0.35, z, 0xb1c7f5, 1.32, 0.97, 'smoke', side * 0.8, 1.2, 0);
        if (p.v > 22 && Math.random() < 0.36 + 0.16 * profile.weather)
          puff(x, p.y + 0.13, z, 0x89a2d2, 0.62, 0.42, 'smoke', 0, 0.57, 0);
        if (p.v > 30)
          puff(x, p.y + 0.52, z, p.boost ? 0x49eaff : 0xe81744, 0.18, p.boost ? 0.24 : 0.12, 'trail');
        if (p.boost) {
          puff(x, p.y + 0.19, z, 0x497cff, 0.82, 0.19, 'flame');
          puff(x, p.y + 0.19, z, 0xe8fbff, 0.36, 0.1, 'flame');
          if (Math.random() < 0.3) puff(x, p.y + 0.2, z, 0xffa53d, 0.07, 0.35, 'spark', side * 2, 2, 0);
        }
      }
      if (p.damage > 53 || explosion)
        puff(p.x, p.y + 1.1, p.z, explosion ? 0x242434 : 0x9497af, 1.64, 1.52, 'smoke', 0.48, 2.4, 0);
    }
    for (let a of smokestacks)
      if (dist(p, a) < 100)
        puff(a.x, a.y, a.z, 0xdad1cd, 2, 2.4, 'smoke', Math.random(), 2, Math.random() * 0.7);
  }
  fxCubes.count = 0;
  mist.count = 0;
  for (let i = particles.length - 1; i >= 0; i--) {
    let a = particles[i];
    a.life -= dt;
    if (a.life <= 0) {
      spareParticles.push(a);
      const last = particles.pop();
      if (i < particles.length) particles[i] = last;
      continue;
    }
    a.x += a.dx * dt;
    a.y += a.dy * dt;
    a.z += a.dz * dt;
    let mixLife = a.life / a.max;
    if (a.kind === 'part' || a.kind === 'spark' || a.kind==='glass') {
      if(a.y<a.floor && a.dy<0){
        a.y=a.floor;a.dy*=-.36;a.dx*=.68;a.dz*=.68;
      }
      a.dy -= dt * 16;
      let r = a.r * mixLife;
      stampObject(fxCubes, a.x, a.y, a.z, r, r * (a.kind==="glass"?.1:.51), r * 2.3, a.color, a.life * 10);
    } else {
      let size = a.kind === 'smoke' ? a.r * (2.25 - 1.6 * mixLife) : a.r * mixLife;
      fxMatrix
        .makeRotationFromQuaternion(cam.quaternion)
        .scale(dummy.scale.set(size, size, 1))
        .setPosition(a.x, a.y, a.z);
      let i = mist.count++;
      mist.setMatrixAt(i, fxMatrix);
      mist.setColorAt(i, tempColor.set(a.color).multiplyScalar(a.kind === 'smoke' ? mixLife : 2.6));
    }
  }
  for (let m of [fxCubes, mist]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  renderWeather();
}
let audioCtx, motorGain, sirenGain, engineTone, sirenTone, windGain, windNode;
function randomNoise(t) {
  let buf = audioCtx.createBuffer(1, round(t * audioCtx.sampleRate), audioCtx.sampleRate),
    d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  let source = audioCtx.createBufferSource();
  source.buffer = buf;
  return source;
}
function audioOn() {
  if (!profile.sound) return;
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
      function gain() {
        let g = audioCtx.createGain();
        g.gain.value = 0;
        g.connect(audioCtx.destination);
        return g;
      }
      motorGain = gain();
      sirenGain = gain();
      windGain = gain();
      engineTone = audioCtx.createOscillator();
      engineTone.type = 'sawtooth';
      let filter = audioCtx.createBiquadFilter();
      filter.frequency.value = 420;
      engineTone.connect(filter);
      filter.connect(motorGain);
      engineTone.start();
      sirenTone = audioCtx.createOscillator();
      sirenTone.connect(sirenGain);
      sirenTone.start();
      windNode = randomNoise(2);
      windNode.loop = true;
      let low = audioCtx.createBiquadFilter();
      low.frequency.value = 830;
      windNode.connect(low);
      low.connect(windGain);
      windNode.start();
    }
    audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}
function noise(time, volume) {
  if (!audioCtx || !profile.sound) return;
  let n = randomNoise(time),
    g = audioCtx.createGain(),
    t = audioCtx.currentTime;
  n.connect(g);
  g.connect(audioCtx.destination);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  n.start();
}
function tone(hz, duration) {
  if (!audioCtx || !profile.sound) return;
  let o = audioCtx.createOscillator(),
    g = audioCtx.createGain(),
    t = audioCtx.currentTime;
  o.frequency.value = hz;
  o.type = 'triangle';
  o.connect(g);
  g.connect(audioCtx.destination);
  g.gain.setValueAtTime(0.095, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.start();
  o.stop(t + duration);
}
// Extra engine layers: a deep rumble under the main tone and a growl that opens up with revs.
let layers,
  heardGear = 1,
  shiftDip = 0;
function engineLayers() {
  const voice = (type, level, output) => {
    const o = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    o.type = type;
    g.gain.value = level;
    o.connect(g).connect(output);
    o.start();
    return { o, g };
  };
  const filter = audioCtx.createBiquadFilter();
  filter.Q.value = 4;
  filter.connect(motorGain);
  return { filter, sub: voice('sine', 1.3, motorGain), growl: voice('sawtooth', 0.3, filter) };
}
function soundStep() {
  if (!audioCtx) return;
  ext.sound?.();
  const sampled = ext.engineAudio?.();
  let active = !sampled && profile.sound && state === 'drive' && !explosion,
    t = audioCtx.currentTime;
  function set(p, a) {
    p.setTargetAtTime(a, t, 0.055);
  }
  const pipe = profile.garage[profile.car].tune?.exhaust || 0;
  const timbre =
    stats.cyl === 1
      ? 'sine'
      : pipe === 2
        ? 'triangle'
        : stats.cyl === 8 && pipe === 1
          ? 'square'
          : 'sawtooth';
  if (engineTone.type !== timbre) engineTone.type = timbre;
  layers ??= engineLayers();
  // A short drop in volume makes each gear change audible.
  if (player.gear !== heardGear) shiftDip = t + 0.12;
  heardGear = player.gear;
  set(
    motorGain.gain,
    active && !foot ? (0.033 + player.rpm * 0.000004) * [1, 1.32, 0.6][pipe] * (t < shiftDip ? 0.35 : 1) : 0,
  );
  set(
    engineTone.frequency,
    ([44, 39, 29, 24, 50, 54, 64, 78][profile.garage[profile.car].e] + (player.rpm * stats.cyl) / 240) *
      (1 + 0.0025 * sin(clock * 29)),
  );
  const pitch =
    [44, 39, 29, 24, 50, 54, 64, 78][profile.garage[profile.car].e] + (player.rpm * stats.cyl) / 240;
  const pull = clamp((player.load || 0) * 30, 0, 1);
  set(layers.sub.o.frequency, pitch * 0.5);
  set(layers.growl.o.frequency, pitch * 1.505);
  set(layers.growl.g.gain, 0.18 + pull * 0.5);
  set(layers.filter.frequency, 250 + player.rpm * 0.16 + pull * 600);
  set(
    windGain.gain,
    active ? 0.00053 * abs(player.v) + abs(player.drift) * 0.19 + [0, 0.014, 0.044, 0][profile.weather] : 0,
  );
  set(sirenGain.gain, active && police.heat ? 0.021 : 0);
  set(sirenTone.frequency, 840 + sin(clock * 6) * 310);
}
function simulate(dt, input) {
  shake = max(0, shake - dt * 1.9);
  bonusTime = max(0, bonusTime - dt);
  hitWait = max(0, hitWait - dt);
  if (explosion) {
    explosion = max(0, explosion - dt);
    if (!explosion) {
      player.damage = 0;
      aimAt(null);
      boostLeft = stats.nitro;
      place(workshop);
      toast('Kai Works • Free repair');
    }
    return;
  }
  if (race) {
    let old = race.t;
    race.t += dt;
    if (old < 0 && Math.ceil(old) !== Math.ceil(race.t)) tone(race.t >= 0 ? 960 : 520, 0.32);
    if (race.t < 0) {
      player.rpm = approach(
        player.rpm,
        1100 + input.gas * (0.61 + 0.09 * sin(clock * 24)) * stats.redline,
        12,
        dt,
      );
      return;
    }
  }
  if (foot) walkStep(dt, input);
  else driveStep(dt, input);
  if (explosion) return;
  simulateTraffic(dt);
  if (explosion) return;
  if (race) {
    for (let r of rivals) {
      vehicleContact(r, dt);
      if (explosion) return;
    }
    ext.record?.(dt);
    advanceRace(dt);
  } else {
    pursuit(dt);
    ext.free?.(dt);
  }
  navWait -= dt;
  if (gps && navWait <= 0) {
    navPath = routeTo(driverPos(), gps);
    navWait = 0.82;
    if (dist(driverPos(), gps) < 12) aimAt(null);
  }
}

// Timed harbor fireworks. Their flight and fade are animated on the GPU.
const fireworks = (() => {
  const geo = new T.BufferGeometry(),
    positions = [],
    flight = [],
    hues = [];
  const random = seedRand(209),
    tints = [0xfd3676, 0x42eeff, 0xffbe3b, 0xba6fff];
  for (let n = 0; n < 8; n++) {
    const x = n % 2 ? -240 + random() * 400 : 450,
      z = n % 2 ? -438 : random() * 680 - 340,
      y = 110 + random() * 90;
    const tint = new T.Color(tints[n % 4]);
    for (let j = 0; j < 91; j++) {
      let a = random() * TAU,
        b = random() * 2 - 1,
        r = sqrt(1 - b * b),
        speed = 23 + random() * 21;
      positions.push(x, y, z);
      flight.push(r * cos(a) * speed, b * speed, r * sin(a) * speed, n * 1.33 + random() * 0.13);
      hues.push(tint.r, tint.g, tint.b);
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('flight', new T.Float32BufferAttribute(flight, 4));
  geo.setAttribute('tint', new T.Float32BufferAttribute(hues, 3));
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 } },
    vertexShader: `attribute vec4 flight;attribute vec3 tint;varying vec3 hue;uniform float t;
 void main(){
  float age=mod(t+flight.w,10.64);float life=1.-smoothstep(.62,1.98,age);
  hue=tint*life;
  vec3 p=position+flight.xyz*(1.-exp(-age*1.45))-vec3(0.,age*age*6.,0.);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;gl_PointSize=clamp(2140./max(1.,-eye.z),1.,9.);
 }`,
    fragmentShader: `varying vec3 hue;void main(){gl_FragColor=vec4(hue*(1.-smoothstep(.13,.5,length(gl_PointCoord-.5))),1.);}`,
  });
  const show = new T.Points(geo, mat);
  show.frustumCulled = false;
  scene.add(show);
  return show;
})();
