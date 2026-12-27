import { lightFor } from './handbook.mjs';
import { PI, TAU, sin, cos, min, max, floor, abs, clamp, lerp, mod, smooth, noise, ink,
  cream, coral, teal, brass, path, box, line, circle, oval, gradient, halo, sparkle, sprite, drawTree } from './paint.mjs';

function tile(c, pic, w, h, y, shift, width) {
  for(let x=-mod(shift,w); x < width; x+=w) c.drawImage(pic,x,y,w+1,h);
}

function derrick(c,x,y,s,phase,spinning) {
  c.save(); c.translate(x,y); c.scale(s,s);
  const metal='#674653', rust='#a15746';
  line(c,metal,4,-20,0,-4,-117,4,-117,22,0);
  for(let i=0; i<5; i++) {
    const r=19-i*3;
    line(c,rust,2.7,-r,-i*20,r-3,-i*20-20,-r+3,-i*20-20,r,-i*20);
  }
  path(c,[-3,-122,35,-132,55,-148,60,-120,9,-114],rust,metal,1.6);
  box(c,-18,-89,39,6,metal,1);
  c.translate(0,-120);
  if(spinning) {
    c.rotate(phase);
    circle(c,0,0,33,'#0000',metal,1.6);
    for(let i=0;i<10;i++) {
      c.rotate(TAU/10);
      path(c,[2,-4,-2,-10,-13,-36,2,-38],i%2?'#b36655':'#f6c781',metal,1.4);
    }
  }
  circle(c,0,0,7,metal,'#ffd27c',1.8);
  c.restore();
}

function bakeMeadow() {
  // Keep the overhead painting static in texture space. The rows of fruit
  // trees and foreground wildflowers move at different rates over it.
  return sprite(1700,516,c=>{
    box(c,0,0,1700,516,gradient(c,0,0,0,516,'#b6c966','#c4d359','#8eb84a','#538739','#396d3b'));
    const palette=['#f7e8a0','#739d48','#859d4a','#38814d','#d3c542','#b8dd68','#b0ad3d','#fff0bf'];
    for(let j=0;j<4500;j++) {
      const x=noise(j*21)*1700, y=noise(j+71)*516;
      const b=noise(j*4.11), d=y/516;
      c.globalAlpha=.23+noise(j*3.39)*.38;
      const r=1.9+b*11;
      oval(c,x,y,r*4,r*(.18+.7*d),palette[(j*19)%8],-.01-d*.15*noise(j));
    }
    for(let j=0;j<5600;j++) {
      const x=noise(j+410)*1700,y=noise(j+722)*516, d=y/516;
      const r=noise(j*.51)*15*d;
      const color=palette[(j*37)%8];
      c.globalAlpha=.69;
      line(c,color,1+d*1.85,x,y,x+r*.75,y-r);
      if(j%7===0) {
        c.globalAlpha=.92;
        oval(c,x+r*.75,y-r,1+3*d,1+2*d,j%3?'#fff5c5':'#ffae48',-.1);
      }
    }
    c.globalAlpha=1;
    // The cutout touches the upper horizon like a distant hedge.
    c.globalCompositeOperation='destination-in';
    box(c,0,0,1700,516,gradient(c,0,0,0,32,'#00000000','#000000ff'));
  });
}

function orchard(c,view,art,clock,bloom,quality) {
  if(!bloom)return;
  const {w,h,horizon,x,motion}=view;
  const r=clock*.001*motion;
  const distance=x*1.43;
  const count=quality?3:2;
  c.save();
  for(let row=0;row<count;row++) {
    const k=row/(count-1);
    const pitch=37+73*k;
    const offset=distance*(.12+.32*k);
    const start=floor(offset/pitch);
    for(let j=start-2;j<start+Math.ceil(w/pitch)+2;j++) {
      const hash=j*311.64+row*81;
      const px=j*pitch-offset+noise(hash+12)*pitch*.68;
      const py=horizon+h*(.018+.125*k)+noise(hash+31)*23;
      if(k>.53&&px>w*.15&&px<w*.875)continue;
      const grow=smooth((bloom-noise(hash)*.35-.16*k)*2.36);
      const size=(45+92*k)*(.61+noise(hash+130)*.72)*grow;
      if(size<2) continue;
      c.globalAlpha=.23+.74*k;
      oval(c,px,py,size*.62,size*.066,'#244d3472');
      drawTree(c,art,floor(noise(hash+392)*4),px,py,size,sin(r*2+hash)*.022);
    }
  }
  c.restore();
}

function swallows(c,w,h,time,bloom) {
  if(!bloom) return;
  for(let j=0;j<12;j++) {
    const a=j*.84, x=mod(w*noise(j+132)+time*(18+noise(17+j)*26),w+65)-32;
    const y=h*(.17+.17*noise(j+37))+sin(time*.83+a)*8;
    const span=4+noise(j*3)*7.4, beat=sin(time*7.8+a)*span*.58;
    c.save();c.globalAlpha=bloom*.81;
    line(c,'#28485d',2,x-span,y-beat,x-span*.5,y-3,x,y,x+span*.5,y-4,x+span,y-beat-1);
    c.restore();
  }
}

function bakePlants(k) {
  return sprite(214,142,c=>{
    c.translate(107,140);
    const green=['#225b41','#42804c','#6a993a','#a9b943','#cee264'];
    const flowers=['#fff3ca','#ff8160','#ffd897','#dc663d','#fff8ce'];
    for(let i=0;i<69;i++) {
      const ang=noise(k*100+i)*2.2-1.1, r=noise(i*13+k)*83+28;
      const x=sin(ang)*r, y=-cos(ang)*r;
      line(c,green[i%4],3,0,0,x,y);
      oval(c,x*.8,y*.78,8+noise(i)*5,18,green[(i+1)%5],ang);
      if(i%3===0) {
        const b=3+noise(i)*4;
        for(let j=0;j<5;j++) circle(c,x+cos(j*TAU/5)*b*.85,y+sin(j*TAU/5)*b*.85,b*.85,flowers[(i+k)%5]);
        circle(c,x,y,b*.69,'#efad32');
      }
    }
  });
}

function dayPalette(id) {
  return [
    ['#ffeaaf00','#fff9e8',.92,'#ffe4b300'],
    ['#f8b55819','#fffbce',.84,'#e47c5018'],
    ['#4440aa1c','#fff6db',.82,'#67497e11'],
    ['#dc462e35','#ffe2a6',.73,'#e2753e26'],
    ['#421e4b74','#ffbc89',.51,'#90374441'],
    ['#281e557e','#f6d58b',.42,'#66385a4a'],
    ['#c7535142','#fff1a6',.76,'#e7854831'],
    ['#fa963720','#fff3c2',.85,'#ff945610'],
    ['#d14f5029','#ffefae',.88,'#e6764c17'],
  ][id];
}

const expressPalette=[
  ['#1986b614','#fffbd9',.85,'#eac07413'],
  ['#6d385e77','#ffcb80',.59,'#de552759'],
  ['#141540f4','#fffbcd',.20,'#273578ab'],
  ['#274cae76','#ffe696',.42,'#ef9c6d42'],
];

// The same painted salt and mesas catch light from the moon on night runs.
// Broken strips in the reflection follow the ground, independent of the sky.
function moonlight(c,view,x,y,r,a,quality) {
  const {w,horizon}=view;
  for(let i=0;i<(quality?136:54);i++) {
    const u=mod(noise(i+70)*w-view.x*.004,w);
    const v=noise(i+3)*horizon*.86;
    if(abs(u-x)<r && abs(y-v)<r) continue;
    if(i%16===0) sparkle(c,u,v,2.7+1.35*sin(a+i),'#fff9d8');
    else circle(c,u,v,.52+noise(i+11)*1.1,i%3?'#c9e8ffc1':'#fff2c0ac');
  }
  halo(c,x,y,4.5*r,'#baffff66');
  halo(c,x,y,1.4*r,'#fffcd6d2');
  circle(c,x,y,r,'#fff9d1');
  for(let j=0;j<9;j++) {
    const p=noise(44+j)*r*.76;
    oval(c,x+p*sin(j*5),y+p*cos(j*5),r*(.05+noise(j)*.085),r*.078,'#efdbab6a',-.44);
  }
}

function moonPath(c,view,x,r,quality) {
  const {w,h,horizon}=view;
  const top=horizon+2;
  c.save();
  c.beginPath(); c.rect(0,top,w,h-top); c.clip();
  for(let i=0;i<(quality?61:21);i++) {
    const q=mod(noise(8+i*12)+view.x*.0005,1);
    const width=r*(.17+noise(i)*.8+q*.32);
    const drift=r*(1+q*2.7)*(noise(i*16)-.5);
    const py=top+q*q*(h*.362);
    oval(c,x+drift,py,width,1.2+noise(i*21)*2,
      i%7?'#d6fff541':'#fff0bf93',-.025);
  }
  c.restore();
}

export class Scenery {
  constructor(art) {
    this.art=art;
    this.meadow=bakeMeadow();
    this.plants=Array.from({length:4},(_,i)=>bakePlants(i));
  }
  draw(c, view, t, clock, quality, bloom) {
    const {w,h,horizon,front,ppu,motion}=view;
    const s=t.state, x=view.x, sky=this.art.sky;
    const light=s.stage===8?lightFor(s.seed,s.trial):-1;
    const night=view.night=light===2;
    const [tint,sun,alpha,grade]=light<0?dayPalette(s.stage):expressPalette[light];
    const region=s.stage===8?s.seed%4:min(s.stage,7-s.stage);
    const u=region*590+(s.stage>=4 && s.stage<8 ? t.length-x : x);
    const a=clock*.001*motion;
    const skyW=max(w*.94,horizon*2.4);
    tile(c,sky,skyW,horizon+10,0,u*.022,w);
    box(c,0,0,w,horizon+12,gradient(c,0,0,0,horizon,tint,grade));
    const sx=w*(light>=0?.79:s.stage>=4?.23:.76)-u*.016;
    const sy=horizon*(light<0?.51+.077*(s.stage%4):[.39,.81,.418,.698][light]);
    const sr=clamp(h*.054,32,68);
    if(!night) {
      halo(c,sx,sy,sr*4,'#ffdc7789');
      circle(c,sx,sy,sr,sun);
    }
    if(s.stage===5||s.stage===4) {
      for(let i=0;i<64;i++) {
        const px=w*noise(i)-u*.005, py=horizon*noise(i+77)*.64;
        if(i%11===0) sparkle(c,px,py,2.5+1.5*sin(a+i),'#ffe9ab');
        else circle(c,px,py,.65+noise(i*2.3),'#ffebbd9b');
      }
    }
    c.globalAlpha=alpha;
    tile(c,this.art.clouds,2020,248,max(9,horizon*.11),u*.127-a*4,w);
    c.globalAlpha=night?.21:.66;
    tile(c,this.art.clouds,1260,108,horizon-167,u*.085+a*7+624,w);
    c.globalAlpha=1;
    if(night) {
      box(c,0,0,w,horizon,gradient(c,0,0,0,horizon,'#11123bb0','#141b53a0','#53477969'));
      moonlight(c,view,sx,sy,sr*.89,a,quality);
    }
    const mh=clamp(h*.298,172,292)*(region===2?1.23:.95);
    const mw=mh*7.8;
    tile(c,this.art.mesas,mw,mh,horizon-mh+4,u*.39+region*233,w);
    // Thin horizontal distance mist separates the two horizons.
    box(c,0,horizon-75,w,76,gradient(c,0,horizon-75,0,horizon,'#ffe5ca00','#f1c5a44f'));
    this.dust(c,view,t,a,quality,bloom);
    swallows(c,w,h,a,bloom);
    const floorH=h-horizon;
    // The baked pan already contains perspective. Move it as one surface
    // so long ridges cannot shear. Glints and shadows have their own depth.
    const fw=max(1580,1.31*w,floorH*2.84), k=ppu*1.06;
    tile(c,this.art.salt,fw,floorH,horizon,x*k*.51+s.stage*252,w);
    box(c,0,horizon,w,floorH,gradient(c,0,horizon,0,h,'#fff5e78d','#ebeeeb1a','#ffe9da29'));
    box(c,0,horizon,w,floorH,gradient(c,0,horizon,0,h,'#fff4dd77','#fff5de00','#b2665725'));
    if (quality) {
      // Broad shadows drift independently of the moving floor.
      for(let j=0;j<4;j++) {
        const px=mod(j*w*.63-x*1.42-a*14,w*2.4)-w*.66;
        const py=horizon+floorH*(.1+.17*j);
        oval(c,px,py,w*.43,19+j*8,'#5747851c',-.028);
        oval(c,px+40,py+13,w*.34,8+j*7,'#6662a31c',.021);
      }
      for(let j=0;j<78;j++) {
        const d=noise(j*4.39), yy=horizon+d*floorH;
        const px=mod(noise(j*15.77)*w-x*k*(.13+1.09*d),w);
        const r=sin(clock*.0028*motion+j*63.71);
        if(r>.65) sparkle(c,px,yy,(r-.65)*13+1.9,'#fffdf0');
        else if (j%3===0) box(c,px,yy,19+d*25,1.2,'#ffedc993');
      }
    }
    if(bloom>0) {
      c.globalAlpha=smooth(bloom*1.3);
      const growWidth=max(fw,w+990);
      c.drawImage(this.meadow,-12-(x-t.length)*k*.48,horizon-27,growWidth,floorH+36);
      c.globalAlpha=1;
      orchard(c,view,this.art,clock,bloom,quality);
    }
    // Passing towns move in the intermediate plane and recur on the way back.
    const station=s.stage===8?s.seed%5:s.stage<4?s.stage+1:7-s.stage;
    const rel=t.length-x;
    const townX=bloom?w*.61-(x-t.length)*.92:front+rel*2.25-w*.088;
    const townY=horizon+floorH*(bloom?.136:.103);
    if(townX> -900 && townX<w+900) {
      const size=clamp(1.08-rel*.0007,.58,1.34);
      const width=clamp(w*.60,540,1030)*size;
      const height=width*.296;
      const src=this.art.stops;
      const slice=src.height/5;
      c.save();
      c.globalAlpha=clamp(1-rel*.00076,.54,1);
      c.drawImage(src,0,slice*station,src.width,slice,townX-width*.5,townY-height*.9,width,height);
      if(s.planted || bloom) for(let i=0;i<11;i++) {
        const px=townX+width*(i*.092-.456);
        const py=townY+noise(i*332)*9;
        const sz=(.07+noise(i*32)*.059)*width;
        if(i===4||i===5||(i===6&&station===2))continue;
        const growth=bloom?smooth(bloom*2.4-i*.045):1;
        oval(c,px,py,sz*.39,sz*.073,'#543b4154');
        if(growth>0)drawTree(c,this.art,(station+i)%4,px,py,sz*growth,sin(i*32+a*2.8)*.024);
      }
      c.restore();
    }
    for(let i=-1;i<=3;i++) {
      const loc=floor(x/380)+i;
      const q=noise(loc*41+region);
      const px=(loc*380+q*132-x)*2.68+front;
      if(px< -110 || px>w+90) continue;
      const y=horizon+floorH*(.08+.092*q);
      const sc=.37+.46*q;
      oval(c,px-17,y,55*sc,4*sc,'#725c7c57');
      derrick(c,px,y,sc,a*1.7+loc,true);
      if(region===1 || region===3) derrick(c,px+86,y-9,sc*.73,a*2.1+loc,true);
    }
    if(night) {
      box(c,0,0,w,h,gradient(c,0,0,0,horizon,'#23144800','#1f286b35','#27326f9c'));
      box(c,0,horizon,w,h-horizon,gradient(c,0,horizon,0,h,'#1e3d7325','#0a327544','#240d5461'));
      moonPath(c,view,sx,sr*.89,quality);
      if (townX-540<w) {
        const span=clamp(w*.60,540,1030)*clamp(1.08-rel*.0007,.58,1.34);
        for(let j=0;j<30;j++) {
          const px=townX+span*(noise(j+771)*.85-.423);
          const py=townY-(.055+.065*noise(j*239))*span;
          halo(c,px,py,8+noise(j)*11,'#ffd15c82');
          oval(c,px,py,1.9,2.5,'#fff0a3');
        }
      }
    } else if (s.stage>=4 && bloom<1) {
      c.globalAlpha=1-bloom;
      box(c,0,0,w,h,gradient(c,0,0,0,h,tint,grade,'#4e225037'));
      c.globalAlpha=1;
    }

  }

  dust(c,view,t,a,quality,bloom) {
    if(bloom>=1) return;
    const {w,h,horizon}=view;
    const lead=clamp(t.lead/232,0,1);
    const closeness=1-lead;
    const right=w*(.258+closeness*.37+.12*Number(t.state.stage>=4))+.013*w*sin(a*.7);
    const scale=clamp(h*.36,220,535)*(1.04+closeness*.31+min(.16,t.squall*.0018));
    c.save();
    c.globalAlpha=1-bloom;
    for(let j=0;j<3;j++) {
      const width=max(right+110,scale*(1.93+.1*j));
      const top=horizon-scale*(1-.163*j)+sin(a*.81+j*1.4)*14;
      const px=right-width-(j===0?.054*w:0)+j*25;
      c.drawImage(this.art.dust,px,top,width,scale);
    }
    c.globalAlpha=.52*(1-bloom);
    const col=gradient(c,0,horizon-scale*.38,0,horizon,'#ae5e3200','#ae6034dd');
    for(let i=0;i<4;i++) oval(c,0,horizon-scale*.074,right*(.74-.07*i),scale*.28,col);
    if(quality) {
      for(let i=0;i<74;i++) {
        const v=mod(noise(i+29)+a*.127,1);
        const xx=right*(.3+.72*noise(i+10))-v*84;
        const yy=horizon-scale*.64*v+sin(i)*29;
        const rr=(1-v)*(1+noise(i)*6);
        oval(c,xx,yy,rr*2,rr*.53,i%2?'#ffda9f':'#985335',-.6);
      }
    }
    c.restore();
  }

  weather(c,view,t,clock,quality,bloom) {
    if(bloom || !view.motion) return;
    const {w,h,horizon}=view;
    const gust=clamp((abs(t.state.wind)-18)/78,0,1);
    const sweep=clamp((t.squall-12)/90,0,1);
    const close=clamp(1-t.lead/101,0,1);
    const weight=max(gust,sweep,close);
    if(weight<.01)return;
    const v=clock*.001;
    c.save();
    const opacity=.12+.45*weight;
    const dust=sweep>0 || close>0;
    c.globalAlpha=opacity*.65;
    const sheet=view.night?gradient(c,0,0,w,0,'#a475a286','#cdbde742','#998fea00'):
      gradient(c,0,0,w,0,'#d9894aab','#f7cd8058','#ffdeb300');
    box(c,0,0,w,h,sheet);
    const count=quality?83:41;
    for(let j=0;j<count;j++) {
      const a=noise(j*61.1), b=noise(j+712);
      const speed=(110+noise(j+9)*250)*v;
      const x=mod(w*b-speed*2.58,w+213)-40;
      const y=horizon+(a-.29)*h*.65+sin(v*3.3+j*.27)*18;
      c.globalAlpha=opacity*(.22+noise(j+19)*.84);
      const r=1.2+a*2.6;
      if(j%6===0 || gust>.1) {
        line(c,j%4?'#fff3cf':'#fffbdc',r*.77,x,y,x+(32+b*88),y-5);
      } else {
        oval(c,x,y,1.7*r,r*.64,dust&&j%2?'#97472f':'#ffe087',-.25);
      }
    }
    c.restore();
  }

  foreground(c,view,t,bloom,clock) {
    const {w,h,ppu,motion}=view;
    const x=view.x,s=t.state;
    const intensity=clamp((82-t.lead)/82,0,1)*(1-bloom);
    if (intensity>0 || s.stage>=4) {
      const cover=clamp(.045*Number(s.stage>=4)+intensity*.72,0,.89)*(1-bloom);
      c.globalAlpha=cover;
      box(c,0,0,w,h,gradient(c,0,h*.35,w,h*.5,'#af4c26','#f8ac68e2','#efc27926'));
      c.globalAlpha=1;
    }
    if (bloom>0 || s.planted>0) {
      const p=bloom || .44;
      const count=bloom>0 ? 42 : 18;
      for(let i=0;i<count;i++) {
        const growth=smooth((p-noise(i)*.48)*2.25);
        const v=noise(i+108);
        const px=mod(noise(i+19)*(w+340)-x*ppu*(1.05+v*.29),w+340)-170;
        const r=(.36+v*.74)*growth;
        c.drawImage(this.plants[i%4],px-90*r,h*(.882+v*.12)-75*r,180*r,114*r);
      }
      if(bloom) {
        for(let i=0;i<94;i++) {
          const secs=clock*.001*motion;
          const px=mod(w*noise(i)+secs*(24+noise(i+1)*80),w);
          const py=mod(h*noise(i+64)+secs*(20+i%15)+sin(secs+i)*17,h);
          oval(c,px,py,2.5+i%3,1.8+i%2,i%3?'#fffaeb':'#ffc2a7',i+secs);
        }
      }
    }
  }
}
