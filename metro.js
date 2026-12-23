'use strict';
// Coordinates are shared by the drivable mesh, routing, traffic, sidewalks and atlas.
const coreBends = new Map(
  Object.entries({
    'H:-280:-140': 34,
    'H:-280:0': -29,
    'H:-140:0': -22,
    'H:0:0': 32,
    'H:140:0': -29,
    'H:-280:140': -23,
    'H:-140:140': 26,
    'H:-280:280': 32,
    'H:-140:420': -26,
    'H:140:420': -34,
    'V:140:-420': -34,
    'V:140:-280': 26,
    'V:0:140': -36,
    'V:0:280': 42,
    'V:140:280': -31,
  }),
);
function coreLink(horizontal, x, z) {
  const bend = coreBends.get((horizontal ? 'H:' : 'V:') + x + ':' + z) || 0;
  const n = bend ? 10 : 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      d = 140 * t;
    // Offset the apex to vary the meeting angles at old and new junctions.
    const apex = [0.31, 0.44, 0.68, 0.55][abs(bend) % 4];
    const progress = t < apex ? t / apex : (1 - t) / (1 - apex);
    const b = bend * progress * (1.66 - 0.66 * progress);
    return point(x + (horizontal ? d : b), z + (horizontal ? b : d));
  });
}
const downtownParks = [],
  coreLandmarks = [],
  expressWays = [];
function buildMetro() {
  const random = seedRand(381),
    green = 0x235745;
  const axes = [
    [
      [-280, 140],
      [-140, 0],
      [0, -140],
      [140, -280],
      [280, -420],
    ],
    [
      [0, 280],
      [140, 140],
      [280, 0],
    ],
    [
      [-280, -420],
      [-140, -280],
    ],
    [
      [-140, 280],
      [0, 420],
    ],
  ];
  function arterial(pts, w) {
    const path = roadStrip(pts, w, 0, false);
    expressWays.push(path);
    for (let d = 10; d < path.length - 9; d += 8) {
      let p = along(path, d);
      batch(p.x, 0.043, p.z, 0.19, 0.023, 4.5, 0xffd483, -p.yaw);
    }
  }
  for (let route of axes) {
    const pts = [point(...route[0])];
    for (let i = 1; i < route.length; i++) {
      let a = route[i - 1],
        b = route[i];
      for (let j = 1; j <= 4; j++) pts.push(point(mix(a[0], b[0], j / 4), mix(a[1], b[1], j / 4)));
    }
    arterial(pts, 6.7);
  }
  arterial(
    curve(
      [
        [-280, 280],
        [-215, 340],
        [-122, 376],
        [-32, 363],
        [86, 332],
        [140, 280],
      ],
      14,
    ).map((a) => point(...a)),
    5.4,
  );
  // Two shorter cross streets between the radial avenues.
  arterial([point(-280, -140), point(-227.5, -87.5), point(-210, -70)], 4.5);
  arterial([point(140, 0), point(178, 37), point(210, 70)], 4.5);
  const reserved = [];
  function lot(x, z, w, l, c, name, info, entry) {
    downtownParks.push({ x, z, w, l, c });
    reserved.push({ x, z, w, l });
    batch(x, 0.012, z, w, 0.033, l, c);
    coreLandmarks.push({ ...point(...entry), name, info, c: '#95e7bb' });
  }
  function trees(x, z, w, l) {
    for (let i = 0; i < 22; i++) {
      let a = (i * TAU) / 22,
        tx = x + cos(a) * w,
        tz = z + sin(a) * l;
      batch(tx, 1.6, tz, 0.38, 3.2, 0.38, 0x52374a);
      batch(tx, 3.7, tz, 3.9, 3.6, 3.9, i % 5 ? 0x268569 : 0xfc9c81, a);
    }
  }
  // The public garden has a sunken reflecting pool, a sculpture and two promenades.
  lot(-69, -207, 82, 74, green, 'Juniper Gardens', 'Sculpture garden and reflecting pool', [-140, -216]);
  trees(-69, -207, 36, 33);
  for (let s of [-1, 1]) {
    batch(-69 + s * 20, 0.06, -207, 4, 0.05, 73, 0x958b82);
    batch(-69, 0.06, -207 + s * 21, 82, 0.05, 4, 0x958b82);
  }
  batch(-69, 0.09, -207, 31, 0.1, 30, 0x298ea1);
  for (let i = 0; i < 12; i++)
    batch(-69, 1 + i * 1.65, -207, 11, 1.47, 4, i % 2 ? 0xff9555 : 0xffca7a, i * 0.24);
  // Art museum • folded limestone roof, bronze ribs, covered entry.
  lot(-211, -217, 74, 62, 0x444461, 'Meridian Arts Hall', 'Galleries and concert pavilion', [-280, -215]);
  for (let i = -2; i <= 2; i++) {
    let x = -211 + 11 * i;
    batch(x, 7, -217, 10.8, 14, 40, 0x83d3fa, 0, facades[2]);
    batch(x, 15, -217, 11.6, 1.4, 47, 0xfce6c4, 0, unlit, i * 0.035, i % 2 ? 0.23 : -0.23);
    for (let s of [-1, 1]) batch(x, 8, -217 + 21 * s, 1, 16, 1, 0xda915f);
  }
  sign(-239, 9, -217, -PI / 2, 26, 4, 'MERIDIAN  /  ARTS', '#21223a', '#ffdd9d');
  // A needle landmark with an illuminated geodesic crown.
  lot(71, -352, 66, 61, green, 'Beacon Deck', 'Observation tower and plaza', [0, -351]);
  trees(71, -352, 29, 26);
  for (let i = 0; i < 6; i++) {
    let a = (i * PI) / 3;
    batch(71 + 4 * cos(a), 65, -352 + 4 * sin(a), 2, 130, 2, 0xabbdcc, a);
  }
  for (let i = -5; i <= 5; i++) {
    let a = (i * PI) / 12,
      r = 23 * cos(a),
      n = 32;
    for (let j = 0; j < n; j++) {
      let b = (j * TAU) / n;
      batch(
        71 + r * sin(b),
        140 + 23 * sin(a),
        -352 + r * cos(b),
        (r * TAU) / n + 0.15,
        1.15,
        1.1,
        i % 2 ? 0xffd594 : 0x7bfcff,
        b,
      );
      batch(
        71 + (r - 1) * sin(b),
        140 + 23 * sin(a),
        -352 + (r - 1) * cos(b),
        1,
        6,
        0.75,
        0x6288a5,
        b,
        unlit,
        -a,
      );
    }
  }
  for (let i = 0; i < 26; i++) batch(71, 139, -352, 38, 7, 7, 0x18385b, (i * PI) / 26);
  // Competition arena and surrounding concourse.
  lot(210, 213, 88, 86, 0x354055, 'Solstice Arena', 'Sports and live shows', [280, 214]);
  for (let i = 0; i < 40; i++) {
    let a = (i * TAU) / 40,
      x = 210 + 34 * sin(a),
      z = 213 + 32 * cos(a);
    batch(x, 10, z, 5.8, 20, 3, 0x9dc2f4, a, facades[3]);
    batch(x, 20, z, 5.95, 1.9, 4, 0xff4276, a);
    batch(210 + 24 * sin(a), 23, 213 + 22 * cos(a), 6, 1, 24, 0xe2def2, a, unlit, 0.16);
  }
  sign(210, 12, 246, 0, 30, 4, 'SOLSTICE ARENA', '#341732', '#ffddee');
  // Select parcels against the actual road edges and reserve open space around landmarks.
  function fits(x, z, w, l) {
    if (reserved.some((a) => abs(x - a.x) < (w + a.w) / 2 + 3 && abs(z - a.z) < (l + a.l) / 2 + 3))
      return false;
    for (let u of [-0.5, 0, 0.5])
      for (let v of [-0.5, 0, 0.5]) if (surface({ x: x + w * u, z: z + l * v }).edge < 2.6) return false;
    return surface({ x, z }).edge > min(w, l) / 2 + 3;
  }
  // Podiums, colonnades and stepped crowns follow the dimensions of each free parcel.
  let style = 0;
  for (let j = 0; j < 1580; j++) {
    let x = round(random() * 526 - 263),
      z = round(random() * 808 - 404),
      brick = x < -141 || z > 290;
    let w = 13 + floor(random() * 18),
      l = 13 + floor(random() * 23);
    if (!fits(x, z, w, l)) continue;
    reserved.push({ x, z, w, l });
    let height = brick
      ? 9 + random() * 15
      : 15 + random() * 52 + max(0, 1 - hypot(x - 45, z + 45) / 195) * random() * 190;
    const family = style++ % 7;
    if (family === 0 && !brick) {
      // Open-sided garage with a continuous access ramp and lit floor edges.
      footprints.push([x, z, w, l]);
      const levels = 5 + (j % 4);
      for (let side of [-1, 1])
        for (let t of [-0.43, 0, 0.43])
          batch(x + t * w, levels * 1.75, z + side * l * 0.45, 0.8, levels * 3.5, 0.8, 0x788089);
      for (let k = 0; k <= levels; k++) {
        batch(x, 0.21 + k * 3.5, z, w, 0.42, l, 0x555a70);
        for (let side of [-1, 1]) batch(x, 0.42 + k * 3.5, z + (side * l) / 2, w, 0.12, 0.18, 0xffca7e);
        if (k < levels)
          batch(x, 2 + k * 3.5, z, w * 0.77, 0.23, 4, 0x818599, 0, unlit, 0, Math.atan2(3.5, w * 0.77));
      }
      sign(x, 5, z + l / 2 + 0.35, 0, 6, 2, 'P  /  24H', '#133b88', '#ffffff');
    } else if (family === 1 && !brick) {
      footprints.push([x, z, w, l]);
      const top = max(47, height);
      for (let deck = 0; deck < 6; deck++) {
        const v = 1 - deck * 0.067;
        batch(x, (top * (deck + 0.5)) / 6, z, w * v, top / 6, l * v, 0xf3d8b9, 0, facades[3]);
        batch(x, (top * (deck + 1)) / 6, z, w * v + 0.8, 0.78, l * v + 0.8, 0xc19e63);
        for (let side of [-1, 1])
          batch(
            x + side * w * v * 0.42,
            (top * (deck + 0.5)) / 6,
            z + l * v * 0.5,
            0.45,
            top / 6,
            0.6,
            0xffd8a1,
          );
      }
      batch(x, top + 6, z, 1, 12, 1, 0xabc1df);
      batch(x, top + 12, z, 1.25, 1.25, 1.25, 0xff2452);
    } else if (brick) {
      footprints.push([x, z, w, l]);
      batch(x, height / 2, z, w, height, l, 0xffffff, 0, facades[4]);
      batch(x, height, z, w + 1, 1, l + 1, 0xad6743);
      for (let s of [-1, 1]) batch(x, 3.7, z + (s * l) / 2, w, 1.2, 2.5, j % 2 ? 0xde4f38 : 0xdb9854);
      // Recessed storefronts and steel fire escapes on the brick blocks.
      for (let u = -1; u <= 1; u++)
        batch(x + u * w * 0.29, 1.65, z + l / 2 + 0.08, w * 0.23, 2.98, 0.17, u ? 0xe19b58 : 0x1b1c2d);
      for (let y = 6; y < height - 2; y += 4) {
        batch(x, y, z + l / 2 + 0.64, w * 0.65, 0.18, 1.32, 0x252333);
        batch(x, y + 1, z + l / 2 + 1.19, w * 0.65, 0.09, 0.1, 0x605564);
        for (let k = -3; k <= 3; k++)
          batch(x + k * w * 0.1, y + 0.5, z + l / 2 + 1.19, 0.075, 1, 0.09, 0x575769);
        if (y + 4 < height - 2)
          batch(
            x,
            y + 2,
            z + l / 2 + 0.74,
            0.29,
            Math.hypot(w * 0.44, 4),
            0.3,
            0x444359,
            0,
            unlit,
            0,
            Math.atan2(w * 0.44, 4),
          );
      }
      if (j % 3 === 0) batch(x + w * 0.26, height + 3, z, 2.6, 10, 2.6, 0x74483d);
    } else {
      building(x, z, w / 0.84, l / 0.84, height, 0);
      if (height > 65)
        for (let i = 1; i <= 3; i++) {
          const v = 1 - i * 0.18;
          batch(x, height + i * 6, z, w * v, 8, l * v, 0xffffff, 0, facades[2]);
          batch(x, height + i * 6 + 4, z, w * v + 0.2, 0.65, l * v + 0.2, 0x7cdeff);
        }
    }
    if (j % 4 === 0 && (brick || family > 1))
      sign(
        x,
        5,
        z + l / 2 + 0.7,
        0,
        w * 0.91,
        3,
        brick ? 'MERCANTILE' : ads[j % ads.length],
        '#171125',
        brick ? '#ffd783' : '#77e9ff',
      );
  }
  // Arch and radiating cable stays on the western approach.
  for (let s of [-1, 1])
    for (let i = 0; i < 40; i++) {
      const a = ((i + 0.5) * PI) / 40,
        x = -655 + 76 * cos(a),
        y = 57 * sin(a);
      batch(x, y, s * 16, 6.3, 1.25, 1.25, 0xedf6ff, 0, unlit, 0, atan2(57 * cos(a), -76 * sin(a)));
      if (i % 2 === 0) batch(x, y / 2, s * 16, 0.18, y, 0.18, 0x76c7ff);
    }
}
// Mesa Park is part of the road network. The access road joins the start straight before the grid.
function buildSpeedway() {
  const knots = [
    [-1740, 1320],
    [-1520, 1320],
    [-1240, 1320],
    [-1130, 1410],
    [-1170, 1530],
    [-1430, 1600],
    [-1490, 1680],
    [-1390, 1780],
    [-1190, 1760],
    [-1110, 1860],
    [-1180, 2020],
    [-1490, 2110],
    [-1950, 2110],
    [-2170, 2070],
    [-2230, 1980],
    [-2160, 1910],
    [-1860, 1920],
    [-1760, 1830],
    [-1830, 1710],
    [-2010, 1690],
    [-2160, 1770],
    [-2320, 1690],
    [-2310, 1460],
    [-2150, 1320],
    [-1920, 1320],
  ];
  const racingSpline = new T.CatmullRomCurve3(
    knots.map(([x, z]) => new V(x, 0, z)),
    true,
    'centripetal',
  );
  const pts = racingSpline.getSpacedPoints(300).map((v) => point(v.x, v.z));
  const path = roadStrip(pts, 10, 0, false);
  const junction = along(path, path.length - 210);
  const join = pts.reduce((best, p) => (dist(p, junction) < dist(best, junction) ? p : best));
  midRoad(
    curve(
      [
        [-870, 1070],
        [-1030, 1135],
        [-1290, 1155],
        [-1620, 1130],
        [-1820, 1180],
        [join.x, join.z],
      ],
      38,
    ),
    7,
  );
  for (let i = 1; i < pts.length; i++) {
    let d = (path.lengths[i - 1] + path.lengths[i]) / 2,
      len = path.lengths[i] - path.lengths[i - 1];
    for (let s of [-1, 1]) {
      let q = along(path, d, s * 12);
      batch(q.x, 0.063, q.z, 1.83, 0.11, len + 0.17, i % 2 ? 0xf4344e : 0xf7faff, -q.yaw);
      let line = along(path, d, s * 10.94);
      batch(line.x, 0.045, line.z, 0.18, 0.05, len + 0.1, 0xffffff, -q.yaw);
      let edge = along(path, d, s * 16.4);
      if (dist(edge, join) > 36) {
        batch(edge.x, 0.63, edge.z, 0.58, 1.26, len + 0.6, i % 6 < 3 ? 0xeae9dd : 0x153245, -q.yaw);
        batch(edge.x, 1.31, edge.z, 0.62, 0.13, len + 0.6, 0x55e8ea, -q.yaw);
      }
      if (i % 4 === 0 && dist(edge, join) > 36) {
        lampPost(edge.x, edge.z, 0, 0xdaf9ff, 11);
        if (i % 8 === 0) sign(edge.x, 3, edge.z, PI - q.yaw, 6, 1.65, 'MESA  /  GP', '#101526', '#cdff42');
      }
    }
  }
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 3; j++)
      batch(-1740 + j, 0.055, 1309.5 + i, 1, 0.045, 1, (i + j) % 2 ? 0x0f1421 : 0xfbfbfb);
  for (let j = 0; j < 12; j++) {
    const x = -1746 - j * 10,
      z = 1320 + (j % 2 ? 4 : -4);
    for (let s of [-1, 1]) batch(x, 0.062, z + s * 1.6, 5, 0.06, 0.13, 0xffffff);
    batch(x + 2.5, 0.062, z, 0.15, 0.06, 3.2, 0xffffff);
  }
  for (let side of [-1, 1]) batch(-1740, 5.4, 1320 + side * 15, 1.4, 11, 1.1, 0xb3bdc7);
  batch(-1740, 10, 1320, 2.4, 4.8, 32, 0x0d1a31);
  sign(-1741.24, 10, 1320, -PI / 2, 29, 4.65, 'MESA PARK   /   GRAND PRIX', '#101933', '#c9ff42');
  for (let k = -2; k <= 2; k++) batch(-1741.4, 7.2, 1320 + k * 1.7, 0.26, 0.56, 0.85, 0xf13a50);
  // Garage bays, glass timing suite, covered seating and spectators.
  for (let i = 0; i < 16; i++) {
    let x = -1840 + i * 14;
    batch(x, 5, 1286, 13.8, 10, 20, 0x424b67);
    batch(x, 3.7, 1296, 11.4, 7, 0.21, 0x121e34);
    batch(x, 8, 1296, 13.6, 0.65, 0.39, i % 2 ? 0xff444a : 0x60daff);
    batch(x, 13.4, 1288, 14, 6.8, 20, 0x86eaff, 0, facades[2]);
    batch(x, 17, 1289, 14, 0.7, 24, 0xdfebed);
    for (let j = 0; j < 9; j++) {
      batch(x, 1.1 + j * 1.16, 1344 + j * 1.8, 14, 2.4, 1.9, 0x485777);
      for (let k = -3; k <= 3; k++)
        batch(
          x + k * 1.85,
          2.65 + j * 1.16,
          1344 + j * 1.8,
          0.82,
          1.12,
          0.83,
          [0x1b2549, 0xac4b54, 0xf0b452, 0x4c74a7, 0x414866, 0x79a6bb, 0x152845][
            (j * 3 + i * 2 + k + 10) % 7
          ],
        );
    }
    batch(x, 10, 1360, 1, 20, 1, 0x9496ae);
    batch(x, 19, 1351, 14.1, 0.7, 23, 0xd8e1ec, 0, unlit, 0.14);
  }
  footprints.push([-1735, 1286, 224, 20], [-1735, 1351, 224, 20]);
  for (let k = 0; k < 3; k++)
    for (let s of [-1, 1]) {
      let p = along(path, 390 - k * 50, s * 15);
      sign(p.x, 2.87, p.z, PI - p.yaw, 3.8, 2.5, String(50 + k * 50), '#eeeeff', '#111224');
    }
  return path;
}
