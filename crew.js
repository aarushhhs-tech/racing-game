'use strict';
// Manual WebRTC pairing. Only a temporary invitation, game positions and race times are exchanged.
(() => {
  const tile = ext.tile;
  let pc = null,
    wire = null,
    peer = null,
    follower = null,
    offer = '',
    hint = '',
    due = 0,
    ask = 0,
    match = null,
    outgoing = 0;
  const connected = () => wire?.readyState === 'open';
  const course = () => events[0];
  const choices = [0, 1, 13, 14, 15];
  let track = 0;
  function challengeCard() {
    const time = profile.results[0],
      code = time ? 'LUMA-' + Math.round(time * 1000) : '';
    return (
      '<div class="explain"><h3>Race a time</h3><p>Complete two laps of Prism Grand Prix to share your best. Send a code or enter a friend’s to race their time offline.</p>' +
      (code
        ? '<label>Your best • ' +
          timer(time) +
          '<input id=personalCode readonly value="' +
          code +
          '"></label>'
        : '') +
      '<label>Friend’s code <input id=timeCode autocomplete=off maxlength="14" placeholder="LUMA-123456"></label>' +
      btn('n-beat', 'Race the clock') +
      '</div>'
    );
  }
  function beat() {
    const input = /^LUMA-(\d{4,8})$/i.exec($('timeCode')?.value.trim() || '');
    const time = input ? Number(input[1]) / 1000 : 0;
    if (time < 1 || time > 86400) return notify('Enter a time in the format LUMA-123456.');
    ext.goCity();
    beginRace(course());
    race.targetTime = time;
    toast('Beat ' + timer(time) + ' over two laps', 4);
  }
  const notify = (s) => {
    hint = s;
    if ($('connectionNote')) $('connectionNote').textContent = s;
  };
  const rerender = () => {
    if ($('connectionNote')) refresh();
  };
  const send = (obj) => {
    if (connected() && wire.bufferedAmount < 50000) wire.send(JSON.stringify(obj));
  };
  function close() {
    let previous = pc;
    wire = null;
    pc = null;
    peer = null;
    offer = '';
    ask = outgoing = 0;
    match = null;
    previous?.close();
    if (follower) follower.visible = false;
    notify('Session closed');
    rerender();
  }
  ext.sheets.crew = () => {
    let copy = offer
      ? '<label class="netLabel">SEND THIS CODE TO YOUR FRIEND<textarea id="invite" rows="2" readonly>' +
        escapeHTML(offer) +
        '</textarea></label>' +
        btn('n-copy', 'Copy code')
      : '';
    let receive =
      '<label class="netLabel">PASTE YOUR FRIEND’S CODE<textarea id="answer" rows="2" spellcheck="false"></textarea></label>';
    return (
      '<div class=explain><h3>' +
      (connected() ? 'Crew online' : 'Two drivers • One session') +
      '</h3><p id=connectionNote>' +
      escapeHTML(
        hint ||
          'The host makes an invitation. The second driver pastes it, joins, and returns a reply code. The host pastes that reply to connect.',
      ) +
      '</p></div>' +
      (connected()
        ? '<div class=tiles>' +
          tile('cruise', 'Cruise', 'Return to Port Luma') +
          (ask
            ? tile('accept', 'Accept challenge', events[track].name)
            : outgoing
              ? tile('cancelInvite', 'Cancel invite', events[track].name)
              : choices.map((i) => tile('challenge~' + i, 'Challenge friend', events[i].name)).join('')) +
          tile('disconnect', 'Disconnect', 'End this session') +
          '</div><p>Look for the purple car and map marker. Each browser runs its own traffic. Your friend is a non-contact rival.</p>'
        : '<div class=net>' +
          copy +
          (!pc || pc.localDescription?.type === 'offer' ? receive : '') +
          '<div class=tiles>' +
          (!pc
            ? tile('host', 'Host', 'Make invitation') + tile('join', 'Join', 'Use pasted invitation')
            : (pc.localDescription?.type === 'offer' ? tile('answer', 'Connect', 'Use pasted reply') : '') +
              tile('disconnect', 'Cancel', 'Clear pairing')) +
          '</div>' +
          '<p>Share codes privately with a trusted friend. Direct connections can reveal your network address to the other player. Uses a STUN server to find a route. Some networks block peer connections.</p></div>' +
          challengeCard())
    );
  };
  function start() {
    if (
      !$('connectionNote') ||
      ext.activeJob() ||
      race ||
      police.heat ||
      explosion ||
      state !== 'night' ||
      ext.overlay()
    )
      return false;
    ask = outgoing = 0;
    ext.goCity();
    beginRace(events[track]);
    match = { race };
    toast('Crew challenge • Lowest race time wins');
    return true;
  }
  function result() {
    if (!match?.local || !match.remote) return;
    let s =
      (abs(match.local - match.remote) < 0.001
        ? 'Tie'
        : match.local < match.remote
          ? 'You won'
          : 'Friend won') +
      ' • ' +
      timer(match.local) +
      ' vs ' +
      timer(match.remote);
    toast(s, 6);
    notify(s);
    match = null;
  }
  function receive(e) {
    if (typeof e.data !== 'string' || e.data.length > 300) return;
    let data;
    try {
      data = JSON.parse(e.data);
    } catch {
      return;
    }
    if (!Array.isArray(data)) return;
    let [k, x, y, z, yaw, v] = data;
    if (k === 'car' && [x, y, z, yaw, v].every((n) => Number.isFinite(n) && abs(n) < 2600)) {
      peer = { x, y, z, yaw, v };
      if (!follower) {
        follower = vehicle({ ...profile.garage[1], color: '#c765fa' }, false);
        lamp(follower, 0, 2.05, 0, 0xc128fe, 2);
      }
    }
    if (k === 'challenge' && !match && choices.includes(x ?? 0)) {
      if (outgoing) {
        outgoing = 0;
        send(['stop']);
        notify('Both drivers invited. Pick one host and retry.');
        rerender();
        return;
      }
      track = x ?? 0;
      ask = 1;
      notify('Your friend invited you to ' + events[track].name);
      toast('Crew invite • T → Friends', 5);
      rerender();
    }
    if (k === 'ready' && outgoing && (x ?? 0) === track) {
      if (start()) send(['start']);
      else send(['stop']);
    }
    if (k === 'start' && ask === 2) {
      if (!start()) send(['stop']);
    }
    if (k === 'stop') {
      match = null;
      ask = outgoing = 0;
      notify('Challenge canceled. Both drivers must stay on Friends until launch.');
      rerender();
    }
    if (k === 'finish' && match && Number.isFinite(x) && x > 0) {
      match.remote = x;
      result();
    }
  }
  function link(channel) {
    wire = channel;
    channel.onmessage = receive;
    channel.onopen = () => {
      notify('Connected • Drive together or start a challenge');
      rerender();
    };
    channel.onclose = () => {
      if (wire === channel) close();
    };
  }
  async function pair(a) {
    const text = $('answer')?.value.trim();
    if (!window.RTCPeerConnection) return notify('This browser does not support WebRTC.');
    let desc;
    try {
      if (a !== 'host') {
        if (!text || text.length > 60000 || !text.startsWith('AS1-')) throw Error();
        desc = JSON.parse(atob(text.slice(4)));
        if (desc.type !== (a === 'join' ? 'offer' : 'answer') || typeof desc.sdp !== 'string') throw Error();
      }
    } catch {
      return notify('Paste the complete ' + (a === 'join' ? 'invitation' : 'reply') + ' code.');
    }
    try {
      if (a === 'answer') {
        const current = pc;
        await current.setRemoteDescription(desc);
        notify('Connecting to driver…');
        setTimeout(() => {
          if (pc === current && !connected()) {
            close();
            notify('Connection timed out. Try a fresh invitation or race a time below.');
          }
        }, 20000);
        return;
      }
      if (pc) return;
      let current = (pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }));
      notify('Making your private code…');
      current.onconnectionstatechange = () => {
        if (current === pc && current.connectionState === 'failed') {
          notify('Could not connect. Cancel and retry on another network.');
        }
      };
      if (a === 'host') {
        link(pc.createDataChannel('PortLuma'));
        await pc.setLocalDescription(await pc.createOffer());
      } else {
        pc.ondatachannel = (e) => link(e.channel);
        await pc.setRemoteDescription(desc);
        await pc.setLocalDescription(await pc.createAnswer());
      }
      if (current.iceGatheringState !== 'complete')
        await new Promise((resolve) => {
          current.onicegatheringstatechange = () => {
            if (current.iceGatheringState === 'complete') resolve();
          };
          setTimeout(resolve, 3800);
        });
      if (pc !== current) return;
      if (!current.localDescription.sdp.includes('a=candidate:')) {
        close();
        notify('No direct route available on this network. Try another network or race a time below.');
        return;
      }
      offer = 'AS1-' + btoa(JSON.stringify(pc.localDescription));
      notify(
        a === 'host'
          ? 'Send the invitation. Paste the returned reply below.'
          : 'Send the reply to the host, then wait for them to connect.',
      );
      rerender();
    } catch {
      close();
      notify('Pairing failed. Make a fresh invitation and try again.');
    }
  }
  ext.network = (a, v) => {
    switch (a) {
      case 'beat':
        beat();
        break;
      case 'host':
      case 'answer':
      case 'join':
        pair(a);
        break;
      case 'copy':
        $('invite').select();
        navigator.clipboard
          ?.writeText(offer)
          .then(() => notify('Copied. Send it privately.'))
          .catch(() => notify('Press Ctrl+C to copy.'));
        break;
      case 'disconnect':
        close();
        break;
      case 'cruise':
        ext.goCity();
        break;
      case 'cancelInvite':
        outgoing = 0;
        send(['stop']);
        notify('Cancelled');
        rerender();
        break;
      case 'challenge':
        if (match || outgoing || !choices.includes(+v)) return true;
        track = +v;
        outgoing = 1;
        send(['challenge', track]);
        rerender();
        notify('Waiting for your friend. Keep this panel open.');
        break;
      case 'accept':
        ask = 2;
        send(['ready', track]);
        notify('Joining the starting grid…');
        break;
      default:
        return false;
    }
    return true;
  };
  ext.peerFinish = (r) => {
    if (r.targetTime) {
      let ms = round(r.t * 1000) - round(r.targetTime * 1000);
      summary.note =
        (ms === 0
          ? 'Tied your friend’s time'
          : (ms < 0 ? 'Beat your friend by ' : 'Missed by ') + (abs(ms) / 1000).toFixed(3) + ' s') +
        ' • Target ' +
        timer(r.targetTime);
    }
    if (match && match.race === r && !match.local) {
      match.local = r.t;
      send(['finish', r.t]);
      result();
    }
  };
  ext.peerDot = (dot) => {
    if (peer) dot(peer, 5, '#ee65ff');
  };
  ext.netTick = (dt) => {
    if (!connected()) return;
    if (match && match.local && race && race !== match.race) {
      send(['stop']);
      match = null;
      notify('Previous challenge closed.');
    }
    if (match && !race && !match.local) {
      send(['stop']);
      match = null;
    }
    if (clock >= due && state === 'drive') {
      due = clock + 0.066;
      send(['car', player.x, player.y, player.z, player.yaw, player.v]);
    }
    if (!follower || !peer) return;
    follower.visible = state === 'drive' && dist(peer, player) > 2.5;
    if (follower.visible) {
      let f = follower.position;
      pose(
        follower,
        {
          ...peer,
          x: approach(f.x, peer.x, 19, dt),
          y: approach(f.y, peer.y, 19, dt),
          z: approach(f.z, peer.z, 19, dt),
        },
        dt,
      );
    }
  };
})();
