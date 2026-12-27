// Test the pace display independently of train handling. The Chromium
// campaign test checks that the real finish ticks survive the same format.
import assert from 'node:assert/strict';
import { Pace } from '../docs/play/pace.mjs';

const train={state:{seed:1706,trial:0,stage:8,tick:0},x:0};
const s=train.state;
const restore=record=>{
  const pace=new Pace();
  pace.read(JSON.parse(JSON.stringify(record)));
  return pace;
};
function run(pace,step,compare=undefined,from=0) {
  s.tick=from*step;
  train.x=from*30;
  pace.begin(train,!!from);
  for(let post=from+1; post<=74; post++) {
    s.tick=post*step;
    train.x=post*30;
    pace.sample(train);
    if(compare!==undefined) {
      const gap=pace.compare(train);
      assert.equal(gap.delta,(step-compare)*post);
      assert.equal(gap.ready,true);
      assert(Math.abs(gap.fraction-Math.min(1,s.tick/(compare*74)))<1e-8);
    } else assert.equal(pace.compare(train),null);
    if(post===18) {
      pace=restore(pace.snapshot);
      pace.begin(train,true);
    }
  }
  pace.finish(train);
  return restore(pace.snapshot);
}

let pace=run(new Pace(),52);
assert.equal(pace.times[1706],52*74);
assert.equal(pace.traces.size,1);
pace=run(pace,58,52);
assert.equal(pace.times[1706],52*74);
assert.equal(pace.last.before,52*74);
pace=run(pace,49,52);
assert.equal(pace.times[1706],49*74);
pace=run(pace,49,49);
assert.equal(pace.times[1706],49*74);

// A special using the same seed has its own reference.
s.trial=1;
pace=run(pace,54);
assert.equal(pace.times.s1,54*74);
assert.equal(pace.times[1706],49*74);
s.trial=0;
train.x=450; s.tick=717;
pace.begin(train,true);
assert.equal(pace.pending,null);
pace=run(pace,48,49,15);
assert.equal(pace.times[1706],48*74);
assert.equal(pace.traces.has('1706'),false);
pace=restore({records:{1706:3000,0:22,10000:1,x:'wrong'},
    pace:{traces:[null,3,{name:'1706',times:[2,3,1]}],pending:{name:'1706',times:[20,1]}}});
assert.deepEqual(pace.times,{1706:3000});
assert.equal(pace.pending,null);
assert.equal(pace.traces.size,0);
const old=restore({records:{'1':3900,'15':3553}});
assert.equal(old.times[1],3900);
assert.equal(old.times[15],3553);
for(let seed=1;seed<41;seed++) {
  s.seed=seed;
  pace=run(pace,45);
}
assert.equal(pace.traces.size,32);
assert.equal(pace.times[1],45*74);
assert.equal(pace.traces.has('1'),false);
assert.equal(pace.traces.has('40'),true);
pace.read();
assert.equal(pace.traces.size,0);
assert.deepEqual(pace.times,{});
console.log('Pace marker, faster/slower repeats, reloads, legacy saves and trace retention passed.');
