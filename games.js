'use strict';
(() => {
  const title = {
    blackjack: 'Blackjack',
    poker: 'Five • Draw',
    basket: 'Southside hoops',
    fish: 'Breakwater fishing',
    gym: 'Iron club',
    bowl: 'Night lanes',
    dart: 'Triple twenty',
    pool: 'Corner pocket',
    golf: 'Willow • Pitch & putt',
  };
  let board,
    handler,
    pressed,
    dispose,
    game,
    stake = 0;
  const cash = () => {
    $('bank').textContent = 'CITY CASH   ' + money(profile.cash);
    ext.wallet();
  };
  const button = (k, s, c = '') => '<button data-mini="' + k + '" class="' + c + '">' + s + '</button>';
  function leave() {
    if (stake && $('leave').textContent !== 'Forfeit') {
      $('leave').textContent = 'Forfeit';
      $('msgGame').textContent = 'Leave again to forfeit this hand.';
      return;
    }
    dispose?.();
    dispose = pressed = handler = null;
    stake = 0;
    board.remove();
    board = null;
    ext.wallet();
    keys = {};
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!board) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape') leave();
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) pressed?.();
      }
    },
    true,
  );
  ext.mini = (id) => {
    if (board) return;
    game = id;
    board = document.createElement('div');
    board.id = 'tableGame';
    board.innerHTML =
      '<section><div class=row><span class="chip cyan">PORT LUMA　 /　 PLAY</span><span class=numbers id=bank></span><button id=leave data-mini=leave>Leave</button></div><h2>' +
      title[game] +
      '</h2><div id=surfaceGame></div><p id=msgGame></p><div class=bar id=acts></div></section>';
    document.body.append(board);
    cash();
    board.onclick = (e) => {
      let k = e.target.closest('[data-mini]')?.dataset.mini;
      if (k === 'leave') leave();
      else if (k) handler?.(k);
    };
    if (id === 'blackjack' || id === 'poker') cards(id === 'poker');
    else if (id === 'golf') golf();
    else sport(id);
  };
  const suit = (n) => floor(n / 13),
    rank = (n) => (n % 13) + 2;
  function total(a) {
    let n = a.reduce((v, c) => v + min(10, rank(c)), 0),
      aces = a.filter((c) => rank(c) === 14).length;
    n -= 9 * aces;
    return aces && n <= 11 ? n + 10 : n;
  }
  function poker(a) {
    let r = a.map(rank).sort((a, b) => b - a),
      unique = [...new Set(r)],
      flush = a.every((c) => suit(c) === suit(a[0]));
    let count = (n) => r.filter((k) => n === k).length;
    let straight = unique.length === 5 && (r[0] - r[4] === 4 || r.join() === '14,5,4,3,2');
    unique.sort((x, y) => count(y) - count(x) || y - x);
    let hi = count(unique[0]),
      second = count(unique[1]);
    let g =
      straight && flush
        ? 8
        : hi === 4
          ? 7
          : hi === 3 && second === 2
            ? 6
            : flush
              ? 5
              : straight
                ? 4
                : hi === 3
                  ? 3
                  : second === 2
                    ? 2
                    : hi === 2
                      ? 1
                      : 0;
    if (straight && r[1] === 5) unique = [5, 4, 3, 2, 1];
    return {
      value: g * 15 ** 5 + unique.reduce((v, n, i) => v + n * 15 ** (4 - i), 0),
      name: [
        'High card',
        'Pair',
        'Two pair',
        'Three of a kind',
        'Straight',
        'Flush',
        'Full house',
        'Four of a kind',
        'Straight flush',
      ][g],
    };
  }
  function cards(draw) {
    let deck = [],
      a = [],
      b = [],
      held = [],
      msg = $('msgGame'),
      acts = $('acts'),
      surface = $('surfaceGame');
    const bets = () =>
      [25, 100, 500].map((n) => button(n, 'Deal ' + money(n), n === 100 ? 'primary' : '')).join('');
    function hand(cards, house, end) {
      return (
        '<div class="hand">' +
        cards
          .map((c, i) => {
            let hide = house && !end && (draw || i === 1),
              cls =
                (hide ? 'back' : suit(c) % 2 ? 'red' : '') +
                (held[i] && !house && draw && !end ? ' hold' : '');
            let content = hide
              ? '///'
              : '<b>' +
                '23456789TJQKA'[rank(c) - 2].replace('T', '10') +
                '</b><em>' +
                '♠♥♣♦'[suit(c)] +
                '</em>';
            return draw && !house && !end
              ? button('card' + i, content, 'playing ' + cls)
              : '<div class="playing ' + cls + '">' + content + '</div>';
          })
          .join('') +
        '</div>'
      );
    }
    function renderCards(end) {
      surface.innerHTML =
        '<div class=felt><small>DEALER　' +
        (end ? (draw ? poker(b).name : total(b)) : '') +
        '</small>' +
        hand(b, true, end) +
        '<small>YOU　' +
        (draw ? poker(a).name : total(a)) +
        '</small>' +
        hand(a, false, end) +
        '</div>';
    }
    function finish() {
      if (!stake) return;
      if (!draw && total(a) <= 21) while (total(b) < 17) b.push(deck.pop());
      let hero = draw ? poker(a).value : total(a),
        dealer = draw ? poker(b).value : total(b);
      let result = !draw && hero > 21 ? -1 : !draw && dealer > 21 ? 1 : Math.sign(hero - dealer);
      let win = result === 1 ? 2 * stake : result === 0 ? stake : 0;
      profile.cash += win;
      msg.textContent =
        result === 1
          ? 'Win  +' + money(stake)
          : result === 0
            ? 'Push • Stake returned'
            : 'Dealer wins  −' + money(stake);
      stake = 0;
      ext.credit?.('play');
      save();
      cash();
      renderCards(true);
      acts.innerHTML = bets();
      $('leave').textContent = 'Leave';
      tone(result === 1 ? 733 : 238, 0.26);
    }
    function ready() {
      surface.innerHTML =
        '<div class="felt splash">' +
        ['♠', '♥', '♣', '♦']
          .map((x, i) => '<strong style="color:' + (i % 2 ? '#ff6881' : '#c4faff') + '">' + x + '</strong>')
          .join('') +
        '</div>';
      msg.textContent =
        (draw
          ? 'Hold cards, draw once and beat the dealer.'
          : 'Get closer to 21 than the dealer. Dealer stands on 17.') + ' Uses in-game cash only.';
      acts.innerHTML = bets();
    }
    handler = (k) => {
      if (!stake) {
        if (!['25', '100', '500'].includes(k)) return;
        if (profile.cash < +k) {
          msg.textContent = 'Earn some city cash first.';
          return;
        }
        stake = +k;
        profile.cash -= stake;
        save();
        cash();
        held = [];
        deck = Array.from({ length: 52 }, (_, i) => i);
        for (let j = 51; j > 0; j--) {
          let i = floor(Math.random() * (j + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        a = deck.splice(0, draw ? 5 : 2);
        b = deck.splice(0, draw ? 5 : 2);
        acts.innerHTML = draw
          ? button('draw', 'Draw cards', 'primary')
          : button('hit', 'Hit', 'primary') + button('stay', 'Stand');
        msg.textContent = draw
          ? 'Tap cards to hold them. Draw to replace the rest.'
          : 'Hit to take a card or stand to finish.';
        if (!draw && total(a) === 21) return finish();
      } else if (draw) {
        if (k === 'draw') {
          a = a.map((c, i) => (held[i] ? c : deck.pop()));
          b = b.map((c) => (b.some((x) => x !== c && rank(x) === rank(c)) || rank(c) > 11 ? c : deck.pop()));
          return finish();
        }
        if (k.startsWith('card')) held[+k.slice(4)] = !held[+k.slice(4)];
      } else {
        if (k === 'hit') a.push(deck.pop());
        if (k === 'stay' || total(a) >= 21) return finish();
      }
      renderCards(false);
    };
    ready();
  }
  function golf() {
    $('surfaceGame').innerHTML = '<canvas id="playfield" width="720" height="320"></canvas>';
    const ctx = document.getElementById('playfield').getContext('2d'),
      msg = $('msgGame'),
      acts = $('acts');
    const course = [
      [550, 165, 0],
      [623, 98, 37],
      [640, 212, -48],
    ];
    let hole = 0,
      strokes = 0,
      x = 65,
      y = 163,
      aim = 0,
      t = 0,
      flying = null,
      frame,
      done = false;
    function tee() {
      x = 65;
      y = 163;
      aim = 0;
      t = 0;
      acts.innerHTML =
        button('left', '↖ Aim') + button('swing', 'Swing • Space', 'primary') + button('right', 'Aim ↗');
      msg.textContent =
        'Aim with the buttons. Swing when the power reaches the white mark. Get within 16 yards.';
    }
    const power = () => 0.5 - 0.5 * cos(t * 3);
    const circle = (x, y, r, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    };
    function hit() {
      if (flying || done) return;
      const [a, b, w] = course[hole],
        angle = atan2(b - y, a - x) + aim,
        p = power(),
        length = 650 * p;
      flying = {
        x,
        y,
        endX: clamp(x + cos(angle) * length, 25, 695),
        endY: clamp(y + sin(angle) * length + w * p, 45, 260),
        age: 0,
      };
      strokes++;
    }
    handler = (k) => {
      if (k === 'again' && done) {
        golf();
        return;
      }
      if (k === 'swing') hit();
      else if (!flying && !done) aim = clamp(aim + (k === 'left' ? -0.04 : 0.04), -0.8, 0.8);
    };
    pressed = hit;
    let last = performance.now();
    function draw(now) {
      const dt = min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const [a, b, w] = course[hole];
      ctx.fillStyle = '#103c37';
      ctx.fillRect(0, 0, 720, 320);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#388960';
      ctx.lineWidth = 132;
      ctx.beginPath();
      ctx.moveTo(75, 160);
      ctx.lineTo(a, b);
      ctx.stroke();
      circle(a, b, 47, '#64b977');
      circle(a, b, 16, '#21634e');
      circle(a, b, 5, '#122432');
      ctx.fillStyle = '#fff';
      ctx.fillRect(a, b - 43, 2, 43);
      ctx.fillStyle = '#ff524f';
      ctx.fillRect(a, b - 43, 25, 15);
      ctx.font = 'bold 17px sans-serif';
      ctx.fillStyle = 'white';
      ctx.fillText(
        'HOLE ' +
          (hole + 1) +
          ' / 3      •      ' +
          strokes +
          ' shots      •      Wind ' +
          (w > 0 ? '↓' : w < 0 ? '↑' : '') +
          abs(w) +
          '      •      ' +
          round((aim * 180) / PI) +
          '°',
        22,
        26,
      );
      const d = hypot(a - x, b - y),
        angle = atan2(b - y, a - x) + aim;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffffaa';
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + cos(angle) * d, y + sin(angle) * d);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#142433';
      ctx.fillRect(40, 285, 640, 15);
      ctx.fillStyle = '#d4ff51';
      ctx.fillRect(40, 285, 640 * power(), 15);
      ctx.fillStyle = 'white';
      ctx.fillRect(40 + 640 * min(1, d / 650), 279, 3, 27);
      let lift = 0;
      if (flying) {
        const f = flying,
          u = min(1, (f.age += dt * 1.6));
        x = mix(f.x, f.endX, u);
        y = mix(f.y, f.endY, u);
        lift = 44 * sin(u * PI);
        if (u === 1) {
          flying = null;
          t = 0;
          aim = 0;
          if (hypot(a - x, b - y) <= 16) {
            if (++hole === 3) {
              done = true;
              const prize = max(350, 4000 - strokes * 185);
              ext.reward('Willow golf', prize, 12);
              msg.textContent = 'Three holes in ' + strokes + ' shots • ' + money(prize);
              acts.innerHTML = button('again', 'Play again');
              return;
            }
            tee();
          }
        }
      }
      circle(x, y, 6, '#082e2c');
      circle(x, y - lift, 6, 'white');
      frame = requestAnimationFrame(draw);
    }
    tee();
    draw(last);
    dispose = () => cancelAnimationFrame(frame);
  }

  function sport(id) {
    let surface = $('surfaceGame'),
      msg = $('msgGame');
    surface.innerHTML = '<canvas id=playfield width=720 height=350></canvas>';
    let c = $('playfield'),
      g = c.getContext('2d'),
      interval,
      t0 = performance.now(),
      time = 0,
      step = 0,
      points = 0,
      attempts = 0,
      lock = 0,
      report = '',
      done = false;
    const brief = {
      basket: 'Release when the ball lines up with the hoop. Five shots.',
      fish: 'Hook a fish in the net, then reel at the green mark.',
      gym: 'Press as the bar crosses the target. Five reps.',
      bowl: 'Line up your shot down the lane. Two rolls.',
      dart: 'Press to freeze horizontal aim, then vertical. Three darts.',
      pool: 'Click or tap the felt to shoot toward your pointer. Ten shots.',
    };
    msg.textContent = brief[id];
    const act = () => {
      $('acts').innerHTML =
        button('retry', 'Play again') +
        (id === 'pool' || done ? '' : button('tap', 'Play　 [Space]', 'primary'));
    };
    act();
    const dot = (x, y, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    const txt = (x, y, str, size = 18, color = 'white') => {
      g.textAlign = 'center';
      g.fillStyle = color;
      g.font = '900 ' + size + 'px Arial';
      g.fillText(str, x, y);
    };
    const rect = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    const hue = '#caff36',
      ice = '#55f8f7';
    let aim = 0,
      y = 0,
      flight = 0,
      mark = 350,
      heldX = 0,
      target = 0,
      pins = [],
      shots = [],
      balls = [];
    function reset() {
      done = false;
      step = points = attempts = lock = flight = 0;
      report = '';
      shots = [];
      pins = [];
      balls = [];
      msg.textContent = brief[id];
      act();
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= i; j++) pins.push([360 + (j - i / 2) * 46, 155 - i * 23]);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j <= i; j++)
          balls.push({
            x: 458 + i * 26,
            y: 196 + (j - i / 2) * 28,
            dx: 0,
            dy: 0,
            col: ['#ff9143', '#00bbff', '#e94c80', '#511ded', '#f5db38', '#fa6142'][balls.length],
          });
      balls.unshift({ x: 178, y: 189, dx: 0, dy: 0, col: '#fff' });
    }
    reset();
    function end() {
      if (done) return;
      if (id === 'basket') ext.credit?.('hoop');
      done = true;
      let prize = points * (id === 'dart' ? 7 : id === 'pool' ? 175 : 85);
      if (id === 'gym' && points >= 3) {
        profile.night.xp++;
        save();
      }
      msg.textContent = 'Final score　' + points + '    •    +' + money(prize);
      if (prize) ext.reward('Arcade payout', prize);
      cash();
      act();
    }
    function answer(sc, limit) {
      if (done) return;
      points += sc;
      attempts++;
      report = sc ? '+' + sc : 'Miss';
      tone(sc ? 727 : 184, 0.17);
      step = 0;
      lock = time + 0.58;
      if (attempts >= limit) end();
    }
    const pockets = [
      [36, 62],
      [360, 62],
      [684, 62],
      [36, 316],
      [360, 316],
      [684, 316],
    ];
    function pool() {
      rect(20, 45, 680, 288, '#7d5549');
      rect(33, 58, 654, 262, '#0b624f');
      for (let [x, y] of pockets) dot(x, y, 17, '#081121');
      for (let a of balls) {
        a.x += a.dx;
        a.y += a.dy;
        a.dx *= 0.979;
        a.dy *= 0.979;
        if (pockets.some(([x, y]) => hypot(x - a.x, y - a.y) < 18)) {
          if (a === balls[0]) {
            a.x = 178;
            a.y = 188;
            a.dx = a.dy = 0;
          } else {
            a.out = true;
            points++;
            continue;
          }
        }
        if (a.x < 46 || a.x > 674) {
          a.dx *= -1;
          a.x = clamp(a.x, 46, 674);
        }
        if (a.y < 71 || a.y > 307) {
          a.dy *= -1;
          a.y = clamp(a.y, 71, 307);
        }
        for (let b of balls)
          if (a !== b && !a.out && !b.out) {
            let x = b.x - a.x,
              y = b.y - a.y,
              d = hypot(x, y);
            if (d < 0.001 || d >= 26) continue;
            x /= d;
            y /= d;
            let v = (a.dx - b.dx) * x + (a.dy - b.dy) * y;
            if (v > 0) {
              a.dx -= x * v;
              a.dy -= y * v;
              b.dx += x * v;
              b.dy += y * v;
            }
            b.x += x * (26 - d) * 0.5;
            b.y += y * (26 - d) * 0.5;
            a.x -= x * (26 - d) * 0.5;
            a.y -= y * (26 - d) * 0.5;
          }
        dot(a.x, a.y, 13, a.col);
        dot(a.x - 4, a.y - 4, 3, '#ffffffaa');
      }
      balls = balls.filter((a) => !a.out);
      lock = balls.some((a) => hypot(a.dx, a.dy) > 0.14) ? 1 : 0;
      if (!done && !lock && (attempts >= 10 || balls.length === 1)) end();
    }
    function draw() {
      time = (performance.now() - t0) / 1000;
      rect(0, 0, 720, 350, '#111532');
      txt(86, 29, 'SCORE   ' + points, 17, ice);
      txt(640, 29, 'TRY   ' + attempts, 17);
      aim = 360 + sin(time * 2.48) * 248;
      y = 185 + sin(time * 3.76) * 132;
      if (id === 'pool') {
        pool();
        return;
      }
      if (time < lock) txt(360, 29, report, 21, hue);
      if (id === 'dart') {
        for (let i = 5; i > 0; i--)
          dot(360, 185, i * 26, ['', '#f74c71', '#1fa883', '#162042', '#f6ebd9', '#fa4361'][i]);
        for (let [x, y] of shots) dot(x, y, 6, '#ffe448');
        rect((step ? heldX : aim) - 1, 45, 2, 278, ice);
        if (step) rect(108, y, 504, 2, ice);
      } else if (id === 'basket') {
        rect(261, 60, 198, 86, '#354967');
        rect(304, 126, 112, 9, '#ff692d');
        for (let n = -3; n <= 3; n++) rect(360 + n * 15, 136, 2, 40, '#dbebff');
        let u = clamp((time - flight) * 1.8, 0, 1);
        let x = u < 1 ? heldX : aim,
          vy = u < 1 ? 289 - 156 * u - 78 * sin(PI * u) : 289;
        dot(x, vy, 28, '#fb8c41');
        rect(x - 25, vy - 2, 50, 4, '#592941');
        rect(x - 2, vy - 25, 4, 50, '#592941');
      } else if (id === 'bowl') {
        rect(157, 55, 406, 293, '#ab7760');
        for (let x = 165; x < 555; x += 21) rect(x, 55, 1, 293, '#6d5148');
        for (let [x, y] of pins) {
          dot(x, y, 10, 'white');
          rect(x - 8, y - 1, 16, 4, '#fa2551');
        }
        let u = clamp((time - flight) * 1.85, 0, 1);
        dot(u < 1 ? heldX : aim, u < 1 ? 300 - 222 * u : 300, 21, '#271e6c');
      } else if (id === 'fish' && !step) {
        rect(0, 146, 720, 204, '#1a5f86');
        rect(282, 180, 156, 101, '#22bbbb');
        rect(290, 187, 140, 86, '#10304a');
        dot(aim, 228, 24, '#fb8a43');
        dot(aim - 6, 220, 4, '#12122d');
        txt(360, 107, 'HOOK A FISH');
      } else {
        txt(360, 109, id === 'gym' ? 'LIFT AT CENTER' : 'REEL IT IN');
        rect(92, 197, 536, 36, '#3c4562');
        rect(306, 197, 108, 36, hue);
        rect(aim - 4, 179, 8, 72, '#fff');
        if (id === 'gym') {
          rect(aim - 67, 296, 134, 6, ice);
          for (let s of [-1, 1]) rect(aim + 52 * s, 275, 16, 46, ice);
        }
      }
    }
    pressed = () => {
      if (done || time < lock || id === 'pool') return;
      if (id === 'dart') {
        if (!step) {
          heldX = aim;
          step = 1;
          return;
        }
        shots.push([heldX, y]);
        answer(max(0, 50 - floor(hypot(heldX - 360, y - 185) / 26) * 10), 3);
      } else if (id === 'fish') {
        if (!step && abs(aim - 360) < 78) {
          step = 1;
          lock = time + 0.48;
          report = 'Hooked';
          return;
        }
        answer(+(step && abs(aim - 360) < 54), 5);
      } else if (id === 'bowl') {
        heldX = aim;
        flight = time;
        let left = pins.length;
        pins = pins.filter(([x, y]) => abs(x - aim) > 33 + (160 - y) * 0.8);
        answer(left - pins.length, pins.length ? 2 : 1);
      } else {
        heldX = aim;
        flight = time;
        answer(+(abs(aim - 360) < (id === 'gym' ? 54 : 38)), 5);
      }
    };
    c.onclick = (e) => {
      if (id !== 'pool') return pressed();
      if (lock || done) return;
      let a = balls[0],
        x = (e.offsetX * 720) / c.clientWidth - a.x,
        y = (e.offsetY * 350) / c.clientHeight - a.y,
        d = hypot(x, y);
      if (d > 4) {
        a.dx = (12 * x) / d;
        a.dy = (12 * y) / d;
        attempts++;
        lock = 1;
      }
    };
    handler = (k) => (k === 'retry' ? reset() : pressed());
    flight = -2;
    draw();
    interval = setInterval(draw, 1000 / 60);
    dispose = () => clearInterval(interval);
  }
})();
