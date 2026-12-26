'use strict';
// Profile coordinates are longitudinal distance, half width, shoulder height and hood height.
const bodies = {
  coupe: [
    [-2.22, 0.79, 0.47, 0.54],
    [-2, 0.95, 0.59, 0.68],
    [-1.47, 1, 0.77, 0.8],
    [-0.77, 0.92, 0.74, 0.79],
    [0.36, 0.92, 0.73, 0.8],
    [1.28, 1, 0.84, 0.86],
    [1.99, 0.961, 0.78, 0.84],
    [2.17, 0.877, 0.69, 0.78],
  ],
  wedge: [
    [-2.38, 0.82, 0.32, 0.4],
    [-1.97, 1.02, 0.55, 0.61],
    [-1.47, 1.045, 0.68, 0.7],
    [-0.69, 0.935, 0.63, 0.71],
    [0.37, 0.935, 0.61, 0.72],
    [1.41, 1.065, 0.78, 0.81],
    [2.24, 0.95, 0.72, 0.78],
  ],
  muscle: [
    [-2.41, 0.87, 0.65, 0.72],
    [-2.14, 1, 0.77, 0.82],
    [-1.39, 1, 0.82, 0.87],
    [-0.46, 0.965, 0.78, 0.86],
    [0.46, 0.965, 0.8, 0.85],
    [1.47, 1.04, 0.86, 0.94],
    [2.24, 0.95, 0.81, 0.88],
  ],
  fastback: [
    [-2.17, 0.76, 0.39, 0.52],
    [-1.61, 0.986, 0.68, 0.71],
    [-1.25, 0.984, 0.75, 0.77],
    [-0.51, 0.906, 0.72, 0.79],
    [0.66, 0.95, 0.77, 0.81],
    [1.34, 1.032, 0.82, 0.87],
    [1.91, 0.95, 0.74, 0.8],
    [2.13, 0.8, 0.57, 0.69],
  ],
  saloon: [
    [-2.31, 0.88, 0.62, 0.75],
    [-1.36, 0.98, 0.76, 0.81],
    [-0.7, 0.947, 0.76, 0.84],
    [1.34, 0.975, 0.82, 0.84],
    [2.2, 0.91, 0.73, 0.84],
  ],
  hatch: [
    [-2, 0.76, 0.48, 0.58],
    [-1.39, 0.88, 0.7, 0.8],
    [-0.8, 0.879, 0.73, 0.8],
    [1.27, 0.9, 0.78, 0.87],
    [1.91, 0.85, 0.75, 0.85],
  ],
  suv: [
    [-2.4, 0.88, 0.88, 1],
    [-1.44, 1.02, 0.99, 1.05],
    [1.38, 1.04, 1.04, 1.1],
    [2.29, 0.99, 0.98, 1.06],
  ],
  pickup: [
    [-2.6, 0.95, 0.92, 0.98],
    [-1.45, 1.06, 0.97, 1.05],
    [0.68, 1.05, 0.99, 1.08],
    [2.53, 1.03, 0.97, 1.05],
  ],
};
const roofs = {
  coupe: [-0.95, -0.25, 0.6, 1.57, 1.315],
  wedge: [-1.26, -0.21, 0.46, 1.3, 1.145],
  muscle: [-0.57, 0.04, 0.77, 1.68, 1.34],
  fastback: [-0.97, -0.25, 0.37, 1.75, 1.255],
  saloon: [-1.12, -0.37, 0.88, 1.64, 1.439],
  hatch: [-1.26, -0.48, 1.37, 1.83, 1.46],
  suv: [-1.28, -0.53, 1.64, 2.15, 1.81],
  pickup: [-1.21, -0.55, 0.5, 0.69, 1.84],
};
const paintEnv = canvasMap(512, 256, (g, w, h) => {
  let grad = g.createLinearGradient(0, 0, 0, h);
  ['#152047', '#81baff', '#243359', '#0a0c27', '#513569', '#07051b'].forEach((v, i) =>
    grad.addColorStop(i / 5, v),
  );
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) {
    g.fillStyle = pick(['#eb3593', '#80afff', '#cfe7ff', '#06122a']);
    g.fillRect(rand() * 512, 74 + rand() * 65, 1 + rand() * 8, rand() * 90);
  }
});
paintEnv.mapping = T.EquirectangularReflectionMapping;
const glass = new T.MeshPhongMaterial({
  color: 0x081229,
  specular: 0x849dff,
  shininess: 80,
  envMap: paintEnv,
  combine: T.MixOperation,
  reflectivity: 0.28,
  side: T.DoubleSide,
});
const tireGeo = new T.CylinderGeometry(1, 1, 1, 24),
  wheelFace = new T.CylinderGeometry(0.74, 0.74, 1.05, 24),
  discGeo = new T.CylinderGeometry(0.62, 0.62, 1.07, 24);
const bodyCache = new Map();
function skin(rows) {
  let pos = [],
    uv = [],
    ix = [],
    n = rows[0].length;
  rows.forEach((row, i) =>
    row.forEach(([x, y, z], j) => {
      pos.push(x, y, z);
      uv.push(j / n, i / rows.length);
      if (i && j) {
        let k = i * n + j;
        ix.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
      }
    }),
  );
  let g = new T.BufferGeometry();
  g.setIndex(ix);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// Keep each model's shell and glass together.
const editions = {
  'BMW M4 Competition': [1, 1, 0, 10],
  'BMW M5 CS': [1.035, 1.04, -0.068, 11],
  'Mercedes-AMG GT R': [0.97, 1, -0.13, 12],
  'Porsche 911 GT3': [0.976, 1.04, 0.035, 13],
};
const lensRing = new T.TorusGeometry(0.081, 0.018, 6, 18);
function modelTrim(obj, id, front, back, paint, tails, detail) {
  const [f, w, h] = front,
    [r, b, t] = back;
  const dark = 0x090e19,
    white = material(0xcbf7ff, false);
  if (detail) {
    for (const s of [-1, 1]) {
      // Mirrors on stalks, door handles, shut lines, side skirts and exhaust tips.
      box(obj, s * (b + 0.07), t + 0.04, f * 0.28, 0.16, 0.035, 0.05, dark);
      box(obj, s * (b + 0.17), t + 0.08, f * 0.28, 0.11, 0.13, 0.22, paint);
      box(obj, s * (b + 0.012), t - 0.06, 0.22, 0.025, 0.035, 0.17, 0xc9d3e6);
      for (const z of [-0.45, 0.48]) box(obj, s * (b + 0.008), t - 0.22, z, 0.012, 0.36, 0.016, dark);
      box(obj, s * (b - 0.02), 0.29, 0, 0.09, 0.09, 1.55, dark);
      box(obj, s * b * 0.52, 0.31, r + 0.09, 0.15, 0.1, 0.12, 0xaab4c8);
      box(obj, s * b * 0.52, 0.31, r + 0.155, 0.1, 0.06, 0.012, dark);
    }
    // Number plate, rear diffuser fins and a shark-fin antenna.
    box(obj, 0, t - 0.25, r + 0.075, 0.42, 0.13, 0.018, 0xf2f2e8);
    for (let k = -2; k <= 2; k++) box(obj, k * 0.17, 0.26, r + 0.02, 0.022, 0.13, 0.22, dark);
    box(obj, 0, t + 0.56, r * 0.3, 0.035, 0.11, 0.2, dark).rotation.x = -0.3;
  }
  const kind = [0, 1, 2, 3, 4, 4, 3, 1, 2, 0, 2, 3, 1, 1, 0, 4][id];
  for (let side of [-1, 1]) {
    const x = side * b * 0.64,
      y = t - 0.103;
    if (kind === 1) {
      for (let k of [-1, 1]) {
        let led = mesh(obj, lensRing, tails, x + k * 0.112, y, r + 0.071);
        if (id === 7) led.scale.setScalar(k === side ? 0.9 : 1.16);
        box(obj, x + k * 0.112, y, r + 0.06, 0.093, 0.027, 0.02, tails);
      }
    } else if (kind === 2) {
      for (let k of [-1, 1])
        box(obj, x, y + k * 0.049, r + 0.064, 0.45, 0.031, 0.026, tails).rotation.z = side * 0.11;
      box(obj, x + side * 0.21, y, r + 0.065, 0.042, 0.105, 0.031, tails);
    } else if (kind === 3) {
      for (let k = -1; k <= 1; k++)
        box(obj, x + k * 0.135, y, r + 0.065, 0.072, 0.159, 0.029, tails).rotation.z = -side * 0.23;
    } else if (kind === 4) {
      box(obj, side * b * 0.83, y - 0.075, r + 0.062, 0.087, 0.26, 0.038, tails);
      box(obj, side * b * 0.69, y + 0.047, r + 0.062, 0.31, 0.048, 0.035, tails);
    } else {
      box(obj, side * b * 0.74, y - 0.03, r + 0.068, 0.277, 0.083, 0.034, tails);
    }
    if (!detail) continue;
    const nose = side * w * 0.64;
    if (kind === 1) {
      for (let k of [-1, 1])
        mesh(obj, lensRing, white, nose + k * 0.1, h - 0.086, f - 0.059).scale.setScalar(0.83);
    } else {
      box(obj, nose, h - 0.08, f - 0.05, w * 0.49, 0.04, 0.034, white).rotation.z = side * (id % 3) * 0.105;
      box(obj, nose + side * w * 0.217, h - 0.121, f - 0.049, 0.037, 0.112, 0.032, white).rotation.z =
        side * 0.29;
    }
    if (id === 10 || id === 11) {
      box(obj, side * 0.145, 0.401, f - 0.039, 0.257, 0.197, 0.058, dark);
      for (let k = -2; k <= 2; k++)
        box(obj, side * 0.145 + k * 0.043, 0.395, f - 0.074, 0.013, 0.148, 0.022, 0x7189a5);
    }
    if (id === 5 || id === 6) {
      for (let z of [-0.57, 0.41])
        box(obj, side * 0.65, roofs[id === 5 ? 'suv' : 'pickup'][4] + 0.084, z, 0.081, 0.1, 0.12, dark);
      box(
        obj,
        side * 0.65,
        roofs[id === 5 ? 'suv' : 'pickup'][4] + 0.155,
        -0.08,
        0.071,
        0.064,
        1.25,
        0xaac0da,
      );
    }
    if ([8, 13, 14].includes(id)) {
      box(obj, side * 0.969, 0.51, 0.61, 0.045, 0.26, 0.57, dark).rotation.x = -0.22;
      box(obj, side * 0.98, 0.36, 0.63, 0.064, 0.043, 0.71, paint).rotation.x = -0.22;
      for (let j = 0; j < 4; j++)
        box(obj, side * 0.58, back[3] + 0.064, r - 0.12 - j * 0.084, 0.35, 0.028, 0.041, dark);
    }
    if (id === 3 || id === 11 || id === 12 || id === 14)
      box(obj, side * b * 0.49, 0.221, r + 0.1, 0.132, 0.09, 0.1, 0x636981);
  }
  if (kind === 0 || id === 2) box(obj, 0, t - 0.092, r + 0.071, b * 1.61, 0.031, 0.021, tails);
  if (detail && [3, 7, 11, 13, 15].includes(id)) {
    box(obj, 0, back[3] + 0.076, r - 0.053, b * 1.94, 0.061, 0.16, paint).rotation.x = -0.23;
  }
}
function bodyMesh(shape, variant, roof) {
  const key = shape + variant;
  if (bodyCache.has(key)) return bodyCache.get(key);
  let rows = bodies[shape].map(([z, w, h, t]) => [
    [-0.88 * w, 0.17, z],
    [-w, 0.33, z],
    [-w, h - 0.08, z],
    [-w * 0.93, h, z],
    [-w * 0.66, t, z],
    [0, t + 0.021, z],
    [w * 0.66, t, z],
    [w * 0.93, h, z],
    [w, h - 0.08, z],
    [w, 0.33, z],
    [0.88 * w, 0.17, z],
  ]);
  let [a, b, c, d, H] = roof,
    base = H > 1.7 ? 1 : 0.748;
  let canopy = (z, w, y) => [
    [-w, y - 0.046, z],
    [-w * 0.88, y, z],
    [0, y + 0.024, z],
    [w * 0.88, y, z],
    [w, y - 0.046, z],
  ];
  let top = [
    canopy(a, 0.83, base),
    canopy(b, 0.686, H - 0.025),
    canopy((b + c) / 2, 0.712, H),
    canopy(c, 0.688, H - 0.025),
    canopy(d, 0.86, base + 0.025),
  ];
  let sides = [-1, 1].map((s) =>
    skin([
      [
        [s * 0.83, base - 0.044, a],
        [s * 0.69, H - 0.071, b],
        [s * 0.69, H - 0.071, c],
        [s * 0.86, base - 0.02, d],
      ],
      [
        [s * 0.845, base - 0.12, a],
        [s * 0.862, base, b],
        [s * 0.869, base, c],
        [s * 0.87, base - 0.11, d],
      ],
    ]),
  );
  let end = (row) => skin([row, row.map(([x, y, z]) => [x * 0.9, 0.17, z])]);
  let geo = {
    hull: skin(rows),
    nose: end(rows[0]),
    rear: end(rows.at(-1)),
    roof: skin(top.slice(1, 4)),
    glass: [skin(top.slice(0, 2)), skin(top.slice(-2)), ...sides],
  };
  bodyCache.set(key, geo);
  return geo;
}
function beam(parent, a, b, width, color) {
  let start = new V(...a),
    end = new V(...b),
    mid = start.clone().lerp(end, 0.5),
    obj = box(parent, mid.x, mid.y, mid.z, width, start.distanceTo(end), width, color);
  obj.quaternion.setFromUnitVectors(new V(0, 1, 0), end.sub(start).normalize());
  return obj;
}
const asphaltShadow = new T.MeshBasicMaterial({
  map: softDot,
  color: 0x000008,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
});
const archGeo = new T.TorusGeometry(1, 0.09, 6, 18, PI),
  lipGeo = new T.TorusGeometry(0.73, 0.055, 6, 28);
// Wheel arches, rim lips, calipers, hood stripes, intakes and a full-width tail bar.
function dressCar(obj, c, { lines, f, r, fz, rz, radius, heavy, bw, height, tails }) {
  for (let side of [-1, 1]) {
    for (let z of [fz, rz]) {
      const x = side * (heavy ? 0.974 : 0.923);
      const arch = mesh(obj, archGeo, material(0x070912), x + side * 0.06, radius, z);
      arch.rotation.y = PI / 2;
      arch.scale.setScalar(radius * 1.12);
      const lip = mesh(obj, lipGeo, material(0xe4efff), x + side * 0.15, radius, z);
      lip.rotation.y = PI / 2;
      lip.scale.setScalar(radius);
      box(obj, x + side * 0.12, radius + 0.1, z + 0.13, 0.04, 0.16, 0.09, 0xff2b4f);
    }
    for (let i = 0; i < 3; i++) box(obj, side * 1.0, 0.45 + i * 0.065, rz - 0.62, 0.03, 0.022, 0.3, 0x070912);
  }
  box(obj, 0, 0.21, f - 0.09, 0.9, 0.07, 0.04, 0x39425f);
}
// Only the detailed player model gets its own deformable panels. Traffic reuses each shell.
const crackInk = new T.LineBasicMaterial({ color: 0xcbecfa, transparent: true, opacity: 0.82 });
function crackedGlass(parent, k, d, h, base) {
  const points = [];
  const at = (x, t) =>
    new V(x, mix(h - 0.025, base + 0.025, t) + 0.036 - 0.027 * abs(x), mix(k, d, t) + 0.018);
  const r = seedRand(9294);
  for (let i = 0; i < 11; i++) {
    let a = (i * TAU) / 11,
      u = 0.18,
      t = 0.51;
    for (let j = 0; j < 4; j++) {
      let x = clamp(u + cos(a) * (0.034 + r() * 0.089) + 0.03 * (r() - 0.5), -0.52, 0.58),
        s = clamp(t + sin(a) * 0.102 + 0.032 * (r() - 0.5), 0.07, 0.93);
      points.push(at(u, t), at(x, s));
      u = x;
      t = s;
    }
  }
  let lines = new T.LineSegments(new T.BufferGeometry().setFromPoints(points), crackInk);
  parent.add(lines);
  lines.visible = false;
  return lines;
}
function dent(data, damage) {
  let step = floor(damage / 8);
  if (step === data.dent) return;
  data.dent = step;
  data.cracks.visible = damage >= 48;
  const intensity = clamp((step - 1) / 10, 0, 1);
  for (let [panel, original] of data.panels) {
    const pos = panel.attributes.position,
      base = original.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base.getX(i),
        y = base.getY(i),
        z = base.getZ(i);
      const force = clamp((abs(z) - 1.15) * 1.25, 0, 1) * intensity * clamp((y - 0.16) * 2, 0, 1);
      const fold = sin(12 * x + 6 * y + 2 * z);
      pos.setXYZ(
        i,
        x * (1 - 0.083 * force),
        y + fold * 0.098 * force,
        z - Math.sign(z) * (0.096 + 0.074 * fold) * force,
      );
    }
    pos.needsUpdate = true;
    panel.computeVertexNormals();
  }
}
const tailPipeGeo = new T.CylinderGeometry(0.069, 0.069, 0.15, 16);
function vehicle(c, detail = true) {
  let obj = new T.Group(),
    s = c.shape,
    [lengthScale, widthScale, rise, id] =
      Object.hasOwn(editions, c.name) && roster.some((row) => row[0] === c.name && row[1] === s)
        ? editions[c.name]
        : [1, 1, 0, 0],
    roof = roofs[s].map((v, i) => (i === 4 ? v + rise : v)),
    geo = bodyMesh(s, id, roof),
    lines = bodies[s],
    front = lines[0],
    back = lines.at(-1),
    f = front[0],
    r = back[0],
    wide = front[1],
    bw = back[1],
    height = back[2],
    low = s === 'wedge',
    heavy = s === 'suv' || s === 'pickup';
  let paint = new T.MeshPhongMaterial({
    color: c.color,
    side: T.DoubleSide,
    specular: 0xb9cffc,
    shininess: 65,
    envMap: paintEnv,
    combine: T.MixOperation,
    reflectivity: 0.19,
  });
  let trim = 0x080b18,
    metal = 0xa9bbd4;
  const panels = [];
  for (let part of [geo.hull, geo.nose, geo.rear, geo.roof]) {
    const instance = detail && part !== geo.roof ? part.clone() : part;
    mesh(obj, instance, paint);
    if (part !== instance) panels.push([instance, part]);
  }
  for (let window of geo.glass) mesh(obj, window, glass);
  let [a, b, k, d, h] = roof,
    base = heavy ? 1 : 0.75;
  const inside = box(obj, 0, 0.15, 0, 1.78, 0.115, r - f - 0.11, trim);
  let wheels = [],
    breakables = [],
    tails = new T.MeshBasicMaterial({ color: 0xfc143f }),
    tireRadius = heavy ? 0.431 : 0.359;
  paint.shininess = 140;
  paint.reflectivity = detail ? 0.31 : 0.14;
  paint.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
      float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
      gl_FragColor.rgb += rim * vec3(0.35, 0.65, 1.0) * 0.7;`,
    );
  };
  let rz = r * 0.647,
    fz = f * 0.626;
  for (let side of [-1, 1]) {
    if (detail) {
      beam(obj, [side * 0.834, base - 0.025, a], [side * 0.69, h - 0.066, b], 0.053, paint);
      beam(obj, [side * 0.697, h - 0.066, k], [side * 0.866, base, d], 0.096, paint);
      beam(obj, [side * 0.7, h - 0.066, mix(b, k, 0.68)], [side * 0.866, base, mix(b, k, 0.68)], 0.054, trim);
      breakables.push(box(obj, side * 0.991, base + 0.11, b - 0.17, 0.19, 0.082, 0.17, paint));
      box(obj, side * 0.937, 0.202, 0.04, 0.109, 0.116, 2.16, trim);
      box(obj, side * 0.947, 0.24, 0.02, 0.103, 0.02, 2.18, paint);
      box(obj, side * 0.954, base - 0.13, 0.31, 0.036, 0.037, 0.215, trim);
    }
    for (let z of [fz, rz]) {
      let wheel = new T.Group();
      wheel.position.set(side * (heavy ? 0.974 : 0.923), tireRadius, z);
      obj.add(wheel);
      wheels.push(wheel);
      for (let [g, color] of [
        [tireGeo, 0x090a12],
        [wheelFace, detail ? [metal, 0xf4b34b, 0x303a52, 0xecf9ff][c.rim] : 0x546275],
        [discGeo, 0x151527],
      ]) {
        if (!detail && g === discGeo) continue;
        let o = mesh(wheel, g, material(color));
        o.rotation.z = PI / 2;
        o.scale.set(tireRadius, 0.27, tireRadius);
      }
      if (detail) {
        let count = [5, 7, 4, 9][c.rim],
          color = [0xb9caed, 0xffba40, 0x535d78, 0xffffff][c.rim];
        for (let j = 0; j < count; j++) {
          let t = (TAU * j) / count;
          let o = box(
            wheel,
            side * 0.153,
            0.13 * cos(t),
            0.13 * sin(t),
            0.025,
            0.236,
            c.rim === 2 ? 0.082 : 0.038,
            color,
          );
          o.rotation.x = t + 0.09;
        }
        box(wheel, side * 0.158, 0, 0, 0.036, 0.09, 0.09, trim);
      }
    }
    let frontH = front[2] - 0.08;
    box(
      obj,
      side * wide * 0.66,
      frontH,
      f - 0.02,
      wide * 0.54,
      0.128,
      0.044,
      detail ? trim : 0xbdefff,
      false,
    );
    if (detail) {

      // Body-specific LEDs and exhaust hardware follow the installed engine.
      const lamps = heavy ? 2 : low ? 4 : 3;
      for (let n = 0; n < lamps; n++) {
        const x = side * wide * (0.47 + n * 0.38 / (lamps - 1));
        const led = box(obj, x, frontH + (low ? n * 0.012 : 0), f - 0.048,
          wide * 0.31 / lamps, heavy ? 0.079 : 0.045, 0.018, 0xdafaff, false);
        led.name = 'runningLED';
      }
      if (engines[c.e][4] > 1) {
        const count = engines[c.e][4] >= 8 ? 2 : 1;
        for (let n = 0; n < count; n++) {
          const x = side * (bw * 0.74 - n * 0.153);
          for (const inset of [false, true]) {
            const tip = mesh(obj, tailPipeGeo, material(inset ? 0x090b12 : 0xabb7cb),
              x, 0.213, r + (inset ? 0.175 : 0.1));
            tip.rotation.x = PI / 2;
            tip.scale.setScalar(inset ? 0.78 : 1);
            tip.scale.y = inset ? 0.08 : 1;
          }
        }
      }
      const glass = box(obj, side * 0.991, base + 0.11, b - 0.081, 0.15, 0.06, 0.009, 0x91aec9);
      glass.name = 'mirrorGlass';
      let flare = lamp(obj, side * bw * 0.6, height - 0.09, r + 0.1, 0xff0039, 0.93, 0.52);
      flare.name = 'brake';
    }
  }
  box(obj, 0, 0.277, f - 0.027, wide * 0.95, 0.15, 0.095, trim);
  box(obj, 0, 0.137, f - 0.015, wide * 1.91, 0.049, 0.16, trim);
  box(obj, 0, height - 0.102, r + 0.014, bw * 1.86, 0.165, 0.05, trim);
  modelTrim(obj, id, front, back, paint, tails, detail);
  box(obj, 0, 0.352, r + 0.063, 0.505, 0.164, 0.04, trim, false);
  if (detail) {
    let plate = mesh(
      obj,
      planeGeo,
      painted(c.tune?.plate || 'LUMA  81', 256, 80, '#c6d4f0', '#0a1328'),
      0,
      0.352,
      r + 0.086,
    );
    plate.scale.set(0.463, 0.13, 1);
  }
  if (detail) {
    box(obj, 0, 0.186, r + 0.045, bw * 1.12, 0.136, 0.115, trim);
    for (let j = -2; j <= 2; j++) box(obj, j * 0.163, 0.158, r + 0.13, 0.028, 0.157, 0.147, 0x30354c);
    if (s === 'pickup') box(obj, 0, 1.067, 1.56, 1.84, 0.03, 1.64, trim);
    if (c.spoiler) {
      let wing = c.spoiler === 2 ? 0.31 : 0.079;
      let y = back[3] + wing;
      for (let j of [-1, 1])
        breakables.push(box(obj, j * 0.59, y - wing * 0.52, r - 0.197, 0.067, wing + 0.048, 0.105, trim));
      breakables.push(box(obj, 0, y, r - 0.205, c.spoiler === 2 ? 2.08 : 1.81, 0.072, 0.277, trim));
      if (c.spoiler === 2)
        for (let j of [-1, 1]) breakables.push(box(obj, j * 1.027, y, r - 0.21, 0.032, 0.199, 0.32, paint));
    }
    dressCar(obj, c, { lines, f, r, fz, rz, radius: tireRadius, heavy, bw, height, tails });
    let shadow = mesh(obj, planeGeo, asphaltShadow, 0, 0.047, 0);
    shadow.rotation.x = -PI / 2;
    shadow.scale.set(5, 7, 1);
    shadow.layers.set(1);
    if (c.glow !== '#000000') {
      let pool = mesh(
        obj,
        planeGeo,
        new T.MeshBasicMaterial({
          map: softDot,
          color: c.glow,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
        0,
        0.057,
        0,
      );
      pool.rotation.x = -PI / 2;
      pool.scale.set(5.8, 7.7, 1);
      pool.layers.set(1);
    }
  }
  let chassis;
  if (detail) {
    chassis = new T.Group();
    for (let o of [...obj.children]) if (!wheels.includes(o) && o.material?.map !== softDot) chassis.add(o);
    obj.add(chassis);
    const kit = c.tune || {};
    if (kit.aero) {
      const lip = kit.aero === 2 ? 0xff5344 : 0x717788;
      breakables.push(box(chassis, 0, 0.15, f, wide * 2 + 0.25, 0.069, 0.4, trim));
      box(chassis, 0, 0.153, f - 0.2, wide * 2 + 0.25, 0.023, 0.022, lip);
      for (let side of [-1, 1]) {
        box(chassis, side * (wide + 0.086), 0.229, f, 0.052, 0.19, 0.38, trim);
        box(chassis, side * 1.008, 0.16, 0, 0.083, 0.049, rz - fz - tireRadius * 2, lip);
        for (let i of [0, 1])
          box(chassis, side * (0.22 + i * 0.21), 0.173, r - 0.08, 0.049, 0.204, 0.45, trim).rotation.x =
            -0.21;
        box(chassis, side * 0.72, 0.199, r + 0.023, 0.35, 0.034, 0.06, lip);
      }
    }
    if (kit.stripe)
      for (let i = 0; i < lines.length - 1; i++) {
        let [z1, , , y1] = lines[i],
          [z2, , , y2] = lines[i + 1];
        if (z2 <= a + 0.12 || z1 >= d - 0.12)
          for (let side of [-1, 1])
            beam(
              chassis,
              [side * 0.1, y1 + 0.043, z1],
              [side * 0.1, y2 + 0.043, z2],
              0.11,
              [0, 0xf8f7ef, 0x101526, 0xfe4932][kit.stripe],
            );
      }
    if (kit.wide)
      for (let side of [-1, 1])
        for (let z of [fz, rz]) {
          let arch = mesh(chassis, archGeo, paint, side * 1.023, tireRadius, z);
          arch.rotation.y = PI / 2;
          arch.scale.setScalar(tireRadius * 1.19);
        }
    if (kit.wrap)
      for (let side of [-1, 1])
        for (let j = 0; j < 3; j++) {
          let slash = box(
            chassis,
            0.961 * side,
            0.51,
            0.1 + j * 0.18,
            0.022,
            0.38,
            0.079,
            kit.wrap === 1 ? 0xeafdfa : 0xe41365,
            false,
          );
          slash.rotation.x = 0.7;
        }
  }
  obj.userData = {
    leds: chassis ? chassis.children.filter(o => o.name === 'runningLED') : [],
    glass: chassis ? chassis.children.filter(o => o.name === 'mirrorGlass') : [],
    config:c,
    // Rounded body hull, excluding mirrors, splitters and decorative trim.
    hull: [0, -f * lengthScale - 0.96, -r * lengthScale + 0.96],
    hullRadius: Math.max(...lines.map(row => row[1])) * widthScale * 0.95,
    chassis,
    panels,
    dent: 0,
    cracks: detail ? crackedGlass(chassis, k, d, h, base) : null,
    setup: c.tune || {},
    wheels,
    breakables,
    tails,
    paint,
    original: new T.Color(c.color),
    radius: tireRadius,
  };
  if (!detail) {
    for (const side of [-1,1]) {
      box(obj,side*.991,base+.11,b-.17,.19,.082,.17,paint);
      box(obj,side*.954,base-.13,.31,.036,.037,.215,trim);
      beam(obj,[side*.697,h-.066,mix(b,k,.68)],[side*.866,base,mix(b,k,.68)],.054,trim);
    }
    box(obj,0,.352,r+.087,.43,.113,.014,0xbcc5ce,false);
    compactVehicle(obj);
  }
  obj.scale.set(widthScale, 1, lengthScale);
  scene.add(obj);
  return obj;
}
function removeCar(car) {
  if (!car) return;
  car.userData.retired=true;
  car.userData.finish?.dispose();
  for(const m of car.userData.lenses||[])m.dispose();
  for(const o of car.userData.brakeGlow||[])o.material.dispose();
  for(const o of car.userData.shell?.children||[])if(o.isMesh)o.geometry.dispose();
  ext.recycleParts?.(car);
  car.removeFromParent();
  for (const [panel] of car.userData.panels) panel.dispose();
  car.userData.cracks?.geometry.dispose();
  if (!car.userData.chassis)
    for (let o of car.children)
      if (o.isMesh && o.userData.baked) {
        o.geometry.dispose();
        if (o.material.vertexColors) o.material.dispose();
      }
  car.userData.paint.dispose();
  car.userData.tails.dispose();
  car.traverse((o) => {
    if (o.isMesh && o.material.map === softDot && o.material !== asphaltShadow) o.material.dispose();
  });
}
function pose(car, p, dt) {
  car.position.set(p.x, (p.y || 0) + 0.012 + (p.kick?.lift || 0), p.z);
  car.rotation.order = 'YXZ';
  car.rotation.set((p.pitch || 0) + (p.squat || 0), -p.yaw, (p.roll || 0)+(p.kick?.bank || 0));
  let data = car.userData;
  if (data.chassis || data.shell) {
    if(!data.shell)dent(data, p.damage || 0);
    else if(data.cracks)data.cracks.visible=(p.damage||0)>=48;
    for (const led of data.leds) led.visible = !profile.lightsOff && (p.damage||0) < 85;
    for (let i = 0; i < data.glass.length; i++) data.glass[i].visible = p.damage < 36 + i * 19;
    let kit = data.setup;
    const body=data.shell||data.chassis;
    if(data.shell){
      if(data.finish)data.finish.color.copy(data.original).multiplyScalar(1-.003*(p.damage||0));
      data.lenses[0].color.set(p.brake?0xff3447:profile.lightsOff?0x460719:0xe21435)
        .multiplyScalar(p.brake?2.25:1);
    }
    body.rotation.x = clamp(p.load||0,-.045,.045);
    body.position.y =
      (p.spring||0) -(kit.springs || 0) * 0.016 + sin(worldTime * 13) * min(0.012, abs(p.v || 0) * 0.00024);
    for (let wheel of data.wheels) {
      let front = wheel.position.z < 0,
        sgn = Math.sign(wheel.position.x);
      wheel.rotation.order = 'YZX';
      wheel.rotation.y = front ? -(p.steer || 0) * 0.43 + (p.drift || 0) * 0.58 : 0;
      wheel.rotation.z = ((kit.camber || 0) * sgn * PI) / 180;
      const radius=wheel.userData.radius||data.radius;
      wheel.position.y = (wheel.userData.restY??radius) - wheel.position.x*(p.roll||0)
        + (data.shell?wheel.position.z*(p.squat||0):0);
      const spin = !front && (p.boost || abs(p.drift) > 0.13) ? 1.36 : 1;
      if(p.burnout && (kit.drive===2||front===(kit.drive===3)))wheel.rotation.x-=dt*44;
      wheel.rotation.x -= ((p.v || 0) * spin * dt) / radius;
    }
  }
  if(data.chassis)ext.motorParts?.(car,p,dt);
  if (p.destroyed) {
    car.rotation.x-=.043;
    car.rotation.z+=.045;
  }
  if (data.brakeGlow) for (const glow of data.brakeGlow) glow.material.opacity=p.brake ? .52 : profile.lightsOff ? 0 : .19;
  data.tails.color.set(p.destroyed ? (sin(worldTime*7)>0 ? 0xffa31a : 0x471b08) :
    p.brake ? 0xff6677 : 0xe90631);
  if (p.damage>=55 && p!==player && car.visible && state==='drive' &&
      worldTime>=(p.nextSmoke||0) && dist(p,player)<70) {
    p.nextSmoke=worldTime+(p.destroyed ? .13 : .32);
    puff(p.x+1.5*sin(p.yaw),(p.y||0)+.95,p.z-1.5*cos(p.yaw),
      p.destroyed?0x41434a:0xa6a7aa,.83,1.35,'smoke',.38,1.65,0);
  }
  for (let i = 0; i < data.breakables.length; i++)
    data.breakables[i].visible = (p.damage || 0) < (i < 2 ? 36 + i * 19 : 72);
  data.paint.color.copy(data.original).multiplyScalar(1 - (p.damage || 0) * 0.0085);
}

// Bake static NPC components together. Paint and tail lights remain independently tintable.
function compactVehicle(obj) {
  const d = obj.userData,
    rows = new Map();
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (!m.isMesh) return;
    const material = m.material;
    let key =
      material === d.paint ? 'paint' : material === d.tails ? 'tails' : material === glass ? 'glass' : 'trim';
    if (!rows.has(key)) rows.set(key, { v: [], n: [], color: [], material });
    let row = rows.get(key),
      g = m.geometry,
      att = g.attributes;
    const v = new V(),
      norm = new T.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < (g.index ? g.index.count : att.position.count); i++) {
      let j = g.index ? g.index.getX(i) : i;
      v.fromBufferAttribute(att.position, j).applyMatrix4(m.matrixWorld).toArray(row.v, row.v.length);
      v.fromBufferAttribute(att.normal, j).applyNormalMatrix(norm).toArray(row.n, row.n.length);
      if (key === 'trim') material.color.toArray(row.color, row.color.length);
    }
  });
  obj.clear();
  d.wheels = [];
  d.breakables = [];
  for (let [key, row] of rows) {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(row.v, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(row.n, 3));
    if (key === 'trim') {
      g.setAttribute('color', new T.Float32BufferAttribute(row.color, 3));
      row.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    }
    let part = mesh(obj, g, row.material);
    part.userData.baked = true;
    part.layers.set(1);
  }
}
