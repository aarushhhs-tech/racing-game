'use strict';
// The Lucky Gate: slots, roulette and street race betting with in-game cash, plus menu transitions.
(() => {
  const style = document.createElement('style');
  style.textContent = `
  #menu.enter>*{animation:slideIn .45s cubic-bezier(.2,.8,.2,1) backwards}
  #menu.enter>.panel{animation-name:popIn}
  #menu.enter .nav>*{animation:slideIn .4s backwards}
  .nav>:nth-child(2){animation-delay:.05s!important}.nav>:nth-child(3){animation-delay:.1s!important}.nav>:nth-child(4){animation-delay:.15s!important}
  #count.beat{animation:beat .5s ease-out}#bonus,#turn{transition:opacity .25s}
  @keyframes slideIn{from{opacity:0;translate:-28px 0}}
  @keyframes popIn{from{opacity:0;scale:.93}}
  @keyframes beat{from{scale:1.8;opacity:0}}
  #casinoBtn{border-color:#ffcf5a}
  #casino{position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#05030fee;animation:popIn .3s}
  #casino>div{width:min(94vw,560px);max-height:94vh;overflow:auto;padding:22px;border:1px solid #ffcf5a88;border-radius:14px;background:#130d27;text-align:center}
  #casino .bar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0}
  #casino canvas{width:100%;background:#0a0b1d;border-radius:8px}
  #reels{font-size:52px;letter-spacing:14px;margin:14px}
  @media(prefers-reduced-motion:reduce){#menu *,#count,#casino{animation:none!important}}`;
  document.head.append(style);

  const replay = (el, name) => {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  };
  let screenName = '';
  new MutationObserver(() => {
    const next = $('menu').className.replace(/ ?enter/, '');
    if (next !== screenName) {
      screenName = next;
      replay($('menu'), 'enter');
    }
  }).observe($('menu'), { attributes: true, childList: true });
  let lastCount = '';
  new MutationObserver(() => {
    const el = $('count');
    if (el && el.textContent !== lastCount) {
      lastCount = el.textContent;
      replay(el, 'beat');
    }
  }).observe($('hud'), { subtree: true, childList: true, characterData: true });

  const open = document.createElement('button');
  open.id = 'casinoBtn';
  open.textContent = 'Lucky Gate casino';
  document.body.append(open);
  setInterval(() => (open.hidden = !['home', 'pause', 'night'].includes(state)), 300);

  let room,
    busy,
    bet = 100,
    tab = 'races',
    field;
  const q = (s) => room.querySelector(s);
  const say = (text) => (q('#msg').textContent = text);
  const wallet = () => (q('#cash').textContent = money(profile.cash));
  const stake = () => {
    if (busy || profile.cash < bet) return say(busy ? 'Wait for this round to finish' : 'Not enough cash');
    profile.cash -= bet;
    save();
    wallet();
    return (busy = true);
  };
  const settle = (multiple, text) => {
    const won = round(bet * multiple);
    (profile.rounds ??= []).unshift([tab, won - bet]);
    profile.rounds.length = min(5, profile.rounds.length);
    ext.credit?.('play');
    profile.cash += won;
    save();
    wallet();
    say(text + (won ? ' • paid ' + money(won) : ' • no payout'));
    busy = false;
    historyLine();
    tone(won > bet ? 825 : 225, 0.19);
  };
  function historyLine() {
    const line = q('#recent16');
    if (line)
      line.textContent =
        'RECENT   ' +
        ((profile.rounds || [])
          .map(([t, n]) => t + ' ' + (n >= 0 ? '+' : '−') + money(abs(n)))
          .join('   /   ') || 'No rounds yet');
  }

  // Each racer's chance sets its odds. The house keeps about 8%.
  function newField() {
    const names = ['Vex', 'Aya', 'Kestrel', 'Flux', 'Sol'];
    const weights = names.map(() => 1 + Math.random() * 3);
    const total = weights.reduce((a, b) => a + b);
    field = names.map((name, i) => ({
      name,
      chance: weights[i] / total,
      odds: Math.floor((0.92 * total * 10) / weights[i]) / 10,
      color: ['#ff537d', '#55f8f7', '#d3ff44', '#ffcf5a', '#b58cff'][i],
    }));
  }
  function drawRace(progress) {
    const canvas = q('canvas'),
      g = canvas.getContext('2d');
    g.clearRect(0, 0, 520, 210);
    g.fillStyle = '#ffffff';
    g.fillRect(478, 0, 4, 210);
    field.forEach((car, i) => {
      const x = 14 + progress[i] * 440,
        y = 14 + i * 40;
      g.fillStyle = '#ffffff18';
      g.fillRect(0, y + 25, 520, 1);
      g.fillStyle = car.color;
      g.fillRect(x, y, 34, 15);
      g.fillRect(x + 8, y - 5, 16, 6);
      g.fillStyle = '#ffffff';
      g.font = '12px Arial';
      g.fillText(car.name, x + 38, y + 11);
    });
  }
  function race(pick) {
    if (!stake()) return;
    let roll = Math.random(),
      winner = field.findIndex((c) => (roll -= c.chance) < 0);
    if (winner < 0) winner = 0;
    const times = field.map((_, i) => (i === winner ? 7 : 7.3 + Math.random() * 1.4)),
      phase = field.map(() => Math.random() * 6),
      start = performance.now();
    say('Racing… you backed ' + field[pick].name);
    const frame = (now) => {
      const t = (now - start) / 1000;
      drawRace(
        times.map((end, i) => {
          const s = clamp(t / end, 0, 1);
          return s + sin(s * 14 + phase[i]) * 0.3 * s * (1 - s) * 0.4;
        }),
      );
      if (t < 7) return requestAnimationFrame(frame);
      settle(pick === winner ? field[pick].odds : 0, field[winner].name + ' wins');
      newField();
      show('races', q('#msg').textContent);
    };
    requestAnimationFrame(frame);
  }
  function slots() {
    if (!stake()) return;
    const icons = ['🍒', '🏁', '💎', '🔥', '🌙'],
      roll = () => [0, 1, 2].map(() => icons[floor(Math.random() * 5)]);
    const spin = setInterval(() => (q('#reels').textContent = roll().join('')), 80);
    setTimeout(() => {
      clearInterval(spin);
      const result = roll(),
        kinds = new Set(result).size;
      q('#reels').textContent = result.join('');
      settle(
        kinds === 1 ? 15 : kinds === 2 ? 0.7 : 0,
        kinds === 1 ? 'Jackpot' : kinds === 2 ? 'A pair' : 'No match',
      );
    }, 1300);
  }
  const order = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9,
    22, 18, 29, 7, 28, 12, 35, 3, 26,
  ];
  function roulette(color) {
    if (!stake()) return;
    const i = floor(Math.random() * 37),
      n = order[i],
      name = i === 0 ? 'green' : i % 2 ? 'red' : 'black';
    const disk = q('.wheel16'),
      turn = 1800 - (i * 360) / 37;
    disk.style.transition = 'none';
    disk.style.transform = 'rotate(0deg)';
    void disk.offsetWidth;
    disk.style.transition = profile.cinema ? 'transform 2.4s cubic-bezier(.14,.68,.12,1)' : 'none';
    disk.style.transform = 'rotate(' + turn + 'deg)';
    say('Ball in motion…');
    setTimeout(
      () => {
        q('.hit16').textContent = n;
        settle(name === color ? (i === 0 ? 36 : 2) : 0, n + ' ' + name);
      },
      profile.cinema ? 2430 : 100,
    );
  }
  function dice(side) {
    if (!stake()) return;
    const x = 1 + floor(Math.random() * 6),
      y = 1 + floor(Math.random() * 6),
      sum = x + y;
    const win = side === 'seven' ? sum === 7 : side === 'low' ? sum < 7 : sum > 7;
    const view = q('#reels');
    view.classList.add('rolling');
    setTimeout(
      () => {
        view.classList.remove('rolling');
        view.textContent = String.fromCodePoint(9855 + x, 9855 + y);
        settle(win ? (sum === 7 ? 5 : 2) : 0, 'Rolled ' + sum);
      },
      profile.cinema ? 570 : 80,
    );
  }
  // Single-deck baccarat. The final digit determines the hand value.
  function baccarat(choice) {
    if (!stake()) return;
    const deck = Array.from({ length: 52 }, (_, i) => (i % 13) + 1);
    const draw = () => deck.splice(floor(Math.random() * deck.length), 1)[0];
    const value = (c) => (c >= 10 ? 0 : c);
    const score = (hand) => hand.reduce((a, c) => a + value(c), 0) % 10;
    const p = [draw(), draw()],
      b = [draw(), draw()];
    const a = score(p),
      d = score(b);
    if (max(a, d) < 8) {
      if (a <= 5) p.push(draw());
      const third = value(p[2]);
      if (
        p.length === 2
          ? d < 6
          : d < 3 ||
            (d === 3 && third !== 8) ||
            (d === 4 && third >= 2 && third <= 7) ||
            (d === 5 && third >= 4 && third <= 7) ||
            (d === 6 && (third === 6 || third === 7))
      )
        b.push(draw());
    }
    const winner = score(p) === score(b) ? 'tie' : score(p) > score(b) ? 'player' : 'banker';
    const display = (hand) =>
      hand.map((n) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[n] || n).join('  ') + '  →  ' + score(hand);
    q('#hands').textContent = 'Player   ' + display(p) + '   /   Banker   ' + display(b);
    settle(
      winner === choice ? (winner === 'tie' ? 9 : winner === 'banker' ? 1.95 : 2) : winner === 'tie' ? 1 : 0,
      winner === 'tie' ? 'Tie' : winner + ' wins',
    );
  }
  function show(next, message = '') {
    tab = next;
    const btn = (act, label) => `<button data-act="${act}">${label}</button>`;
    const body = {
      baccarat:
        '<h3 id=hands>Closest to nine wins</h3><div class=bar>' +
        btn('player', 'Player ×2') +
        btn('banker', 'Banker ×1.95') +
        btn('tie', 'Tie ×9') +
        '</div><p>Only the last digit counts. Face cards and tens are zero. Ties return side bets.</p>',
      races:
        '<canvas width=520 height=210></canvas><div class=bar>' +
        field.map((c, i) => btn('car' + i, `${c.name} ×${c.odds}`)).join('') +
        '</div><p>Pick a racer to place your bet.</p>',
      slots:
        '<div id=reels>🏁🏁🏁</div>' +
        btn('spin', 'Spin') +
        '<p>Three match pays ×15, a pair returns ×0.7.</p>',
      dice:
        '<div id=reels>⚄⚁</div><p>Two dice • Pick the total</p><div class=bar>' +
        btn('low', 'Under 7 ×2') +
        btn('seven', 'Exactly 7 ×5') +
        btn('high', 'Over 7 ×2') +
        '</div>',
      roulette:
        '<div class="ring16"><div class="wheel16">' +
        order
          .map(
            (n, i) =>
              '<i style="transform:rotate(' +
              (i * 360) / 37 +
              'deg);background:' +
              (i === 0 ? '#108061' : i % 2 ? '#c73758' : '#131526') +
              '">' +
              n +
              '</i>',
          )
          .join('') +
        '</div><b class=hit16>0</b></div><div class=bar>' +
        btn('red', 'Red ×2') +
        btn('black', 'Black ×2') +
        btn('green', 'Green ×36') +
        '</div>',
    }[next];
    q('div').innerHTML =
      `<small>PORT LUMA　 ◆　 GAME CASH ONLY</small><h2>Lucky Gate</h2><p>Balance <b id=cash></b></p><div class=bar>${btn('races', 'Race betting')}${btn('slots', 'Slots')}${btn('dice', 'Dice')}${btn('poker', 'Poker')}${btn('blackjack', 'Blackjack')}${btn('roulette', 'Roulette')}${btn('baccarat', 'Baccarat')}</div>${body}` +
      `<div class=bar>Bet ${[100, 500, 2500].map((n) => btn('bet' + n, (n === bet ? '✓ ' : '') + money(n))).join('')}</div>` +
      `<small id=recent16></small><p id=msg aria-live=polite></p><div class=bar>${profile.cash < 100 ? btn('gift', 'Claim $500 house gift') : ''}${btn('exit', 'Leave')}</div>`;
    wallet();
    historyLine();
    say(message);
    if (next === 'races') drawRace([0, 0, 0, 0, 0]);
  }
  function close() {
    if (busy) return say('Wait for this round to finish');
    room.remove();
    room = null;
    ext.wallet?.();
  }
  open.onclick = () => ext.table('races');
  ext.table = (initial) => {
    if (room) return;
    room = document.createElement('section');
    room.id = 'casino';
    room.innerHTML = '<div role="dialog" aria-label="Casino"></div>';
    document.body.append(room);
    newField();
    show(initial);
    room.onclick = (e) => {
      const act = e.target.dataset.act;
      if (!act) return;
      if (act === 'poker' || act === 'blackjack') {
        if (!busy) {
          close();
          ext.mini(act);
        }
        return;
      }
      if (act === 'exit') return close();
      if (busy) return say('Wait for this round to finish');
      if (['player', 'banker', 'tie'].includes(act)) baccarat(act);
      else if (act.startsWith('car')) race(+act.slice(3));
      else if (['low', 'high', 'seven'].includes(act)) dice(act);
      else if (act === 'spin') slots();
      else if (['red', 'black', 'green'].includes(act)) roulette(act);
      else if (act.startsWith('bet')) {
        bet = +act.slice(3);
        show(tab);
      } else if (act === 'gift') {
        profile.cash += 500;
        save();
        show(tab, 'The house spots you $500');
      } else show(act);
    };
  };
  // Keep game shortcuts from firing behind the casino.
  addEventListener(
    'keydown',
    (e) => {
      if (!room) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') close();
    },
    true,
  );
})();
