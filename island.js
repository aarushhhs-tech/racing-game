// Walk-in casino, crowds and breakable crates.
(() => {
  const basic = (c) => new T.MeshBasicMaterial({ color: c });
  const skin = [0xf2c49b, 0xc98a5e, 0x8d5a3b].map(basic),
    shirts = neon.map(basic),
    wood = basic(0xc98a3c);
  const things = [];
  const rng = seedRand(31);
  streets
    .filter((s) => s.width > 7 && s.len > 30 && s.id < 3 && !s.a.y && !s.b.y)
    .forEach((s, i) => {
      const person = s.id !== 2 || i % 2 !== 0,
        t = 0.2 + rng() * 0.6,
        side = rng() < 0.5 ? -1 : 1,
        off = s.width + 1.45,
        x = s.a.x + (s.b.x - s.a.x) * t + Math.cos(s.heading) * off * side,
        z = s.a.z + (s.b.z - s.a.z) * t + Math.sin(s.heading) * off * side,
        y = s.a.y + (s.b.y - s.a.y) * t;
      // Keep the whole walk on dry pavement, clear of corners and posts.
      for (let d = person ? -7 : 0; d <= (person ? 7 : 0); d++) {
        const p = { x: x - Math.sin(s.heading) * d, z: z + Math.cos(s.heading) * d };
        if (
          !vacantCurb(p.x, p.z) ||
          roadLights.some((a) => dist(a, p) < 1) ||
          signals.some((a) => dist(a.post, p) < 1)
        )
          return;
      }
      const g = new T.Group();
      if (person) {
        box(g, 0, 0.55, 0, 0.45, 1.1, 0.3, 0x222a4a);
        mesh(g, cubeGeo, shirts[i % shirts.length], 0, 1.35, 0).scale.set(0.6, 0.65, 0.35);
        mesh(g, cubeGeo, skin[i % 3], 0, 1.9, 0).scale.set(0.35, 0.38, 0.35);
      } else mesh(g, cubeGeo, wood, 0, 0.6, 0).scale.set(1.2, 1.2, 1.2);
      g.position.set(x, y, z);
      scene.add(g);
      const walk = new T.Vector3(-Math.sin(s.heading), 0, Math.cos(s.heading));
      things.push({
        g,
        home: g.position.clone(),
        v: new T.Vector3(),
        down: 0,
        person,
        walk,
        phase: rng() * 6,
      });
    });

  // The Lucky Gate: a gold arch you pull up to. Stop under it to go in.
  const door = sites.find((v) => v.id === 'casino');
  const arch = new T.Group(),
    gold = basic(0xffd24a);
  for (let dz of [-15.5, 15.5]) mesh(arch, cubeGeo, gold, 0, 5, dz).scale.set(1, 10, 1);
  mesh(arch, cubeGeo, gold, 0, 10.5, 0).scale.set(1.4, 1.6, 32);
  const beam = mesh(
    arch,
    cubeGeo,
    new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.18, depthWrite: false }),
    0,
    70,
    0,
  );
  beam.scale.set(1, 110, 1);
  for (let s of [-1, 1]) {
    const sign = mesh(
      arch,
      planeGeo,
      painted('LUCKY GATE CASINO', 512, 96, '#1a0c2e', '#ffd95c'),
      s * 0.75,
      10.5,
      0,
    );
    sign.rotation.y = (s * Math.PI) / 2;
    sign.scale.set(18, 1.5, 1);
  }
  arch.position.set(door.x, 0, door.z);
  arch.rotation.y = Math.PI / 2;
  scene.add(arch);
  document.head.insertAdjacentHTML('beforeend', '<style>#casinoBtn{display:none}</style>');

  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    if (state !== 'drive') return;
    const p = driverPos(),
      speed = Math.abs(p.v);
    for (let o of things) {
      const g = o.g;
      g.visible = !race && Math.abs(g.position.x - p.x) + Math.abs(g.position.z - p.z) < 320;
      if (o.down > 0) {
        o.down -= dt;
        o.v.y -= 22 * dt;
        g.position.addScaledVector(o.v, dt);
        if (g.position.y <= o.home.y) {
          g.position.y = o.home.y;
          o.v.multiplyScalar(0.55);
          o.v.y = Math.abs(o.v.y) > 3 ? -o.v.y : 0;
        } else g.rotation.x += dt * 9;
        if (o.down <= 0) {
          g.position.copy(o.home);
          g.rotation.set(0, 0, 0);
        }
        continue;
      }
      if (o.person && g.visible) {
        // Stroll a few metres up and down the pavement.
        o.phase += dt * 0.35;
        g.position.copy(o.home).addScaledVector(o.walk, Math.sin(o.phase) * 7);
        g.position.y += Math.abs(Math.sin(o.phase * 14)) * 0.08;
      }
      if (g.visible && !foot && speed > 4 && dist(p, g.position) < 2.4 && Math.abs(p.y - g.position.y) < 3) {
        o.down = 4;
        const dir = Math.sign(player.v);
        o.v.set(
          Math.sin(player.yaw) * speed * 0.8 * dir,
          4 + speed * 0.2,
          -Math.cos(player.yaw) * speed * 0.8 * dir,
        );
        player.v *= o.person ? 0.94 : 0.88;
        ext.rumble?.(0.35, 120);
        if (o.person) toast('Watch out!', 1);
      }
    }
  };
})();
