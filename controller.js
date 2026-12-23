'use strict';
// The game reads a positional pad (south/east/west/north). Keep the physical
// layout on the road, and use the printed A/B labels for Nintendo menus.
const controllers = (() => {
  const nintendoId = /nintendo|joy[ -]?con|switch.*pro|pro controller|057e|1406/i;
  const layouts = ['Auto detect', 'Nintendo • standard', 'Nintendo • raw USB', 'Standard gamepad'];
  let current = null,
    signature = '',
    isNintendo = false;
  const button = (value) => ({ value, pressed: value > 0.46 });
  function normalize(g, nintendo) {
    if (
      (g.mapping === 'standard' && profile.padLayout !== 2) ||
      profile.padLayout === 1 ||
      profile.padLayout === 3 ||
      (!nintendo && profile.padLayout !== 2)
    )
      return g;
    const read = (i) => g.buttons[i]?.value ?? +!!g.buttons[i]?.pressed;
    // Raw Pro HID reports Y,B,A,X, L,R,ZL,ZR, minus,plus and stick clicks.
    const buttons = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => button(read(i)));
    const hat = g.axes[9];
    if (Number.isFinite(hat)) {
      const angle = hat < -1.01 || hat > 1.01 ? -1 : Math.round((hat + 1) * 3.5);
      for (const dir of [0, 4, 6, 2])
        buttons.push(button(+(angle >= 0 && [dir, (dir + 7) % 8, (dir + 1) % 8].includes(angle))));
    } else {
      const order = nintendo && g.buttons.length >= 18 ? [15, 14, 16, 17] : [12, 13, 14, 15];
      for (const index of order) buttons.push(button(read(index)));
    }
    return {
      buttons,
      axes: [g.axes[0], g.axes[1], g.axes[2], g.axes[5] ?? g.axes[3]],
      vibrationActuator: g.vibrationActuator,
    };
  }
  function poll() {
    let all = [];
    try {
      all = Array.from(navigator.getGamepads?.() || []).filter((p) => p && p.connected !== false);
    } catch {}
    const active = all.find((p) => p.buttons.some((b) => b.pressed || b.value > 0.46) || Math.abs(p.axes[0] || 0) > 0.25 || Math.abs(p.axes[1] || 0) > 0.25);
    const g =
      active ||
      all.find((p) => p.index === current?.index) ||
      all.find((p) => nintendoId.test(p.id)) ||
      all[0];
    const id = g ? g.index + '|' + g.id : '';
    isNintendo =
      profile.padLayout === 1 ||
      profile.padLayout === 2 ||
      (!profile.padLayout && !!g && nintendoId.test(g.id));
    current = g || null;
    if (signature !== id) {
      if (signature && !g && state === 'drive') openMenu('pause');
      if (g)
        toast(
          isNintendo
            ? 'Nintendo • ZR gas / ZL brake / B nitro / Y drift'
            : 'Controller • RT gas / LT brake / A nitro / X drift',
          4,
        );
      previousButtons = [];
      signature = id;
    }
    if ($('padHelp') && $('padHelp').textContent !== help()) $('padHelp').textContent = help();
    return g ? normalize(g, isNintendo) : null;
  }
  function help() {
    const name = current
      ? isNintendo
        ? 'Nintendo connected'
        : 'Controller connected'
      : 'Connect a controller and press a button';
    return (
      name +
      ' • ' +
      (isNintendo
        ? 'Stick steers. ZR gas, ZL brake, Y drift or jump, B nitro, X camera, A interact. L / R shift. − guide, + pause. A selects, B goes back.'
        : 'Stick steers. RT gas, LT brake, X drift or jump, A boost, Y camera, B interact. LB / RB shift. View opens the guide. Menu pauses. A selects, B goes back.') +
      ' D-pad down walks, up opens map, left resets and right takes a rival invite. Click the right stick for the drone.'
    );
  }
  return {
    poll,
    help,
    layouts,
    get nintendo() {
      return isNintendo;
    },
    get active() {
      return current;
    },
  };
})();
