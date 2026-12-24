// A busier city: highway traffic in both directions and an elevated train.
(() => {
  const glow = (c) => new T.MeshBasicMaterial({ color: c });
  const paint = neon.map(glow),
    dark = glow(0x10162c),
    head = glow(0xfff2c0),
    tail = glow(0xff2448);
  const part = (g, mat, x, y, z, w, h, l) => mesh(g, cubeGeo, mat, x, y, z).scale.set(w, h, l);
  const roads = streets.filter((s) => s.id === 3 && s.len > 25);
  const cars = [];
  for (let i = 0; i < 70; i++) {
    const s = roads[(i * 7) % roads.length],
      g = new T.Group(),
      dir = i % 2 ? 1 : -1;
    part(g, paint[i % paint.length], 0, 0.7, 0, 2, 0.7, 4.4);
    part(g, dark, 0, 1.3, -0.2, 1.8, 0.6, 2.2);
    part(g, head, 0, 0.75, 2.22, 1.6, 0.2, 0.1);
    part(g, tail, 0, 0.75, -2.22, 1.6, 0.2, 0.1);
    g.visible = false;
    scene.add(g);
    cars.push({ g, s, dir, cruise:18+(i%5)*4, t: (i * 0.37) % 1, v: 18 + (i % 5) * 4 });
  }
  // Train on a raised track circling downtown.
  const R = 455,
    train = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2,
      beam = new T.Group();
    part(beam, glow(0x39436e), 0, 27, 0, 3, 1, 31);
    part(beam, paint[1], 0, 26.3, 0, 3.2, 0.2, 31);
    beam.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    beam.rotation.y = -a;
    scene.add(beam);
  }
  for (let i = 0; i < 6; i++) {
    const g = new T.Group();
    part(g, glow(0xdfe8ff), 0, 29.5, 0, 3.4, 3.4, 13);
    part(g, glow(0x2ad8ff), 0, 30, 0, 3.5, 1.1, 11.5);
    scene.add(g);
    train.push(g);
  }
  let clock = 0;
  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    if (state === 'pause') return;
    clock += dt;
    train.forEach((g, i) => {
      const a = clock * 0.07 - i * 0.032;
      g.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      g.rotation.y = -a;
    });
  };
  ext.highwayContact = (dt) => {
    const p = driverPos();
    for (let c of cars) {
      c.v = approach(c.v,c.cruise,0.55,dt);
      c.t += (c.v * c.dir * dt) / c.s.len;
      if (c.t > 1 || c.t < 0) {
        // Carry on along a connecting highway segment.
        const end = c.t > 1 ? c.s.b : c.s.a;
        const next = roads.find((r) => r !== c.s && (dist(r.a, end) < 1 || dist(r.b, end) < 1));
        if (next) {
          c.dir = dist(next.a, end) < 1 ? 1 : -1;
          c.s = next;
        } else c.dir *= -1;
        c.t = c.dir > 0 ? 0 : 1;
      }
      const s = c.s,
        off = s.width * 0.5 * c.dir;
      c.g.position.set(
        s.a.x + (s.b.x - s.a.x) * c.t + Math.cos(s.heading) * off,
        s.a.y + (s.b.y - s.a.y) * c.t,
        s.a.z + (s.b.z - s.a.z) * c.t + Math.sin(s.heading) * off,
      );
      c.g.rotation.y = Math.atan2((s.b.x - s.a.x) * c.dir, (s.b.z - s.a.z) * c.dir);
      c.g.visible =
        !race && profile.traffic !== 3 && dist(p, c.g.position) < [145, 255, 420][profile.quality];
      if (!c.g.visible) continue;
      c.x = c.g.position.x; c.y = c.g.position.y; c.z = c.g.position.z;
      c.yaw = PI - c.g.rotation.y;
      slideVehicle(c,dt,true);
      if (!foot && !explosion) vehicleContact(c,dt);
      c.g.position.set(c.x,c.y,c.z);
      c.g.rotation.y = PI - c.yaw;
    }
  };
})();
