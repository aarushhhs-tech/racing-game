'use strict';
// Playback uses sampled transforms. Physics, career rewards and the race clock stay frozen.
(() => {
  const layer = document.createElement('div');
  layer.id = 'film';
  document.body.append(layer);
  layer.innerHTML = `<div id="curtain"></div><div id="frame"></div><div id="feature"></div><div id="lights"></div><div id="split"></div><div id="fxedge"></div><div id="lens"></div><div id="filmbar" hidden></div>`;
  const label = $('feature'),
    panel = $('filmbar'),
    lights = $('lights');
  const ramp = (t) => clamp(t, 0, 1) ** 2 * (3 - 2 * clamp(t, 0, 1));
  let run = [],
    mode = null,
    at = 0,
    angle = 0,
    view = null,
    prev = 0,
    displayed = false,
    elapsed = 0,
    lastGear = 1,
    shove = 0,
    rollout = 0,
    boost = 0,
    oldPlace = 1,
    rotation = 0,
    wasGas = 0,
    blink = '',
    hold = 0,
    capture = false,
    still = null,
    skipped = false,
    exitPhoto,
    prevLap = 0;
  let best = [],
    ghost;
  const flick = (el, k) => {
    el.classList.remove(k);
    void el.offsetWidth;
    el.classList.add(k);
  };
  ext.wipe = () => {
    if (profile.cinema) flick($('curtain'), 'cut');
  };
  const strap = (top, text, sub = '') => {
    label.innerHTML = '<span>' + top + '</span><h1>' + text + '</h1><strong>' + sub + '</strong>';
    flick(label, 'in');
  };
  function tip(title, small) {
    if (!profile.cinema) return;
    $('split').innerHTML = '<b>' + title + '</b> ' + small;
    flick($('split'), 'pulse');
  }
  let busyUntil = 0,
    busyPower = 0;
  function vibrate(size = 0.28, duration = 90) {
    if (!gamepadActive || !profile.vibration) return;
    // Stronger and longer than before. A weak buzz never cuts off a bigger hit.
    const power = clamp(size * 2 + 0.15, 0, 1),
      now = performance.now();
    if (now < busyUntil && power < busyPower) return;
    duration *= 1.7;
    busyUntil = now + duration;
    busyPower = power;
    try {
      let a = controllers.active?.vibrationActuator;
      a?.playEffect('dual-rumble', {
        duration,
        weakMagnitude: clamp(power * 1.2, 0, 1),
        strongMagnitude: power,
      })?.catch(() => {});
    } catch {}
  }
  ext.rumble = vibrate;
  ext.impact = (v) => {
    vibrate(min(1, v / 30), 320);
    // A second thud after heavy crashes.
    if (v > 18) setTimeout(() => vibrate(0.5, 140), 620);
    if (profile.cinema) flick($('fxedge'), 'impact');
  };
  function reel() {
    return [player, ...rivals].map((p) => ({
      x: p.x,
      z: p.z,
      y: p.y,
      yaw: p.yaw,
      pitch: p.pitch || 0,
      roll: p.roll || 0,
      steer: p.steer || 0,
      load: p.load || 0,
      v: p.v,
      drift: p.drift || 0,
      damage: p.damage || 0,
      brake: !!p.brake,
      boost: !!p.boost,
      done: !!p.done,
    }));
  }
  function sample(t, track) {
    let a = 0,
      b = track.length - 1;
    while (a + 1 < b) {
      let m = (a + b) >> 1;
      if (track[m][0] <= t) a = m;
      else b = m;
    }
    let [l, start] = track[a],
      [r, end] = track[b],
      f = clamp((t - l) / (r - l || 1), 0, 1);
    return start.map((one, i) => {
      let two = end[i];
      if (!two || dist(one, two) > 12) return one;
      let data = { ...one };
      for (let name in data) if (typeof data[name] === 'number') data[name] = mix(one[name], two[name], f);
      data.yaw = one.yaw + delta(two.yaw - one.yaw) * f;
      return data;
    });
  }
  function showButtons(body) {
    panel.innerHTML = body;
    panel.hidden = !body;
  }
  const tool = (id, name) => '<button data-film="' + id + '">' + name + '</button>';
  function stop() {
    if (mode && still) {
      [player, ...rivals].forEach((p, i) => {
        if (still[i]) Object.assign(p, still[i]);
        if (p.car) p.car.visible = !p.done;
      });
      pose(car, player, 0);
    }
    still = null;
    mode = null;
    runEnd();
    openMenu('results');
  }
  function runEnd() {
    showButtons('');
    label.innerHTML = '';
    lights.innerHTML = '';
    layer.classList.remove('wide', 'grid');
    document.body.classList.remove('boosting', 'wanted', 'cab');
    hud.classList.remove('grid');
    $('frame').style.opacity = '';
    blink = '';
    rollout = 0;
    hold = 0;
  }
  ext.clear = () => {
    runEnd();
    run = [];
    best = [];
    if (ghost) ghost.visible = false;
    ext.clearEvent?.();
  };
  ext.start = (r) => {
    ext.wipe();
    r.t = profile.cinema ? -5 : -3;
    skipped = false;
    lastGear = 1;
    oldPlace = 1;
    prevLap = 0;
    run = [[0, reel()]];
    elapsed = 0;
    displayed = false;
    if (profile.ghost && !r.e.custom) {
      best = read('lumaGhost' + r.e.id, []);
      if (best.length && !ghost) {
        ghost = vehicle({ ...profile.garage[profile.car], color: '#30faff' }, false);
        const replayCar=ghost;
        const trace=new T.MeshBasicMaterial({color:0x55faff,wireframe:true,
          transparent:true,depthWrite:false,opacity:.13});
        const tintGhost=()=>replayCar.traverse(o=>{if(o.isMesh)o.material=trace;});
        if (ghost.userData.ready) ghost.userData.ready.then(tintGhost);
        else tintGhost();
        ghost.visible = false;
      }
    }
    ext.onGrid?.(r);
  };
  ext.record = (dt) => {
    if (run.length < 14400 && race.t - run.at(-1)[0] >= 1 / 30) run.push([race.t, reel()]);
  };
  ext.gate = (r) => {
    if (r.cp === r.checkpoints.length - 1 && r.lap === r.e.laps) return;
    let lap = r.cp === r.checkpoints.length - 1;
    if (lap || r.t - prevLap > 2.8) {
      tip(lap ? 'FINAL LAP' : 'GATE ' + (r.cp + 1) + ' / ' + r.checkpoints.length, timer(r.lapTime));
      prevLap = r.t;
      tone(lap ? 875 : 692, 0.12);
    }
  };
  ext.done = (r, s) => {
    run.push([r.t, reel()]);
    if (s.record && !ext.sandbox && !r.e.custom) {
      let compact = run
        .filter((x, i) => i % 4 === 0 || i === run.length - 1)
        .map(([t, [p]]) => [
          +t.toFixed(3),
          [
            {
              x: +p.x.toFixed(2),
              y: +p.y.toFixed(2),
              z: +p.z.toFixed(2),
              yaw: +p.yaw.toFixed(3),
              pitch: +p.pitch.toFixed(3),
              v: 0,
            },
          ],
        ]);
      try {
        localStorage.setItem('lumaGhost' + r.e.id, JSON.stringify(compact));
      } catch {}
    }
    ext.awards?.(r, s);
    if (ghost) ghost.visible = false;
    vibrate(0.6, 240);
    if (s.win) {
      tone(550, 0.55);
      setTimeout(() => tone(831, 0.45), 135);
      setTimeout(() => tone(1100, 0.65), 260);
      ext.cheer?.();
    }
    if (!profile.cinema) return false;
    playback('finish');
    return true;
  };
  ext.replayReady = () => run.length > 2;
  ext.replay = () => playback('watch');
  let cutIn = 0,
    cutOut = 0,
    rate = 1,
    sequence = [],
    editing = false;
  function playback(kind) {
    cutIn = 0;
    cutOut = run.at(-1)[0];
    rate = 1;
    sequence = [];
    editing = false;
    mode = kind;
    at = 0;
    angle = 0;
    view = null;
    still = reel();
    state = 'show';
    menuOff();
    hud.hidden = true;
    layer.classList.add('wide');
    raceGate.visible = false;
    car.visible = true;
    particles.length = 0;
    if (kind === 'finish') {
      strap(
        race.e.name + ' &nbsp; / &nbsp; ' + timer(race.t),
        race.close ? 'PHOTO FINISH' : summary.title,
        summary.win ? 'FINISH &nbsp; • &nbsp; PORT LUMA' : 'FINISH',
      );
      showButtons(tool('skip', 'Skip  ↵'));
      for (let s of [-1, 1])
        for (let i = 0; i < 43; i++) {
          const p = player;
          puff(
            p.x + cos(p.yaw) * s * 3,
            p.y + 2,
            p.z + sin(p.yaw) * s * 3,
            pick(neon),
            0.125,
            1.9 + Math.random(),
            'part',
            Math.random() * 12 - 6,
            8 + Math.random() * 10,
            Math.random() * 10 - 5,
          );
        }
    } else {
      showButtons(
        '<span class="chip cyan">REPLAY</span><input type="range" id="seek" aria-label="Replay position" step=".01" min="0" max="' +
          run.at(-1)[0] +
          '">' +
          tool('hold', 'Pause') +
          tool('angle', 'Camera · C') +
          tool('rate', '1×') +
          tool('in', 'Set in') +
          tool('out', 'Set out') +
          tool('cut', 'Add cut') +
          tool('preview', 'Loop edit') +
          tool('reset', 'Reset') +
          tool('skip', 'Done'),
      );
      $('seek').oninput = (e) => {
        at = +e.target.value;
      };
      hold = 0;
    }
  }
  function cycleFilm() {
    if (mode === 'watch') {
      editing = false;
      angle = (angle + 1) % 4;
      panel.querySelector('[data-film=preview]').textContent = 'Loop edit';
      panel.querySelector('[data-film=angle]').textContent =
        ['Chase', 'Nose', 'Aerial', 'Side'][angle] + ' · C';
    }
  }
  function skip() {
    if (state === 'show') {
      stop();
      return;
    }
    if (state === 'ride') {
      ext.leaveRide();
      return;
    }
    if (state === 'photo') {
      closePhoto();
      return;
    }
    if (state === 'drive' && race?.t < 0) {
      race.t = -0.06;
      skipped = true;
      lights.innerHTML = '';
      label.innerHTML = '';
      showButtons('');
      layer.classList.remove('wide');
      hud.classList.remove('grid');
      blink = '';
    }
  }
  function look(p, relative, back, height, fov, aim = 0.73, side = 0) {
    let a = p.yaw + relative;
    let x = p.x - sin(a) * back + cos(p.yaw) * side,
      z = p.z + cos(a) * back + sin(p.yaw) * side;
    for (let i = 0; i < 8 && obstruction(x, z, p.y + height, 0.35); i++) {
      x = mix(x, p.x, 0.18);
      z = mix(z, p.z, 0.18);
    }
    cam.position.set(x, p.y + height - (p.pitch || 0) * back * cos(relative), z);
    lookPoint.set(p.x, p.y + aim, p.z);
    cam.fov = fov + (W < H ? 15 : 0);
    cam.updateProjectionMatrix();
    car.visible = true;
  }
  function filmTick(dt) {
    if (!mode) return;
    if (!hold) at += dt * rate;
    if (mode === 'watch' && editing) {
      if (at >= cutOut || at < cutIn) at = cutIn;
      angle = sequence.filter((c) => c.at <= at).at(-1)?.angle ?? 0;
    }
    let t = at,
      end = run.at(-1)[0];
    if (mode === 'finish') {
      if (at > 3.25) {
        stop();
        return;
      }
      t = max(
        0,
        end -
          (at < 1.32
            ? 0.45 * (1 - ramp(at / 1.32))
            : at < 1.48
              ? 1.45
              : 1.45 * (1 - ramp((at - 1.48) / 1.76))),
      );
    } else {
      if (at > end) {
        at = end;
        hold = 1;
        $('filmbar').querySelector('[data-film=hold]').textContent = 'Play';
      }
      if ($('seek')) $('seek').value = at;
    }
    if (mode === 'finish' && race.close) t = max(0, end - 0.72 + min(at, 2.9) * 0.25);
    let actors = sample(t, run);
    [player, ...rivals].forEach((p, i) => Object.assign(p, actors[i]));
    pose(car, player, hold ? 0 : dt * (mode === 'finish' ? 0.45 : 1));
    if (mode === 'finish') {
      if (race.close) look(player, PI / 2, 13, 2.75, 39, 1.1);
      else if (at < 1.32) look(player, 1.02 + at * 0.57, 5.5 + at * 0.62, 1.1 + at * 0.67, 50);
      else
        look(player, -2.42 + 0.52 * ramp((at - 1.32) / 1.92), 7.8 - 2 * ramp((at - 1.32) / 1.92), 1.35, 46);
    } else if (angle === 0) look(player, -0.43 * sin(at * 0.87), 8.6, 3.15, 59, 1);
    else if (angle === 1) look(player, 2.32 + 0.54 * sin(at * 0.73), 6.8, 1.08, 49);
    else if (angle === 2) look(player, 0, 4, 18, 54, 0);
    else look(player, PI / 2, 8.5, 1.2, 46, 0.86);
  }
  function cameraGrid(r, input) {
    let t = r.t;
    if (!displayed) {
      displayed = true;
      showButtons(tool('skip', 'Skip intro  ↵'));
      layer.classList.add('wide');
      if (t < -3)
        strap(
          cityNames[r.e.d] + ' &nbsp; / &nbsp; ' + r.e.type,
          escapeHTML(r.e.name),
          r.e.boss
            ? 'RIVAL &nbsp; / &nbsp; ' + r.e.boss
            : rivals.length
              ? rivals.map((a) => a.name).join(' &nbsp; / &nbsp; ')
              : r.e.solo
                ? 'SOLO  •  MESA PARK'
                : 'TARGET &nbsp; / &nbsp; ' + r.e.goal + ' PTS',
        );
    }
    if (t < -3) {
      hud.classList.add('grid');
      let f = ramp((t + 5) / 2);
      if (f < 0.38 && rivals.length) look(rivals[0], PI + 0.45 + f, 5.6, 0.78 + f, 51, 0.75);
      else look(player, PI - 0.43 - 0.84 * f, 8.3 - 3.5 * f, 1.9 - 1.09 * f, 53, 0.71, -1.25 * (1 - f));
      return;
    }
    hud.classList.remove('grid');
    layer.classList.remove('wide');
    label.innerHTML = '';
    let step = clamp(Math.ceil(-t), 0, 3);
    if (blink !== step) {
      blink = step;
      lights.innerHTML =
        '<div class="tree ' +
        (step ? '' : 'green') +
        '">' +
        [3, 2, 1].map((n) => '<i class="' + (n >= step ? 'lit' : '') + '"></i>').join('') +
        '</div><em>' +
        (step || 'GO') +
        '</em>';
      flick(lights, 'beat');
      if (step) vibrate(0.12, 55);
      else {
        showButtons('');
        vibrate(0.51, 190);
        ext.cheer?.();
        tone(960, 0.26);
      }
    }
    if (t < 0 && profile.cinema && !skipped) {
      let f = ramp((t + 3) / 2.45);
      if (f < 1) {
        let target = cam.position.clone(),
          marker = lookPoint.clone(),
          targetFov = cam.fov;
        look(player, 0.68 - 0.63 * f, 5.8 + f * 1.6, 1.1 + f * 1.8, 49);
        let k = ramp((f - 0.5) * 2);
        cam.position.lerp(target, k);
        lookPoint.lerp(marker, k);
        cam.fov = mix(cam.fov, targetFov, k);
        cam.updateProjectionMatrix();
      }
      if (input.gas && Math.random() < 0.13) exhaust();
    }
    if (t >= 0 && t < 0.75 && input.gas && profile.cinema) {
      for (let s of [-1, 1])
        puff(
          player.x + cos(player.yaw) * s * 0.8 - sin(player.yaw) * 1.5,
          player.y + 0.27,
          player.z + sin(player.yaw) * s * 0.8 + cos(player.yaw) * 1.5,
          0xb6d5ff,
          1.38,
          0.84,
          'smoke',
          s,
          1,
          0,
        );
    }
  }
  function exhaust() {
    for (let s of [-1, 1])
      puff(
        player.x + cos(player.yaw) * s * 0.62 - sin(player.yaw) * 2.34,
        player.y + 0.26,
        player.z + sin(player.yaw) * s * 0.62 + cos(player.yaw) * 2.34,
        0xff7a15,
        0.69,
        0.14,
        'flame',
        -3 * sin(player.yaw),
        0,
        3 * cos(player.yaw),
      );
  }
  ext.motion = (dt, input) => {
    let p = player;
    if (race && race.t < 0.78) cameraGrid(race, input);
    else if (lights.innerHTML || hud.classList.contains('grid')) runEnd();
    if (race && race.place < oldPlace && race.t > 2) tip('OVERTAKE', 'P' + race.place);
    oldPlace = race?.place || 1;
    if (ghost) {
      ghost.visible = !!(race && profile.ghost && best.length && race.t > 0.8 && race.t < best.at(-1)[0]);
      if (ghost.visible) pose(ghost, sample(race.t, best)[0], dt);
    }
    if (!foot) {
      if (lastGear !== p.gear && p.v > 10) {
        vibrate(0.19, 58);
        shove = 0.15;
        ext.pop?.();
        if (stats.cyl > 1) exhaust();
      }
      if (wasGas && !input.gas && p.v > 22 && stats.cyl > 1) {
        ext.release?.();
        exhaust();
      }
      lastGear = p.gear;
      wasGas = input.gas;
      if (!boost && p.boost) vibrate(0.45, 260);
      boost = p.boost;
    }
    document.body.classList.toggle('cab', profile.camera === 2 && !foot && !explosion && !keys.KeyI && !pad.rear);
    $('wheel').style.transform = 'rotate(' + p.steer * 77 + 'deg)';
    document.body.classList.toggle('boosting', !!p.boost && profile.cinema);
    document.body.classList.toggle('wanted', !!police.heat && profile.cinema);
    if (profile.cinema && (!race || race.t >= 0) && !foot) {
      let push = shove * clamp(p.v / 30, 0, 1);
      shove = max(0, shove - dt);
      cam.position.y += push * 0.3 + sin(clock * 19) * clamp(p.v / 70, 0, 1) * 0.012;
      cam.position.x += cos(focusYaw) * p.drift * 0.48 + sin(focusYaw) * push;
      cam.position.z += sin(focusYaw) * p.drift * 0.48 - cos(focusYaw) * push;

      if (dist(p, home) > 15) rollout = 0;
      if (rollout > 0) {
        rollout = max(0, rollout - dt);
        let u = ramp(rollout / 0.88);
        cam.position.lerp(prev.camera, u);
        lookPoint.lerp(prev.target, u);
        cam.fov = mix(cam.fov, prev.fov, u);
        cam.setViewOffset(W, H, prev.dx * u, prev.dy * u, W, H);
        if (!rollout) cam.clearViewOffset();
      }
    }
  };
  hud.insertAdjacentHTML('beforeend', '<div id="dash"><div id="wheel"><b>///</b></div></div>');
  ext.depart = () => {
    if (profile.cinema) {
      rollout = 0.88;
      prev = {
        camera: cam.position.clone(),
        target: lookPoint.clone(),
        fov: cam.fov,
        dx: W / H < 0.8 ? 0 : -W * 0.178,
        dy: W / H < 0.8 ? H * 0.076 : -H * 0.012,
      };
    }
  };
  ext.reveal = (buy) => {
    if (!profile.cinema) return;
    rotation = buy ? 1.6 : 0.51;
    garageYaw = buy ? 2.42 : 1.07;
    if (buy) {
      ext.wipe();
      tip('NEW CAR', carName(garageIndex));
      tone(835, 0.5);
    }
  };
  ext.showroom = (dt) => {
    if (rotation > 0) {
      rotation = max(0, rotation - dt);
      garageYaw = approach(garageYaw, 0.64, 3.2, dt);
    }
  };
  ext.screen = (next) => {
    if (next === 'map' || next === 'night') ext.wipe();
    if (next !== 'results') {
      showButtons('');
      displayed = false;
    }
    document.body.classList.remove('cab', 'boosting', 'wanted');
    if (next === 'pause') {
      layer.classList.remove('wide');
      lights.innerHTML = '';
      label.innerHTML = '';
      blink = '';
    }
  };
  ext.opened = (next) => {
    if (next === 'results') {
      if (profile.cinema) {
        let n = 0;
        const columns = menu.querySelectorAll('.metrics strong');
        function add() {
          if (state !== 'results' || !columns[0].isConnected) return;
          n = min(1, n + 0.045);
          columns[0].textContent = '+' + money(summary.cash * ramp(n));
          columns[1].textContent = '+' + round(summary.rep * ramp(n)) + ' REP';
          if (n < 1) requestAnimationFrame(add);
        }
        add();
        if (summary.unlocked.length) tip('UNLOCKED', summary.unlocked.join(' • '));
      }
    }
  };
  let pointer;
  ext.photo = () => {
    if ((race && race.t < 0) || explosion) return toast('Wait for the launch or recovery');
    exitPhoto = state;
    state = 'photo';
    menuOff();
    hud.hidden = true;
    car.visible = true;
    keys = {};
    $('toast').hidden = true;
    document.body.classList.remove('cab', 'boosting', 'wanted');
    view = {
      x: cam.position.x,
      y: cam.position.y,
      z: cam.position.z,
      yaw: angleTo(cam.position, lookPoint),
      pitch: Math.atan2(lookPoint.y - cam.position.y, dist(cam.position, lookPoint)),
      fov: cam.fov,
    };
    showButtons(
      '<span class="chip">DRONE　/　WASD • Q/E HEIGHT • DRAG • SCROLL</span>' +
        (!foot && !race && abs(player.v) < 1
          ? tool('hood', 'Engine') + tool('doors', 'Doors') + tool('boot', 'Trunk')
          : '') +
        tool('shot', 'Save PNG') +
        tool('skip', 'Exit'),
    );
  };
  function closePhoto() {
    runEnd();
    keys = {};
    frameNum = 0;
    if (exitPhoto === 'pause') openMenu('pause');
    else resume();
  }
  window.addEventListener('pointerdown', (e) => {
    if (state === 'photo' && !panel.contains(e.target)) pointer = [e.clientX, e.clientY];
  });
  window.addEventListener('pointermove', (e) => {
    if (pointer && state === 'photo') {
      view.yaw += (e.clientX - pointer[0]) * 0.005;
      view.pitch = clamp(view.pitch - (e.clientY - pointer[1]) * 0.005, -1.53, 1.53);
      pointer = [e.clientX, e.clientY];
    }
  });
  window.addEventListener('pointerup', () => (pointer = null));
  window.addEventListener('wheel', (e) => {
    if (state === 'photo') view.fov = clamp(view.fov + e.deltaY * 0.03, 19, 106);
  });
  function photoTick(dt) {
    const f = view,
      dp = (keys.KeyW || 0) - (keys.KeyS || 0) + (gamepadActive ? f.forward || 0 : 0),
      ds = (keys.KeyD || 0) - (keys.KeyA || 0) + (gamepadActive ? f.side || 0 : 0),
      speed = (keys.ShiftLeft ? 32 : 7) * dt;
    if (gamepadActive) {
      f.yaw += dt * (f.pan || 0) * 2;
      f.pitch -= dt * (f.tilt || 0);
    }
    f.yaw += ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * dt;
    f.pitch = clamp(f.pitch + ((keys.ArrowUp || 0) - (keys.ArrowDown || 0)) * dt, -1.53, 1.53);
    f.x += speed * (sin(f.yaw) * dp + cos(f.yaw) * ds);
    f.z += speed * (-cos(f.yaw) * dp + sin(f.yaw) * ds);
    const below = f.x > 672 && abs(f.z) < 40 && player.y < -6;
    f.y = clamp(
      f.y + speed * ((keys.KeyE || 0) - (keys.KeyQ || 0)),
      below ? -8.76 : 0.25,
      below ? -2.64 : 380,
    );
    cam.position.set(f.x, f.y, f.z);
    lookPoint.set(f.x + sin(f.yaw) * cos(f.pitch), f.y + sin(f.pitch), f.z - cos(f.yaw) * cos(f.pitch));
    cam.fov = f.fov;
    cam.updateProjectionMatrix();
  }
  panel.onclick = (e) => {
    const k = e.target.dataset.film;
    if (k === 'skip') skip();
    else if (mode !== 'watch' && state === 'photo' && ['hood', 'doors', 'boot'].includes(k)) {
      const index = ['doors', 'hood', 'boot'].indexOf(k);
      ext.inspect(index);
      const angle = player.yaw + [1.16, PI - 0.46, 0.52][index];
      const d = index === 0 ? 5.2 : 3.68;
      const along = [0, 1.28, -1.3][index];
      view.x = player.x - sin(angle) * d;
      view.z = player.z + cos(angle) * d;
      view.y = player.y + (index === 0 ? 1.65 : 2.54);
      const target = { x: player.x + sin(player.yaw) * along, z: player.z - cos(player.yaw) * along };
      view.yaw = angleTo(view, target);
      view.pitch = atan2(player.y + 0.87 - view.y, dist(target, view));
      view.fov = index === 0 ? 47 : 39;
    } else if (k === 'rate') {
      rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : rate === 0.25 ? 2 : 1;
      e.target.textContent = rate + '×';
    } else if (k === 'in' || k === 'out') {
      if (k === 'in' && at < cutOut - 0.1) cutIn = at;
      else if (k === 'out' && at > cutIn + 0.1) cutOut = at;
      else return toast('Keep at least 0.1 seconds between markers');
      e.target.textContent = k + ' ' + timer(at);
    } else if (k === 'cut') {
      editing = false;
      sequence = sequence.filter((c) => abs(c.at - at) > 0.04);
      sequence.push({ at, angle });
      sequence.sort((a, b) => a.at - b.at);
      e.target.textContent = 'Cuts · ' + sequence.length;
    } else if (k === 'preview') {
      editing = !editing;
      at = cutIn;
      hold = 0;
      panel.querySelector('[data-film=hold]').textContent = 'Pause';
      e.target.textContent = editing ? 'End loop' : 'Loop edit';
    } else if (k === 'reset') {
      const original = still;
      playback('watch');
      still = original;
    } else if (k === 'angle') cycleFilm();
    else if (k === 'hold') {
      hold = !hold;
      if (at >= run.at(-1)[0]) at = 0;
      e.target.textContent = hold ? 'Play' : 'Pause';
    } else if (k === 'shot') capture = true;
  };
  ext.after = () => {
    if (capture) {
      capture = false;
      renderer.domElement.toBlob((blob) => {
        if (!blob) return;
        ext.photoCredit?.();
        let link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'Apex-Shift-' + Date.now() + '.png';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 8000);
      });
    }
  };
  ext.pad = (g, hit, menuHit = hit) => {
    if (ext.overlay?.(g, menuHit)) return true;
    if (state === 'photo' && view) {
      const axis = (i) => (abs(g.axes[i] || 0) > 0.14 ? g.axes[i] : 0);
      view.pan = axis(2);
      view.tilt = axis(3);
      view.forward = -axis(1);
      view.side = axis(0);
    }
    if (state === 'show' || state === 'photo' || state === 'ride') {
      if (menuHit(1) || hit(9)) skip();
      else if (hit(3)) cycleFilm();
      else if (menuHit(0)) {
        if (state === 'photo') capture = true;
        else skip();
      }
      return true;
    }
    if (state === 'drive' && race?.t < 0 && hit(1)) {
      skip();
      return true;
    }
    return false;
  };
  ext.key = (code) => {
    if (ext.shortcut?.(code)) return true;
    if (['show', 'photo', 'ride'].includes(state)) {
      if (code === 'Escape' || code === 'Enter' || code === 'KeyV') skip();
      if (code === 'KeyC') cycleFilm();
      if (code === 'Space') {
        if (state === 'photo') capture = true;
        else panel.querySelector('[data-film=hold]')?.click();
      }
      return true;
    }
    if (state === 'drive' && code === 'KeyV') {
      ext.photo();
      return true;
    }
    if (code === 'Enter' && state === 'drive' && race?.t < 0) {
      skip();
      return true;
    }
    return false;
  };
  ext.tick = (dt) => {
    if (state === 'photo') photoTick(dt);
    else if (state === 'show') filmTick(dt);
    ext.updateNight?.(dt);
  };
  ext.rideControls = () => showButtons(tool('skip', 'Leave ride  ↵'));
  ext.closeTools = runEnd;
})();
