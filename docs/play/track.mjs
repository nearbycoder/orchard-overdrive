import { PI, TAU, sin, cos, min, max, floor, round, abs, sqrt, clamp, lerp, mod, smooth, noise, ink,
  cream, brass, coral, teal, path, box, line, circle, oval, gradient, label, halo, sparkle } from './paint.mjs';
import { K } from './train.mjs';

export function routeName(kind) {
  return ['', 'Rain', 'Bend', 'Switch', 'Gust', 'Jump', 'Gate', 'Plant'][kind] || '';
}

export class Track {
  constructor() {
    this.parts=[];
    this.gaps=[];
    this.bends=[];
  }
  configure(t,w,h,motion,clock,bloom=0) {
    this.t=t;
    const s=t.state,n=s.cars;
    this.w=w; this.h=h; this.motion=motion; this.clock=clock;
    this.portrait=h>w*1.09;
    this.horizon=h*(this.portrait?.42:.431);
    this.x=t.x+(bloom?clock*.0094*motion:0);
    this.bloom=bloom;
    const fraction=this.portrait ? min(.638,.552+n*.024) : clamp(.466+n*.036,.506,.63);
    const target=w*(fraction-.03)*1.43/(26+16.6*n);
    this.ppu=(this.portrait?clamp(target,11.24,15.5):clamp(target,9.3,min(17,h*.0245)));
    this.front=w*fraction-(s.speed-82)*motion*.22;
    this.fore=w*(this.portrait?.166:.181);
    this.aft=w*(this.portrait?.5:.816);
    // Compress the far end of a long consist into the frame on narrow
    // screens. Let the cab retain room for the brake and switch prompts.
    const distance=(26+16.9*n)*this.ppu;
    const span=a=>a*Math.log1p(distance/a);
    if(span(this.aft)>this.front-18) {
      let a=w*.18,b=this.aft;
      for(let i=0;i<10;i++) {
        const mid=(a+b)*.5;
        if(span(mid)>this.front-18)b=mid;else a=mid;
      }
      this.aft=a;
    }
    this.base=h*(this.portrait?.629:.706);
    this.junctions=t.forks;
    this.gaps.length=0;this.bends.length=0;
    for (const p of t.posts) {
      if (p.kind===K.JUMP) this.gaps.push(p);
      if (p.kind===K.BEND) this.bends.push(p);
    }
    this.camTilt=this.height(this.x)*.64;
    this.articulate(n);
  }
  px(z) {
    const d=(z-this.x)*this.ppu;
    return this.front+(d>0 ? this.fore*Math.log1p(d/this.fore) : -this.aft*Math.log1p(-d/this.aft));
  }
  depth(z) {
    const d=(z-this.x)*this.ppu;
    return d>0 ? 1/(1+d/this.fore) : 1/(1-d/this.aft);
  }
  height(z) {
    const road=this.t.state.stage;
    const m=road>3 && road<8 ? this.t.length-z : z;
    const a=road===8 ? this.t.state.seed : min(road,7-road);
    return 16*sin(m*.036+a)+8*sin(.071*m+a*1.42)+9*sin(.016*m+a*.92);
  }
  // A short stretch of diverging central rail is evaluated for each arm.
  offset(z, alternate=0) {
    for(const f of this.junctions) {
      const d=z-f.x;
      if (d<0) break;
      if(d>=240) continue;
      const upper=alternate===f.lane?!this.t.high(f.lane):this.t.high(f.lane);
      const ramp=smooth(min(d,240-d)/83);
      return ramp*(upper?-1:.69)*min(this.h*.097,82);
    }
    return 0;
  }
  py(z,alternate=0) {
    const d=z-this.x;
    const slope=d>=0 ? smooth(d/148)*min(this.w*.174,this.h*.177) : smooth(-d/151)*min(this.w*.154,this.h*.124);
    let lean=0;
    for(const p of this.bends) {
      if(abs(p.x-z)<57) lean+=(p.i%2===0?1:-1)*smooth(1-abs(p.x-z)/57)*21;
    }
    const height=this.height(z)-this.camTilt+lean+this.offset(z,alternate);
    const depth=this.depth(z);
    return this.base-slope+(height*(.27+depth*.73))*(.75+this.motion*.25)*(this.portrait?.71:1);
  }
  lift(z) {
    for (const p of this.gaps) {
      if(!this.t.selected(p)) continue;
      const q=(z-p.x+9)/53;
      if(q>0 && q<1) return sin(PI*q)**1.24*min(83,this.h*.1);
    }
    return 0;
  }
  point(z,alternate=0) {
    return {x:this.px(z), y:this.py(z,alternate), scale:this.depth(z)};
  }
  articulate(n) {
    let z=this.x+.8;
    this.parts.length=0;
    for(let i=-1;i<n;i++) {
      const engine=i===-1;
      const body=engine?25.5:16.15;
      const width=engine?350:216;
      const x1=this.px(z), x0=this.px(z-body);
      const a=z-body*(engine?.822:.817), b=z-body*(engine?.254:.174);
      const rise=this.py(a)-this.lift(a), fall=this.py(b)-this.lift(b);
      const slope=clamp((fall-rise)/max(5,this.px(b)-this.px(a)),-.38,.38);
      const angle=Math.atan(slope);
      const x=(x0+x1)*.5;
      const y=(rise+fall)*.5+slope*(x-(this.px(b)+this.px(a))*.5)+8*this.depth(z-body*.5);
      const scale=(x1-x0)/width/Math.cos(angle);
      this.parts.push({ x,y,angle,scale,width,rail:engine?185:180,pos:i,
        species:engine?0:this.t.car(i), front:x1, back:x0, length:body, z:z-body/2 });
      z-=body+.73;
    }
  }
  track(c,quality) {
    const start=this.x-190, end=this.x+330;
    for(const p of this.junctions) {
      if(p.x+240<start || p.x>end) continue;
      this.run(c,p.x,p.x+240,p.lane,false,quality);
    }
    this.run(c,start,end,0,true,quality);
    for (const f of this.junctions) {
      if(abs(f.x-this.x)>172) continue;
      const {x,y,scale}=this.point(f.x);
      c.save(); c.translate(x,y);
      const s=.53+.48*scale; c.scale(s,s);
      const high=this.t.high(f.lane);
      box(c,-5,-69,10,71,'#654138',2,ink,1.9);
      box(c,-11,-81,22,27,'#182f34',6,'#ddae59',2);
      circle(c,0,-68,7,high?'#96ec96':'#ffbb5c');
      line(c,'#e6a13c',6,0,-37,high?-20:20,-65);
      circle(c,high?-20:20,-65,7,coral,ink,1.5);
      c.restore();
    }
  }

  run(c,start,end,alt,main,quality) {
    const points=[], depths=[], heights=[], space=1.94;
    const gaps=this.gaps.filter(p=>this.t.selected(p)!==!!alt && (!alt||abs(p.lane)===alt));
    c.save();
    const begin=Math.ceil(start/space)*space;
    for(let i=0;i<300;i++) {
      const z=begin+i*space;
      if(z>end+space) break;
      const x=this.px(z);
      if(x< -75) continue;
      if(x>this.w+80) break;
      const y=this.py(z,alt),sc=max(.26,this.depth(z)**.68);
      points.push(x);heights.push(y);depths.push(sc);
    }
    if(points.length<2) {c.restore();return;}
    const stroke=(offset,width,color)=>{
      c.beginPath();
      for(let i=0;i<points.length;i++) c.lineTo(points[i],heights[i]+depths[i]*offset);
      for(let i=points.length-1;i>=0;i--) c.lineTo(points[i],heights[i]+depths[i]*(offset+width));
      c.closePath(); c.fillStyle=color; c.fill();
    };
    if(!main) c.globalAlpha=.82;
    stroke(18,18,'#64426360');stroke(31,16,'#87688d31');
    stroke(-5,32,main?'#70505a':'#a4715c');
    stroke(-5,20,main?'#be7b50':'#8f6862');
    stroke(-5,5,'#f5bb78');
    for(let i=0;i<points.length;i++) {
      const x=points[i], y=heights[i], sc=depths[i];
      if (i>0 && x-points[i-1]<3.2) continue;
      const a=sc*14, b=sc*5;
      line(c,'#45333a',b*1.85,x+a*.47,y-7*sc,x-a,y+29*sc);
      line(c,i%3?'#bc7c4d':'#d89762',b*1.34,x+a*.55,y-8*sc,x-a*.89,y+26*sc);
      if(quality && sc>.45) line(c,'#facd88',b*.39,x+a*.7,y-8*sc,x-a*.77,y+23*sc);
    }
    stroke(-5,7,'#303240');stroke(-5,2.8,'#f5d5a2');
    stroke(9,10,'#382f3b');stroke(10,3,'#ad7354');
    stroke(8,3.2,main?'#ffecb7':'#d0b195');stroke(17,2.5,'#1a2e39');
    if(main) stroke(9,.8,'#ffffee');
    c.restore();
    for(const p of gaps) {
      if(p.x<this.x-160 || p.x>this.x+200) continue;
      const a=this.point(p.x+1,alt), b=this.point(p.x+33,alt);
      const h=clamp(a.scale*56,16,54);
      path(c,[a.x,a.y-6,b.x,b.y-6,b.x,b.y+h,a.x,a.y+h],'#625071');
      path(c,[a.x,a.y,b.x,b.y,b.x,b.y+h*.53,a.x,a.y+h*.7],'#473447');
      for(let i=0;i<2;i++) {
        const q=i?b:a;
        box(c,q.x-5,q.y-9,10,h+10,'#ad603d',1,ink,2);
        for(let j=0;j<h-2;j+=12) line(c,'#ffe874',4,q.x-4,q.y+j,q.x+4,q.y+j-5);
      }
      const r=this.point(p.x-11,alt);
      path(c,[r.x,r.y+7,a.x,a.y-20,a.x,a.y+6],'#83412f',ink,2);
      line(c,brass,5,r.x,r.y+5,a.x,a.y-19);
    }
  }
}
