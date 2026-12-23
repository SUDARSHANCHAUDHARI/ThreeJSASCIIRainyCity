# ThreeJSASCIIRainyCity Repository Instructions

## Scope

ThreeJSASCIIRainyCity is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIIRainyCityTerminal/rainy_city.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across. Everything in `layout(W)` stands at a fraction of the view's width W, so a resize that changes the aspect starts the night again.
- The street, bottom to top: the near pavement, the kerb (`KERB_Y0` 7.4), the gutter with its stream (`GUT_Y0` 8), the road (`ROAD_Y0` 8.9 to `FAR_GUT` 23.5) with two lanes, the far gutter, the far pavement (`FAR_PAVE` 24.3), then six buildings from `SHOP_Y` 27.5: a shopfront with lit glass and a door, a striped awning (`AWN_Y0` to `AWN_Y1`), the fascia the signs hang on (to `FAS_Y1`), and apartment floors above with lit windows. Behind them stand dim towers and a dull pink city glow in the sky. Three far lamps stand between the shops, a tall near lamp stands on the near pavement, and three bollards line the kerb.
- Wet ground: the shader adds a wavering streak under every lit sign, window, far lamp and the near lamp (`refl`), light pools from the shops and lamps (`pool`), puddles that mirror more and have a rim, the cars' headlight beams and reflections, the haze and the lightning flash. Unlit ground stays dark so the lights stand out.
- Signs: a different word from `WORDS` over every shop (only words that fit the shop's width; in a narrow view with none that fit, the shortest words left, drawn smaller down to 0.2 units a dot), plus HOTEL and BAR hanging down buildings 1 and 3. Neither is in `WORDS`, so no word shows twice. Letters come from the 3 × 5 `GLYPHS` font at `SIGN_PX` / `VSIGN_PX` per dot. Signs hum; a lit sign stutters on its own every 5-14 s (`nextFlick`), and one sign has a `bad` letter that blinks. A click within `SIGN_HIT` = 1.2 units of a sign's letters switches it off or on with 0.5 s of flicker (`toggleSign`). A sign lights the rain and the umbrellas near it (`lightAt`).
- Windows (`windows`) are lit or dark at random and switch after 8-60 s each; their light eases in and out.
- Puddles: three on the near pavement, four in the road, two on the far pavement. A drop that lands in a puddle makes a ring (at most `MAX_RINGS` = 90); elsewhere it sometimes makes a splash. A click in a puddle (`poke`) throws up 28 droplets and 5 spreading rings.
- Cars: two lanes (`LANES`): the near lane drives right, the far lane left and smaller. The first car in each lane comes after 1-4 s (`CAR_FIRST`), then every 4-11 s (`CAR_GAP`); a car starts only when its lane is clear and is never faster than the car ahead. Sedan, taxi or van (`CAR_LEN`). Wet roads throw spray behind the back wheel at a rate set by the rain's strength (at most `MAX_SPRAY` = 260). `sendCar` (C, or the panel button) brings a car now, the lanes in turn.
- Walkers: two on the near pavement and six smaller ones on the far pavement, each with an umbrella from `UMBS` and a coat from `COATS`. One who walks off the edge comes back in on the other side with a new umbrella, coat and pace.
- Rain: `drizzle`, `rain` (default) or `downpour` (`RAIN` = drops, wind, haze, strength: 350 / 0.8 / 0.25 / 0.3, 900 / 2.5 / 0.5 / 0.65, 1800 / 6 / 0.95 / 1). Wind, haze and strength ease toward the new mode; a downpour adds gusts and lightning (first after 5-12 s, then every 7-18 s). A drop's depth `z` sets its speed, length, size and where it lands (`dropFloor`).
- Rendering is two passes, like the ASCII snowy night. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the street shader, then six point layers: 0 windows, signs, lightning and far walkers, 1 far lamp posts, 2 puddle rings, splashes, cars, spray and near walkers, 3 near lamp and bollards, 4 rain (round), 5 additive glow (signs, lamps, car lights). Layers 1 and 3 never move and are uploaded once per layout (`emitStatic`); the others every frame (`emitDynamic`). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. The shader uses a GLSL port of `hash2` and `vnoise` with unsigned 32-bit maths. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `W` drizzle / rain / downpour, `C` send a car, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Rain, Traffic, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `rain` (`drizzle`, `rain`, `downpour`) picks the starting rain.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__rain` test hook (`state`, `sim`, `setRain`, `poke`, `sendCar`, `grid`, `drawAt`). `drawAt(t)` restarts the night, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `rainycity`, localStorage key `rainycity-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciirainycity-check.mjs && node --check /tmp/asciirainycity-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, narrow views, windows, sign switch and stutter, puddle splash, rain rings and splashes, cars, rain modes and lightning, walkers, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with the sign switch broken so a click never changes a sign
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
