// Drivable plane and boat. 8 = plane, 9 = boat; press the same key again to return to the car.
(() => {
  // Open sea south of the expansion, with a small dock.
  batch(1400, -0.45, 1350, 1400, 0.3, 900, 0x12486e);
  batch(1200, 0, 1185, 8, 0.6, 30, 0x8a6a4a);
  flushWorld();

  const build = (parts) => {
    const g = new T.Group();
    for (const [x, y, z, w, h, l, c] of parts) box(g, x, y, z, w, h, l, c);
    g.rotation.order = 'YXZ';
    g.visible = false;
    scene.add(g);
    return g;
  };
  const craft = {
    plane: build([
      [0, 1.6, 0, 1.3, 1.3, 8, 0xf2f2f5], [0, 1.5, -0.4, 11, 0.18, 1.7, 0xff5a4d], [0, 1.8, 3.6, 4, 0.14, 0.9, 0xff5a4d],
      [0, 2.8, 3.6, 0.16, 1.8, 1, 0x35e6ff], [0, 2.35, -1.4, 1, 0.5, 1.6, 0x10203a], [0, 1.6, -4.15, 0.25, 2.6, 0.12, 0x222222],
      [-1, 0.45, -1, 0.3, 0.8, 0.8, 0x15151c], [1, 0.45, -1, 0.3, 0.8, 0.8, 0x15151c], [0, 0.45, 2.8, 0.25, 0.6, 0.6, 0x15151c],
    ]),
    boat: build([
      [0, 0.45, 0.4, 2.8, 0.9, 6, 0xf4f4f0], [0, 0.45, -3.2, 1.8, 0.8, 1.4, 0xf4f4f0], [0, 0.4, -4.2, 0.8, 0.7, 0.8, 0xf4f4f0],
      [0, 0.95, 0.4, 2.85, 0.14, 6.05, 0xff4f6d], [0, 1.5, -0.6, 2.2, 0.8, 0.15, 0x7fd8ff], [0, 1.2, 1.4, 1.8, 0.5, 1.2, 0x29304a],
      [0, 0.8, 3.7, 0.7, 1, 0.6, 0x15151c],
    ]),
  };
  let kind = null,
    m = null,
    wreck = 0,
    debris = [];
  // Expansion structures that are not in the building list: [x, z, width, length, height].
  const solids = [[1200, -230, 260, 50, 18], [1430, -240, 22, 22, 69]];
  for (let i = 0; i < 7; i++) {
    const h = 45 + (i % 3) * 25;
    for (let step = 0; step < 4; step++)
      solids.push([1990, -250 + i * 110, 120 - step * 28, 120 - step * 28, (h * (step + 1)) / 4]);
  }
  const hits = ([x, z, w, l, h = 8]) => m.y < h && Math.abs(m.x - x) < w / 2 + 2 && Math.abs(m.z - z) < l / 2 + 2;

  function clearDebris() {
    for (const d of debris) scene.remove(d.part);
    debris = [];
  }
  function crash() {
    wreck = 2.8;
    craft.plane.visible = false;
    for (let i = 0; i < 28; i++) {
      const part = box(scene, m.x, m.y + 1.5, m.z, 0.9, 0.9, 0.9, [0xff6a1f, 0xffd23f, 0x2a2a30, 0xf2f2f5][i % 4], i % 4 > 1);
      const a = i * 2.4;
      debris.push({ part, vx: Math.cos(a) * (6 + (i % 7) * 2), vy: 6 + (i % 5) * 4, vz: Math.sin(a) * (6 + (i % 6) * 2) });
    }
    ext.rumble?.(1, 600);
    toast('Plane crashed! Restarting on the runway.', 3);
  }

  const leave = () => {
    if (!kind) return;
    craft[kind].visible = false;
    kind = null;
    wreck = 0;
    clearDebris();
  };
  const enter = (next) => {
    leave();
    kind = next;
    m = next === 'plane' ? { x: 800, y: 0, z: -420, yaw: Math.PI / 2, v: 0 } : { x: 1200, y: 0, z: 1230, yaw: Math.PI, v: 0 };
    craft[kind].visible = true;
    player.v = 0;
    toast(next === 'plane' ? 'Plane: W throttle, A/D turn, Space climb, Shift descend. 8 to leave.' : 'Boat: W throttle, S reverse, A/D steer. 9 to leave.', 7);
  };
  addEventListener('keydown', (e) => {
    const next = e.code === 'Digit8' ? 'plane' : e.code === 'Digit9' ? 'boat' : null;
    if (!next || e.repeat || state !== 'drive') return;
    if (race || foot || ext.activeJob?.()) return toast('Only available while free roaming in your car');
    if (kind === next) {
      leave();
      toast('Back in your car');
    } else enter(next);
  });

  function move(dt, input) {
    const plane = kind === 'plane';
    if (wreck > 0) {
      for (const d of debris) {
        d.vy -= 18 * dt;
        d.part.position.x += d.vx * dt;
        d.part.position.y = Math.max(0.3, d.part.position.y + d.vy * dt);
        d.part.position.z += d.vz * dt;
        d.part.rotation.x += dt * 4;
      }
      if ((wreck -= dt) <= 0) enter('plane');
      return;
    }
    const wasUp = m.y > 0;
    m.v += ((input.gas || 0) * (plane ? 16 : 10) - (input.brake || 0) * (plane ? 18 : 12) - m.v * (plane ? 0.17 : 0.35)) * dt;
    m.v = clamp(m.v, plane ? 0 : -8, plane ? 85 : 30);
    const turn = (input.steer || 0) * (plane ? (m.y > 1 ? 0.75 : 0.5) : 0.9) * clamp(m.v / 8, -1, 1);
    m.yaw += turn * dt;
    m.x += Math.sin(m.yaw) * m.v * dt;
    m.z -= Math.cos(m.yaw) * m.v * dt;
    let climb = 0;
    if (plane) {
      // Needs flying speed to climb, and sinks when too slow.
      if (input.drift && m.v > 30) climb = 14;
      if (input.boost) climb = -9;
      // A stall drops fast enough to wreck the landing.
      if (m.y > 0 && m.v < 28) climb = -15;
      m.y = clamp(m.y + climb * dt, 0, 250);
      m.x = clamp(m.x, -900, 2100);
      m.z = clamp(m.z, -1300, 1750);
    } else {
      // The boat stays on the sea.
      const x = clamp(m.x, 710, 2090),
        z = clamp(m.z, 910, 1790);
      if (x !== m.x || z !== m.z) m.v *= 0.9;
      m.x = x;
      m.z = z;
    }
    if (plane) {
      // Land under 60 with a gentle descent, on dry ground. Anything solid wrecks the plane.
      const landed = wasUp && m.y <= 0,
        sea = m.x > 700 && m.x < 2100 && m.z > 900 && m.z < 1800;
      const rough = landed && (climb < -10 || m.v > 60 || sea);
      if (rough || (m.v > 8 && (footprints.some(hits) || solids.some(hits)))) return crash();
    }
    const g = craft[kind];
    g.position.set(m.x, m.y + (plane ? 0 : Math.sin(clock * 2.2) * 0.07 - 0.25), m.z);
    g.rotation.set(plane ? (m.y > 0 ? climb * 0.018 : 0) : Math.min(0.09, Math.abs(m.v) * 0.003), -m.yaw, -turn * (plane && m.y > 1 ? 0.55 : 0.12));
  }

  const baseSimulate = simulate;
  simulate = (dt, input) => {
    if (kind && (race || foot || ext.activeJob?.())) leave();
    if (!kind) return baseSimulate(dt, input);
    // The car stays parked while the controls go to the plane or boat.
    player.v = 0;
    baseSimulate(dt, { ...input, gas: 0, brake: 0, steer: 0, drift: false, boost: false });
    move(dt, input);
  };
  const baseView = updateView;
  updateView = (dt) => {
    if (!kind) return baseView(dt);
    const far = kind === 'plane' ? 19 : 13,
      k = 1 - Math.exp(-5 * dt);
    cam.position.x += (m.x - Math.sin(m.yaw) * far - cam.position.x) * k;
    cam.position.y += (m.y + 6 - cam.position.y) * k;
    cam.position.z += (m.z + Math.cos(m.yaw) * far - cam.position.z) * k;
    lookPoint.set(m.x, m.y + 2, m.z);
  };
})();
