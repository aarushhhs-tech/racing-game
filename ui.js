'use strict';
const menu = $('menu'),
  hud = $('hud');
let focusIndex = -1,
  menuFrom = 'home',
  shopFrom = 'home',
  toastID,
  garageYaw = 0.64,
  dragging = null;
let initial = true,
  previousTime = 0;
const escapeHTML = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
const carName = (i) => escapeHTML(profile.garage[i].name || 'Custom');
const isShowroom = () =>
  ['home', 'garage', 'tune'].includes(state) ||
  (state === 'settings' && menuFrom === 'home') ||
  (state === 'map' && menuFrom === 'home');
const selectOptions = (items, value) =>
  items
    .map(
      (name, i) =>
        '<option value="' + i + '" ' + (value === i ? 'selected' : '') + '>' + escapeHTML(name) + '</option>',
    )
    .join('');
function toast(text, duration = 2) {
  clearTimeout(toastID);
  $('toast').hidden = false;
  $('toast').textContent = text;
  if (!calm)
    $('toast').animate([{ opacity: 0, translate: '0 -14px' }, { opacity: 1, translate: '0 0' }], 220);
  toastID = setTimeout(() => ($('toast').hidden = true), duration * 1000);
}
function btn(action, label, cls = '', attr = '') {
  return (
    '<button type=button data-action="' + action + '" class="' + cls + '" ' + attr + '>' + label + '</button>'
  );
}
function primary(action, label) {
  return btn(action, label + ' <span class=arrow>›</span>', 'primary');
}
function bar() {
  return (
    '<header><div class="cluster"><i class="emblem"></i><span class="chip">PORT LUMA <b class="lime">V18.1</b> <span class="cyan hideSmall"> /  ' +
    (ext.sandbox ? 'SANDBOX' : ['MIDNIGHT', 'SUNSET', 'DAYBREAK', 'TIME CYCLE'][profile.sky]) +
    '</span></span></div><div class="wallet cluster"><span class=cyan>' +
    profile.rep +
    ' REP</span><span class=lime>' +
    money(profile.cash) +
    '</span></div></header>'
  );
}
function caption(i) {
  let p = specs(i);
  return (
    '<div class="caption"><div class="chip">' +
    (profile.owned.includes(i) ? 'IN GARAGE' : 'SHOWROOM') +
    '　 /　' +
    escapeHTML(profile.garage[i].shape) +
    '</div><h2>' +
    carName(i) +
    '</h2><span class=numbers>' +
    p.hp +
    ' HP　 /　' +
    p.mass +
    ' KG　 /　' +
    escapeHTML(engines[profile.garage[i].e][0]) +
    '</span></div>'
  );
}
function shell(title, body, close = 'Back') {
  return (
    '<section class="panel"><div class=row><div class="eyebrow cyan">APEX SHIFT　/　AFTERGLOW</div>' +
    btn('back', close, 'ghost') +
    '</div><h2>' +
    title +
    '</h2>' +
    body +
    '</section>'
  );
}
function homeScreen() {
  let count = events.filter((e) => e.boss && profile.won.includes(e.id)).length;
  return (
    bar() +
    '<section class=hero><div class=brand>APEX<b>SHIFT</b></div><div class=subtitle>AFTERGLOW</div><div class=nav>' +
    primary('drive', 'Enter city') +
    btn('quick', 'Quick play <span class=cyan>▶</span>') +
    btn('map', 'City map <span class="numbers cyan">' + count + ' / 5 BOSSES</span>') +
    btn('night', 'City guide <span class="numbers cyan">T  /  EXPLORE</span>') +
    btn('garage', 'Garage <span class="numbers cyan">' + profile.owned.length + ' CARS</span>') +
    '</div></section>' +
    caption(profile.car) +
    '<footer><div class=flex>' +
    btn('settings', 'Settings & controls', 'ghost') +
    '<a class="chip hideSmall" href="classic.html">Classic ↗</a></div><span class=chip id=padNote>Drag to orbit　 /　 Enter to drive</span></footer>'
  );
}
function garageScreen(tuning = false) {
  let i = garageIndex,
    c = profile.garage[i],
    p = specs(i),
    owned = profile.owned.includes(i),
    price = roster[i][4],
    rep = roster[i][5];
  let names = roster.map(
    (r, i) => profile.garage[i].name + (profile.owned.includes(i) ? '' : '   ·   ' + money(r[4])),
  );
  let top =
    '<div class=row>' +
    btn('prev', '‹', 'ghost', 'aria-label="Previous car"') +
    '<select class="carsel fill" aria-label="Choose car" id=carSel>' +
    selectOptions(names, i) +
    '</select>' +
    btn('next', '›', 'ghost', 'aria-label="Next car"') +
    '</div>';
  let info =
    '<div class=metrics><div><strong>' +
    p.hp +
    '</strong><small>Power / HP</small></div><div><strong>' +
    round(p.maxV * 2.237) +
    '</strong><small>Est. MPH</small></div><div><strong>' +
    p.mass +
    '</strong><small>KG</small></div></div>';
  let custom =
    i === 15
      ? '<label class=row><input class=fill id=customName maxlength=24 aria-label="Custom name" value="' +
        carName(i) +
        '"><select id=shapeSel aria-label="Body shape">' +
        selectOptions(shapes, shapes.indexOf(c.shape)) +
        '</select></label>'
      : '';
  let options =
    custom +
    '<label class=row>Engine swap<select id=engine>' +
    selectOptions(
      engines.map((m) => m[0] + ' · ' + m[1] + ' hp'),
      c.e,
    ) +
    '</select></label>' +
    '<div class=row><label class=flex>Paint<input type=color id=color value="' +
    c.color +
    '"></label><label class=flex>Glow<input type=color id=glow value="' +
    c.glow +
    '"></label></div>' +
    '<label class=row>Wheels<select id=rim>' +
    selectOptions(['Alloy five', 'Gold mesh', 'Graphite four', 'White turbine'], c.rim) +
    '</select></label>' +
    '<label class=row>Spoiler<select id=spoiler>' +
    selectOptions(['Clean', 'Street lip', 'Track wing'], c.spoiler) +
    '</select></label>';
  let stats = [
    ['Acceleration', p.accel / 20],
    ['Handling', p.grip / 1.47],
    ['Nitro', p.nitro / 7],
  ]
    .map(
      ([s, n]) =>
        '<div class=stat><small>' +
        s +
        '</small><i><b style="width:' +
        min(100, n * 100) +
        '%"></b></i></div>',
    )
    .join('');
  let purchase =
    rep > profile.rep
      ? 'Unlock at ' + rep + ' REP'
      : profile.cash < price
        ? 'Need ' + money(price - profile.cash) + ' more'
        : 'Buy for ' + money(price);
  let content = tuning
    ? options + info + primary('garage', 'Done')
    : top +
      info +
      stats +
      (owned
        ? '<div class=split>' +
          btn('tune', 'Customize') +
          btn('parts', 'Upgrade') +
          '</div><div style="height:10px"></div>' +
          primary('use', 'Drive this car')
        : primary('buy', purchase));
  return (
    bar() +
    '<section class="panel left"><small class=cyan>' +
    (tuning ? 'STYLE STUDIO' : 'MY GARAGE　 /　' + String(i + 1).padStart(2, '0') + ' OF ' + roster.length) +
    '</small><h2 id=carTitle>' +
    carName(i) +
    '</h2>' +
    content +
    '</section>' +
    caption(i) +
    '<footer>' +
    btn('back', '← Back', 'ghost') +
    '<span class=chip>Drag to orbit</span></footer>'
  );
}
function shopScreen() {
  let c = profile.garage[garageIndex],
    levels = c.levels;
  let body =
    '<div class=row><b>' + carName(garageIndex) + '</b><b class=lime>' + money(profile.cash) + '</b></div>';
  body += partsList
    .map(([name, cost, desc], i) => {
      let price = cost * (1 + levels[i]);
      return btn(
        'upgrade' + i,
        '<span>' +
          name +
          '  ' +
          levels[i] +
          '/3<small>' +
          desc +
          '</small></span><span class="' +
          (price > profile.cash ? 'pink' : 'lime') +
          '">' +
          (levels[i] >= 3 ? 'MAX' : money(price)) +
          '</span>',
        'part',
      );
    })
    .join('');
  if (shopFrom === 'drive' && profile.playerDamage)
    body += btn('repair', 'Repair ' + round(player.damage) + '% damage • Free', 'full');
  return shell('Kai Works', body);
}
function raceScreen() {
  let e = events[selected],
    reason = lockReason(e);
  let list = events
    .map((a, i) => {
      let l = lockReason(a),
        done = profile.won.includes(i);
      return (
        (a.route === mesaCircuit
          ? '<div class=eyebrow>Southwest • Motorsport</div>'
          : !i || events[i - 1].d !== a.d
            ? '<div class=eyebrow>' +
              cityNames[a.d] +
              ' ' +
              (profile.rep < thresholds[a.d] ? ' / ' + thresholds[a.d] + ' REP' : '') +
              '</div>'
            : '') +
        btn(
          'event' + i,
          '<span>' +
            (a.boss ? '♛ ' : '') +
            a.name +
            '<small>' +
            a.type +
            ' · ' +
            (a.distance / 1000).toFixed(2) +
            ' km' +
            (a.boss ? ' • VS ' + a.boss : '') +
            '</small></span><span class="numbers ' +
            (done ? 'lime' : '') +
            '">' +
            (done ? '✓ WON' : l ? 'LOCKED' : money(a.prize)) +
            '</span>',
          (selected === i ? 'active ' : '') + (l ? 'locked' : ''),
        )
      );
    })
    .join('');
  let best = profile.results[e.id],
    desc = {
      Circuit: 'Two laps. Brake before the corners and take every gate.',
      Sprint: 'Follow the gates and beat the field to the finish.',
      Drag: 'Manual launch. Shift up with E near the green band. Q shifts down.',
      Drift: 'Hold Space while turning. Score ' + e.goal + ' points and finish.',
      Highway: 'Race through traffic. Draft and make close passes to refill nitro.',
    }[e.type];
  if (e.route === mesaCircuit)
    desc =
      'Two laps • 5.04 km each. Brake at the boards for Turn 1. Follow the red and white curbs through the esses.';
  if (e.laps === 1 && e.type === 'Circuit') desc = 'One lap. Brake early for tight alley corners.';
  return (
    '<div id=eventlist class=eventlist>' +
    list +
    '</div><div class=brief><div class=row><h3>' +
    e.name +
    '</h3><span class="numbers lime">+' +
    e.rep +
    ' REP</span></div><p>' +
    desc +
    '</p><small class=cyan>' +
    (reason ||
      'First ' +
        money(e.prize) +
        (best ? '　Best ' + (e.type === 'Drift' ? best + ' pts' : timer(best)) : '')) +
    '</small><div class=row>' +
    btn('route', 'Set GPS', 'fill') +
    btn('race', reason ? 'Locked' : 'Start race ↗', 'primary fill', reason ? 'disabled' : '') +
    '</div></div></div></section>'
  );
}
function preferences() {
  return shell(
    'Settings',
    '<label class=row>Controller layout<select id=padLayout>' +
      selectOptions(controllers.layouts, profile.padLayout || 0) +
      '</select></label><p id=padHelp>' +
      controllers.help() +
      '</p>' +
      '<label class=row>Stick dead zone<select id=stickZone>' +
      selectOptions(['5%', '12.5%', '20%', '28%'], profile.stickZone ?? 1) +
      '</select></label><label class=row>Steering response<select id=stickCurve>' +
      selectOptions(['Precision', 'Linear', 'Quick'], profile.stickCurve ?? 1) +
      '</select></label><p>Move the right stick sideways to orbit in chase view or pull it straight back for rear view. Hold I or the rear-view button to look behind. Press C to cycle views.</p>' +
      '<label class=row>Graphics<select id=quality>' +
      selectOptions(qualities, profile.quality) +
      '</select></label><label class=row>Chase camera<select id=follow>' +
      selectOptions(['Smooth', 'Tight', 'Relaxed'], profile.follow || 0) +
      '</select></label><label class=row>Weather<select id=weather>' +
      selectOptions(weatherNames, profile.weather) +
      '</select></label>' +
      btn('playerDamage', 'Your car damage & wear　' + (profile.playerDamage ? 'On' : 'Off'), 'full') +
      btn('audio', 'Sound　' + (profile.sound ? 'On' : 'Off'), 'full') +
      btn('cinema', 'Cinematics & camera motion　' + (profile.cinema ? 'On' : 'Off'), 'full') +
      btn('haptics', 'Vibration　' + (profile.vibration ? 'On' : 'Off'), 'full') +
      btn('ghost', 'Personal best ghost　' + (profile.ghost ? 'On' : 'Off'), 'full') +
      '<label class=row>Sky<select id=sky>' +
      selectOptions(['Midnight', 'Sunset', 'Daybreak', 'Time cycle'], profile.sky) +
      '</select></label><label class=row>Traffic<select id=traffic>' +
      selectOptions(['Light', 'Regular', 'Busy', 'Empty'], profile.traffic) +
      '</select></label>' +
      btn('assist', 'Corner braking assist　' + (profile.assist === false ? 'Off' : 'On'), 'full') +
      '<p>WASD or arrows to drive. Hold S to reverse. Space slides, Shift boosts. Q / E shifts in a drag. C changes view and R resets.</p><p>T opens the city guide. U opens your phone. G waves and Space jumps on foot. Use J to accept a street invite. V opens photo mode. P toggles radio. F exits a stopped car or gets you back in. Enter interacts. M opens the map. K routes to Kai Works. H honks. L toggles lights. Z and X signal. Park and use O for doors, B for the hood and N for the trunk. Esc pauses.</p><small>' +
      (storageOK ? 'Progress saved in this browser' : 'Local storage unavailable • session only') +
      '</small>',
  );
}
function pauseScreen() {
  let body =
    '<div class=nav>' +
    primary('resume', 'Resume') +
    btn('photo', 'Photo mode') +
    (!race && !police.heat && !explosion && !ext.activeJob?.() ? btn('night', 'City guide') : '') +
    (ext.activeJob?.()
      ? btn('quitJob', 'End challenge')
      : race
        ? (race.e.custom ? '' : btn('restart', 'Restart event')) + btn('abandon', 'Abandon event')
        : police.heat
          ? btn('surrender', 'Surrender • ' + money(min(police.heat * 800, profile.cash)))
          : btn('map', 'City map') + btn('shoproute', 'GPS • Kai Works') + btn('home', 'Return to garage')) +
    btn('settings', 'Settings & controls') +
    '</div>';
  return shell('Paused', body, 'Esc');
}
function resultScreen() {
  return shell(
    summary.title,
    '<span class=eyebrow>' +
      summary.name +
      '</span><p>' +
      summary.detail +
      '</p><div class=metrics><strong class=lime>+' +
      money(summary.cash) +
      '</strong><strong class=cyan>+' +
      summary.rep +
      ' REP</strong></div><p>' +
      summary.note +
      '</p><div class=nav>' +
      (summary.next ? primary('n-nextStage', 'Next round') : '') +
      primary('continue', 'Free roam') +
      (ext.replayReady?.() ? btn('replay', 'Watch replay  ↗') : '') +
      (race?.e.custom ? '' : btn('restart', 'Race again')) +
      btn('home', 'Garage') +
      '</div>',
    'Close',
  );
}
function refresh(keep = false) {
  let old = $('eventlist')?.scrollTop || 0;
  if (!keep) focusIndex = -1;
  menu.className = state;
  menu.innerHTML = {
    night: ext.menu,
    home: homeScreen,
    garage: () => garageScreen(),
    tune: () => garageScreen(true),
    map: ext.atlasScreen,
    parts: shopScreen,
    settings: preferences,
    pause: pauseScreen,
    results: resultScreen,
  }[state]();
  if (state === 'map') {
    $('eventlist').scrollTop = old;
    $('eventlist').querySelector('.active')?.scrollIntoView({ block: 'nearest' });
    drawMap(false);
  }
  if (keep && focusIndex >= 0) focusMenu(focusIndex);
}
function openMenu(next) {
  ext.screen?.(next);
  if (next === 'settings' || next === 'map')
    menuFrom = state === 'pause' ? 'pause' : state === 'home' ? 'home' : 'drive';
  if (next === 'parts') {
    shopFrom = state;
    if (state === 'drive') garageIndex = profile.car;
  }
  if (next === 'garage' && state === 'home') garageIndex = profile.car;
  if (state === 'drive') cam.clearViewOffset();
  $('toast').hidden = true;
  hud.hidden = true;
  keys = {};
  state = next;
  refresh();
  if (!calm)
    menu.animate(
      [{ opacity: 0, translate: '0 22px' }, { opacity: 1, translate: '0 0' }],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  ext.opened?.(next);
  soundStep();
}
function menuOff() {
  $('toast').hidden = true;
  menu.className = '';
  menu.innerHTML = '';
  hud.hidden = false;
  if (!calm) hud.animate([{ opacity: 0 }, { opacity: 1 }], 350);
  cam.clearViewOffset();
  frameNum = 0;
  focusIndex = -1;
  garageIndex = profile.car;
}
function backHome() {
  clearRace();
  resetPolice();
  foot = null;
  driver.visible = false;
  explosion = 0;
  garageIndex = profile.car;
  particles.length = 0;
  setVehicle(profile.car);
  place(home);
  player.damage = 0;
  openMenu('home');
}
function resume() {
  state = 'drive';
  keys = {};
  menuOff();
  audioOn();
}
function goBack() {
  if (ext.back?.()) return;
  switch (state) {
    case 'drive':
      openMenu('pause');
      break;
    case 'pause':
      resume();
      break;
    case 'home':
      break;
    case 'garage':
      backHome();
      break;
    case 'tune':
      openMenu('garage');
      break;
    case 'settings':
    case 'map':
      menuFrom === 'drive' ? resume() : openMenu(menuFrom);
      break;
    case 'results':
      action('continue');
      break;
    case 'parts':
      shopFrom === 'drive' ? resume() : openMenu('garage');
      break;
  }
}
function changeCar(i) {
  garageIndex = (i + roster.length) % roster.length;
  setVehicle(garageIndex);
  ext.reveal?.(false);
  refresh(true);
}
function action(what) {
  audioOn();
  tone(690, 0.067);
  if (ext.action?.(what)) return;
  if (what.startsWith('event')) {
    selected = +what.slice(5);
    refresh(true);
    return;
  }
  if (what.startsWith('upgrade')) {
    let i = +what.slice(7),
      lv = profile.garage[garageIndex].levels,
      cost = partsList[i][1] * (lv[i] + 1);
    if (lv[i] >= 3) return toast('Already at maximum level');
    if (cost > profile.cash) return toast('Need ' + money(cost - profile.cash) + ' more');
    lv[i]++;
    profile.cash -= cost;
    save();
    setVehicle(garageIndex);
    refresh(true);
    return;
  }
  switch (what) {
    case 'drive':
      enterCity();
      break;
    case 'garage':
    case 'settings':
    case 'tune':
    case 'parts':
    case 'map':
      openMenu(what);
      break;
    case 'home':
      backHome();
      break;
    case 'next':
    case 'prev':
      changeCar(garageIndex + (what === 'next' ? 1 : -1));
      break;
    case 'buy': {
      let i = garageIndex,
        r = roster[i];
      if (profile.owned.includes(i)) return;
      if (profile.rep < r[5] || profile.cash < r[4]) return toast('Earn more cash and reputation in races');
      profile.cash -= r[4];
      profile.owned.push(i);
      save();
      refresh();
      ext.reveal?.(true);
      break;
    }
    case 'use':
      if (profile.owned.includes(garageIndex)) {
        profile.car = garageIndex;
        save();
        enterCity();
      }
      break;
    case 'route':
      if (menuFrom === 'home') enterCity();
      else resume();
      aimAt(events[selected].start);
      toast('GPS • ' + events[selected].name);
      break;
    case 'shoproute':
      resume();
      aimAt(workshop);
      toast('GPS • Kai Works');
      break;
    case 'repair':
      player.damage = 0;
      refresh();
      toast('Repaired');
      break;
    case 'race':
    case 'restart':
      beginRace(events[selected]);
      break;
    case 'abandon':
    case 'continue':
      if (what === 'continue' && race.e.route === climbPath) place(along(climbPath, climbPath.length - 2));
      clearRace();
      player.v = 0;
      player.boost = false;
      player.drift = 0;
      resume();
      break;
    case 'surrender':
      resume();
      arrest();
      break;
    case 'playerDamage':
      profile.playerDamage = !profile.playerDamage;
      if (!profile.playerDamage) player.damage = 0;
      save();
      refresh(true);
      break;
    case 'cinema':
    case 'haptics':
    case 'ghost': {
      let pref = what === 'haptics' ? 'vibration' : what;
      profile[pref] = !profile[pref];
      save();
      refresh(true);
      break;
    }
    case 'quitJob':
      ext.cancelJob();
      resume();
      break;
    case 'photo':
      ext.photo();
      break;
    case 'replay':
      ext.replay();
      break;
    case 'assist':
      profile.assist = profile.assist === false;
      save();
      refresh(true);
      break;
    case 'audio':
      profile.sound = !profile.sound;
      save();
      audioOn();
      refresh(true);
      break;
    case 'resume':
      resume();
      break;
    case 'back':
      goBack();
      break;
  }
}
menu.addEventListener('click', (e) => {
  let b = e.target.closest('[data-action]');
  if (b) action(b.dataset.action);
  if (e.target.id === 'mapCanvas') ext.atlasClick(e);
});
function changeSetting(t) {
  let c = profile.garage[garageIndex];
  if (t.id === 'carSel') {
    changeCar(+t.value);
    return;
  }
  if (ext.setting?.(t)) return;
  if (['padLayout', 'stickZone', 'stickCurve'].includes(t.id)) {
    profile[t.id] = +t.value;
    save();
    return;
  }
  if (['quality', 'weather', 'sky', 'traffic', 'follow'].includes(t.id)) {
    profile[t.id] = +t.value;
    if (t.id === 'weather') profile.storm = false;
    save();
    resize();
    return;
  }
  if (t.id === 'customName') {
    c.name = t.value.slice(0, 24);
    save();
    $('carTitle').textContent = c.name;
    return;
  }
  if (t.id === 'engine') c.e = +t.value;
  else if (t.id === 'shapeSel') c.shape = shapes[+t.value];
  else if (t.id === 'rim' || t.id === 'spoiler') c[t.id] = +t.value;
  else if (t.id === 'color' || t.id === 'glow') c[t.id] = t.value;
  else return;
  save();
  setVehicle(garageIndex);
  refresh(true);
}
menu.addEventListener('change', (e) => changeSetting(e.target));
menu.addEventListener('input', (e) => {
  if (e.target.id === 'customName') changeSetting(e.target);
});
hud.innerHTML = `<div class=mini id=topLeft></div><div id=status><div class=flex><button id="rearView" style="touch-action:none">Rear</button><button data-code="KeyM">Map</button><button data-code="Escape" aria-label="Pause">II</button></div><div class=mini id=heat></div></div>
<div id=turn></div><canvas id=miniMap></canvas><div id=cue></div><div id=bonus></div><div id=count></div>
<div id=gauge><div class=row><span id=speed></span><div><span id=gear></span><small>MPH</small></div></div><div id=rpm><i></i></div><div class=row style="margin-top:5px"><small id=revs></small><small class=cyan>N₂O</small></div><div id=nitro><i></i></div></div>
<div id=touch><div><button data-hold=KeyA>◀</button><button data-hold=KeyD>▶</button><button data-code=KeyF>F</button></div><div><button data-hold=Space>Slide</button><button data-hold=ShiftLeft>N₂O</button><button data-hold=KeyS>−</button><button data-hold=KeyW>+</button></div></div>`;
$('rearView').onpointerdown = e => {
  e.currentTarget.setPointerCapture(e.pointerId);
  keys.KeyI = 1;
};
$('rearView').onlostpointercapture = () => (keys.KeyI = 0);
hud.addEventListener('click', (e) => {
  if (e.target.dataset.code) press(e.target.dataset.code);
});
hud.querySelectorAll('[data-hold]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.hold] = 1;
  };
  b.onlostpointercapture = () => (keys[b.dataset.hold] = 0);
});
function mapBounds() {
  let pts = streets.flatMap((s) => [s.a, s.b]),
    xs = pts.map((a) => a.x),
    zs = pts.map((a) => a.z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}
function drawMap(small) {
  let el = $(small ? 'miniMap' : 'mapCanvas');
  if (!el) return;
  let ctx = el.getContext('2d'),
    w = el.clientWidth,
    h = el.clientHeight,
    p = driverPos();
  if (el.width !== w * 2 || el.height !== h * 2) {
    el.width = w * 2;
    el.height = h * 2;
  }
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, w, h);
  // The full map frames every road, leaving room for the header and legend.
  let key = !small && h > 315,
    top = small ? 0 : key ? 48 : 36,
    foot_ = small ? 0 : key ? 52 : 10,
    b = small ? null : mapBounds(),
    scale = small
      ? w / (player.v > 39 ? 650 : 458)
      : min((w - 32) / (b.x1 - b.x0), (h - top - foot_) / (b.z1 - b.z0)),
    // Markers shrink with the map so a phone does not turn into a pile of dots.
    k = small ? 1 : max(0.5, min(1, w / 600));
  let cx = small ? p.x : (b.x0 + b.x1) / 2,
    cz = small ? p.z : (b.z0 + b.z1) / 2,
    midY = small ? h * 0.5 : top + (h - top - foot_) / 2;
  if (!small && ext.viewport) ({ cx, cz, scale, midY } = ext.viewport(w, h, scale, cx, cz));
  const xy = (a) => [w * 0.5 + (a.x - cx) * scale, midY + (a.z - cz) * scale];
  if (small) {
    ctx.fillStyle = '#080e20eb';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.save();
  if (small) {
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-p.yaw);
    ctx.translate(-w / 2, -h / 2);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function line(points, color, width) {
    ctx.beginPath();
    for (let a of points) ctx.lineTo(...xy(a));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(p, r, color) {
    ctx.beginPath();
    ctx.arc(...xy(p), r * k, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }
  [
    [-120, -105],
    [-427, 372],
    [363, -230],
    [119, 621],
    [-169, -1065],
  ].forEach((q, i) => {
    let [x, y] = xy(point(...q)),
      r = 260 * scale,
      g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, ['#5a78c8', '#d07040', '#c8a050', '#8068d0', '#50a0b8'][i] + '30');
    g.addColorStop(1, '#00000000');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  if (!small) {
    ctx.fillStyle = '#0c2c48';
    ctx.fillRect(0, 0, w, h);
  }
  coasts.forEach((c, i) => {
    ctx.beginPath();
    for (let [x, z] of shorelines[i]) ctx.lineTo(...xy({ x, z }));
    ctx.fillStyle = i === 2 ? '#14291f' : '#111730';
    ctx.fill();
  });
  for (let [list, color] of [
    [forests, '#1c4a3c'],
    [hills, '#2b4d3a'],
    [lakes, '#1d6688'],
  ])
    for (let o of list) {
      ctx.beginPath();
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU,
          r = list === lakes ? shore(o, a) : o.r;
        ctx.lineTo(...xy({ x: o.x + cos(a) * r, z: o.z + sin(a) * r }));
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
  const [lotX, lotY] = xy({ x: -26, z: 65 });
  ctx.fillStyle = '#48577a';
  ctx.fillRect(lotX - 11.5 * scale, lotY - 8 * scale, 23 * scale, 16 * scale);
  if (scale > 0.42 || (small && dist(p, { x: -26, z: 65 }) > 36)) {
    ctx.save();
    ctx.translate(lotX, lotY);
    if (small) ctx.rotate(p.yaw);
    ctx.fillStyle = '#cdedff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', 0, 4);
    ctx.restore();
  }
  for (const a of downtownParks) {
    const [x, y] = xy(a);
    ctx.fillStyle = a.c === 0x235745 ? '#217759' : '#8d6c78';
    ctx.fillRect(x - (a.w * scale) / 2, y - (a.l * scale) / 2, a.w * scale, a.l * scale);
  }
  ctx.fillStyle = '#3a4570';
  for (let [x, z, bw, bl] of footprints) {
    if (small && abs(x - p.x) + abs(z - p.z) > 660) continue;
    let [u, v] = xy({ x, z });
    ctx.fillRect(u - (bw * scale) / 2, v - (bl * scale) / 2, max(1, bw * scale), max(1, bl * scale));
  }
  for (let a of streets)
    if (!small || abs(a.a.x - p.x) + abs(a.a.z - p.z) <= 660)
      line([a.a, a.b], '#02040c', max(1.8, scale * a.width * 1.7) + 3);
  for (let a of streets) {
    if (small && abs(a.a.x - p.x) + abs(a.a.z - p.z) > 660) continue;
    line(
      [a.a, a.b],
      ['#475877', '#875436', '#876946', '#565599', '#506a86'][a.id],
      max(1.8, scale * a.width * 1.7),
    );
  }
  if (!small || (abs(p.x) < 820 && abs(p.z) < 930))
    for (const path of expressWays) line(path.points, '#b9864d', max(1.8, scale * 9));
  if (!small || (p.x < -780 && p.z > 970)) line(mesaCircuit.points, '#fc795f', max(2, scale * 14));
  if (!small) {
    ext.drawAtlas({ ctx, xy, w, h, line, dot, p, scale });
    ctx.restore();
    return;
  } else if (race) {
    let q = race.e.route;
    line(q.points, '#3ef5ed', 3);
    dot(along(q, targetDistance()), 5, '#e1ff54');
    for (let a of rivals) if (!a.done) dot(a, 3, '#ff6795');
  } else if (gps) line([p, ...navPath], '#daff4c', 3);
  if (!race)
    for (let e of events) dot(e.start, 3, lockReason(e) ? '#80879d' : e.boss ? '#ff537d' : '#49fcff');
  if (!race && ext.map) ext.map(dot, ctx, xy, small);
  if (small && !race) ext.localMap?.(dot, ctx, xy);
  dot(home, small ? 4 : 5, 'white');
  dot(workshop, 4, '#71ff76');
  if (police.air) {
    ctx.beginPath();
    ctx.arc(...xy(police.air),max(4,6*scale),0,TAU);
    ctx.strokeStyle='#fce99a';
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
  if (police.block) {
    const b=police.block;
    line([-1,1].map(s=>({x:b.x+s*3.85*cos(b.yaw),z:b.z+s*3.85*sin(b.yaw)})),'#ffb338',5);
  }
  for (const c of cops) if (!c.destroyed)
    dot(c,4,c.sight ? (clock%1>.5 ? '#ff4b69' : '#687eff') : '#a4add4');
  if (foot) dot(player, 4, '#fff');
  ctx.save();
  ctx.translate(...xy(p));
  ctx.rotate(p.yaw);
  ctx.scale(k, k);
  ctx.fillStyle = '#e1ff4c';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-7, 8);
  ctx.lineTo(0, 5);
  ctx.lineTo(7, 8);
  ctx.closePath();
  ctx.strokeStyle = '#070818';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  if (small) {
    let r = min(w, h) / 2 - 11,
      x = w / 2 - Math.sin(p.yaw) * r,
      y = h / 2 - Math.cos(p.yaw) * r;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', x, y);
    ctx.textBaseline = 'alphabetic';
  }
}
function write(id, html) {
  let el = $(id);
  if (el._last !== html) {
    el.innerHTML = html;
    el._last = html;
  }
}
function hudUpdate() {
  hud.style.setProperty('--rush', foot ? 0 : min(1, max(0, (Math.abs(player.v) - 30) / 30)));
  let p = driverPos(),
    e = race?.e,
    hit = currentHint(),
    u = gamepadActive;
  let card =
    '<small class=cyan>' +
    (p.x < -600
      ? p.x < -1000 && p.z > 1200
        ? 'Mesa Park'
        : p.x < -1720 && abs(p.z - 200) < 215
          ? 'Westline'
          : 'Outback'
      : p.y < -6
        ? 'B1 • Car meet'
        : p.z > 1120
          ? 'Midtown'
          : p.z > 585
            ? 'South Coast'
            : cityNames[avenue(p.x, p.z)]) +
    '</small>';
  hud.querySelector('[data-code=KeyM]').hidden = !!(race || police.heat || explosion || ext.activeJob?.());
  if (race) {
    card +=
      '<b>' +
      (e.type === 'Drift'
        ? floor(race.score) + ' / ' + e.goal
        : 'P' + race.place + ' / ' + (rivals.length + 1)) +
      '</b><span class=numbers>' +
      timer(race.lapTime) +
      '  •  ' +
      (e.laps > 1
        ? 'LAP ' + race.lap + '/' + e.laps
        : 'GATE ' + (race.cp + 1) + '/' + race.checkpoints.length) +
      '</span>';
  } else
    card +=
      '<b>' +
      money(profile.cash) +
      '</b><small>' +
      profile.rep +
      ' REP　/　' +
      (foot ? 'ON FOOT' : profile.playerDamage ? 100 - round(player.damage) + '% HP' : 'PROTECTED') +
      '</small>';
  if (race?.targetTime)
    card += '<small class=lime>TARGET ' + timer(race.targetTime) + ' • ' + timer(race.t) + '</small>';
  write('topLeft', card);
  let policeText = 'HEAT ' + ('◆'.repeat(police.heat) + '◇'.repeat(5 - police.heat));
  if (police.heat) {
    const caught=police.busted>0 && police.nearest<8 && abs(player.v)<5;
    const searching=police.escape>0;
    const units=cops.filter(c=>!c.destroyed).length;
    const label=caught ? 'BUSTED IN '+Math.ceil(3-police.busted)+'s' :
      searching ? 'ESCAPE IN '+Math.ceil(escapeSeconds()-police.escape)+'s' :
      Number.isFinite(police.nearest) ? units+(units===1?' UNIT':' UNITS')+' · '+round(police.nearest)+' m' :
      police.air ? 'AIR CONTACT' : 'PURSUIT';
    policeText+='<div class="dispatch">'+label+'</div>';
    if (caught || searching) {
      const progress=caught ? police.busted/3 : police.escape/escapeSeconds();
      policeText+='<div class="chaseMeter"><i style="width:'+round(progress*100)+'%"></i></div>';
    }
  }
  $('heat').classList.toggle('searching',police.escape>0);
  write('heat', policeText);
  $('heat').classList.toggle('hot', !!police.heat);
  let target = race ? along(e.route, targetDistance()) : gps ? navPath[0] || gps : null;
  if (target) {
    if (!race && navPath.length > 1 && dist(target, p) < 16) target = navPath[1];
    let yaw = angleTo(p, target),
      next = '';
    let turn = approachingTurn();
    if (turn && turn.left < max(93, p.v * 2.6)) {
      next = turn.bend > 0 ? 'RIGHT • ' : 'LEFT • ';
      yaw = p.yaw + turn.bend;
      if (p.v > turn.limit - 0.8) next = '<span class=pink>BRAKE</span> • ' + next;
    }
    write(
      'turn',
      '<b style="transform:rotate(' +
        delta(yaw - p.yaw) +
        'rad)">↑</b>' +
        next +
        round(dist(p, target)) +
        ' m',
    );
  } else write('turn', '');
  let cue = '';
  if (explosion) cue = 'Recovering…';
  else if (e?.type === 'Drag')
    cue =
      '<button data-code=KeyQ>' +
      (u ? (controllers.nintendo ? 'L' : 'LB') : 'Q') +
      ' −</button>　' +
      (player.rpm / stats.redline > 0.82 && player.gear < 6 ? 'SHIFT UP' : 'MANUAL') +
      '　<button data-code=KeyE>' +
      (u ? (controllers.nintendo ? 'R' : 'RB') : 'E') +
      ' +</button>';
  else if (race)
    cue =
      e.type === 'Drift'
        ? 'Slide with ' + (u ? (controllers.nintendo ? 'Y' : 'X') : 'Space') + ' • Score ' + e.goal
        : '';
  else if (police.heat) {
    const b=police.block;
    if (b && (b.x-player.x)*sin(player.yaw)-(b.z-player.z)*cos(player.yaw)>0)
      cue='Spikes · '+round(dist(player,b))+' m · Keep '+(cos(b.yaw-player.yaw)*b.side>0?'left':'right');
    else if (police.escape>0) cue=police.air ? 'Stay out of the searchlight' : 'Stay out of sight';
    else if (police.nearest<8 && abs(player.v)<5) cue='Accelerate to avoid arrest';
    else cue='Break sight around a corner or outrun patrols';
  }
  else if (hit)
    cue =
      '<button data-code=Enter>' +
      (u ? (controllers.nintendo ? 'A' : 'B') : 'Enter') +
      '  /  ' +
      escapeHTML(hit.name) +
      '</button>';
  else if (foot)
    cue = u
      ? '↓ Return • ' + (controllers.nintendo ? 'Y' : 'X') + ' jump • L stick wave'
      : 'F • Return　 Space • Jump　 G • Wave';
  write('cue', ext.activeJob?.() && !police.heat ? '' : cue);
  write('count', race && race.t < 0.85 ? (race.t < 0 ? String(Math.ceil(-race.t)) : 'GO!') : '');
  write(
    'bonus',
    bonusTime > 0
      ? bonusText
      : chain.points >= 50
        ? 'Style ' + round(chain.points) + '  ×' + chainMult()
        : player.boost
          ? 'NITRO'
          : '',
  );
  write('speed', String(round(abs(p.v) * 2.237)).padStart(3, '0'));
  write('gear', foot ? '—' : p.v < -0.1 ? 'R' : 'G' + player.gear);
  write('revs', round(player.rpm) + ' RPM');
  $('rpm').firstElementChild.style.marginLeft = clamp((player.rpm / stats.redline) * 100, 0, 100) + '%';
  $('nitro').firstElementChild.style.width = (boostLeft / stats.nitro) * 100 + '%';
  if (frameNum % 3 === 0) drawMap(true);
}
function press(code) {
  if (ext.key?.(code)) return;
  if (code === 'Escape') {
    goBack();
    return;
  }
  if (state === 'home' && code === 'Enter') {
    action('drive');
    return;
  }
  if (state !== 'drive') return;
  if (code === 'KeyM' && !race && !police.heat && !explosion) openMenu('map');
  else if (code === 'KeyK' && !race && !police.heat && !explosion) {
    aimAt(workshop);
    toast('GPS • Kai Works');
  } else if (code === 'Enter') interact();
  else if (code === 'KeyF') exitCar();
  else if (code === 'KeyR') resetPosition();
  else if (code === 'KeyC') {
    profile.camera = (profile.camera + 1) % 3;
    save();
  } else if (code === 'KeyE') shiftGear(1);
  else if (code === 'KeyQ') shiftGear(-1);
  else if (code === 'KeyH') {
    ext.honk?.();
    tone(380, 0.48);
    tone(495, 0.45);
  }
}
window.addEventListener('keydown', (e) => {
  if (
    e.code !== 'Escape' &&
    state !== 'drive' &&
    ['SELECT', 'INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.target.tagName)
  )
    return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code))
    e.preventDefault();
  keys[e.code] = 1;
  if (!e.repeat) press(e.code);
});
window.addEventListener('keyup', (e) => (keys[e.code] = 0));
window.addEventListener('blur', () => {
  keys = {};
  if (state === 'drive') openMenu('pause');
});
window.addEventListener('resize', () => {
  if (state === 'map') drawMap(false);
});
$('screen').onpointerdown = (e) => {
  if (isShowroom()) {
    dragging = e.clientX;
    e.target.setPointerCapture(e.pointerId);
  }
};
window.addEventListener('pointermove', (e) => {
  if (dragging !== null) {
    garageYaw -= (e.clientX - dragging) * 0.009;
    dragging = e.clientX;
  }
});
window.addEventListener('pointerup', () => (dragging = null));
function menuItems() {
  return [...menu.querySelectorAll('button:not(:disabled):not([hidden]),select,input[type=color]')];
}
function focusMenu(i) {
  let list = menuItems();
  if (!list.length) return;
  focusIndex = (i + list.length) % list.length;
  list.forEach((a, j) => a.classList.toggle('focus', j === focusIndex));
  list[focusIndex].scrollIntoView({ block: 'nearest' });
}
function controls() {
  const g = controllers.poll();
  gamepadActive = !!g;
  pad = {};
  if (g) {
    let b = g.buttons.map((a) => a.value ?? +a.pressed),
      hit = (i) => b[i] > 0.46 && !(previousButtons[i] > 0.46);
    const menuHit = (i) => hit(controllers.nintendo && i < 2 ? 1 - i : i);
    const x = clamp(g.axes[0] || 0, -1, 1);
    const zone = [0.05, 0.125, 0.20, 0.28][profile.stickZone ?? 1];
    const curve = [1.55, 1, 0.74][profile.stickCurve ?? 1];
    const axis = n => Math.sign(n) * clamp((abs(n) - 0.18) / 0.82, 0, 1);
    pad = {
      turn: Math.sign(x) * Math.pow(max(0, (abs(x) - zone) / (1 - zone)), curve),
      orbit: axis(g.axes[2] || 0),
      lift: -(axis(g.axes[3] || 0)),
      rear: g.axes[3] > 0.83 && abs(g.axes[2] || 0) < 0.32,
      gas: b[7] || 0,
      brake: b[6] || 0,
      drift: b[2] > 0.5,
      boost: b[0] > 0.5,
    };
    if (state === 'drive' && foot && hit(2)) press('Space');
    else if (state === 'drive' && foot && hit(10)) press('KeyG');
    else if (ext.pad?.(g, hit, menuHit)) {
    } else if (state === 'drive') {
      for (let [i, key] of [
        [15, 'KeyJ'],
        [8, 'KeyT'],
        [11, 'KeyV'],
        [9, 'Escape'],
        [1, 'Enter'],
        [4, 'KeyQ'],
        [5, 'KeyE'],
        [3, 'KeyC'],
        [12, 'KeyM'],
        [13, 'KeyF'],
        [14, 'KeyR'],
        [10, 'KeyH'],
      ])
        if (hit(i)) {
          press(key);
          break;
        }
    } else {
      let list = menuItems();
      if (focusIndex < 0) focusMenu(state === 'map' ? list.indexOf(menu.querySelector('.active')) : 0);
      if (hit(12) || hit(13)) focusMenu(focusIndex + (hit(12) ? -1 : 1));
      let target = list[focusIndex],
        dir = hit(14) ? -1 : hit(15) ? 1 : 0;
      if (menuHit(1) || (hit(9) && state === 'pause')) goBack();
      else if (hit(9) && state === 'home') action('drive');
      else if (target && (menuHit(0) || dir)) {
        if (target.tagName === 'SELECT') {
          target.selectedIndex = (target.selectedIndex + (dir || 1) + target.length) % target.length;
          changeSetting(target);
        } else if (target.type === 'color') {
          let colors = ['#1ce3fa', '#ff2767', '#c3ff34', '#fc8d29', '#8368ff', '#ffffff', '#000000'];
          target.value = colors[(colors.indexOf(target.value) + (dir || 1) + colors.length) % colors.length];
          changeSetting(target);
        } else if (menuHit(0)) target.click();
        else if (state === 'garage') changeCar(garageIndex + dir);
      }
    }
    previousButtons = b;
  } else previousButtons = [];
  return {
    turn: (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0) || pad.turn || 0,
    gas: keys.ArrowUp || keys.KeyW || pad.gas || 0,
    brake: keys.ArrowDown || keys.KeyS || pad.brake || 0,
    drift: keys.Space || pad.drift,
    boost: keys.ShiftLeft || keys.ShiftRight || pad.boost,
  };
}
function showroomView() {
  let portrait = W / H < 0.8,
    shift = state === 'home' ? 0.178 : 0.205;
  let angle = garageYaw + 0.12 * sin(clock * 0.31),
    d = portrait ? max(8.9, (4.18 * H) / W) : 6.52;
  cam.position.set(home.x + sin(angle) * d, 1.52, home.z + cos(angle) * d);
  cam.fov = portrait ? 63 : clamp(61 / (W / H) ** 0.52, 32, 67);
  cam.setViewOffset(
    W,
    H,
    portrait ? 0 : -shift * W,
    portrait ? (state === 'home' ? 0.076 : 0.24) * H : -0.012 * H,
    W,
    H,
  );
  lookPoint.set(home.x, 0.74, home.z);
  headlight.visible = false;
  car.visible = true;
  if ($('padNote'))
    $('padNote').textContent = gamepadActive
      ? controllers.nintendo
        ? 'Nintendo　 /　 A select • B back'
        : 'Controller ready　 /　 A to select'
      : 'Drag to orbit　 /　 Enter to drive';
}
function loop(t) {
  let dt = min(0.09, (t - previousTime) / 1000 || 0.016);
  previousTime = t;
  clock += dt;
  player.frameTime = dt;
  let input = controls();
  if (state === 'drive') {
    for (let remaining = dt; remaining > 0.000001 && state === 'drive';) {
      let step = min(remaining, 1 / 90);
      worldTime += step;
      simulate(step, input);
      remaining -= step;
    }
    if (state === 'drive') {
      pose(car, player, dt);
      updateView(dt);
      hudUpdate();
      ext.motion?.(dt, input);
    }
  } else if (isShowroom()) {
    worldTime += dt;
    showroomView();
    ext.showroom?.(dt);
  }
  ext.tick?.(dt);
  if (
    state === 'drive' ||
    isShowroom() ||
    initial ||
    state === 'show' ||
    state === 'photo' ||
    state === 'ride'
  ) {
    cam.lookAt(lookPoint);
    animateCity(dt);
    ext.city?.(dt);
    effects(dt);
    render(
      car,
      state === 'drive' && profile.cinema ? (player.boost ? 0.89 : clamp((player.v - 43) / 138, 0, 0.35)) : 0,
    );
  }
  ext.after?.();
  soundStep();
  if (initial) {
    $('loading').hidden = true;
    initial = false;
  }
  requestAnimationFrame(loop);
}
setVehicle(profile.car);
place(home);
refresh();
requestAnimationFrame(loop);

// Mouse driving: hold left for nitro, right for handbrake, wheel changes camera.
const stage = $('screen');
stage.addEventListener('contextmenu', (e) => e.preventDefault());
stage.addEventListener('pointerdown', (e) => {
  if (state === 'drive' && e.pointerType === 'mouse') keys[e.button === 2 ? 'Space' : 'ShiftLeft'] = 1;
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') keys[e.button === 2 ? 'Space' : 'ShiftLeft'] = 0;
});
stage.addEventListener('wheel', () => state === 'drive' && press('KeyC'), { passive: true });
