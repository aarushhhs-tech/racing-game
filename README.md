# Apex Shift • Afterglow | V20.4 • Living City

[Play Apex Shift](https://aarushhhs-tech.github.io/racing-game/?v=20.4)

## V20 Living City
Press M and select East to see the airport, Windmill Valley and Hikari Pass. Open Places to route to the terminal, the wind farm or the summit loop. Zoom into downtown for store names.


In free roam, freeway drivers signal before passing slower cars. They check for approaching traffic in the other lane. Downtown drivers wait for crossing vehicles to clear. Look for the new shop windows, pedestrians and colored reflections along the main avenues after dark.

## V19 Nightfall

Only the four supplied cars are playable. Choose the M4 Competition, M5 CS, AMG GT R or 911 GT3 in the garage. Paint and wheel animations use the imported bodies.

Press M and route to Yoru Row, Container berths, Coral Drive or Hikari Pass. Try the mountain tunnels in a storm for headlight changes and engine reflections. Turn on sound in Settings for the new effects bank. The samples are stylized, with separate engines, shift and exhaust cues, skidding, impacts, sirens and weather.

Hard side hits can roll traffic in free roam. Turning off cinematics disables the impact camera while maintaining full simulation speed. Timed races retain normal speed.

## V18 world update

Enter City to start at Prism Core. Press M to set a route. Drive west into the neon storefronts of Ember Lane or east to the six cargo bays at Breakwater. Follow the western roads out to the residential lanes and forests. For a timed run, choose Quick play → Mesa Park GP.

Ten areas blend different lighting, haze and road reflections as you drive. The game keeps the existing road network and adds Kenney access lanes, highway signs, buildings and work barriers. Nearby pedestrians use adapted Quaternius meshes. Traffic draws from five Ryze3D models. See [asset credits and licence terms](ASSETS.md) for the imported cars and scenery.

Run `node tests/districts.cjs --impacts` for placement, lighting, traffic, collision and pursuit checks. Run `node tests/districts.cjs` for the race simulations. These checks use a mock renderer. Check materials and performance in a WebGL browser.

## V17 police chases

- Speeding or a heavy collision in free roam attracts patrols. Longer pursuits bring interceptors, an SUV and a fourth unit. Wrecked units lose tracking and arrest ability.
- Break sight behind buildings or pull away. The escape meter takes 5–9 seconds depending on heat. At heat 3, avoid the helicopter searchlight over the last sighting. At heat 4, watch the orange strip on the minimap and take the clear lane.
- Escaping pays $1,250 per heat level. Staying below 5 m/s within sight of a unit less than 8 m away for three seconds risks arrest and an $800 fine per level.

## V16 collisions and city lighting

- Your car starts protected. Impacts still push it, slow it down and interrupt clean driving. Enable Your car damage & wear in Settings & controls for repairs and wear.
- Other vehicles can smoke, flash hazards and break down after a hard crash or repeated hits. Disabled street traffic gets towed when out of sight.
- Traffic follows slower cars, leaves extra room in rain and casts light on the road. Brake reflections respond to braking and road moisture.
- Planted trees, benches and bins break away on impact. Buildings stay fixed.

## V14 and V15 driving updates

- Move the right stick horizontally to orbit in chase view. Release to recenter. Pull straight back, hold I, or hold Rear on the HUD to look behind.
- Settings & controls includes stick dead zone and steering response. Precision softens small inputs and Quick makes them more responsive.
- Press C twice from the close chase view for the cockpit. The live mirror runs at reduced resolution on Balanced and High with a viewport of at least 850 × 480. The gear indicator turns red near the rev limit.
- Downtown pedestrians follow angled crossings. Traffic stops behind the painted bar. The garage parking aisle has a level approach with pavement grip.
- Collision widths and front and rear contact points follow the selected car. Lamp layouts vary by body and exhaust outlets follow engine swaps.
- Press comma in free roam for wear and service cost. Stop and press period to service the car.

Built on the published V13 island and Midtown edition. Open **index.html** in a modern WebGL browser. This folder includes all local game assets.

## Westline

Open **Quick play → Westline** or press **T → Westline**. Choose **Sky Deck**, drive straight up the entrance ramp and turn left on the roof to reach the exit. Westline Plaza has a diner, an arcade in North Mall and a dealership. Stop near Jet Fuel for repairs and nitro. Homes you own can each display an assigned car.

- **Driving**. In the Engine lab choose balanced, rear-, front- or all-wheel drive. Hold W and S together while stopped, then release S at the launch prompt. For a burnout hold W and Space at rest. Add steering for a donut.
- **Vehicle controls**. L toggles headlights. Z and X signal in free roam. Park and press O for doors, B for hood or N for trunk. V opens photo mode with three parked inspection presets. C cycles views. The cockpit includes rain-sensitive wipers and a moving instrument cluster.
- **Track**. Set a solo qualifying lap under 2 minutes for a 1.2 second advantage in the Invitational, or under 1 minute 45 seconds for 2.4 seconds. A track day gives you three timed laps. Stop beside a waiting driver at a red light and press Y or D-pad right when prompted to start a duel.
- **Replay**. Pause, seek, change camera and choose Add cut. Set in and out points, select a playback rate and loop the edit. Reset clears the cuts. Edits are session-only. Close finishes show an estimated gap.
- **Photo tour**. Choose a stop, park within 35 m and frame your car in photo mode. Save a PNG with Space to collect the one-time reward for that stop.
- **Activities**. Take a getaway job, beat a crew, play three holes at Willow or try baccarat with fictional cash at Lucky Gate. City radio cycles between two locally synthesized music stations and off. DJ announcements appear as text with optional narration when an installed English browser voice is available. A separate storm toggle enables thunder and lightning.

## Driving and graphics

Choose **Settings & controls → Chase camera**. Smooth is the default. Tight follows turns faster and Relaxed gives the car more room to rotate before the view catches up. Press C to switch views. High graphics enables multisampling when supported. Lower graphics reuse the reflection image between updates.

The game uses Space Grotesk and Barlow Condensed. Both fonts and their SIL Open Font Licenses are embedded in fonts.css.

## Free driving

Try the marked parking lot west of the starting street, just south of the garage. You can turn across open pavement, drive on grass and walk away from roads. Buildings, dividers, water and elevated guardrails limit travel. Press **R** in free roam to return to a road. If you are on foot, the first press returns you to the car.

## The core and Mesa Park

Press **M → Core** to see the rebuilt downtown. The bronze avenues join the original streets at angles. Use Places to route to Beacon Deck, Meridian Arts Hall, Juniper Gardens or Solstice Arena. These are exterior landmarks. The street plan draws on the angled districts and street grid in the [Visit Dallas map](https://visit-dallas.s3.amazonaws.com/images/PDFs/2024-Downtown-Dallas-Map.pdf).

Choose **Quick play → Mesa Park GP** for two 5.04 km laps with three rivals. Or choose **M → Races → Mesa Park GP → Set GPS** to drive the western approach road and explore the circuit in free roam. Look for the checkerboard, the shaded grandstand and the glass pit building. The garages are scenery. Use the 150, 100 and 50 boards to judge your braking into the first turn.

## City map and night markets

Press **M** for the city map. Choose **Races**, **Places** or **Markets**. Pick a destination from the list or tap a marker. Use the mouse wheel or + and − to zoom, drag to pan, **Me** to center on your position and **All** to see both islands and the mainland. Tap an unmarked road and choose **Set GPS** to route to your own pin. List distances are straight-line estimates.

For a short trip, pick **Markets → Pulse Alley → Set GPS**. Slow to a stop beneath the lanterns to collect a stamp. The first seven distinct markets pay $750 and 15 REP apiece. The eighth pays $10,000 and 100 REP. Stamps persist in your career. Market stalls are scenery and the activity is collecting stamps.

Midtown and the waterfront have additional commuter loops, sidewalk crowds and roadside stalls. Crowd draw distance follows graphics quality. Traffic density follows the traffic setting and vehicles near race courses are filtered during events.

## Try a five-minute session

1. Choose **Quick play → Your character** to set your name, complexion, outfit, hair and accessories.
2. Return to **Quick play**. Try Broadway Run for a sprint, Laser Line for a drag race, or Pulse Rally for a paddle game. A daily goal pays $2,500 and 50 REP once per local calendar day.
3. At **Lucky Gate**, walk to the labeled tables with W/S and A/D and press Enter, or use the venue menu. Roulette, High / Low, blackjack and five-card draw use fictional cash. Slots and race betting are in the Lucky Gate menu.
4. In free roam stop and press **F**. Walk with WASD, sprint with Shift, jump with Space and wave with G. Greet a named local near Club Ion, Miso 24, the park or the dealer, then follow the GPS and stop at the destination. Press R to return to the car.
5. Open **U** at home or during quiet free roam. Luma Link contains contacts, businesses, wardrobe, music and private challenges. Businesses pay each kilometer driven in free roam. Cruise mode disables impact damage and heat in ordinary free roam. Adaptive quality lowers resolution after sustained slow frames.
6. Use **T → Workshop → Engine lab** to set manual shifting in free roam, choose power delivery and fit stripes, a splitter and a diffuser. Try rear bias on a wet road, then compare an all-wheel launch. Buy a home or villa through Places to change its decor and set your spawn.

The garage contains the BMW M4 Competition, BMW M5 CS, Mercedes-AMG GT R and Porsche 911 GT3. Earlier careers migrate automatically, retaining upgrades for those four cars. Saves use local browser storage. A standalone file, a local server and the published website may have separate saves. Keep the same browser and location to continue a career.

Take the BMW M4 Competition out of the garage in Port Luma, a neon harbor city built in Three.js. Head straight to the cyan gate for the Prism Grand Prix, or open **City map** and select **Start race** to jump straight to the grid. **Set GPS** lets you drive there yourself. Race AI rivals in a local career or pair with a friend for a private time challenge.

## Pick a session

Press **T** or select **City guide** from the main menu. Select **5, 15 or 30 min** and **Surprise me** for an activity suggestion. The duration is a guide. You can leave an activity whenever you want.

- **Tonight** has street challenges, paid jobs, badges, an activity log and a separate sandbox. Try tag, demolition derby, hide and seek, highway survival, a kart trial, a runway speed trap or the three-round Underground Cup. Drive a cab, deliver dinner or complete a five-stop courier route. Press X to end a challenge.
- **Places** gives directions and instant travel to 15 destinations. Look for the club, cinema, arcade, ramen counter and casino. Buy a home to set a new starting location. Explore the South Coast boardwalk and airport, or take the ramp east of Halo Express to the B1 car meet.
- **Games** has quick rounds of basketball, darts, fishing, bowling, pool, gym training, blackjack and five-card draw. Lucky Gate also offers slots, roulette and simulated race betting. All bets use fictional game cash. Closing an unfinished card hand requires confirming a forfeit.
- **Workshop** includes engine and suspension tuning, a route builder, a salvage auction, build contracts, local car meets and pink-slip races. Confirming a stake puts the selected spare car at risk if you finish behind the rival. The M4 and your active car are protected.
- **Friends** supports private sessions and time codes. A friend can use the code from your best Prism Grand Prix time to challenge it at any time. No account is required.
- **Sandbox** temporarily unlocks the roster and maxes out upgrades. Return through Tonight or reload to restore your saved career.

For music, press **P**, paste a Spotify track, playlist or album link, then start the embedded player. Use Hide to keep the player loaded. Playback depends on Spotify, your browser and account. The game can run without this optional service.

## Private sessions

Both players should open **T → Friends** on the same version. One chooses **Host** and shares the invitation privately. The other pastes it, chooses **Join** and sends the reply code back. The host pastes that reply and chooses **Connect**. Keep the Friends panel open on both devices until the session starts.

Cruise with a purple non-contact car and map marker or challenge a friend on Prism Grand Prix, Laser Line, Broadway Run, Midtown Loop or Mesa Park GP. Each device simulates its own traffic, AI and timer. Race results compare elapsed times. The direct WebRTC connection uses Cloudflare STUN for discovery and may expose your IP address to your peer. Only pair with someone you trust. There’s no public lobby, relay server or shared account. If live connections are blocked, use **Race a time** instead.

## Street career

A new driver starts with $3,500 and the four imported cars. All five districts are open to explore. Reputation opens their race series, and a local win unlocks the district boss. Finish a race to earn cash and reputation. Wins pay the full prize.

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

Press J when a rival invites you to a pop-up race. Finish a career event for the daily cash bonus. Six gold diamonds scattered around the city pay a $10,000 completion bonus. Check **Tonight → Driver profile** for badges and recent payouts.

## Build your car

Choose one of four imported cars. **Customize** lets you swap engines and change underglow. Some cosmetic settings do not affect the imported body meshes. Select black underglow to switch it off. **Upgrade** opens Kai Works, also accessible in the city. Each car has three levels of engine, turbo, tires, nitro, brakes and armor. At zero health your car explodes and you get a free tow and repair. Wrecking ends a race.

Open **T → Workshop → Engine lab** to adjust bore, stroke, compression, exhaust, gear lengths, final drive, ride height and camber. Add a wrap, wide arches and a license plate. Power, weight and dyno curves are simplified gameplay estimates. Test your setup at Aero Strip or try the $5,000 junkyard challenge.

Your browser saves progress on this site. On first launch, Afterglow copies Midnight cash, owned slots, parts and the selected build's engine and paint where available. Each old win is worth 100 REP. The new roster uses original cars in the matching slots. The two editions keep separate saves after import. Clearing site data removes local progress.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Steer | A / D or left / right | Left stick |
| Accelerate / brake and reverse | W / S or up / down | RT / LT |
| Handbrake | Space | X |
| Nitro or sprint on foot | Shift | A |
| Shift down / up in a drag or manual free roam | Q / E | LB / RB |
| Camera | C | Y |
| Interact at a marker | Enter | B |
| City map | M | D-pad up |
| City guide | T | View / Select |
| Accept a rival invitation | J | D-pad right |
| Skip a race intro or finish | Enter | B |
| Drone camera | V | Click right stick |
| Save a photo | Space | A |
| Radio | P | City guide |
| Leave a street challenge | X | Pause menu |
| Route to Kai Works | K | Pause menu |
| Exit stopped car or get back in | F | D-pad down |
| Reset car or return on foot | R | D-pad left |
| Horn in car / wave on foot | H / G | Click left stick |
| Jump on foot | Space | X |
| Phone | U | City guide |
| Pause | Esc | Menu |
| Navigate menus | Tab, Enter and Esc | D-pad, A and B |

Select **Watch replay** on the results screen, then use C to cycle cameras, Space to pause and the timeline to jump to a moment. Your last replay stays available until you leave the results. A saved personal best can appear as a cyan ghost on future runs. In photo mode, use WASD to move, Q and E to change altitude, drag to look around, scroll to zoom and press Space to save a PNG.

Press a button after connecting a controller to activate it in the browser. Race resets cost two seconds. Settings include three graphics levels, sound, corner assist and four weather presets. Adjust the sky, traffic, ghost, cinematics and vibration to taste. Some extras, including aiming pool shots and entering codes, use a pointer or keyboard. Try Low on integrated graphics. High refreshes the wet-road reflection every frame.

## Run locally

Open index.html in a WebGL-capable browser or serve the folder with `python -m http.server 8000` and open [localhost](http://localhost:8000/). No build step or external asset downloads are required. Three.js is included under the [MIT license](THREE-LICENSE.txt). The car geometry, city, textures, post-processing and sounds are generated in code.

Run `node tests/smoke.cjs` from the project root for a headless simulation of all 16 routes, GPS connectivity, the garage roster, drift and nitro mechanics, heat, recovery, payouts and saved progress. For browser tests, install Playwright with `python -m pip install playwright` and `python -m playwright install chromium`, then run `python tests/browser.py`. Set the CHROMIUM environment variable to use a locally installed browser instead. This creates an isolated browser context and tests WebGL rendering, menus, mini-games, career isolation, a drag race, replay, challenges, time codes and all venue entrances. Physical controllers, live network pairing and Spotify playback require separate checks.


Run `python tests/lifestyle.py` to check character changes, casino outcomes, property decor, shopping, manual driving and Quick play. Run `python tests/pair.py` to check invitations and a synchronized course selection across two tabs. It substitutes a local browser channel for WebRTC, so NAT traversal and internet connectivity still require testing on separate devices.

Run `python standalone.py` to rebuild the standalone HTML in the parent folder. The optional streaming player and remote multiplayer require a network connection.

Run `python tests/westline.py` for launch controls, parking ramps, duels, getaway jobs, club events and save persistence.

Run `python tests/city.py` for city map navigation, phone layout, custom pins, traffic, market rewards and race entry.
