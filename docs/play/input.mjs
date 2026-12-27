import { INPUT as I } from './train.mjs';

const controls=Object.freeze({
  ArrowUp:'power',KeyW:'power',KeyD:'power',
  ArrowDown:'brake',KeyS:'brake',KeyA:'brake',
  ArrowLeft:'switch',ArrowRight:'switch',KeyX:'switch',KeyF:'switch',
  Space:'hose',KeyE:'hose',ShiftLeft:'boost',ShiftRight:'boost',KeyB:'boost',
});
const bits={power:I.POWER,brake:I.BRAKE,hose:I.HOSE,switch:I.SWITCH,boost:I.BOOST};

export class Driver {
  constructor(game) {
    this.g=game;
    this.held=new Map();
    this.pending=0;
    this.previous=[];
    this.prevDir='';
    this.repeat=0;
    this.padIndex=null;
    this.kind=matchMedia('(pointer: coarse)').matches?'touch':'keys';
    this.type(this.kind,true);
    window.addEventListener('keydown',e=>this.down(e));
    window.addEventListener('keyup',e=>this.release('key-'+e.code));
    window.addEventListener('pointerdown',event=>{
      this.type(event.pointerType==='touch'?'touch':'mouse');
      game.sound.unlock();
      const key=event.target.closest('[data-drive]');
      const canvas=event.target===game.scene.canvas;
      if(game.mode!=='drive'||(!key&&!canvas) || event.button!==0) return;
      event.preventDefault();
      event.target.setPointerCapture?.(event.pointerId);
      this.press('ptr-'+event.pointerId,key?.dataset.drive || 'hose');
    });
    for(const name of ['pointercancel','lostpointercapture','pointerup']) {
      window.addEventListener(name,e=>this.release('ptr-'+e.pointerId));
    }
    document.addEventListener('contextmenu',e=>{ if(game.mode==='drive') e.preventDefault(); });
    window.addEventListener('gamepaddisconnected',e=>{
      if(e.gamepad.index===this.padIndex) {
        this.clear();
        this.padIndex=null;
        this.previous=[];
        if(this.kind==='pad') game.pause('Controller disconnected');
      }
    });
    window.addEventListener('blur',()=>game.sleep());
    window.addEventListener('pagehide',()=>game.sleep());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden) game.sleep();
      else game.wake();
    });
    window.addEventListener('focus',()=>game.wake());
  }
  type(kind,force=false) {
    if(kind!=='keys')this.typedSeed=false;
    if(this.kind===kind&&!force)return;
    this.kind=kind;
    document.body.dataset.input=kind;
    this.g.cab.driver(kind);
  }
  press(id,control) {
    if(this.g.mode!=='drive'||!control||this.held.has(id))return;
    this.held.set(id,control);
    this.pending|=bits[control];
    this.g.cab.els['b-'+control].classList.add('pressed');
    if(control==='brake') this.g.sound.effect('brake',.84);
  }
  release(id) {
    const control=this.held.get(id);
    if(!control)return;
    this.held.delete(id);
    for(const v of this.held.values()) if(v===control) return;
    this.g.cab.els['b-'+control]?.classList.remove('pressed');
  }
  clear() {
    for(const id of this.held.keys()) this.release(id);
    this.pending=0;
  }
  collect() {
    let keys=this.pending;
    this.pending=0;
    for(const v of this.held.values()) {
      if(v==='brake')keys|=I.BRAKE;
      else if(v==='hose') keys|=I.HOLD;
    }
    return keys;
  }
  down(e) {
    if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing) return;
    this.type('keys');
    this.g.sound.unlock();
    const code=e.code;
    if(code==='KeyM'&&!e.repeat) { this.g.mute();return; }
    if(code==='Escape'||code==='KeyP') {
      e.preventDefault();
      if(!e.repeat) this.g.back();
      return;
    }
    if(this.g.mode==='drive') {
      if(code==='Enter' && !e.repeat && document.activeElement?.closest('.hud-row button')) return;
      if(controls[code]) {
        e.preventDefault();
        if(!e.repeat) this.press('key-'+code,controls[code]);
      }
      return;
    }
    if(this.g.mode==='keypad') {
      const digit=code.match(/^(?:Digit|Numpad)([0-9])$/);
      const action=digit?'digit-'+digit[1]:code==='Backspace'?'rub':code==='Delete'?'clear':'';
      if(action) {
        e.preventDefault();
        this.typedSeed=true;
        if(!e.repeat)this.g.action(action);
        return;
      }
      // A typed number can be submitted without tabbing to Use seed.
      if((code==='Enter'||code==='NumpadEnter') && this.g.menu.digits && this.typedSeed) {
        this.typedSeed=false;
        e.preventDefault();
        if(!e.repeat)this.g.action('accept');
        return;
      }
    }
    this.typedSeed=false;
    if(['PageUp','PageDown','Home','End'].includes(code)) {
      const page=this.g.screen.querySelector('.body');
      if(page) {
        e.preventDefault();
        if(code==='Home') page.scrollTop=0;
        else if(code==='End') page.scrollTop=page.scrollHeight;
        else page.scrollTop+=(code==='PageUp'?-1:1)*page.clientHeight*.77;
      }
      return;
    }
    if(code.startsWith('Arrow')) {
      e.preventDefault();
      this.navigate(code.slice(5));
    } else if(code==='Enter'||code==='Space'||code==='NumpadEnter') {
      e.preventDefault();
      if(!e.repeat) this.select();
    } else if(code==='Tab') {
      e.preventDefault();this.navigate(e.shiftKey?'Up':'Down',true);
    }
  }
  choices() {
    return [...this.g.screen.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')]
      .filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
  }
  focus(el) {
    if(!el)return;
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  navigate(dir,tab=false) {
    const a=this.choices();
    if(!a.length) return;
    const current=document.activeElement,i=a.indexOf(current);
    const horizontal=dir==='Left'||dir==='Right';
    const delta=dir==='Up'||dir==='Left'?-1:1;
    const page=this.g.screen.querySelector('.body');
    if(!tab && !horizontal && page && !page.querySelector('button,a,input') && page.scrollHeight>page.clientHeight) {
      const old=page.scrollTop;
      page.scrollTop+=delta*page.clientHeight*.67;
      if(Math.abs(page.scrollTop-old)>1) return;
    }
    if(i>=0 && current.type==='range' && horizontal) {
      if(delta>0) current.stepUp(); else current.stepDown();
      current.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    if(i<0) return this.focus(a[0]);
    if(tab) return this.focus(a[(i+delta+a.length)%a.length]);
    const r=current.getBoundingClientRect();
    const cx=r.x+r.width/2,cy=r.y+r.height/2;
    let best=Infinity,next=null;
    for(const item of a) {
      if(item===current) continue;
      const q=item.getBoundingClientRect();
      const dx=q.x+q.width/2-cx,dy=q.y+q.height/2-cy;
      const along=delta*(horizontal?dx:dy),across=Math.abs(horizontal?dy:dx);
      if(along<4)continue;
      const rank=along+(across<15?0:across*1.55);
      if(rank<best) { next=item;best=rank; }
    }
    this.focus(next||a[(i+delta+a.length)%a.length]);
  }
  select() {
    const items=this.choices(), active=document.activeElement;
    const el=items.includes(active)?active:this.g.screen.querySelector('[data-main]')||items[0];
    if(!el)return;
    if(el.type==='range')this.navigate('Down');
    else el.click();
  }
  poll(now) {
    if(!navigator.getGamepads || document.hidden) return;
    let pads;
    try { pads=navigator.getGamepads(); } catch {return;}
    const pad=Array.from(pads).find(p=>p?.connected&&(this.padIndex===null||p.index===this.padIndex));
    if(!pad) return;
    this.padIndex=pad.index;
    const held=pad.buttons.map(b=>!!b.pressed || b.value>.52);
    const pressed=i=>held[i]&&!this.previous[i];
    const game=this.g, driving=game.mode==='drive';
    let direction=held[12]||pad.axes[1]<-.6?'Up':held[13]||pad.axes[1]>.6?'Down':
      held[14]||pad.axes[0]<-.6?'Left':held[15]||pad.axes[0]>.6?'Right':'';
    if(held.some((b,i)=>b&&!this.previous[i]) || (direction&&direction!==this.prevDir)) {
      this.type('pad');game.sound.unlock();
    }
    if(pressed(9)||pressed(1)) {
      if(pressed(9) && game.mode==='title') game.continue();
      else game.back();
    } else if(driving) {
      for(const [i,action] of [[7,'power'],[6,'brake'],[0,'hose'],[2,'switch'],[3,'boost'],[5,'switch'],[4,'brake']]) {
        if(pressed(i)) this.press('pad-'+i,action);
        if(!held[i]) this.release('pad-'+i);
      }
      if(direction!==this.prevDir) {
        this.release('pad-nav');
        if(direction) this.press('pad-nav',direction==='Up'?'power':direction==='Down'?'brake':'switch');
      }
    } else {
      if(pressed(0)) this.select();
      else if(pressed(4)||pressed(5)) this.navigate(pressed(4)?'Up':'Down',true);
      else if(Math.abs(pad.axes[3]||0)>.4) {
        const page=this.g.screen.querySelector('.body');
        if(page) page.scrollTop+=Math.sign(pad.axes[3])*8;
      }
      else if(direction && (direction!==this.prevDir || now>this.repeat)) {
        this.navigate(direction);
        this.repeat=now+(direction===this.prevDir?142:350);
      }
    }
    this.previous=held;
    this.prevDir=direction;
  }
}
