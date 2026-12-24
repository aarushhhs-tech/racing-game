// A busier city: highway traffic in both directions and an elevated train.
(() => {
  const glow = (c) => new T.MeshBasicMaterial({ color: c });
  const paint = neon.map(glow);
  const part = (g,mat,x,y,z,w,h,l) => mesh(g,cubeGeo,mat,x,y,z).scale.set(w,h,l);
  // Highway traffic now uses the same detailed fleet and lane logic as the city.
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
})();
