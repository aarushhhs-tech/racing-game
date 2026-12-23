"""Inject browser Gamepad snapshots and exercise the real controls and menus."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.requestAnimationFrame=fn=>{if(fn.name==='add')fn();return 1};
      window.devices=[];
      Object.defineProperty(navigator,'getGamepads',{value:()=>devices});
      window.connect=(id,mapping='standard',index=0)=>{
        const g={id,index,mapping,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({value:0,pressed:false}))};
        devices[index]=g;return g;
      };
      window.samplePad=(ids,index=0)=>{
        devices[index].buttons.forEach((b,i)=>{b.pressed=ids.includes(i);b.value=+b.pressed});
        return controls();
      };
      window.tapPad=(id,index=0)=>{samplePad([id],index);samplePad([],index)};
    """)
    page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
    def check(label,code):
        assert page.evaluate("()=>{"+code+"}"),label
        assert not errors,errors
        print(label,"passed")
    check("Pro Controller menu", """profile.sound=false;initial=false;$('loading').hidden=true;
      connect("Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)");
      controls();focusMenu(menuItems().findIndex(a=>a.dataset.action==='drive'));
      tapPad(1);return state==='drive'&&controllers.nintendo""")
    check("Steer, throttle, boost and brake", """devices[0].axes[0]=.8;
      let p=samplePad([0,7]);if(!p.boost||p.gas!==1||p.turn<.7)return false;
      devices[0].axes[0]=.08;p=samplePad([2,6]);samplePad([]);
      return p.drift&&p.brake===1&&!p.turn""")
    check("Camera, pause, B back", """const old=profile.camera;tapPad(3);tapPad(9);
      if(state!=='pause'||profile.camera===old)return false;tapPad(0);return state==='drive'""")
    check("Exit and re-enter", """tapPad(13);if(!foot)return false;tapPad(13);return !foot""")
    check("Disconnect", """devices.length=0;let p=controls();return !gamepadActive&&!p.gas&&state==='pause'""")
    check("Joy-Con pair", """connect('Nintendo Joy-Con (L/R)');controls();tapPad(0);
      const p=samplePad([7,2]);samplePad([]);return controllers.nintendo&&state==='drive'&&p.gas===1&&p.drift""")
    check("Raw HID and hat", """const g=connect('057e-2009','');g.axes[9]=3.28;
      const p=samplePad([1,0,7]);samplePad([]);g.axes[9]=1/7;
      controls();return p.boost&&p.drift&&p.gas===1&&!!foot""")
    check("Other gamepads", """backHome();connect('Xbox');controls();
      focusMenu(menuItems().findIndex(a=>a.dataset.action==='drive'));
      tapPad(0);return state==='drive'&&!controllers.nintendo""")
    check("Manual layout", """openMenu('settings');$('padLayout').value=1;
      changeSetting($('padLayout'));controls();return controllers.nintendo&&$('padHelp').textContent.includes('ZR')""")
    page.reload()
    check("Saved layout", """connect('Generic');controls();return profile.padLayout===1&&controllers.nintendo""")
    browser.close()
