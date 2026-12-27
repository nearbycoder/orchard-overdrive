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
  const sprint = s.difficulty === 2 && s.trial === 3;
  if (slowing && !sprint) {
    if (s.speed > hazard.value - 3) keys |= I.BRAKE;
    else if (s.throttle) keys |= I.POWER;
  } else if (!s.throttle) keys |= I.POWER;
  if (rain && Math.abs(rain.x - x) <= 6 && !s.hose) keys |= I.HOSE;
  if (s.stage===5 && s.water>1 && !s.hose && !rain && !plot) keys |= I.HOSE;
  if (plot && !omit && Math.abs(plot.x - x) < 8 && (!plot.value || s.speed <= plot.value)) keys |= I.HOSE;
  const safeBoost = sprint || s.stage===4 && !slowing || (!danger && !plot);
  if (s.charge === 100 && !s.boost && safeBoost && s.trial!==2 && (s.stage!==7 || s.difficulty===2)) keys |= I.BOOST;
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
const wallet = () => {
  for (let i=6; i<10; i++) {
    const bank=train.state.bank;
    if (train.buy(i)) {
      assert.equal(train.state.bank,bank-train.price(i));
      assert(!train.buy(i));
    }
  }
};
wallet();
for (const seed of [1,2,37,268,941,3999,6444,9999]) {
  assert(train.start(8,seed));
  const first = JSON.stringify(train.posts);
  train.retry();
  assert.equal(JSON.stringify(train.posts),first);
  leg(train,seed % 16);
  assert.equal(train.state.status,MODE.ARRIVE);
  assert(train.state.best_ticks > 0);
  train.shed();
  wallet();
}
assert.equal(train.state.kit,1023);
assert.equal(train.state.gardens,8);
assert.equal(train.state.cars,5);

// Replays cannot add more gardens or cars. A brass punch pays just once.
for (const [i,lane] of [1,2,2,7,2,3,2,0].entries()) {
  assert(train.start(i));
  const first = !(train.state.stamps & (16<<i));
  leg(train,lane);
  const s=train.state;
  const summary=[i,s.status,s.tick,s.hits,s.caught,s.close,s.perfect,s.charge,s.fruit,s.boosts,s.planted];
  console.log('Replay',summary.join(' '));
  assert.equal(s.status,MODE.ARRIVE);
  assert.equal(s.awarded,first?1:2,'Punch leg '+(i+1));
  assert.equal(s.gardens,8);
  assert.equal(s.cars,5);
  train.shed();
}
assert.equal(train.state.stamps >> 4,255);
assert.equal(train.state.medals & 255,255);

const best=train.state.best_ticks;
for(let i=10;i<14;i++) {
  assert(!train.available(i));
  assert(!train.buy(i));
}
for (const [trial,seed] of [0,4815,1604,7139,9229].entries()) {
  if (!trial) continue;
  assert(train.service(trial));
  assert.equal(train.state.seed,seed);
  const lane=train.forks.reduce((n,p)=>n+(p.value===3?1<<(p.lane-1):0),0);
  for (let attempt=0; attempt<2; attempt++) {
    const m=leg(train,lane);
    const s=train.state;
    assert.equal(s.status,MODE.ARRIVE);
    assert.equal(s.trial,trial);
    assert.equal(s.awarded,attempt+1);
    assert.equal(s.best_ticks,best);
    if (attempt===0) {
      console.log('Special',trial,seed,(s.tick/60).toFixed(2),'s, minimum lead',Math.floor(m.slowest));
      const prize=s.prize;
      train.retry();
      assert.equal(s.prize,0);
      train.firstPrize=prize;
    } else assert.equal(s.prize,train.firstPrize-20);
  }
  train.shed();
  const part=trial+9;
  const bank=train.state.bank;
  assert(train.available(part));
  assert(train.buy(part));
  assert.equal(train.state.bank,bank-train.price(part));
  assert(!train.buy(part));
}
assert.equal(train.state.stamps,4095);
assert.equal(train.state.kit,16383);
const outfit=(list)=>{
  for(let i=0;i<5;i++) {
    let j=i;
    while(j<5&&train.car(j)!==list[i])j++;
    if(j!==i)assert(train.swap(j,i));
  }
};
for(const [order,active] of [
  [[1,2,5,4,3],13], [[4,1,3,2,5],3], [[2,1,3,5,4],0],
]){
  outfit(order);
  assert.equal(train.fittings>>10,active);
  assert(train.start(8,4732));
  const metrics=leg(train,6);
  assert.equal(train.state.status,MODE.ARRIVE);
  console.log('Fittings',order.join(''),'lead',Math.floor(metrics.slowest),'fruit',train.state.fruit);
  train.shed();
}

// Check every address on the express timetable. Do the two arms have
// enough room to rejoin before the next junction, with a rain catch each?
const signatures=new Set();
for(let seed=1;seed<=9999;seed++) {
  assert(train.start(8,seed));
  const posts=train.posts;
  assert.equal(posts.length,28);
  assert.equal(train.forks.length,4);
  let last=-1;
  for(const p of posts) {
    assert(p.x>=last && p.x<train.length);
    last=p.x;
  }
  for(const f of train.forks) {
    for(const lane of [f.lane,-f.lane]) {
      const arm=posts.filter(p=>p.lane===lane&&p.kind!==K.FORK);
      assert.equal(arm.length,2);
      assert(arm.every(p=>p.x>f.x && p.x<f.x+240));
      assert.equal(arm.filter(p=>p.kind===K.RAIN).length,1);
    }
  }
  signatures.add(posts.map(p=>p.kind+':'+p.value).join(','));
  train.shed();
}
console.log('Chart checks on 9999 seeds:',signatures.size,'speed and route combinations');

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

// Distinguish being overtaken from breaking the glass. Both losses have a
// retry, with no free deliveries or repeated harvest charged to the account.
const stalled=new Train(bytes);
assert(stalled.start(0));
while(stalled.state.status===MODE.DRIVE&&stalled.state.tick<6000) stalled.step(I.BRAKE);
assert.equal(stalled.state.status,MODE.DUST);
stalled.retry();
assert.equal(stalled.state.tick,0);
assert.equal(stalled.state.bank,0);
for(let i=0;i<2;i++) {
  if(i) assert(stalled.start(i));
  stalled.step(I.POWER);
  while(stalled.state.status===MODE.DRIVE&&stalled.state.tick<6000) stalled.step(0);
  assert.equal(stalled.state.status,i?MODE.BROKEN:MODE.ARRIVE);
  if(!i) stalled.shed();
}
const balance=stalled.state.bank;
stalled.retry();
assert.equal(stalled.state.bank,balance);
assert.equal(stalled.state.finished,1);
assert.equal(stalled.state.hull,4);

// Even the fastest storm and special tickets have a route from a fresh
// profile. On Dust Devil, choose ramps and boost through the speed boards.
const red=new Train(bytes);
red.help(2,0);
for (const [i,lane] of [1,2,2,7,2,3,2,0].entries()) {
  assert(red.start(i));
  const m=leg(red,lane);
  assert.equal(red.state.status,MODE.ARRIVE,'Redline approach '+(i+1));
  assert.equal(red.state.hits,0);
  if(i===7) console.log('Redline finale minimum lead',Math.floor(m.slowest),'metres');
  red.shed();
  for(const part of [0,1,2,3,5,6,4,7,8,9]) red.buy(part);
}
assert.equal(red.state.gardens,8);
for(let trial=1;trial<=4;trial++) {
  assert(red.service(trial));
  const lane=red.forks.reduce((n,p)=>n+(p.value===3?1<<(p.lane-1):0),0);
  leg(red,lane);
  assert.equal(red.state.status,MODE.ARRIVE,'Redline service '+trial);
  assert.equal(red.state.awarded,1);
  red.shed();
}
assert.equal(red.state.stamps&15,15);
console.log('Storm and damage retries, Redline campaign and all four Redline services passed.');
console.log('Eight legs, eight punches, all upgrades, express seeds, four specials and four fittings, delivery loop, saves and guided runs passed.');
