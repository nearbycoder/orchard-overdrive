const KEY='nearbycoder.orchard-overdrive.v4';
const defaults=()=>({
  master:85, music:75, effects:78, crew:96, muted:false, captions:true,
  reduced:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  performance:'auto', hints:true, livery:'Coral',
});

function options(obj={}) {
  const next=defaults();
  for(const [key,initial] of Object.entries(next)) {
    const x=obj?.[key];
    if(typeof x!==typeof initial) continue;
    if(typeof initial==='boolean') next[key]=x;
    if(typeof initial==='number' && Number.isInteger(x) && x>=0 && x<=100) next[key]=x;
    if(key==='performance' && ['auto','full','low'].includes(x)) next[key]=x;
    if(key==='livery' && ['Coral','Sunbird','Bluebell'].includes(x)) next[key]=x;
  }
  return next;
}

export class Logbook {
  constructor(train) {
    this.t=train;
    this.prefs=defaults();
    this.available=true;
    this.recovered=false;
    this.started=false;
    this.records={};
    this.outro=false;
    this.sunbird=false;
    try {
      const store=window.localStorage;
      const primary=store.getItem(KEY);
      let loaded=primary && this.read(primary);
      if(!loaded && primary) {
        const backup=store.getItem(KEY+'.last');
        if(backup) loaded=this.read(backup);
        this.recovered=!!loaded;
      }
      store.setItem(KEY+'.check','1');
      store.removeItem(KEY+'.check');
    } catch { this.available=false; }
  }
  read(text) {
    try {
      const data=JSON.parse(text);
      if(data?.version!==4 || !this.t.restore(data.engine)) return false;
      this.prefs=options(data.options);
      this.sunbird=data.sunbird===true;
      if(!this.liveries.includes(this.prefs.livery)) this.prefs.livery='Coral';
      this.started=!!data.started;
      this.outro=!!data.outro;
      this.records={};
      for(const [k,v] of Object.entries(data.records||{}).slice(-128)) {
        if(/^\d{1,4}$/.test(k) && Number.isInteger(v) && v>0 && v<1000000) this.records[k]=v;
      }
      return true;
    } catch { return false; }
  }
  get liveries() {
    const choices=['Coral'];
    if(this.sunbird)choices.push('Sunbird');
    if((this.t.state.stamps>>4)===255)choices.push('Bluebell');
    return choices;
  }
  best(seed,ticks) {
    if(!this.records[seed]||ticks<this.records[seed]) this.records[seed]=ticks;
  }
  save(checkpoint=false) {
    if(!this.available) return;
    try {
      const data=JSON.stringify({
        version:4, engine:this.t.snapshot(), options:this.prefs, started:this.started,
        records:this.records, outro:this.outro, sunbird:this.sunbird,
      });
      localStorage.setItem(KEY,data);
      if(checkpoint) localStorage.setItem(KEY+'.last',data);
      this.recovered=false;
    } catch { this.available=false; }
  }
  reset() {
    this.t.reset();
    this.prefs.livery='Coral';
    this.sunbird=false;
    this.records={};
    this.started=false;
    this.outro=false;
    this.save(true);
  }
}
