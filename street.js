'use strict';
(() => {
  const permanentCount = events.length;
  const tile = ext.tile,
    steps = [
      ['tag', 'Hot tag', 'Tag a rival before time runs out.'],
      ['hide', 'Hide & seek', 'Break line of sight on city streets.'],
      ['derby', 'Demolition derby', 'Outlast the other three cars.'],
      ['speed', 'Speed trap', 'Reach 125 mph through the runway gate.'],
      ['survive', 'Highway survival', 'Dodge traffic and beat your record.'],
      ['kart', 'Kart club', 'A low-slung time trial on the coast.'],
      ['championship', 'Underground cup', 'Three rounds • first place to advance.'],
    ];
  const jobs = [
    ['delivery', 'Late dinner', 'Deliver ramen in under 70 seconds.'],
    ['taxi', 'Night cab', 'Give a passenger a clean ride to the club.'],
    [
      'getaway',
      'Getaway driver',
      'Collect the passenger, reach Iron Yard, lose the police and stop at Aero Strip.',
    ],
    ['tour', 'Coast courier', 'Make all five stops for a $10,000 payout.'],
  ];
  const jobGroup = (list) =>
    '<div class=tiles>' + list.map(([k, t, m]) => tile('run~' + k, t, m)).join('') + '</div>';
  ext.sheets.runs = () =>
    jobGroup(steps) +
    '<div class=explain><b>Choose a new objective</b><p>Press X to leave a challenge. Your best highway distance is ' +
    (profile.night.highway || 0) +
    ' m.</p></div>';
  ext.sheets.jobs = () => jobGroup(jobs);
  const messages = document.createElement('div');
  messages.id = 'mission';
  hud.append(messages);
  const gate = new T.Group();
  scene.add(gate);
  gate.visible = false;
  for (let s of [-1, 1]) {
    box(gate, s * 5, 2.35, 0, 0.18, 4.7, 0.17, 0xffe453, false);
    lamp(gate, s * 5, 3, 0, 0xffff55, 4);
  }
  const targetSign = mesh(gate, planeGeo, painted('STOP HERE', 512, 112, '#080b21', '#ffdd38'), 0, 4.8, 0);
  targetSign.scale.set(8, 1.5, 1);
  const foes = [0, 1, 2].map((i) => {
    let m = vehicle({ ...profile.garage[[2, 3, 9][i]], color: ['#ff472b', '#6b77ff', '#ffd548'][i] }, false);
    m.visible = false;
    let light = lamp(m, 0, 2.6, 0, 0xff2135, 3);
    return { car: m, light };
  });
  const kart = new T.Group();
  scene.add(kart);
  kart.visible = false;
  box(kart, 0, 0.23, 0, 1.3, 0.21, 2.1, 0x222235);
  box(kart, 0, 0.46, 0, 1.36, 0.3, 1.24, 0xfb4523);
  box(kart, 0, 0.6, 0.72, 0.81, 0.57, 0.42, 0x212132);
  box(kart, 0, 0.74, 0, 0.51, 0.6, 0.31, 0x151423);
  let helmet = mesh(kart, new T.SphereGeometry(0.275, 12, 9), material(0xc1f528), 0, 1.18, 0);
  box(kart, 0, 1.21, -0.2, 0.42, 0.14, 0.15, 0x171633);
  for (let side of [-1, 1]) {
    for (let z of [-0.79, 0.79]) {
      let tire = mesh(kart, tireGeo, material(0x080c1c), side * 0.71, 0.255, z);
      tire.rotation.z = PI / 2;
      tire.scale.set(0.25, 0.28, 0.25);
    }
    box(kart, 0.58 * side, 0.37, 1.1, 0.29, 0.08, 0.09, 0xff2566, false);
  }
  let job = null,
    clockMsg = '',
    meetTime = 55,
    chaseWait = 0,
    invite = null,
    special = null,
    cup = 0;
  function restore() {
    if (!special) return;
    profile.garage[3] = special.original;
    setVehicle(profile.car);
    special = null;
  }
  function clear() {
    gate.visible = false;
    kart.visible = false;
    messages.innerHTML = '';
    clockMsg = '';
    ext.target = null;
    for (let f of foes) f.car.visible = false;
    if (job) {
      aimAt(null);
      player.v = 0;
      car.visible = true;
      stats = specs(profile.car);
      job = null;
    }
  }
  function end(ok, text, amount = 0) {
    let id = job?.id;
    if (!id) return;
    if (id === 'survive') profile.night.highway = max(profile.night.highway || 0, floor(job.travel));
    clear();
    save();
    if (ok) {
      profile.night.completed[id] = (profile.night.completed[id] || 0) + 1;
      ext.reward(text, amount, round(amount / 125));
      tone(850, 0.5);
    } else {
      toast(text, 3);
      tone(176, 0.39);
    }
  }
  function setTarget(target, name = 'STOP HERE') {
    job.dest = target;
    ext.target = target;
    aimAt(target);
    gate.position.set(target.x, target.y || 0, target.z);
    gate.visible = true;
    targetSign.material = painted(name, 512, 112, '#080b21', '#ffdd38');
  }
  function startEvent(e, key, overrides = {}) {
    ext.goCity();
    clear();
    let custom = {
      ...e,
      ...overrides,
      custom: key,
      id: permanentCount,
      prize: overrides.prize || 4500,
      rep: overrides.rep || 50,
    };
    custom.start = custom.route.points[0];
    custom.distance = custom.route.length * custom.laps;
    events[permanentCount] = custom;
    beginRace(custom);
  }
  ext.specialRace = startEvent;
  function stage() {
    let idx = [0, 3, 7][cup],
      e = events[idx];
    startEvent(e, 'cup', {
      name: 'Cup ' + (cup + 1) + '/3 • ' + e.name,
      prize: cup === 2 ? 32000 : 8500,
      rep: 125,
    });
  }
  ext.finishJob = (r, s) => {
    let key = r.e.custom;
    if (!key) return;
    if (s.win) profile.night.completed[key] = (profile.night.completed[key] || 0) + 1;
    if (key === 'cup' && s.win && cup < 2) {
      s.next = true;
      s.note = 'Round cleared • Continue to race ' + (cup + 2);
    }
    if (key === 'cup' && cup === 2 && s.win) {
      s.note = 'Underground champion';
      profile.night.champion = true;
    }
    if (key === 'risk' && r.e.stake != null) {
      let i = r.e.stake;
      if (s.win) {
        let target = [3, 2, 6, 9, 11, 14, 13].find((n) => !profile.owned.includes(n));
        if (target != null) {
          profile.owned.push(target);
          s.note = 'Won ' + profile.garage[target].name;
        } else {
          profile.cash += 25000;
          s.cash += 25000;
          s.note = 'Full collection • Bonus payout';
        }
      } else if (i !== profile.car && i !== 15 && i !== 1 && profile.owned.includes(i)) {
        profile.owned.splice(profile.owned.indexOf(i), 1);
        s.note = 'Lost ' + profile.garage[i].name + ' to Vex';
      }
      r.e.stake = null;
    }
  };
  ext.clearEvent = () => {
    if (race?.e.custom) {
      events.length = permanentCount;
      selected = 0;
      restore();
    }
  };
  function start(id) {
    if (id === 'custom') {
      let route = ext.course();
      if (!route || route.length < 90) return toast('Select at least two locations');
      return startEvent(events[3], id, { name: 'Your route', route, d: 0 });
    }
    if (id === 'championship') {
      cup = 0;
      return stage();
    }
    if (id === 'risk') {
      let i = ext.stakeCar();
      if (!profile.owned.includes(i) || [1, 15, profile.car].includes(i)) return;
      return startEvent(events[2], id, { name: 'Pink slips', stake: i });
    }
    if (id === 'scrap') {
      startEvent(events[3], id, { name: 'Junkyard sprint' });
      const orig = profile.garage[3];
      special = { original: orig };
      let test = { ...orig, e: 0, tune: {}, levels: [...ext.budget(), 0, 0] };
      profile.garage[3] = test;
      setVehicle(3);
      profile.garage[3] = orig;
      return;
    }
    let arena = id === 'tag' || id === 'derby';
    let start = arena
      ? point(-508, 747)
      : id === 'speed'
        ? point(-521, 900)
        : id === 'kart'
          ? point(0, 658)
          : id === 'survive'
            ? along(loopPath, 0)
            : id === 'hide'
              ? home
              : id === 'tour'
                ? siteBy('gas')
                : id === 'taxi'
                  ? siteBy('casino')
                  : siteBy('ramen');
    ext.goCity(
      start,
      arena ? 0 : id === 'speed' ? PI / 2 : id === 'kart' ? PI : id === 'survive' ? start.yaw : 0,
    );
    job = {
      id,
      t: 0,
      next: 0,
      travel: 0,
      touch: 0,
      it: -1,
      slow: 0,
      limit: {
        tag: 36,
        derby: 110,
        hide: 60,
        delivery: 70,
        taxi: 75,
        getaway: 105,
        tour: 225,
        kart: 59,
        speed: 25,
        survive: Infinity,
      }[id],
    };
    if (id === 'kart') {
      stats = { ...stats, accel: 10, maxV: 31, grip: 1.43 };
      kart.visible = true;
    }
    if (id === 'survive') aimAt(null);
    if (id === 'speed') setTarget(point(313, 900), '125 MPH');
    if (id === 'kart') {
      job.stops = [
        point(0, 790),
        point(208, 832),
        point(370, 779),
        point(370, 705),
        point(281, 624),
        point(82, 634),
        point(0, 650),
      ];
      setTarget(job.stops[0], 'KART GATE');
    }
    if (id === 'getaway') {
      job.stops = [siteBy('dealer'), siteBy('yard'), siteBy('hangar')];
      setTarget(job.stops[0], 'PICKUP');
    }
    if (id === 'delivery' || id === 'tour' || id === 'taxi') {
      job.stops =
        id === 'tour'
          ? ['dealer', 'ramen', 'pier', 'villa', 'hangar'].map(siteBy)
          : [siteBy(id === 'taxi' ? 'club' : 'casino')];
      setTarget(job.stops[0]);
    }
    if (arena || id === 'hide')
      for (let i = 0; i < foes.length; i++) {
        let a = foes[i];
        Object.assign(a, {
          x: arena ? -540 + i * 31 : 140 * (i - 1),
          z: arena ? 695 : 280,
          y: 0,
          yaw: PI,
          v: 0,
          damage: 0,
          hit: 0,
          route: [],
          next: 0,
        });
        a.car.visible = true;
      }
    resetPolice();
    boostLeft = stats.nitro;
    toast([...steps, ...jobs].find((a) => a[0] === id)?.[2] || 'Street challenge', 2.7);
  }
  ext.task = (a, v) => {
    if (a === 'run') {
      start(v);
      return true;
    }
    if (a === 'nextStage') {
      cup++;
      stage();
      return true;
    }
    return ext.work?.(a, v);
  };
  function ai(dt) {
    const { id, t } = job;
    let live = foes.filter((a) => a.damage < 100);
    if (id === 'derby' && !live.length) return end(true, 'Last car standing', 9700);
    if (id === 'hide' && t < 12) return;
    for (let a of live) {
      let i = foes.indexOf(a),
        d = dist(a, player),
        target = player;
      if (id === 'hide') {
        if (t > a.next || !a.route.length) {
          a.route = routeTo(a, player);
          a.next = t + 1.13;
        }
        while (a.route.length > 1 && dist(a, a.route[0]) < 15) a.route.shift();
        if (d > 25) target = a.route[0] || player;
        if (d < 5) return end(false, 'Found by the search team');
      } else {
        let turn = t * 0.27 + (i * TAU) / 3;
        if ((id === 'tag' && job.it !== i) || (id === 'derby' && d < 5 && a.hit > t))
          target = { x: -507 + cos(turn) * 32, z: 723 + sin(turn) * 34 };
      }
      a.yaw += clamp(delta(angleTo(a, target) - a.yaw), -dt * 2.95, dt * 2.95);
      a.v = approach(a.v, id === 'hide' ? 20 + i * 2 : id === 'derby' ? 11 : 16, 2, dt);
      a.x += sin(a.yaw) * a.v * dt;
      a.z -= cos(a.yaw) * a.v * dt;
      if (id === 'hide') {
        let road = surface(a);
        a.y = road.y;
        if (road.edge > 0) {
          a.x = mix(a.x, road.x, 0.18);
          a.z = mix(a.z, road.z, 0.18);
        }
      } else {
        a.x = clamp(a.x, -564, -450);
        a.z = clamp(a.z, 676, 770);
        if (d < 3.7 && t > job.touch) {
          job.touch = t + 1.45;
          a.hit = t + 1.45;
          a.yaw += PI;
          a.v = 10;
          if (id === 'tag') {
            if (job.it === -1) {
              job.it = i;
              awardFX('Tag passed');
            } else if (job.it === i) {
              job.it = -1;
              awardFX('You’re it!');
            }
          } else {
            a.damage += clamp(abs(player.v) * 1.82, 10, 75);
            if (profile.playerDamage) player.damage += clamp(21 - abs(player.v) * 0.53, 3, 20);
            player.hits = (player.hits || 0) + 1;
            player.v *= -0.37;
            shake = 0.44;
            rupture(a, a.damage >= 100);
            noise(0.26, 0.32);
            ext.rumble(0.67, 140);
            if (a.damage >= 100) a.car.visible = false;
            if (player.damage >= 100) {
              player.damage = 99;
              return end(false, 'Knocked out');
            }
          }
        }
      }
    }
  }
  function feed(text) {
    if (clockMsg === text) return;
    clockMsg = text;
    messages.innerHTML = text + ' <button id=endJob>Quit　X</button>';
    $('endJob').onclick = () => end(false, 'Challenge ended');
  }
  // Rival invitations arrive occasionally in free roam. Ignoring one never costs money.
  const invitation = document.createElement('button');
  invitation.id = 'inviteRun';
  invitation.hidden = true;
  hud.append(invitation);
  invitation.onclick = () => ext.runKey('KeyJ');
  function cancelInvite() {
    invite = null;
    invitation.hidden = true;
  }
  ext.onGrid = cancelInvite;
  function encounter(dt) {
    if (foot || police.heat || explosion || state !== 'drive') {
      cancelInvite();
      return;
    }
    if (invite) {
      invite.left -= dt;
      if (invite.left <= 0) cancelInvite();
      return;
    }
    meetTime -= dt;
    if (meetTime > 0) return;
    meetTime = 80 + Math.random() * 65;
    let i = pick([1, 3, 6, 7]);
    invite = { i, left: 16 };
    invitation.textContent =
      (gamepadActive ? 'D-pad right' : 'J') + ' / ' + events[i].name + ' • Rival invite • $8,000';
    invitation.hidden = false;
    tone(652, 0.21);
  }
  ext.survival = () => job?.id === 'survive';
  ext.free = (dt) => {
    if (!job) return encounter(dt);
    if (invite) cancelInvite();
    let j = job,
      id = j.id;
    j.t += dt;
    j.travel += abs(player.v) * dt;
    let t = j.t,
      sec = Math.ceil(j.limit - t);
    if (t >= j.limit) {
      let won = id === 'hide' || (id === 'tag' && j.it !== -1);
      return end(won, won ? (id === 'hide' ? 'Hidden until dawn' : 'Tag champion') : 'Time up', 5300);
    }
    if (['tag', 'derby', 'hide'].includes(id)) {
      ai(dt);
      if (!job) return;
      if (id !== 'hide' && (player.x > -437 || player.z > 784)) return end(false, 'Left the arena');
      feed(
        (id === 'tag'
          ? j.it === -1
            ? 'You’re it • Touch another car'
            : 'Stay away from the red beacon'
          : id === 'derby'
            ? foes.filter((a) => a.damage < 100).length + ' rivals left'
            : t < 12
              ? 'Hide • Search starts in ' + Math.ceil(12 - t)
              : 'Evade the search team') +
          '　' +
          sec +
          's',
      );
      return;
    }
    if (id === 'survive') {
      j.slow = player.v < 17 && t > 6 ? j.slow + dt : 0;
      if (j.slow > 3 || player.damage > 53 || surface(player).e.id !== 3) {
        return end(true, 'Highway • ' + floor(j.travel) + ' m', floor(j.travel * 1.8));
      }
      feed('SURVIVAL　' + floor(j.travel) + ' m • Keep above 38 mph');
      return;
    }
    const gap = dist(player, j.dest);
    if (id === 'speed' && player.x >= j.dest.x) {
      let mph = round(abs(player.v) * 2.237);
      let won = mph >= 125 && abs(player.z - 900) < 19;
      return end(won, 'Trap • ' + mph + ' mph' + (won ? '' : ' • Missed target'), 4800);
    }
    if (id === 'taxi' && player.damage > 26) return end(false, 'Passenger cancelled • Too much damage');
    if (id !== 'speed' && gap < (id === 'kart' ? 14 : 11) && (id === 'kart' || abs(player.v) < 3)) {
      if (id === 'getaway') {
        if (j.next === 0) addHeat(2);
        if (j.next === 2 && police.heat) {
          feed('Lose the pursuit before parking • ' + sec + 's');
          return;
        }
      }
      if (++j.next >= j.stops.length)
        return end(
          true,
          id === 'kart' ? 'Kart • ' + timer(t) : 'Job complete',
          id === 'getaway' ? 12800 : id === 'tour' ? 10000 : 4800,
        );
      setTarget(j.stops[j.next], id === 'kart' ? 'KART GATE' : 'STOP HERE');
      tone(815, 0.18);
    }
    feed(
      (j.dest.name || (id === 'kart' ? 'Kart gate ' + (1 + j.next) : '125 mph')) +
        ' • ' +
        round(gap) +
        ' m • ' +
        sec +
        's' +
        (gap < 18 && j.dest.name ? ' • Stop here' : ''),
    );
  };
  ext.runKey = (code) => {
    if (
      code === 'KeyJ' &&
      invite &&
      state === 'drive' &&
      !race &&
      !job &&
      !police.heat &&
      !foot &&
      !explosion
    ) {
      let e = events[invite.i];
      cancelInvite();
      startEvent(e, 'invite', { name: 'Flash • ' + e.name, prize: 8000, rep: 70 });
      return true;
    }
    if (!job) return false;
    if (code === 'KeyX') {
      end(false, 'Challenge ended');
      return true;
    }
    if (['KeyM', 'KeyT', 'Enter', 'KeyK', 'KeyF'].includes(code)) return true;
    return false;
  };
  ext.escapeJob = () => job?.id === 'getaway';
  ext.activeJob = () => !!job;
  ext.cancelJob = clear;
  ext.perFrame = (dt) => {
    if (!job) return;
    if (explosion) {
      clear();
      return;
    }
    if (state === 'drive') {
      for (let i = 0; i < foes.length; i++) {
        let a = foes[i];
        if (!a.car.visible) continue;
        pose(a.car, a, dt);
        a.light.visible = job.id === 'hide' || job.it === i;
      }
      if (job.id === 'kart') {
        kart.position.copy(car.position);
        kart.rotation.copy(car.rotation);
        car.visible = false;
      }
      if (gate.visible) gate.rotation.y = -focusYaw;
    }
  };
  // Emergency response, escalated at heat 3 and 4.
  const heli = new T.Group(),
    barrier = new T.Group();
  scene.add(heli, barrier);
  heli.visible = barrier.visible = false;
  box(heli, 0, 0, 0, 2.7, 2, 5, 0x152343);
  box(heli, 0, 0.2, -2, 2.5, 1.1, 1.4, 0x407db1);
  box(heli, 0, 0.4, 4, 0.55, 0.5, 5, 0x27394f);
  const rotor = box(heli, 0, 1.7, 0, 13, 0.11, 0.37, 0x121729);
  lamp(heli, 0, 1.2, 6, 0xff1943, 4);
  let beamLight = mesh(heli, new T.ConeGeometry(6, 21, 16, 1, true), beamMat, 0, -10, 0);
  for (let i = -5; i <= 5; i++) {
    box(barrier, i * 0.7, 0.45, 0, 0.68, 0.88, 0.53, i % 2 ? 0xf85c27 : 0xffffff, false);
    box(barrier, i * 0.7, 0.1, 1, 0.25, 0.24, 0.26, 0xc9ddff);
  }
  const cityTick = ext.nightScene;
  ext.nightScene = (dt) => {
    cityTick?.(dt);
    heli.visible = police.heat >= 3;
    if (heli.visible) {
      heli.position.set(player.x + 7 * sin(clock * 0.6), player.y + 21, player.z + 9 * cos(clock * 0.6));
      rotor.rotation.y = clock * 31;
    }
    if (police.heat < 4) {
      barrier.visible = false;
      chaseWait = 0;
      return;
    }
    chaseWait -= dt;
    if (chaseWait <= 0) {
      let q = surface({ x: player.x + sin(player.yaw) * 112, z: player.z - cos(player.yaw) * 112 });
      barrier.visible = true;
      barrier.position.set(q.x, q.y, q.z);
      barrier.rotation.y = -q.e.heading;
      chaseWait = 10;
      toast('Roadblock • Watch for spikes');
    }
    if (barrier.visible && dist(player, barrier.position) < 4.3) {
      barrier.visible = false;
      player.v *= 0.32;
      impact(24);
      toast('Spike strip • Speed lost');
    }
  };
})();
