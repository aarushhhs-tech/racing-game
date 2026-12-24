'use strict';
// Each person has a local coordinate frame. Arms and legs are chains of joint-to-joint segments.
(() => {
  const geo = new T.CylinderGeometry(0.46, 0.5, 1, 7);
  const body = new T.InstancedMesh(geo, lit, 5800);
  const canopies = new T.InstancedMesh(new T.CylinderGeometry(0.08, 0.69, 0.245, 10), lit, 200);
  canopies.frustumCulled = false;
  canopies.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Near spectators share four instanced meshes driven by the same pose as distant walkers.
  const details = {};
  for (const [key,src] of Object.entries(window.crowdKit || {})) {
    const geo = new T.BufferGeometry();
    const positions = new Float32Array(Uint8Array.from(atob(src), c=>c.charCodeAt(0)).buffer);
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    geo.computeVertexNormals();
    const group = new T.InstancedMesh(geo,lit,36);
    group.count=0;
    group.frustumCulled=false;
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    details[key]=group;
    scene.add(group);
  }
  const fabric = [0xff3856, 0x203458, 0x1cbbdf, 0xffbf37, 0x965fc7];
  scene.add(body, canopies);
  let hornUntil = 0;
  ext.honk = () => {
    hornUntil = worldTime + 1.65;
  };
  body.frustumCulled = false;
  body.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const up = new V(0, 1, 0),
    dir = new V(),
    origin = new V(),
    m = new T.Matrix4(),
    base = new T.Matrix4(),
    spin = new T.Quaternion();
  const hair = [0x221922, 0x57352e, 0xca9362, 0x1e1c31, 0xb22f58];
  const skin = [0xb5734a, 0xe6ad80, 0x854e38, 0xffc7a7, 0xa86d52];
  for (let a of citizens) {
    if (a.fan) {
      a.x += sin(a.phase * 4) * 0.68;
      a.z += cos(a.phase * 3) * 0.71;
      a.role = a.phase < 1.4 ? 'phone' : a.phase < 2.2 ? 'chat' : 'fan';
    }
  }
  function pedestrianContact(a,x,z) {
    if (a.down && worldTime-a.down.at>=6) a.down=null;
    if (a.down) return;
    const speed=carHit(x,z,a.base||0);
    if (!speed) return;
    const yaw=player.yaw-(player.drift||0)+(player.v<0?PI:0);
    const side=clamp((x-player.x)*cos(yaw)+(z-player.z)*sin(yaw),-1,1);
    const dir=yaw+side*0.48;
    const force=min(13,1.5+speed*0.37);
    a.down={at:worldTime,x,z,vx:sin(dir)*force,vz:-cos(dir)*force,flight:min(1.12,0.34+speed*0.019)};
    a.dodge=0;
    a.steps=0;
    player.v*=0.86;
    chain.points=0;
    shake=max(shake,min(0.32,speed*0.009));
    addHeat(1);
  }
  function draw(a, x, z, bob, yaw, role, d) {
    if (body.count > 5750 || d < 1.1) return;
    let k = floor(a.phase * 147),
      scl = 0.88 + (k % 17) * 0.014,
      t = worldTime * (0.93 + (k % 7) * 0.024) + a.phase * 9;
    if (!a.wave && !a.down && role === 'fan' && d < 23 && abs(player.v) < 2) role = 'phone';
    let walk = role === 'walk' || role === 'flee',
      sit = role === 'sit' || role === 'eat',
      dance = role === 'dance' || role === 'fan',
      lean = (walk ? 0.06 : 0) + (role === 'flee' ? 0.24 : 0);
    let beat = sin(t * (role === 'dance' ? 7.45 : 5.1)),
      step = sin(t * (role === 'flee' ? 12 : 7));
    let hips =
      (sit ? 0.57 : 0.89) + (dance ? 0.07 * (beat + 1) : walk ? 0.045 * abs(step) : 0.016 * sin(t * 2));
    const skinTone = skin[k % 5],
      top = a.coat,
      jeans = k % 3 === 0 ? 0x3e4c6a : 0x161829,
      near = d < 43;
    let tx = x,
      tz = z,
      ty = a.base || 0,
      down = 0;
    if (a.down) {
      const hit = a.down, age = worldTime-hit.at;
      const air = min(age,hit.flight), slide = max(0,age-hit.flight);
      const travel = air + 0.23*(1-Math.exp(-slide*4));
      const recover = clamp((age-3.5)/2.5,0,1);
      tx = mix(hit.x + hit.vx*travel, x, recover);
      tz = mix(hit.z + hit.vz*travel, z, recover);
      const tilt = min(1,age/0.32, max(0,(3.5-age)/0.7));
      ty += 8.5*air*(hit.flight-air)+0.2*tilt;
      down = PI*0.5*tilt;
      yaw = recover ? angleTo({x:tx,z:tz},{x,z}) : atan2(hit.vx,-hit.vz);
      role = recover ? 'walk' : 'rest';
      walk = !!recover;
      sit = dance = lean = false;
      hips = 0.89;
    }
    dummy.rotation.set(-down, -yaw, 0, 'YXZ');
    dummy.position.set(tx, ty, tz);
    dummy.scale.setScalar(scl);
    dummy.updateMatrix();
    base.copy(dummy.matrix);
    function piece(x, y, z, X, Y, Z, w, c, depth = w, target=body) {
      let i = target.count++;
      dir.set(X - x, Y - y, Z - z);
      let len = dir.length();
      spin.setFromUnitVectors(up, dir.normalize());
      m.compose(
        origin.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2),
        spin,
        dummy.scale.set(w, len, depth),
      ).premultiply(base);
      target.setMatrixAt(i, m);
      target.setColorAt(i, tempColor.set(c));
    }
    let sway = dance ? 0.092 * sin(t * 3) : 0;
    const shape=k%2 ? 'Male' : 'Female';
    const detailed=d<22 && details[shape+'face']?.count<36;
    if (detailed) {
      piece(0,hips-.07,0,sway,hips+.58,-lean,.45,top,.30,details[shape+'shirt']);
      piece(sway,hips+.50,-lean,sway,hips+.88,-lean-.035,.25,skinTone,.26,details[shape+'face']);
      for(const side of [-1,1])
        piece(sway+side*.047,hips+.731,-lean-.139,sway+side*.047,hips+.751,-lean-.139,.022,0x281e25);
    } else {
    piece(0, hips - 0.05, 0, sway, hips + 0.55, -lean, k % 5 === 1 ? 0.51 : 0.444, top, 0.31);
    piece(sway, hips + 0.55, -lean, sway, hips + 0.858, -lean - 0.035, 0.264, skinTone, 0.253);
    }
    piece(sway, hips + 0.76, -lean - 0.024, sway, hips + 0.92, -lean - 0.025, 0.283, hair[k % 5], 0.276);
    if (near) {
      if (k % 4 === 0)
        piece(sway, hips + 0.35, 0.18 - lean, sway, hips + 0.81, 0.04 - lean, 0.32, hair[k % 5], 0.156);
      if (k % 5 === 1) piece(sway, hips + 0.824, -lean, sway, hips + 0.868, -lean, 0.34, top, 0.47);
      // Belt, collar, nose and ears.
      piece(0, hips - 0.045, 0, 0, hips + 0.025, -lean * 0.1, 0.455, 0x17131d, 0.32);
      piece(sway, hips + 0.52, -lean, sway, hips + 0.575, -lean, 0.3, 0xe8e6ef, 0.29);
      if (!detailed) piece(sway, hips + 0.69, -lean - 0.15, sway, hips + 0.75, -lean - 0.17, 0.04, skinTone);
      if (!detailed) for (const s of [-1, 1]) piece(sway + s * 0.145, hips + 0.68, -lean, sway + s * 0.145, hips + 0.75, -lean, 0.035, skinTone);
      if (k % 3 === 0) piece(0, hips + 0.112, 0.22, sway, hips + 0.507, 0.221 - lean, 0.35, 0x222637, 0.173);
      if (!detailed || k%5===0) piece(sway - 0.1, hips + 0.715, -lean - 0.15, sway + 0.1, hips + 0.715, -lean - 0.15, 0.045, 0x1a1522);
    }
    const covered =
      (profile.weather === 2 || (profile.weather === 1 && k % 2)) &&
      !a.down &&
      (!a.role || a.role === 'walk') &&
      (role === 'walk' || role === 'chat') &&
      k % 4 !== 0 &&
      canopies.count < 200;
    if (covered) {
      piece(0.205, hips + 0.21, -0.235, 0.205, hips + 1.31, -0.235, 0.026, 0xc2cbe3);
      m.makeTranslation(0.115, hips + 1.205, -0.16).premultiply(base);
      canopies.setMatrixAt(canopies.count, m);
      canopies.setColorAt(canopies.count++, tempColor.set(fabric[k % 5]));
    }
    for (let s of [-1, 1]) {
      let dx = s * 0.108,
        a = step * s,
        sz = sit ? -0.4 : walk ? a * 0.28 : 0;
      let ankle = sit ? -0.39 : walk ? sz : 0,
        ay = walk ? 0.085 + 0.107 * max(0, cos(t * 7) * s) : 0.083;
      let ky = sit ? 0.55 : hips * 0.51 + ay * 0.4,
        kz = sit ? -0.425 : sz * 0.48 - 0.083;
      piece(dx, hips, 0, dx, ky, kz, 0.188, jeans);
      piece(dx, ky, kz, dx * 1.31, ay, ankle, 0.145, jeans);
      // Shoe soles.
      if (near) piece(dx * 1.31, ay - 0.07, ankle + 0.08, dx * 1.31, ay - 0.07, ankle - 0.19, 0.145, 0xf1ede4, 0.035);
      if (near)
        piece(dx * 1.31, ay, ankle + 0.07, dx * 1.31, ay, ankle - 0.178, 0.131, k % 3 ? 0xd6e4ec : 0x362433);
      let ex = sway + s * 0.28,
        ey = hips + 0.24,
        ez = walk ? -0.1 * a : -0.056,
        hx = ex,
        hy = hips + 0.015,
        hz = walk ? -0.32 * a - 0.085 : -0.13;
      if (role === 'phone' || role === 'eat') {
        hy = hips + (role === 'eat' ? 0.5 + 0.13 * beat : 0.683);
        hx = s * 0.081;
        hz = -0.316;
        ez = -0.17;
      }
      if (role === 'chat' && s === 1) {
        hy = hips + 0.35 + beat * 0.15;
        hz = -0.42;
        hx = 0.21;
      }
      if (dance) {
        ey += 0.35;
        ex += s * 0.14;
        hy = hips + 0.92 + s * beat * 0.19;
        hx = ex + beat * 0.12;
        hz = -0.12;
      }
      if (role === 'flee') {
        hx = s * 0.48;
        hz = -0.27;
        hy += 0.38;
      }
      if (covered && s === 1) {
        hx = 0.205;
        hy = hips + 0.37;
        hz = -0.235;
      }
      if (role === 'wave' && s === 1) {
        ex = 0.36;
        ey = hips + 0.62;
        hx = 0.38 + beat * 0.16;
        hy = hips + 0.95;
        hz = -0.12;
      }
      piece(sway + s * 0.174, hips + 0.45, -lean, ex, ey, ez, 0.148, top);
      piece(ex, ey, ez, hx, hy, hz, 0.112, k % 2 ? skinTone : top);
      if (near) piece(hx, hy - 0.044, hz, hx, hy + 0.056, hz, 0.103, skinTone);
    }
    if (role === 'phone')
      piece(
        0,
        hips + 0.59,
        -0.34,
        0,
        hips + 0.755,
        -0.34,
        0.132,
        sin(t * 3) > 0.987 ? 0xffffff : 0x7ad5ff,
        0.052,
      );
  }
  ext.people = (dt, view) => {
    for (const group of Object.values(details)) group.count=0;
    body.count = canopies.count = 0;
    for (const collection of [citizens, townies])
      for (let a of collection) {
        let { x, z, k, axis } = a;
        const d = dist(a, view);
        if (d > (profile.quality ? 90 : 59) || abs(view.y - (a.base || 0)) > 63) continue;
        let yaw = a.yaw || 0,
          role = a.role;
        if (!role) {
          let side = k % 4 < 2 ? 1 : -1,
            lng,
            sign;
          if (k < 8) {
            let progress = clamp((lightPhase(a.i, a.j) - 32 - (k % 3) * 0.3) / 10.6, 0, 1);
            sign = (floor((worldTime + 5 * a.i + 7 * a.j + 220) / 44) + k) % 2 ? 1 : -1;
            lng = sign * mix(-a.crossing.reach, a.crossing.reach, progress);
            role = progress > 0 && progress < 1 ? 'walk' : k % 3 ? 'chat' : 'phone';
          } else {
            let u = (worldTime * (1.17 + 0.106 * (k % 6)) + a.phase * 17) % 108;
            sign = side * (u > 54 ? 1 : -1);
            lng = side * (17 + abs(u - 54));
            role = abs(u - 54) < 3 ? 'phone' : 'walk';
          }
          if (a.crossing) {
            const c = a.crossing, offset = (k % 3 - 1) * 0.54;
            x = c.x + lng * cos(c.yaw) + offset * sin(c.yaw);
            z = c.z + lng * sin(c.yaw) - offset * cos(c.yaw);
            yaw = c.yaw + sign * PI / 2;
          } else {
            const sidewalk = side * (15.25 + (k % 3) * 0.56);
            x += axis ? lng : sidewalk;
            z += axis ? sidewalk : lng;
            yaw = axis ? (sign * PI) / 2 : sign > 0 ? PI : 0;
          }
        }
        let dx = x - player.x,
          dz = z - player.z,
          across = dx * cos(player.yaw) + dz * sin(player.yaw),
          ahead = dx * sin(player.yaw) - dz * cos(player.yaw);
        if (a.fan || role === 'phone') yaw = angleTo({ x, z }, player);
        if (
          worldTime < hornUntil &&
          !a.down &&
          !foot &&
          abs(player.y) < 2 &&
          dx * dx + dz * dz < 420 &&
          (role === 'chat' || role === 'phone' || role === 'fan')
        ) {
          yaw = angleTo({ x, z }, player);
          role = 'wave';
        }

        let danger =
          !foot &&
          abs(player.y) < 2 &&
          player.v > 5 &&
          ahead > 0 &&
          ahead < min(33, player.v * 0.86 + 5) &&
          abs(across) < 3.3;
        if (danger && !a.down) {
          a.dodge = worldTime + 1.4;
          a.escape = player.yaw + ((across > 0 ? 1 : -1) * PI) / 2;
        }
        if (a.dodge) {
          let evac = clamp((a.dodge - worldTime) * 2, 0, 1);
          a.steps = approach(a.steps || 0, evac * 3, 9, dt);
          x += sin(a.escape) * a.steps;
          z -= cos(a.escape) * a.steps;
          if (evac) {
            role = 'flee';
            yaw = a.escape;
          }
        }
        pedestrianContact(a,x,z);
        if (hypot(x - view.x, z - view.z) > 1.4) draw(a, x, z, 0, yaw, role, d);
      }
    ext.walkers?.(view, (a,x,z,...rest) => {
      pedestrianContact(a,x,z);
      draw(a,x,z,...rest);
    });
    if (canopies.count) {
      canopies.instanceMatrix.needsUpdate = true;
      canopies.instanceColor.needsUpdate = true;
    }
    for (const group of Object.values(details)) if (group.count) {
      group.instanceMatrix.needsUpdate=true;
      group.instanceColor.needsUpdate=true;
    }
    body.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  };
  // Layered engine order, turbine, slip and filtered street sounds. Reuse continuous sources.
  let mixer = null,
    check = 0,
    last = 0,
    cheer = 0;
  function node(kind, freq, cut, loop = false) {
    let ctx = audioCtx,
      src = loop ? randomNoise(3) : ctx.createOscillator(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    filter.type = loop ? 'bandpass' : 'lowpass';
    filter.Q.value = loop ? 0.85 : 0.4;
    filter.frequency.value = cut;
    if (loop) src.loop = true;
    else {
      src.type = kind;
      src.frequency.value = freq;
    }
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return (v, f) => {
      let t = ctx.currentTime;
      gain.gain.setTargetAtTime(v, t, 0.057);
      if (f) (loop ? filter : src).frequency.setTargetAtTime(f, t, 0.04);
    };
  }
  function burst(hz, decay, vol, end) {
    if (!profile.sound || !audioCtx) return;
    let src = audioCtx.createOscillator(),
      gain = audioCtx.createGain(),
      t = audioCtx.currentTime;
    src.type = 'triangle';
    src.frequency.setValueAtTime(hz, t);
    src.frequency.exponentialRampToValueAtTime(end, t + decay);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
    src.stop(t + decay);
  }
  ext.pop = () => {
    if (stats.cyl > 1) {
      burst(154, 0.12, 0.13, 37);
      noise(0.091, 0.071);
    }
  };
  ext.release = () => {
    if ([0, 1, 3, 6].includes(profile.garage[profile.car].e)) {
      burst(1440, 0.24, 0.016, 420);
      for (let i = 1; i <= 3; i++)
        setTimeout(() => {
          if (state === 'drive') burst(1240 - 110 * i, 0.07, 0.021 / i, 510 - 60 * i);
        }, i * 68);
      noise(0.21, 0.023);
    }
  };
  ext.cheer = () => {
    cheer = clock + 1.85;
  };
  ext.sound = () => {
    if (!audioCtx || !engineTone) return;
    if (!mixer)
      mixer = [
        node('triangle', 80, 780),
        node('sine', 90, 1700),
        node('sawtooth', 420, 1600),
        node('', 0, 260, true),
        node('', 0, 1240, true),
        node('', 0, 550, true),
      ];
    const [bass, turbo, tires, roads, talk, wind] = mixer;
    let on = profile.sound && ['drive', 'ride', 'show', 'night'].includes(state),
      inCar = on && !foot && !explosion && state !== 'night';
    let p = driverPos(),
      s = abs(player.v),
      c = stats.cyl,
      r = player.rpm / stats.redline,
      e = profile.garage[profile.car].e;
    let near = ext.inside === 'club' ? 1 : clamp(1 - dist(p, sites[0]) / 53, 0, 1),
      crowd = clamp(1 - dist(p, sites[1]) / 36, 0, 1);
    if (!profile.sound) near = 0;
    bass(inCar ? 0.032 + r * 0.058 : 0, clamp(player.rpm * (c === 1 ? 0.022 : c / 240), 35, 430));
    turbo(inCar && [0, 1, 3, 6, 7].includes(e) ? 0.028 * r * r : 0, 270 + r * (e === 7 ? 750 : 1430));
    tires(
      inCar && player.burnout ? 0.058 : inCar && s > 8 ? abs(player.drift) * 0.086 : 0,
      645 + sin(clock * 29) * 62 + s * 3,
    );
    roads(on ? 0.032 + 0.045 * clamp(s / 50, 0, 1) : 0, 157 + sin(clock * 1.8) * 68);
    talk(on ? 0.032 * max(near, crowd) + 0.19 * clamp(cheer - clock, 0, 1) : 0, 840 + sin(clock * 13) * 241);
    wind(on && foot ? 0.024 : 0, 390);
    let beat = floor(clock * 3.82);
    if (near > 0.02 && last !== beat && on) {
      last = beat;
      burst(116, 0.2, 0.21 * near, 36);
      burst([165, 247, 196, 294, 165, 247, 330, 294][beat % 8], 0.32, 0.057 * near, 109);
    }
    if (clock > check && on) {
      check = clock + 2 + Math.random() * 5;
      if (near + crowd > 0.12)
        for (let n = 0; n < 6; n++)
          setTimeout(() => {
            if (profile.sound && state === 'drive')
              burst(172 + Math.random() * 104, 0.16, 0.017, 152 + Math.random() * 110);
          }, n * 122);
      else if (traffic.some((a) => !a.ghost && dist(a, p) < 45)) {
        burst(420, 0.36, 0.009, 407);
        burst(515, 0.37, 0.009, 498);
      }
    }
  };
})();

// Local instrumental stations. Speech is optional and restricted to installed voices.
(() => {
  const names = ['Off', 'Neon 81', 'Sunset AM'];
  const breaks = [
    [
      'Mika on Neon 81. You are listening to the night shift.',
      'Westline report. The sky deck is open. Take the west ramp.',
      'Kai Works. Big turbos, small invoices. Find us in Prism Core.',
      'Next up, a midnight run from the harbor to the hills.',
    ],
    [
      'Welcome back to Sunset AM. This is Rio.',
      'Traffic watch. Crews are changing lanes on Westline Avenue.',
      'Jet Fuel. Top up on nitro while you grab a coffee.',
      'You are cruising with Rio. Take the long road home.',
    ],
  ];
  let step = 0,
    next = 0,
    announcement = 0,
    index = 0;
  ext.station = () => names[profile.station || 0];
  ext.tuneRadio = () => {
    profile.station = ((profile.station || 0) + 1) % 3;
    step = next = announcement = index = 0;
    save();
    toast('Radio • ' + ext.station());
  };
  function note(at, key, volume, duration, type, slide = 0) {
    const o = audioCtx.createOscillator(),
      gain = audioCtx.createGain(),
      hz = 440 * Math.pow(2, (key - 69) / 12);
    o.type = type;
    o.frequency.setValueAtTime(hz, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    o.connect(gain);
    gain.connect(audioCtx.destination);
    o.start(at);
    o.stop(at + duration);
  }
  const previous = ext.sound;
  ext.sound = () => {
    previous();
    if (!profile.station || !profile.sound || state !== 'drive' || !audioCtx) return;
    const now = audioCtx.currentTime,
      s = profile.station - 1,
      beat = 15 / [118, 88][s];
    if (now >= announcement) {
      announcement = now + 32;
      const text = breaks[s][index++ % 4];
      toast(ext.station() + ' • ' + text, 4);
      const voice = window.speechSynthesis
        ?.getVoices()
        .find((v) => v.localService && v.lang.startsWith('en'));
      if (voice && !speechSynthesis.speaking) {
        const line = new SpeechSynthesisUtterance(text);
        line.voice = voice;
        line.rate = s ? 0.94 : 1.06;
        line.pitch = s ? 0.9 : 1.1;
        line.volume = 0.56;
        speechSynthesis.speak(line);
      }
    }
    if (next < now - 0.25) next = now;
    while (next < now + 0.1) {
      const n = step % 16,
        bar = floor(step / 16) % 8;
      const root = (s ? [41, 38, 36, 43, 41, 38, 45, 43] : [38, 34, 41, 36, 38, 34, 36, 33])[bar];
      if (n % 4 === 0 || n === 11) note(next, root, 0.046, beat * 3.8, 'triangle');
      if (n % 4 === 0 && (!s || n === 0 || n === 8)) note(next, 47, 0.085, 0.16, 'sine', 32);
      if (n % 4 === 2) note(next, 100, 0.005, 0.067, 'triangle', 880);
      if (n % 2 === 0) {
        const pitch = (s ? [7, 10, 14, 17, 19, 17, 14, 10] : [0, 7, 12, 15, 12, 7, 10, 7])[n / 2];
        note(next, root + 12 + pitch, 0.023, beat * (s ? 5 : 2.6), s ? 'sine' : 'triangle');
      }
      if (!n) for (const interval of [12, 15, 19]) note(next, root + interval, 0.014, beat * 15, 'sine');
      step++;
      next += beat;
    }
  };
})();
