# ThreeJSASCIIRainyCity

**Live demo:** https://rainycity-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A neon street on a rainy night, drawn in coloured ASCII letters and rendered live with three.js. Rain streaks past buzzing signs and lit windows, cars hiss by both ways, and every light shimmers in the wet road.

ThreeJSASCIIRainyCity is a single-page WebGL piece. A row of shops with awnings and neon signs stands under apartment blocks whose windows switch on and off. Cars pass both ways with headlights, tail lights and spray, people walk by under umbrellas, a stream runs along the gutter, and every sign and window leaves a long, wavering streak on the wet road. Click a puddle and it splashes, click a sign to switch it off or on, send a car down the street, or turn the rain up to a downpour with lightning. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIIRainyCity screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIIRainyCity screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIIRainyCity screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIIRainyCity screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIIRainyCity screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky, the buildings, the shopfronts and the wet street are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The windows, the signs, the cars, the walkers, the lamp posts, the puddle rings and the rain are drawn over it as points in six layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIIRainyCityTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIIRainyCityTerminal), so both show the same night. There is no model, no texture file, no npm install and no build step.

## Features

- **Rain** in three strengths: drizzle, rain (the default) and a downpour with gusting wind, twice the drops, a thick haze and lightning every 7 to 18 seconds. Drops fall at different depths as streaks, and the ones near a sign or a lamp take on its colour.
- **Neon signs**: a made-up word over every shop (NOODLES, RAMEN, CAFE, DINER, OPEN, 24H, BOOKS, TEA or SUSHI) and HOTEL and BAR hanging down two taller buildings. They hum, now and then one stutters on its own, and one has a letter on its way out. Click a sign to switch it off or on, with a short flicker.
- **Wet reflections**: every sign, window, lamp and headlight leaves a long, wavering streak in the road, and the shopfronts and lamps light pools on the pavement.
- **Puddles** on both pavements and in the road. Rain makes small rings in them; click one for a big splash with droplets and five spreading rings.
- **Cars** both ways: sedans, vans and taxis with headlight beams on the wet road, red tail lights and spray thrown up behind the wheels. A new one comes every 4 to 11 seconds in each lane, and no car runs into the one ahead. **Send a car** (or `C`) brings one now, from the left and the right in turn.
- **People with umbrellas** on both pavements, in seven umbrella colours, who walk round the corner and come back as someone new.
- A gutter stream along the kerb, lamp posts with halos, bollards and lit apartment windows that switch on and off over time.
- A status line such as `rainy city · rain · signs 8/8 lit · windows 64/120 lit · 2 cars · next car in 1 s`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Rain**, **Traffic**, **Cell size** and **Capture**.
- Keyboard shortcuts: `W` drizzle / rain / downpour, `C` send a car, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?rain=downpour` (or `drizzle`, `rain`).
- Reduced-motion support: with `prefers-reduced-motion`, the night starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIIRainyCity.git
cd ThreeJSASCIIRainyCity
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The street renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round points stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The street.** The view is 60 units tall and every part of the street stands at a fraction of its width. The shader paints a dull pink city glow in the sky, six buildings with floor lines, the shopfronts with lit glass and striped awnings, the far pavement, the road, the gutter with its stream, the kerb and the near pavement. On the wet ground it adds a streak under every lit sign, window and lamp, broken up by noise so it wavers, the light pools of the shops and lamps, the puddles, the cars' headlight beams and their reflections, the haze and the lightning flash.
- **Six point layers.** Back to front: windows, signs, lightning and far walkers; the far lamp posts; puddle rings, splashes, cars, spray and near walkers; the near lamp and the bollards; the rain (round points); and a soft additive glow round the signs, the lamps and the car lights. The posts and bollards never move, so they are uploaded once; the rest is rebuilt every frame.
- **Rain.** Each drop has a depth that sets its speed, length and where it lands: near drops on the near pavement, far ones by the shops. A drop that lands in a puddle makes a ring; elsewhere it sometimes makes a little splash.
- **Cars.** Each lane has its own timer. A car only starts when the lane is clear, and never drives faster than the car ahead of it. Spray comes off the back wheel at a rate that follows the rain's strength.
- **Signs and windows.** Signs are drawn from a 3 × 5 letter font as points. A lit sign stutters on its own every 5 to 14 seconds; a click switches it off or on with half a second of flicker. Each window switches after 8 to 60 seconds and its light eases in and out.
- **Shared maths.** The shader uses a GLSL port of the simulation's integer hash and value noise with unsigned 32-bit maths, so the street matches the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same night every time.** All placement and every random choice use a seeded generator (mulberry32), so the signs, the windows, the puddles and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://rainycity-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `rainycity`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
