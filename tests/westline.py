"""Cross-feature checks, using an isolated browser profile."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.requestAnimationFrame=fn=>{
        if(fn.name==='loop')window.frame=fn;
        else if(fn.name==='add')fn();
        else if(fn.name==='draw')window.golfFrame=fn;
        return 1;
    }""")
    page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
    js = page.evaluate
    def check(name, body):
        assert js('()=>{'+body+'}'), name
        assert not errors, errors
        print(name,'passed')
    check('Club',"""profile.sound=false;profile.cinema=false;action('night');action('n-plus');
        return $('sheet').textContent.includes('Willow golf')""")
    check('Deck climb',"""action('n-west~1');player.v=19;
        for(let i=0;i<270;i++)driveStep(1/60,{turn:0,brake:0,gas:.2});
        return player.y===7&&player.x<-2345""")
    check('Deck exit',"""place({x:-2355,z:230,y:7},PI/2);player.v=19;
        for(let i=0;i<250;i++)driveStep(1/60,{turn:0,brake:0,gas:.2});
        return player.y===0&&player.x>-2270""")
    check('Burnout and launch',"""place(home);
        const drive=(gas,brake,drift)=>driveStep(1/60,{turn:0,brake,gas,drift});
        drive(1,0,true);if(!player.burnout||player.v)return false;
        for(let i=0;i<60;i++)drive(1,1,false);
        if(player.launch!==1||player.v)return false;
        drive(1,0,false);return player.v>0&&player.surge>0""")
    check('Panels',"""place(home);for(let code of ['KeyB','KeyO','KeyN'])press(code);
        pose(car,player,.2);return car.userData.features.hinges.every(h=>h.visible)""")
    check('Getaway',"""action('night');action('n-run~getaway');place(siteBy('dealer'));
        ext.free(.1);if(police.heat!==2)return false;
        place(siteBy('yard'));ext.free(.1);place(siteBy('hangar'));ext.free(.1);
        if(!ext.activeJob())return false;
        resetPolice();ext.free(.1);return !ext.activeJob()&&profile.night.completed.getaway===1""")
    check('Red-light opponent',"""place(home);
        for(let i=0;i<300;i++){worldTime+=.05;simulateTraffic(.05)}
        for(let a of traffic.filter(x=>x.crossings&&x.v<2)){
          place(along(a.path,a.s,0));
          if(ext.roadNotice().includes('Challenge')){press('KeyY');break}
        }
        return race?.e.custom==='lights'&&rivals.length===1""")
    check('Solo qualifying',"""action('abandon');action('night');action('n-qual');
        if(!race.e.solo||rivals.length)return false;
        race.bestLap=race.t=104;finishRace();return profile.west.best===104""")
    check('Grid and crew',"""action('continue');action('night');action('n-grid');
        if(rivals.length!==3||rivals[0].delay<2.4)return false;
        action('abandon');action('night');action('n-battle~1');
        return rivals.length===1&&rivals[0].name==='Echo'""")
    check('Saved preferences',"""action('abandon');action('night');action('n-plus');
        action('n-stations');action('n-storm');return profile.station===1&&profile.weather===2""")
    page.reload()
    check('Reload',"""return profile.west.best===104&&profile.station===1&&profile.weather===2&&profile.night.completed.getaway===1""")
    browser.close()
