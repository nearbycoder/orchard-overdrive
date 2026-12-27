// Distance and time always come from Blood. For the progress rail we keep the
// tick at each 30 m post, then interpolate between posts of the best run.
// Only a short list of runs needs a marker. Times remain for every course.
const STEP=30, POSTS=74, HISTORY=32;
const validTime=n=>Number.isInteger(n)&&n>0&&n<1000000;
const validName=k=>/^(?:[1-9]\d{0,3}|s[1-4])$/.test(k);
const key=s=>s.trial?'s'+s.trial:String(s.seed);
const validTrace=a=>Array.isArray(a)&&a.length<=POSTS&&a.every((t,i)=>validTime(t)&&(!i||t>a[i-1]));

export class Pace {
  constructor() { this.read(); }
  read(data={}) {
    this.times={};
    this.traces=new Map();
    this.pending=null;
    this.target=null;
    this.previous=0;
    this.name='';
    this.last=null;
    for(const [k,t] of Object.entries(data.records||{})) {
      if(validName(k)&&validTime(t)) this.times[k]=t;
    }
    const traces=data.pace?.traces;
    if(Array.isArray(traces)) for(const run of traces.slice(-HISTORY)) {
      if(typeof run?.name==='string' && validName(run.name) && validTrace(run.times) &&
        run.times.length===POSTS && run.times.at(-1)===this.times[run.name]) {
        this.traces.set(run.name,run.times);
      }
    }
    const pending=data.pace?.pending;
    if(validName(pending?.name) && validTrace(pending?.times)) this.pending=pending;
    const last=data.pace?.last;
    if(validName(last?.name) && validTime(last?.tick) && (last?.before===0||validTime(last?.before))) this.last=last;
  }
  get snapshot() {
    return {
      records:this.times,
      pace:{
        traces:Array.from(this.traces,([name,times])=>({name,times})),
        pending:this.pending, last:this.last,
      },
    };
  }
  begin(t,resuming) {
    const s=t.state;
    this.last=null;
    if(s.stage!==8) {
      this.pending=null;
      this.target=null;
      this.previous=0;
      return;
    }
    this.name=key(s);
    this.previous=this.times[this.name]||0;
    this.target=this.traces.get(this.name);
    // A pre-marker save can still set a time. Never invent earlier splits.
    const count=Math.floor(t.x/STEP);
    if(!resuming || !count) this.pending={name:this.name,times:[]};
    else if(this.pending?.name!==this.name || this.pending.times.length!==count ||
            this.pending.times.at(-1)>s.tick) this.pending=null;
  }
  sample(t) {
    const a=this.pending?.times;
    if(a&&a.length<POSTS&&t.x>=(a.length+1)*STEP) a.push(t.state.tick);
  }
  finish(t) {
    const tick=t.state.tick;
    this.last={name:this.name,tick,before:this.previous};
    if(!this.previous || tick<this.previous) {
      this.times[this.name]=tick;
      this.traces.delete(this.name);
      const a=this.pending?.times;
      if(a?.length===POSTS && a.at(-1)===tick) this.traces.set(this.name,a);
      if(this.traces.size>HISTORY) this.traces.delete(this.traces.keys().next().value);
    }
    this.pending=null;
  }
  // Compare the two trains at the same distance, and show the old train's
  // actual progress at the current tick. A negative split is ahead.
  compare(t) {
    const a=this.target;
    if(!a) return null;
    const tick=t.state.tick;
    const distance=Math.max(0,Math.min(POSTS,t.x/STEP));
    const i=Math.min(POSTS-1,Math.floor(distance));
    const left=i?a[i-1]:0;
    const delta=tick-Math.round(left+(a[i]-left)*(distance-i));
    const j=a.findIndex(n=>n>tick);
    const start=j>0?a[j-1]:0;
    const fraction=j<0?1:(j+(tick-start)/(a[j]-start))/POSTS;
    return {fraction,delta,ready:distance>=1};
  }
}
