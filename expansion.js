// East expansion (countryside, airport, mountain pass) and one tall landmark per district.
(() => {
  const curve = (anchors, width, id, segments) => {
    const c = new T.CatmullRomCurve3(anchors.map(([x, z, y = 0]) => new V(x, y, z)));
    const pts = c.getSpacedPoints(segments).map((p) => point(p.x, p.z, p.y));
    // Level the last approach before the two decks overlap.
    if(id===4){
      const end=pts.at(-1);
      for(const p of pts)if(p.z < -80){
        const t=clamp((dist(p,end)-44)/54,0,1);
        p.y=mix(end.y,p.y,t*t*(3-2*t));
      }
    }
    roadStrip(pts, width, id);
    return pts;
  };
  const straight = (x1, z1, x2, z2, width) => {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 35);
    return curvePoints(x1, z1, x2, z2, n, width);
  };
  function curvePoints(x1, z1, x2, z2, n, width) {
    roadStrip(Array.from({ length: n + 1 }, (_, i) => point(x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n)), width, 3);
  }
  // Land under the new areas, and two links from the freeway.
  batch(1335, -0.35, 100, 1180, 0.5, 1500, 0x14241f);
  // Split the surface approach from the descending B1 driveway.
  roadStrip([[560,0],[579,0],[603,-24],[630,-51],[663,-63],[712,-64],[760,-64]].map(([x,z])=>point(x,z)),9,3);
  straight(560, 315, 760, 315, 9);
  straight(760, 0, 760, 315, 9);

  // Countryside loop with a shortcut through the middle.
  curve([[760, 315], [860, 560], [1080, 700], [1330, 640], [1450, 470], [1500, 350], [1400, 180], [1150, 90], [920, 130], [760, 0]], 7, 3, 90);
  straight(760, 315, 1500, 350, 5);
  for (let i = 0; i < 220; i++) {
    const x = 790 + ((i * 137) % 680),
      z = 110 + ((i * 89) % 560);
    if (surface({ x, z }).edge < 6) continue;
    batch(x, 1.4, z, 0.6, 2.8, 0.6, 0x5a3d2b);
    batch(x, 4, z, 3.2, 3, 3.2, i % 3 ? 0x2f7d4a : 0x52994a);
  }
  for (const [x, z] of [[930, 440], [1220, 520], [1180, 220]]) {
    batch(x, 4, z, 16, 8, 11, 0x9d3f35);
    batch(x, 8.8, z, 17, 1.6, 12, 0x3a2b30);
    batch(x + 12, 6, z, 5, 12, 5, 0xc9c3b6);
  }

  // Airport: a long runway, taxiway, terminal, control tower and parked planes.
  straight(760, 0, 760, -64, 9);
  straight(760, -64, 760, -420, 9);
  for(const [x,end] of [[760,900],[900,1500],[1500,1800]])straight(x,-420,end,-420,30);
  straight(900, -420, 900, -300, 10);
  straight(900, -300, 1500, -300, 10);
  straight(1500, -300, 1500, -420, 10);
  batch(1200, 9, -230, 260, 18, 50, 0x8fa3c4);
  batch(1200, 10, -256, 250, 5, 1, 0x7fe0ff);
  batch(1430, 30, -240, 9, 60, 9, 0xd5d9e6);
  batch(1430, 64, -240, 22, 9, 22, 0x35e6ff);
  for (const x of [1000, 1130, 1260, 1390]) {
    batch(x, 4, -350, 5, 5, 36, 0xf2f2f2);
    batch(x, 4, -350, 36, 0.8, 7, 0xd8dde8);
    batch(x, 8, -334, 0.8, 7, 5, 0xff4f6d);
  }

  // Mountain pass: switchbacks climbing to a lookout, with guard rails and pillars.
  const climb = [[1500, 350], [1600, 350]];
  for (let i = 0; i < 6; i++) {
    const z = 300 - i * 85,
      left = i % 2;
    climb.push([left ? 1850 : 1650, z + 30, i * 9 + 3], [left ? 1650 : 1850, z, i * 9 + 9]);
  }
  const pass = curve(climb, 9, 4, 220);
  pass.forEach((p, i) => {
    if (i % 4 === 0 && p.y > 3) batch(p.x, p.y / 2 - 1.5, p.z, 5, p.y - 1, 5, 0x5b5148);
  });
  const top = pass[pass.length - 1];
  batch(top.x, top.y + 9, top.z - 22, 2, 18, 2, 0xd5d9e6);
  batch(top.x, top.y + 19, top.z - 22, 2.3, 1.2, 2.3, 0xff3847);
  for (let i = 0; i < 7; i++) {
    const h = 45 + (i % 3) * 25;
    for (let step = 0; step < 4; step++)
      batch(1990, (h * (step + 0.5)) / 4, -250 + i * 110, 120 - step * 28, h / 4, 120 - step * 28, step === 3 ? 0xdfe6f0 : 0x2f3f3a);
  }

  // Landmarks: each district gets one tall shape on the nearest open ground.
  const open = (cx, cz) => {
    for (let r = 0; r <= 200; r += 14)
      for (let a = 0; a < 12; a++) {
        const x = cx + r * Math.cos((a * Math.PI) / 6),
          z = cz + r * Math.sin((a * Math.PI) / 6);
        if (surface({ x, z }).edge > 9 && !footprints.some(([u, v, w, l]) => Math.abs(x - u) < w / 2 + 8 && Math.abs(z - v) < l / 2 + 8))
          return [x, z];
      }
  };
  [[70, 70, 0x00f7fa], [-380, 60, 0xff4f6d], [380, 60, 0x33d1a0], [490, 490, 0xffd23f], [0, -700, 0xf4f1ff]].forEach(([cx, cz, color], d) => {
    const spot = open(cx, cz);
    if (!spot) return;
    const [x, z] = spot;
    batch(x, 55, z, 5, 110, 5, 0x59618a);
    for (let y = 35; y <= 95; y += 20) batch(x, y, z, 9 - d * 0.5, 2, 9 - d * 0.5, color);
    if (d === 2) batch(x + 22, 110, z, 55, 3, 3, color);
    else batch(x, 114, z, 16, 8, 16, color);
  });
  flushWorld();
})();
