// Order matches the compressed effects bank. Decode once after a user gesture.
(() => {
  let bank, pending, bus, echo, gear, boost, throttle, cooldown=0;
  const channels=new Map();
  function play(i,volume,loop=false) {
    const source=audioCtx.createBufferSource(), gain=audioCtx.createGain();
    source.buffer=bank[i]; source.loop=loop; gain.gain.value=volume;
    source.connect(gain).connect(bus); source.start();
    return {source,gain};
  }
  ext.roadCue=(i,volume)=>{
    if(!bank || !profile.sound || state!=='drive') return false;
    play(i,volume); return true;
  };
  ext.engineAudio=()=>{
    const active=profile.sound && state==='drive';
    if(!pending && active) {
      pending=Promise.all(window.roadAudio.map(data=>
        audioCtx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
      )).then(buffers=>{
        bus=audioCtx.createGain();bus.gain.value=0;
        const delay=audioCtx.createDelay(), out=audioCtx.createDynamicsCompressor();
        delay.delayTime.value=.105; echo=audioCtx.createGain();echo.gain.value=0;
        bus.connect(delay).connect(echo).connect(out);
        bus.connect(out).connect(audioCtx.destination);
        bank=buffers;
      }).catch(()=>console.warn('Using base vehicle audio'));
    }
    if(!bank) return false;
    const t=audioCtx.currentTime;
    const fade=(p,v)=>p.setTargetAtTime(v,t,.055);
    fade(bus.gain,active?.8:0);
    if(!active){gear=null;boost=throttle=false;return true;}
    fade(echo.gain,(ext.shade||0)*.42);
    function mix(i,v,rate=1){
      let c=channels.get(i);
      if(!c && v>0){c=play(i,0,true);channels.set(i,c);}
      if(c){fade(c.gain.gain,v);fade(c.source.playbackRate,rate);}
    }
    const speed=abs(player.v), rpm=player.rpm||850, driving=!foot&&!explosion;
    const motor=['m4','m5','amg','porsche'].indexOf(car.userData.modelId);
    const pull=driving && player.load>.01;
    if(driving && gear && speed>6 && t>cooldown){
      if(gear!==player.gear){ext.roadCue(4,.63);cooldown=t+.23;}
      else if((boost&&!player.boost)||(throttle&&!pull&&rpm>5200)){
        ext.roadCue(5,.48);cooldown=t+.55;
      }
    }
    gear=driving?player.gear:null;boost=player.boost;throttle=pull;
    for(let i=0;i<4;i++)mix(i,driving&&i===motor?(.17+(pull?.21:0)+rpm*.000021)*(t<cooldown?.72:1):0,clamp(.52+rpm/5700,.62,2));
    mix(6,driving?min(.42,abs(player.drift)*.57)*min(1,speed/12):0,.9+speed*.004);
    let nearest=200;
    if(police.heat)for(const unit of cops)if(!unit.destroyed)nearest=min(nearest,dist(unit,player));
    mix(8,.4*max(0,1-nearest/145));
    const open=1-.85*(ext.shade||0);
    mix(9,open*(abs(player.x)>1100?.036:.11));
    mix(10,open*([0,.093,.27,0][profile.weather]||0));
    mix(12,open*min(.27,speed*.0038),.8+speed*.007);
    return motor>=0;
  };
})();
