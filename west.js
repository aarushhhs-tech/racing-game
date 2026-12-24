'use strict';
(() => {
  const road = (pairs, w = 7, lines = true) =>
    roadStrip(
      pairs.map((a) => point(...a)),
      w,
      0,
      lines,
    );
  const loop = Array.from({ length: 33 }, (_, i) => [
    -2110 + 34 * cos((i * PI) / 16),
    200 + 34 * sin((i * PI) / 16),
  ]);
  loop[32] = loop[0];
  road(loop, 7, false);
  for (let k = 0; k < 32; k++) {
    const a = (TAU * k) / 32;
    batch(-2110 + 25 * cos(a), 0.37, 200 + 25 * sin(a), 0.59, 0.74, 5.1, k % 2 ? 0xc6d0e1 : 0x36546a, -a);
  }
  for (let k = 0; k < 7; k++)
    batch(-2110, 1.3 + k * 2, 200, 9, 2.6, 9, k % 2 ? 0x34e7f9 : 0x142441, k * 0.25);
  road([[-1700, 200], [-1810, 200], [-1900, 200], [-1980, 200], loop[0]], 11);
  road([loop[16], [-2210, 200], [-2270, 200]], 9);
  road(
    [
      [-2270, 200],
      [-2270, 230],
      [-2210, 230],
      [-2210, 200],
    ],
    6,
  );
  for (const side of [-1, 1]) {
    const z = 200 + side * 133;
    road([loop[side === 1 ? 8 : 24], [-2110, z], [-2010, z], [-1940, z], [-1850, z]], 8);
    road(
      [
        [-2010, z],
        [-2010, 200 + side * 70],
        [-1980, 200],
      ],
      6,
    );
    road(
      curve(
        [
          [-1850, z],
          [-1830, 200 + side * 70],
          [-1850, 200 + side * 33],
          [-1900, 200],
        ],
        14,
      ),
      6,
      false,
    );
    // Taper into an auxiliary lane alongside the main avenue.
    for (let i = 0; i < 9; i++)
      batch(-1900 + i * 8, 0.05, 200 + side * (9 + i * 0.43), 4, 0.02, 0.19, 0xdee8ef);
    for (let i = 0; i < 9; i++) {
      const x = -2092 + i * 28,
        h = 4 + (i % 3) * 1.6,
        base = z + side * (36 + (i % 2) * 4);
      footprints.push([x, base, 19, 16]);
      batch(x, h / 2, base, 19, h, 16, [0xa36748, 0x716b84, 0xac806c][i % 3]);
      for (let k = 0; k < 4; k++) batch(x, h + 0.42 + k * 0.82, base, 21 - k * 4, 1, 18, 0x2e3041);
      batch(x, 1.6, base - side * 8.1, 3, 3.2, 0.24, 0x242238);
      for (let s of [-1, 1])
        batch(x + 5.3 * s, 2.35, base - side * 8.14, 3.5, 1.6, 0.15, i % 3 ? 0xf7b975 : 0x627fa2);
      batch(x, 0.005, base - side * 17, 5, 0.03, 18, 0x424457);
      lampPost(x, z + side * 12, 0, 0xffb97a, 6);
    }
  }
  for (const [x, z, title, c] of [
    [-2182, 157, 'KITE  /  DINER', 0xff6948],
    [-2245, 157, 'NORTH  MALL', 0x79daff],
    [-2182, 266, 'ORBIT AUTO', 0xbeee61],
  ]) {
    const s = z < 200 ? 1 : -1;
    footprints.push([x, z, 51, 27]);
    batch(x, 6, z, 51, 12, 27, 0x28324a);
    batch(x, 6, z + s * 14, 52, 0.43, 4, c);
    for (let k = -3; k <= 3; k++)
      batch(x + k * 7, 2.6, z + s * 13.55, 6.5, 4.8, 0.17, k === 0 ? 0x152237 : 0xb99370);
    sign(x, 9, z + s * 13.7, s === 1 ? 0 : PI, 38, 4, title, '#131e31', '#' + c.toString(16));
  }
  batch(-1940, 6, 150, 53, 1, 32, 0x29bbcc);
  sign(-1940, 7, 166.1, 0, 27, 3, 'JET  /  FUEL', '#152431', '#acfdf6');
  for (let i = -1; i <= 1; i++) {
    batch(-1940 + i * 18, 3, 150, 1.5, 6, 1.5, 0x425675);
    batch(-1940 + i * 18, 1.25, 152, 2, 2.5, 1.5, 0xf08b37);
  }
  // Paved forecourts, street lighting and the supports below the ramp slabs.
  for (const [x, z, w, l] of [
    [-2220, 183, 124, 25],
    [-2182, 232, 56, 40],
    [-1940, 160, 68, 58],
    [-2270, 213, 26, 58],
  ]) {
    batch(x, -0.1, z, w, 0.18, l, 0x2c3649);
  }
  for (let x = -2050; x <= -1760; x += 38)
    for (let s of [-1, 1]) {
      const z = 200 + s * 17;
      if (surface({ x, z }).edge < 1) continue;
      batch(x, 4.4, z, 0.18, 8.8, 0.18, 0x526984);
      batch(x, 8.8, z - s * 1.8, 0.15, 0.17, 3.7, 0x71839f);
      batch(x, 8.67, z - s * 3.3, 0.88, 0.16, 1.44, 0xffdd9f);
    }
  for (const z of [200, 230]) {
    batch(-2300, 3.21, z, 60.5, 0.48, 12.5, 0x43536c, 0, unlit, 0, -Math.atan2(7, 60));
    for (let x = -2325; x < -2275; x += 10) {
      const h = ((-2270 - x) * 7) / 60 - 0.48;
      batch(x, h / 2, z, 1.6, h, 9, 0x445472, 0, unlit, 0, 0, false);
    }
    for (const s of [-1, 1])
      batch(-2300, 3.54, z + s * 5.5, 60.4, 0.024, 0.14, 0xb9d7ef, 0, unlit, 0, -Math.atan2(7, 60));
  }
  for (const s of [-1, 1]) batch(-2271, 2.65, 200 + s * 6.85, 0.28, 5.3, 0.28, 0x63738b);
  // Two independent ramps join a covered lower deck to a rooftop car park.
  for (const z of [200, 230]) {
    road(
      [
        [-2270, z, 0],
        [-2330, z, 7],
      ],
      6,
      false,
    );
    for (let s of [-1, 1]) {
      batch(-2300, 4, z + s * 6.4, 60.6, 1, 0.4, 0x33779b, 0, unlit, 0, -Math.atan2(7, 60));
      for (let i = 1; i < 12; i++)
        batch(-2270 - i * 5, (7 * i) / 12 + 1, z + s * 6.4, 1, 0.14, 0.48, 0x77faff);
    }
  }
  sign(-2271, 5, 200, PI / 2, 13, 2.7, 'P2  /  SKY DECK', '#11233d', '#a3ff69');
  road(
    [
      [-2330, 200, 7],
      [-2370, 200, 7],
      [-2370, 230, 7],
      [-2330, 230, 7],
    ],
    6,
    false,
  );
  road(
    [
      [-2270, 230],
      [-2270, 267],
      [-2370, 267],
      [-2370, 249],
    ],
    6,
  );
  for (const y of [0, 7]) {
    batch(-2370, y - 0.29, 215, 80, 0.53, 68, 0x323646);
    for (const z of [181, 249])
      for (let k = -3; k <= 3; k++) {
        if (!y && z === 249 && abs(k) <= 1) continue;
        batch(-2370 + k * 11, y + 0.55, z, 11, 1.1, 0.5, 0x61748b);
        batch(-2370 + k * 11, y + 1.14, z, 11, 0.08, 0.51, 0x69e1ee);
      }
    for (let i = 0; i < 15; i++) {
      batch(-2405 + i * 4, y + 0.04, 215, 0.12, 0.025, 7, 0xb5c1da);
      if (i % 3 === 0) batch(-2405 + i * 4, 6.59, 215, 6, 0.1, 0.42, 0xe9e9ff);
    }
    batch(-2410, y + 0.54, 215, 0.5, 1.1, 68, 0x77879a);
    for (const [z, l] of [
      [187, 12],
      [215, 16],
      [243, 12],
    ])
      batch(-2330, y + 0.54, z, 0.5, 1.1, l, 0x77879a);
  }
  for (let k = 0; k < 5; k++)
    for (let z of [183, 247]) {
      if (k === 2 && z === 247) continue;
      batch(-2406 + k * 18, 3.36, z, 1.1, 6.72, 1.1, 0x48576b);
    }
  ext.deck = (p) => {
    if (p.x >= -2410 && p.x <= -2330 && p.z >= 181 && p.z <= 249) return p.y > 4 ? 7 : 0;
    if (p.x >= -2330 && p.x <= -2270 && min(abs(p.z - 200), abs(p.z - 230)) <= 6.5)
      return ((-2270 - p.x) * 7) / 60;
    return null;
  };
  const barrier = new T.Group();
  scene.add(barrier);
  for (let i = -3; i <= 3; i++) {
    box(barrier, 0, 0.6, i * 1.3, 1.1, 1.2, 1.3, i % 2 ? 0xff7034 : 0xdacdb1, false);
    box(barrier, 0, 1.39, i * 1.3, 0.28, 0.33, 0.28, 0xffb01a, false);
  }
  const closure = sign(-1930, 4, 206, PI / 2, 11, 2, 'MERGE  /  WORKS', '#27111a', '#ffc661');
  let lane = 6;
  ext.works = () => {
    if (dist(player, { x: -1930, z: 200 }) > 55) lane = floor(worldTime / 42) % 2 ? 6 : -6;
    closure.position.z = lane + 200;
    barrier.position.set(-1930, 0, 200 + lane);
    barrier.visible = dist(player, barrier.position) < 430;
  };
  ext.westBlock = (p) => {
    if (abs(p.x + 1930) < 1.55 && abs(p.z - 200 - lane) < 5.2) return true;
    if (p.y > 4 && p.x < -2329 && p.x > -2413 && p.z > 178 && p.z < 252)
      return (
        p.x < -2408.8 ||
        p.z < 182.2 ||
        p.z > 247.8 ||
        (p.x > -2331.2 && min(abs(p.z - 200), abs(p.z - 230)) > 5.3)
      );
    if (p.x < -2270 && p.x > -2330 && p.y > 0.2 && p.z > 190 && p.z < 240)
      return min(abs(p.z - 200), abs(p.z - 230)) > 5.4;
    return false;
  };
  ext.westPlaces = [
    [-2210, 200, 'Westline Plaza', 'Diner, mall and dealer'],
    [-2270, 200, 'Sky Deck', 'West ramp to rooftop'],
    [-1949, 153, 'Jet Fuel', 'Refill nitro and repair'],
    [-2010, 333, 'Willow Heights', 'Residential loop'],
  ].map(([x, z, name, info]) => ({ x, z, y: 0, name, info, c: '#58dcff' }));
  paveNew();
  flushWorld();
})();

// Reuse the indoor activities with a separate entrance in the west district.
(() => {
  const doors = [
    ['ramen', 'Kite Diner', -2182, 171, 1],
    ['arcade', 'North Mall • Arcade', -2245, 171, 1],
    ['dealer', 'Orbit Auto', -2182, 252, -1],
  ].map(([id, name, x, z, s]) => ({ ...siteBy(id), name, x, z, s }));
  const nearby = ext.near;
  ext.near = (p) => {
    const site = doors.find((o) => dist(p, o) < 16);
    return site ? { name: site.name, type: 'venue', site } : nearby(p);
  };
  const walkers = ext.walkers;
  ext.walkers = (view, draw) => {
    walkers(view, draw);
    for (const door of doors)
      if (dist(view, door) < 90)
        for (let j = 0; j < 6; j++) {
          const tick = (worldTime + j * 4) % 24,
            phase = tick < 12 ? tick : 24 - tick;
          if (phase > 9) continue;
          const x = door.x + Math.sign((j % 2) - 0.5) * max(0, 6 - phase) * 2.9;
          const z = door.z + door.s * min(6, 9 - phase) * 1.54;
          const yaw =
            (phase < 6 ? ((j % 2 ? -1 : 1) * PI) / 2 : door.s === 1 ? 0 : PI) + (tick > 12 ? PI : 0);
          draw(
            ((door.walkers ??= [])[j] ??= { phase: j + 0.2, coat: neon[j % neon.length] }),
            x,
            z,
            0,
            yaw,
            'walk',
            hypot(x - view.x, z - view.z),
          );
        }
  };
  const rescue = vehicle({ ...profile.garage[1], shape: 'suv', color: '#f2f4ff' }, false);
  const lights = [-1, 1].map((s) => {
    box(rescue, s * 0.97, 0.76, 0, 0.03, 0.18, 2.45, 0xff3544, false);
    box(rescue, s * 0.97, 1, 0.32, 0.03, 0.66, 0.18, 0xff3544, false);
    return box(rescue, s * 0.33, 1.91, 0, 0.6, 0.2, 0.32, s === 1 ? 0xff2152 : 0x359cff, false);
  });
  rescue.visible = false;
  let dispatch = null;
  const impactBefore = ext.impact;
  ext.impact = (speed) => {
    impactBefore?.(speed);
    if (race || dispatch || speed < 17 || abs(player.y) > 1) return;
    const road = surface(player);
    if (road.edge > 24) return;
    // Follow connected road nodes to the projected crash location.
    const start = dist(player, home) > 130 ? home : siteBy('shop');
    const trail = routeTo(start, road);
    if (trail.length < 2) return;
    const path = pathLen(trail);
    if (path.length < 35) return;
    dispatch = { path, d: max(0, path.length - 114), wait: 0 };
  };
  const prev = ext.works;
  ext.works = () => {
    prev();
    if (!dispatch) return;
    const a = dispatch,
      dt = clamp(worldTime - (a.last ?? worldTime), 0, 0.1);
    a.last = worldTime;
    a.d = min(a.path.length - 8, a.d + dt * 19);
    if (a.d >= a.path.length - 8) a.wait += dt;
    const p = along(a.path, a.d, 2.8);
    if (a.wait > 11 || dist(p, player) > 285 || race) {
      dispatch = null;
      rescue.visible = false;
      return;
    }
    rescue.visible = true;
    lights[0].visible = sin(clock * 13) > 0;
    lights[1].visible = !lights[0].visible;
    pose(rescue, p, dt);
  };
})();
