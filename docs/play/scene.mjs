import { PI, TAU, sin, cos, min, max, abs, floor, round, sqrt, clamp, lerp, smooth, mod, noise, ink,
  cream, brass, teal, coral, path, box, line, circle, oval, gradient, label, halo, sparkle, sprite, fruitTint } from './paint.mjs';
import { Track } from './track.mjs';
import { RollingStock } from './rolling.mjs';
import { Scenery } from './terrain.mjs';
import { drawBoards, nearBalloon } from './boards.mjs';
import { SIG, K } from './train.mjs';

const mist = ['#fff3db','#ffead2','#f2f7f5','#f7e3cf','#cecbdd'];
const confetti = ['#ffd556','#eb7040','#84d46c','#ffed95','#fffde4','#b4eeef'];

function pipe(c,x,y,u,v,arc,water=false,progress=.4) {
  const dx=(u-x)*.37,mid=min(v,y)-arc;
  c.beginPath(); c.moveTo(x,y);
  c.bezierCurveTo(x+dx,mid,u-dx,mid,u,v);
  c.strokeStyle='#0e343f';c.lineWidth=water?10:6;c.stroke();
  c.strokeStyle=water?'#1a9fbe':'#e99a4b';c.lineWidth=water?6:3;c.stroke();
  if(water) {
    c.setLineDash([11,15]); c.lineDashOffset=-progress*280;
    c.strokeStyle='#c7feff'; c.lineWidth=3; c.stroke();
    c.setLineDash([]);
  }
}

// Transparent wedges and stipples mimic the dry brush used in the sky.
// Cache each puff so the engine only translates the pigment at run time.
function bakeSteam(key) {
  return sprite(160,118,c=>{
    const pal=['#ffdfb057','#fff2cf65','#ffefcd70','#fff5d69b','#fff4d3a4'];
    for(let i=0;i<39;i++) {
      const a=TAU*noise(key+i*6.41);
      const r=noise(2.69*i+key)**.55;
      const x=80+cos(a)*39*r,y=58+sin(a)*29*r;
      const size=12+noise(79*i+key*13)*19;
      oval(c,x,y,size,size*.72,pal[i%5],-.2);
    }
    for(let i=0;i<93;i++) {
      const a=TAU*noise(i*71.58);
      const d=.4+noise(i*34+key)*.66;
      const x=80+cos(a)*59*d,y=58+sin(a)*41*d;
      oval(c,x,y,1+noise(i)*7,.5+noise(i+81)*2.6,pal[i%5],-.44);
    }
  });
}

class Pieces {
  constructor(puffs=null) { this.items=[];this.puffs=puffs; }
  add(x,y,vx,vy,g,size,duration,col,kind=0) {
    if(this.items.length>=370) return;
    this.items.push({x,y,vx,vy,g,size,duration,col,kind,age:0});
  }
  cloud(x,y,colors,n,strength,fall=305) {
    for(let i=0;i<n;i++) {
      const a=i*2.39+1.12;
      const amp=strength*(.54+noise(i+1)*.7);
      this.add(x,y,cos(a)*amp-58,sin(a)*amp-63,fall,
        1.6+noise(i+81)*4,.36+noise(i+2)*.5,colors[i%colors.length],i%3===0?2:0);
    }
  }
  frame(c,dt) {
    let w=0;
    for(const p of this.items) {
      p.age+=dt;
      if(p.age>=p.duration) continue;
      const q=p.age/p.duration;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;
      const r=p.size*(1-q*.63);
      c.globalAlpha=1-q*q;
      if(p.kind===1) {
        c.globalAlpha*=.38*(1-q*.73);
        const w=p.size*(1.89+q*3.82);
        c.drawImage(this.puffs[floor(p.size)%3],p.x-w*.5,p.y-w*.35,w,w*.72);
      } else if(p.kind===2) sparkle(c,p.x,p.y,r*1.6,p.col);
      else if(p.kind===3) line(c,p.col,r,p.x,p.y,p.x-p.vx*.034,p.y-p.vy*.034);
      else oval(c,p.x,p.y,r*1.4,r*.81,p.col,q*5.2);
      this.items[w++]=p;
    }
    this.items.length=w;
    c.globalAlpha=1;
  }
}

export class Scene {
  constructor(canvas, art) {
    this.canvas=canvas;
    this.c=canvas.getContext('2d',{alpha:false});
    this.art=art;
    this.stock=new RollingStock(art);
    this.land=new Scenery(art);
    this.view=new Track();
    this.debris=new Pieces();
    this.vapor=new Pieces([bakeSteam(16),bakeSteam(4),bakeSteam(33)]);
    this.floaters=[];
    this.buffers=[];
    this.motion=1;
    this.quality=true;
    this.elapsed=0;
    this.lastEmit=0;
    this.bloom=0;
    this.fit();
  }
  fit() {
    const size=this.canvas.getBoundingClientRect();
    const ratio=size.width/max(1,size.height);
    const w=this.w=max(719,min(1440,ratio*932),ratio*652);
    const h=this.h=w/ratio;
    const maxW=this.quality?2470:1420;
    const dpr=min(window.devicePixelRatio||1,this.quality?2:1.24,maxW/max(1,size.width));
    const width=round(size.width*dpr),height=round(size.height*dpr);
    if(width!==this.canvas.width || height!==this.canvas.height) {
      this.canvas.width=max(2,width); this.canvas.height=max(2,height);
    }
    this.factor=width/w;
    this.c.setTransform(this.factor,0,0,this.factor,0,0);
    this.c.lineJoin='round';this.c.lineCap='round';
  }
  options(settings) {
    this.motion=settings.reduced?0:1;
    this.quality=settings.performance!=='low';
    this.stock.livery=settings.livery||'Coral';
    const id=this.stock.livery.toLowerCase();
    if(id!=='coral' && !this.art[id]) {
      const img=new Image();
      img.src=new URL('../assets/'+id+'.webp',import.meta.url);
      img.decode().then(()=>{this.art[id]=img;}).catch(()=>{});
    }
    this.fit();
  }
  reset() {
    this.vapor.items.length=0; this.debris.items.length=0;
    this.floaters.length=0;
    this.cast=null; this.bloom=0;
    this.lastEmit=0;this.elapsed=0;
  }
  partTarget(pos) {
    const a=this.view.parts[pos+1] || this.view.parts[0];
    return {x:a.x+20*a.scale,y:a.y-164*a.scale};
  }
  event(t) {
    const s=t.state;
    const signal=s.signal;
    if(!signal || !this.view.parts.length) return;
    const view=this.view;
    const fewer=this.motion===0 || !this.quality;
    const point=t.posts[s.target];
    const first=view.parts[0];
    const loc=this.partTarget(s.pulsed);
    const slosh=['#e6f7ff','#7fdef9','#9dfff1','#ffffff'];
    if(signal & SIG.CATCH) {
      const a=nearBalloon(view,point);
      this.cast={p:point,kind:'scoop',age:0,pos:s.pulsed};
      this.debris.cloud(a.x,a.y,slosh,fewer?7:31,175,410);
      this.pop((signal&SIG.PERFECT)?'PERFECT!':(signal&SIG.KITE)?'AUTO CATCH':'+2 RAIN',a.x,a.y,signal&SIG.PERFECT?brass:'#b6faff');
    } else if(signal & (SIG.WATER|SIG.DRIP)) {
      this.cast={kind:'pass',age:0,pos:s.pulsed};
      this.debris.cloud(loc.x,loc.y,slosh,fewer?5:18,104);
      if(signal & SIG.WATER) this.pop('WATERED',max(70,loc.x),loc.y,'#acfcfc');
    }
    if(signal & SIG.HIT) {
      this.debris.cloud(first.front-20,first.y-28,['#ffef88','#e58735','#a2441f','#ffcbc0'],fewer?6:40,240);
      this.pop('−1 HULL',first.x,first.y-180*first.scale,'#ff9775');
    } else if(signal & SIG.CLOSE) {
      this.debris.cloud(first.front-12,first.y-53,confetti,fewer?4:16,148);
      this.pop('CLOSE SHAVE',first.x,first.y-176*first.scale,'#ffda77');
    }
    if(signal & SIG.PLANT) {
      const p=view.point(point.x);
      this.cast={p:point,kind:'plot',age:0,pos:-1};
      this.debris.cloud(p.x,p.y-90,confetti,fewer?9:50,219,184);
      this.pop('ROOTS DOWN!',p.x,p.y-218,'#dfff91');
    }
    if(signal & SIG.BOOST) {
      this.pop('OVERDRIVE!',first.x,first.y-183*first.scale,brass);
      this.debris.cloud(first.back,first.y-64,confetti,fewer?6:32,180);
    }
    if(signal & SIG.SERVICE) this.pop('SIDING +2',first.x,first.y-189*first.scale,'#c7f98c');
    if(signal & SIG.TAIL) {
      const tail=view.parts.at(-1);
      this.debris.cloud(tail.x,tail.y-25,confetti,fewer?4:17,151);
      this.pop('TAILWIND',max(110,tail.x),tail.y-158*tail.scale,'#fff6b5');
    }
    if(signal & SIG.REPAIR) this.pop('REPAIRED',first.x,first.y-141*first.scale,'#f7ff8c');
    if(signal & SIG.GUARD) {
      this.debris.cloud(first.front,first.y-39,['#94ffea','#fff898','#6bddff'],fewer?7:26,205);
      this.pop('HORN SAVE',first.x+12,first.y-177*first.scale,'#a9fff0');
    }
    if(signal & SIG.PEAR) {
      const pear=view.parts.find(p=>p.species===2);
      if(pear) this.pop(s.kit&128?'+2 DEW':'+1 DEW',max(72,pear.x),pear.y-172*pear.scale,'#c5ffff');
    }
  }
  pop(text,x,y,col) {
    this.floaters.push({text,x,y,col,age:0});
    if(this.floaters.length>4) this.floaters.shift();
  }
  emit(t,dt) {
    const s=t.state;
    if(!this.motion) return;
    const view=this.view;
    const first=view.parts[0];
    this.lastEmit+=dt*60;
    const step=this.quality?1:2.3;
    if(this.lastEmit<step) return;
    this.lastEmit%=step;
    const p=this.elapsed*.00091;
    for(let i=0;i<view.parts.length;i++) {
      const a=view.parts[i], k=a.scale;
      if(a.x<0 || (!this.quality && i>1)) continue;
      const seed=view.x*19.65+i*234.8;
      const r=noise(seed), v=noise(seed+71);
      const h=a.y+12*k;
      const spd=s.speed*view.ppu/3.6;
      if(r<.58 || i===0 || s.boost || s.braking) {
        const x=lerp(a.back,a.front,.07+v*.7);
        this.debris.add(x,h,-spd*.82-r*86,-14-99*v,481,1.2+r*2.8,.22+.24*r,
          s.braking && i===0?'#ffc443':mist[floor(r*5)],3);
        if(i===0 || s.boost) this.debris.add(x+13,h,-spd,-173*v,484,1+r*3.2,.19+r*.31,'#fffdf2');
      }
      if(i===0 && this.quality && s.speed>75) {
        const saltX=lerp(a.back,a.front,.14+.65*r);
        const saltY=h+(saltX-a.x)*Math.tan(a.angle);
        this.debris.add(saltX,saltY,-spd*(.67+.37*v),-138*v,442,1.25+v*3.2,.24+.17*v,
          s.braking?'#ffad42':'#fff8df',3);
      }
      if(i===0 && r>.31) {
        this.vapor.add(a.back+12,h-11,-spd*.6,-15-r*50,62,6+13*v,.31+.32*v,'#ffecda',1);
      }
    }
    if (sin(p*24)>.62) {
      const u=noise(view.x);
      this.vapor.add(first.x-102*first.scale,first.y-166*first.scale,-98-s.speed*1.73,-71-u*76,
        -20,(9+u*17)*first.scale,.6+.28*u,s.boost?'#ffeeba':'#fffde7',1);
    }
  }

  trains(c,t,quality) {
    const s=t.state, view=this.view;
    const data={angle:view.x*.56,tick:s.tick+(this.bloom?this.elapsed*.06:0),power:s.throttle,boost:this.bloom?0:s.boost,
      brake:s.braking,transfer:s.transfer,sway:s.sway,wind:s.wind,motion:this.motion,
      active:s.active,sprinkler:s.sprinkler,pulsed:s.pulsed};
    // Render each car once. Reuse it for a short, inverted wet-salt reflection.
    const f=quality?1.8:1.15;
    const parts=view.parts;
    if(view.night) {
      const cab=parts[0];
      c.save(); c.translate(cab.x,cab.y);c.rotate(cab.angle);
      c.scale(cab.scale,cab.scale); c.translate(126,-107);
      c.globalCompositeOperation='screen';
      path(c,[0,-10,510,-53,545,166,0,9],gradient(c,0,0,512,15,'#fff7adbe','#ffe2a244','#ffe1af00'));
      halo(c,0,0,84,'#fff6b5b8');
      oval(c,271,132,253,19,'#fff4ae3a',.056);
      c.restore();
    }
    for(let i=parts.length-1;i>=0;i--) {
      const a=parts[i];
      if(a.front< -10) continue;
      const w=a.width+86,h=248;
      if(!this.buffers[i]||this.buffers[i].width!==round(w*f)) {
        this.buffers[i]=sprite(round(w*f),round(h*f),()=>{});
      }
      const buffer=this.buffers[i];
      const b=buffer.getContext('2d');
      b.setTransform(f,0,0,f,0,0);b.clearRect(0,0,w+1,h+1);
      b.save(); b.translate(48,29);
      if(i===0) this.stock.engine(b,data,quality);
      else this.stock.glass(b,a.species,data,a.pos,quality);
      b.restore();
      const left=-a.width*.5-48, top=-a.rail-29;
      c.save();c.translate(a.x,a.y);c.rotate(a.angle);c.scale(a.scale,a.scale);
      oval(c,1,19,a.width*.59,12,'#4437485e');
      if(quality && view.lift(a.z)<2 && !this.bloom) {
        c.save(); c.translate(0,33); c.scale(1,-.58); c.globalAlpha=.23;
        c.drawImage(buffer,left,top,w,h);
        c.restore();
      }
      c.drawImage(buffer,left,top,w,h);
      if(view.night) {
        c.globalCompositeOperation='screen';
        if(i) {
          halo(c,0,-119,126,'#ffad4666');
          line(c,'#ffffb6',2,-74,-155,53,-155);
          for(const px of [-79,81]) halo(c,px,-67,18,'#fff6aab3');
        } else {
          halo(c,126,-107,55,'#ffffccf5');
          sparkle(c,127,-107,18,'#ffffdf');
          halo(c,-22,-136,60,'#ffce767e');
        }
      }
      c.restore();
      if(i>0) {
        const b=parts[i-1];
        const y=a.y+sin(a.angle)*a.width*a.scale*.5-28*a.scale;
        const yy=b.y-sin(b.angle)*b.width*b.scale*.5-28*b.scale;
        line(c,ink,8*a.scale,a.front-5,y,b.back+4,yy);
        line(c,'#be8755',2*a.scale,a.front-5,y-2,b.back+4,yy-2);
        pipe(c,a.front-9,y-49*a.scale,b.back+6,yy-37*b.scale,17);
      }
    }
    if(this.cast) {
      const f=this.cast,q=f.age/.64;
      if(q>1) { this.cast=null; return; }
      const from=this.partTarget(f.pos);
      let target;
      if(f.kind==='scoop') target=nearBalloon(view,f.p);
      else if(f.kind==='plot') {
        const b=view.point(f.p.x);target={x:b.x,y:b.y-75};
      } else target=this.partTarget(f.pos===0?-1:f.pos-1);
      const k=sin(PI*smooth(q))**.52;
      const x=lerp(from.x,target.x,k),y=lerp(from.y,target.y,k);
      pipe(c,from.x,from.y,x,y,40*k,true,q);
      circle(c,x,y,8,'#ffe19b',ink,3);
      circle(c,x,y,4,'#40b8d8');
    }
  }

  finish(c,t) {
    const d=t.length-t.x;
    if(d>191) return;
    const {x,y,scale}=this.view.point(t.length);
    const sc=.4+.65*sqrt(scale);
    c.save();c.translate(x,y);c.scale(sc,sc);
    for(const dx of [-16,16]) {
      line(c,ink,9,dx,0,dx,-211);
      line(c,brass,3.4,dx,0,dx,-211);
    }
    for(let i=0;i<7;i++)
      line(c,'#573843',4,-16,-i*26,16,-i*26-26,-16,-i*26-26,16,-i*26);
    box(c,-90,-239,180,43,teal,5,ink,5);
    box(c,-86,-235,172,35,teal,4,cream,2.1);
    label(c,t.state.stage===8?'EXPRESS':t.state.stage===7?'HOME':'STATION',0,-217,27);
    line(c,ink,4,0,-239,0,-282);
    path(c,[0,-282,-63,-276,-42,-264,-67,-252,0,-258],coral,'#7a302a',2.4);
    c.restore();
  }
  render(t,dt=0) {
    const c=this.c, view=this.view, s=t.state;
    const w=this.w,h=this.h;
    this.elapsed+=dt*1000;
    const clock=this.elapsed;
    if(this.cast) this.cast.age+=dt;
    view.configure(t,w,h,this.motion,clock,this.bloom);
    c.save();
    if(s.jolt>0&&this.motion) {
      const j=s.jolt/32;
      c.translate(w*.5,h*.5); c.scale(1+.022*j,1+.022*j);
      c.translate(-w*.5+sin(clock*.09)*j*6,-h*.5+cos(clock*.11)*j*5);
    }
    this.land.draw(c,view,t,clock,this.quality,this.bloom);
    this.land.weather(c,view,t,clock,this.quality,this.bloom);
    if(!this.bloom)this.finish(c,t);
    view.track(c,this.quality);
    if(!this.bloom)drawBoards(c,view,t,this.art,clock,this.quality);
    if(!this.bloom)this.emit(t,dt);
    this.vapor.frame(c,dt);
    this.trains(c,t,this.quality);
    this.debris.frame(c,dt);
    if(!this.bloom)drawBoards(c,view,t,this.art,clock,this.quality,true);
    if(s.boost>0 && this.motion && !this.bloom) {
      for(let i=0;i<26;i++) {
        const x=mod(noise(i)*w-clock*(1+noise(i+10)),w+200)-100;
        const y=(i%2?.2:.8)*h+(noise(i*32)-.5)*h*.4;
        line(c,i%2?'#fff1c274':'#ffe0ac79',1.5+noise(i)*3,x,y,x+64+noise(i)*105,y);
      }
    }
    this.land.foreground(c,view,t,this.bloom,clock);
    for(let i=this.floaters.length-1;i>=0;i--) {
      const u=this.floaters[i];
      u.age+=dt;
      if(u.age>1.2) {this.floaters.splice(i,1);continue;}
      c.globalAlpha=clamp((1.2-u.age)*3.4,0,1);
      const y=clamp(u.y-52*u.age*this.motion,h*.228,h*.71);
      label(c,u.text,clamp(u.x,116,w-116),y,view.portrait?33:29,u.col,ink,228);
      c.globalAlpha=1;
    }
    if(s.jolt>20 && this.motion) {
      c.globalAlpha=(s.jolt-20)/12*.25;
      box(c,0,0,w,h,'#ff603c');
    }
    c.restore();
  }
}
