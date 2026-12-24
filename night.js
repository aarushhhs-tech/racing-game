'use strict';
(() => {
  let page = 'discover',
    from = 'home',
    chosen = null,
    room = null,
    backProfile = null,
    minute = 5,
    angle = 0,
    ride = 0,
    openAt = 0;
  const choices = ['discover', 'places', 'play', 'build', 'crew'];
  const names = ['Tonight', 'Places', 'Games', 'Workshop', 'Friends'];
  const now = () => profile.night;
  const item = (k, name, note, tag = '↗', other = '') =>
    btn('n-' + k, '<span>' + name + '<small>' + note + '</small></span><i>' + tag + '</i>', 'tile ' + other);
  ext.tile = item;
  const titles = ['What’s on', 'Across the city', 'Play a round', 'Motor club', 'Private session'];
  const info = (title, note) => '<div class="explain"><h3>' + title + '</h3><p>' + note + '</p></div>';
  const cash = () =>
    '<span class="numbers lime" id="bill">' + money(profile.cash) + '  /  ' + profile.rep + ' REP</span>';
  const gameList = [
    ['blackjack', 'Blackjack', 'Beat the dealer to 21'],
    ['poker', 'Five-card poker', 'Pick your holds and draw'],
    ['basket', 'Hoops', 'Find the perfect release'],
    ['fish', 'Dock fishing', 'Land a moving target'],
    ['bowl', 'Bowling', 'Knock down the pins'],
    ['pool', 'Pool', 'Aim a shot and sink the rack'],
    ['dart', 'Darts', 'Three throws at the bull'],
    ['gym', 'Strength club', 'Build a rhythm and gain XP'],
  ];
  const card = ([k, n, m]) => item('game~' + k, n, m);
  const roulette = () => item('casino', 'Lucky Gate', 'Slots, roulette & race betting');
  const arcade = () => item('arcade', 'Arcade', 'Memory pads, shift & launch lights');
  function suggest() {
    return (
      '<div class="picks">' +
      [5, 15, 30].map((n) => btn('n-time~' + n, n + ' min', minute === n ? 'on' : '')).join('') +
      btn('n-pick', 'Surprise me ⤮', 'primary') +
      '</div>'
    );
  }
  function discover() {
    let date = new Date().toLocaleDateString('en-CA'),
      daily = now().date === date;
    return (
      suggest() +
      info(
        'Night shift',
        daily
          ? 'Daily bonus collected. Come back tomorrow.'
          : 'Finish a career race for today’s bonus of $2,000.',
      ) +
      '<div class=tiles>' +
      item('plus', 'Westline', 'Track, golf, getaway and crews', 'NEW', 'spotlight') +
      item('phone', 'Phone', 'Contacts, businesses and preferences', 'U') +
      item('rally', 'Pulse rally', 'Arcade • Keep the ball in play') +
      item('avatar', 'Your character', 'Outfit, hair, accessories & name') +
      item('quick', 'Quick play', 'Instant activities and daily challenges') +
      item('runs', 'Street challenges', 'Tag, derby, stealth & highway', '07', 'spotlight') +
      item('places', 'Find a venue', 'Get directions or walk straight in', '15') +
      item('badges', 'Driver profile', 'Achievements & recent payouts') +
      item('jobs', 'Work a shift', 'Taxi, delivery & time trials') +
      item('events', 'Race map', 'Rivals, ghosts & five bosses') +
      item('radio', 'Music', 'Use your Spotify link', 'P') +
      item('drone', 'Drone camera', 'Free flight & snapshots', 'V') +
      item(
        'sandbox',
        ext.sandbox ? 'Back to career' : 'Sandbox',
        ext.sandbox ? 'Discard sandbox changes' : 'All cars & upgrades. Separate session.',
      ) +
      item('crew', 'Private session', 'Cruise or race a friend') +
      '</div>' +
      '<div class="explain"><b>INBOX　/　' +
      now().relics.length +
      ' OF 6 CITY DIAMONDS</b><p>' +
      escapeHTML(
        now().logs[0] ||
          'Kai • Find all six gold diamonds to earn a $10,000 bonus. Look near the piers, hill climb and airstrip.',
      ) +
      '</p></div>'
    );
  }
  function places() {
    return (
      '<div class=tiles>' +
      sites
        .map((v) =>
          item(
            'find~' + v.id,
            v.name,
            v.info,
            round(dist(driverPos(), v)) + ' m',
            v === chosen ? 'picked' : '',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function placeInfo() {
    let s = chosen;
    return (
      info(s.name, s.info + '  •  ' + round(dist(driverPos(), s)) + ' m away') +
      '<div class=nav>' +
      primary('n-goto', 'Visit now') +
      btn('n-gps', 'Set GPS') +
      btn('n-places', 'All places') +
      '</div>'
    );
  }
  function games() {
    return (
      '<div class=tiles>' +
      item('game~golf', 'Pitch & putt', 'Three holes • wind and distance') +
      item('rally', 'Pulse rally', 'Keep the ball in play') +
      gameList.map(card).join('') +
      arcade() +
      roulette() +
      item('radio', 'Music', 'Spotify player') +
      item('ride', 'Observation wheel', 'Ride above the harbor') +
      '</div>'
    );
  }
  const enter = (k) => {
    page = k;
    focusIndex = -1;
    refresh();
    if ($('sheet')) $('sheet').scrollTop = 0;
  };
  ext.page = enter;
  function visitMenu() {
    let s = chosen,
      id = s.id;
    let items = {
      club: () =>
        item('radio', 'DJ booth', 'Play your music') +
        item('game~dart', 'Darts', 'Aim for the bull') +
        item('meet', 'Meet the crew', 'Vote on a local build'),
      casino: () =>
        item('wheel', 'Roulette', 'European wheel') +
        item('dice', 'High / Low', 'Roll two dice') +
        roulette() +
        card(gameList[0]) +
        card(gameList[1]),
      arcade: () => arcade() + gameList.slice(4, 7).map(card).join(''),
      courts: () =>
        card(gameList[2]) +
        card(gameList[7]) +
        info('Gym level ' + (1 + floor(now().xp / 5)), now().xp + ' workouts • Increase your sprint speed.'),
      shop: () =>
        item('tune', 'Build lab', 'Engine, gear ratios, body & dyno') +
        item('parts', 'Parts shop', 'Upgrade & repair') +
        item('business', 'Service desk', 'Take on a customer build'),
      ramen: () =>
        item('eat', 'Shoyu ramen', 'Refill nitro and recover 25 HP', '$35') +
        item('jobs', 'Courier desk', 'Deliver dinner orders'),
      dealer: () =>
        item('garage', 'Showroom', 'Buy, customize & drive') + item('meet', 'Car meet', 'Pick your favorite'),
      pier: () => card(gameList[3]) + item('jobs', 'Dispatch', 'Take a job'),
      cinema: () =>
        item('movie', 'Coast to Cloudrise', 'A scenic 3D short film') +
        item('drone', 'Free camera', 'Capture Port Luma'),
      yard: () =>
        item('business', 'Salvage lot', 'Buy, repair and sell') +
        item('junkyard', 'Junkyard sprint', 'Build with just $5,000'),
      park: () => item('ride', 'Sky ride', 'Take a spin above the beach') + arcade(),
      hangar: () =>
        item('run~speed', 'Radar trap', 'Hit 125 mph at the speed gate') +
        item('run~kart', 'Kart club', 'A lightweight kart time trial'),
      gas: () =>
        item('fuel', 'Nitro refill', 'Top off your tank', '$45') +
        item('jobs', 'Job board', 'Taxi and courier runs'),
      home: () => property('home', 18000),
      villa: () => property('villa', 65000),
    };
    return (
      '<div class="door" style="--venue:' +
      s.c +
      '"><div class=row><span class=eyebrow>PORT LUMA　/　VISITING</span>' +
      btn('back', 'Exit', 'ghost') +
      '</div><h2>' +
      s.name +
      '</h2>' +
      cash() +
      '<div class=tiles>' +
      items[id]() +
      '</div><button hidden class=primary id=floorPrompt></button><small>W / S walk　 A / D turn　 Esc exit</small></div>'
    );
  }
  function property(id, price) {
    if (!now().homes.includes(id))
      return item('house~' + id, 'Buy ' + chosen.name, 'Own this home and its garage', money(price));
    return (
      item('decor', 'Redecorate', 'Lighting, furniture & artwork') +
      item('avatar', 'Wardrobe', 'Change outfit') +
      item('garage', 'Private garage', profile.owned.length + ' cars') +
      item('spawn', 'Make home', 'Start free roam outside ' + chosen.name) +
      item('nap', 'Rest until dawn', 'Repair & recharge')
    );
  }
  ext.menu = () => {
    if (page === 'inside') return visitMenu();
    let active = choices.indexOf(page);
    if (active < 0)
      active = page === 'find' ? 1 : ['tune', 'business', 'junkyard', 'meet'].includes(page) ? 3 : 0;
    let body = (
      { discover, places, find: placeInfo, play: games }[page] || (() => ext.sheets?.[page]?.() || discover())
    )();
    return (
      '<section class="guide"><div class="row head"><b class=wordmark>PORT <i>LUMA</i></b>' +
      cash() +
      btn('back', 'Back', 'ghost') +
      '</div><div class="tabs">' +
      choices.map((s, i) => btn('n-' + s, names[i], active === i ? 'selected' : '')).join('') +
      '</div><div id=sheet><div class=row><h2>' +
      ({
        plus: 'Westline',
        avatar: 'Your character',
        quick: 'Quick play',
        decor: 'Your home',
        phone: 'Luma Link',
      }[page] || titles[active]) +
      '</h2><small class=cyan>' +
      (ext.sandbox ? 'SANDBOX' : 'CITY GUIDE') +
      '</small></div>' +
      body +
      '</div></section>'
    );
  };
  ext.meetNear = (p) => dist(p, meetSpot) < 19;
  ext.meetNow = () => {
    from = 'drive';
    page = 'meet';
    chosen = null;
    openMenu('night');
  };
  ext.visit = (s) => {
    if (race || police.heat || explosion) return;
    if (state !== 'night') from = state;
    chosen = s;
    ext.wipe();
    player.v = 0;
    player.boost = false;
    page = 'inside';
    buildInterior(s);
    ext.inside = s.id;
    openMenu('night');
    openAt = clock;
  };
  function openPhone() {
    if (race || police.heat || explosion || ext.activeJob?.()) return toast('Finish the run first');
    from = state;
    page = 'discover';
    chosen = null;
    openMenu('night');
  }
  function leaveRoom() {
    if (!room) return;
    ext.clearRoom?.();
    if (room.preview) removeCar(room.preview);
    scene.remove(room.group);
    townies.splice(room.start, room.n);
    room = null;
    ext.inside = null;
    cam.clearViewOffset();
    frameNum = 0;
    driver.visible = !!foot;
  }
  function out() {
    leaveRoom();
    keys = {};
    if (from === 'home') backHome();
    else if (from === 'pause') openMenu('pause');
    else resume();
  }
  ext.goCity = (loc, yaw = 0) => {
    leaveRoom();
    ext.closeTools();
    if ((from === 'home' && state === 'night') || state === 'home' || state === 'garage') enterCity();
    else resume();
    if (loc) {
      ext.closeTools();
      place(loc, yaw);
      aimAt(null);
      player.damage = 0;
    }
    $('toast').hidden = true;
    ext.wipe();
  };
  ext.back = () => {
    if (state !== 'night') return false;
    if (page === 'inside') {
      out();
      return true;
    }
    if (room) {
      page = 'inside';
      refresh();
      return true;
    }
    if (page === 'discover') out();
    else if (page === 'find') enter('places');
    else enter('discover');
    return true;
  };
  ext.shortcut = (code) => {
    if (code === 'KeyT' && ['drive', 'home', 'pause'].includes(state)) {
      openPhone();
      return true;
    }
    if (state === 'night' && code === 'KeyT') {
      out();
      return true;
    }
    if (ext.runKey?.(code)) return true;
    return false;
  };
  let focusButton;
  ext.overlay = (g, hit) => {
    const dialog = document.querySelector('#rally,#tableGame,#casino,.xpanel:not([hidden])');
    if (!dialog) return false;
    if (!g) return true;
    const buttons = [...dialog.querySelectorAll('button:not(:disabled)')];
    if (!buttons.length) return true;
    let i = buttons.indexOf(focusButton);
    if (i < 0) i = Math.max(0, buttons.indexOf(dialog.querySelector('[data-mini=tap]')));
    if (hit(12) || hit(14)) i = (i + buttons.length - 1) % buttons.length;
    if (hit(13) || hit(15)) i = (i + 1) % buttons.length;
    if (focusButton !== buttons[i]) {
      focusButton?.classList.remove('focus');
      focusButton = buttons[i];
      focusButton.classList.add('focus');
      focusButton.scrollIntoView({ block: 'nearest' });
    }
    if (hit(1))
      buttons
        .find(
          (b) =>
            b.id === 'leave' || b.dataset.act === 'exit' || ['Back', 'Leave', 'Hide'].includes(b.textContent),
        )
        ?.click();
    else if (hit(0)) focusButton.click();
    return true;
  };
  ext.map = (dot, ctx, xy, small) => {
    for (let s of sites) {
      if (small && dist(driverPos(), s) > 310) continue;
      let [x, y] = xy(s);
      ctx.fillStyle = s.c;
      ctx.fillRect(x - 2.6, y - 2.6, 5.2, 5.2);
      if (gps === s) {
        dot(s, 6, s.c);
        ctx.font = 'bold 11px monospace';
        ctx.fillText(s.name, x, y - 10);
      }
    }
    dot(meetSpot, 4, '#ff588c');
    if (ext.target) dot(ext.target, 5, '#fff257');
    ext.peerDot?.(dot);
  };
  function sandbox() {
    if (!ext.sandbox) {
      backProfile = JSON.stringify(profile);
      ext.sandbox = true;
      profile.owned = roster.map((_, i) => i);
      profile.rep = 99999;
      profile.cash = 999999999;
      for (let c of Object.values(profile.garage)) c.levels.fill(3);
    } else {
      for (const key of Object.keys(profile)) delete profile[key];
      Object.assign(profile, JSON.parse(backProfile));
      ext.sandbox = false;
      backProfile = null;
    }
    leaveRoom();
    backHome();
    toast(ext.sandbox ? 'Sandbox • Changes stay in this session' : 'Career restored');
  }
  ext.pay = (cost, task) => {
    if (profile.cash < cost) return toast('Need ' + money(cost - profile.cash) + ' more');
    profile.cash -= cost;
    task();
    save();
    if (state === 'night') refresh();
    ext.wallet();
  };
  ext.wallet = () => {
    let b = $('bill');
    if (b) b.textContent = money(profile.cash) + ' / ' + profile.rep + ' REP';
    if (state === 'home' || state === 'garage') refresh();
  };
  ext.reward = (message, cash, rep = 0) => {
    profile.cash += cash;
    profile.rep += rep;
    now().logs.unshift(message + '  +' + money(cash));
    now().logs.length = min(8, now().logs.length);
    save();
    toast(message + '  +' + money(cash), 3);
    ext.wallet();
  };
  ext.awards = (r, s) => {
    if (!r.e.custom && now().date !== new Date().toLocaleDateString('en-CA')) {
      now().date = new Date().toLocaleDateString('en-CA');
      profile.cash += 2000;
      s.cash += 2000;
      s.note += ' • Daily bonus +$2,000';
    }
    now().logs.unshift(s.name + ' • ' + s.title + '  +' + money(s.cash));
    now().logs.length = min(8, now().logs.length);
    ext.finishJob?.(r, s);
    ext.peerFinish?.(r);
    save();
  };
  ext.action = (what) => {
    if (what === 'night') {
      openPhone();
      return true;
    }
    if (!what.startsWith('n-')) return false;
    let [a, v] = what.slice(2).split('~');
    switch (a) {
      case 'time':
        minute = +v;
        refresh();
        break;
      case 'pick': {
        let list =
          minute === 5
            ? ['game~basket', 'game~poker', 'run~speed', 'game~fish', 'game~pool', 'run~kart']
            : minute === 15
              ? ['run~hide', 'run~derby', 'run~taxi', 'run~tag', 'run~survive']
              : ['run~tour', 'junkyard', 'run~championship'];
        let task = pick(list.filter((k) => k !== now().last));
        now().last = task;
        return ext.action('n-' + task);
      }
      case 'find':
        chosen = siteBy(v);
        enter('find');
        break;
      case 'goto':
        ext.goCity(chosen);
        from = 'drive';
        ext.visit(chosen);
        break;
      case 'gps':
        ext.goCity();
        aimAt(chosen);
        toast('GPS • ' + chosen.name);
        break;
      case 'garage':
        leaveRoom();
        backHome();
        openMenu('garage');
        break;
      case 'parts':
        ext.goCity(workshop);
        openMenu('parts');
        break;
      case 'events':
        ext.goCity();
        openMenu('map');
        break;
      case 'drone':
        ext.goCity();
        ext.closeTools();
        updateView(0.1);
        ext.photo();
        break;
      case 'house':
        ext.pay(v === 'home' ? 18000 : 65000, () => {
          now().homes.push(v);
          toast('Property purchased');
        });
        break;
      case 'spawn':
        now().spawn = chosen.id;
        save();
        toast('Home set to ' + chosen.name);
        break;
      case 'eat':
      case 'fuel':
        ext.pay(a === 'eat' ? 35 : 45, () => {
          boostLeft = stats.nitro;
          if (a === 'eat') player.damage = max(0, player.damage - 25);
          toast('Ready to drive');
        });
        break;
      case 'nap':
        profile.sky = 2;
        boostLeft = stats.nitro;
        player.damage = 0;
        save();
        out();
        break;
      case 'sandbox':
        sandbox();
        break;
      case 'casino':
        $('casinoBtn').click();
        break;
      case 'arcade':
        document.querySelectorAll('.xbar button')[1].click();
        break;
      case 'radio':
        document.querySelector('.xbar button').click();
        break;
      case 'game':
        ext.mini(v);
        break;
      case 'movie':
      case 'ride':
        ext.goCity();
        state = 'ride';
        hud.hidden = true;
        ride = a;
        angle = 0;
        ext.rideControls();
        break;
      default:
        if (!ext.task?.(a, v) && !ext.network?.(a, v)) enter(a);
    }
    return true;
  };
  ext.leaveRide = () => {
    car.visible = true;
    ext.closeTools();
    resume();
    ext.wipe();
  };
  ext.updateNight = (dt) => {
    if (state === 'night' && room && page === 'inside') {
      let f = room;
      f.before = [f.x, f.z];
      worldTime += dt;
      car.visible = false;
      driver.visible = false;
      if (!ext.overlay()) {
        f.yaw += ((keys.KeyD || 0) - (keys.KeyA || 0) || pad.turn || 0) * dt * 1.95;
        let speed = ((keys.KeyW || 0) - (keys.KeyS || 0) || (pad.gas || 0) - (pad.brake || 0)) * dt * 4.4;
        f.x = clamp(f.x + sin(f.yaw) * speed, -7.6, 7.6);
        f.z = clamp(f.z - cos(f.yaw) * speed, -4.3, 7.8);
      }
      ext.roomFrame?.(f, dt);
      const entry = profile.cinema ? clamp((0.88 + openAt - clock) / 0.88, 0, 1) : 0;
      cam.clearViewOffset();
      cam.fov = 69;
      cam.updateProjectionMatrix();
      cam.position.set(2410 + f.x, 1.72 + entry * 0.5, f.z + entry * 1.4);
      lookPoint.set(2410 + f.x + sin(f.yaw) * 7, 1.64, f.z - cos(f.yaw) * 7);
      ext.roomView?.(f);
      headlight.visible = false;
      cam.lookAt(lookPoint);
      animateCity(dt);
      rain.visible = false;
      render(car, 0);
    }
    if (state === 'ride') {
      angle += dt;
      worldTime += dt;
      let a = worldTime * 0.09;
      car.visible = false;
      headlight.visible = false;
      if (ride === 'ride') {
        cam.position.set(-48 + 37 * cos(a), 42 + 37 * sin(a), 711);
        lookPoint.set(20, 8, 380);
      } else {
        let path = angle < 12 ? coastal : angle < 24 ? loopPath : climbPath,
          q = along(path, ((angle % 12) / 12) * path.length),
          future = along(path, min(path.length, ((angle % 12) / 12) * path.length + 50));
        cam.position.set(q.x + cos(q.yaw) * 4, q.y + 13 + sin(angle) * 4, q.z + sin(q.yaw) * 4);
        lookPoint.set(future.x, future.y + 3, future.z);
      }
      cam.fov = 65;
      cam.updateProjectionMatrix();
      if (angle > (ride === 'ride' ? 70 : 36)) ext.leaveRide();
    }
    ext.perFrame?.(dt);
    ext.netTick?.(dt);
  };
  function buildInterior(s) {
    leaveRoom();
    let group = new T.Group();
    scene.add(group);
    group.position.set(2410, 0, 0);
    const b = (x, y, z, w, h, d, c) => box(group, x, y, z, w, h, d, c, false);
    const board = (x, y, z, w, h, t, c = s.c) => {
      let o = mesh(group, planeGeo, painted(t, 512, 128, '#0c0b21', c), x, y, z);
      o.scale.set(w, h, 1);
      return o;
    };
    room = { group, x: -2, z: 6.2, yaw: -0.13, start: townies.length };
    b(0, -0.12, 0, 22, 0.2, 22, 0x15162c);
    b(0, 6.17, 0, 22, 0.2, 22, 0x080d1b);
    let c = s.c,
      id = s.id;
    for (let k of [-1, 1]) {
      b(0, 3, k * 10, 20, 6, 0.16, 0x22152c);
      b(10 * k, 3, 0, 0.18, 6, 20, 0x182039);
      for (let y of [0.15, 5.5]) {
        b(k * 9.85, y, 0, 0.11, 0.07, 20, c);
        b(0, y, 9.8 * k, 20, 0.07, 0.11, c);
      }
      for (let i = -8; i <= 8; i += 3) {
        b(k * 9.81, 2.8, i, 0.16, 4.8, 0.12, c);
        b(i, 5.94, 0, 0.08, 0.1, 19, c);
      }
    }
    board(-2.7, 4.1, -9.7, 10, 2.14, s.name.toUpperCase());
    b(0, 0.61, -6, 15, 1.19, 1.2, 0x3a283b);
    b(0, 1.22, -6, 15.2, 0.1, 1.3, c);
    for (let i = 0; i < 9; i++) {
      let x = i * 1.63 - 6.4;
      b(x, 0.41, -4.8, 0.7, 0.81, 0.72, 0x7b3057);
      if (i % 2 === 0) native(2410 + x, -4.7, 'sit', 0);
      if (id === 'ramen') b(x, 1.36, -5.88, 0.4, 0.19, 0.4, 0xffdfac);
    }
    if (id === 'casino') {
      /* custom floor */
    } else if (id === 'arcade') {
      for (let i = 0; i < 6; i++) {
        let x = -7.95 + i * 2.25;
        b(x, 1.32, -2.67, 1.88, 2.64, 1.29, 0x282757);
        board(x, 2, -1.97, 1.77, 0.76, id === 'casino' ? '7  7  7' : 'PLAY', i % 2 ? c : '#5bffff');
        b(x, 1.2, -1.97, 1.73, 0.15, 0.41, c);
      }
      for (let k of [-1, 1]) {
        const x = -3 + k * 3;
        b(x, 0.52, 1, 3, 1.04, 1.84, 0x175347);
        b(x, 1.06, 1, 2.94, 0.04, 1.78, 0x258867);
        native(2410 + x, -0.36, 'chat', PI);
        for (let side of [-1, 1]) {
          b(x + side * 1.83, 0.34, 1, 0.8, 0.68, 0.72, 0x573347);
          native(2410 + x + side * 1.83, 1, 'sit', (-side * PI) / 2);
          for (let i = 0; i < 3; i++) b(x + side * (0.38 + i * 0.19), 1.1, 1, 0.142, 0.022, 0.25, 0xfff1ce);
          for (let i = 0; i < 4; i++)
            b(x + side * 0.96, 1.12 + i * 0.04, 0.94, 0.12, 0.039, 0.12, i % 2 ? 0xd64b66 : 0xe7e681);
        }
      }
    } else if (id === 'club' || id === 'park') {
      for (let i = -4; i < 4; i++)
        for (let j = -3; j < 3; j++)
          b(i * 1.7, 0.015, j * 1.3, 1.61, 0.028, 1.21, [0x183bb2, 0xa02584, 0x0c8095][abs(i + j) % 3]);
      for (let i = 0; i < 19; i++) native(2403 + pr(12), -3 + pr(6), 'dance', pr(TAU));
    } else if (id === 'dealer' || id === 'shop' || id === 'yard' || id === 'villa' || id === 'home') {
      const parked = profile.west?.rides?.[id];
      const preview = vehicle(profile.garage[profile.owned.includes(parked) ? parked : profile.car], false);
      group.add(preview);
      preview.position.set(-3, 0.01, -0.5);
      preview.rotation.y = -0.91;
      room.preview = preview;
    } else if (id === 'cinema') {
      b(-2.4, 3, -4.2, 10.8, 5, 0.22, 0x080c1b);
      board(-2.4, 3.6, -4, 10, 2.2, 'COAST TO CLOUDRISE', '#f8859f');
      board(-2.4, 2.1, -4, 3.6, 0.7, 'NOW PLAYING', '#e7ebff');
      for (let x = -7; x <= 3; x += 1.7)
        for (let z = -1; z < 5; z += 2.2) {
          b(x, 0.38, z, 1.39, 0.76, 1, 0x7e2142);
          b(x, 0.99, z + 0.51, 1.39, 1.42, 0.22, 0x5c1933);
          if (pr(1) > 0.4) native(2410 + x, z, 'sit');
        }
    } else if (id === 'ramen') {
      for (let i = 0; i < 5; i++) {
        let x = -6.6 + i * 2.65;
        b(x, 4.35, -2.3, 0.048, 3.1, 0.048, 0x79312a);
        b(x, 2.96, -2.3, 0.67, 0.9, 0.64, i % 2 ? 0xff9858 : 0xf14732);
        b(x, 0.59, -0.6, 1.74, 1.18, 0.85, 0xa6482e);
        b(x, 1.26, -0.6, 0.47, 0.16, 0.43, 0xfff4d4);
        b(x, 0.34, 0.37, 0.69, 0.68, 0.68, 0x823742);
        native(2410 + x, 0.37, 'eat');
      }
    } else if (id === 'courts') {
      for (let i = 0; i < 3; i++) {
        let x = -6 + i * 3;
        b(x, 0.36, -0.6, 0.88, 0.72, 2.94, 0x353849);
        b(x, 1.41, -1.7, 2.65, 0.09, 0.1, 0xc0d2e3);
        for (let side of [-1, 1]) {
          b(x + side * 0.79, 0.8, -1.7, 0.12, 1.6, 0.14, c);
          b(x + side * 1.13, 1.41, -1.7, 0.26, 0.73, 0.71, 0x27283f);
        }
        native(2410 + x, 1.67, 'chat', i ? PI / 2 : -PI / 2);
      }
    } else for (let i = 0; i < 8; i++) native(2403 + pr(12), -2 + pr(6), 'chat', pr(TAU));
    ext.furnish?.(room, s, b, board);
    room.n = townies.length - room.start;
  }
  ext.homePosition = () => siteBy(now().spawn);
  ext.sheets = {};
  ext.sheets.badges = () => {
    const passes = [
      ['First light', profile.won.length, 1, 'Win a career event'],
      ['Full house', profile.won.filter((i) => events[i]?.boss).length, 5, 'Beat every district boss'],
      ['Collector', now().relics.length, 6, 'Find the city diamonds'],
      ['Built by hand', now().contracts || 0, 4, 'Complete four workshop orders'],
      [
        'Night shift',
        ['tour', 'delivery', 'taxi'].filter((i) => now().completed[i]).length,
        3,
        'Complete all three jobs',
      ],
      ['Underground', +!!now().champion, 1, 'Win the Underground Cup'],
      ['Flashpoint', now().completed.invite || 0, 1, 'Win a pop-up race while cruising'],
      ['Home turf', now().homes.length, 2, 'Own both properties'],
    ];
    return (
      info(
        'Driver level ' + (1 + floor(profile.rep / 250)),
        profile.rep +
          ' REP • ' +
          passes.filter(([_, v, n]) => v >= n).length +
          ' of ' +
          passes.length +
          ' badges',
      ) +
      '<div class=tiles>' +
      passes
        .map(
          ([name, v, n, task]) =>
            '<div class=explain><b class="' +
            (v >= n ? 'lime' : 'cyan') +
            '">' +
            (v >= n ? '★ ' : '') +
            name +
            '　' +
            min(n, v) +
            '/' +
            n +
            '</b><p>' +
            task +
            '</p></div>',
        )
        .join('') +
      '</div>' +
      info('Recent activity', now().logs.map(escapeHTML).join('<br>') || 'Go for your first drive.')
    );
  };
})();
