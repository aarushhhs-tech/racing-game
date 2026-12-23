'use strict';
(() => {
  const tiles = ext.tile,
    s = ext.sheets;
  let budgetParts = [0, 0, 0, 0],
    plan = [0, 2, 5];
  let targets = [
    ['Spark', 0, 0],
    ['Loop', 0, -280],
    ['Rush', 280, -280],
    ['Docks', 420, 0],
    ['Lantern', -280, -140],
    ['Plaza', 140, 280],
    ['Pier', 420, 280],
    ['West', -420, 280],
  ];
  const rows = (...items) => '<div class=tiles>' + items.join('') + '</div>';
  const card = (head, desc) => '<div class=explain><h3>' + head + '</h3><p>' + desc + '</p></div>';
  const orders = [
    ['Aya', 530, 1420],
    ['Nova', 620, 1340],
    ['Sol', 840, 1430],
    ['Flux', 730, 1380],
  ];
  function club() {
    const [n, h, m] = orders[(profile.night.contracts || 0) % orders.length];
    return (
      card(
        n + '’s request',
        'Show a build with at least ' +
          h +
          ' HP weighing less than ' +
          m +
          ' kg. Complete this order for $3,000.',
      ) +
      rows(
        tiles('tune', 'Engine lab', carName(profile.car) + ' • ' + specs(profile.car).hp + ' HP', 'DYNO'),
        tiles('contract', 'Show your build', 'Earn cash for meeting the brief'),
        tiles('business', 'Iron Yard', 'Repair, test and resell cars'),
        tiles('junkyard', 'Junkyard challenge', 'Make a racer on $5,000'),
        tiles('meet', 'Friday meet', 'Vote for a car'),
        tiles('planner', 'Route builder', 'Race your own course'),
        tiles('slips', 'Pink slips', 'Put a spare car on the line'),
        tiles('garage', 'Garage', 'Choose a car and swap engines'),
      ) +
      card(
        'Collection',
        profile.owned.length +
          ' cars • ' +
          profile.night.homes.length +
          ' properties • ' +
          profile.night.relics.length +
          ' diamonds • ' +
          (profile.night.contracts || 0) +
          ' orders completed',
      )
    );
  }
  s.build = club;
  const setup = () => (profile.garage[profile.car].tune ??= {});
  function setting(key, caption, arr, val) {
    let c = setup(),
      current = key.startsWith('g_') ? c.gears?.[+key.slice(2)] || 1 : (c[key] ?? val);
    return (
      '<label class="row dial">' +
      caption +
      '<select data-setup="' +
      key +
      '">' +
      arr
        .map(
          ([v, label]) =>
            '<option value="' + v + '" ' + (current === v ? 'selected' : '') + '>' + label + '</option>',
        )
        .join('') +
      '</select></label>'
    );
  }
  function dial(key, name, arr, val, unit = '') {
    return setting(
      key,
      name,
      arr.map((n) => [n, n + unit]),
      val,
    );
  }
  function dyno() {
    let { hp, mass, redline, displacement, cyl } = specs(profile.car),
      dots = [],
      torque = [];
    for (let j = 0; j <= 42; j++) {
      let t = j / 42,
        rpm = (0.13 + t * 0.87) * redline,
        curve = hp * min(1, (rpm / redline) * (0.8 + 0.48 * sin(t * 2.7)) * (1 - 0.08 * Math.pow(t, 11)));
      dots.push(20 + j * 13 + ',' + (127 - (103 * curve) / hp));
      torque.push(20 + j * 13 + ',' + (127 - (((74 * curve) / rpm) * redline) / hp));
    }
    return (
      '<div class="dyno"><div class=row><b>' +
      carName(profile.car) +
      '　' +
      (cyl === 1 ? 'EV' : displacement.toFixed(1) + ' L') +
      '</b><span class=lime>' +
      hp +
      ' HP　/　' +
      mass +
      ' KG</span></div><svg viewBox="0 0 592 154" role="img" aria-label="Simulated power and torque curves">' +
      [20, 55, 90, 125].map((y) => '<path d="M20 ' + y + ' H566" stroke="#adbddd33"/>').join('') +
      '<polyline points="' +
      dots.join(' ') +
      '" fill="none" stroke="#d5ff44" stroke-width="4"/><polyline points="' +
      torque.join(' ') +
      '" fill="none" stroke="#43e5ff" stroke-width="3"/><text fill="#d5ff44" x="20" y="147">POWER</text><text fill="#43e5ff" x="150" y="147">TORQUE</text><text x="446" y="147" fill="#fff">' +
      redline +
      ' RPM</text></svg><small>Estimated curves • Changes save to your car</small></div>'
    );
  }
  s.tune = () => {
    const t = setup(),
      ev = specs(profile.car).cyl === 1;
    return (
      dyno() +
      '<div class=tiles>' +
      (!ev
        ? dial('bore', 'Bore', [78, 82, 86, 90, 94], 86, ' mm') +
          dial('stroke', 'Stroke', [74, 80, 86, 92, 98], 86, ' mm') +
          dial('compression', 'Compression', [8, 9, 10, 11, 12, 13], 10, ' to 1') +
          setting(
            'exhaust',
            'Exhaust',
            [
              [0, 'Street'],
              [1, 'Race'],
              [2, 'Touring'],
            ],
            0,
          )
        : '') +
      setting(
        'transmission',
        'Transmission',
        [
          [0, 'Auto'],
          [1, 'Manual Q / E'],
        ],
        0,
      ) +
      setting(
        'drive',
        'Power delivery',
        [
          [0, 'Balanced'],
          [1, 'Rear-wheel drive'],
          [2, 'All-wheel drive'],
          [3, 'Front-wheel drive'],
        ],
        0,
      ) +
      setting(
        'aero',
        'Splitter & diffuser',
        [
          [0, 'Factory'],
          [1, 'Carbon'],
          [2, 'Redline'],
        ],
        0,
      ) +
      setting(
        'stripe',
        'Racing stripe',
        [
          [0, 'None'],
          [1, 'Pearl'],
          [2, 'Onyx'],
          [3, 'Flame'],
        ],
        0,
      ) +
      dial('springs', 'Ride height', [0, 1, 2, 3], 0, ' steps lower') +
      dial('camber', 'Camber', [0, 2, 4, 6], 0, '°') +
      setting(
        'wide',
        'Body kit',
        [
          [0, 'Stock'],
          [1, 'Wide arches'],
        ],
        0,
      ) +
      setting(
        'wrap',
        'Wrap',
        [
          [0, 'Clean'],
          [1, 'Frost slash'],
          [2, 'Crimson slash'],
        ],
        0,
      ) +
      '<label class="row dial">Plate<input maxlength="9" id="plate" value="' +
      escapeHTML(t.plate || 'LUMA 81') +
      '"></label>' +
      dial('final', 'Final drive', [0.88, 1, 1.12, 1.24], 1, ' ×') +
      Array.from({ length: 6 }, (_, i) =>
        dial('g_' + i, 'Gear ' + (i + 1) + ' length', [0.92, 0.96, 1, 1.04, 1.08], 1, ' ×'),
      ).join('') +
      tiles('run~speed', 'Test on runway', 'Time your speed at the trap') +
      tiles('garage', 'Garage', 'Engine swap, wheels & paint') +
      '</div>'
    );
  };
  ext.setting = (t) => {
    if (!t.dataset.setup && t.id !== 'plate') return false;
    let c = setup(),
      key = t.dataset.setup;
    if (t.id === 'plate')
      c.plate = t.value
        .toUpperCase()
        .replace(/[^A-Z0-9 -]/g, '')
        .slice(0, 9);
    else if (key.startsWith('g_')) (c.gears ??= [1, 1, 1, 1, 1, 1])[+key.slice(2)] = +t.value;
    else c[key] = +t.value;
    stats = specs(profile.car);
    setVehicle(profile.car);
    save();
    let pos = $('sheet').scrollTop;
    refresh(true);
    $('sheet').scrollTop = pos;
    return true;
  };
  s.business = () => {
    let data = profile.night.salvage;
    if (!data)
      return (
        card(
          'Salvage auction',
          'Buy a damaged build, spend money on repairs, then sell it. Your personal car stays in the garage.',
        ) +
        rows(
          ...[3, 2, 6, 9].map((i) =>
            tiles('salvage~' + i, carName(i), 'Condition 20% • Fix and flip', money(1000 + i * 320)),
          ),
        )
      );
    let resale = round(data.price * (0.6 + data.stage * 0.43));
    return (
      card(
        carName(data.i),
        'Condition ' + (20 + data.stage * 20) + '% • Total cost ' + money(data.price + data.stage * 380),
      ) +
      rows(
        data.stage < 4
          ? tiles(
              'fix',
              'Repair ' + ['body', 'wiring', 'suspension', 'powertrain'][data.stage],
              'Improve condition by 20%',
              '$380',
            )
          : '',
        tiles('sell', 'Sell the car', 'Final sale', money(resale)),
      )
    );
  };
  s.meet = () =>
    card('Crew picks', 'Vote on the local lineup. Earn $500 and 15 REP once per day.') +
    rows(
      tiles('meetgps', 'Set GPS', 'Ramp off the east interchange'),
      tiles('meetgo', 'Visit B1', 'Drive the underground garage'),
      ...[2, 5, 7, 11].map((i, k) =>
        tiles(
          'vote~' + k,
          carName(i),
          engines[profile.garage[i].e][0] + ' • ' + specs(i).hp + ' HP',
          12 +
            floor(8 * sin(new Date().getDate() + k)) +
            (profile.night.voted === new Date().toDateString() && profile.night.vote === k ? 1 : 0) +
            ' votes',
        ),
      ),
    );
  const cost = () => budgetParts.reduce((a, n, i) => a + n * [960, 1250, 610, 550][i], 0);
  s.junkyard = () =>
    card(
      'Budget remaining　' + money(5000 - cost()),
      'Race a borrowed Pico against three rivals. Changes only apply to this challenge. Cycle each upgrade from 0 to 3.',
    ) +
    rows(
      ...['Engine', 'Turbo', 'Tires', 'Nitro'].map((v, i) =>
        tiles(
          'budget~' + i,
          v + ' • ' + budgetParts[i] + '/3',
          'Tap to change',
          money([960, 1250, 610, 550][i]),
        ),
      ),
      tiles('run~scrap', 'Start sprint', 'Borrow a Pico • 910 m'),
    );
  s.planner = () =>
    card(
      'Build a route',
      'Select two or more intersections, then race the connected streets. You can select the start again to close the loop.',
    ) +
    card('Course', plan.map((i) => targets[i][0]).join(' → ') || 'Select your start') +
    rows(
      ...targets.map(([n, x, z], i) => tiles('add~' + i, n, cityNames[avenue(x, z)], '+')),
      tiles('undo', 'Undo', 'Remove last stop'),
      tiles('run~custom', 'Race', 'Drive this route'),
    );
  s.slips = () => {
    let spare = profile.owned.filter((i) => i !== 1 && i !== 15 && i !== profile.car);
    return (
      card(
        'Pink slips',
        'Choose a spare car. A confirmed loss transfers it to your rival. The starter, custom build and active car are protected.',
      ) +
      rows(
        ...spare.map((i) => tiles('risk~' + i, carName(i), 'Stake this car in a five-block sprint')),
        spare.length ? '' : tiles('garage', 'No eligible spare', 'Add a car to enter'),
      )
    );
  };
  let risk;
  s.confirm = () =>
    card(
      'Stake ' + carName(risk) + '?',
      'Win and keep your car plus the rival’s car or $25,000. Finish behind the rival and lose the selected spare. This changes your saved garage.',
    ) +
    rows(
      tiles('run~risk', 'Accept stakes', 'One attempt • no retry on this bet'),
      tiles('slips', 'Cancel', 'Keep my car'),
    );
  ext.budget = () => budgetParts;
  ext.stakeCar = () => risk;
  ext.course = () => {
    if (plan.length < 2) return;
    let points = [];
    for (let k = 0; k < plan.length; k++) {
      let [, x, z] = targets[plan[k]],
        dest = point(x, z);
      if (!k) {
        points.push(dest);
        continue;
      }
      let pts = routeTo(points.at(-1), dest);
      for (let p of pts) if (dist(p, points.at(-1)) > 0.1) points.push(point(p.x, p.z, p.y));
    }
    let simple = points.filter(
      (p, i) =>
        i === 0 ||
        i === points.length - 1 ||
        abs(delta(angleTo(points[i - 1], p) - angleTo(p, points[i + 1]))) > 0.01,
    );
    return pathLen(simple);
  };
  ext.work = (a, v) => {
    let n = profile.night;
    switch (a) {
      case 'meetgo':
        ext.goCity(point(684, 0, -9), PI / 2);
        aimAt(meetSpot);
        break;
      case 'meetgps':
        ext.goCity();
        aimAt(meetSpot);
        toast('B1 • East interchange');
        break;
      case 'contract': {
        const [name, h, m] = orders[(n.contracts || 0) % orders.length],
          p = specs(profile.car);
        if (p.hp < h || p.mass >= m) {
          toast('Check the power and weight brief');
          break;
        }
        n.contracts = (n.contracts || 0) + 1;
        ext.reward(name + ' approved the build', 3000, 25);
        refresh();
        break;
      }
      case 'salvage': {
        let price = 1000 + v * 320;
        ext.pay(price, () => (n.salvage = { price, i: +v, stage: 0 }));
        break;
      }
      case 'fix':
        if (n.salvage?.stage < 4) ext.pay(380, () => n.salvage.stage++);
        break;
      case 'sell': {
        let d = n.salvage;
        if (!d) break;
        let price = round(d.price * (0.6 + d.stage * 0.43));
        delete n.salvage;
        ext.reward('Build sold', price, d.stage * 5);
        refresh();
        break;
      }
      case 'vote': {
        let today = new Date().toDateString();
        if (n.voted === today) {
          toast('Come back tomorrow to vote again');
          break;
        }
        n.voted = today;
        n.vote = +v;
        ext.reward('Vote recorded', 500, 15);
        refresh();
        break;
      }
      case 'budget': {
        let old = budgetParts[v];
        budgetParts[v] = (old + 1) % 4;
        if (cost() > 5000) {
          budgetParts[v] = 0;
          toast('Budget reached • Part cleared');
        }
        refresh();
        break;
      }
      case 'add':
        if (plan.length >= 9) toast('Nine stops maximum');
        else if (plan.at(-1) !== +v) {
          plan.push(+v);
          refresh();
        }
        break;
      case 'undo':
        plan.pop();
        refresh();
        break;
      case 'risk':
        risk = +v;
        ext.page('confirm');
        break;
      default:
        return false;
    }
    return true;
  };
})();
