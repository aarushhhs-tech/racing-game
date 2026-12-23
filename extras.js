'use strict';
// Spotify radio and three mini games.
(() => {
  const style = document.createElement('style');
  style.textContent = `
  .xbar{position:fixed;left:50%;top:18.5%;translate:-50% 0;z-index:6;display:flex;gap:6px}
  .xpanel{position:fixed;z-index:15;left:50%;top:50%;translate:-50% -50%;width:min(94vw,420px);padding:18px;text-align:center;background:#130d27;border:1px solid #55f8f788;border-radius:14px}
  .xpanel>*{margin:6px 0}.xpanel iframe{width:100%;height:352px;border:0}.xpanel input{width:100%}
  .pad{width:70px;height:70px;margin:4px}.pad.on{background:#d3ff44}`;
  document.head.append(style);
  const make = (tag, props = {}, parent = document.body) => {
    const el = Object.assign(document.createElement(tag), props);
    parent.append(el);
    return el;
  };
  const bar = make('div', { className: 'xbar' });

  // Spotify: the panel is hidden, not removed, so music keeps playing while you drive.
  const spot = make('section', { className: 'xpanel', hidden: true });
  const link = make('input', { placeholder: 'Paste a Spotify playlist, album or song link' }, spot);
  const frame = make('div', {}, spot);
  const load = (url) => {
    const m = url.match(/open\.spotify\.com\/(?:intl-\w+\/)?(playlist|album|track)\/(\w+)/);
    if (!m) return false;
    frame.innerHTML = `<iframe title="Spotify player" allow="autoplay; encrypted-media" src="https://open.spotify.com/embed/${m[1]}/${m[2]}"></iframe>`;
    try {
      localStorage.setItem('as-spotify', url);
    } catch {}
    return true;
  };
  link.onchange = () => {
    if (!load(link.value)) link.value = '';
  };
  try {
    load(localStorage.getItem('as-spotify') || '');
  } catch {}
  make('button', { textContent: 'Hide', onclick: () => (spot.hidden = true) }, spot);
  make('button', { textContent: 'Radio (P)', onclick: () => (spot.hidden = !spot.hidden) }, bar);

  // P opens or closes the radio, including while driving.
  addEventListener('keydown', (e) => {
    if (
      e.code === 'KeyP' &&
      !e.repeat &&
      !e.target.matches('input,textarea,select') &&
      !game &&
      !document.querySelector('#tableGame,#casino')
    )
      spot.hidden = !spot.hidden;
  });

  // Arcade
  let game,
    waits = [];
  const later = (fn, ms) => waits.push(setTimeout(fn, ms));
  const clear = () => {
    waits.forEach(clearTimeout);
    waits = [];
  };
  const prize = (cash) => {
    profile.cash += cash;
    save();
    ext.wallet?.();
    return money(cash);
  };
  function menu() {
    clear();
    game.innerHTML = '<h2>Arcade</h2>';
    for (const [name, play] of [
      ['Launch lights', lights],
      ['Memory pads', memory],
      ['Perfect shift', shift],
    ])
      make('button', { textContent: name, onclick: play }, game);
    make(
      'button',
      { textContent: 'Leave', onclick: () => (game.remove(), (game = null), ext.wallet?.()) },
      game,
    );
  }
  function screen(title) {
    clear();
    game.innerHTML = `<h2>${title}</h2>`;
    const text = make('p', {}, game);
    make('button', { textContent: 'Back', onclick: menu }, game);
    return text;
  }
  function lights() {
    const text = screen('Launch lights');
    text.textContent = 'Hit GO when it says NOW.';
    let start = 0;
    const go = make('button', { textContent: 'GO' }, game);
    later(() => ((start = performance.now()), (text.textContent = 'NOW')), 1500 + Math.random() * 3000);
    go.onclick = () => {
      clear();
      go.disabled = true;
      const ms = round(performance.now() - start);
      text.textContent = !start ? 'Jumped the start' : ms + ' ms' + (ms < 450 ? ', won ' + prize(150) : '');
    };
  }
  function memory() {
    const text = screen('Memory pads'),
      order = [];
    let at = 0,
      listening = false;
    const pads = [1, 2, 3, 4].map((n) => make('button', { textContent: n, className: 'pad' }, game));
    const next = () => {
      listening = false;
      at = 0;
      order.push(floor(Math.random() * 4));
      text.textContent = 'Watch. Round ' + order.length;
      order.forEach((n, i) => {
        later(() => pads[n].classList.add('on'), 600 + i * 600);
        later(() => pads[n].classList.remove('on'), 1000 + i * 600);
      });
      later(() => ((listening = true), (text.textContent = 'Your turn')), 600 + order.length * 600);
    };
    pads.forEach((pad, n) => {
      pad.onclick = () => {
        if (!listening) return;
        if (n !== order[at]) {
          listening = false;
          text.textContent =
            'Missed. You cleared ' + (order.length - 1) + ', won ' + prize((order.length - 1) * 50);
        } else if (++at === order.length) {
          listening = false;
          later(next, 500);
        }
      };
    });
    next();
  }
  function shift() {
    const text = screen('Perfect shift'),
      meter = make('input', { type: 'range', max: 100, disabled: true }, game),
      button = make('button', { textContent: 'Shift' }, game);
    text.textContent = 'Shift between 80 and 92.';
    let v = 0;
    const rise = () => {
      v = (v + 2) % 102;
      meter.value = v;
      later(rise, 25);
    };
    rise();
    button.onclick = () => {
      clear();
      button.disabled = true;
      text.textContent = v + (v >= 80 && v <= 92 ? ', perfect, won ' + prize(100) : ', missed');
    };
  }
  make(
    'button',
    {
      textContent: 'Arcade',
      onclick: () => {
        game ||= make('section', { className: 'xpanel' });
        menu();
      },
    },
    bar,
  );

  // One tidy dock for every extra, instead of buttons stacked over the scene.
  for (const b of document.querySelectorAll('body>button')) {
    b.style.cssText = '';
    b.id === 'casinoBtn' && (b.textContent = 'Casino');
    bar.append(b);
  }
  make('style', {
    textContent: `.xbar{top:3.5%;width:max-content;max-width:96vw;flex-wrap:wrap;justify-content:center}
    .xbar>button,.xbar>#casinoBtn{position:static;translate:none;padding:8px 11px;font-size:12px}
    @media(max-width:900px){.xbar{top:12%}}`,
  });
  setInterval(() => (bar.hidden = !['home', 'pause'].includes(state)), 300);
  // Typing or playing here must not trigger game shortcuts.
  addEventListener(
    'keydown',
    (e) => {
      if (!game && spot.hidden) return;
      if (e.key === 'Escape') {
        if (game)
          [...game.querySelectorAll('button')]
            .find((b) => ['Back', 'Leave'].includes(b.textContent))
            ?.click();
        else spot.hidden = true;
        e.stopImmediatePropagation();
      } else if (game || e.target === link) e.stopImmediatePropagation();
    },
    true,
  );
})();
