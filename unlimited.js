'use strict';
(() => {
  const identity = () =>
    (profile.identity ??= { name: 'Rookie', skin: 2, jacket: 0, hair: 1, pants: 0, style: 0 });
  const tile = ext.tile;
  const colors = [0x39e6da, 0xff365b, 0xdec4ff, 0xff9e19, 0xb4f344, 0xf4f4fd, 0x272945],
    tones = [0xffdbb8, 0xe9b087, 0xc38256, 0x8c533e, 0x583329];
  const styles = ['Street', 'Snapback', 'Visor', 'Headphones'],
    names = ['Aqua', 'Cherry', 'Lilac', 'Saffron', 'Lime', 'Snow', 'Graphite'];
  function joint(parent, x, y, z) {
    let o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function figure(root) {
    root.clear();
    let d = identity(),
      skin = tones[d.skin],
      coat = colors[d.jacket],
      denim = [0x171d2c, 0x394b6c, 0x654b43, 0xd8d6cd][d.pants],
      hair = [0x141122, 0x542819, 0xc7894b, 0xe2dae6][d.hair];
    const body = joint(root, 0, 0.88, 0),
      head = joint(body, 0, 0.82, 0),
      legs = [],
      arms = [];
    const block = (g, x, y, z, w, h, l, c) => box(g, x, y, z, w, h, l, c, false);
    block(body, 0, 0.31, 0, 0.5, 0.63, 0.31, coat);
    block(body, 0, 0.04, 0, 0.51, 0.087, 0.32, denim);
    block(body, 0, 0.36, -0.16, 0.03, 0.54, 0.02, 0x19192e);
    block(body, 0, 0.47, 0.16, 0.42, 0.3, 0.02, 0x101730);
    for (let i = -1; i <= 1; i++)
      block(body, 0.096 * i, 0.47, 0.18, 0.061, 0.195, 0.02, coat).rotation.z = -0.3;
    block(body, 0, 0.624, 0.104, 0.43, 0.147, 0.23, coat);
    block(head, 0, 0, 0, 0.33, 0.36, 0.33, skin);
    block(head, 0, 0.18, 0, 0.36, 0.124, 0.358, hair);
    block(head, 0, 0.045, 0.13, 0.35, 0.23, 0.105, hair);
    block(head, 0, -0.093, -0.168, 0.096, 0.016, 0.01, 0x65342e);
    if (d.style === 1) {
      block(head, 0, 0.2, 0, 0.394, 0.15, 0.394, coat);
      block(head, 0, 0.136, -0.2, 0.39, 0.03, 0.26, denim);
    }
    if (d.style === 2) block(head, 0, 0.011, -0.175, 0.38, 0.107, 0.041, 0x193355);
    if (d.style === 3) block(head, 0, 0.26, 0, 0.395, 0.051, 0.1, coat);
    for (let s of [-1, 1]) {
      block(head, s * 0.08, 0, -0.169, 0.038, 0.047, 0.01, 0x27172a);
      if (d.style === 3) {
        block(head, s * 0.193, 0.15, 0, 0.04, 0.215, 0.07, coat);
        block(head, s * 0.193, 0, 0, 0.087, 0.19, 0.155, denim);
      }
      const hip = joint(body, s * 0.132, 0, 0),
        knee = joint(hip, 0, -0.38, 0);
      legs.push({ hip, knee });
      block(hip, 0, -0.19, 0, 0.216, 0.427, 0.236, denim);
      block(knee, 0, -0.192, 0, 0.194, 0.415, 0.21, denim);
      block(knee, 0, -0.405, -0.05, 0.22, 0.14, 0.33, coat);
      block(knee, 0, -0.47, -0.05, 0.225, 0.049, 0.34, 0xf3f3fd);
      const arm = joint(body, s * 0.325, 0.539, 0),
        elbow = joint(arm, 0, -0.316, 0);
      arms.push({ arm, elbow });
      block(arm, 0, -0.132, 0, 0.164, 0.38, 0.243, coat);
      block(arm, 0, -0.21, 0, 0.17, 0.058, 0.248, 0xfff5ea);
      block(elbow, 0, -0.106, 0, 0.154, 0.25, 0.188, coat);
      block(elbow, 0, -0.28, 0, 0.138, 0.15, 0.168, skin);
    }
    return (gait, v, jump = 0, wave = false) => {
      let amount = min(1, abs(v) / 4),
        air = sin((PI * jump) / 0.62);
      body.position.y = 0.88 + air * 0.85 + amount * abs(sin(gait)) * 0.067 + 0.009 * sin(clock * 3);
      body.rotation.x = -0.013 * v;
      head.rotation.y = 0.12 * sin(clock * 1.7);
      legs.forEach(({ hip, knee }, i) => {
        let t = gait + i * PI,
          sw = sin(t) * amount;
        hip.rotation.x = 0.63 * sw + air * (i ? 0.32 : 0.93);
        knee.rotation.x = -max(0, cos(t)) * amount * 0.93 - air * 0.91;
        let { arm, elbow } = arms[i];
        arm.rotation.x = -0.61 * sw - air * 0.52;
        arm.rotation.z = (i ? 1 : -1) * (wave && i ? 2.37 + 0.35 * sin(clock * 10) : 0.08 + 0.53 * air);
        elbow.rotation.x = 0.17 + amount * 0.49;
      });
    };
  }
  let stride = figure(driver),
    waveUntil = 0;
  ext.stride = (p) => stride(p.gait || 0, p.v, p.jump, clock < waveUntil);
  const studio = new T.Scene(),
    lens = new T.PerspectiveCamera(35, 0.8, 0.1, 12),
    model = joint(studio, 0, 0, 0);
  let poseModel = figure(model);
  lens.position.set(0, 1.22, 4);
  lens.lookAt(0, 0.99, 0);
  studio.background = new T.Color(0x161e38);
  const lab = new T.WebGLRenderTarget(256, 320),
    pixels = new Uint8Array(256 * 320 * 4);
  lab.texture.colorSpace = T.SRGBColorSpace;
  function preview() {
    const canvas = $('mirror16');
    if (!canvas) return;
    model.rotation.y = PI + (identity().angle || 0);
    poseModel(0, 0);
    renderer.setRenderTarget(lab);
    renderer.render(studio, lens);
    renderer.readRenderTargetPixels(lab, 0, 0, 256, 320, pixels);
    renderer.setRenderTarget(null);
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), 256, 320), 0, 0);
  }
  function select(key, title, labels) {
    return (
      '<label class="row dial">' +
      title +
      '<select data-look="' +
      key +
      '">' +
      selectOptions(labels, identity()[key]) +
      '</select></label>'
    );
  }
  ext.sheets.avatar = () => {
    let d = identity();
    queueMicrotask(preview);
    return (
      '<div class=wardrobe><div><canvas id=mirror16 width=256 height=320></canvas>' +
      btn('turn16', 'Rotate ↻') +
      '</div><div><label class="row dial">Driver name<input maxlength=18 id=alias16 value="' +
      escapeHTML(d.name) +
      '"></label>' +
      select('skin', 'Complexion', ['Porcelain', 'Sand', 'Honey', 'Chestnut', 'Umber']) +
      select('hair', 'Hair', ['Midnight', 'Hazel', 'Gold', 'Silver']) +
      select('style', 'Accessory', styles) +
      select('jacket', 'Jacket', names) +
      select('pants', 'Trousers', ['Ink', 'Denim', 'Clay', 'Stone']) +
      '<p>F exits your stopped car. Shift sprints, Space jumps and G waves.</p>' +
      btn('n-places', 'Visit a venue') +
      '</div></div>'
    );
  };
  const setting = ext.setting;
  ext.setting = (t) => {
    if (t.id !== 'alias16' && !t.dataset.look) return setting(t);
    let d = identity();
    if (t.id === 'alias16') d.name = t.value.trim().slice(0, 18) || 'Rookie';
    else d[t.dataset.look] = +t.value;
    stride = figure(driver);
    poseModel = figure(model);
    preview();
    save();
    return true;
  };
  // Activities are optional. The rotation follows the player's local date.
  const today = () => {
    let d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  };
  const series = () => (profile.series ??= {});
  const prompts = [
    ['drag', 'Finish Laser Line'],
    ['hoop', 'Finish a round of hoops'],
    ['meet', 'Greet a local'],
    ['play', 'Finish a casino hand or spin'],
    ['drive', 'Cruise one kilometer'],
  ];
  const featured = () => prompts[new Date().getDate() % prompts.length];
  ext.credit = (id) => {
    let d = series();
    d.counts ??= {};
    d.counts[id] = (d.counts[id] || 0) + 1;
    if (id === featured()[0] && d.day !== today()) {
      d.day = today();
      ext.reward('Daily challenge', 2500, 50);
    } else save();
  };
  const award = ext.awards;
  ext.awards = (r, s) => {
    award(r, s);
    ext.credit(r.e.id === 1 ? 'drag' : 'race');
  };
  ext.sheets.quick = () => {
    let d = series();
    return (
      '<div class="explain"><b class=lime>' +
      escapeHTML(identity().name) +
      '　/　LEVEL ' +
      (1 + floor(profile.rep / 250)) +
      '</b><p>' +
      (d.day === today() ? 'Daily challenge complete' : featured()[1] + ' • $2,500 + 50 REP') +
      '</p></div><div class=tiles>' +
      tile('plus', 'Westline', 'New activities and vehicle controls', 'NEW', 'spotlight') +
      tile('phone', 'Phone', 'Contacts, businesses and cruise mode') +
      tile('fast~15', 'Mesa Park GP', 'Raceway • Two laps, 10.08 km') +
      tile('fast~1', 'Laser Line', 'Drag • Shift with Q / E') +
      tile('fast~13', 'Broadway Run', 'One-way sprint') +
      tile('find~casino', 'Lucky Gate', 'Visit the casino floor') +
      tile('game~blackjack', 'Blackjack', 'Play a hand') +
      tile('game~poker', 'Five-card draw', 'Play a hand') +
      tile('rally', 'Pulse rally', 'Return the ball • best ' + (d.best || 0)) +
      tile('game~basket', 'Hoops', 'Five shots') +
      tile('run~derby', 'Derby', 'Last car standing') +
      tile('avatar', 'Your character', 'Edit your look') +
      tile('sandbox', ext.sandbox ? 'Restore career' : 'Sandbox', 'Switch sessions') +
      tile('crew', 'Friends', 'Cruise or race') +
      tile('radio', 'Music', 'Spotify') +
      '</div>'
    );
  };
  let room = null;
  const themes = [
    ['Afterhours', 0xa57eff],
    ['Pacific', 0x44dfed],
    ['Amber', 0xffac58],
  ];
  ext.sheets.decor = () =>
    '<div class=tiles>' +
    themes
      .map(([name], i) =>
        tile(
          'theme~' + i,
          name,
          'Lighting, sofa and wall prints',
          profile.decor?.[ext.inside] === i ? '✓' : 'Free',
        ),
      )
      .join('') +
    '</div>';
  const actionBefore = ext.action;
  ext.action = (what) => {
    if (what === 'quick') {
      actionBefore('night');
      if (state === 'night') ext.page('quick');
      return true;
    }
    if (what === 'turn16') {
      let d = identity();
      d.angle = (d.angle || 0) + PI / 4;
      preview();
      return true;
    }
    if (what === 'n-rally') {
      rally();
      return true;
    }
    if (what.startsWith('n-fast~')) {
      ext.goCity();
      beginRace(events[+what.split('~')[1]]);
      return true;
    }
    if (what.startsWith('n-theme~') && room) {
      (profile.decor ??= {})[ext.inside] = +what.split('~')[1];
      save();
      ext.visit(siteBy(ext.inside));
      return true;
    }
    if (what === 'n-wheel' || what === 'n-dice') {
      ext.table(what === 'n-wheel' ? 'roulette' : 'dice');
      return true;
    }
    if (what === 'n-sandbox') {
      actionBefore(what);
      stride = figure(driver);
      poseModel = figure(model);
      return true;
    }
    return actionBefore(what);
  };
  const keyBefore = ext.key;
  ext.key = (code) => {
    if ($('rally')) return true;
    if (state === 'drive' && foot) {
      if (code === 'Space') {
        if (!foot.jump) foot.jump = 0.62;
        return true;
      }
      if (code === 'KeyG') {
        waveUntil = clock + 1.8;
        greet();
        return true;
      }
    }
    if (state === 'night' && room && document.querySelector('.door') && code === 'Enter' && room.near) {
      action(room.near.action);
      return true;
    }
    if (
      code === 'KeyU' &&
      ['drive', 'home'].includes(state) &&
      !race &&
      !ext.activeJob?.() &&
      !police.heat &&
      !explosion
    ) {
      actionBefore('night');
      ext.page('phone');
      return true;
    }
    return keyBefore(code);
  };
  ext.clearRoom = () => {
    room = null;
    driver.visible = !!foot;
  };
  ext.furnish = (f, s, b, board) => {
    room = f;
    f.stations = [];
    f.solid = [];
    const zone = (x, z, r, action, name) => {
      f.stations.push({ x, z, action, name });
      f.solid.push({ x, z, r });
    };
    if (s.id === 'casino') {
      f.x = -3;
      f.yaw = 0;
      for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 3 : -4,
          z = i < 2 ? 2 : -2.4,
          accent = i % 2 ? 0xfc6b86 : 0xffca6d;
        const disc = (y, r, h, color) => {
          let o = mesh(f.group, cylinder, material(color, false), x, y, z);
          o.scale.set(r, h, r);
        };
        disc(0.43, 0.58, 0.86, 0x362840);
        disc(0.92, 1.61, 0.19, accent);
        disc(1.028, 1.52, 0.06, 0x115048);
        const [name, a] = [
          ['BLACKJACK', 'game~blackjack'],
          ['ROULETTE', 'wheel'],
          ['POKER', 'game~poker'],
          ['DICE', 'dice'],
        ][i];
        board(x, 2.58, z, 3, 0.66, name, i % 2 ? '#ff8399' : '#ffe69d');
        zone(x, z, 1.89, 'n-' + a, name);
        native(2410 + x, z - 1.72, 'chat', PI);
        for (let k = 0; k < 6; k++) {
          let t = k * 0.74 - 0.44;
          b(x + cos(t) * 0.97, 1.075, z + sin(t) * 0.97, 0.18, 0.02, 0.31, 0xfffbe5);
          b(x + cos(t) * 0.72, 1.11, z + sin(t) * 0.72, 0.13, 0.09, 0.13, k % 2 ? accent : 0xb4ecfe);
        }
        if (i === 1) {
          disc(1.1, 0.68, 0.09, 0x271429);
          for (let n = 0; n < 18; n++) {
            let a = (n * TAU) / 18;
            b(x + 0.51 * cos(a), 1.156, z + 0.51 * sin(a), 0.117, 0.03, 0.13, n % 2 ? 0xc33451 : 0x07091b);
          }
        }
      }
      for (let i = 0; i < 5; i++) {
        let z = i * 2.4 - 4;
        b(6.9, 1.18, z, 1.3, 2.36, 1.85, 0x432455);
        b(6.22, 1.56, z, 0.12, 1.21, 1.5, i % 2 ? 0xffad47 : 0xdd437d);
        zone(6.9, z, 1.19, 'n-casino', 'Slots & track');
      }
      for (let i = 0; i < 25; i++) {
        let a = (i * TAU) / 25;
        b(cos(a) * 3, 5.25 - 0.56 * sin(3 * a), sin(a) * 3, 0.11, 1.16, 0.11, 0xffcc77);
      }
    }
    if (['home', 'villa'].includes(s.id)) {
      const tone = themes[profile.decor?.[s.id] || 0][1];
      b(0, 0.025, 2, 8, 0.038, 6, tone);
      b(0, 0.058, 2, 7.84, 0.033, 5.84, 0x312d4e);
      b(-5, 0.43, 3, 1.8, 0.79, 5, tone);
      b(-5.84, 1, 3, 0.27, 1.3, 5, tone);
      for (let n = 0; n < 3; n++) {
        b(-4.95, 0.87, 1.5 + n * 1.51, 1.32, 0.21, 1.42, 0x453355);
        b(-5.45, 1.25, 1.5 + n * 1.51, 0.4, 0.65, 0.73, tone);
      }
      b(-2, 0.32, 3, 2, 0.59, 3, 0x13142c);
      b(-2, 0.65, 3, 2.12, 0.1, 3.12, tone);
      board(-3, 3.5, -3, 6, 1.5, themes[profile.decor?.[s.id] || 0][0].toUpperCase(), '#fdf9ed');
      if (f.preview) f.preview.position.set(3, 0.03, -1);
      if (profile.night.homes.includes(s.id)) zone(-5, 3, 1.65, 'n-nap', 'Rest');
    }
  };
  const cylinder = new T.CylinderGeometry(1, 1, 1, 32);
  ext.roomFrame = (f, dt) => {
    if (f.solid.some((a) => dist(a, f) < a.r)) [f.x, f.z] = f.before;
    let travel = hypot(f.x - f.before[0], f.z - f.before[1]);
    f.gait = (f.gait || 0) + travel * 2.4;
    f.near = f.stations.filter((a) => dist(f, a) < 3.28).sort((a, b) => dist(f, a) - dist(f, b))[0];
    let el = $('floorPrompt');
    if (el) {
      el.hidden = !f.near;
      el.textContent = f.near ? 'Enter  /  ' + f.near.name : '';
      el.dataset.action = f.near?.action || '';
    }
    driver.visible = true;
    driver.position.set(2410 + f.x, 0.04, f.z);
    driver.rotation.y = -f.yaw;
    stride(f.gait, travel / max(0.001, dt));
  };
  ext.roomView = (f) => {
    const back = min(
      3.76,
      (9.58 - Math.sign(cos(f.yaw)) * f.z) / max(0.01, abs(cos(f.yaw))),
      (9.58 + Math.sign(sin(f.yaw)) * f.x) / max(0.01, abs(sin(f.yaw))),
    );
    cam.position.set(2410 + f.x - sin(f.yaw) * back, 2.37, f.z + cos(f.yaw) * back);
    const off = W > 750 ? 1.34 : 0;
    lookPoint.set(
      2410 + f.x + sin(f.yaw) * 1.2 + cos(f.yaw) * off,
      1.09,
      f.z - cos(f.yaw) * 1.2 + sin(f.yaw) * off,
    );
  };
  // Meet regulars on foot. Each visit unlocks a route to their favorite place.
  const locals = [
    ['Mika', 'club', 'ramen', 'Late shift. Meet me at Miso 24?'],
    ['Rei', 'ramen', 'park', 'I know a sunset spot by the wheel.'],
    ['Sol', 'park', 'dealer', 'Catch the next showroom meet.'],
    ['Kai', 'dealer', 'club', 'Last set at Club Ion. Coming?'],
  ];
  const hosts = locals.map(([name, id, to, line]) => {
    const s = siteBy(id),
      x = s.x + s.s * (id === 'ramen' ? 4.8 : 8.3),
      z = s.z - 4;
    native(x, z, 'chat', (-s.s * PI) / 2);
    let npc = townies.at(-1),
      tag = mesh(scene, planeGeo, painted(name + '  /  G', 256, 80, '#101226', '#d4fa44'), x, 2.34, z);
    tag.scale.set(2, 0.64, 1);
    return { x, z, name, to, line, npc, tag };
  });
  function greet() {
    const h = hosts.find((h) => dist(h, foot) < 5);
    if (!h) return toast('Wave • Find named locals outside Club Ion or Miso 24');
    const d = series();
    d.friends ??= {};
    d.friends[h.name] = (d.friends[h.name] || 0) + 1;
    h.npc.wave = worldTime + 2;
    d.contact = h.name;
    ext.credit('meet');
    aimAt(siteBy(h.to));
    toast(h.name + ' • ' + h.line + '  GPS set', 5);
  }
  let savedAt = 0;
  ext.manual = () => !!profile.garage[profile.car].tune?.transmission;
  ext.dynamics = (p, v) => {
    const mode = profile.garage[profile.car].tune?.drive || 0;
    const wet = [0, 0.045, 0.115, 0.025][profile.weather],
      load = clamp(stats.mass / 1400, 0.72, 1.5);
    const slip = wet * min(1, v / 30) * load;
    return { grip: (mode === 2 ? 1.07 : mode === 1 ? 0.935 : 1) * (1 - slip), brake: 1 - slip * 0.85 };
  };
  const portfolio = [
    ['Vinyl studio', 4500, 125],
    ['Tuning shop', 12000, 360],
    ['Club Ion', 35000, 1100],
  ];
  ext.sheets.phone = () => {
    const d = series();
    const friends = locals
      .map(([name, id, to]) =>
        tile(
          'navigate~' + (d.contact === name ? to : id),
          name,
          d.contact === name ? 'Meet at ' + siteBy(to).name : siteBy(id).name + ' • G to greet',
          d.friends?.[name] ? '★' : '↗',
        ),
      )
      .join('');
    return (
      '<div class=callhead><b>' +
      escapeHTML(identity().name) +
      '</b><span>' +
      ((d.meters || 0) / 1000).toFixed(2) +
      ' km today</span></div><div class=tiles>' +
      tile('plus', 'Westline', 'Track, garage and street challenges') +
      tile('quick', 'Quick play', 'Choose a short session') +
      tile('avatar', 'Wardrobe', 'Change your look') +
      tile('radio', 'Music', 'Spotify') +
      tile('crew', 'Friends', 'Race a friend') +
      tile('calm', 'Cruise mode', 'No damage or police in free roam', profile.calm ? 'ON' : 'OFF') +
      tile('adaptive', 'Auto graphics', 'Reduce load on slow devices', profile.autoQuality ? 'ON' : 'OFF') +
      '</div><h3>Local contacts</h3><p>Step out of the car and wave nearby to arrange a meetup.</p><div class=tiles>' +
      friends +
      '</div><h3>Businesses</h3><p>Earn city cash for each kilometer driven in free roam.</p><div class=tiles>' +
      portfolio
        .map(([name, cost, rate], i) =>
          tile('enterprise~' + i, name, money(rate) + ' / km', d.shops?.includes(i) ? 'Owned' : money(cost)),
        )
        .join('') +
      '</div>'
    );
  };
  const menuAction = ext.action;
  ext.action = (id) => {
    if (id === 'n-calm' || id === 'n-adaptive') {
      const pref = id === 'n-calm' ? 'calm' : 'autoQuality';
      profile[pref] = !profile[pref];
      if(pref==='autoQuality' && !profile[pref] && ext.scale!==1){ext.scale=1;resize();}
      save();
      refresh(true);
      return true;
    }
    if (id.startsWith('n-enterprise~')) {
      const i = Number(id.split('~')[1]),
        shops = (series().shops ??= []);
      if (!shops.includes(i)) ext.pay(portfolio[i][1], () => shops.push(i));
      else toast('Already in your portfolio');
      return true;
    }
    if (id.startsWith('n-navigate~')) {
      let v = siteBy(id.split('~')[1]);
      ext.goCity();
      aimAt(v);
      toast('GPS • ' + v.name);
      return true;
    }
    return menuAction(id);
  };
  let lag = 0;
  ext.streetOnly = () => state === 'drive' && !race && !ext.activeJob?.();
  ext.relaxed = () => profile.calm && ext.streetOnly();
  ext.economy = (dt, d) => {
    const speed = abs(player.v);
    if (!d.shops?.length) return;
    d.businessMeters = (d.businessMeters || 0) + speed * dt;
    if (d.businessMeters >= 1000) {
      d.businessMeters -= 1000;
      ext.reward(
        'Business income',
        d.shops.reduce((sum, i) => sum + portfolio[i][2], 0),
      );
    }
  };
  const tick = ext.tick;
  ext.tick = (dt) => {
    tick(dt);
    if (state === 'drive' && profile.autoQuality && profile.quality > 0) {
      lag = clamp(lag + (dt > 0.043 ? dt : -dt * 0.65), 0, 6);
      if (lag >= 6) {
        profile.quality--;
        resize();
        lag = 0;
        toast('Graphics adjusted • ' + qualities[profile.quality]);
      }
    }
    if ($('mirror16') && driver.visible && room) driver.visible = false;
    for (let h of hosts) {
      h.tag.visible = state === 'drive' && !race && dist(driverPos(), h) < 29;
      if (h.tag.visible) {
        h.tag.quaternion.copy(cam.quaternion);
        h.npc.yaw = angleTo(h, driverPos());
        h.npc.role = h.npc.wave > worldTime ? 'fan' : 'chat';
      }
    }
    if (state !== 'drive' || race || ext.activeJob?.() || explosion) return;
    let d = series(),
      h = hosts.find((h) => h.name === d.contact);
    if (h && dist(driverPos(), siteBy(h.to)) < 13 && abs(driverPos().v) < 3) {
      d.contact = null;
      if (gps === siteBy(h.to)) aimAt(null);
      ext.reward(h.name + ' • Meetup complete', 1000, 25);
    }
    if (!foot) {
      let date = today();
      if (d.kmDay !== date) {
        d.kmDay = date;
        d.meters = 0;
      }
      ext.economy(dt, d);
      let prev = d.meters;
      d.meters += abs(player.v) * dt;
      if (prev < 1000 && d.meters >= 1000) ext.credit('drive');
      if (clock > savedAt) {
        save();
        savedAt = clock + 20;
      }
    }
  };
  window.addEventListener('pagehide', save);
  function rally() {
    if (ext.overlay()) return;
    const div = document.createElement('div');
    div.id = 'rally';
    div.innerHTML =
      '<section><div class=row><h2>Pulse rally</h2><button id=leave>Leave</button></div><canvas width=680 height=360></canvas><p>Move with A / D, the left stick or a pointer. Keep the ball in play.</p><button id=serve class=primary>Serve</button></section>';
    document.body.append(div);
    const c = div.querySelector('canvas'),
      g = c.getContext('2d');
    let x,
      y,
      vx,
      vy,
      p = 340,
      score = 0,
      on = false,
      t = performance.now(),
      frame;
    function leave() {
      cancelAnimationFrame(frame);
      div.remove();
      keys = {};
      window.removeEventListener('keydown', key, true);
    }
    function key(e) {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        leave();
      }
      if (e.code === 'Space') {
        e.preventDefault();
        $('serve').click();
      }
    }
    window.addEventListener('keydown', key, true);
    $('leave').onclick = leave;
    $('serve').onclick = () => {
      if (on) return;
      on = true;
      score = 0;
      x = p;
      y = 303;
      vx = 173;
      vy = -248;
      $('serve').disabled = true;
      $('serve').textContent = 'In play';
    };
    c.onpointermove = c.onpointerdown = (e) => {
      p = clamp((e.offsetX * 680) / c.clientWidth, 56, 624);
    };
    function step(now) {
      let dt = min(0.033, (now - t) / 1000);
      t = now;
      p = clamp(p + ((keys.KeyD || 0) - (keys.KeyA || 0) || pad.turn || 0) * 480 * dt, 56, 624);
      if (on) {
        x += vx * dt;
        y += vy * dt;
        if (x < 10 || x > 670) {
          vx *= -1;
          x = clamp(x, 10, 670);
        }
        if (y < 10) {
          vy = abs(vy);
          y = 10;
        }
        if (y >= 303 && y <= 320 && vy > 0 && abs(x - p) < 63) {
          score++;
          vy = -min(610, abs(vy) + 26);
          vx = clamp(vx * 0.65 + (x - p) * 5, -445, 445);
          y = 302;
          tone(420 + score * 27, 0.11);
        }
        if (y > 362) {
          on = false;
          series().best = max(score, series().best || 0);
          ext.reward('Pulse rally', score * 90, score);
          $('serve').disabled = false;
          $('serve').textContent = 'Play again   •   ' + score + ' returns';
        }
      }
      g.fillStyle = '#0a112b';
      g.fillRect(0, 0, 680, 360);
      g.fillStyle = '#203054';
      for (let i = 0; i < 680; i += 32) g.fillRect(i, 175, 16, 2);
      g.font = 'italic 900 76px Arial';
      g.fillStyle = '#233457';
      g.fillText(String(score).padStart(2, '0'), 292, 149);
      g.shadowBlur = 16;
      g.shadowColor = g.fillStyle = '#32fbde';
      g.fillRect(p - 56, 314, 112, 10);
      g.shadowColor = g.fillStyle = '#ff5184';
      g.beginPath();
      g.arc(on ? x : p, on ? y : 301, 10, 0, TAU);
      g.fill();
      g.shadowBlur = 0;
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  refresh();
})();
