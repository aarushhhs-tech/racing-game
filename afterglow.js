// Afterglow extras: wear and servicing, career ranks, local headlines.
(() => {
  // Looked up each time: leaving Sandbox replaces the saved objects.
  const life = () => (profile.afterglow ??= { km: 0, rank: 0, wear: {} });
  const ranks = [
    ['Street Rookie', 0, 0],
    ['Local Racer', 15, 1500],
    ['Professional Driver', 60, 5000],
    ['Automotive Entrepreneur', 150, 12000],
    ['Motorsport Legend', 350, 30000],
  ];
  const news = [
    'Downtown drivers report a suspiciously loud exhaust after midnight.',
    'Mesa Park says its grandstand seats are still very warm.',
    'Westline diner: parking is free, burnouts are not encouraged.',
    'Mechanics remind drivers that a warning light is not decoration.',
  ];
  const free = () => state === 'drive' && !race && !foot && !ext.activeJob?.();
  const wear = () => life().wear[profile.car] || 0;
  const cost = () => Math.round(wear() * 900);
  let timer = 0,
    next = 90,
    story = 0;

  // Worn tyres and brakes lose up to 12% grip in free roam. Races are unaffected.
  const base = ext.dynamics;
  ext.dynamics = (p, v) => {
    const f = base?.(p, v) || { grip: 1, brake: 1 };
    const k = race || !profile.playerDamage ? 1 : 1 - wear() * 0.12;
    const real = life().real && !race;
    return { ...f, grip: f.grip * k * (real ? 0.82 : 1), brake: f.brake * k * (real ? 0.85 : 1) };
  };

  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    if (!free()) return;
    const km = (Math.abs(player.v) * dt) / 1000;
    const before = wear();
    life().km += km;
    if (profile.playerDamage) life().wear[profile.car] = Math.min(1, before + km * (0.004 + Math.abs(player.drift || 0) * 0.008));
    if (before < 0.6 && wear() >= 0.6) toast('Tyres and brakes are worn. Stop and press period (.) to service.', 5);
    const up = ranks[life().rank + 1];
    if (up && life().km >= up[1]) {
      life().rank++;
      profile.cash += up[2];
      toast('Career: ' + up[0] + '  +$' + up[2], 5);
      save();
    }
    timer += dt;
    if (timer > next) {
      timer = 0;
      next = 150;
      toast('City news: ' + news[story++ % news.length], 5);
      save();
    }
  };

  // Period services a stopped car. Comma shows the logbook.
  addEventListener('keydown', (e) => {
    if (e.repeat || !free()) return;
    if (e.code === 'Comma') {
      const up = ranks[life().rank + 1];
      toast(
        ranks[life().rank][0] + ' · ' + life().km.toFixed(1) + ' km' + (up ? ' / ' + up[1] : '') +
          (profile.playerDamage ? ' · Wear ' + Math.round(wear() * 100) + '% · Service $' + cost() : ' · Protected'),
        5,
      );
    }
    if (e.code === 'Period') {
      if (!profile.playerDamage) return toast('Your car is protected');
      if (Math.abs(player.v) > 1) return toast('Stop the car first');
      if (!cost()) return toast('No service needed');
      if (profile.cash < cost()) return toast('Service costs $' + cost());
      profile.cash -= cost();
      life().wear[profile.car] = 0;
      toast('Serviced. Full grip restored.');
      save();
    }
  });

  // Turbo flutter and exhaust pops on throttle lift, drift rumble and winter snow.
  let ac, lastGas = 0, buzz = 0, snow;
  function burst(at, length, freq, volume) {
    const n = Math.floor(ac.sampleRate * length), buffer = ac.createBuffer(1, n, ac.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(ac.currentTime + at);
  }
  function makeSnow() {
    const points = new Float32Array(1800);
    for (let i = 0; i < 1800; i++) points[i] = Math.random() * 60 - (i % 3 === 1 ? 0 : 30);
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(points, 3));
    snow = new T.Points(shape, new T.PointsMaterial({ color: 0xffffff, size: 0.16 }));
    snow.frustumCulled = false;
    scene.add(snow);
  }
  const inner = ext.tick;
  ext.tick = (dt) => {
    inner?.(dt);
    if (life().snow && !snow) makeSnow();
    if (snow) {
      snow.visible = !!life().snow && !foot;
      const a = snow.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) a.setY(i, (a.getY(i) - dt * 5 + 60) % 60);
      a.needsUpdate = true;
      snow.position.set(player.x, player.y - 5, player.z);
    }
    if (state !== 'drive' || foot) return (lastGas = 0);
    // Smooth the throttle so a lift is detected once, after real acceleration.
    const pedal = player.v > 0 && !player.brake ? Math.max(0, player.load || 0) : 0;
    if (lastGas > 0.007 && pedal < 0.002 && player.v > 18 && profile.sound && ac) {
      for (let i = 0; i < 5; i++) burst(i * 0.055, 0.04, 1700 - i * 130, 0.12);
      burst(0.32 + Math.random() * 0.1, 0.09, 180, 0.5);
      lastGas = 0;
    }
    lastGas = Math.max(pedal, lastGas - dt * 0.05);
    buzz += dt;
    if (Math.abs(player.drift || 0) > 0.17 && player.v > 7 && buzz > 0.12) {
      buzz = 0;
      // Harder slides at higher speed shake more.
      ext.rumble?.(Math.min(0.45, Math.abs(player.drift) * player.v * 0.012), 110);
    }
  };

  addEventListener('keydown', (e) => {
    ac ??= new AudioContext();
    ac.resume();
    if (e.repeat || state !== 'drive') return;
    if (e.code === 'Semicolon') {
      life().real = !life().real;
      toast(life().real ? 'Realistic handling: less grip, longer braking' : 'Arcade handling');
      save();
    }
    if (e.code === 'Quote') {
      life().snow = !life().snow;
      toast(life().snow ? 'Winter snow on' : 'Winter snow off');
      save();
    }
  });
})();

// Used-car market: one worn car at 60% of list price. [ shows the offer, ] buys it.
(() => {
  let seen = -1;
  const offer = () => {
    const stock = roster.map((_, i) => i).filter((i) => !profile.owned.includes(i) && roster[i][4] > 0 && profile.rep >= roster[i][5]);
    if (!stock.length) return null;
    const slot = Math.floor(Date.now() / 600000);
    const i = stock[slot % stock.length];
    return { i, price: Math.round(roster[i][4] * 0.6), wear: 0.35 + (slot % 5) * 0.1 };
  };
  addEventListener('keydown', (e) => {
    if (e.code !== 'BracketLeft' && e.code !== 'BracketRight') return;
    if (e.repeat || state !== 'drive' || race || ext.activeJob?.() || ext.sandbox) return;
    const o = offer();
    if (!o) return toast('You already own every car');
    const name = roster[o.i][0];
    if (e.code === 'BracketLeft' || seen !== o.i) {
      seen = o.i;
      return toast('Used: ' + name + '  $' + o.price + ' · ' + Math.round(o.wear * 100) + '% worn. Press ] to buy.', 6);
    }
    if (profile.cash < o.price) return toast('You need $' + o.price);
    profile.cash -= o.price;
    profile.owned.push(o.i);
    profile.afterglow.wear[o.i] = o.wear;
    seen = -1;
    save();
    toast(name + ' is now in your garage', 4);
  });
})();

// Auto resolution: render fewer pixels when frames are slow, and restore them when there is headroom.
(() => {
  let last = 0, total = 0, frames = 0;
  const tick = ext.tick;
  ext.scale = 1;
  ext.tick = (dt) => {
    tick?.(dt);
    const now = performance.now(), ms = now - last;
    last = now;
    // Ignore menus and pauses such as a hidden tab.
    if (state !== 'drive' || ms > 200) return;
    total += ms;
    if (++frames < 90) return;
    const average = total / frames;
    total = frames = 0;
    // Below about 45 fps step down; near 60 fps step back up.
    const next = average > 22 ? Math.max(0.65, ext.scale - 0.1) : average < 17.5 ? Math.min(1, ext.scale + 0.05) : ext.scale;
    if (next !== ext.scale) {
      ext.scale = next;
      resize();
    }
  };
})();

// City dressing on every signal post: area-colored banners, light pools and December lights.
(() => {
  if (!signals.length) return;
  const posts = signals.map((s) => s.post);
  const cx = posts.reduce((n, p) => n + p.x, 0) / posts.length;
  const cz = posts.reduce((n, p) => n + p.z, 0) / posts.length;
  const reach = Math.max(...posts.map((p) => Math.hypot(p.x - cx, p.z - cz)));
  // Center, then north-west, north-east, south-west, south-east.
  const colors = [0x35e6ff, 0xff4fa3, 0xffb23f, 0x7dff8a, 0xa678ff];
  const area = (p) =>
    Math.hypot(p.x - cx, p.z - cz) < reach * 0.3 ? 0 : 1 + (p.x > cx ? 1 : 0) + (p.z > cz ? 2 : 0);
  const group = new T.Group(), dummy = new T.Object3D();
  function place(list, shape, material, y) {
    const mesh = new T.InstancedMesh(shape, material, list.length);
    list.forEach((p, i) => {
      dummy.rotation.set(0,0,0);
      dummy.scale.setScalar(1);
      dummy.position.set(p.x, y, p.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      p.fixture?.parts.push({mesh,i,m:dummy.matrix.clone()});
    });
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const disc = new T.CircleGeometry(3.2, 20).rotateX(-Math.PI / 2);
  colors.forEach((color, k) => {
    const list = posts.filter((p) => area(p) === k);
    if (!list.length) return;
    place(list, new T.BoxGeometry(0.75, 2.1, 0.75), new T.MeshBasicMaterial({ color }), 4.4);
    place(list, disc, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, depthWrite: false }), 0.08);
  });
  // Seasonal: a gold star on top of each post in December.
  if (new Date().getMonth() === 11)
    place(posts, new T.OctahedronGeometry(0.5), new T.MeshBasicMaterial({ color: 0xffe27a }), 7.8);
  scene.add(group);
  // Backslash turns the dressing on or off.
  addEventListener('keydown', (e) => {
    if (e.code !== 'Backslash' || e.repeat || state !== 'drive') return;
    group.visible = !group.visible;
    toast(group.visible ? 'Street decorations on' : 'Street decorations off');
  });
})();

// Entertainment area (the pink north-west corners): venue signs and sweeping spotlights.
(() => {
  if (!signals.length) return;
  const posts = signals.map((s) => s.post);
  const cx = posts.reduce((n, p) => n + p.x, 0) / posts.length;
  const cz = posts.reduce((n, p) => n + p.z, 0) / posts.length;
  const reach = Math.max(...posts.map((p) => Math.hypot(p.x - cx, p.z - cz)));
  const area = posts.filter((p) => p.x <= cx && p.z <= cz && Math.hypot(p.x - cx, p.z - cz) >= reach * 0.3);
  if (!area.length) return;
  const venues = [['CLUB NOVA', '#ff4fa3'], ['RAMEN 24', '#ffb23f'], ['STARLITE DINER', '#35e6ff'], ['ARCADE', '#7dff8a'], ['KARAOKE', '#c59bff']];
  const materials = venues.map(([name, color]) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#12091f';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 112);
    g.font = 'bold 58px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 256, 66, 470);
    return new T.SpriteMaterial({ map: new T.CanvasTexture(c) });
  });
  // Every third post keeps the street from filling up with signs.
  area.filter((_, i) => i % 3 === 0).forEach((p, i) => {
    const sign = new T.Sprite(materials[i % materials.length]);
    sign.position.set(p.x, 9.6, p.z);
    sign.scale.set(6, 1.5, 1);
    p.fixture?.extras.push(sign);
    scene.add(sign);
  });
  const shape = new T.ConeGeometry(3, 45, 16, 1, true).translate(0, -22.5, 0).rotateX(Math.PI);
  const beams = area.filter((_, i) => i % 9 === 4).slice(0, 6).map((p, i) => {
    const beam = new T.Mesh(shape, new T.MeshBasicMaterial({ color: venues[i % 5][1], transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide }));
    beam.position.set(p.x, 8, p.z);
    p.fixture?.extras.push(beam);
    scene.add(beam);
    return beam;
  });
  let clock = 0;
  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    clock += dt;
    beams.forEach((b, i) => b.rotation.set(Math.sin(clock * 0.5 + i) * 0.4, 0, Math.cos(clock * 0.37 + i) * 0.4));
  };
})();

// Drift meet (the purple south-east corners): drift there to score, get paid and set a best.
(() => {
  if (!signals.length) return;
  const posts = signals.map((s) => s.post);
  const cx = posts.reduce((n, p) => n + p.x, 0) / posts.length;
  const cz = posts.reduce((n, p) => n + p.z, 0) / posts.length;
  const reach = Math.max(...posts.map((p) => Math.hypot(p.x - cx, p.z - cz)));
  const area = posts.filter((p) => p.x > cx && p.z > cz && Math.hypot(p.x - cx, p.z - cz) >= reach * 0.3);
  if (!area.length) return;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#17121f';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#c59bff';
  g.font = 'bold 64px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('DRIFT MEET', 256, 66, 480);
  const material = new T.SpriteMaterial({ map: new T.CanvasTexture(c) });
  area.filter((_, i) => i % 4 === 0).forEach((p) => {
    const sign = new T.Sprite(material);
    sign.position.set(p.x, 9.6, p.z);
    sign.scale.set(6, 1.5, 1);
    p.fixture?.extras.push(sign);
    scene.add(sign);
  });
  let score = 0, idle = 0, damage = 0, inside = false;
  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    if (state !== 'drive') return;
    if (race || foot || ext.activeJob?.()) return (score = 0);
    const near = area.some((p) => Math.hypot(p.x - player.x, p.z - player.z) < 35);
    if (near && !inside) toast('Drift meet: hold Space through a turn to score', 4);
    inside = near;
    if ((player.hits || 0) > damage && score > 0) {
      score = 0;
      toast('Crash! Drift score lost');
    }
    damage = player.hits || 0;
    if (near && Math.abs(player.drift) > 0.17 && player.v > 7) {
      score += Math.abs(player.drift) * player.v * dt * 68;
      idle = 0;
    } else if (score && (idle += dt) > 1.2) {
      const points = Math.round(score);
      score = idle = 0;
      if (points < 100) return;
      const data = profile.afterglow, record = points > (data.drift || 0);
      if (record) data.drift = points;
      const pay = Math.round(points * 0.5);
      profile.cash += pay;
      toast('Drift ' + points + (record ? ' · NEW BEST' : ' · best ' + data.drift) + '  +$' + pay, 4);
      save();
    }
  };
})();

// Every car is free: add them all to the garage.
(() => {
  const missing = roster.map((_, i) => i).filter((i) => !profile.owned.includes(i));
  if (!missing.length) return;
  profile.owned.push(...missing);
  save();
})();

// Place curb items after road extensions and parked cars are registered.
furnishCurbs();
flushWorld();
