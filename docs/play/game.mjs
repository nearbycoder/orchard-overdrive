import { Train, MODE, SIG, INPUT } from './train.mjs';
import { Scene } from './scene.mjs';
import { loadArt } from './paint.mjs';
import { SoundDeck } from './audio.mjs';
import { Cab } from './cab.mjs';
import { Driver } from './input.mjs';
import { Menu } from './menu.mjs';
import { Logbook } from './storage.mjs';
import { STOPS, PARTS, TRIALS } from './handbook.mjs';

const byId = id => document.getElementById(id);
const FPS = 60;
const frame = 1 / FPS;

const clip = (val,a,b) => Math.max(a,Math.min(b,val));

function caption(data) {
  const el=byId('caption');
  const dock=byId('crew-dock');
  if(!data) {
    el.hidden=true; el.replaceChildren();
    if(dock)dock.hidden=true;
    return;
  }
  const tag=document.createElement('b');
  tag.textContent=data.who;
  el.className=data.who.toLowerCase();
  el.replaceChildren(tag,document.createTextNode(data.line));
  el.hidden=false;
  if(dock) { dock.hidden=false;dock.innerHTML=el.innerHTML; }
}

class Game {
  constructor(train,art,sound) {
    this.t=train;
    this.book=new Logbook(train);
    this.prefs=this.book.prefs;
    this.sound=sound;
    this.sound.mix(this.prefs);
    this.scene=new Scene(byId('view'),art);
    this.scene.options(this.prefs);
    this.screen=byId('screen');
    this.cab=new Cab(byId('cab'),this.book.pace);
    this.menu=new Menu(this);
    this.mode='boot';
    this.driver=new Driver(this);
    this.history=[];
    this.time=0;this.lag=0;this.renderTime=0;
    this.wait=0;
    this.slow=0;
    this.dormant=false;
    const parameters=new URL(location.href).searchParams;
    if(parameters.get('ticket')==='sunbird') {
      this.book.sunbird=true;
      this.prefs.livery='Sunbird';
      this.book.save();
      const clean=new URL(location.href);
      clean.searchParams.delete('ticket');
      try { history.replaceState(null,'',clean); } catch {}
    }
    const seed=parameters.get('seed');
    this.requestSeed=/^[0-9]{1,4}$/.test(seed) && Number(seed)>0?Number(seed):0;
    this.menu.seed=this.requestSeed || this.t.state.seed;
    this.bind();
    this.apply();
    this.display('title');
    this.tick=this.tick.bind(this);
    requestAnimationFrame(this.tick);
  }

  bind() {
    document.addEventListener('click',e=>{
      const btn=e.target.closest('[data-action]');
      if(!btn || btn.disabled)return;
      this.sound.unlock();
      this.action(btn.dataset.action);
    });
    this.screen.addEventListener('input',e=>{
      const level=e.target.dataset.level;
      if(!level)return;
      this.prefs[level]=Number(e.target.value);
      e.target.nextElementSibling.textContent=e.target.value;
      this.sound.mix(this.prefs);this.book.save();
    });
    this.screen.addEventListener('change',e=>{
      if(e.target.dataset.level==='crew') this.sound.quip('cloud');
      else this.sound.effect('stamp',.7);
    });
    this.observer=new ResizeObserver(()=>{
      this.scene.fit();
      if(this.mode!=='title'&&this.t.state.status!==0) this.scene.render(this.t,0);
    });
    this.observer.observe(this.scene.canvas);
  }
  apply() {
    document.body.dataset.reduced=String(this.prefs.reduced);
    this.sound.mix(this.prefs);
    this.scene.options(this.prefs);
    this.cab.mute(this.prefs);
    if(!this.prefs.captions) caption(null);
    this.nextDraw=0;
    this.slow=0;
  }
  notify(message) {
    const el=byId('notice');
    el.textContent=message;
    el.hidden=false;
    clearTimeout(this.noticeTimer);
    this.noticeTimer=setTimeout(()=>{el.hidden=true;},2050);
  }
  display(mode,focus='') {
    this.driver.clear();
    this.mode=mode;
    document.body.dataset.mode=mode;
    const drive=mode==='drive';
    this.cab.root.hidden=!drive;
    this.screen.hidden=drive;
    const poster=!drive && mode!=='bloom' && (mode==='title'||this.t.state.status===0);
    byId('poster').hidden=!poster;
    byId('notice').hidden=true;
    byId('count').hidden=true;
    this.lag=0;
    this.renderTime=0;
    if(!drive) this.menu.draw(mode,focus);
    else {
      this.screen.replaceChildren();
      this.cab.setup(this.t,this.prefs);
      document.activeElement?.blur?.();
    }
    if(!poster) this.scene.render(this.t,0);
  }
  nested(id) {
    this.history.push(this.mode);
    this.display(id);
  }
  back() {
    switch(this.mode) {
      case 'drive':this.pause();break;
      case 'pause':this.resume();break;
      case 'keypad':this.display(this.history.pop()||'shed','number');break;
      case 'settings':case 'guide':case 'reset':case 'abandon':
        this.display(this.history.pop()||'title');break;
      case 'shed':this.home();break;
      case 'arrival':this.action(this.t.state.stage===7?'bloom':'shed');break;
      case 'bloom':this.action('credits');break;
      case 'ending':this.action('express');break;
      case 'loss':case 'miss':this.toShed();break;
    }
  }
  home() {
    this.history=[];
    this.book.save(true);
    this.sound.goto('title');
    this.sound.togglePause(false);
    this.display('title');
  }
  continue() {
    const t=this.t,s=t.state;
    this.history=[];
    if(this.requestSeed && s.finished===8 && s.status!==1) {
      this.menu.seed=this.requestSeed;
      this.menu.page='express';
      this.requestSeed=0;
      this.toShed('express');
      return;
    }
    if(!this.book.started) {
      this.book.started=true;
      this.depart(0);
    } else if(s.status===MODE.DRIVE) {
      this.run(true);
    } else if(s.status===MODE.SHED) this.toShed(s.finished===8?'express':'cars');
    else if(this.book.outro && s.stage===7 && s.status===MODE.ARRIVE) this.action('bloom');
    else this.done(true);
  }
  toShed(page='cars') {
    this.history=[];
    this.t.shed();
    this.menu.picked=-1;
    this.menu.special=page==='fittings';
    this.menu.expressSelected=page==='express'||this.menu.special;
    this.menu.page=this.menu.special?'shop':page;
    this.menu.district=null;
    this.menu.challenge=0;
    this.book.outro=false;
    this.book.save(true);
    this.sound.togglePause(false);this.sound.goto('shed');
    this.display('shed');
  }
  depart(stage,seed=2718,trial=0) {
    const ok=trial?this.t.service(trial):this.t.start(stage,seed);
    if(!ok) { this.notify('That route is still closed.'); return; }
    this.run(false);
  }
  run(returning=false) {
    const s=this.t.state;
    this.book.pace.begin(this.t,returning);
    this.scene.reset();
    this.history=[];
    this.sound.togglePause(false);
    this.sound.goto('drive',s.stage);
    this.trip=new Set();
    this.wait=returning?1.35:0;
    if(this.requestSeed && s.stage===8) this.requestSeed=0;
    this.book.started=true;
    this.book.outro=false;
    this.book.save(true);
    this.display('drive');
    if(!returning) {
      this.sound.effect('whistle',.68);
      if(s.stage===0) this.sound.say('fruit','passengers');
      else if(s.stage===4) this.sound.say('roots');
      else if(s.stage===5) this.sound.say('wind');
      else if(s.stage===7) this.sound.say('dust');
      else if(s.stage===8) this.sound.say('lap','pie','always');
    }
  }
  mute() {
    this.prefs.muted=!this.prefs.muted;
    this.sound.mix(this.prefs);this.book.save();
    this.cab.mute(this.prefs);
    if(this.mode==='title'||this.mode==='settings') this.menu.draw(this.mode,'mute');
    else this.notify(this.prefs.muted?'Sound muted':'Sound on');
  }
  pause() {
    if(this.mode!=='drive')return;
    this.book.save();
    this.sound.togglePause(true);
    this.display('pause');
    byId('caption').hidden=true;
  }
  resume() {
    this.wait=1.45;
    this.sound.togglePause(false);
    this.display('drive');
    if(this.prefs.captions && byId('caption').textContent) byId('caption').hidden=false;
    this.time=performance.now();
  }
  sleep() {
    if(this.mode==='drive') this.pause();
    this.driver.clear();
    this.dormant=true;
    this.sound.togglePause(true);
    this.book.save();
  }
  wake() {
    if(!this.dormant && !document.hidden) return;
    this.dormant=document.hidden;
    this.time=performance.now();
    if(!this.dormant && !this.history.includes('pause') && this.mode!=='pause') this.sound.togglePause(false);
  }
  done(loading=false) {
    const s=this.t.state;
    this.driver.clear();
    this.sound.togglePause(false);
    this.sound.goto('shed');
    if(s.status===MODE.ARRIVE) {
      if(s.stage===8&&!loading) this.book.pace.finish(this.t);
      this.sound.effect('bloom',.84);
      this.display('arrival');
      if(!loading) {
        if(s.newcomer===2)this.sound.say('pear');
        if(s.newcomer===3)this.sound.say('flywheel','apricots');
        if(s.stage===3) this.sound.say('tags','towns','turn','storm');
        // The homecoming exchange plays once, over the spring sequence.
      }
    } else {
      this.sound.effect('brake',.82);
      this.display(s.status===MODE.LOOP?'miss':'loss');
      if(!loading) this.sound.say('fix');
    }
    this.book.save(true);
  }
  action(id) {
    const t=this.t,s=t.state,m=this.menu;
    const [action,arg]=id.split('-'), n=Number(arg);
    if(id==='mute') {this.mute();return;}
    if(id!=='pause' && id!=='resume') this.sound.effect('stamp',.56);
    switch(action) {
      case 'continue':this.continue();return;
      case 'full':
        if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
        else document.documentElement.requestFullscreen?.().catch(()=>this.notify('Fullscreen unavailable.'));
        return;
      case 'home':this.home();return;
      case 'pause':this.pause();return;
      case 'resume':this.resume();return;
      case 'back':this.back();return;
      case 'retry':t.retry();this.run();return;
      case 'approach':t.approach();this.run(true);return;
      case 'shed':case 'leave':this.toShed(s.stage===8?'express':'cars');return;
      case 'express':this.toShed('express');return;
      case 'guide':case 'settings':case 'reset':case 'abandon':this.nested(action);return;
      case 'erase':if(this.mode==='reset') { this.book.reset();this.apply();this.home(); }return;
      case 'livery': {
        const choices=this.book.liveries;
        this.prefs.livery=choices[(choices.indexOf(this.prefs.livery)+1)%choices.length];
        break;
      }
      case 'difficulty':t.help(n,s.assists);break;
      case 'aid':
        if(s.difficulty===0&&n<2) t.help(1,(s.assists|3)^(1<<n));
        else t.help(s.difficulty,s.assists^(1<<n));
        break;
      case 'hints':case 'reduced':case 'captions':this.prefs[id]=!this.prefs[id];break;
      case 'performance':this.prefs.performance=({auto:'full',full:'low',low:'auto'})[this.prefs.performance];break;
      case 'stock':case 'fittings':
        if(this.mode==='arrival'){this.toShed('fittings');return;}
        m.special=action==='fittings';
        this.menu.draw('shed',id);return;
      case 'tab':
        m.page=arg;m.picked=-1;
        if(arg==='route'||arg==='express') m.expressSelected=arg==='express';
        this.menu.draw('shed',id);
        return;
      case 'buy': {
        let note;
        const cost=t.price(n);
        if(t.buy(n)) {
          this.sound.effect('bell',1);
          this.book.save(true);
          note=PARTS[n][0]+' fitted';
        } else if(s.kit&(1<<n)) note=n>=10&&!(t.fittings&(1<<n))?'Fitted. Reorder the cars to activate it.':'Already fitted.';
        else if(n>=10&&!t.available(n)) note='Punch '+TRIALS[n-9][0]+' to unlock this fitting.';
        else if(s.finished<t.unlock(n)) note='Available after leg '+t.unlock(n)+'.';
        else note=(cost-s.bank)+' more fruit needed.';
        this.menu.draw('shed',id);
        this.notify(note);
        return;
      }
      case 'car':
        if(m.picked===n) m.picked=-1;
        else if(m.picked<0)m.picked=n;
        else {
          t.swap(m.picked,n);
          this.sound.effect('switch',.72);
          m.picked=-1;
          this.book.save(true);
        }
        this.menu.draw('shed',id);return;
      case 'leg':
        if(n<=s.finished)m.district=n;
        this.menu.draw('shed',id);return;
      case 'trial':m.challenge=n;this.menu.draw('shed',id);return;
      case 'no':m.challenge=0;this.menu.draw('shed','shuffle');return;
      case 'number':
        m.digits='';
        this.nested('keypad');
        return;
      case 'digit':case 'clear':case 'rub':
        if(action==='rub')m.digits=m.digits.slice(0,-1);
        else if(action==='clear')m.digits='';
        else m.digits=(m.digits.length===4?'':m.digits)+n;
        this.menu.draw('keypad',m.digits.length===4?'accept':id);return;
      case 'accept':
        if(!Number(m.digits)) { this.notify('Choose a number from 1 to 9999.');return; }
        m.challenge=0;m.seed=Number(m.digits);
        this.back();
        return;
      case 'shuffle':case 'seed':
        m.challenge=0;
        m.seed=action==='shuffle'?Math.floor(Math.random()*9999)+1:1+(m.seed+(arg==='up'?0:9997))%9999;
        this.menu.draw('shed',id);return;
      case 'depart':
        if(m.expressSelected) this.depart(8,m.seed,m.challenge);
        else this.depart(m.district??Math.min(s.finished,7));
        return;
      case 'bloom':case 'replay':
        this.book.outro=true;this.book.save(true);
        this.bloomClock=0;
        this.scene.reset();
        this.scene.bloom=this.prefs.reduced?1:.001;
        this.sound.effect('bloom',.88);
        this.sound.goto('bloom');
        this.sound.say('salt','yard');
        this.display('bloom');
        return;
      case 'credits':
        this.scene.bloom=1;
        this.display('ending');return;
      default:return;
    }
    this.apply();
    this.book.save();
    this.menu.draw(this.mode,id);
  }

  observe(keys) {
    const s=this.t.state, sig=s.signal;
    const a=this.sound;
    if(keys&INPUT.POWER) a.effect('switch',.56,s.throttle?1.13:.86);
    if((keys&INPUT.SWITCH)&&!(sig&SIG.TOGGLE)) this.notify('Switch opens 190 m before a fork.');
    if((keys&INPUT.BOOST)&&!(sig&SIG.BOOST)&&!s.boost) this.notify('Catch rain and water trees to fill boost.');
    if(sig) {
      this.scene.event(this.t);
      this.cab.event(s);
    }
    if(sig&SIG.CATCH) {
      a.effect('pop',.89,.97+Math.min(.22,s.perfect*.024));
      a.effect('hose',.52,1.26);
      if(sig&SIG.PERFECT) a.effect('bell',.72,1.15);
      if(s.caught===1 && s.stage>0 && s.stage<4) a.quip('cloud');
    }
    if(sig&(SIG.WATER|SIG.DRIP))a.effect('pick',.8,1+s.pulsed*.055);
    if(sig&SIG.WATER)a.effect('slosh',.47,1.48);
    if(sig&SIG.BOOST)a.effect('lift',1);
    if(sig&SIG.HIT)a.effect('impact',1);
    if(sig&SIG.CLOSE) { a.effect('bell',.9);if(s.close===1)a.quip('shave'); }
    if(sig&SIG.TOGGLE) a.effect('switch',.95);
    if(sig&SIG.POINTS) a.effect('stamp',.68);
    if(sig&(SIG.REPAIR|SIG.SERVICE|SIG.GUARD|SIG.TAIL))a.effect('bell',.95,.88);
    if(sig&SIG.PLANT) {
      a.effect('bloom',.65,1.15);
      a.effect('slosh',.55);
      if(s.stage===4)a.quip('first');
    }
    if(s.stage===0&&s.tick%12===0) {
      if(this.t.x>216 && this.t.x<227)a.quip('squeeze');
      if(s.caught===0 && this.t.x>435 && this.t.x<446)a.quip('blue');
      if(!s.hits&&this.t.x>1010 && this.t.x<1022)a.quip('smooth');
    }
    if(this.t.lead<56 && !this.trip.has('dust')) {a.quip('dust');this.trip.add('dust');}
    if(s.stage!==0 && s.jolt>25 && !this.trip.has('lean')) {
      this.trip.add('lean');a.quip('lean');
    }
  }
  update(dt) {
    if(this.mode==='drive') {
      if(this.wait>0) {
        this.wait=Math.max(0,this.wait-dt);
        byId('count').hidden=!this.wait;
        byId('count').textContent=Math.ceil(this.wait*2);
        return;
      }
      this.lag+=dt;
      const s=this.t.state;
      while(this.lag>=frame) {
        const keys=this.driver.collect();
        this.lag-=frame;
        this.t.step(keys);
        if(s.stage===8) this.book.pace.sample(this.t);
        this.observe(keys);
        if(s.status!==MODE.DRIVE) {this.done();return;}
        if(s.tick%60===0)this.book.save();
      }
    }
    if(this.mode==='bloom') {
      this.bloomClock+=dt;
      this.scene.bloom=this.prefs.reduced?1:clip(this.bloomClock/4.8,.001,1);
      if(this.bloomClock>10.5) this.action('credits');
    }
    if(!this.sound.paused) this.sound.update(dt,this.t.state,this.t.lead);
  }
  tick(now) {
    const raw=(now-this.time)/1000;
    this.time=now;
    const dt=clip(raw,0,.1);
    if(!this.dormant) {
      this.driver.poll(now);
      this.update(dt);
      if(this.mode==='drive'||this.mode==='bloom') {
        this.renderTime+=dt;
        if(this.scene.quality || this.renderTime>=.032) {
          this.scene.render(this.t,this.wait?0:this.renderTime);
          if(this.mode==='drive') this.cab.update(this.t,this.prefs);
          this.renderTime=0;
        }
        if(this.prefs.performance==='auto'&&this.scene.quality&&!this.wait) {
          this.slow=clip(this.slow+(raw>.034?1:-.23),0,48);
          if(this.slow>=45) this.scene.options({...this.prefs,performance:'low'});
        }
      }
    }
    requestAnimationFrame(this.tick);
  }
}

async function boot() {
  let game;
  const [train,art,sound]=await Promise.all([
    Train.load(),loadArt(),SoundDeck.load(data=>{
      if(!data || game?.prefs.captions) caption(data);
    }),document.fonts.load('800 20px Condensed'),document.fonts.load('italic 400 28px Changa'),
  ]);
  game=new Game(train,art,sound);
}
boot().catch(error=>{
  console.error(error);
  byId('loading').textContent='The train could not load. Check your connection and reload.';
  const link=document.createElement('a');link.className='action';link.href='./';link.textContent='Retry';
  byId('loading').after(link);
});
