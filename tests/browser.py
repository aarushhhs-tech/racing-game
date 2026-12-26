"""Browser regression tests. Run with Python, Playwright and Chromium installed."""
from os import environ
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def exercise(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    # Hold the render loop so physics, camera and menus can be advanced deterministically.
    page.add_init_script("""
        window.requestAnimationFrame = fn => {
          if (fn.name === 'loop') window.frame = fn;
          else if (fn.name === 'add') fn();
          return 1;
        };
    """)
    page.goto((ROOT / "index.html").as_uri())
    js = page.evaluate

    def verify(body):
        assert js("()=>{" + body + "}"), body
        assert not errors, errors

    def draw():
        verify("""
          previousTime=performance.now()-16;
          frame(performance.now());
          return renderer.getContext().getError()===0 && Number.isFinite(cam.position.y)
        """)

    verify("return state==='home' && events.length===16")
    verify_models = js("""async()=>{
      const saved=profile.car;
      for(const i of [0,1,2,3]){
        setVehicle(i);
        await car.userData.ready;
        const d=car.userData;
        if(!d.shell || !d.finish || d.wheels.length!==4 || d.lenses.length!==2)return false;
        const p={...player,load:.027,v:15,brake:true,steer:.6,roll:0,squat:0};
        pose(car,p,.03);
        if(d.shell.rotation.x!==p.load || d.brakeGlow[0].material.opacity<.5)return false;
        for(const w of d.wheels){
          if(!w.userData.radius || w.position.y!==w.userData.restY || !w.rotation.x)return false;
          if((w.position.z<0)!==!!w.rotation.y)return false;
        }
      }
      setVehicle(saved);
      await car.userData.ready;
      return true;
    }""")
    assert verify_models and not errors, errors
    print("Four body mounts, wheel radii, steering and brake lights passed")
    js("profile.quality=0;resize();profile.sound=false;profile.cinema=true")
    draw()
    page.keyboard.press("t")
    verify("return state==='night'")
    for key in ["blackjack", "poker", "gym", "pool", "bowl", "fish", "dart", "basket"]:
        js("name=>action('n-game~'+name)", key)
        verify("return !!$('tableGame')")
        if key in ("blackjack", "poker"):
            js("""document.querySelector('[data-mini="25"]').click()""")
            if key == "poker":
                js("document.querySelector('[data-mini=card0]').click()")
                js("document.querySelector('[data-mini=draw]').click()")
            else:
                js("document.querySelector('[data-mini=stay]')?.click()")
            verify("""return !!document.querySelector('[data-mini="100"]')""")
        elif key == "pool":
            js("$('playfield').click()")
        else:
            js("document.querySelector('[data-mini=tap]').click()")
        verify("$('leave').click();return !$('tableGame')")

    js("action('n-game~poker')")
    verify("""
      document.querySelector('[data-mini="25"]').click();
      $('leave').click();
      if(!$('tableGame'))return false;
      $('leave').click();
      window.orig=localStorage.getItem(saveKey);
      action('n-sandbox');
      return ext.sandbox && profile.owned.length===4 && state==='home'
    """)
    verify("""
      profile.cash-=123;save();action('night');action('n-sandbox');
      return !ext.sandbox && localStorage.getItem(saveKey)===orig && profile.cash===JSON.parse(orig).cash
    """)
    print("Mini-games and sandbox passed")

    js("action('map');action('event1');action('race')")
    draw()
    verify("press('Enter');return race.t>-.1")
    verify("""
      for(let i=0;i<2600&&state==='drive';i++){
        if(player.rpm>stats.redline*.9)shiftGear(1);
        simulate(1/60,{turn:0,gas:1,brake:0,boost:player.gear>=2});
      }
      return state==='show' && !!localStorage.getItem('lumaGhost1')
    """)
    draw()
    verify("window.after=profile.cash;press('Enter');return state==='results'&&ext.replayReady()")
    verify("""action('replay');press('KeyC');
      const click=k=>document.querySelector('[data-film='+k+']').click();
      click('cut');click('rate');click('preview');ext.tick(.1);
      if(!document.querySelector('[data-film=cut]').textContent.includes('1'))return false;
      click('reset');press('Escape');return profile.cash===after&&state==='results'""")
    verify("action('continue');press('KeyV');press('Escape');return state==='drive'")
    print("Race, payouts, ghost, replay and camera passed")

    js("action('night');action('n-tune')")
    verify("""
      const bore=document.querySelector('[data-setup=bore]');
      bore.value=90;changeSetting(bore);
      return profile.garage[profile.car].tune.bore===90 && Number.isFinite(specs(profile.car).hp)
    """)
    for key in ["tag", "derby", "hide", "taxi", "tour", "delivery", "kart", "speed", "survive"]:
        js("k=>{if(state!=='night')action('night');action('n-run~'+k)}", key)
        verify("""
          for(let i=0;i<180;i++)simulate(1/60,{turn:0,gas:0,brake:0});
          press('KeyT');
          return Number.isFinite(player.x)&&state==='drive'&&ext.activeJob()
        """)
        verify("""
          press('Escape');
          if(!menu.querySelector('[data-action=quitJob]'))return false;
          action('quitJob');return state==='drive'&&!ext.activeJob()
        """)
    for key in ["custom", "championship", "scrap"]:
        js("k=>{action('night');action('n-run~'+k)}", key)
        verify("return state==='drive' && !!race.e.custom && race.e.route.length>1")
        verify("press('Escape');action('abandon');return !race&&state==='drive'&&events.length===16")
    print("Tuning, jobs and challenge entry and exit passed")

    venues = js("sites.map(s=>s.id)")
    assert len(venues) == 15
    for key in venues:
        js("k=>{action('night');action('n-find~'+k);action('n-goto')}", key)
        verify("return !!document.querySelector('.door')&&state==='night'")
        if key == "club":
            draw()
        verify("goBack();return state==='drive'")
    verify("""
      action('night');action('n-meetgo');profile.weather=2;
      player.damage=75;pose(car,player,0);
      return car.userData.cracks.parent===car.userData.shell && car.userData.cracks.visible && surface(player).y===-9
    """)
    draw()
    verify("player.damage=0;pose(car,player,0);return !car.userData.cracks.visible&&!rain.visible")
    verify("""
      for(let i=0;i<60*60;i++)ext.free(1/60);
      press('KeyJ');return race.e.custom==='invite'
    """)
    verify("""
      action('abandon');action('night');action('n-crew');
      $('timeCode').value='LUMA-124321';action('n-beat');
      return race.e.id===0 && race.targetTime===124.321
    """)
    print("Venues, underground meet, damage, invitations and time codes passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=environ.get("CHROMIUM"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        exercise(browser.new_page(viewport={"width": 1080, "height": 640}))
        browser.close()
