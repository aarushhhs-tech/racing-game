"""Browser regression tests. Run with Python, Playwright and Chromium installed."""
from os import environ
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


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
    page.goto(Path(environ.get("GAME_HTML", ROOT / "index.html")).resolve().as_uri())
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

    verify("return state==='home' && events.length===15")
    js("profile.quality=0;resize();profile.sound=false;profile.cinema=true")
    print("Checking lifestyle features")
    js("initial=false;$('loading').hidden=true")
    js("action('quick');action('n-avatar')")
    verify("return $('mirror16')?.width===256")
    js("""()=>{const t=document.querySelector('[data-look=style]');t.value=3;changeSetting(t);action('turn16')}""")
    verify("return renderer.getContext().getError()===0")
    verify("return profile.identity.style===3")
    js("action('n-find~casino');action('n-goto')")
    draw()
    for table,key in [('wheel','red'),('dice','low')]:
        js("profile.cinema=false;action('n-"+table+"')")
        js("document.querySelector('[data-act="+key+"]').click()")
        page.wait_for_timeout(300)
        verify("return !!profile.rounds.length && !!$('msg').textContent")
        js("document.querySelector('[data-act=exit]').click()")
    verify("return profile.rounds.length===2")
    verify("goBack();press('KeyF');press('Space');walkStep(.1,{turn:0,gas:1,brake:0});return !!foot&&foot.jump>0")
    verify("press('KeyR');press('KeyU');action('n-calm');return profile.calm===true")
    verify("profile.cash=50000;action('n-enterprise~0');action('n-enterprise~0');return profile.cash===45500")
    js("action('n-find~home');action('n-goto');action('n-house~home');action('n-decor');action('n-theme~1')")
    draw()
    verify("goBack();return profile.decor.home===1&&state==='drive'")
    verify("""action('night');action('n-tune');
    for(const k of ['drive','stripe','transmission','aero']){
      let t=document.querySelector('[data-setup='+k+']');t.value=1;changeSetting(t)
    }
    press('KeyT');press('KeyE');return player.gear===2&&ext.manual()""")
    js("profile.weather=2;press('KeyH');driveStep(.016,{gas:1,brake:0,turn:0});")
    draw()
    verify("return Number.isFinite(player.v) && player.v > 0")
    verify("action('night');action('n-rally');$('serve').click();$('leave').click();return !$('rally')")
    verify("action('n-fast~13');return race.e.id===13")
    print('Lifestyle checks passed')
if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=environ.get("CHROMIUM"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        exercise(browser.new_page(viewport={"width": 910, "height": 560}))
        browser.close()
