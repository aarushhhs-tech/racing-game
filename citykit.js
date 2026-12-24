'use strict';
// Kenney CC0 architecture, instanced per model and per 420 m cell so off-screen blocks are culled.
const kitQueue = new Map();
const kitNames = (prefix) => Object.keys(window.KIT).filter((n) => n.startsWith(prefix));
function kitPlace(name, x, z, w, h, l, turn, tint, base = 0.2, local = false) {
  const key = name + '|' + round(x / 420) + '|' + round(z / 420);
  if (!kitQueue.has(key)) kitQueue.set(key, []);
  const scale = new T.Matrix4().makeScale(w,h,l), spin = new T.Matrix4().makeRotationY(turn * PI/2);
  const m = local ? spin.multiply(scale) : scale.multiply(spin);
  kitQueue.get(key).push([m.setPosition(x, base, z), new T.Color(tint)]);
}
// style: 0 downtown, 1 neon, 2 industrial, 3 and 4 suburb. Returns false without the kit.
function kitLot(x, z, w, l, h, style) {
  if (!window.KIT) return false;
  const v = abs(round(x * 7 + z * 13));
  let list, tint = [0xbfd4ff, 0xff9ad5, 0xffc27a, 0xffe2bc, 0xd5ecff][style];
  if (style === 2) list = kitNames('i:building');
  else if (style >= 3 && h < 34) {
    list = kitNames('s:building');
    h = min(h, min(w, l) * 0.75);
    kitPlace('s:tree-' + (v % 2 ? 'large' : 'small'), x + w * 0.58, z + l * 0.58, 4, v % 2 ? 9 : 6, 4, 0, 0xffffff);
  } else list = kitNames(h > 30 ? 'c:building-skyscraper' : 'c:building-').filter((n) => h > 30 || !n.includes('sky'));
  registerSolid(x,h/2,z,w,h,l,0);
  kitPlace(list[v % list.length], x, z, w, h, l, v % 4, tint);
  return true;
}
function flushKit() {
  if (!window.KIT) return;
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const solid = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x0b0e1c }),
    glass = new T.MeshBasicMaterial({ color: 0xd6b070 }),
    cool = new T.MeshBasicMaterial({ color: 0x5aa4c8 }),
    geos = {};
  for (const [key, items] of kitQueue) {
    const [name, cx] = key.split('|'), source = KIT[name];
    if (!geos[name]) {
      const make = (data) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(bytes(data).buffer), 3));
        return g;
      };
      const body = make(source.p), windows = make(source.w);
      body.setAttribute('color', new T.BufferAttribute(bytes(source.c), 3, true));
      body.computeVertexNormals();
      if (source.uv) {
        body.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes(source.uv).buffer),2));
        const map=new T.TextureLoader().load(source.map);
        map.flipY=false;
        map.colorSpace=T.SRGBColorSpace;
        map.wrapS=map.wrapT=T.RepeatWrapping;
        body.userData.leaf=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:0.28});
      }
      geos[name] = [body, windows];
    }
    geos[name].forEach((geo, part) => {
      if (!geo.attributes.position.count) return;
      const inst = new T.InstancedMesh(geo, part ? (+cx % 2 ? cool : glass) : (geo.userData.leaf || solid), items.length);
      items.forEach(([m, c], i) => {
        inst.setMatrixAt(i, m);
        if (!part) inst.setColorAt(i, c);
      });
      inst.computeBoundingSphere();
      scene.add(inst);
      blocks.push(inst);
    });
  }
  kitQueue.clear();
}
