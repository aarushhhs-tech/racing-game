'use strict';
(() => {
  const markets = ext.markets;
  const places = [
    ...sites,
    ...coreLandmarks,
    ...ext.westPlaces,
    { ...mesaCircuit.points[0], name: 'Mesa Park GP', info: 'Raceway • Start and finish', c: '#ff956b' },
    { ...home, name: 'Home garage', info: 'Garage and starting point', c: '#bbff58' },
    { ...meetSpot, name: 'Underground meet', info: 'B1 ramp • Car meet', c: '#ff6bb0' },
  ];
  const layers = ['Races', 'Places', 'Markets'];
  let cached,
    mode = 0,
    choice = [0, 2, 0],
    pin = null,
    center = null,
    zoom = 1,
    view,
    drag,
    moved = false,
    hits = [];
  const list = () => [events, places, markets][mode];
  const active = () => pin || (mode ? list()[choice[mode]] : events[selected].start);
  const distance = (p) =>
    dist(driverPos(), p) > 999
      ? (dist(driverPos(), p) / 1000).toFixed(1) + ' km'
      : round(dist(driverPos(), p)) + ' m';
  const stamp = (i) => profile.stamps?.includes(i);
  function focus(p, z = 4) {
    center = p;
    zoom = z;
  }
  function select(i) {
    pin = null;
    if (mode) choice[mode] = i;
    else selected = i;
    const target = active();
    focus(target, mode ? 5 : 2.2);
    if (!mode) {
      const pts = events[selected].route.points,
        x = pts.map((p) => p.x),
        z = pts.map((p) => p.z);
      center = point((min(...x) + max(...x)) / 2, (min(...z) + max(...z)) / 2);
      zoom = clamp(2500 / max(1, max(...x) - min(...x), max(...z) - min(...z)), 1, 7);
    }
    refresh(true);
  }
  ext.atlasScreen = () => {
    let rows = mode
      ? list()
          .map((p, i) =>
            btn(
              'poi~' + i,
              '<span><b style="color:' +
                p.c +
                '">' +
                String(i + 1).padStart(2, '0') +
                '　</b>' +
                p.name +
                '<small>' +
                p.info.split(' • ')[0] +
                '</small></span><span class="numbers">' +
                (mode === 2 && stamp(i) ? '✓ ' : '') +
                distance(p) +
                '</span>',
              !pin && choice[mode] === i ? 'active' : '',
            ),
          )
          .join('')
      : '';
    const tabbar = layers
      .map((l, i) =>
        btn(
          'layer~' + i,
          l + (i === 2 ? ' ' + (profile.stamps?.length || 0) + '/8' : ''),
          mode === i ? 'chosen' : '',
        ),
      )
      .join('');
    const head =
      '<section class="panel mapbox atlas"><div class=cartography><canvas id=mapCanvas aria-label="Port Luma • drag to pan, click to select a road"></canvas><div class="tools">' +
      btn('atlasIn', '+', 'ghost', 'aria-label="Zoom in"') +
      btn('atlasOut', '−', 'ghost', 'aria-label="Zoom out"') +
      btn('atlasCore', 'Core') +
      btn('atlasEast','East') +
      btn('atlasHere', 'Me') +
      btn('atlasFit', 'All') +
      '</div><small class=mapTip>Drag to pan　 /　 Tap a road to drop a pin</small></div><div class=events><div class=row><h2>Port Luma</h2>' +
      btn('back', 'Back', 'ghost') +
      '</div><div class=layers>' +
      tabbar +
      '</div>';
    let tail = mode ? '' : raceScreen();
    if (!mode && !pin) return head + tail;
    let item = active();
    const details = pin
      ? 'Nearest road • ' + distance(item) + ' away'
      : mode === 2
        ? item.info +
          (stamp(choice[2])
            ? ' • Visited'
            : ' • ' + ((profile.stamps?.length || 0) === 7 ? '$10,000 + 100 REP' : '$750 + 15 REP'))
        : item.info;
    return (
      head +
      (mode
        ? '<div id=eventlist class=eventlist>' + rows + '</div>'
        : tail.slice(0, tail.indexOf('<div class=brief>'))) +
      '<div class=brief><h3>' +
      item.name +
      '</h3><p>' +
      details +
      '</p><div class=row>' +
      btn('atlasGo', 'Set GPS ↗', 'primary fill') +
      (pin ? btn('atlasRemove', 'Remove') : gps ? btn('atlasClear', 'Clear GPS') : '') +
      '</div></div></div></section>'
    );
  };
  const screen = ext.screen;
  ext.screen = (next) => {
    screen?.(next);
    if (next === 'map') {
      mode = 0;
      pin = center = null;
      zoom = 1;
    }
  };
  const previous = ext.action;
  ext.action = (id) => {
    if (state !== 'map') return previous(id);
    if (id.startsWith('layer~')) {
      mode = +id.split('~')[1];
      pin = null;
      center = null;
      zoom = 1;
      refresh();
      return true;
    }
    if (id.startsWith('poi~') || id.startsWith('event')) {
      select(+id.replace(/^(poi~|event)/, ''));
      return true;
    }
    switch (id) {
      case 'atlasIn':
        magnify(1.55);
        break;
      case 'atlasOut':
        magnify(1 / 1.55);
        break;
      case 'atlasFit':
        center = null;
        zoom = 1;
        drawMap(false);
        break;
      case 'atlasCore':
        focus(point(0, -20), 5);
        drawMap(false);
        break;
      case 'atlasEast':
        focus(point(1310,65),3);drawMap(false);break;
      case 'atlasHere':
        focus(driverPos(), 7);
        drawMap(false);
        break;
      case 'atlasRemove':
        pin = null;
        refresh();
        break;
      case 'atlasClear':
        aimAt(null);
        refresh();
        break;
      case 'atlasGo': {
        let target = active();
        if (ext.activeJob?.()) {
          toast('Finish your current job first');
          return true;
        }
        if (menuFrom === 'home') enterCity();
        else resume();
        aimAt(target);
        toast('GPS • ' + target.name);
        break;
      }
      default:
        return previous(id);
    }
    return true;
  };
  // Use the same dimensions as the eastern terrain and terminal geometry.
  ext.eastMap=({ctx:g,xy,scale,small,p})=>{
    if(small && p.x<420)return;
    const rect=(x,z,w,h,c)=>{
      const [u,v]=xy({x,z});
      g.fillStyle=c;g.fillRect(u-w*scale/2,v-h*scale/2,w*scale,h*scale);
    };
    rect(1335,100,1180,1500,'#152e30');
    rect(1290,-383,1070,226,'#273650');
    rect(1200,-230,260,50,'#55728d');
    rect(1200,-266,239,9,'#83d7ed');
    rect(1430,-240,24,24,'#8499bd');
    for(const x of [1000,1130,1260,1390]){
      rect(x,-350,6,37,'#d3e7fa');rect(x,-350,36,6,'#d3e7fa');
      rect(x,-335,13,3,'#adc5e9');
    }
    for(const [x,z] of [[930,440],[1220,520],[1180,220]])rect(x,z,20,15,'#c48861');
    if(!small)for(let i=0;i<7;i++){
      const [x,y]=xy({x:1855,z:-255+i*135});
      for(let j=0;j<5;j++){
        g.beginPath();g.ellipse(x,y,(125-19*j)*scale,(86-13*j)*scale,-.42,0,TAU);
        g.strokeStyle='#41706790';g.lineWidth=.85;g.stroke();
      }
    }
    if(scale>.19)for(const tower of ext.valleyTowers){
      const [x,y]=xy(tower);
      g.beginPath();
      for(let j=0;j<3;j++){g.moveTo(x,y);g.lineTo(x+5*sin(j*TAU/3),y+5*cos(j*TAU/3));}
      g.strokeStyle='#adf6d7';g.lineWidth=1.35;g.stroke();
    }
  };
  ext.mapDetail=({ctx:g,xy,scale,line,small,p})=>{
    if(small && p.x<420)return;
    g.save();
    g.setLineDash([max(2,scale*9),max(2,scale*6)]);
    line([point(765,-420),point(1794,-420)],'#c6deff',max(1,scale*2));
    g.setLineDash([]);
    for(const e of ext.tunnelRoads)line([e.a,e.b],'#15122c',max(2,scale*15));
    for(const e of ext.tunnelRoads)line([e.a,e.b],'#77e4ff',max(1,scale*2.5));
    g.restore();
  };
  const bounds=mapBounds();
  function bounded(x, z) {
    return point(clamp(x,bounds.x0-70,bounds.x1+70),clamp(z,bounds.z0-70,bounds.z1+70));
  }
  ext.viewport = (w, h, base, cx, cz) => {
    const scale = base * zoom;
    if (center) {
      cx = center.x;
      cz = center.z;
    }
    view = { cx, cz, scale, w, h, midY: h / 2 };
    return view;
  };
  function world(x, y) {
    return point(view.cx + (x - view.w / 2) / view.scale, view.cz + (y - view.h / 2) / view.scale);
  }
  function magnify(f, x = view.w / 2, y = view.h / 2) {
    const from = world(x, y),
      next = clamp(zoom * f, 1, 22);
    center =
      next === 1
        ? null
        : bounded(from.x + ((view.cx - from.x) * zoom) / next, from.z + ((view.cz - from.z) * zoom) / next);
    zoom = next;
    drawMap(false);
  }
  menu.addEventListener(
    'wheel',
    (e) => {
      if (e.target.id !== 'mapCanvas') return;
      e.preventDefault();
      magnify(e.deltaY < 0 ? 1.25 : 0.8, e.offsetX, e.offsetY);
    },
    { passive: false },
  );
  menu.addEventListener('pointerdown', (e) => {
    if (e.target.id !== 'mapCanvas') return;
    moved = false;
    drag = { x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz, id: e.pointerId };
    e.target.setPointerCapture(e.pointerId);
  });
  menu.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (hypot(dx, dy) > 4) moved = true;
    if (moved) {
      center = bounded(drag.cx - dx / view.scale, drag.cz - dy / view.scale);
      drawMap(false);
    }
  });
  for (let type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    menu.addEventListener(type, () => (drag = null));
  ext.atlasClick = (e) => {
    if (moved) {
      moved = false;
      return true;
    }
    let x = e.offsetX,
      y = e.offsetY,
      hit = hits.map((a) => ({ ...a, d: hypot(a.x - x, a.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (hit?.d < 14) {
      select(hit.i);
      return true;
    }
    let p = world(x, y),
      q = null;
    for (let s of streets) {
      let a = closest(p, s.a, s.b);
      if (!q || a.d < q.d) q = a;
    }
    if (q.d > max(25, 20 / view.scale)) {
      toast('Pick a road closer to shore');
      return true;
    }
    pin = { ...point(q.x, q.z, q.y), name: 'Dropped pin' };
    refresh();
    return true;
  };
  ext.drawAtlas = ({ ctx: g, xy, w, h, line, p, scale }) => {
    hits = [];
    const target = active();
    if ((mode || pin) && (!cached || target !== cached.target || p.x !== cached.x || p.z !== cached.z))
      cached = { target, x: p.x, z: p.z, points: [p, ...routeTo(p, target)] };
    const route = !mode && !pin ? events[selected].route.points : cached.points;
    line(route, '#070e21', 7);
    line(route, '#cdff50', 3.2);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let used = [];
    function label(x, y, text, color, size = 11, force = false) {
      g.font = 'bold ' + size + 'px system-ui';
      let width = g.measureText(text).width + 14;
      if (force) {
        x = clamp(x, width / 2 + 4, w - width / 2 - 4);
        y = clamp(y, 13, h - 18);
      }
      if (
        !force &&
        (x < width / 2 ||
          x > w - width / 2 ||
          y < 12 ||
          y > h - 25 ||
          used.some((a) => abs(x - a.x) < (width + a.width) / 2 + 3 && abs(y - a.y) < 22))
      )
        return;
      g.fillStyle = '#071222ed';
      g.beginPath();
      g.roundRect(x - width / 2, y - 10, width, 20, 5);
      g.fill();
      g.fillStyle = color;
      g.fillText(text, x, y);
      used.push({ x, y, width });
    }
    function circle(x, y, r, c) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = c;
      g.fill();
    }
    let [tx, ty] = xy(target);
    let pts = list().map((a, i) => {
      const [x, y] = xy(mode ? a : a.start);
      return {
        x,
        y,
        i,
        c: mode ? a.c : a.boss ? '#ff6185' : lockReason(a) ? '#8497ba' : '#61eeff',
        name: a.name,
      };
    });
    hits = pts.filter((a) => a.x >= 0 && a.y >= 0 && a.x < w && a.y < h);
    used = hits.map((a) => ({ ...a, width: 20 }));
    const visible = tx >= 0 && ty >= 0 && tx < w && ty < h;
    if (visible)
      label(
        tx,
        ty < 50 ? ty + 27 : ty - 27,
        mode || pin ? target.name : events[selected].name,
        '#daff66',
        12,
        true,
      );
    if (zoom >= 3) {
      for (const [x, z, n] of [
        [-210, -212, 'ARTS ROW'],
        [-68, -202, 'JUNIPER'],
        [210, 212, 'ARENA'],
        [70, -355, 'BEACON'],
        [-207, 66, 'OLD EXCHANGE'],
        [70, 78, 'BANK ROW'],
        [60, 392, 'SOUTH GATE'],
      ])
        label(...xy(point(x, z)), n, '#c7ecd8', 10);
    }
    if (zoom >= 2)
      for (let a of hits) if (a.x !== tx || a.y !== ty) label(a.x, a.y - 21, a.name, '#f2f5ff', 10);
    for (let [x, z, n] of [
      [1230,-474,'EAST BAY'],
      [1140,508,'WINDMILL VALLEY'],
      [1725,409,'HIKARI PASS'],
      [-1750, 1640, 'MESA PARK GP'],
      [-145, -1110, 'CLOUDRISE'],
      [-1330, -420, 'WEST HILLS'],
      [-1440, 565, 'LAKE COUNTRY'],
      [0, -355, 'PRISM CORE'],
      [-405, 370, 'EMBER LANE'],
      [396, -240, 'BREAKWATER'],
      [0, 555, 'HALO EXPRESS'],
      [220, 720, 'SOUTH COAST'],
      [-245, 923, 'AERO STRIP'],
      [35, 1360, 'MIDTOWN'],
      [40, 2100, 'SOUTH END'],
    ])
      label(...xy(point(x, z)), n, '#b0c8ed', 10);
    for (let a of hits) {
      const big = zoom >= 3;
      circle(a.x, a.y, big ? 10 : 5, '#060d20');
      circle(a.x, a.y, big ? 8 : 3.7, a.c);
      if (big) {
        g.font = 'bold 10px system-ui';
        g.fillStyle = '#071022';
        g.fillText(mode === 2 && stamp(a.i) ? '✓' : a.i + 1, a.x, a.y);
      }
    }
    if (visible) {
      g.lineWidth = 2;
      g.strokeStyle = '#d5ff44';
      g.beginPath();
      g.arc(tx, ty, 12, 0, TAU);
      g.stroke();
      if (pin) circle(tx, ty, 5, '#daff44');
    }
    g.save();
    g.translate(...xy(p));
    g.rotate(p.yaw);
    g.beginPath();
    g.moveTo(0, -10);
    g.lineTo(7, 8);
    g.lineTo(0, 5);
    g.lineTo(-7, 8);
    g.closePath();
    g.fillStyle = '#fff';
    g.strokeStyle = '#101633';
    g.stroke();
    g.fill();
    g.restore();
    if(zoom>=4){
      for(const f of ext.shopFronts){
        const [x,y]=xy(f);
        if(x<0||x>w||y<0||y>h)continue;
        circle(x,y,2.6,'#'+f.hue.toString(16));
        if(zoom>=8)label(x+f.side*52,y,['Loop Vinyl','North Coffee','24 Mart','Sol Photo'][[0xef5795,0xffab50,0x4ce8b2,0x789aff].indexOf(f.hue)],'#ffe2b8',10);
      }
    }
    const meters = [10, 25, 50, 100, 200, 500, 1000].find((n) => n * scale >= 34) || 1000;
    g.fillStyle = '#e6f1ff';
    g.fillRect(15, 24, meters * scale, 2);
    g.font = 'bold 10px monospace';
    g.textAlign = 'left';
    g.fillText('N ↑   ' + meters + ' m', 15, 15);
  };
  ext.localMap = (dot, g, xy) => {
    for (let [i, m] of markets.entries())
      if (dist(m, driverPos()) < 320) {
        dot(m, 5, '#151628');
        dot(m, 3, stamp(i) ? '#7c8dae' : m.c);
      }
    if (gps) {
      dot(gps, 5, '#d7ff45');
      dot(gps, 2, '#0b1120');
    }
  };
})();
