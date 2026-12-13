# Apex World Circuit

![Apex World Circuit · Project House](assets/project-house-cover.webp)


A self-contained 3D browser racing simulator with Formula, Le Mans prototype, and GT3 cars; practice or a grid of seven AI rivals; four difficulty settings; and cockpit and chase views. The circuit atlas contains all 23 venues on the final 2026 F1 calendar and the full 13.626 km Le Mans endurance route.

## Play

- **Phone:** tap Drive to request motion access and enter fullscreen landscape where the browser allows it. Hold the phone normally, tilt to steer, and use the two pedals. The Brake and Throttle labels are rendered on the controls, so holds don’t select text. Recenter or reverse tilt in the pause menu; if the browser does not provide motion data, drag on the road to steer. Rotation and fullscreen requests are best effort, with a manual-rotation prompt and a portrait override.
- **Sound and impacts:** Sound starts by default when you tap Drive. F1, Le Mans, and GT3 use distinct synthesized engines that react to revs, throttle, and gear changes. On supported phones, wall and opponent impacts vibrate according to closing speed. Mute with the Sound button or turn vibration off in Pause; choices stay on this device.
- **Cockpit:** F1 features an open carbon tub with a halo and shift lights. The Le Mans prototype has an endurance toggle bank and compact race display. GT3 has a suede-trimmed cockpit, round wheel and instrument pod. Animated gloves hold the rims in both renderers, with forearms that flex independently as the wheel turns.
- **Desktop:** WASD or arrows; **C** changes camera, **R** resets, **Space** is the handbrake, **Esc** pauses. Standard gamepads use the left stick and triggers.
- Race and practice remember your best valid lap locally by circuit, class, and difficulty. Going outside the track limits or resetting invalidates the current lap; shortcuts do not count. The visible safety barriers and collision system use the same boundary geometry. Impacts check the entire car footprint, scrub speed into the wall, and allow the car to steer back onto the circuit.

Three.js renders continuous sculpted car shells, wraparound race liveries, textured cockpits, and a procedural track world with textured asphalt, curbs, race infrastructure, trees, and scenic horizons. A documented compatibility renderer uses photographic cars and independently animated wheel and dashboard layers, textured perspective, and fewer effects on browsers without WebGL 2. These are circuit-footprint adaptations, not laser scans; scenery, elevation and tire behavior are simplified.

Serve `dist` over HTTP for development. Motion permissions need a secure context on supporting phones; use the hosted HTTPS version for mobile play.

## Verify

```sh
node checks/circuits.test.mjs
RACE_ALL_CIRCUITS=1 node checks/race.test.mjs
node checks/apex-interface.test.mjs
node checks/apex-mobile.test.mjs
node checks/apex-pedals.test.mjs
node checks/apex-feedback.test.mjs
node checks/impact-haptics.test.mjs
node checks/opponent-contact.test.mjs
node checks/cockpit-steering.test.mjs
node checks/driver-cockpit.test.mjs
node checks/barriers.test.mjs
node checks/world-barriers.test.mjs
```

Optional audio waveform check: run `node checks/engine-audio.test.cjs` with Playwright and Chromium, or set `NATIVE_AUDIO_QA` to a locally installed Web Audio implementation such as `node-web-audio-api`.

Circuit geometry and license notices: `dist/circuits/SOURCES.txt`. Three.js license: `dist/vendor/THREE-LICENSE.txt`.

## Generated art prompts

Original title, horizon, rear-view and cockpit art uses the built-in image tool and is bundled under `dist/`. The in-game WebGL cars are separate original modeled assets. The photoreal cutouts are used by the compatibility renderer.

### hero

> A premium photorealistic motorsport simulator title screen key art, landscape 16:9. Low trackside camera at the exit of a sweeping international Grand Prix circuit, long directional lens, motorsport photography at late afternoon after a rain shower. Three clearly distinct FICTIONAL unbranded race cars in the right 55% only: a white and orange closed-cockpit Le Mans endurance hypercar in the foreground with roof fin and light bars, a black copper open-wheel single-seater behind, and a graphite GT3 race coupe further back. Detailed wheels, race-grade reflected asphalt, white and red curbs, subtle aerodynamic spray, distant grandstands and wooded hills. The entire left 42% should be richly shadowed charcoal asphalt and background with very low texture contrast, blank for title overlay. Premium art direction with restrained copper highlights, no logos, sponsor text, watermarks, lettering, UI, colored grids, floating elements; no crash or violence. Photographically realistic material and atmospheric contrast.

### horizon

> Make a single landscape 3:2 raster skybox atlas for a high-end photoreal racing simulator. Exactly SIX separate horizontal panoramic landscape strips in a clean 2-column × 3-row grid, aligned to exact half-width and exact thirds-height, no borders/gutters/text/labels. Every individual strip is far-field scenery photographed from very far away at the same camera-level horizon line halfway down, low contrast with realistic haze. No road, no foreground objects, no cars, no humans. Top-left Alpine: snowy pyramid peaks and green foothills, clear daylight. Top-right forest: rolling deep green wooded hills and clouds, late afternoon. Middle-left coast: steep blue sea coastal cliffs with pale sky, bright sundown. Middle-right city: low elegant skyline, distant grandstand-block silhouettes and hills, hazy gold light. Bottom-left desert: rugged layered sandstone foothills and dunes, sunset pale sand atmosphere. Bottom-right night: far skyline and low hills with softly lit windows in dark blue hour air. All six strips precisely different and visually believable, photographic and landscape-only, no written annotations.

### rear

> A transparent-alpha game sprite atlas with exactly THREE separate photoreal race cars, arranged evenly across one horizontal row, centers at 1/6, 1/2, 5/6 of image width. Equal cells separated by generous blank alpha gutters. STRICT REAR CHASE CAMERA VIEW for all cars: looking at their rear from behind, seeing their tail-lights and the rear tires, slightly above roof height, all noses pointing AWAY from camera into far distance, symmetrical zero yaw and similar camera angle. Left: black and copper unbranded 2026 open-wheel Formula racer, chunky exposed rear tires, delicate carbon rear wing, two glowing red rain lights. Center: ivory-orange Le Mans hypercar prototype with fin, full-width shallow rear wing, blue-red slender rear light bar, deeply sculpted rear diffuser. Right: dark petrol-teal GT3 race coupe with familiar wide wheel arches, broad rear wing, realistic red taillights, rear bumper diffusers. Real motorsport PBR materials finely detailed carbon fiber, clear highlights and soft outdoor sun. Strong rear silhouette. Only the three isolated fully visible cars on TRUE alpha, no environment, no shadow on ground, no smoke trails, no floor, no background, no words, no marks, no labels, no sprites touching gutter, no cockpit images. This is a game asset, photo-real 3D render not an illustration.

### cockpit

> A TRUE transparent-alpha simulator overlay atlas displaying three separate photoreal racing cockpits, equal width, in ONE horizontal row with broad alpha gutters, centers at 1/6, 1/2, 5/6. Front-facing view looking STRAIGHT FORWARD from driver's head height into an EMPTY, FULLY TRANSPARENT windscreen area; each cell is only a shallow horizontal strip of interior along its lower edge. No header bar, no A pillars, no halo, no outside view, no sky, no road, no glass color filling visibility, no backdrop, no driver hands, no logos or UI. In each separated cell the cutout is a detailed, realistic lower cockpit dashboard and a compact centered steering wheel, top of dashboard visible and transparent above. Left: open-wheel Formula cockpit narrow carbon tub, rectangular paddle wheel with colored buttons, race carbon. Center: Le Mans prototype cockpit wide carbon instrument shroud, small squarish steering yoke, nav buttons. Right: GT3 coupe cabin felt and leather dash, roundish flat-bottom wheel, circuit racer vents and switchgear. Photoreal racing photography with dimensional dashboard shadow, rich texture detail, subtle sunlight reflecting on knobs, restrained visual hierarchy, not vector. Clip only bottom of dashboard, ensure all of each wheel stays in its own cell and fully visible. No signs, letters or mockup typography. Wide landscape asset.

### class-specific dashboard photography

The compatibility renderer uses three original generated dashboard strips, each isolated on alpha with no wheel, hands, exterior view, or logos. An open F1 carbon tub has copper-colored edges, the endurance prototype has guarded toggles and cable lines, and the GT3 coupe has suede, vents and red stitching. The released WebP layers are `dist/car-photo-shell-v2-{f1,lmp,gt3}.webp`. Independently animated wheel, instrumentation and glove layers are composited during play.

## Visual reference photography

The exterior meshes and paint are original fictional class representatives. Visual references for proportions and functional details include the [McLaren MCL39 gallery](https://www.mclaren.com/racing/formula-1/2025/mcl39-launch/) and the [Porsche Motorsport media guide](https://newsroom.porsche.com/en_US/motorsport/us-media-guide/race-cars.html) for the 963 and 911 GT3 R. Those reference photographs and sponsors are not bundled. The world uses original calibrated material layers for turf and bare soil, pit glazing and shutters, and metal stand cladding.
