'use strict';
const rivalPool = rivalStyles.map((s, i) =>
  vehicle({ ...profile.garage[[1, 2, 3][i]], color: s.color }, false),
);
for (let carObj of rivalPool) scene.remove(carObj);
const chasePool = [0, 1, 2, 3].map((model,i) => {
  const c = vehicle({ ...profile.garage[model], name: 'police', color: i%2 ? '#334262' : '#171f34' }, false);
  box(c, 0, 1.423, 0, 1.08, 0.095, 0.24, 0x111326);
  for (let s of [-1, 1]) {
    box(c, s * 0.29, 1.52, 0, 0.56, 0.1, 0.21, s === 1 ? 0x267fff : 0xff1545, false);
    lamp(c, s * 0.32, 1.59, 0, s === 1 ? 0x126aff : 0xff0831, 2.6).name = s === 1 ? 'blue' : 'red';
  }
  c.visible = false;
  return c;
});
const raceGate = new T.Group();
scene.add(raceGate);
raceGate.visible = false;
for (let s of [-1, 1]) {
  box(raceGate, 6.15 * s, 2.6, 0, 0.22, 5.2, 0.24, 0x8fff5a, false);
  box(raceGate, 6.43 * s, 1.82, 0, 0.1, 3.6, 0.18, 0x43ffff, false);
  lamp(raceGate, 6.15 * s, 2.8, 0, 0x75ff73, 4);
  for (let k = 0; k < 3; k++) {
    let arrow = box(raceGate, 5.63 * s, 1.28 + k * 0.84, 0, 0.87, 0.21, 0.13, 0xeaffab, false);
    arrow.rotation.z = -s * 0.6;
  }
}
box(raceGate, 0, 0.096, 0, 12, 0.035, 0.52, 0xaaff53, false);
const gateTitle = mesh(raceGate, planeGeo, painted('CHECKPOINT', 512, 112, '#101829', '#bcff43'), 0, 5, 0);
gateTitle.scale.set(7.5, 1.38, 1);
const ringGeometry = new T.RingGeometry(6.6, 6.88, 48);
function marker(p, name, color, id) {
  let group = new T.Group();
  scene.add(group);
  group.position.set(p.x, p.y + 0.09, p.z);
  let sign = mesh(group, planeGeo, painted(name, 512, 128, '#0e1126', color), 0, 5.2, 0);
  sign.scale.set(8.3, 2.08, 1);
  let ring = mesh(group, ringGeometry, material(color, false));
  ring.rotation.x = -PI / 2;
  for (let s of [-1, 1]) {
    let bar = box(group, s * 6.7, 1.4, 0, 0.14, 2.8, 0.14, color, false);
    lamp(group, s * 6.7, 2.5, 0, color, 2.8);
  }
  markers.push({ group, sign, id, p });
}
marker(home, 'GARAGE', '#bdfc44', -1);
marker(workshop, 'PARTS', '#66ffff', -2);
for (let e of events) marker(e.start, e.name.toUpperCase(), e.boss ? '#ff7661' : '#29efff', e.id);
function setGPSMarker() {
  for (let m of markers) {
    m.group.visible = state !== 'home' && !isShowroom() && !race && dist(driverPos(), m.p) < 185;
    if (m.group.visible) {
      m.sign.visible = dist(driverPos(), m.p) > 13;
      m.sign.quaternion.copy(cam.quaternion);
      m.sign.position.y = 5.1 + sin(clock * 2) * 0.22;
    }
  }
}
function makeHuman() {
  let g = new T.Group();
  scene.add(g);
  box(g, 0, 1.17, 0, 0.53, 0.72, 0.32, 0xdeff46);
  box(g, 0, 1.705, 0, 0.34, 0.39, 0.37, 0x111323);
  box(g, 0, 1.72, -0.17, 0.32, 0.12, 0.05, 0x66ffff, false);
  box(g, 0, 1.26, 0.19, 0.33, 0.43, 0.16, 0x161526);
  for (let k of [-1, 1]) {
    box(g, k * 0.126, 0.43, 0, 0.197, 0.86, 0.24, 0x161624);
    box(g, k * 0.324, 1.12, 0, 0.149, 0.71, 0.23, 0x201f3a);
  }
  g.visible = false;
  return g;
}
driver = makeHuman();
function lightPhase(ix, iz) {
  return (worldTime + 5 * ix + 7 * iz + 220) % 44;
}
function lightState(ix, iz, axis) {
  let t = lightPhase(ix, iz) - axis * 16;
  return t < 0 || t >= 12 ? 0 : t < 10 ? 2 : 1;
}
function initLife() {
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      let x = i * 140,
        z = j * 140;
      const crossingsHere = [];
      for (let axis = 0; axis < 2; axis++)
        for (let s of [-1, 1]) {
          // Look upstream along the actual approach, including curved blocks.
          const di = axis ? -s : 0,
            dj = axis ? 0 : s;
          if (abs(i + di) > 3 || abs(j + dj) > 3) continue;
          let points = coreLink(!!axis, x + min(di, 0) * 140, z + min(dj, 0) * 140);
          if (di + dj < 0) points.reverse();
          const path = pathLen(points);
          // Follow the lane tangent so paint and stop lines match skew intersections.
          const span = surface(along(path, 22)).e.width - 0.8;
          for (let n = -Math.floor(span / 1.55); n <= Math.floor(span / 1.55); n++) {
            const paint = along(path, crossingCenter, n * 1.55);
            batch(paint.x, 0.048, paint.z, 0.72, 0.024, 2.2, 0x898da1, -paint.yaw);
          }
          crossingsHere.push({ ...along(path, crossingCenter), reach: span + 1.8 });
          const bar = along(path, stopLine, -span * 0.52);
          batch(bar.x, 0.053, bar.z, span, 0.018, 0.3, 0xbbc1ce, -bar.yaw);
          let post, head, dir;
          for (let setback of [21, 23, 25, 27, 29, 31, 33, 35]) {
            const at = along(path, setback),
              q = surface(at);
            for (let sign of [-1, 1]) {
              const p = along(path, setback, sign * (q.e.width + 1));
              if (
                !vacantCurb(p.x, p.z) ||
                signals.some((a) => dist(a.post, p) < 1.4) ||
                roadLights.some((a) => dist(a, p) < 1)
              )
                continue;
              post = p;
              head = along(path, setback, -min(6, q.e.width * 0.56));
              dir = at.yaw;
              break;
            }
            if (post) break;
          }
          if (!post) continue;
          const length = dist(post, head);
          post.fixture = startPost(post.x,post.y || 0,post.z);
          batch(post.x, 0.42, post.z, 0.4, 0.84, 0.4, 0x28324b);
          batch(post.x, 3.6, post.z, 0.18, 7.2, 0.18, 0x576582);
          batch((head.x + post.x) / 2, 7.14, (head.z + post.z) / 2, length + 0.2, 0.23, 0.23, 0x67748e, -dir);
          batch(head.x, 6.14, head.z, 0.88, 2.04, 0.52, 0x101322, -dir);
          assemblingPost = null;
          const dx = sin(dir),
            dz = -cos(dir);
          signals.push({ x: head.x + 0.29 * dx, z: head.z + 0.29 * dz, i, j, s, axis, post, dx, dz });
        }
      for (let k = 0; k < 15; k++)
        citizens.push({
          x,
          z,
          i,
          j,
          axis: k % 2,
          crossing: k < 8 ? crossingsHere[k % crossingsHere.length] : null,
          k,
          phase: rand() * TAU,
          coat: pick([0xff4588, 0xc7e6ff, 0x00d4ff, 0xffb528, 0x5f57ff, 0xd4f8a1]),
        });
    }
  for (let e of events) {
    if (e.d >= 3) continue;
    for (let s of [-1, 1])
      for (let j = 0; j < 10; j++) {
        let p = along(e.route, 17 + j * 1.45, s * (e.d === 1 ? 5.3 : 10.12));
        citizens.push({ ...p, fan: true, phase: rand() * TAU, coat: pick(neon) });
        if (j % 4 === 0) {
          startPost(p.x,0,p.z);
          batch(p.x, 2.9, p.z, 0.09, 5.8, 0.09, 0xbcb7d2);
          batch(p.x, 4.4, p.z, 0.78, 2.5, 0.11, s > 0 ? 0xfa176e : 0x00f3f5, -p.yaw);
          assemblingPost = null;
        }
      }
  }
  for (let i = -2; i <= 2; i++) {
    for (let z of [-365, -193, 75, 223]) {
      let p = { x: i * 140 - 9.66, z, y: 0, yaw: 0 };
      if (dist(home, p) < 50 || surface(p).edge > 0) continue;
      let o = vehicle(
        { ...profile.garage[0], trafficVariant: pick([0,1,2,3]), color: pick(['#7967df', '#f8d060', '#527db1', '#cc4747']) },
        false,
      );
      pose(o, p, 0);
      o.visible = false;
      worldCars.push({ ...p, car: o });
    }
  }
  for (let axis = 0; axis < 2; axis++)
    for (let i = -3; i <= 3; i++)
      for (let dir of [-1, 1]) {
        let points = [],
          crossings = [0];
        for (let k = -3; k < 3; k++) {
          const chunk = coreLink(!!axis, 140 * (axis ? k : i), 140 * (axis ? i : k));
          points.push(...chunk.slice(points.length ? 1 : 0));
          crossings.push(crossings.at(-1) + pathLen(chunk).length);
        }
        if ((axis && dir < 0) || (!axis && dir > 0)) {
          points.reverse();
          const length = crossings.at(-1);
          crossings = crossings.reverse().map((s) => length - s);
        }
        const path = pathLen(points);
        for (let slot = 0; slot < 4; slot++) {
          let a = {
            path,
            axis,
            i,
            dir,
            crossings,
            s: (slot * path.length) / 4 + rand() * 143,
            lane: i === -3 ? 4 : 7.12,
            cruise: 11 + rand() * 6,
            v: 0,
          };
          moveTraffic(a);
          traffic.push(a);
        }
      }
  for (let j = 0; j < 42; j++) {
    let a = {
      path: j % 2 ? loopPath : reverseLoop,
      s: (j * loopPath.length) / 42,
      lane: j % 4 < 2 ? 5.2 : 10.7,
      v: j % 4 < 2 ? 28 : 23,
      express: true,
    };
    a.cruise = a.v;
    moveTraffic(a);
    traffic.push(a);
  }
  for (let j = 0; j < 26; j++) {
    let a = {
      path: j % 2 ? loopPath : reverseLoop,
      s: (loopPath.length * (j + 0.4)) / 26,
      lane: j % 4 < 2 ? 4 : 9,
      v: 22,
      cruise: 22 + (j % 7),
      extra: true,
      express: true,
    };
    moveTraffic(a);
    traffic.push(a);
  }
  flushWorld();
}
const reverseLoop = reversePath(loopPath);
function moveTraffic(a) {
  let p = along(a.path, a.s, a.lane);
  Object.assign(a, p);
}
function intersectsCourse(a) {
  if (abs(a.x - player.x) + abs(a.z - player.z) > 250) return false;
  if (!race || race.e.type === 'Highway') return false;
  if (a.express) return race.e.d === 4 && dist(a, player) < 48;
  let path = race.e.route;
  if (race.e.d === 4) return dist(a, player) < 48;
  for (let k = 1; k < path.points.length; k++)
    if (closest(a, path.points[k - 1], path.points[k]).d < 19) return true;
  return false;
}
// Decode once per model. The existing pool owns AI, impacts, lights and damage state.
const fleetParts = (window.trafficKit || []).map(parts => parts.map(([vertices, colors]) => {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(bytes(vertices).buffer),3));
  g.setAttribute('color', new T.BufferAttribute(bytes(colors),3,true));
  g.computeVertexNormals();
  return g;
}));
const fleetTrim = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function fleetBody(c,variant) {
  if (fleetParts[variant]) {
    c.clear();
    c.userData.variant = variant;
    fleetParts[variant].forEach((geo,j) => {
      const part = mesh(c,geo,j ? c.userData.paint : fleetTrim);
      part.layers.set(1);
    });
    for (const side of [-1,1]) box(c,side*.70,.48,2.18,.28,.13,.035,c.userData.tails);
  }
}
const trafficModels = Array.from({ length: 20 }, (_, i) => {
  const c = vehicle(
    {
      ...profile.garage[i%4], trafficVariant: i%7===0 ? 4 : i%4,
      color: ['#ffb315', '#8c9db8', '#ef476e', '#5a78eb', '#8ad4cb', '#cfcbce', '#50475d'][i % 7],
    },
    false,
  );
  if (c.userData.variant==null) fleetBody(c,i%7===0 ? 4 : i%4);
  c.visible = false;
  return c;
});
// Offset route followers after their AI step. Parked cars stay where they land.
function slideVehicle(a, dt, routed = false) {
  const k = a.kick;
  if (!k) return;
  const x = a.x, z = a.z, yaw = a.yaw;
  k.age += dt;
  const settle = routed && k.age > 1 && dist(player,a) > 6 ? Math.exp(-2*dt) : 1;
  a.x += (k.x + k.vx * dt) * settle;
  a.z += (k.z + k.vz * dt) * settle;
  a.yaw += (k.angle + k.spin * dt) * settle;
  const wall = obstruction(a.x,a.z,a.y,1);
  if (wall) {
    a.x += wall.nx * wall.depth;
    a.z += wall.nz * wall.depth;
    const vn = min(0,k.vx*wall.nx + k.vz*wall.nz);
    k.vx -= 1.25*vn*wall.nx;
    k.vz -= 1.25*vn*wall.nz;
  }
  if (routed) { k.x = a.x-x; k.z = a.z-z; k.angle = delta(a.yaw-yaw); }
  const decay = Math.exp(-2.45*dt);
  k.vx *= decay; k.vz *= decay; k.spin *= decay;
  // Keep the ballistic clock independent of repeated contact impulses.
  if(k.flight){
    const f=k.flight;
    f.time+=dt;
    const u=min(1,f.time/f.duration);
    k.lift=4.905*f.time*max(0,f.duration-f.time);
    k.bank=f.sign*2*PI*u;
    if(u===1){ k.flight=null; k.bank=k.lift=0; }
  }
  a.roll = 0.11 * sin(k.age*14) * Math.exp(-2.45*k.age);
  if (k.age > 3 && (!routed || abs(k.x)+abs(k.z)+abs(k.angle)<0.03)) {
    a.kick = null; a.roll = 0;
  }
}
// Decide on staggered intervals, but recheck the blind spot as the car departs.
function expressStep(a,p,k,dt){
  const near=abs(a.x-p.x)+abs(a.z-p.z)<215;
  if(a.merge){
    const m=a.merge;
    m.time+=dt;
    const t=clamp((m.time-.55)/2.05,0,1);
    a.lane=m.from+(m.to-m.from)*t*t*(3-2*t);
    if(t>=1){a.merge=null;a.nextPass=worldTime+3;return;}
    if(t>.4)return;
  }
  if(!near || a.ghost || a.kick || a.v<1 || worldTime<(a.nextPass||0))return;
  a.nextPass=worldTime+(a.merge?.12:.32+.017*(k%7));
  const target=a.merge?.to??(a.lane>7.6?5.2:10.7);
  const sx=sin(a.yaw),sz=-cos(a.yaw);
  let slow=false,clear=true;
  function scan(b){
    if(b===a||b.ghost||abs(b.y-a.y)>1.7)return;
    const x=b.x-a.x,z=b.z-a.z;
    if(abs(x)+abs(z)>105)return;
    const d=x*sx+z*sz,side=-x*sz+z*sx;
    const speed=(b.v||0)*cos((b.yaw||0)-a.yaw);
    if(abs(side)<2.3 && d>6 && d<max(32,a.v*2.3) && speed<a.cruise-1.4)slow=true;
    if(abs(side+a.lane-target)<2.65 || (b.path===a.path && b.merge?.to===target)){
      if(d> -12-max(0,speed-a.v)*2.6 && d<max(19,a.v*.93)+max(0,a.v-speed)*2.5)clear=false;
    }
  }
  scan(p);
  for(const b of traffic)if(b.express)scan(b);
  for(const b of cops)scan(b);
  if(a.merge){
    if(!clear){a.merge=null;a.returnLane=a.lane>7.6?10.7:5.2;a.nextPass=worldTime+2;}
    return;
  }
  if(clear && !a.returnLane && (slow || (a.lane<7.6 && a.cruise<26)) &&
    abs(delta(along(a.path,(a.s+55)%a.path.length).yaw-a.yaw))<.15)
    a.merge={from:a.lane,to:target,time:0};
}
function simulateTraffic(dt) {
  for (const a of worldCars) {
    if (!a.kick && dist(a,player)>8) { a.hit=false; continue; }
    slideVehicle(a,dt);
    if (!foot && !explosion) vehicleContact(a,dt,true);
    pose(a.car,a,dt);
  }

  let p = player;
  for (let k = 0; k < traffic.length; k++) {
    let a = traffic[k];
    a.ghost =
      intersectsCourse(a) ||
      (a.extra && !!race) ||
      (!race &&
        !ext.survival?.() &&
        (profile.traffic === 3 ||
          (profile.traffic === 0 && k % 3 !== 0) ||
          (profile.traffic !== 2 && a.extra)));
    if (a.ghost && a.extra) continue;
    if (a.fleet && !a.destroyed && abs(a.x - p.x) + abs(a.z - p.z) > 330) {
      a.s = (a.s + a.cruise * dt) % a.path.length;
      moveTraffic(a);
      continue;
    }
    if (a.destroyed > 0) {
      slideVehicle(a,dt);
      if (!a.ghost && !foot && !explosion) vehicleContact(a,dt,true);
      // Tow only outside sight and away from the player.
      a.destroyed = max(0.01, a.destroyed - dt);
      if (a.destroyed <= 0.02 && dist(player,a)>185 && dist(cam.position,a)>185) {
        a.damage = a.destroyed = a.roll = 0;
        a.kick = null;
        a.hit = false;
        moveTraffic(a);
      }
      continue;
    }
    if(a.express && !race){
      if(a.returnLane){
        a.lane=approach(a.lane,a.returnLane,3,dt);
        if(abs(a.lane-a.returnLane)<.03)a.returnLane=0;
      }
      expressStep(a,p,k,dt);
    }
    let room = Infinity;
    if (a.fleet) {
      for (const other of a.fleet)
        if (other !== a) room = min(room, ((other.s - a.s + a.path.length) % a.path.length) - 7);
      const turn = abs(delta(along(a.path, (a.s + 12) % a.path.length).yaw - a.yaw));
      if (turn > 0.35) room = min(room, 7);
    } else if (!a.express) {
      let n = a.crossings.findIndex((d) => d >= a.s),
        gap = a.crossings[n] - a.s,
        j = (n - 3) * a.dir * (a.axis ? 1 : -1);
      let light = lightState(a.axis ? j : a.i, a.axis ? a.i : j, a.axis);
      if (gap >= trafficStop && (light === 0 || (light === 1 && gap - trafficStop > (a.v * a.v) / 11)))
        room = gap - trafficStop;
      let base = floor(k / 4) * 4;
      for (let m = base; m < base + 4; m++)
        if (m !== k && !traffic[m].ghost && !traffic[m].destroyed) {
          let other = traffic[m],
            d = (other.s - a.s + a.path.length) % a.path.length;
          if (d > 0) room = min(room, d - 6.5);
        }
    }
    // Anticipate slower cars in the same lane, including stopped wrecks.
    const wetRoad = profile.weather === 2;
    const headway = wetRoad ? 1.45 : 1.05;
    let desired = min(a.cruise * (wetRoad ? 0.81 : 1) * (1-(a.damage||0)*0.004),
      sqrt((wetRoad ? 7 : 10)*max(0,room)));
    if (!a.ghost && dist(p,a)<130) {
      const sx=sin(a.yaw), sz=-cos(a.yaw);
      const follow = b => {
        if (b===a || b.ghost || abs(b.y-a.y)>1.8 ||
            (b.v>1 && cos(b.yaw-a.yaw)<.65)) return;
        const x=b.x-a.x, z=b.z-a.z, ahead=x*sx+z*sz;
        if (ahead<=0 || ahead>65 || abs(x*sz-z*sx)>2.05) return;
        const lead = max(0,(b.v||0)*cos(b.yaw-a.yaw));
        const gap = max(0,ahead-5.4);
        room=min(room,gap);
        desired=min(desired, max(0, lead+(gap-2-lead*headway)*0.72));
      };
      follow(p);
      for(const c of cops)follow(c);
      // Yield to a car still clearing the junction, even after the light changes.
      if(!a.express && !a.fleet){
        const junction=a.crossings.find(d=>d>=a.s);
        const stop=junction-a.s-trafficStop;
        if(stop>=0 && stop<30){
          const center=along(a.path,junction);
          for(const b of traffic){
            if(b.ghost||b.axis===a.axis||b.express||b.fleet||abs(b.y-a.y)>1.5)continue;
            if(abs(b.x-center.x)<14 && abs(b.z-center.z)<14 && dist(b,a)<32){
              room=min(room,stop);
              desired=min(desired,sqrt(10*stop));
              break;
            }
          }
        }
      }
      for (const b of traffic) follow(b);
      for (const b of worldCars) follow(b);
    }
    a.brake = desired < a.v - 0.05 || desired < 0.4;
    a.v = clamp(desired, max(0, a.v - dt * (room<8 ? 10 : 5.6)), a.v + dt * 3.2);
    a.s = (a.s + min(max(room, 0), a.v * dt)) % a.path.length;
    moveTraffic(a);
    slideVehicle(a,dt,true);
    if (!a.ghost && !foot && !explosion) vehicleContact(a,dt);
    if (explosion) return;
  }
}
// Separating axes for both oriented bodies. Damage cooldown never disables contact.
function separateCars(a, freeBody) {
  const dx = a.x-player.x, dz = a.z-player.z;
  const px = sin(player.yaw), pz = -cos(player.yaw), ax = sin(a.yaw), az = -cos(a.yaw);
  const h = car.userData, b = a.car?.userData;
  const len = (h.hull[1]-h.hull[2])/2+h.hullRadius;
  const lenB = b?.hull ? (b.hull[1]-b.hull[2])/2+b.hullRadius : 2.14;
  let depth = Infinity, nx, nz;
  for (const [x,z] of [[px,pz],[-pz,px],[ax,az],[-az,ax]]) {
    const d = dx*x+dz*z;
    const overlap = len*abs(px*x+pz*z)+h.hullRadius*abs(px*z-pz*x)
      + lenB*abs(ax*x+az*z)+(b?.hullRadius || 0.96)*abs(ax*z-az*x)-abs(d);
    if (overlap <= 0) return false;
    if (overlap < depth) {
      depth = overlap; nx = d < 0 ? -x : x; nz = d < 0 ? -z : z;
    }
  }
  const k = a.kick ??= {x:0,z:0,angle:0,vx:0,vz:0,spin:0,age:0};
  const push = depth*0.76;
  const shift = obstruction(a.x+nx*push,a.z+nz*push,a.y,1) ? 0 : push;
  a.x += nx*shift; a.z += nz*shift;
  if (!freeBody) { k.x += nx*shift; k.z += nz*shift; }
  player.x -= nx*(depth-shift); player.z -= nz*(depth-shift);
  const pv = px*nx+pz*nz, av = ax*nx+az*nz;
  const closing = player.v*pv-(a.v || 0)*av-k.vx*nx-k.vz*nz;
  if (closing > 0) {
    const impulse = min(34,closing*0.6);
    k.vx += nx*impulse; k.vz += nz*impulse;
    k.spin = clamp(k.spin+impulse*clamp((dx*nz-dz*nx)*0.12,-0.24,0.24),-5,5);
    k.age = 0;
    player.v = clamp(player.v - pv*closing*0.46, min(-3,player.v), max(3,player.v));
    if (!freeBody) a.v = max(0,(a.v || 0)+av*impulse*0.35);
    if (!a.hit && !(a.destroyed > 0) && closing > 4) {
      if(!race && closing>36 && abs(av)<.45 && !k.flight && !obstruction(a.x,a.z,a.y,1,4.6)){
        k.flight={time:0, duration:clamp(closing*.023,.94,1.19),sign:nx*az-nz*ax>0?1:-1};
      }
      impact(closing,a);
      if (!race && closing > 18 && !explosion) addHeat(1);
    }
  }
  a.hit = true;
  a.close = false;
  return true;
}
function vehicleContact(a, dt, freeBody = false) {
  if (abs(player.y - a.y) > 1.65 || a.done) return;
  if (a.destroyed) {
    if (dist(player,a)<6.5) separateCars(a,true);
    return;
  }
  const dx = a.x - player.x,
    dz = a.z - player.z;
  if (abs(dx) + abs(dz) > 28) {
    a.close = false;
    a.hit = false;
    return;
  }
  let ahead = dx * sin(player.yaw) - dz * cos(player.yaw),
    side = abs(dx * cos(player.yaw) + dz * sin(player.yaw));
  let gap = hypot(dx, dz);
  if (gap > 5) a.hit = false;
  if (gap < 6.5 && separateCars(a,freeBody)) return;
  if (freeBody) return;
  if (player.v > 13 && !a.hit) {
    if (ahead > 3 && ahead < 23 && side < 2.6 && cos(a.yaw - player.yaw) > 0.8) refill(dt * 0.5, 'Drafting');
    if (ahead > 0 && ahead < 6 && side > 2.1 && side < 4.6) a.close = true;
    if (a.close && ahead < -0.4 && side < 4.8) {
      a.close = false;
      refill(0.76);
      awardFX('Near miss  +N₂O');
    }
  }
}
function resetPolice() {
  for (const model of chasePool) model.visible = false;
  cops.length = 0;
  Object.assign(police, { heat:0, escape:0, busted:0, pressure:0, trail:[], alert:0,
    seen:false, air:null, sweep:0, last:null, scan:0, nearest:Infinity, block:null, blockWait:0, chaseTime:0 });
}
function dispatchUnit() {
  const slot=cops.length, car=chasePool[slot], road=surface(player);
  let yaw=road.e.heading;
  if (abs(delta(yaw-player.yaw))>PI/2) yaw+=PI;
  for (let back=27+slot*10; back<92; back+=7) {
    const q=surface({x:player.x-sin(yaw)*back,z:player.z+cos(yaw)*back});
    if (dist(q,player)<21 || abs(q.y-player.y)>5 || obstruction(q.x,q.z,q.y,1.2) ||
        cops.some(c=>dist(c,q)<7) || traffic.some(a=>!a.ghost && dist(a,q)<5)) continue;
    car.visible=true;
    cops.push({x:q.x,y:q.y,z:q.z,yaw:angleTo(q,player),v:max(9,abs(player.v)*.77),
      car,slot,side:[0,1,-1,1][slot],damage:0});
    return true;
  }
  return false;
}
function addHeat(n) {
  if (ext.relaxed?.() || race || (ext.activeJob?.() && !ext.escapeJob?.()) ||
      foot || explosion || police.alert>0 || police.heat>=5) return;
  if (!police.heat) resetPolice();
  else if (!police.seen) return;
  police.alert=4;
  police.heat=min(5,police.heat+n);
  police.chaseTime=police.pressure=0;
  police.seen=true;
  police.last={x:player.x,y:player.y,z:player.z,yaw:player.yaw,v:player.v};
  police.scan=0;
  while (cops.length<min(4,police.heat) && dispatchUnit()) {}
  if (!cops.length) return resetPolice();
  toast('Heat '+police.heat+' • '+['','Patrol in pursuit','Interceptor dispatched',
    'Air support overhead','Roadblocks authorized','Maximum pursuit'][police.heat],2.4);
}
function escapeSeconds() { return 4+police.heat; }
function patrolSight(c,target) {
  const d=dist(c,target);
  const range=(91+4*police.heat)*[1,.94,.84,.68][profile.weather];
  if (d>range || abs(c.y-target.y)>2.4+d*.14) return false;
  // Sample between windshields. Low curbs and street paint do not block sight.
  for(let i=.75;i<d-.3;i+=1.25) {
    const t=i/d;
    if(obstruction(mix(c.x,target.x,t),mix(c.z,target.z,t),
      mix(c.y,target.y,t)+.65,.12,.85)) return false;
  }
  return true;
}
function patrolTarget(c) {
  const p=police, last=p.last, d=dist(c,last);
  if (!c.sight && d>7 && p.trail.length) {
    let best=Infinity, index=0;
    for (let i=0;i<p.trail.length;i++) {
      const a=p.trail[i], cost=dist(c,a)+abs(a.y-c.y)*3;
      if (cost<=best) {best=cost;index=i;}
    }
    return p.trail[min(index+2,p.trail.length-1)];
  }
  if (!p.seen) return last;
  // Interceptors aim alongside the suspect, then move in as speed falls.
  const lead=c.side ? clamp(last.v*.42,-3,min(14,d*.48)) : 0;
  const lane=c.side*min(3.2,abs(last.v)*.26)*(c.slot===3?1.7:1);
  const aim={x:last.x+sin(last.yaw)*lead+cos(last.yaw)*lane,
    z:last.z-cos(last.yaw)*lead+sin(last.yaw)*lane};
  return obstruction(aim.x,aim.z,last.y,1) ? last : aim;
}
function drivePatrol(c,dt) {
  const target=patrolTarget(c), gap=dist(c,target);
  let bend=delta(angleTo(c,target)-c.yaw);
  // Probe both shoulders before entering a blocked turn.
  const look=min(gap,4+c.v*.38);
  let blocked=false;
  if(look>4 && abs(bend)<1.15){
    const probe=offset=>{
      const angle=c.yaw+offset;
      for(let d=3;d<=look;d+=2)
        if(obstruction(c.x+sin(angle)*d,c.z-cos(angle)*d,c.y,1.1))return d;
      return look+2;
    };
    if(probe(0)<=look){
      const left=probe(-.62),right=probe(.62);
      blocked=max(left,right)<=look;
      if(left!==right)bend=(left>right?-.68:.68);
    }
  }
  const limit=[36,47,40,51][c.slot]+police.heat*2;
  let speed=min(limit,abs(police.last.v)*.93+8+max(0,gap-12)*.26);
  if (!police.seen) speed=min(speed,22,gap*1.4);
  if (gap<5.6 && (!c.side || abs(police.last.v)<5)) speed=0;
  if(blocked)speed=min(speed,6);
  speed*=clamp(1-abs(bend)*.55,.22,1)*(1-c.damage*.004);
  for (const b of cops) {
    if (b===c || abs(b.y-c.y)>2) continue;
    const dx=b.x-c.x,dz=b.z-c.z;
    const front=dx*sin(c.yaw)-dz*cos(c.yaw);
    if (front>0 && front<10 && abs(dx*cos(c.yaw)+dz*sin(c.yaw))<2.2)
      speed=min(speed,max(0,b.v+(front-6)*2));
  }
  c.brake=speed<c.v-1;
  c.v=clamp(speed,max(0,c.v-17*dt),c.v+10*dt);
  const turn=clamp(bend,-dt*min(3.6,48/max(1,c.v)),dt*min(3.6,48/max(1,c.v)));
  c.yaw+=turn;
  const x=c.x,z=c.z;
  c.x+=dt*c.v*sin(c.yaw);
  c.z-=dt*c.v*cos(c.yaw);
  const s=surface(c);
  if (!openGround(c,s)) { c.x=x;c.z=z;c.v=0;return; }
  c.y=driveHeight(c,s);
  const wall=obstruction(c.x,c.z,c.y,1);
  if (wall) {
    c.x+=wall.depth*wall.nx;
    c.z+=wall.depth*wall.nz;
    c.v*=.72;
  }
  if (s.e.id===4 && s.y>1 && s.edge>-.9) {
    c.x=mix(c.x,s.x,.24);
    c.z=mix(c.z,s.z,.24);
  }
}
function planStrip() {
  if (player.v<12) return null;
  const distance=max(86,player.v*3.15);
  const q=surface({x:player.x+sin(player.yaw)*distance,z:player.z-cos(player.yaw)*distance});
  let yaw=q.e.heading;
  if (abs(delta(yaw-player.yaw))>PI/2) yaw+=PI;
  if (q.d>q.e.width || q.e.width<6 || abs(delta(yaw-player.yaw))>.35 ||
      abs(q.y-player.y)>3 || dist(player,q)<distance*.85) return null;
  const side=(player.x-q.x)*cos(yaw)+(player.z-q.z)*sin(yaw)>=0 ? 1 : -1;
  const offset=side*min(q.e.width-4,3.9);
  return {x:q.x+offset*cos(yaw),z:q.z+offset*sin(yaw),y:q.y,yaw,side,life:9};
}
function stripContact(a,b) {
  const dx=a.x-b.x,dz=a.z-b.z;
  return abs(a.y-b.y)<1.4 && abs(dx*cos(b.yaw)+dz*sin(b.yaw))<4.65 &&
    abs(dx*sin(b.yaw)-dz*cos(b.yaw))<2.3;
}
function updateStrip(dt) {
  const p=police;
  if (p.heat<4) return;
  p.blockWait-=dt;
  if (!p.block && p.seen && p.blockWait<=0) {
    p.block=planStrip();
    p.blockWait=p.block ? 14 : .7;
    if (p.block) toast('Spike strip • Keep '+(p.block.side>0?'left':'right'));
  }
  if (!p.block) return;
  p.block.life-=dt;
  if (stripContact(player,p.block)) {
    p.block=null;
    player.v*=.38;
    impact(24);
    if (!explosion) toast('Spike strip • Speed lost');
  } else if (p.block.life<=0) p.block=null;
}
function pursuit(dt) {
  if (race || (ext.activeJob?.() && !ext.escapeJob?.()) || foot || explosion) return;
  const p=police,v=abs(player.v);
  p.alert=max(0,p.alert-dt);
  if (!p.heat) {
    p.pressure=clamp(p.pressure+dt*(v>42?1:-.65),0,5);
    if (p.pressure>=4.9) addHeat(1);
    return;
  }
  p.scan-=dt;
  const scan=p.scan<=0;
  if(scan) p.scan=.1;
  let nearest=Infinity;
  for (const c of cops) {
    slideVehicle(c,dt);
    const d=dist(c,player);
    if (d<6.5) vehicleContact(c,dt,true);
    else c.hit=false;
    if (explosion) return;
    if (c.destroyed) { c.sight=false;continue; }
    if (scan || d<9 || (c.sight && dist(player,p.last)>4)) c.sight=patrolSight(c,player);
    if (c.sight) nearest=min(nearest,d);
  }
  p.nearest=nearest;
  p.seen=Number.isFinite(nearest);
  // Air support searches a limited area around the last radio report.
  if (p.heat>=3 && cops.some(c=>!c.destroyed)) {
    p.sweep+=dt;
    const radius=p.seen ? 3 : 4+min(20,p.escape*5);
    const center=p.seen ? player : p.last;
    p.air={x:center.x+radius*sin(p.sweep*1.8),y:center.y,z:center.z+radius*cos(p.sweep*1.8)};
    if (!p.seen && dist(p.air,player)<6 && abs(p.air.y-player.y)<2 &&
        !obstruction(player.x,player.z,player.y+1.7,.4,20)) p.seen=true;
  } else p.air=null;
  if (p.seen) {
    if (p.escape>1) toast('Spotted • Pursuit resumed',1.4);
    p.escape=0;
    p.last={x:player.x,y:player.y,z:player.z,yaw:player.yaw,v:player.v};
    if (!p.trail.length || dist(p.trail.at(-1),player)>4) {
      p.trail.push(p.last);
      if (p.trail.length>100) p.trail.shift();
    }
    p.chaseTime+=dt*(v>42?1.65:1);
    if (p.chaseTime>18 && p.heat<5) addHeat(1);
  } else p.escape+=dt;
  for (const c of cops) if (!c.destroyed) drivePatrol(c,dt);
  updateStrip(dt);
  if (explosion) return;
  p.busted=clamp(p.busted+dt*(nearest<8 && v<5 ? 1 : -1.5),0,3);
  if (p.escape>=escapeSeconds()) {
    const cash=1250*p.heat;
    profile.cash+=cash;
    save();
    toast('Escaped  +'+money(cash));
    resetPolice();
  } else if (p.busted>=3) arrest();
}
function arrest() {
  if (ext.escapeJob?.()) ext.cancelJob();
  let fine = min(profile.cash, 800 * police.heat);
  profile.cash -= fine;
  save();
  resetPolice();
  place(home);
  player.damage = 0;
  toast('Caught   −' + money(fine) + '  •  Returned home', 4);
}
const lightMesh = new T.InstancedMesh(new T.SphereGeometry(0.295, 7, 5), unlit, 300);
const peopleMesh = new T.InstancedMesh(cubeGeo, lit, 2600);
for (let o of [lightMesh, peopleMesh]) {
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(o);
}
const tempColor = new T.Color();
// Knockable street props at intersection corners, plus sweeping searchlights.
const propMesh = new T.InstancedMesh(cubeGeo, lit, 500);
propMesh.frustumCulled = false;
scene.add(propMesh);
let props = [];
const makeProps = () =>
  signals
    .flatMap((s, n) =>
      n % 3
        ? []
        : [0, 1, 2].map((i) => ({
            x: s.post.x + s.dx * (i + 1) * 1.05,
            z: s.post.z + s.dz * (i + 1) * 1.05,
            y: 0.45,
            vx: 0,
            vy: 0,
            vz: 0,
            spin: 0,
            gone: 0,
          })),
    )
    .filter((p) => vacantCurb(p.x, p.z));
const beamMat = new T.MeshBasicMaterial({
  color: 0x6f8cff,
  transparent: true,
  opacity: 0.07,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
});
const beamGeo = new T.ConeGeometry(16, 260, 20, 1, true).rotateX(PI).translate(0, 130, 0);
const searchlights = [
  [-320, -300],
  [330, -260],
  [-300, 310],
  [340, 300],
].map(([x, z]) => mesh(scene, beamGeo, beamMat, x, 0, z));
const tumble = new T.Matrix4(),
  part = new T.Matrix4();
// How hard the car is hitting something at (x, z), or 0 for a miss.
// Sweep the car footprint over the last rendered frame, including reverse motion.
function carHit(x,z,y=0,r=0.3) {
  if (state !== 'drive' || race?.t < 0 || foot || explosion ||
      abs(player.y-y)>1.45 || abs(player.v)<1.4) return 0;
  const dx=x-player.x,dz=z-player.z;
  if (abs(dx)+abs(dz)>20) return 0;
  const h=car.userData, c=cos(player.yaw), s=sin(player.yaw);
  const along=dx*s-dz*c, across=dx*c+dz*s;
  const travel=clamp(player.v*(player.frameTime || 0),-10,10);
  const side=travel*sin(player.drift || 0);
  const t=clamp(-along/(travel || 0.001),0,1);
  return abs(across-side*t)<h.hullRadius+r &&
    along > h.hull[2]-h.hullRadius-r-max(0,travel) &&
    along < h.hull[1]+h.hullRadius+r-min(0,travel) ? abs(player.v) : 0;
}
const fallAxis = new V(), fallRoot = new T.Matrix4();
function updatePosts(view) {
  for (const p of breakawayPosts) {
    if (!p.fall) {
      if (abs(p.x-player.x)+abs(p.z-player.z)>20) continue;
      let speed=carHit(p.x,p.z,p.y,p.radius||.2);
      if (p.ends) {
        const [x,z]=p.ends;
        speed=max(speed,carHit(p.x+x,p.z+z,p.y,p.radius),carHit(p.x-x,p.z-z,p.y,p.radius));
      }
      if (speed<3) continue;
      const dir=player.yaw-(player.drift||0)+(player.v<0?PI:0);
      p.fall={at:worldTime,dx:sin(dir),dz:-cos(dir),speed:min(speed,48)};
      const k=p.fall;
      k.range=k.speed*.26;
      for(let d=.4;d<k.range;d+=.4)
        if(obstruction(p.x+d*k.dx,p.z+d*k.dz,p.y,p.radius||.25)) {
          k.range=d-.4;
          break;
        }
      player.v*=p.kind==='bin' ? .98 : .91;
      shake=max(shake,min(0.5,speed*0.012));
      rupture(p,false);
      for (const o of p.extras) o.visible=false;
    }
    const k=p.fall, t=worldTime-k.at;
    const reset=t>18 && dist(p,view)>38 && dist(p,player)>22;
    if (k.still && !reset) continue;
    const flight=0.35+k.speed*0.016;
    const slide=min(k.range,k.speed*.26*(1-Math.exp(-2.6*t)));
    const rise=9*t*max(0,flight-t);
    const tilt=min(1,t/flight)*PI/2;
    fallAxis.set(k.dz,0,-k.dx);
    tumble.makeRotationAxis(fallAxis,tilt);
    tumble.setPosition(p.x+slide*k.dx,p.y+rise+0.16*sin(tilt),p.z+slide*k.dz);
    tumble.multiply(fallRoot.makeTranslation(-p.x,-p.y,-p.z));
    for (const {mesh,i,m} of p.parts) {
      mesh.setMatrixAt(i,reset ? m : part.multiplyMatrices(tumble,m));
      mesh.instanceMatrix.needsUpdate=true;
    }
    k.still=t>3;
    if (reset) {
      p.fall=null;
      for (const o of p.extras) o.visible=true;
    }
  }
}
function propStep(dt, view) {
  if (!props.length) props = makeProps();
  propMesh.count = 0;
  for (let a of props) {
    if (a.gone && worldTime > a.gone)
      Object.assign(a, a.home, { gone: 0, spin: 0, y: 0.45, vx: 0, vy: 0, vz: 0 });
    const speed = !a.gone && carHit(a.x, a.z);
    if (speed) {
      a.home = { x: a.x, z: a.z };
      a.gone = worldTime + 12;
      a.vx = sin(player.yaw) * player.v * 0.9 + (Math.random() - 0.5) * 8;
      a.vz = -cos(player.yaw) * player.v * 0.9 + (Math.random() - 0.5) * 8;
      a.vy = min(10,3 + speed * 0.2);
      player.v *= 0.96;
      shake = min(0.4, speed * 0.008);
      noise(0.12, 0.2);
    }
    if (a.gone) {
      a.vy -= 18 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      const wall = obstruction(a.x,a.z,a.y,0.3,0.45);
      if (wall) {
        a.x += wall.depth*wall.nx;
        a.z += wall.depth*wall.nz;
        const vn = min(0,a.vx*wall.nx+a.vz*wall.nz);
        a.vx -= 1.45*vn*wall.nx;
        a.vz -= 1.45*vn*wall.nz;
      }
      if (a.y < 0.35) {
        a.y = 0.35;
        a.vy = abs(a.vy) * 0.4;
        a.vx *= 0.82;
        a.vz *= 0.82;
      }
      a.spin += hypot(a.vx, a.vz) * dt * 0.8;
    }
    if (dist(view, a) < 130) {
      stampObject(propMesh, a.x, a.y, a.z, 0.55, 0.9, 0.55, 0xff7a1f, a.spin);
      stampObject(propMesh, a.x, a.y, a.z, 0.57, 0.2, 0.57, 0xf4f7ff, a.spin);
    }
  }
  propMesh.instanceMatrix.needsUpdate = true;
  if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true;
  searchlights.forEach((o, i) =>
    o.rotation.set(sin(worldTime * 0.21 + i * 2) * 0.4, 0, cos(worldTime * 0.17 + i) * 0.4),
  );
}
function stampObject(mesh, x, y, z, w, h, d, c, rz = 0) {
  let i = mesh.count;
  if (i >= mesh.instanceMatrix.count) return;
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, d);
  dummy.rotation.set(0, 0, rz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
  mesh.setColorAt(i, tempColor.set(c));
  mesh.count++;
}
// Elevated line above Kai Works. The carriages move as one instanced model.
function makeMetro() {
  for (let x = -700; x <= 700; x += 35) {
    batch(x, 14, 0, 35.1, 1.05, 6.5, 0x313451);
    for (let side of [-1, 1]) {
      batch(x, 14.64, side * 2.99, 35.1, 0.28, 0.15, 0x13cbd9);
      batch(x, 13.45, side * 2.07, 19, 0.09, 0.26, 0xa3caff);
    }
    if (x % 140 === 0 || abs(x) === 350 || abs(x) === 490) continue;
    if (abs(x) > 420 || abs(x) < 290) {
      const curb = [16, -16, 19, -19, 23, -23].find((z) => vacantCurb(x, z));
      if (!curb) continue;
      batch(x, 6.7, curb, 1, 13.4, 1, 0x404260);
      batch(x, 13.02, curb / 2, 1.09, 0.99, abs(curb) + 1, 0x424565);
    }
  }
  let train = new T.InstancedMesh(cubeGeo, unlit, 132);
  train.count = 0;
  for (let i = 0; i < 6; i++) {
    let x = -i * 15;
    stampObject(train, x, 16.32, 0, 14.73, 3.24, 3.35, 0x586792);
    stampObject(train, x, 17.99, 0, 14.6, 0.11, 3.36, 0xb0cbff);
    for (let s of [-1, 1]) {
      stampObject(train, x, 15.42, s * 1.7, 14.72, 0.24, 0.1, 0xff116e);
      for (let k = -3; k <= 3; k++)
        stampObject(train, x + k * 2, 16.89, s * 1.71, 1.64, 1.11, 0.12, (i + k) % 4 ? 0xb2effa : 0xffb67d);
      stampObject(train, 7.4, 15.95, s, 0.15, 0.38, 0.6, 0xccffff);
    }
  }
  train.computeBoundingSphere();
  scene.add(train);
  return train;
}
const nightTrain = makeMetro();
  // Reuse one transparent batch for projected light and one for lamp lenses.
  const pools=new T.InstancedMesh(planeGeo,new T.MeshBasicMaterial({
    map:softDot,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }),128);
  const bulbs=new T.InstancedMesh(cubeGeo,unlit,128);
  for(const m of [pools,bulbs]){
    m.layers.set(1);m.count=0;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);
  }
  ext.streetPools=pools;
  const lampTint=new T.Color();
  function stampPool(x,y,z,yaw,w,l,color,energy,pitch=0){
    if(pools.count>=128)return;
    dummy.position.set(x,y+.064,z);
    dummy.rotation.set(pitch-PI/2,-yaw,0,'YXZ');
    dummy.scale.set(w,l,1);dummy.updateMatrix();
    pools.setMatrixAt(pools.count,dummy.matrix);
    pools.setColorAt(pools.count++,lampTint.set(color).multiplyScalar(energy));
  }
  function streetLighting(view){
    bulbs.count=pools.count=0;
    const range=[42,70,95][profile.quality];
    const night=1-.88*wet.uniforms.daylight.value;
    const shine=night*(profile.weather===2?1.3:1);
    for(const m of trafficModels){
      const a=m.owner;
      if(!m.visible||!a||dist(view,a)>range)continue;
      const dx=sin(a.yaw),dz=-cos(a.yaw),slope=a.pitch||0;
      if(!a.destroyed){
        stampPool(a.x+dx*6,a.y+6*sin(slope),a.z+dz*6,a.yaw,6,13,0xc3e4ff,.38*shine,slope);
        stampPool(a.x-dx*2.6,a.y-2.6*sin(slope),a.z-dz*2.6,a.yaw,4,4.8,0xff1920,a.brake?.56:.13*shine,slope);
      }
      for(const side of [-1,1]){
        const flash=(a.destroyed || (a.merge && Math.sign(a.merge.to-a.merge.from)===side)) && worldTime% .72<.36;
        if(a.destroyed&&!flash)continue;
        for(const end of [-1,1]){
          const x=a.x+dx*end*2.12-dz*side*.71,z=a.z+dz*end*2.12+dx*side*.71;
          const c=flash?0xff9100:end>0?0xc3efff:0xff122a;
          const i=bulbs.count++;
          dummy.position.set(x,a.y+.67+end*2.12*sin(slope),z);
          dummy.rotation.set(slope,-a.yaw,0,'YXZ');dummy.scale.set(.34,.12,.18);dummy.updateMatrix();
          bulbs.setMatrixAt(i,dummy.matrix);
          bulbs.setColorAt(i,lampTint.setHex(c).multiplyScalar(flash?3:end<0&&a.brake?2.4:1.12));
        }
      }
    }
    for(const f of ext.shopFronts||[])if(dist(f,view)<range)
      stampPool(f.x-f.side*4,0,f.z,0,9,15,f.hue,.31*shine);
    for(const c of cops){
      if(c.destroyed || dist(c,view)>85)continue;
      const side=sin(worldTime*18+c.slot)>0?1:-1;
      stampPool(c.x+side*1.4*cos(c.yaw),c.y,c.z+side*1.4*sin(c.yaw),0,10,10,side>0?0x2479ff:0xff133e,.35*shine);
    }
    for(const l of roadLights){
      if(l.fixture?.fall || abs(l.x-view.x)+abs(l.z-view.z)>range || abs(l.y-view.y)>14)continue;
      stampPool(l.u,l.y,l.v,0,13,13,l.hue,.2*shine);
    }
    dummy.rotation.order='XYZ';
    for(const m of [pools,bulbs]){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  };
// Shared contact shadows follow parked and moving cars in one draw.
const fleetShadows=new T.InstancedMesh(planeGeo,asphaltShadow,96);
fleetShadows.layers.set(1);
fleetShadows.frustumCulled=false;
scene.add(fleetShadows);
function updateShadows(view){
  const m=fleetShadows;
  m.count=0;
  function cast(car){
    if(!car.visible||!car.parent||m.count>=96||car.position.distanceToSquared(view)>10000)return;
    dummy.position.copy(car.position);
    dummy.position.y+=.048;
    dummy.rotation.set(car.rotation.x-PI/2,car.rotation.y,0,'YXZ');
    dummy.scale.set(4.6,6.6,1);
    dummy.updateMatrix();
    m.setMatrixAt(m.count++,dummy.matrix);
  }
  for(const a of trafficModels)cast(a);
  for(const o of worldCars)cast(o.car);
  for(const a of rivals)cast(a.car);
  for(const a of cops)cast(a.car);
  m.instanceMatrix.needsUpdate=true;
}
function animateCity(dt) {
  nightTrain.position.x = ((worldTime * 39 + 580) % 1620) - 760;
  let p = driverPos(),
    view = cam.position;
  updatePosts(view);

  lightMesh.count = peopleMesh.count = 0;
  for (let a of signals) {
    if (a.post.fixture?.fall) continue;
    if ((view.x - a.x) ** 2 + (view.z - a.z) ** 2 > 160 ** 2) continue;
    let active = lightState(a.i, a.j, a.axis);
    for (let i = 0; i < 3; i++) {
      stampObject(
        lightMesh,
        a.x,
        6.77 - i * 0.63,
        a.z,
        0.87,
        0.87,
        0.87,
        i === active ? [0xff1946, 0xffbe31, 0x05ff9c][i] : 0x1c243e,
      );
    }
  }
  ext.people?.(dt, view);
  propStep(dt, view);
  for (let m of [peopleMesh, lightMesh]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  for (let a of billboards)
    if (dist(a.o.position, view) < 145) {
      let phase = (floor(worldTime * 0.44) + a.phase) % 3;
      a.o.material = painted(['AFTERGLOW', 'NIGHT  /  81', 'NEON  FM'][phase], 512, 128, a.bright, '#0b0825');
    }
  let nearby = traffic
    .filter(
      (a) =>
        !a.ghost &&
        dist(a, view) < [86, 128, 163][profile.quality] &&
        (dist(a,player)<12 || (a.x-view.x)*(lookPoint.x-view.x)+(a.z-view.z)*(lookPoint.z-view.z)>-30),
    )
    .sort((a, b) => dist(a, player) - dist(b, player));
  let allowed = [8, 14, 20][profile.quality];
  nearby.length=min(nearby.length,allowed);
  // Keep a vehicle's appearance stable while it passes the camera.
  for (let m of trafficModels)
    if (m.owner && !nearby.includes(m.owner)) {
      m.visible = false;
      m.owner = null;
    }
  for (let a of nearby) {
    let m = trafficModels.find((m) => m.owner === a) || trafficModels.find((m) => !m.owner);
    if (!m) continue;
    m.visible = true;
    m.owner = a;
    pose(m, a, dt);
  }
  for (let o of worldCars) {
    o.car.visible = dist(o, view) < [54, 77, 100][profile.quality];
    if (o.car.visible && o.damage>=55) pose(o.car,o,dt);
  }
  for (let r of rivals)
    if (r.done) r.car.visible = false;
    else if (!r.done) {
      r.car.visible = dist(view, r) < 250;
      pose(r.car, r, dt);
    }
  for (let c of cops) {
    pose(c.car, c, dt);
    for (let o of c.car.children)
      if (o.name === 'blue' || o.name === 'red') o.visible = !c.destroyed && (o.name === 'blue') === (sin(worldTime*18+c.slot)>0);
  }
  if (foot && !ext.inside) {
    driver.position.set(foot.x, foot.y + 0.02, foot.z);
    driver.rotation.y = -foot.yaw;
    ext.stride?.(foot);
  }
  streetLighting(view);
  updateShadows(view);
  racingLine();
  setGPSMarker();
}
initLife();

// A single batch of chevrons curves with the route. A shared distance grid keeps
// the markings anchored to the asphalt as the driver moves over them.
const pathArrows = new T.InstancedMesh(
  cubeGeo,
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }),
  32,
);
pathArrows.frustumCulled = false;
pathArrows.layers.set(1);
scene.add(pathArrows);
function racingLine() {
  pathArrows.count = 0;
  if (!race || race.e.type === 'Drag' || race.e.type === 'Highway') return;
  const path = race.e.route,
    local = clamp(race.progress - (race.lap - 1) * path.length, 0, path.length);
  let start = Math.ceil((local + 3) / 10) * 10;
  for (let d = start; d < start + 145; d += 10) {
    if (d >= path.length && race.lap === race.e.laps) break;
    let q = along(path, d % path.length),
      future = along(
        path,
        d + 22 > path.length && race.lap < race.e.laps ? (d + 22) % path.length : min(path.length, d + 22),
      );
    let c = abs(delta(future.yaw - q.yaw)) > 0.56 ? 0xff8c28 : 0x56ffec;
    for (let s of [-1, 1]) {
      dummy.position.set(q.x + s * 0.49 * cos(q.yaw), q.y + 0.08, q.z + s * 0.49 * sin(q.yaw));
      dummy.rotation.set(q.pitch, -q.yaw - s * 0.64, 0, 'YXZ');
      dummy.scale.set(1.37, 0.034, 0.25);
      dummy.updateMatrix();
      let i = pathArrows.count++;
      pathArrows.setMatrixAt(i, dummy.matrix);
      pathArrows.setColorAt(i, tempColor.set(c));
    }
  }
  pathArrows.instanceMatrix.needsUpdate = true;
  if (pathArrows.instanceColor) pathArrows.instanceColor.needsUpdate = true;
}
