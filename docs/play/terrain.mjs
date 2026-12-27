import { PI, TAU, sin, cos, min, max, floor, abs, clamp, lerp, mod, smooth, noise, ink,
  cream, coral, teal, brass, path, box, line, circle, oval, gradient, halo, sparkle, sprite } from './paint.mjs';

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

function houses(c,seed,bloom) {
  const p=['#c46c47','#e5a06b','#eeb885','#b76754','#eed299','#b48472'];
  for(let i=0;i<15;i++) {
    const x=18+i*31;
    const w=41+noise(seed+i)*40, h=(20+noise(seed+i+28)*41)*(i%7===3?1.65:1);
    box(c,x,152-h,w,h,p[(seed+i)%6],1,'#844555',1.6);
    box(c,x+w*.7,152-h,w*.3,h,'#94545c');
    path(c,[x-6,154-h,x+w*.1,143-h,x+w*.82,143-h,x+w+7,154-h],'#874659');
    for(let n=0;n<2;n++) box(c,x+6+14*n,158-h,8,10,'#45526a');
    if(i%3===2) {
      box(c,x+13,135,12,17,'#374b5a',2);
      line(c,'#6b4e49',2,x+15,145-h,x+15,124-h);
      path(c,[x+15,124-h,x+31,128-h,x+15,133-h],'#f9b244');
    }
    if(bloom && i%2) {
      line(c,'#704c37',5,x,154,x,117);
      for(let n=0;n<7;n++) circle(c,x+cos(n*4)*14,119+sin(n*4)*14,14,n%2?'#507440':'#85a549');
      for(let n=0;n<5;n++) circle(c,x+cos(n*3)*16,114+sin(n*3)*13,3,'#ffb029');
    }
  }
}

function tower(c,s) {
  c.save();
  c.translate(85,155);
  line(c,'#653c46',5,-18,0,-14,-81,15,-81,20,0);
  line(c,'#754a42',3,-18,-15,15,-66,-16,-66,18,-15);
  box(c,-24,-110,48,48,'#c75736',4,'#762f37',3);
  box(c,-24,-93,48,10,'#ffda88');
  line(c,'#683634',3,-24,-103,23,-103);
  path(c,[-30,-111,0,-129,30,-111],'#65414d');
  c.restore();
}

function bakeTown(seed,bloom) {
  return sprite(1064,340,c => {
    c.scale(2,2);
    tower(c,seed);
    houses(c,seed,bloom);
    box(c,15,152,500,3,'#915b62');
    box(c,25,156,475,4,'#8841613f');
  });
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

export class Scenery {
  constructor(art) {
    this.art=art;
    this.towns=new Map();
    this.plants=Array.from({length:4},(_,i)=>bakePlants(i));
  }
  town(seed,bloom) {
    const k=seed*2+Number(bloom);
    if(!this.towns.has(k)) this.towns.set(k,bakeTown(seed,bloom));
    return this.towns.get(k);
  }
  draw(c, view, t, clock, quality, bloom) {
    const {w,h,horizon,front,ppu,motion}=view;
    const s=t.state, x=t.x, sky=this.art.sky;
    const [tint,sun,alpha,grade]=dayPalette(s.stage);
    const region=s.stage===8?s.seed%4:min(s.stage,7-s.stage);
    const u=region*590+(s.stage>=4 && s.stage<8 ? t.length-x : x);
    const a=clock*.001*motion;
    const skyW=max(w*.94,horizon*2.4);
    tile(c,sky,skyW,horizon+10,0,u*.022,w);
    box(c,0,0,w,horizon+12,gradient(c,0,0,0,horizon,tint,grade));
    const sx=w*(s.stage>=4?.23:.76)-u*.016, sy=horizon*(.51+.077*(s.stage%4));
    const sr=clamp(h*.054,32,68);
    halo(c,sx,sy,sr*4,'#ffdc7789');
    circle(c,sx,sy,sr,sun);
    if(s.stage===5||s.stage===4) {
      for(let i=0;i<64;i++) {
        const px=w*noise(i)-u*.005, py=horizon*noise(i+77)*.64;
        if(i%11===0) sparkle(c,px,py,2.5+1.5*sin(a+i),'#ffe9ab');
        else circle(c,px,py,.65+noise(i*2.3),'#ffebbd9b');
      }
    }
    c.globalAlpha=alpha;
    tile(c,this.art.clouds,2020,248,max(9,horizon*.11),u*.127-a*4,w);
    c.globalAlpha=.66;
    tile(c,this.art.clouds,1260,108,horizon-167,u*.085+a*7+624,w);
    c.globalAlpha=1;
    const mh=clamp(h*.298,172,292)*(region===2?1.23:.95);
    const mw=mh*7.8;
    tile(c,this.art.mesas,mw,mh,horizon-mh+4,u*.39+region*233,w);
    // Thin horizontal distance mist separates the two horizons.
    box(c,0,horizon-75,w,76,gradient(c,0,horizon-75,0,horizon,'#ffe5ca00','#f1c5a44f'));
    this.dust(c,view,t,a,quality,bloom);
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
    // Passing towns move in the intermediate plane and recur on the way back.
    const marker=s.stage<4?t.length-155:t.length-118;
    const rel=marker-x;
    const townX=front+rel*2.78;
    const townY=horizon+floorH*.103;
    if(townX>-900 && townX<w+900) {
      const size=clamp(1.22-rel*.0008,.64,1.4);
      const pic=this.town(region,!!bloom || s.planted>0);
      c.drawImage(pic,townX-277*size,townY-159*size,532*size,170*size);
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
    if (s.stage>=4 && bloom<1) {
      c.globalAlpha=1-bloom;
      box(c,0,0,w,h,gradient(c,0,0,0,h,tint,grade,'#4e225037'));
      c.globalAlpha=1;
    }
    if (bloom>0) {
      c.globalAlpha=clamp(bloom,0,1);
      box(c,0,horizon,w,floorH,gradient(c,0,horizon,0,h,'#81be5900','#75ae5077','#40823dba'));
      c.globalAlpha=1;
    }
  }

  dust(c,view,t,a,quality,bloom) {
    if(bloom>=1) return;
    const {w,h,horizon}=view;
    const lead=clamp(t.lead/232,0,1);
    const closeness=1-lead;
    const right=w*(.258+closeness*.37+.12*Number(t.state.stage>=4))+.013*w*sin(a*.7);
    const scale=clamp(h*.36,220,535)*(1.04+closeness*.31);
    c.save();
    c.globalAlpha=1-bloom;
    for(let j=0;j<3;j++) {
      const width=scale*(1.9+.1*j);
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

  foreground(c,view,t,bloom,clock) {
    const {w,h,ppu,motion}=view;
    const x=t.x,s=t.state;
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
