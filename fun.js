// Quick things to do while cruising: neon orbs, and speed cameras.
(() => {
  profile.fun ??= { orbs: [], traps: {} };
  const spots = streets
    .filter(
      (s) =>
        s.len > 45 &&
        ![
          [0, -210],
          [-140, 210],
          [280, 70],
        ].some(([x, z]) => hypot((s.a.x + s.b.x) / 2 - x, (s.a.z + s.b.z) / 2 - z) < 20),
    )
    .filter((s, i) => i % 4 === 2)
    .slice(0, 30);
  const mid = (s, t) => point(s.a.x + (s.b.x - s.a.x) * t, s.a.z + (s.b.z - s.a.z) * t);
  const orbGeo = new T.OctahedronGeometry(0.9),
    orbMat = new T.MeshBasicMaterial({ color: 0xff4fd8 }),
    camMat = new T.MeshBasicMaterial({ color: 0xffd23f });
  const orbs = spots.map((s) => {
    let q = mid(s, 0.5);
    return mesh(scene, orbGeo, orbMat, q.x, (q.y || 0) + 1.5, q.z);
  });
  const traps = streets
    .filter((s, i) => i % 23 === 11)
    .slice(0, 8)
    .map((s) => {
      let q = mid(s, 0.3),
        m = mesh(scene, orbGeo, camMat, q.x, (q.y || 0) + 6, q.z);
      m.scale.set(1.4, 0.6, 1.4);
      return { q, m, inside: false };
    });
  const tick = ext.tick;
  ext.tick = (dt) => {
    tick?.(dt);
    const free = state === 'drive' && !race && !foot && !ext.activeJob?.();
    orbs.forEach((m, i) => {
      m.visible = !race && !profile.fun.orbs.includes(i);
      m.rotation.y += dt * 2;
      if (free && m.visible && dist(driverPos(), m.position) < 5) {
        profile.fun.orbs.push(i);
        profile.cash += 150;
        if (profile.fun.orbs.length === orbs.length) {
          profile.fun.orbs.length = 0;
          profile.cash += 3000;
          toast('All orbs collected! +$3,000. They are back for another run.', 4);
        } else toast('Neon orb ' + profile.fun.orbs.length + '/' + orbs.length + '  +$150');
        save();
      }
    });
    traps.forEach((c, i) => {
      c.m.visible = !race;
      c.m.rotation.y += dt;
      let near = dist(driverPos(), c.q) < 9,
        mph = round(Math.abs(player.v) * 2.237);
      if (free && near && !c.inside && mph > 40) {
        let best = profile.fun.traps[i] || 0;
        if (mph > best) {
          profile.fun.traps[i] = mph;
          profile.cash += 250;
          save();
          toast('Speed camera: ' + mph + ' MPH, new best! +$250', 3);
        } else toast('Speed camera: ' + mph + ' MPH (best ' + best + ')', 3);
      }
      c.inside = near;
    });
  };
  const map = ext.map;
  ext.map = (dot, ctx, xy, small) => {
    map?.(dot, ctx, xy, small);
    orbs.forEach((m, i) => !profile.fun.orbs.includes(i) && dot(m.position, small ? 2.5 : 3, '#ff4fd8'));
    for (let c of traps) dot(c.q, small ? 3 : 4, '#ffd23f');
  };
})();
