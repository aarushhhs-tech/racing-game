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
    profile.cash += won;
    save();
    wallet();
    say(text + (won ? ' • paid ' + money(won) : ' • no payout'));
    busy = false;
  };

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
  function roulette(color) {
    if (!stake()) return;
    const reds = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
    const name = (n) => (!n ? 'green' : reds.includes(n) ? 'red' : 'black');
    const random = () => floor(Math.random() * 37);
    const spin = setInterval(() => {
      const n = random();
      q('#reels').textContent = n + ' ' + name(n);
    }, 90);
    setTimeout(() => {
      clearInterval(spin);
      const n = random(),
        hit = name(n) === color;
      q('#reels').textContent = n + ' ' + name(n);
      settle(hit ? (color === 'green' ? 36 : 2) : 0, hit ? 'You hit ' + color : 'Missed');
    }, 1800);
  }

  function show(next, message = '') {
    tab = next;
    const btn = (act, label) => `<button data-act="${act}">${label}</button>`;
    const body = {
      races:
        '<canvas width=520 height=210></canvas><div class=bar>' +
        field.map((c, i) => btn('car' + i, `${c.name} ×${c.odds}`)).join('') +
        '</div><p>Pick a racer to place your bet.</p>',
      slots:
        '<div id=reels>🏁🏁🏁</div>' +
        btn('spin', 'Spin') +
        '<p>Three match pays ×15, a pair returns ×0.7.</p>',
      roulette:
        '<div id=reels>0 green</div><div class=bar>' +
        btn('red', 'Red ×2') +
        btn('black', 'Black ×2') +
        btn('green', 'Green ×36') +
        '</div>',
    }[next];
    q('div').innerHTML =
      `<h2>Lucky Gate</h2><p>Cash <b id=cash></b></p><div class=bar>${btn('races', 'Race betting')}${btn('slots', 'Slots')}${btn('poker', 'Poker')}${btn('blackjack', 'Blackjack')}${btn('roulette', 'Roulette')}</div>${body}` +
      `<div class=bar>Bet ${[100, 500, 2500].map((n) => btn('bet' + n, (n === bet ? '✓ ' : '') + money(n))).join('')}</div>` +
      `<p id=msg aria-live=polite></p><div class=bar>${profile.cash < 100 ? btn('gift', 'Claim $500 house gift') : ''}${btn('exit', 'Leave')}</div>`;
    wallet();
    say(message);
    if (next === 'races') drawRace([0, 0, 0, 0, 0]);
  }
  function close() {
    if (busy) return say('Wait for this round to finish');
    room.remove();
    room = null;
    ext.wallet?.();
  }
  open.onclick = () => {
    room = document.createElement('section');
    room.id = 'casino';
    room.innerHTML = '<div role="dialog" aria-label="Casino"></div>';
    document.body.append(room);
    newField();
    show('races');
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
      if (act.startsWith('car')) race(+act.slice(3));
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
