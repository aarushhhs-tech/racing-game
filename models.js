'use strict';
// Real car models. Each loads only when first needed; the old body stays until then, or if loading fails.
const carModels = { 'Brava CS': 'm5', 'Brava 3': 'm4', 'Rhein R': 'amg', 'Furia LX': 'porsche', police: 'police' };
const modelCache = {};
{
  const room = new T.Scene();
  room.background = new T.Color(0x333a66);
  for (const [x, y, z, c] of [[0, 8, 0, 0xffffff], [-9, 2, 0, 0x55ddff], [9, 2, 0, 0xff55aa]])
    mesh(room, cubeGeo, new T.MeshBasicMaterial({ color: c }), x, y, z).scale.set(6, 1, 6);
  const reflections = new T.PMREMGenerator(renderer);
  scene.environment = reflections.fromScene(room, 0.03).texture;
  reflections.dispose();
  for (const panel of room.children) panel.material.dispose();
}
function loadModel(id) {
  return (modelCache[id] ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'models/' + id + '.js?v=18.1';
    s.onload = () => {
      try {
      const bytes = Uint8Array.from(atob(APEX_MODELS[id]), (c) => c.charCodeAt(0));
      new GLTFLoader().parse(bytes.buffer, '', (g) => ok(g.scene), fail);
      } catch (error) { fail(error); }
    };
    s.onerror = fail;
    document.head.append(s);
  }));
}
// Fit a model to the old car's footprint, facing -z, then rebuild four spinning wheels.
function fitModel(car, source, id, old) {
  const data = car.userData,

    model = source.clone(true),
    holder = new T.Group();
  holder.add(model);
  const bounds = () => (holder.updateMatrixWorld(true), new T.Box3().setFromObject(holder, true));
  let size = bounds().getSize(new V());
  if (size.x > size.z) model.rotation.y = PI / 2;
  model.rotation.y += PI; // checked by rendering
  size = bounds().getSize(new V());
  holder.scale.setScalar(4.5 / size.z);
  const fit = bounds(), mid = fit.getCenter(new V());
  holder.position.set(-mid.x, -fit.min.y, -mid.z);
  holder.updateMatrixWorld(true);
  const parts = [[], [], [], []];
  holder.traverse((o) => {
    if (!o.isMesh) return;
    let names = '';
    for (let n = o; n !== holder; n = n.parent) names += n.name + ' ';
    if (!/wheel|tyre|tire|rim/i.test(names) || /steering|caliper|arch/i.test(names)) return;
    const b = new T.Box3().setFromObject(o, true), c = b.getCenter(new V()), d = b.getSize(new V());
    if (d.z < 1.1 && d.y < 1.1 && abs(c.x) > 0.4) parts[(c.x > 0) + 2 * (c.z > 0)].push(o);
  });
  for (const child of old) if (child.material?.map !== softDot || child.position.y > 0.2) child.visible = false;
  car.add(holder);
  if (parts.every((p) => p.length)) {
    data.wheels.splice(0, data.wheels.length);
    for (const group of parts) {
      const b = new T.Box3();
      group.forEach((o) => b.expandByObject(o, true));
      const pivot = new T.Group();
      b.getCenter(pivot.position);
      car.add(pivot);
      car.updateMatrixWorld(true);
      group.forEach((o) => pivot.attach(o));
      data.radius = (b.max.y - b.min.y) / 2;
      data.wheels.push(pivot);
    }
  }
  data.leds = [];
  data.glass = [];
  for (const x of [-0.6, 0.6]) box(car, x, 0.78, 2.26, 0.34, 0.07, 0.03, data.tails);
}
const shapeVehicle = vehicle;
vehicle = function (c, detail = true) {
  const car = shapeVehicle(c, detail), id = carModels[c.name];
  const originalBody = car.children.slice();
  if (id && (detail || id === "police"))
    loadModel(id).then((source) => {
      // Attach while the car is level at the origin so wheel maths is in car space.
      const at = car.position.clone(), turn = car.rotation.clone(), parent = car.parent;
      parent?.remove(car);
      car.position.set(0, 0, 0);
      car.rotation.set(0, 0, 0);
      try { fitModel(car, source, id, originalBody); } finally {
      car.position.copy(at);
      car.rotation.copy(turn);
      parent?.add(car);
      }
    }).catch((e) => console.warn('Model not loaded', id, e));
  return car;
};
