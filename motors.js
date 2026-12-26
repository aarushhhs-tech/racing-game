'use strict';
(() => {
  const trim = 0x0e1422;
  let blink = 0,
    panels = [false, false, false],
    drop = null;
  const loose = box(scene, 0, 0, 0, 1.92, 0.26, 0.28, 0x252737);
  loose.visible = false;
  const capGeo = new T.CylinderGeometry(1, 1, 1, 14),
    turboGeo = new T.TorusGeometry(0.088, 0.034, 8, 16),
    runnerGeo = new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new V(-0.19, 0.09, 0),
        new V(0.04, 0.124, 0),
        new V(0.115, 0.107, 0),
        new V(0.152, -0.027, 0),
      ]),
      9,
      0.043,
      7,
      false,
    );
  function build(obj) {
    const data = obj.userData,
      cfg = data.config,
      body = bodies[cfg.shape],
      f = body[0][0],
      r = body.at(-1)[0],
      y = body[2][3] + 0.04,
      z = body.at(-2)[3] + 0.05,
      lampSet = obj.children.filter((o) => o.material === material(0xcbf7ff, false) && o.position.z < f),
      signals = [],
      hinges = [];
    const pivot = (x, h, d) => {
      let o = new T.Group();
      data.chassis.add(o);
      o.position.set(x, h, d);
      hinges.push(o);
      return o;
    };
    for (const s of [-1, 1]) {
      let o = pivot(0.94 * s, 0.5, -0.65);
      box(o, 0, 0, 0.64, 0.095, 0.5, 1.32, data.paint);
      box(o, -s * 0.06, 0, 0.64, 0.06, 0.41, 1.18, trim);
      box(o, 0, 0.42, 0.7, 0.05, 0.36, 1.13, glass);
      box(o, 0, 0.62, 0.7, 0.06, 0.04, 1.16, trim);
      box(o, s * 0.07, 0.14, 1.06, 0.05, 0.036, 0.21, 0xbfcde2);
      for (let d of [f - 0.085, r + 0.09])
        signals.push([
          s,
          box(obj, s * 0.76, d < 0 ? body[0][2] : body.at(-1)[2], d, 0.19, 0.074, 0.058, 0xff9818, false),
        ]);
      lampSet.push(lamp(obj, s * 0.63, body[0][2] - 0.05, f - 0.1, 0xbdeaff, 1.01, 0.63));
    }
    let hood = pivot(0, y, -0.94),
      boot = pivot(0, z, 1.28);
    box(hood, 0, 0, -0.54, 1.58, 0.065, 1.08, data.paint);
    box(hood, 0, -0.04, -0.54, 1.42, 0.035, 0.9, trim);
    box(boot, 0, 0, 0.38, 1.56, 0.06, 0.76, data.paint);
    box(boot, 0, -0.04, 0.38, 1.41, 0.04, 0.66, trim);
    const power = new T.Group();
    data.chassis.add(power);
    power.position.set(0, y, -1.53);
    box(power, 0, 0, 0, 1.51, 0.065, 0.95, trim);
    const cylinders = engines[cfg.e][4],
      accent = [0x31f6d6, 0x36abff, 0xff5720, 0xffbb32, 0xceff34, 0xff354e, 0xed61fd, 0x35d8ff][cfg.e];
    box(power, 0, 0.12, 0, cylinders === 1 ? 1.24 : 0.44, 0.24, 0.74, accent);
    // Valve covers and runners share the engine bay's local coordinates.
    const ev = cfg.e === 7,
      rotary = cfg.e === 6;
    const cap = (x, h, z, r, c) => {
      const o = mesh(power, capGeo, material(c), x, h, z);
      o.scale.set(r, 0.032, r);
      return o;
    };
    for (const s of [-1, 1]) {
      box(power, s * 0.703, 0.096, 0, 0.087, 0.145, 0.92, 0x263343);
      cap(s * 0.62, 0.168, 0.3, 0.105, 0x939dae);
      cap(s * 0.62, 0.196, 0.3, 0.073, trim);
      for (const u of [-1, 1]) cap(s * 0.62 + u * 0.069, 0.196, 0.3, 0.016, 0xb4c6d3);
      beam(hood, [s * 0.66, -0.063, -0.055], [s * 0.31, -0.063, -0.905], 0.037, 0x384655);
      beam(hood, [s * 0.68, -0.065, -0.88], [s * 0.31, -0.065, -0.52], 0.035, 0x384655);
      if (!ev) {
        box(power, s * 0.32, 0.27, 0, 0.148, 0.065, 0.66, 0x202737);
        for (let j = -2; j <= 2; j++) box(power, s * 0.318, 0.308, j * 0.115, 0.128, 0.012, 0.026, 0x8895a7);
      }
    }
    if (!ev)
      for (let i = 0; i < cylinders; i++) {
        const side = i % 2 ? 1 : -1,
          d = (floor(i / 2) - (Math.ceil(cylinders / 2) - 1) / 2) * 0.13;
        const runner = mesh(power, runnerGeo, material(0xabbccd), side * 0.4, 0.097, d);
        if (side < 0) runner.rotation.y = PI;
      }
    box(power, 0, 0.253, 0, ev ? 1.15 : 0.35, 0.042, 0.682, 0x142231);
    for (let j = -3; j <= 3; j++)
      box(power, 0, 0.281, j * 0.087, ev ? 1.08 : 0.31, 0.016, 0.026, ev ? 0x81e7ed : 0x566675);
    const plaque = mesh(
      power,
      planeGeo,
      painted(engines[cfg.e][0].toUpperCase(), 512, 128, '#080e17', '#eff8ff'),
      0,
      0.302,
      0,
    );
    plaque.rotation.x = -PI / 2;
    plaque.rotation.z = -PI / 2;
    plaque.scale.set(0.51, 0.131, 1);
    if (!ev) cap(0.305, 0.321, 0.19, 0.055, 0xf8b531);
    for (let j = 0; j < 13; j++) box(power, -0.577 + j * 0.096, 0.094, -0.402, 0.047, 0.11, 0.06, 0x586071);
    if (cfg.e < 2 || rotary || cfg.levels[1])
      for (let s of cfg.e === 1 ? [-1, 1] : [1]) {
        const o = mesh(power, turboGeo, material(0xbac9d7), 0.54 * s, 0.21, -0.21);
        o.rotation.x = -1.12;
        cap(0.54 * s, 0.21, -0.21, 0.072, trim);
      }
    beam(power, [-0.635, 0.23, 0.312], [0, 0.358, 0.315], 0.034, accent);
    beam(power, [0, 0.358, 0.315], [0.635, 0.23, 0.312], 0.034, accent);
    const bumper = data.modelId ? new T.Group() : box(obj, 0, 0.255, r + 0.035, 1.77, 0.155, 0.115, trim);
    const caseBox = box(data.chassis, 0, z, 1.69, 1.35, 0.07, 0.57, trim);
    data.features = { power, caseBox, hinges, signals, lampSet, bumper };
  }
  ext.motorParts = (obj, p, dt) => {
    if (obj !== car || !obj.userData.config) return;
    const data = obj.userData;
    if (!data.features) build(obj);
    const { power, caseBox, hinges, signals, lampSet, bumper } = data.features;
    if (abs(p.v) > 1 || race || explosion) panels.fill(false);
    hinges.forEach((h, i) => {
      const axis = i < 2 ? 'y' : 'x',
        angle = panels[max(0, i - 1)] ? [-1.04, 1.04, 1.13, -1.18][i] : 0;
      h.rotation[axis] = approach(h.rotation[axis], angle, 8, dt);
      h.visible = abs(h.rotation[axis]) > 0.04;
    });
    power.visible = hinges[2].visible;
    caseBox.visible = hinges[3].visible;
    for (const [s, o] of signals) o.visible = blink === s && sin(clock * 9) > 0;
    for (const o of lampSet) o.visible = !profile.lightsOff;
    if (!data.modelId && p.damage > 67 && bumper.visible && state === 'drive') {
      drop = { t: 0, x: p.x - 2 * sin(p.yaw), y: p.y, z: p.z + 2 * cos(p.yaw), yaw: p.yaw };
    }
    bumper.visible = !(p.damage > 67);
  };
  const style = document.createElement('style');
  style.textContent = `
 .cab #turn{top:14%}
 .cab #wheel:before{border-radius:3px;background:#f6c15b}
 .cab #wheel b{border:1px solid #454d64;border-radius:35%;background:linear-gradient(#242b40,#090d19)}
 #windglass{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 #cluster{position:absolute;left:50%;transform:translateX(-50%);top:3%;width:clamp(138px,21vw,355px);display:flex;justify-content:center;align-items:center;gap:.55em;color:white;font:700 clamp(15px,2.2vw,36px) 'Barlow Condensed',sans-serif;background:#050912;border-radius:16px 16px 8px 8px;padding:5px 8px;box-shadow:0 -3px 16px #5fddd943;border-top:2px solid #36eaf5}
 #cluster small{font:700 .4em 'Space Grotesk';color:#9fb1d3}#cluster i{color:#d5ff43}
 #cluster b{background:linear-gradient(90deg,#25ddfa var(--rpm),#27334a var(--rpm));height:5px;width:80%;position:absolute;bottom:0}
 .cab #dash:before,.cab #dash:after{content:'';position:absolute;bottom:76%;width:5vw;height:130vh;background:linear-gradient(90deg,#080a14,#222736,#111522);transform-origin:bottom}
 .cab #dash:before{left:0;transform:rotate(19deg)}.cab #dash:after{right:0;transform:rotate(-19deg)}
 #motorNotice{position:absolute;left:50%;bottom:20%;transform:translate(-50%);font:700 14px 'Space Grotesk';color:#dcff45;background:#080d1be8;padding:8px 15px;border-radius:10px;text-align:center;pointer-events:none}
 .cab #motorNotice{bottom:42%}.cab #cue{bottom:30%}.cab #gauge{opacity:.74}
 `;
  document.head.append(style);
  hud.insertAdjacentHTML(
    'afterbegin',
    '<canvas id="windglass" hidden></canvas><div id="motorNotice" hidden></div>',
  );
  $('dash').insertAdjacentHTML(
    'afterbegin',
    '<div id="cluster"><span id="vel"></span><small>MPH</small><i id="ratio"></i><span id="cabRPM"></span><small>RPM</small><b></b></div>',
  );
  const glassLayer = $('windglass'),
    g = glassLayer.getContext('2d'),
    rng = seedRand(812);
  const drops = Array.from({ length: 175 }, () => ({ x: rng(), y: rng(), s: rng() * 2 + 0.6 }));
  function windshield() {
    const wet = profile.weather === 1 || profile.weather === 2;
    glassLayer.hidden = !wet || profile.camera !== 2 || foot || !rain.visible;
    if (glassLayer.hidden) return;
    if (glassLayer.width !== W || glassLayer.height !== H) {
      glassLayer.width = W;
      glassLayer.height = H;
    }
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#dae9ff72';
    const sweep = 0.2 + 0.61 * (1 + sin(clock * (profile.weather === 2 ? 6 : 3.4)));
    for (let i = 0; i < (profile.weather === 2 ? 175 : 69); i++) {
      let d = drops[i],
        x = d.x * W,
        y = ((d.y + clock * 0.026 * d.s) % 1) * H;
      const a = atan2(0.89 * H - y, x - (x < W * 0.5 ? 0.14 : 0.54) * W);
      if (abs(a - sweep) < 0.47) continue;
      g.beginPath();
      g.ellipse(x, y, d.s, d.s * 1.6, 0.15, 0, TAU);
      g.fill();
    }
    for (let x of [0.14, 0.54]) {
      g.save();
      g.translate(W * x, H * 0.89);
      g.rotate(-sweep);
      g.fillStyle = '#0a101c';
      let l = min(0.4 * W, 0.69 * H);
      g.fillRect(0, -2, l * 0.51, 5);
      g.fillRect(l * 0.39, -5, l * 0.61, 9);
      g.restore();
    }
  }
  ext.inspect = (index) => {
    panels.fill(false);
    panels[index] = true;
    pose(car, player, 1);
  };
  const oldKey = ext.key;
  ext.key = (code) => {
    if (state === 'drive' && !foot) {
      if (code === 'KeyL') {
        profile.lightsOff = !profile.lightsOff;
        save();
        toast(profile.lightsOff ? 'Headlights off' : 'Headlights on');
        return true;
      }
      if (['KeyZ', 'KeyX'].includes(code) && !ext.activeJob()) {
        const s = code === 'KeyZ' ? -1 : 1;
        blink = blink === s ? 0 : s;
        return true;
      }
      const i = ['KeyO', 'KeyB', 'KeyN'].indexOf(code);
      if (i >= 0 && !race) {
        if (abs(player.v) > 1) toast('Park to open panels');
        else {
          panels[i] = !panels[i];
          toast(
            ['Doors', 'Hood • ' + engines[profile.garage[profile.car].e][0], 'Trunk'][i] +
              (panels[i] ? ' open' : ' closed'),
          );
        }
        return true;
      }
    }
    return oldKey?.(code);
  };
  const oldTick = ext.tick;

  ext.tick = (dt) => {
    oldTick(dt);
    if (state !== 'drive') {
      loose.visible = false;
      return;
    }
    ext.works();
    const p = player;
    if (drop) {
      drop.t += dt;
      let t = drop.t;
      loose.visible = t < 5;
      loose.position.set(
        drop.x - sin(drop.yaw) * min(6, t * 4),
        drop.y + 0.15 + abs(sin(t * 9)) * Math.exp(-t * 1.6),
        drop.z + cos(drop.yaw) * min(6, t * 4),
      );
      loose.rotation.set(0, -drop.yaw + t * 1.3, 0.6 * Math.exp(-t * 1.6));
      if (t >= 5) drop = null;
    }
    windshield();
    if (profile.camera === 2) {
      $('vel').textContent = round(abs(p.v) * 2.237);
      $('ratio').textContent = p.v < 0 ? 'R' : 'G' + p.gear;
      $('cabRPM').textContent = round(p.rpm);
      $('ratio').style.color = p.rpm > stats.redline * 0.91 ? '#ff5538' : '#d5ff43';
      $('cluster').style.borderTopColor = p.damage > 60 ? '#ff5538' : profile.garage[profile.car].color;
      $('cluster').style.setProperty('--rpm', clamp((p.rpm / stats.redline) * 100, 0, 100) + '%');
    }
    const note = p.launch
      ? p.launch === 1
        ? 'LAUNCH • Release brake'
        : 'Building revs…'
      : p.burnout
        ? 'BURNOUT'
        : ext.roadNotice?.() || '';
    $('motorNotice').hidden = !note;
    if (note) $('motorNotice').textContent = note;
  };
})();
