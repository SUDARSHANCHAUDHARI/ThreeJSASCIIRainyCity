// Known-answer check for the rainy city simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two nights built from the same seed are identical after 20 s. Narrow
//    views (down to aspect 0.45) still build, with eight different signs.
// 2. Windows: a window whose timer runs out flips (dark to lit), its light eases up to full within 3 s, and over two
//    minutes some windows change on their own.
// 3. Signs: eight signs with different words on the shops. A click on a sign switches it off (7/8 on, its light below
//    0.05 after 2 s) and a second click switches it back on (above 0.95). A sign's own stutter dips its light below 0.5
//    and then it settles back to full.
// 4. Puddles: a click on a puddle throws up 28 droplets and 5 rings; the droplets fall back and are gone within 3 s and
//    the click's rings within 2.5 s. A click on bare road changes nothing.
// 5. Rain on the ground: in 10 s of rain, drops make rings, every one of them inside a puddle, and little splashes.
// 6. Cars: the first is due in 1-4 s. Near-lane cars drive right and far-lane cars left, never backwards and never
//    into the car ahead. sendCar alternates the lanes and brings a car within a second. Cars that leave are removed.
//    Wet roads throw spray.
// 7. Rain modes: a downpour brings the wind above 4, the haze above 0.9 and lightning within 20 s; drizzle never
//    lightens the sky in a minute; drops stay inside the view; an unknown mode is ignored. More drops, more points.
// 8. Walkers keep to their pavements and come back in on the other side when they leave.
// 9. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers;
//    the status line reads like "rainy city · rain · signs 8/8 lit · windows N/N lit · N cars · next car in N s".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with the sign switch broken so a click never changes it; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'sendCar', 'setRain', 'emitStatic', 'emitDynamic', 'statusText',
               'signsOn', 'windowsLit', 'signBox', 'inPuddle', 'RAIN', 'LANES', 'CAR_FIRST', 'WORLD_H', 'FAR_PAVE', 'KERB_Y0', 'SHOP_Y'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  for (const d of [d1, d2]) { const p = d.puddles[0]; S.poke(d, p[0], p[1]); S.sendCar(d); }
  run(S, d1, 20); run(S, d2, 20);
  const snap = (d) => [d.cars, d.peds, d.signs, d.windows.map((w) => [w.lit, w.level]), d.drops.slice(0, 50), d.rings, d.spray, d.wind, d.haze];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different nights');
  for (const a of [0.45, 0.8, 1.3]) {   // narrow views (a phone held upright): every shop still gets a sign that fits
    const n = S.makeSim(a, 1);
    run(S, n, 2);
    assert.equal(new Set(n.signs.map((s) => s.text)).size, 8, `aspect ${a}: signs repeat or are missing`);
    for (const s of n.signs) if (!s.vert) assert.ok(s.px > 0 && 2 * S.signBox(s)[0] <= Math.max(2, n.L.W), `aspect ${a}: the ${s.text} sign is wider than the view`);
  }

  // 2. windows
  const w = S.makeSim(ASPECT, 1);
  assert.ok(w.windows.length > 60, `only ${w.windows.length} windows`);
  Object.assign(w.windows[0], { lit: false, level: 0, timer: 0.01 });
  run(S, w, 3);
  assert.equal(w.windows[0].lit, true, 'a window whose timer ran out did not switch on');
  assert.ok(w.windows[0].level > 0.99, `a switched-on window reached only ${w.windows[0].level.toFixed(3)} after 3 s`);
  const before = w.windows.map((x) => x.lit);
  run(S, w, 120);
  const flipped = w.windows.filter((x, i) => x.lit !== before[i]).length;
  assert.ok(flipped > 5, `only ${flipped} windows changed in two minutes`);
  for (const x of w.windows) assert.ok(x.level >= 0 && x.level <= 1, `window light ${x.level} outside 0..1`);

  // 3. signs: click switch and own stutter
  const g = S.makeSim(ASPECT, 1);
  g.nextFlick = 1e9;
  assert.equal(g.signs.length, 8);
  const shopWords = g.signs.filter((s) => !s.vert).map((s) => s.text);
  assert.equal(new Set(shopWords).size, shopWords.length, `two shops share a sign: ${shopWords}`);
  const sign = g.signs[2];
  assert.equal(S.poke(g, sign.x, sign.y), `the ${sign.text} sign switched off`);
  assert.equal(S.signsOn(g), 7);
  run(S, g, 2);
  assert.ok(sign.level < 0.05, `a switched-off sign still glows at ${sign.level.toFixed(3)}`);
  assert.equal(S.poke(g, sign.x, sign.y), `the ${sign.text} sign switched on`);
  run(S, g, 2);
  assert.ok(sign.level > 0.95, `a switched-on sign reached only ${sign.level.toFixed(3)}`);
  assert.equal(S.signsOn(g), 8);
  const vs = g.signs.find((s) => s.vert);
  assert.match(S.poke(g, vs.x, vs.y), /sign switched off$/, 'a click on a hanging sign did not switch it');
  S.poke(g, vs.x, vs.y);
  g.nextFlick = 0.001;
  let dip = 1;
  run(S, g, 0.1);
  const fk = g.signs.findIndex((x) => x.flick > 0);
  assert.ok(fk >= 0, 'no sign started to stutter when its time came');
  run(S, g, 2.5, (s) => { dip = Math.min(dip, s.signs[fk].level); });
  assert.ok(dip < 0.5, `the stuttering sign never dipped below 0.5 (lowest ${dip.toFixed(3)})`);
  g.nextFlick = 1e9;
  run(S, g, 1);
  for (const x of g.signs) assert.ok(x.level > 0.95, `a sign did not settle after stuttering (${x.level.toFixed(3)})`);

  // 4. a click on a puddle
  const p = S.makeSim(ASPECT, 1, 'drizzle');
  const [px, py] = p.puddles[1];
  assert.equal(S.poke(p, px, py), 'splash');
  assert.equal(p.bits.length, 28);
  assert.equal(p.rings.filter((x) => x.life === 1.6).length, 5);
  run(S, p, 3);
  assert.equal(p.bits.length, 0, 'splash droplets did not fall back');
  assert.equal(p.rings.filter((x) => x.life === 1.6).length, 0, 'the splash rings did not fade');
  let bare = null;
  for (let x = 1; x < p.Wu && !bare; x += 0.5) if (S.inPuddle(p, x, 14, 1.5) < 0) bare = x;
  const nBits = p.bits.length;
  assert.equal(S.poke(p, bare, 14), 'click a puddle or a neon sign');
  assert.equal(p.bits.length, nBits);

  // 5. rain on the ground
  const q = S.makeSim(ASPECT, 1, 'rain');
  let rainRings = 0, splashes = 0;
  const seen = new Set();
  run(S, q, 10, (s) => {
    for (const x of s.rings) if (!seen.has(x)) { seen.add(x); rainRings++; assert.ok(S.inPuddle(s, x.x, x.y, 0) >= 0, `a raindrop ring at ${x.x.toFixed(2)}, ${x.y.toFixed(2)} is not in a puddle`); }
    for (const x of s.splashes) if (!seen.has(x)) { seen.add(x); splashes++; }
  });
  assert.ok(rainRings > 50, `only ${rainRings} rings from the rain in 10 s`);
  assert.ok(splashes > 200, `only ${splashes} splashes from the rain in 10 s`);

  // 6. cars
  const c = S.makeSim(ASPECT, 1);
  assert.ok(c.laneT[0] >= S.CAR_FIRST[0] && c.laneT[0] <= S.CAR_FIRST[1], `first car due in ${c.laneT[0]} s`);
  const lastX = new Map();
  let spawned = 0, removed = 0, sprayed = 0;
  run(S, c, 90, (s) => {
    for (const car of s.cars) {
      if (!lastX.has(car)) { lastX.set(car, car.x); spawned++; continue; }
      assert.ok((car.x - lastX.get(car)) * car.dir > 0, 'a car went backwards');
      assert.equal(car.dir, S.LANES[car.lane][1], 'a car drove the wrong way for its lane');
      lastX.set(car, car.x);
    }
    for (const lane of [0, 1]) {
      const cs = s.cars.filter((x) => x.lane === lane).sort((a, b) => (a.x - b.x) * a.dir);
      for (let i = 1; i < cs.length; i++) {
        const back = cs[i - 1], front = cs[i];
        assert.ok((front.x - front.dir * front.len * front.s - back.x) * front.dir > 0, 'two cars in one lane overlap');
      }
    }
    removed = spawned - s.cars.length;
    sprayed = Math.max(sprayed, s.spray.length);
  });
  assert.ok(spawned >= 10, `only ${spawned} cars in 90 s`);
  assert.ok(removed >= 6, `only ${removed} cars left the street`);
  assert.ok(sprayed > 20, 'the wet road threw no spray');
  const e = S.makeSim(ASPECT, 1);
  e.laneT = [1e9, 1e9];
  assert.equal(S.sendCar(e), 'a car is coming from the left');
  assert.equal(S.sendCar(e), 'a car is coming from the right');
  run(S, e, 1);
  assert.deepEqual(e.cars.map((x) => x.lane).sort(), [0, 1], 'sendCar did not bring one car in each lane');

  // 7. rain modes and lightning
  const m = S.makeSim(ASPECT, 1);
  S.setRain(m, 'downpour');
  let flash = 0;
  run(S, m, 20, (s) => { flash = Math.max(flash, s.flash); });
  assert.ok(m.wind > 4, `downpour wind only ${m.wind.toFixed(2)}`);
  assert.ok(m.haze > 0.9, `downpour haze only ${m.haze.toFixed(2)}`);
  assert.ok(flash > 0.5, 'no lightning in 20 s of downpour');
  for (const d of m.drops) assert.ok(d.x >= -3 && d.x <= m.Wu + 3 && d.y >= 0 && d.y <= S.WORLD_H + 8, `a drop left the view at ${d.x}, ${d.y}`);
  const count = (sim) => { let n = 0; S.emitDynamic(sim, (x, y, r, gg, b, size, layer) => { if (layer === 4) n++; }); return n; };
  const heavy = count(m);
  S.setRain(m, 'drizzle');
  run(S, m, 3);
  assert.ok(heavy > 2 * count(m), 'a downpour drew no more rain than drizzle');
  let late = 0;
  run(S, m, 60, (s) => { if (s.t > 25) late = Math.max(late, s.flash); });
  assert.equal(late, 0, 'lightning in drizzle');
  S.setRain(m, 'hail');
  assert.equal(m.rain, 'drizzle', 'an unknown rain mode was accepted');

  // 8. walkers
  const k = S.makeSim(ASPECT, 1);
  const wrapped = new Set();
  run(S, k, 120, (s) => {
    for (const x of s.peds) {
      const lo = x.side === 0 ? 0 : S.FAR_PAVE, hi = x.side === 0 ? S.KERB_Y0 : S.SHOP_Y;
      assert.ok(x.y >= lo && x.y <= hi, `a walker left the pavement at y ${x.y}`);
      assert.ok(x.x >= -5 * x.s - 1 && x.x <= s.Wu + 5 * x.s + 1, `a walker wandered off to x ${x.x}`);
      if (Math.abs(x.x - (x.dir > 0 ? -5 * x.s : s.Wu + 5 * x.s)) < 1e-9) wrapped.add(x);
    }
  });
  assert.ok(wrapped.size >= 3, `only ${wrapped.size} walkers came back round`);

  // 9. drawing and status
  const max = layerMax();
  const s9 = S.makeSim(ASPECT, 1, 'downpour');
  S.sendCar(s9); S.sendCar(s9);
  S.poke(s9, s9.puddles[0][0], s9.puddles[0][1]);
  s9.boltT = 0.5;
  run(S, s9, 1);
  assert.ok(s9.bolt, 'no bolt to draw');
  const stat = [0, 0, 0, 0, 0, 0], dyn = [0, 0, 0, 0, 0, 0];
  const ok = (x, y, r, gg, b, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + gg + b + size), 'a point is not finite');
  S.emitStatic(s9, (x, y, r, gg, b, size, layer) => { stat[layer]++; ok(x, y, r, gg, b, size); });
  S.emitDynamic(s9, (x, y, r, gg, b, size, layer) => { dyn[layer]++; ok(x, y, r, gg, b, size); });
  assert.ok(stat[1] > 200 && stat[3] > 500, `static layers drew too little: ${stat}`);
  assert.ok(dyn[0] > 2000 && dyn[2] > 1000 && dyn[4] > 8000 && dyn[5] > 20, `moving layers drew too little: ${dyn}`);
  for (let i = 0; i < 6; i++) {
    assert.ok(stat[i] + dyn[i] <= max[i], `layer ${i} needs ${stat[i] + dyn[i]} points but LAYER_MAX holds ${max[i]}`);
  }
  const s10 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s10), /^rainy city · rain · signs 8\/8 lit · windows \d+\/\d+ lit · 0 cars · next car in \d+ s$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, windows, sign switch and stutter, puddle splash, rain rings and splashes, cars, rain modes and lightning, walkers, drawing and status');
}
