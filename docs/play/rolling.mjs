import { PI, TAU, sin, cos, min, max, abs, clamp, noise, ink, cream, teal, brass, path,
  box, line, circle, oval, gradient, sprite, halo, getFruits, fruitTint, sparkle } from './paint.mjs';

function wheel(small) {
  return sprite(180,180,c => {
    c.scale(3,3); c.translate(30,30);
    circle(c,0,0,29,'#1c2331','#111823',1.4);
    circle(c,0,0,26.4,'#673027','#b68d6c',2.1);
    circle(c,0,0,22.5,'#202536',small?'#166867':'#d0412e',4.1);
    const dark=small?'#0d4043':'#8a322f', light=small?'#72ab88':'#ff8052';
    for (let i=0;i<10;i++) {
      c.rotate(TAU/10);
      path(c,[-2.6,-21,2,-21,3,0,-3,0],dark);
      line(c,light,1.4,-1.8,-20,-2,-3);
      circle(c,0,-23,.9,'#ffdea1');
    }
    circle(c,0,0,9,dark,'#fca352',1.4);
    circle(c,0,0,6,brass,'#482c2c',1.4);
    circle(c,0,0,2.9,'#332c33');
    path(c,[-14,11,-18,14,-14,18,-7,21,1,22,9,20,16,15,12,11,5,14,-5,14],dark,'#b96440',.9);
  });
}

const fruitPoints = [[21,68,1],[36,45,.94],[42,86,.87],[64,68,.91],[79,42,.9],[80,88,1.02],
  [113,53,.81],[114,84,.9],[128,68,.96],[148,42,.82],[161,76,1.01],[162,55,.8]];

function drawWheel(c, img, x, y, radius, angle) {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.drawImage(img,-radius,-radius,radius*2,radius*2);
  c.restore();
}

function chassis(c, wheels, lead, angle, transfer, tick) {
  const points = lead ? [45,103,161,219,266] : [39,74,145,180];
  const cy = lead ? 158 : 162;
  const radius = lead?28:19;
  const col=gradient(c,0,cy-14,0,cy+14,'#614339','#142732','#302c37');
  box(c,points[0]-15,cy-20,points.at(-1)-points[0]+26,23,col,6,ink,2);
  for (let i=0;i<points.length;i++) {
    const radiusHere=i===4?18:radius;
    drawWheel(c,wheels[lead?0:1],points[i],cy+radius-radiusHere,radiusHere,angle*radius/radiusHere);
  }
  if (!lead) {
    for (const axle of [40,145]) {
      line(c,ink,11,axle,164,axle+34,164);
      line(c,'#a47652',5,axle,162,axle+34,162);
      for (const offset of [0,34]) circle(c,axle+offset,162,4,'#ffcc72','#513b32',1.6);
      for(let i=0;i<4;i++) line(c,'#cc8c47',1.4,axle+11,153+i*2,axle+24,153+i*2);
    }
    return;
  }
  const px=cos(angle)*13, py=sin(angle)*13;
  const metal=gradient(c,0,cy+py-4,0,cy+py+5,'#ffdb8f','#cc934d','#743d32');
  line(c,'#231e28',11,45+px,cy+py,219+px,cy+py,271,146+transfer*.01);
  line(c,metal,7,45+px,cy+py,219+px,cy+py,271,146+transfer*.01);
  line(c,'#ffdea1',1.7,45+px,cy+py-2,219+px,cy+py-2);
  for(let i=0;i<4;i++) {
    circle(c,points[i]+px,cy+py,5.5,'#efaa55','#442e2c',1.6);
    circle(c,points[i]+px,cy+py,2.3,'#553e35');
  }
  line(c,'#48262a',10,161+px,cy+py,203+sin(angle)*8,141,250,141);
  line(c,'#df7b36',6,161+px,cy+py,203+sin(angle)*8,141,250,141);
  line(c,'#ffc068',2,161+px,cy+py-1,203+sin(angle)*8,139,250,139);
  box(c,238+sin(angle)*6,134,38,10,'#4d2b29',3,'#f2ad5a',1.6);
}

function machine(c, n, tick, angle, wet) {
  c.save(); c.translate(107,130);
  const rim = gradient(c,0,-17,0,17,'#ffe4a0','#bd7835','#723434');
  if (n === 1) {
    box(c,-32,-12,64,24,rim,10,'#603c2d',2);
    box(c,-28,-9,56,18,'#752d29',8,'#ffe49b',1.3);
    for(let i=-18;i<=18;i+=9) {
      const length=6+3*sin(tick*.09+i);
      oval(c,i,2,3.2,length,wet ? '#e2fcff' : '#ffbb40');
    }
  } else if (n === 2) {
    box(c,-38,-13,76,27,rim,10,'#442926',1.8);
    box(c,-33,-9,66,19,gradient(c,0,-10,0,10,'#0c3f50','#249eb0','#bfeec4'),8,'#3d362f',1.8);
    for (let i=0;i<10;i++) {
      const a=(tick*.023+i*.538)%1;
      circle(c,noise(i)*50-25+sin(tick*.04+i),8-15*a,1.1+2*a,'#e9ffffaa');
    }
    for(const x of [-30,0,27]) box(c,x,-12,4,25,rim,2,'#56412d',.9);
  } else if (n === 3) {
    c.rotate(angle*.88);
    circle(c,0,0,26,'#533a35',ink,2.5);
    circle(c,0,0,22,'#213b41',rim,5);
    for(let i=0;i<8;i++) {
      line(c,'#fab450',3.9,0,-20,0,18);
      c.rotate(PI/4);
    }
    circle(c,0,0,9,'#c44d31','#ffe896',2.4);
  } else if(n === 4) {
    for (const dx of [-24,24]) {
      box(c,dx-16,-11,32,27,'#3d3447',4,brass,1.7);
      for(let i=0;i<5;i++) line(c,'#dda8bd',2.4,dx-11,-7+i*4,dx+11,-4+i*4);
      box(c,dx-19,-13,38,4,rim,2);
    }
  } else {
    for (let i=-1;i<=1;i++) {
      const h=i===0 ? 28:18;
      box(c,22*i-11,-h*.5,22,h,'#6d3438',6,'#f6cb70',2);
      for(let j=0;j<4;j++) circle(c,22*i-6+j*4,2+sin(i+tick*.07+j)*4,2,j%2?'#fff2bb':'#ec8c42');
    }
  }
  c.restore();
}

export class RollingStock {
  constructor(art) {
    this.art=art;
    this.fruit=getFruits();
    this.wheels=[wheel(false),wheel(true)];
    this.glow=sprite(160,160,c=>halo(c,80,80,80,'#ffef91dc'));
  }

  engine(c, data, quality=true) {
    const { angle, tick, power, boost, brake, transfer, motion }=data;
    const rise=(sin(angle*2)*1.26 + sin(tick*.174)*.65)*motion;
    c.save(); c.translate(170,138+rise); c.rotate(transfer*.00046*motion);
    c.translate(-170,-138);
    const skin=this.art[this.livery?.toLowerCase()] || this.art.locomotive;
    c.drawImage(skin,0,0,350,190);
    if(quality) {
      c.save();
      c.globalCompositeOperation='screen';
      c.globalAlpha=.54+.22*sin(tick*.076);
      c.drawImage(this.glow,254,33,90,90);
      if (power || boost) {
        path(c,[302,75,467,45,457,143,302,83],gradient(c,302,80,458,80,'#fff7ac58','#ffdec000'));
      }
      c.restore();
    }
    c.restore();
    chassis(c,this.wheels,true,angle,transfer,tick);
    if(brake) {
      for (let i=0;i<4;i++) {
        const x=45+i*58;
        c.drawImage(this.glow,x-27,133,54,54);
        line(c,'#ffaf56',2.5,x+20,161,x+21,173);
      }
    }
    // A little windsock is pinned to the boiler cage.
    c.save(); c.translate(15,15); c.rotate((sin(tick*.24)*.09+data.wind*.001)*motion);
    const flap=sin(tick*.37)*5*motion;
    path(c,[0,0,-18,2,-35,flap-3,-27,flap+6,-38,flap+13,-17,12,0,11],'#e54d2f','#7e372b',1.3);
    line(c,'#ffdf8e',1.9,-2,4,-17,6,-27,flap+3);
    c.restore();
    if(boost) {
      c.save();
      c.globalCompositeOperation='lighter';
      const flame=63+12*cos(tick*.33);
      path(c,[13,109,-flame,112,-flame*.48,120,-flame*1.4,125,14,130],
        gradient(c,13,112,-flame,112,'#fff4ae','#ff9d2fbb','#ff572600'));
      c.restore();
    }
  }

  glass(c, species, data, pos, quality=true) {
    const { angle, tick, sway, transfer, motion, active, sprinkler, pulsed }=data;
    const wet=pulsed===pos && sprinkler>0;
    const swing = (sin(tick*.12+pos*1.6)*.016+sway*.00105-transfer*.00045)*motion;
    const y = (sin(angle*1.35+pos*.81)*1.22+max(0,transfer)*.013)*motion;
    c.save(); c.translate(108,147+y);
    c.transform(1,0,-swing*.4,1,0,0);
    c.translate(-108,-147);
    // Back wall and leaf layers sit behind the glass and its moving glare.
    box(c,10,19,181,105,gradient(c,0,18,0,122,'#aec8ac','#2d827a','#15403d'),[20,12,0,0]);
    box(c,13,88,161,24,'#214434');
    c.save(); c.translate(94,113); c.rotate(swing); c.translate(-94,-113);
    c.drawImage(this.art['tree'+species],10,16,171,99);
    for(let i=0;i<fruitPoints.length;i++) {
      const [x,base,r]=fruitPoints[i];
      const ax=x+sin(tick*.126+i*.9)*2.4*motion+cos(i*3.7)*1.8;
      const ay=base+cos(tick*.19+i)*1.5*motion+3*(species%3);
      const s=r*(1.04+(wet? .14 * sin(sprinkler/28*PI):0));
      if(quality) {
        oval(c,ax+2,ay+4,10*s,10*s,'#0c312b72');
        line(c,'#785326',1.5,x-3,base-12,ax,ay-6);
      }
      c.drawImage(this.fruit[species],ax-13*s,ay-17*s,26*s,30*s);
    }
    c.restore();
    if(wet) {
      const p=1-sprinkler/28;
      for(let i=0;i<15;i++) {
        const u=(p+noise(i))%1;
        const x=24+noise(i+60)*145, y=28+u*77;
        oval(c,x,y,1.8,4,'#adf5ff');
        if (i%3===0) sparkle(c,x+5,y-6,4.2,'#fffbd5');
      }
    }
    c.drawImage(this.art.glasshouse,0,0,216,182);
    machine(c,species,tick,angle,wet);
    if (active===pos) {
      circle(c,140,13,6.2,'#3db6da','#12444c',2);
      circle(c,139,11,3,'#e7fffb');
    }
    c.restore();
    chassis(c,this.wheels,false,angle*1.4,transfer,tick);
  }

  // Car centres, angles and couplers use sampled wheel contacts. Scaling
  // comes from the local projection along the rail, never a deformed image.
  pose(c, part, data, quality) {
    c.save();
    c.translate(part.x,part.y); c.rotate(part.angle);
    c.scale(part.scale,part.scale);
    c.translate(-part.width*.5,-part.rail);
    if(part.pos<0) this.engine(c,data,quality);
    else this.glass(c,part.species,data,part.pos,quality);
    c.restore();
  }
  icon(species, size=400) {
    return sprite(size,Math.round(size*.85),c=>{
      c.scale(size/216,size/216);
      this.glass(c,species,{angle:.3,tick:0,sway:0,transfer:0,motion:0,active:-1,sprinkler:0,pulsed:-1},0,true);
    });
  }
}
