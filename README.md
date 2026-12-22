# Apex Shift • Afterglow

[Play in your browser](https://aarushhhs-tech.github.io/racing-game/) · [Open the previous Midnight edition](https://aarushhhs-tech.github.io/racing-game/classic.html)

Take the Kairo S1 out of the garage in Port Luma, a neon harbor city built in Three.js. Head straight to the cyan gate for the Prism Grand Prix, or open **Race map** and select **Start race** to jump straight to the grid. **Set GPS** lets you drive there yourself. This is a single-player game against AI rivals.

## Street career

A new driver starts with $3,500, a Kairo S1 and a custom build. All five districts are open to explore. Reputation opens their race series, and a local win unlocks the district boss. Finish a race to earn cash and reputation. Wins pay the full prize.

| District | REP | Events | Boss |
| --- | ---: | --- | --- |
| Prism Core | 0 | Prism Grand Prix, Laser Line | Vex in After Hours |
| Ember Lane | 100 | Lantern Dash, Paper Tigers | Aya in Needle Eye |
| Breakwater | 220 | Freight Train, Crane Chase | Kestrel in Deep Water |
| Halo Express | 360 | Halo Rush | Flux in Overdrive |
| Cloudrise | 520 | Cloud Nine | Sol in The Last Light |

- Follow the cyan arrows through the green gates in circuits and sprints. Orange arrows mark tight turns. You can disable corner braking assist in Settings.
- In a drag race, accelerate when GO appears and shift up when the tachometer reaches the lime band. Perfect upshifts put nitro back in the tank.
- In a drift challenge, hold the handbrake as you steer into a corner, then release it to straighten out. Reach the target and finish the route.
- On the expressway, weave through civilian traffic. Drafting, near misses and drifting refill nitro.
- Speeding and crashes in free roam attract patrols. Stay more than 95 meters ahead for five seconds to get away and earn cash. Get boxed in at low speed for three seconds and you pay a fine.

## Build your car

The garage has 15 fictional models and a custom slot with eight body styles. Change the engine, paint, wheels, spoiler and underglow under **Customize**. Select black underglow to switch it off. **Upgrade** opens Kai Works, also accessible in the city. Each car has three levels of engine, turbo, tires, nitro, brakes and armor. At zero health your car explodes and you get a free tow and repair. Wrecking ends a race.

Your browser saves progress on this site. On first launch, Afterglow copies Midnight cash, owned slots, parts and the selected build's engine and paint where available. Each old win is worth 100 REP. The new roster uses original cars in the matching slots. The two editions keep separate saves after import. Clearing site data removes local progress.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Steer | A / D or left / right | Left stick |
| Accelerate / brake and reverse | W / S or up / down | RT / LT |
| Handbrake | Space | X |
| Nitro or sprint on foot | Shift | A |
| Shift down / up in a drag | Q / E | LB / RB |
| Camera | C | Y |
| Interact at a marker | Enter | B |
| Race map | M | D-pad up |
| Route to Kai Works | K | Pause menu |
| Exit stopped car or get back in | F | D-pad down |
| Reset car or return on foot | R | D-pad left |
| Horn | H | Click left stick |
| Pause | Esc | Menu |
| Navigate menus | Tab, Enter and Esc | D-pad, A and B |

Press a button after connecting a controller to activate it in the browser. Race resets cost two seconds. Settings include three graphics levels, sound, corner assist and four weather presets. Try Low on integrated graphics. High refreshes the wet-road reflection every frame.

## Run locally

Open index.html in a WebGL-capable browser or serve the folder with `python -m http.server 8000` and open [localhost](http://localhost:8000/). No build step or external asset downloads are required. Three.js is included under the [MIT license](THREE-LICENSE.txt). The car geometry, city, textures, post-processing and sounds are generated in code.

Run `node tests/smoke.cjs` from the project root for a headless simulation of all 13 routes, GPS connectivity, the garage roster, drift and nitro mechanics, heat, recovery, payouts and saved progress. Rendering and gamepad hardware require separate browser checks.
