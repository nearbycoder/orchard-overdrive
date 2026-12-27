// Self-hosted recordings only. Captions use the same cue sheet even if
// Web Audio is unavailable, the context is blocked or volume is zero.
const source = name => new URL('../assets/audio/' + name, import.meta.url);
const clamp = (n,lo=0,hi=1) => Math.min(hi, Math.max(lo,n));

export class SoundDeck {
  constructor(sheet, caption) {
    this.sheet=sheet;
    this.caption=caption;
    this.buffers=new Map();
    this.loads=new Map();
    this.loops=new Map();
    this.gains={};
    this.active=false;
    this.paused=false;

    this.queue=[];
    this.speech=0;
    this.scene='title';
    this.current='';
    this.nextCrew=0;
    this.generation=0;
    this.crewWait=0;
  }
  static async load(caption) {
    const res=await fetch(source('clips.json'));
    if(!res.ok) throw new Error('The crew cue sheet could not be loaded.');
    return new SoundDeck(await res.json(),caption);
  }
  unlock() {
    try {
      if(!this.ctx) {
        const Audio=window.AudioContext || window.webkitAudioContext;
        if(!Audio) return;
        const ctx=this.ctx=new Audio({latencyHint:'interactive'});
        const master=this.gains.master=ctx.createGain();
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-5;limiter.knee.value=6;limiter.ratio.value=8;
        limiter.attack.value=.005;limiter.release.value=.2;
        master.connect(limiter).connect(ctx.destination);
        for(const key of ['music','effects','crew']) {
          const g=this.gains[key]=ctx.createGain();
          g.connect(master);
        }
        this.active=true;
        this.mix(this.prefs);
        this.load('foley');this.load('crew');
        this.ambience();
      }
      if(!this.paused && this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    } catch { this.active=false; }
  }
  async load(name) {
    if(!this.active) return;
    if(this.buffers.has(name)) return this.buffers.get(name);
    if(this.loads.has(name)) return this.loads.get(name);
    const task=(async()=>{
      try {
        const res=await fetch(source(name+'.mp3'));
        if(!res.ok) return;
        const buffer=await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(name,buffer);
        return buffer;
      } catch { return null; }
      finally { this.loads.delete(name); }
    })();
    this.loads.set(name,task);
    return task;
  }
  fade(parameter,target,time=.08) {
    parameter.setTargetAtTime(target,this.ctx.currentTime,time);
  }
  mix(prefs) {
    this.prefs=prefs;
    if(!this.active) return;
    for(const key of ['master','music','effects','crew']) {
      this.fade(this.gains[key].gain,key==='master'&&prefs.muted ? 0 : (prefs[key]/100)**1.4,.04);
    }
  }
  togglePause(paused) {
    this.paused=paused;
    if(!this.active) return;
    if(paused) this.ctx.suspend().catch(()=>{});
    else this.ctx.resume().catch(()=>{});
  }
  goto(scene,stage=0) {
    // Let an arrival conversation continue while the player fits the car.
    if(scene==='shed' && this.scene==='shed') return;
    this.generation++;
    this.crewWait=0;
    this.scene=scene;
    this.stage=stage;
    this.queue.length=0;
    this.speech=0;
    this.nextCrew=0;
    this.caption(null);
    if(this.voice) { try { this.voice.stop(); } catch {} this.voice=null; }
    this.ambience();
  }
  ambience() {
    if(!this.active) return;
    const driving=this.scene==='drive';
    const song=driving ? (this.stage<4?'sunrun':'homebound') : this.scene==='title'?'':'yard';
    const wanted=this.wanted=driving?[song,'rails','wind']:song?[song]:[];
    for(const [name,loop] of this.loops.entries()) {
      if(!wanted.includes(name)) {
        this.fade(loop.gain.gain,0,.098);
        loop.src.stop(this.ctx.currentTime+.68);
        this.loops.delete(name);
        if(!['wind','rails'].includes(name)) this.buffers.delete(name);
      }
    }
    this.current=song;
    for(const name of wanted) {
      if(this.loops.has(name)) continue;
      this.load(name).then(buffer=>{
        if(!buffer || !this.wanted.includes(name) || this.loops.has(name)) return;
        const gain=this.ctx.createGain();
        const src=this.ctx.createBufferSource();
        src.buffer=buffer;src.loop=true;
        src.connect(gain).connect(this.gains[name===this.current?'music':'effects']);
        gain.gain.value=.001;
        this.fade(gain.gain,name===this.current?.85:.26,.25);
        this.loops.set(name,{src,gain});
        src.start();
      });
    }
  }
  effect(key,vol=1,pitch=1) {
    if(!this.active || this.paused || this.prefs.muted) return;
    // On the very first input the browser has only just created the mixer.
    // Allow the departure whistle to load, but never play stale collisions.
    if(key==='whistle'&&!this.buffers.has('foley')) {
      const trip=this.generation,start=this.ctx.currentTime;
      this.load('foley').then(buffer=>{
        if(buffer&&trip===this.generation&&!this.paused&&!this.prefs.muted&&
           this.ctx.currentTime-start<1.5) this.play('foley',key,vol,pitch);
      });
    } else this.play('foley',key,vol,pitch);
  }
  play(bank,key,vol,pitch=1) {
    const buffer=this.buffers.get(bank);
    if(!buffer || !this.sheet[key] || !this.active || this.ctx.state!=='running') return;
    const [start,dur]=this.sheet[key];
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();
    s.buffer=buffer;s.playbackRate.value=pitch;
    g.gain.value=vol;
    s.connect(g).connect(this.gains[bank==='crew'?'crew':'effects']);
    s.start(0,start,dur);
    s.onended=()=>{s.disconnect();g.disconnect();};
    return s;
  }
  say(...keys) {
    this.queue.push(...keys.filter(k=>this.sheet[k]));
  }
  quip(key) {
    if(this.speech<=0 && !this.queue.length && this.nextCrew<=0) this.say(key);
  }
  update(dt,state,lead) {
    this.nextCrew=Math.max(0,this.nextCrew-dt);
    if(this.speech>0) {
      this.speech-=dt;
      if(this.speech<=0) this.caption(null);
    }
    // Start the first line and its caption together with the complete first
    // syllable. A slow or blocked download must not hold up the game.
    const waiting=this.active && !this.prefs.muted && this.prefs.crew>0 &&
      this.loads.has('crew') && this.crewWait<1.5;
    if(this.queue.length && this.speech<=0 && waiting) this.crewWait+=dt;
    else if(this.queue.length && this.speech<=0) {
      const key=this.queue.shift(), [,duration,who,line]=this.sheet[key];
      this.speech=duration+.16;
      this.nextCrew=duration+3.6;
      this.caption({who,line});
      if(this.active && this.buffers.has('crew')) this.voice=this.play('crew',key,1);
    }
    if(!this.active || this.paused) return;
    const music=this.loops.get(this.current);
    const duck=this.speech>0 && this.prefs.crew>0;
    if(music) this.fade(music.gain.gain,duck?.34:.88,duck?.055:.34);
    const rails=this.loops.get('rails');
    if(rails) {
      this.fade(rails.src.playbackRate,.55+state.speed*.0051,.1);
      this.fade(rails.gain.gain,(duck?.25:.54)*clamp(state.speed/105,.36,1.18),.075);
    }
    const wind=this.loops.get('wind');
    if(wind) this.fade(wind.gain.gain,(duck?.41:1)*clamp(.22+(110-lead)/130+Math.abs(state.wind)*.006,.17,1.34),.14);
  }
}
