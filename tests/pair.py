"""Exercise the complete invitation UI across two tabs with a local test transport in place of WebRTC."""
from os import environ
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=environ.get("CHROMIUM"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    context = browser.new_context()
    host, guest = context.new_page(), context.new_page()
    errors = []
    for page in (host, guest):
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.set_default_timeout(10000)
        page.add_init_script("""
            window.requestAnimationFrame = () => 1;
            window.RTCPeerConnection = class {
                iceGatheringState='complete'
                createDataChannel(){
                    const channel = this.wire = new BroadcastChannel("test-race")
                    channel.bufferedAmount=0
                    channel.send = msg => channel.postMessage(msg)
                    return channel
                }
                createOffer(){return {type:'offer',sdp:'a=candidate:local'}}
                createAnswer(){return {type:'answer',sdp:'a=candidate:local'}}
                setLocalDescription(d){this.localDescription=d}
                setRemoteDescription(d){
                    if(d.type==='offer'){this.ondatachannel({channel:this.createDataChannel()});window.acceptConnection=()=>this.open()}
                    else this.open()
                }
                open(){this.wire.readyState='open';this.wire.onopen()}
                close(){this.wire.close()}
            };
        """)
        page.goto((Path.cwd() / 'index.html').as_uri())
        page.evaluate("action('night');action('n-crew')")
    host.evaluate("action('n-host')")
    for sender, receiver, operation in [(host, guest, 'join'), (guest, host, 'answer')]:
        sender.wait_for_function("!!document.getElementById('invite')?.value", polling=100)
        receiver.evaluate("code => $('answer').value=code", sender.evaluate("$('invite').value"))
        receiver.evaluate("action('n-"+operation+"')")
    guest.evaluate("acceptConnection()")
    for page in (host, guest):
        page.wait_for_function("document.body.textContent.includes('Challenge friend')", polling=100)
    host.evaluate("action('n-challenge~13')")
    guest.wait_for_function("document.body.textContent.includes('Accept challenge')", polling=100)
    guest.evaluate("action('n-accept')")
    for page in (host, guest):
        page.wait_for_function("race?.e.id === 13", polling=100)
    assert not errors, errors
    print("Both test peers started Broadway Run")
    browser.close()
