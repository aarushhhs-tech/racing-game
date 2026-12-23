'use strict';
(() => {
  const tile = ext.tile,
    crews = ['Late Apex', 'Northstar', 'Volt Club'],
    album = () => (profile.west ??= { photos: [], wins: [0, 0, 0], rides: {} });
  const locations = ext.westPlaces;
  const photos = [
    locations[0],
    { ...meetSpot, name: 'Underground meet' },
    { ...mesaCircuit.points[0], name: 'Mesa Park grid' },
    siteBy('pier'),
  ];
  const group = (name, body) =>
    '<h3 style="margin:18px 0 8px">' + name + '</h3><div class=tiles>' + body + '</div>';
  ext.sheets.plus = () => {
    const a = album();
    return (
      '<div class=explain><b class=lime>WESTLINE　 /　 DRIVER CLUB</b><p>Hold gas and brake to stage, then release the brake. Hold gas and Space at rest for a burnout. Steer to spin. L lights • Z / X signals • O doors • B hood • N trunk. Park before opening panels.</p></div>' +
      group(
        'Track & street',
        tile('west~1', 'Sky Deck', 'Drive up the ramp and turn left for the exit') +
          tile(
            'qual',
            'Mesa qualifying',
            a.best ? 'Best ' + timer(a.best) : 'One solo lap • break 2 minutes',
          ) +
          tile('track', 'Open track day', 'Three solo laps • best lap recorded') +
          tile('grid', 'Westline Invitational', 'Two laps • grid advantage from qualifying') +
          tile('run~getaway', 'Getaway driver', 'Pickup, checkpoint and escape • 105 seconds', '$12,800') +
          tile('signal', 'Red-light duel', 'Stop beside traffic at a red signal. Press Y to challenge.') +
          tile('slips', 'Pink slips', 'Stake an eligible spare car') +
          tile('tune', 'Engine lab', 'Power delivery, suspension and gearing'),
      ) +
      group(
        'Crew battles',
        crews
          .map((name, i) =>
            tile(
              'battle~' + i,
              name,
              rivalStyles[i].name + ' • ' + rivalStyles[i].label,
              a.wins[i] + ' wins',
            ),
          )
          .join(''),
      ) +
      group(
        'Around town',
        locations
          .filter((_, i) => i !== 1)
          .map((o) => tile('west~' + locations.indexOf(o), o.name, o.info))
          .join('') +
          tile('business', 'Iron Yard', 'Buy, repair and resell salvage') +
          tile('meet', 'Underground club', 'Meet the drivers and vote') +
          tile('game~golf', 'Willow golf', 'Three holes • variable wind') +
          tile('game~bowl', 'Bowling', 'Night lanes') +
          tile('game~pool', 'Pool', 'Corner pocket') +
          tile('casino', 'Lucky Gate', 'Table games and race betting') +
          tile('storm', 'Thunderstorm', 'Heavy rain, thunder and lightning', profile.storm ? 'ON' : 'OFF') +
          tile('stations', 'City radio', 'Neon 81 • Sunset AM • off', ext.station()) +
          tile('cycle', 'Time of day', 'Sunrise, sunset and midnight', profile.sky === 3 ? 'CYCLE' : 'FIXED'),
      ) +
      group(
        'Photo tour • park and frame the car with V',
        photos
          .map((o, i) =>
            tile('shoot~' + i, o.name, 'Save a photo within 35 m', a.photos.includes(i) ? '✓' : '$1,800'),
          )
          .join(''),
      ) +
      group(
        'Home garages',
        ['home', 'villa']
          .map((id) =>
            profile.night.homes.includes(id)
              ? tile(
                  'parkcar~' + id,
                  'Assign to ' + siteBy(id).name,
                  'Set current car as default for this home • ' +
                    escapeHTML(profile.garage[a.rides[id]]?.name || 'Empty'),
                ) + tile('retrieve~' + id, 'Drive from ' + siteBy(id).name, 'Load your assigned car')
              : tile('find~' + id, siteBy(id).name, 'Visit and purchase property'),
          )
          .join(''),
      )
    );
  };
  const oldAction = ext.action;
  ext.action = (what) => {
    const [k, v] = what.split('~'),
      i = +v;
    if (k === 'n-west') {
      ext.goCity(locations[i], -PI / 2);
      toast(locations[i].name);
      return true;
    }
    if (k === 'n-cycle') {
      profile.sky = profile.sky === 3 ? 0 : 3;
      save();
      refresh();
      return true;
    }
    if (k === 'n-stations') {
      ext.tuneRadio();
      refresh();
      return true;
    }
    if (k === 'n-storm') {
      profile.storm = !profile.storm;
      profile.weather = profile.storm ? 2 : 0;
      save();
      refresh();
      return true;
    }
    if (k === 'n-shoot') {
      ext.goCity();
      aimAt(photos[i]);
      toast('Frame your car near ' + photos[i].name + ' • V then Space', 4);
      return true;
    }
    if (k === 'n-signal') {
      ext.goCity({ x: 0, z: 24, y: 0 });
      toast('Pull up alongside a stopped driver at a red light • Y', 5);
      return true;
    }
    if (k === 'n-parkcar') {
      album().rides[v] = profile.car;
      save();
      refresh();
      return true;
    }
    if (k === 'n-retrieve') {
      const id = album().rides[v];
      if (!profile.owned.includes(id)) return (toast('Assign an owned car first'), true);
      profile.car = id;
      save();
      ext.goCity(siteBy(v));
      setVehicle(id);
      return true;
    }
    if (k === 'n-battle') {
      ext.specialRace(events[[0, 3, 7][i]], 'battle', {
        laps: 1,
        name: crews[i] + ' • ' + rivalStyles[i].name,
        opponent: i,
        boss: rivalStyles[i].name,
        prize: 8200,
      });
      return true;
    }
    if (['n-qual', 'n-grid', 'n-track'].includes(k)) {
      const grid = k === 'n-grid',
        qual = k === 'n-qual';
      const seed = album().best || Infinity;
      ext.specialRace(events[15], k.slice(2), {
        name: grid ? 'Westline Invitational' : qual ? 'Mesa qualifying' : 'Mesa track day',
        solo: !grid,
        laps: grid ? 2 : qual ? 1 : 3,
        prize: grid ? 27000 : qual ? 2200 : 8500,
      });
      if (grid) {
        const headStart = seed < 105 ? 2.4 : seed < 120 ? 1.2 : 0;
        for (let r of rivals) r.delay += headStart;
        toast(
          headStart
            ? 'Qualified • ' + headStart + 's start advantage'
            : 'Qualify under 2:00 for a head start',
          3,
        );
      }
      return true;
    }
    return oldAction(what);
  };
  ext.seriesResult = (r, s) => {
    const a = album();
    if (r.e.solo) {
      a.best = min(a.best || Infinity, r.bestLap);
      s.title = r.e.custom === 'qual' ? (r.t < 120 ? 'Qualified' : 'Lap complete') : 'Session complete';
      s.note =
        'Best lap ' +
        timer(a.best) +
        ' • ' +
        (a.best < 105 ? 'Gold seed' : a.best < 120 ? 'Silver seed' : 'Target 2:00');
    }
    if (r.e.custom === 'battle' && s.win) {
      a.wins[r.e.opponent]++;
      s.note = 'Beat ' + crews[r.e.opponent] + ' • ' + a.wins[r.e.opponent] + ' wins';
    }
    if (!r.e.solo && rivals.length) {
      const gap = min(
        ...rivals.map((o) => (o.done ? abs(r.t - o.finish) : (r.e.distance - o.run) / max(1, o.v))),
      );
      if (gap < 0.5) {
        r.close = true;
        s.detail += ' • Photo finish ' + gap.toFixed(3) + ' s (est.)';
      }
    }
    save();
  };
  ext.photoCredit = () => {
    const a = album(),
      p = player;
    if (race || foot || abs(p.v) > 1 || dist(cam.position, p) < 2) return;
    const screen = new V(p.x, p.y + 0.7, p.z).project(cam);
    if (abs(screen.x) > 0.83 || abs(screen.y) > 0.82 || abs(screen.z) > 1) return;
    for (const [i, o] of photos.entries())
      if (dist(o, p) < 35 && !a.photos.includes(i)) {
        a.photos.push(i);
        ext.reward(o.name + ' • Photo tour', 1800, 20);
        break;
      }
  };
  let challenger = null,
    service = 0;
  const oldKey = ext.key;
  ext.key = (code) => {
    if (
      state === 'drive' &&
      (code === 'KeyY' || (gamepadActive && code === 'KeyJ')) &&
      challenger &&
      !race &&
      !police.heat &&
      !ext.activeJob()
    ) {
      const a = challenger;
      challenger = null;
      const pts = [];
      for (let d = 0; d <= min(330, a.path.length - a.s); d += 10) pts.push(along(a.path, a.s + d));
      if (pts.length < 10) return false;
      const rival = floor(Math.random() * 3);
      ext.specialRace(events[0], 'lights', {
        route: pathLen(pts),
        laps: 1,
        type: 'Sprint',
        name: 'Lights out • ' + crews[rival],
        boss: rivalStyles[rival].name,
        opponent: rival,
        prize: 2700,
      });
      return true;
    }
    return oldKey(code);
  };
  ext.roadNotice = () => {
    challenger = null;
    if (foot || race || police.heat || ext.activeJob() || explosion) return '';
    if (dist(player, locations[2]) < 17 && abs(player.v) < 1) {
      if (worldTime > service) {
        player.damage = 0;
        boostLeft = stats.nitro;
        service = worldTime + 8;
      }
      return 'Jet Fuel • Repaired and recharged';
    }
    if (abs(player.v) < 3)
      challenger = traffic.find(
        (a) =>
          a.crossings &&
          !a.ghost &&
          a.v < 2 &&
          dist(a, player) < 13 &&
          a.s < a.path.length - 100 &&
          abs(delta(player.yaw - a.yaw)) < 0.65 &&
          signals.some((s) => dist(s, a) < 13 && lightState(s.i, s.j, s.axis) === 0),
      );
    if (challenger) return (gamepadActive ? 'D-pad right' : 'Y') + ' • Challenge this driver';
    if (abs(player.x + 1930) < 69 && abs(player.z - 200) < 16) return 'Roadworks • Merge around the barrier';
    return '';
  };
})();
