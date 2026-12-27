import { PI, TAU, sin, cos, min, max, floor, abs, clamp, noise, ink, cream, brass,
         teal, coral, path, box, line, circle, oval, gradient, label, halo, sparkle } from './paint.mjs';
import { K } from './train.mjs';

function pole(c,h) {
  line(c,'#5e3930',8,0,0,0,-h);
  line(c,'#faa85f',2,-2,-1,-2,-h);
  for(let i=0;i<h-8;i+=19) line(c,cream,5,0,-i,0,-i-8);
}

function planting(c,t,p,near,unlocked,clock,assets) {
  const planted=t.done(p);
  const good=planted || (near && unlocked);
  oval(c,0,0,56,9,'#59445875');
  box(c,-43,-39,86,39,'#b96636',5,'#652e2b',3);
  box(c,-49,-44,98,12,'#e68841',3,'#703125',2);
  oval(c,0,-41,43,6,'#54312e');
  for(let j=0;j<5;j++) line(c,'#e7a15e',2,-33+j*16,-30,-33+j*16,-5);
  if(planted) {
    c.drawImage(assets.tree1,-85,-148,170,108);
    for(let i=0;i<14;i++) circle(c,noise(i)*141-73,noise(i+3)*64-133,4.2,i%2?brass:'#fc6a31');
    return;
  }
  halo(c,0,-95,95,good?'#88f78bc7':'#ffdf788c');
  c.setLineDash([6,5]);
  circle(c,0,-97,39,'#123c36ed',good?'#aff285':cream,3);
  c.setLineDash([]);
  const a=sin(clock*.005)*2.5;
  line(c,'#b7e26f',5,0,-78,0,-103,7,-108);
  oval(c,-11,-99,14,7,'#89ce62',.57+a*.02);
  oval(c,12,-110,15,8,'#c8e966',-.61+a*.04);
  box(c,-33,-64,66,20,teal,4,cream,1.8);
  label(c,'PLANT',0,-54,18,cream);
}

function arrow(c,x,y,col,s) {
  line(c,col,5,x-s*6,y+10,x+s*3,y,x-s*6,y-10);
}

function board(c,p,t,bracket,clock,risk,active) {
  const jump=p.kind===K.JUMP;
  const good=jump ? t.state.speed>=p.value : t.state.speed<=p.value;
  const paint=(!risk||good||t.state.boost)?jump?teal:'#176250':'#b82723';
  const colour=active?paint:'#725b56';
  const tint=active?(good?'#a9e991':'#ffcb50'):'#d2ab85';
  const up=p.kind===K.WIND?196:151;
  pole(c,up);
  if(p.kind===K.WIND) {
    const d=clock*.018;
    const r=sin(d)*8;
    line(c,ink,3,0,-up-11,0,-up+10);
    for(let i=0;i<6;i++) {
      const x=-i*15, yy=-up+sin(i+d)*i*1.8;
      const next=-up+sin(i+1+d)*(i+1)*1.8;
      const h=13-i*.93;
      path(c,[x,yy-h,x-15,next-h+1,x-15,next+h-1,x,yy+h],i%2?'#ffe9a6':'#eb5231','#9e482b',.7);
    }
    for(let j=0;j<3;j++) line(c,'#fff2cadb',2,-99,-up+r+8*j,-129-5*j,-up+r+7*j);
  }
  if(p.kind===K.GATE) {
    box(c,-94,-201,30,201,'#a25f44',2,'#582d32',3);
    for(let i=-188;i<0;i+=21) line(c,'#efc779',4,-92,i,-67,i+11);
    line(c,ink,17,-89,-195,53,-195);
    line(c,'#ffcf76',12,-89,-195,53,-195);
    for(let dx=-86;dx<52;dx+=20) line(c,'#452e39',7,dx,-199,dx+11,-191);
    for(let i=0;i<3;i++) circle(c,-53+i*31,-174,7,'#fb6542',ink,2.5);
  }
  // Mount paired signs on staggered arms. Both values stay legible while
  // the rails are still close together at the far end of the turnout.
  if(bracket) {
    line(c,ink,7,0,-117,bracket,-117,bracket,-132);
    line(c,'#edac62',3,0,-117,bracket,-117,bracket,-132);
  }
  c.save(); c.translate(bracket,p.kind===K.WIND?-120:-134);
  if(active && risk) halo(c,0,0,63,tint+'62');
  box(c,-36,-34,72,77,ink,7,ink,3);
  box(c,-35,-37,70,76,colour,7,cream,3);
  const title=['','','BEND','','WIND','JUMP','GATE'][p.kind];
  label(c,title,0,-23,18,tint);
  label(c,''+p.value,0,4,38,cream);
  label(c,jump?'MIN':'MAX',0,28,14,tint);
  c.restore();
  if(p.kind===K.BEND && !bracket) {
    box(c,-25,-87,50,28,ink,3);
    arrow(c,-10,-73,'#ffb54c',1);arrow(c,10,-73,'#ffb54c',1);
  }
}

export function nearBalloon(view,p) {
  const {scale,x,y}=view.point(p.x);
  const settle=clamp((p.x-view.x)/175,0,1);
  const high=clamp(view.h*.318,191,368);
  const size=clamp(.23+.85*sqrtScale(scale),.48,1.09)*(view.portrait?1.36:1);
  const bob=sin(view.clock*.0029+p.i*.94)*10*view.motion;
  const center=max(view.h*(view.portrait?.274:.236),y-high+settle*94+bob);
  return {x:x+sin(p.i+view.clock*.001)*3.1*view.motion, y:center, size};
}
const sqrtScale = v => Math.sqrt(max(.01,v));

export function drawBoards(c,view,t,assets,clock,quality,over=false) {
  const s=t.state, motion=view.motion;
  const x=t.x;
  for(let i=t.posts.length-1;i>=0;i--) {
    const p=t.posts[i], d=p.x-x;
    if(d > 216 || d < -135 || p.kind===K.FORK) continue;
    const selected=t.selected(p);
    const alt=selected?0:abs(p.lane);
    const q=view.point(p.x,alt);
    if(q.x>view.w+156||q.x< -150) continue;
    const remaining=p.lane?t.forks[abs(p.lane)-1].x-x:0;
    if(!selected && remaining<=0) continue;
    if(p.kind===K.RAIN) {
      if(!over || t.done(p) || !selected || d< -t.reach-4 || d>137) continue;
      const a=nearBalloon(view,p);
      const near=abs(d)<=t.reach;
      const ready=abs(d)<=10;
      c.save();
      c.translate(a.x,a.y); c.scale(a.size,a.size);
      c.globalAlpha=clamp((137-d)/17,.02,1);
      if(near) {
        const r=62+4*sin(clock*.008*motion);
        halo(c,0,-5,92,ready?'#fff785d9':'#c3fff5ac');
        c.setLineDash([15,8]); c.lineDashOffset=clock*.025*motion;
        circle(c,0,-3,r,'#0000',ready?'#ffdf58':'#effffb',3.5);
        c.setLineDash([]);
      }
      c.rotate(.09*sin(clock*.0018+p.i)*motion);
      c.drawImage(assets.balloon,-40,-66,80,128);
      if(quality) for(let j=0;j<15;j++) {
        const v=(clock*.0012*motion+noise(j))%1;
        const tx=(noise(j+88)-.74)*v*45-5;
        oval(c,tx,53+v*45,1.4,3.4,'#cdffff',.49);
      }
      if(near) {
        c.rotate(-.09*sin(clock*.0018+p.i)*motion);
        box(c,-36,74,72,26,ready?'#98421a':'#123f6e',6,'#fff6c9',2);
        label(c,ready?'NOW!':'HOSE',0,87,20,cream);
      }
      c.restore();
      continue;
    }
    if(over) continue;
    const sc=clamp(.36+.69*sqrtScale(q.scale),.55,1.12);
    c.save(); c.translate(q.x,q.y-6);
    c.scale(sc,sc); c.globalAlpha=(selected?1:.62*clamp(remaining/24,0,1))*clamp((216-d)/42,.05,1);
    if(p.kind===K.PLANT) planting(c,t,p,abs(d)<=42,!p.value||s.speed<=p.value,clock*motion,assets);
    else if(d> -50) {
      const paired=p.lane>0 && t.posts[p.i+1]?.x===p.x;
      const bracket=paired?-84*clamp((remaining+30)/30,0,1):0;
      board(c,p,t,bracket,clock*motion,d<108,selected);
    }
    c.restore();
  }
}
