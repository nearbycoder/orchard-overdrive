// Uses only the same start, drive and garage calls as the browser.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Train, INPUT as I, MODE, K, SIG } from '../docs/play/train.mjs';

const bytes = readFileSync(new URL('../docs/play/game.wasm',import.meta.url));
const mod = new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(mod), []);
const train = new Train(bytes);
assert.equal(train.state.schema, 4);
assert(!train.restore([]));
assert(!train.restore(train.snapshot().map(() => 0)));
assert(!train.start(8));
assert.equal(train.state.cars, 1);

function drive(t, lane, omit = false) {
  const s = t.state;
  const { danger, rain, plot, points } = t.ahead();
  const x = t.x;
  let keys = 0;
  if (points && points.x - x < 143 && t.high(points.lane) !== !!((lane >> (points.lane - 1)) & 1)) keys |= I.SWITCH;
  const hazard = plot?.value && (!danger || plot.x < danger.x) ? plot : danger;
  const slowing = hazard && hazard.kind !== K.JUMP && hazard.x - x < (hazard.kind === K.PLANT ? 68 : 49);
  if (slowing) {
    if (s.speed > hazard.value - 3) keys |= I.BRAKE;
    else if (s.throttle) keys |= I.POWER;
  } else if (!s.throttle) keys |= I.POWER;
  if (rain && Math.abs(rain.x - x) <= 6 && !s.hose) keys |= I.HOSE;
  if (plot && !omit && Math.abs(plot.x - x) < 8 && (!plot.value || s.speed <= plot.value)) keys |= I.HOSE;
  if (s.charge === 100 && !s.boost && !danger && !plot) keys |= I.BOOST;
  return keys;
}

function leg(t, lane, omit = false) {
  let count = 0, shadow = null;
  const kinds = new Set();
  let slowest = Infinity;
  while (t.state.status === MODE.DRIVE && t.state.tick < 9000) {
    const keys = drive(t, lane, omit);
    t.step(keys);
    slowest = Math.min(slowest,t.lead);
    if (t.state.signal & SIG.HIT) kinds.add(t.posts[t.state.served].kind);
    if (shadow) {
      shadow.step(keys);
      if (count % 60 === 0) assert.deepEqual(shadow.snapshot(), t.snapshot());
    }
    if (count === 700) {
      shadow = new Train(bytes);
      assert(shadow.restore(JSON.parse(JSON.stringify(t.snapshot()))));
    }
    count++;
  }
  assert(count < 9000);
  if (shadow) assert.deepEqual(shadow.snapshot(),t.snapshot());
  assert(new Train(bytes).restore(t.snapshot()));
  return { slowest, kinds };
}

const row = [];
for (let i = 0; i < 8; i++) {
  assert(train.start(i));
  if (i === 4) {
    leg(train, i + 1, true);
    assert.equal(train.state.status,MODE.LOOP);
    const seen = train.state.caught;
    train.approach();
    assert.equal(train.state.caught,seen);
    assert.equal(train.state.status,MODE.DRIVE);
  }
  const metrics = leg(train, i + 1);
  const s = train.state;
  row.push([i+1,(s.tick / 60).toFixed(2),s.hits,s.caught,s.planted,s.prize,Math.round(metrics.slowest),s.status]);
  assert.equal(s.status, MODE.ARRIVE, JSON.stringify(row));
  assert.equal(s.finished,i + 1);
  assert.equal(s.cars,Math.min(i+2,5));
  assert(!train.buy(0));
  const collected = s.bank;
  train.shed();
  if (!i) {
    assert(train.buy(0));
    assert.equal(s.bank,collected-6);
    assert(!train.buy(0));
    assert(train.swap(0,1));
    assert.equal(train.car(0),2);
  } else {
    for (const part of [1,3,4,2,5]) train.buy(part);
    if (i === 3) assert(train.swap(3,4));
  }
}
console.table(row.map(([leg,seconds,hits,rain,plant,fruit,minLead]) => ({leg,seconds,hits,rain,plant,fruit,minLead})));
assert.equal(train.state.finished,8);
assert.equal(train.state.gardens,8);
assert.equal(train.state.kit,63);
for (const seed of [1,2,37,268,941,3999,6444,9999]) {
  assert(train.start(8,seed));
  const first = JSON.stringify(train.posts);
  train.retry();
  assert.equal(JSON.stringify(train.posts),first);
  leg(train,seed % 16);
  assert.equal(train.state.status,MODE.ARRIVE);
  assert(train.state.best_ticks > 0);
  train.shed();
}

const guided = new Train(bytes);
guided.help(0,4);
for (let i=0; i<8; i++) {
  assert(guided.start(i));
  while (guided.state.status === 1 && guided.state.tick < 9000) guided.step(0);
  assert.equal(guided.state.status,2,'Guided route ' + (i+1));
  assert.equal(guided.state.hits,0,'Guided braking ' + (i+1));
  guided.shed();
}
assert.equal(guided.state.gardens,8);
console.log('Eight legs, delivery loop, saves, six upgrades, eight express seeds and guided runs passed.');
