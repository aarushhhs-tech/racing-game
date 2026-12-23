'use strict';
// Night markets and street life. All offsets are relative to the local road tangent.
(() => {
  const rng = seedRand(74211),
    palette = [0xf65b97, 0xfbb355, 0x43dcd2, 0x7c8ffd, 0xddd6ee, 0xc44346];
  const walks = [],
    stops = [];
  const street = (a, b) => rawPath(a, b);
  const mid = (i, j) => street(midNode(i, j), midNode(i, j + 1));
  const old = (x, z) => street([x, z - 70], [x, z + 70]);
  const pedestrian = (path, s, side, range) => {
    const p = along(path, s, side);
    walks.push({
      ...p,
      coat: palette[floor(rng() * 6)],
      phase: rng() * TAU,
      role: 'walk',
      range,
      dx: sin(p.yaw),
      dz: -cos(p.yaw),
      pace: 1.05 + rng() * 0.84,
    });
  };
  function populate(path, width, count) {
    for (const side of [-1, 1])
      for (let j = 0; j < count; j++) {
        const s = 19 + ((path.length - 38) * (j + 0.22 + 0.56 * rng())) / count;
        const lane = side * (width + 0.25 + rng() * 0.95);
        const p = along(path, s, lane);
        if (
          surface(p).edge < -1.35 ||
          footprints.some(([x, z, w, l]) => abs(x - p.x) < w / 2 + 0.2 && abs(z - p.z) < l / 2 + 0.2)
        )
          continue;
        pedestrian(path, s, lane, min(s - 16, path.length - s - 16, 6 + rng() * 6));
      }
  }
  // Keep the walking loops local. Only nearby walkers are animated and added to the people batch.
  ext.walkers = (view, draw) => {
    const range = [41, 63, 82][profile.quality];
    for (const a of walks) {
      if (abs(view.x - a.x) > range + 12 || abs(view.z - a.z) > range + 12 || abs(view.y) > 42) continue;
      const cycle = (worldTime * a.pace + a.phase * 8) % (4 * a.range + 6),
        wait = cycle > 4 * a.range;
      const d = wait ? -a.range : a.range - abs(cycle - 2 * a.range);
      const x = a.x + a.dx * d,
        z = a.z + a.dz * d,
        r = hypot(view.x - x, view.z - z);
      if (r > range) continue;
      const yaw = a.yaw + (cycle > 2 * a.range ? PI : 0);
      const near = !foot && abs(player.v) > 6 && hypot(x - player.x, z - player.z) < 6;
      draw(a, x, z, 0, near ? angleTo(player, { x, z }) : yaw, near ? 'flee' : wait ? 'phone' : 'walk', r);
    }
  };
  // A curbside counter, striped canopy, warm display case and a vendor.
  function stand(path, s, side, name, hue, depth) {
    let p = along(path, s, side * depth),
      rot = -p.yaw;
    const at = (u, v) => along(path, s + u, side * (depth + v));
    if ([-3, 0, 3].some((u) => surface(at(u, 0)).edge < -1.6)) return;
    function part(u, y, v, w, h, d, c) {
      let a = at(u, v);
      batch(a.x, y, a.z, d, h, w, c, rot);
    }
    part(0, 0.61, 0, 5.6, 1.22, 1.18, 0x172244);
    part(0, 1.24, -0.2, 5.87, 0.13, 1.78, 0xffdaad);
    part(0, 0.4, -0.61, 5.34, 0.1, 0.04, hue);
    for (let edge of [-2.68, 2.68]) part(edge, 1.95, 0.2, 0.11, 3.9, 0.11, 0x242438);
    for (let i = -4; i < 5; i++) {
      part(i * 0.66, 3.24, 0, 0.66, 0.18, 2.8, i % 2 ? hue : 0xffdec3);
      part(i * 0.66, 3.05, -1.32, 0.65, 0.38, 0.1, i % 2 ? hue : 0xffdec3);
      part(i * 0.49, 1.48, -0.58, 0.33, 0.34 + 0.13 * cos(i * 5), 0.32, i % 3 ? 0xff8d38 : 0x6aefd8);
    }
    part(0, 2.95, 0, 5.5, 0.09, 0.11, 0xffde8e);
    part(0, 4, 0.1, 5.92, 1.32, 0.17, 0x100d24);
    const front = at(0, -0.02);
    sign(
      front.x,
      4,
      front.z,
      rot - (side * PI) / 2,
      5.82,
      1.24,
      name,
      '#120d29',
      '#' + hue.toString(16).padStart(6, '0'),
    );
    for (let u of [-2, 0, 2]) {
      part(u, 2.74, -0.8, 0.28, 0.38, 0.28, hue);
      part(u, 2.96, -0.8, 0.055, 0.32, 0.055, 0x2b1c38);
    }
    const vendor = at(0.4, 0.62);
    native(vendor.x, vendor.z, 'chat', p.yaw - (side * PI) / 2);
    for (let j = 0; j < 4; j++) {
      const v = at(j * 1.24 - 1.9, -1.6 - rng() * 0.66);
      native(v.x, v.z, j % 3 ? 'eat' : 'phone', p.yaw + (side * PI) / 2);
    }
  }
  function festival(path, name, food, c, depth) {
    const s = path.length / 2,
      p = along(path, s),
      hue = parseInt(c.slice(1), 16);
    stops.push({ ...p, name, info: food + ' • Slow to a stop under the lights', c });
    for (let side of [-1, 1]) {
      stand(path, s + side * 7, side, side === 1 ? name.toUpperCase() : food.toUpperCase(), hue, depth);
      for (let i = -1; i <= 1; i++) {
        const a = along(path, s + i * 14, side * (depth - 1.27));
        batch(a.x, 4.2, a.z, 0.13, 8.4, 0.13, 0x243050);
        batch(a.x, 7.9, a.z, 0.32, 1.36, 0.32, hue);
      }
      for (let j = 0; j < 8; j++) {
        let a = along(path, s - side * (2.5 + j * 1.36), side * (depth - 1.2 - rng() * 1.5));
        native(a.x, a.z, j % 3 ? 'dance' : 'chat', p.yaw - (side * PI) / 2);
      }
    }
    for (let i = -1; i <= 1; i++)
      for (let k = -8; k <= 8; k++) {
        const a = along(path, s + i * 14, (k * (depth - 1.27)) / 8),
          y = 6.73 + 1.5 * (k / 8) ** 2;
        batch(a.x, y, a.z, 1.65, 0.045, 0.055, 0x302640, -p.yaw);
        batch(a.x, y - 0.31, a.z, 0.39, 0.56, 0.39, k % 2 ? hue : 0xffcd8e, -p.yaw);
        batch(a.x, y - 0.63, a.z, 0.26, 0.08, 0.26, 0x3b2530, -p.yaw);
      }
  }
  festival(old(0, -210), 'Pulse Alley', 'Vinyl stalls', '#ff408f', 12.7);
  festival(old(-140, 210), 'Jade Row', 'Tea bar', '#62ffb1', 12.7);
  festival(old(280, 70), 'Copper Yard', 'Grill night', '#ff9439', 12.7);
  festival(street([95, 812], [208, 832]), 'Coral Lights', 'Beach club', '#c99cff', 15.3);
  festival(mid(0, 1), 'West End', 'Dumplings', '#ff926b', 14.6);
  festival(mid(2, 3), 'Glass Mile', 'Stereo club', '#47e4ff', 14.6);
  festival(mid(4, 5), 'Silk Square', 'Lantern fair', '#ff548b', 14.6);
  festival(mid(1, 7), 'South Steps', 'Jazz cafe', '#ffca49', 14.6);
  // Pedestrian strips, transit shelters, benches, planters and marked crossings.
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j < 8; j++) {
      const path = mid(i, j);
      populate(path, 11.85, 10);
      if (i < 4) populate(street(midNode(i, j), midNode(i + 1, j)), 6.8, 7);
      if (stops.some((p) => dist(p, along(path, path.length / 2)) < 10)) continue;
      const s = path.length * 0.52,
        side = (i + j) % 2 ? 1 : -1;
      const place = (u, y, v, w, h, d, c) => {
        const a = along(path, s + u, side * (14.3 + v));
        batch(a.x, y, a.z, d, h, w, c, -a.yaw);
      };
      if (surface(along(path, s, side * 14.3)).edge < 1) continue;
      place(0, 3.04, 0, 8, 0.22, 2.8, 0x242947);
      place(0, 2.94, -1.35, 8, 0.14, 0.12, 0x48ecff);
      place(0, 1.57, 0.96, 7.7, 2.95, 0.16, 0x344469);
      place(0, 0.61, 0.32, 5.4, 0.18, 1, 0xd08852);
      for (let u of [-2, 2]) {
        place(u, 0.32, 0.31, 0.16, 0.62, 0.8, 0x141929);
        let a = along(path, s + u, side * 14.57);
        native(a.x, a.z, 'sit', a.yaw - (side * PI) / 2);
      }
      place(3.37, 1.49, 0.65, 0.87, 2.44, 0.28, 0xffb353);
      for (let u of [-6, 6]) {
        place(u, 0.39, 0, 2, 0.78, 1.6, 0x494a65);
        place(u, 1, 0, 1.83, 0.61, 1.43, 0x278b6c);
      }
      for (let k = -6; k <= 6; k++) place(15 - s, 0.05, side * (k * 1.7 - 14.3), 3.2, 0.027, 0.73, 0xbbc1cd);
    }
  for (let i = -2; i <= 2; i++)
    for (let j = -3; j < 3; j++) {
      const path = pathLen(coreLink(false, i * 140, j * 140));
      populate(path, 12.93, 5);
      if (
        stops.some((p) => dist(p, along(path, 70)) < 35) ||
        sites.some((p) => dist(p, along(path, 70)) < 40)
      )
        continue;
      const k = (i + 2) * 6 + j + 3;
      stand(
        path,
        70,
        k % 2 ? 1 : -1,
        ['RECORDS', 'NIGHT TEA', 'NORI', 'KICKS', 'FRESH', 'FLOWERS'][k % 6],
        palette[k % 6],
        12.7,
      );
    }
  for (let i = 1; i < coastal.points.length; i++)
    populate(pathLen(coastal.points.slice(i - 1, i + 1)), 13.7, 5);
  for (const path of expressWays) populate(path, 7.3, Math.ceil(path.length / 17));
  for (const site of coreLandmarks) {
    const { x, z } = site;
    for (let i = 0; i < 8; i++)
      native(x + (i % 2 ? 11.7 : -11.7), z + 3.6 * i - 11, i % 2 ? 'chat' : 'phone', i * 1.88);
  }
  flushWorld();
  // Closed loops use the same traffic models, collision and density settings as the original grid.
  // Round the lane centerline through junctions so commuters do not jump sideways on turns.
  function service(path, n, lane) {
    const points = path.points.slice(0, -1),
      smooth = [];
    points.forEach((p, i) => {
      const prev = points[(i + points.length - 1) % points.length],
        next = points[(i + 1) % points.length];
      const incoming = pathLen([prev, p]),
        outgoing = pathLen([p, next]);
      const a = along(incoming, incoming.length - 13, lane),
        b = along(outgoing, 13, lane);
      const u = along(incoming, incoming.length, lane),
        v = along(outgoing, 0, lane);
      for (let j = 0; j <= 8; j++) {
        const t = j / 8,
          r = 1 - t;
        smooth.push(
          point(
            r * r * a.x + r * t * (u.x + v.x) + t * t * b.x,
            r * r * a.z + r * t * (u.z + v.z) + t * t * b.z,
          ),
        );
      }
    });
    path = pathLen([...smooth, smooth[0]]);
    lane = 0;
    const fleet = [];
    for (let i = 0; i < n; i++) {
      const a = { path, s: (path.length * (i + 0.28)) / n, lane, cruise: 10 + rng() * 5, v: 10, fleet };
      fleet.push(a);
      traffic.push(a);
      moveTraffic(a);
    }
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j += 2) {
      const q = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i + 1, j + 2],
        [i, j + 2],
        [i, j + 1],
        [i, j],
      ];
      service(rawPath(...q.map((v) => midNode(...v))), 8, 3.6);
    }
  for (let q of [coastal.points.slice(1, 13), [...coastal.points.slice(13), coastal.points[2]]])
    service(pathLen([...q, q[0]]), 9, 5);
  ext.markets = stops;
  const tick = ext.tick;
  let lastStop = -1;
  ext.tick = (dt) => {
    tick(dt);
    if (state !== 'drive' || race || ext.activeJob?.() || explosion) return;
    const p = driverPos(),
      i = stops.findIndex((q) => dist(p, q) < 16);
    if (i !== lastStop) {
      lastStop = i;
      if (i >= 0 && !profile.stamps?.includes(i) && abs(p.v) > 3)
        toast(stops[i].name + ' • Stop for a market stamp', 2.5);
    }
    if (i < 0 || abs(p.v) > 3) return;
    const stamps = (profile.stamps ??= []);
    if (stamps.includes(i)) return;
    stamps.push(i);
    ext.reward(
      stops[i].name + ' • ' + stamps.length + '/8',
      stamps.length === 8 ? 10000 : 750,
      stamps.length === 8 ? 100 : 15,
    );
  };
})();
