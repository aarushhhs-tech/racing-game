"""Browser regression tests. Run with Python, Playwright and Chromium installed."""
from os import environ
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def exercise(page):
    errors = []
    page.on("pageerror", lambda exc: (print(exc),errors.append(str(exc))))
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
        assert js("()=>{" + body + "}"), (body, js("document.querySelector('.brief')?.textContent"),errors)
        assert not errors, errors

    def draw():
        verify("""
          previousTime=performance.now()-16;
          frame(performance.now());
          return renderer.getContext().getError()===0 && Number.isFinite(cam.position.y)
        """)

    verify("return state==='home' && events.length===16")
    js("profile.quality=0;resize();profile.sound=false;profile.cinema=true")
    # Include district and market props loaded after the base world.
    verify("""for(const e of streets){
      const path=pathLen([e.a,e.b]);
      for(let d=0;d<e.len;d+=1){
        const p=along(path,d);
        if(obstruction(p.x,p.z,p.y,.95))throw Error("Blocked road at "+p.x+","+p.z);
      }
    }
    return true""")
    verify("""place({x:580,z:0},Math.PI/2);player.v=29;
        for(let i=0;i<360;i++)driveStep(1/60,{turn:0,gas:0,brake:0,drift:false,boost:false});
        let ok=player.x>700&&player.y===-9&&obstruction(723,12,-9,1);
        place(home);return !!ok""")
    js("initial=false;$('loading').hidden=true;action('map')")
    verify("""return ext.markets.length===8 && traffic.filter(a=>a.fleet).length===146
           && ext.markets.every(p=>routeTo(home,p).every((a,i,route)=>!i||dist(a,route[i-1])<155))""")
    verify("""action('layer~1');action('poi~2');return $('eventlist').innerText.includes('Lucky Gate')""")
    verify("""action('atlasHere');let c=$('mapCanvas');
        c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:c.getBoundingClientRect().left+c.clientWidth/2,clientY:c.getBoundingClientRect().top+c.clientHeight/2+23}));
        return document.querySelector('.brief').textContent.includes('Dropped pin')""")
    verify("""action('atlasGo');return state==='drive' && gps.name==='Dropped pin'""")
    js("action('map')")
    verify("action('layer~2');action('poi~5');return $('eventlist').innerText.includes('Glass Mile')")
    page.set_viewport_size({'width':390,'height':820})
    js("resize();drawMap(false)")
    verify("return document.querySelector('[data-action=atlasGo]').getBoundingClientRect().bottom<=innerHeight")
    page.set_viewport_size({'width':1080,'height':680})
    js("resize();drawMap(false)")
    verify("action('atlasGo');return gps===ext.markets[5]&&state==='drive'")
    verify("""const m=ext.markets[5];place({...m,z:m.z-27,yaw:Math.PI});return true""")
    draw()
    verify("return traffic.filter(a=>a.fleet).every(a=>Number.isFinite(a.x)&&surface(a).edge<0)")
    verify("""let amount=profile.cash;
        for(let p of ext.markets){place(p);ext.tick(.016);ext.tick(.016)}
        return profile.stamps.length===8&&profile.cash===amount+15250""")
    verify("action('map');action('layer~1');action('atlasHere');return !!$('mapCanvas')")
    js("action('layer~0');action('event1');action('race')")
    verify("return race.e.id===1")
    verify("""press('Escape');action('abandon');action('map');action('layer~1');action('atlasCore');
        return $('eventlist').textContent.includes('Beacon Deck')""")
    verify("""action('layer~0');action('event15');action('route');return gps===events[15].start""")
    verify("""place(gps);interact();action('race');return race.e.route===mesaCircuit && rivals.length===3""")
    print('City checks passed')

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=environ.get("CHROMIUM"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        exercise(browser.new_page(viewport={"width": 1080, "height": 640}))
        browser.close()
