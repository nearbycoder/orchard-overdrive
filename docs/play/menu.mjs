import { icon } from '../assets/icons.mjs';
import { STOPS, LEG, BEGIN, BRIEF, ARRIVAL, PARTS, FITTINGS, CARS, LIGHTS, lightFor, PUNCHES, TRIALS, controls, support, timeOf, bits } from './handbook.mjs';

const words = ['Sunday','Regular','Redline'];
const title = (n) => n===8?'Express':(n<4?'Outward':'Homeward')+' · '+(n+1)+' of 8';
const button=(action,text,img='',extra='',attr='')=>
  `<button class="action ${extra}" type="button" data-action="${action}" ${attr}>${img?icon(img):''}${text}</button>`;
const roundButton=(action,img,label,extra='')=>
  `<button class="circle ${extra}" data-action="${action}" type="button" aria-label="${label}" title="${label}">${icon(img)}</button>`;
const coffee=`<a class="coffee row" href="${support}" target="_blank" rel="noopener">${icon('coffee',18)}Buy me a coffee</a>`;
const footerBack=button('back','Back','back','','data-main');
const yn=(v)=>v?'On':'Off';
const punched=(s,i)=>(s.stamps & (16<<i))!==0;
function goal(s,stage,arrived=false) {
  if(stage===8) return '';
  const [name,task]=PUNCHES[stage];
  const met=punched(s,stage);
  const prize=arrived&&s.awarded===1?' · +6 fruit':met?' · Punched':' · +6 first time';
  return `<div class="punch-goal ${met?'punched':''}">${icon(met?'star':'ticket',24)}
    <div><b>${name}${prize}</b> ${task}</div></div>`;
}
const noun=(count,singular,plural=singular+'s')=>count+' '+(count===1?singular:plural);
const chip=(val,key,tone='')=>`<span class="chip ${tone}">${icon(key,18)}${val}</span>`;
const toggle=(id,line,on,desc='')=>`<button type="button" data-action="${id}" class="flip" aria-pressed="${on}">
  <span>${line}${desc?'<small>'+desc+'</small>':''}</span><b>${yn(on)}</b></button>`;

export class Menu {
  constructor(game) {
    this.g=game;
    this.root=game.screen;
    this.stock=[0,...[1,2,3,4,5].map(k=>game.scene.stock.icon(k,360).toDataURL('image/webp',.9))];
    this.picked=-1;
    this.page='cars';
    this.district=null;
    this.seed=2718;
    this.challenge=0;
    this.expressSelected=false;
    this.special=false;
    this.digits='';
  }
  draw(id,focus='') {
    const g=this.g;
    const old=this.root.querySelector('.body')?.scrollTop || 0;
    this.root.hidden=false;
    this.root.className=id==='title'?'title':('overlay menu-'+id);
    this.root.innerHTML=this[id]();
    // Keep continuing conversations clear of the departure controls.
    if(id==='shed') {
      const dock=document.createElement('div'), caption=document.getElementById('caption');
      dock.id='crew-dock';
      dock.hidden=caption.hidden;
      dock.innerHTML=caption.innerHTML;
      dock.setAttribute('aria-hidden','true');
      this.root.querySelector('.bar').append(dock);
    }
    const textPage=this.root.querySelector('.body');
    if(textPage&&!textPage.querySelector('button,a,input')) {
      textPage.tabIndex=0;
    }
    const el=(focus && this.root.querySelector('[data-action="'+focus+'"]')) ||
      this.root.querySelector('[data-main]') || this.root.querySelector('button');
    if (focus) {
      const scroller=this.root.querySelector('.body');
      if(scroller)scroller.scrollTop=old;
    }
    if(el) {
      el.focus({preventScroll:true});
      if(focus&&g.driver.kind==='pad') g.driver.focus(el);
    }
  }
  ticket(head,kicker,body,foot,css='',back=true) {
    return `<section class="ticket ${css}" aria-labelledby="headline">
      <header class="bar">
        <div><p class="eyebrow">${kicker}</p><h1 id="headline">${head}</h1></div>
        ${back?roundButton('back','close','Back'):'<img class="seal" src="../assets/signal.svg" alt="">'}
      </header>
      <div class="body">${body}</div>
      <footer class="tail">${foot}</footer>
    </section>`;
  }
  title() {
    const g=this.g, s=g.t.state, saved=g.book.started, quiet=g.prefs.muted;
    const message=!g.book.available?'Storage unavailable. Progress lasts for this tab.':
      g.book.recovered?'Restored the last safe stop.':saved?(s.status===1?'Run saved · '+STOPS[s.stage]+' · '+Math.ceil(g.t.length-g.t.x)+' m left':
      s.finished===8?'All towns in bloom · '+bits(s.stamps&15)+'/4 specials':'Next stop · '+STOPS[s.finished]):'';
    const canSeed=g.requestSeed && s.finished>=8 && s.status!==1;
    return `<div class="title-menu">
      <h1><img class="logo" src="../assets/wordmark.svg" alt="Orchard Overdrive"></h1>
      <div class="title-actions">
        ${message||g.prefs.livery!=='Coral'?'<div class="save-note">'+(message||g.prefs.livery+' paint fitted')+'</div>':''}
        ${button('continue',canSeed?'Express #'+g.requestSeed:saved?'Continue':'Start the engine','play','hot big','data-main')}
        <div class="row">${button('guide','How to play','guide')}${button('settings','Settings','gear')}</div>
      </div>
      </div>
      <div class="title-icons">${roundButton('mute',quiet?'mute':'sound',quiet?'Unmute':'Mute')}
      ${document.fullscreenEnabled?roundButton('full','full','Toggle fullscreen'):''}</div>
      <div class="mastfoot">
        <a class="row" href="../">${icon('ticket',20)}Timetable</a>${coffee}
      </div>`;
  }
  pause() {
    const g=this.g, s=g.t.state;
    return this.ticket('On the brakes',title(s.stage)+' · '+words[s.difficulty],`
      <p class="lead">To ${STOPS[s.stage]} · ${Math.max(0,Math.ceil(g.t.length-g.t.x))} m left</p>
      <p>${s.trial?TRIALS[s.trial][1]:BRIEF[s.stage]}</p>
      ${s.stage===8&&g.book.pace.target?'<p>Blue diamond · your best run of '+timeOf(g.book.pace.previous)+'. A minus sign means you’re ahead.</p>':''}
      ${goal(s,s.stage)}
      <div class="pause-grid">${button('resume','Resume','play','hot','data-main')}
      ${button('retry','Retry run','replay')}
      ${button('guide','How to play','guide')}
      ${button('settings','Settings','gear')}
      ${button('abandon','Rail shed','wrench')}
      ${button('home','Save & title','ticket')}</div>`,
      '<div class="row foot-links">'+coffee+(document.fullscreenEnabled?roundButton('full','full','Toggle fullscreen'):'')+'</div>');
  }
  abandon() {
    return this.ticket('Leave this run?','Return to the rail shed',
      'You keep all previous deliveries, cars and purchases. This unfinished run and its loose fruit will be left behind.',
      footerBack+button('leave','Leave run','back','hot'));
  }
  reset() {
    return this.ticket('Start over?','Clear this browser’s logbook',
      'This permanently clears your journey, cars, upgrades and express records on this device. Your control and sound preferences will stay.',
      footerBack+button('erase','Erase progress','','hot'));
  }
  guide() {
    return this.ticket('Driver’s handbook','Salt Flats Railway · No. 07',
      `<p class="lead">Keep the dust behind you and the glass intact.</p>
      <p>Power stays on until you tap it again or brake. Watch the speed board ahead. Orange means change speed. Green means you’re clear.</p>
      <div class="guide-table">${controls.map(([i,label,key,pad,help])=>`
        <div>${icon(i,23)}<strong>${label}</strong><kbd>${key}</kbd><kbd>${pad}</kbd><p>${help}</p></div>`).join('')}</div>
      <div class="guide-end"><h2>Read the road</h2>
      <p>Bends, crosswinds and low gates have a maximum speed. Jumps have a minimum. A clean pass within 9 km/h of the number earns a bonus. Switching lines changes what’s ahead.</p>
      <h2>Feed the orchard</h2><p>Each catch waters a tree and stores rain. Use the hose again away from balloons to water the next car. Within 10 metres of a balloon you score a perfect catch. The blue lamp marks the next tree.</p>
      <h2>Grow your train</h2><p>Each outward run rescues a tree. Trade your fruit for equipment in the shed. Select two cars to swap their places. A trip home brings new planting boards. Brake to cancel overdrive. Get under the speed limit and use the hose in the ring to plant.</p>
      <h2>Brass tickets</h2><p>Each leg has one optional challenge. Check Pause or the Route tab. Your first punch earns six extra fruit. The first one takes seven balloons on the upper line.</p>
      <p>For an easier drive, choose Sunday in Settings. You can turn on speed, rain and planting assistance separately. Your choices never block a route.</p></div>`,
      footerBack+button('settings','Driving aids','gear'),'wide guide');
  }
  settings() {
    const g=this.g,p=g.prefs,s=g.t.state;
    return this.ticket('Settings','Cab controls',`
      <div class="options">
      <div><h2>Driving</h2>
        <div class="choices">${words.map((v,i)=>`<button type="button" data-action="difficulty-${i}" aria-pressed="${s.difficulty===i}">${v}</button>`).join('')}</div>
        <p class="explain">${['Slower storm, automatic rain and speed help, reinforced final hull point.','Original storm pace and manual controls.','Faster storm, 13 km/h above the regular pace.'][s.difficulty]}</p>
        ${toggle('aid-0','Speed help',!!(s.assists&1)||s.difficulty===0,'Brake at limits and power over gaps.')}
        ${toggle('aid-1','Rain help',!!(s.assists&2)||s.difficulty===0,'Catch nearby rain balloons.')}
        ${toggle('aid-2','Planting help',!!(s.assists&4),'Release stock when the speed is safe.')}
        ${toggle('hints','Driving tips',p.hints)}
        <h2>Display</h2>
        ${g.book.liveries.length>1?
          '<button class="flip" data-action="livery"><span>Engine paint<small>Cycle through your colors.</small></span><b>'+p.livery+'</b></button>':
          '<p class="explain">Punch all eight brass tickets for Bluebell paint. Look for a hidden color in the timetable.</p>'}
        ${toggle('reduced','Reduced motion',p.reduced,'Less sway, spray and shake.')}
        <button class="flip" data-action="performance"><span>Rendering<small>Economy limits drawing to 30 fps.</small></span>
          <b>${({auto:'Auto',full:'Full',low:'Economy'})[p.performance]}</b></button>
      </div><div><h2>Sound</h2>
        ${toggle('mute','Mute all',p.muted)}
        ${[['master','Master'],['music','Music'],['effects','Effects'],['crew','Crew']].map(([k,v])=>`
        <label class="slider"><span>${v}</span><input data-level="${k}" aria-label="${v} volume" type="range" min="0" max="100" step="5" value="${p[k]}"><output>${p[k]}</output></label>`).join('')}
        ${toggle('captions','Crew captions',p.captions)}
        <h2>Logbook</h2>
        <p class="explain">${g.book.available?'Progress and settings save in this browser.':'Storage is blocked. Progress lasts until you close this tab.'}</p>
        ${g.book.started?'<button class="text-link" data-action="reset">Clear progress…</button>':''}
      </div>
      </div>`,button('back','Done','check','sea','data-main'),'wide settings');
  }
  arrival() {
    const g=this.g,t=g.t,s=t.state;
    const car=CARS[s.newcomer];
    const express=s.stage===8;
    const trial=s.trial?TRIALS[s.trial]:null;
    const head=trial?(s.awarded?'Ticket punched':'Special service'):express?(s.fastest?'New express record':'Express delivered'):
      s.stage===3?'The return address':car?car.short+' aboard':s.stage===7?'The last tree':s.stage<4?STOPS[s.stage]+' reached':STOPS[s.stage]+' planted';
    const remark=trial?trial[1]:express?'Every fork changes the time on your ticket. Try another seed or run this one again.':ARRIVAL[s.stage];
    const sub=title(s.stage)+' · '+(express?'#'+s.seed:STOPS[s.stage]);
    const badge=s.result===2?'Clean run':'Delivered';
    const last=express?g.book.pace.last:null;
    let record='';
    if(last&&last.tick===s.tick) {
      const delta=last.tick-last.before;
      const diff=(Math.abs(delta)/60).toFixed(2)+' s';
      record=!last.before?'First time here. Race the blue diamond on your next run.':
        delta<0?'Personal best · '+diff+' faster than '+timeOf(last.before):
        delta>0?diff+' behind your best of '+timeOf(last.before):'Right on time. You matched your best here.';
    }
    return this.ticket(head,sub,`
      ${car?`<div class="car-feature"><img src="${this.stock[s.newcomer]}" alt=""><div>
        <p class="eyebrow">New railcar</p><h2>${car.name}</h2><p>${car.text}</p></div></div>`:''}
      ${trial?`<p class="lead">${trial[0]} · ${s.awarded?'Passed':'Try again'}</p>`:''}
      <p class="narrative">${remark}</p>
      ${trial&&s.awarded===1?`<div class="punch-goal punched">${icon('wrench',28)}<div><b>${PARTS[s.trial+9][0]} unlocked · +20 fruit</b>${PARTS[s.trial+9][2]}</div></div>`:''}
      <div class="scoreline">${chip(timeOf(s.tick),'clock')}${chip(s.caught+' rain','hose')}
        ${chip(s.close+' close','star')}${s.planted?chip(s.planted+' planted','plant'):''}
        ${chip('+'+s.prize+' fruit','fruit','special')}</div>
      <p class="result-line">${badge} · ${noun(s.perfect,'perfect catch','perfect catches')} · ${noun(s.hits,'hit')}${s.attempts?' · '+noun(s.attempts,'loop'):''}</p>
      ${record?'<p class="lead">'+record+'</p>':''}
      ${goal(s,s.stage,true)}`,
      (express?button('retry','Repeat','replay'):'')+
      (trial&&s.awarded===1?button('fittings','Fittings','wrench','sea'):'')+
      button(s.stage===7?'bloom':'shed',s.stage===7?'See the bloom':'Rail shed',s.stage===7?'plant':'next','hot','data-main'),'arrival',false);
  }
  miss() {
    const s=this.g.t.state,plot=this.g.t.posts[s.target];
    const message=plot.value?'Slow to '+plot.value+' km/h or less and use the hose in the green ring.':'Use the hose when you reach the green ring.';
    return this.ticket('One more approach','The planter is still empty',
      `<p class="lead">${message}</p><p>The siding brings you back 144 metres. The seed tank has its own supply of water.</p>`,
      button('settings','Driving aids','gear')+button('approach','Loop back','replay','hot','data-main'),'',false);
  }
  loss() {
    const g=this.g,t=g.t,s=t.state, dust=s.status===3;
    return this.ticket(dust?'Caught in the dust':'Glass on the rails',title(s.stage)+' · '+STOPS[s.stage],
      `<p class="lead">${dust?'Latch Power between hazards. Tap again to coast.':'Brake for maximum speeds. Power through jumps.'}</p>
      <p>${dust?'The front gains ground while you slow down. A full boost gives you a head start.':'Boost protects the train for a few seconds. Try a different track at the switch.'}</p>
      <div class="scoreline">${chip(Math.floor(t.x)+' m','train')}${chip(s.caught+' caught','hose')}${chip(s.hits+' hits','shield')}</div>`,
      button('shed','Shed','wrench')+button('settings','Aids','gear')+button('retry','Retry','replay','hot','data-main'),'',false);
  }
  ending() {
    const s=this.g.t.state;
    return this.ticket('Every tree came home','Chalk Bend · End of the line',`
      <p class="lead">The fruit on the waybill was a promise.</p>
      <p>At the first spring harvest, Nell takes the old train out once more. This time, people are waiting at every stop. Bram saves her a seat under the orange tree.</p>
      <div class="scoreline">${chip(s.gardens+' gardens','plant')}${chip(s.total_rain+' rain','hose')}${chip(bits(s.medals&255)+'/8 clean','star')}${chip(bits(s.stamps>>4)+'/8 punched','ticket')}</div>
      <p class="result-line">Made by nearbycoder · Built with Blood</p>
      <p>Seed Express and four special services are now on the timetable. Each special opens a new fitting for your train. Your cars, equipment and fruit travel with you.</p>`,
      button('replay-bloom','Watch again','replay')+button('express','Seed Express','ticket','hot','data-main'),'ending',false);
  }
  bloom() {
    return '<div class="endline"><h1 id="headline">Chalk Bend</h1><p>One spring later</p></div>'+
      button('credits','Continue','next','sea','data-main');
  }
  synergy() {
    const t=this.g.t, n=t.state.cars;
    const ids=Array.from({length:n},(_,i)=>t.car(i));
    const linked=(a,b)=>Math.abs(ids.indexOf(a)-ids.indexOf(b))===1;
    const traits=[];
    if (n>=2) {
      traits.push('Dew every '+(ids[0]===2?'6':'9')+' s');
      if(linked(1,2))traits.push('Double orange harvest');
    }
    if(n>=3) traits.push(linked(1,3)?'Double brake charge':'Brake charge');
    if(n>=4) traits.push('Wind limit +'+(ids.at(-1)===4?17:8));
    if(n>=5) traits.push('Fig +'+(ids[0]===5||ids.at(-1)===5?1:2)+' fruit');
    const enabled=t.fittings;
    for(const [i,name] of FITTINGS.entries()) if(enabled&(1<<(i+10)))traits.push(name);
    return traits.map(n=>'<span>'+n+'</span>').join('');
  }
  cars() {
    const t=this.g.t, s=t.state;
    const selected=this.picked>=0?CARS[t.car(this.picked)]:null;
    return `<div class="couplers">
      <div class="engine-chip">${icon('train',29)}<span>Front</span></div>
      ${Array.from({length:s.cars},(_,i)=>{
        const n=t.car(i);
        return `<button class="car-tile" data-action="car-${i}" aria-pressed="${this.picked===i}">
        <img src="${this.stock[n]}" alt="">
        <span>${CARS[n].short}</span></button>`;
      }).join('')}
    </div>
    ${selected?`<div class="detail"><b>${selected.name}</b> · ${selected.text} ${s.cars>1?'Select another car to swap.':''}</div>`:
      '<p class="detail">'+(s.cars>1?'Select two cars to swap their places. The engine is at the front.':CARS[1].text)+'</p>'}
    <div class="traits">${this.synergy()}</div>
    ${this.brief()}`;
  }
  workshop() {
    const t=this.g.t, s=t.state, end=s.finished===8;
    const extra=end&&this.special, enabled=t.fittings;
    const group=extra?PARTS.slice(10):PARTS.slice(0,10);
    return `${end?`<div class="choices shop-index">
        <button data-action="stock" aria-pressed="${!extra}">Parts · ${bits(s.kit&1023)}/10</button>
        <button data-action="fittings" aria-pressed="${extra}">Fittings · ${bits(s.kit>>10)}/4</button>
      </div>`:''}
      ${extra?'<p class="route-tip">Punch a special service ticket, buy the fitting, then position the cars to switch it on.</p>':''}
      <div class="parts">${group.map(([name,img,desc],slot)=>{
      const i=extra?slot+10:slot;
      const price=t.price(i), bought=s.kit & (1<<i), locked=!t.available(i);
      const key=extra?TRIALS[slot+1][0]:'Leg '+t.unlock(i);
      const status=extra&&enabled&(1<<i)?'Active':'Fitted';
      const badge=bought?icon('check',18)+' '+status:locked?icon('lock',17)+(extra?'': ' '+key):icon('fruit',17)+price;
      return `<button data-action="buy-${i}" class="part ${bought?'fitted':''}" aria-disabled="${!!(bought||locked||s.bank<price)}">
       ${icon(img,26)}<span><b>${name}</b>
       ${extra?`<small class="condition">${locked?'Needs '+key:bought&&status!=='Active'?'Change the car order':key}</small>`:''}
       <small>${desc}</small></span><em>${badge}</em></button>`;
      }).join('')}</div>`;
  }
  brief() {
    const g=this.g,t=g.t,s=t.state;
    if(this.expressSelected) {
      const [name,goal]=TRIALS[this.challenge]||['Seed Express #'+this.seed,BRIEF[8]];
      const lighting=LIGHTS[lightFor(this.seed,this.challenge)];
      return `<div class="brief">
        <div class="eyebrow">Express · 2,220 m · ${lighting}</div>
        <h2>${name}</h2><p>${goal}</p>
      </div>`;
    }
    const i=this.district??Math.min(7,s.finished);
    return `<div class="brief">
      <div class="eyebrow">${title(i)}</div>
      <h2>${LEG[i]}</h2>
      <p>${BRIEF[i]}</p>
      ${goal(s,i)}
    </div>`;
  }
  route() {
    const s=this.g.t.state;
    return `<div class="route-summary">${chip(bits(s.medals&255)+'/8 clean runs','star')}${chip(bits(s.stamps>>4)+'/8 brass tickets','ticket')}</div>
      <p class="route-tip">${(s.stamps>>4)===255?'Bluebell engine paint unlocked in Settings.':'Punch all eight tickets for Bluebell engine paint.'}</p>
      <div class="loggrid">${LEG.slice(0,8).map((name,i)=>`
    <button data-action="leg-${i}" class="log-item" aria-pressed="${(this.district??Math.min(s.finished,7))===i}" ${i>s.finished?'disabled':''}>
      <b>${i+1}</b><span>${name}<small>${i?STOPS[i-1]:BEGIN} → ${STOPS[i]}</small></span>
      ${punched(s,i)?'<span class="punch-icon" role="img" aria-label="Brass ticket">'+icon('ticket',21)+'</span>':''}
      ${icon(s.medals&(1<<i)?'star':i<s.finished?'check':i===s.finished?'next':'lock',20)}</button>`).join('')}</div>
      ${this.brief()}`;
  }
  keypad() {
    return this.ticket('Choose a seed','Seed Express · 0001 to 9999',`
      <div class="punchboard">
        <div class="seed-read" role="status" aria-label="Route seed">${this.digits.padEnd(4,'–')}</div>
        <div class="digits">
          ${[1,2,3,4,5,6,7,8,9,'Clear',0,'Erase'].map(n=>
            button(typeof n==='number'?'digit-'+n:n==='Erase'?'rub':'clear',String(n),'','',n===1?'data-main':'')
          ).join('')}
        </div>
      </div>`,footerBack+button('accept','Use seed','check','hot'),'keypad',false);
  }
  expressPage() {
    const {t,book}=this.g,s=t.state;
    const best=book.pace.times[this.seed],all=s.best_ticks;
    const selected=this.challenge;
    return `<div class="express-grid">
      <div>
        <p class="eyebrow">Four forks · 2,220 m · ${LIGHTS[lightFor(this.seed,selected)]}</p>
        <h2>Seed Express</h2>
        <div class="seed-picker">
          ${roundButton('seed-down','minus','Previous seed')}
          <button class="seed-value" data-action="number" title="Enter a seed">${String(this.seed).padStart(4,'0')} <small>Enter seed</small></button>
          ${roundButton('seed-up','plus','Next seed')}
          ${roundButton('shuffle','dice','Random seed')}
        </div>
        <p>${best?'Best on this seed · '+timeOf(best):'A new time to set. Tap the dice to shuffle.'}</p>
        ${all?'<p>Fastest · '+timeOf(all)+' on #'+s.best_seed+'</p>':''}
        ${book.pace.traces.has(selected?'s'+selected:String(this.seed))?'<p>Race your best run. Follow the blue diamond on the progress bar. A minus sign means you’re ahead.</p>':''}
        <p>Each special unlocks a fitting and pays 20 extra fruit on its first punch.</p>
        ${selected?button('no-trial','Use seed','ticket','sea'):'<div class="chip special">'+icon('check',16)+' Seed selected</div>'}
      </div>
      <div><p class="eyebrow">Special services · ${bits(s.stamps&15)}/4</p>
        ${TRIALS.slice(1).map(([title,goal],i)=>`
          <button class="log-item trial" data-action="trial-${i+1}" aria-pressed="${selected===i+1}">
           ${icon(s.stamps&(1<<i)?'star':'ticket',22)}
           <span>${title}<small>${goal}</small><small class="condition">${PARTS[i+10][0]}${s.stamps&(1<<i)?' unlocked':''}${book.pace.times['s'+(i+1)]?' · Best '+timeOf(book.pace.times['s'+(i+1)]):''}</small></span></button>`).join('')}
      </div>
    </div>`;
  }
  shed() {
    const g=this.g,t=g.t,s=t.state, active=this.page;
    const panes=[['cars','Cars','train'],['shop','Upgrades','wrench'],['route','Route','map']];
    if(s.finished===8)panes.push(['express','Express','ticket']);
    const dest=this.district??Math.min(s.finished,7);
    const action=this.expressSelected?(this.challenge?TRIALS[this.challenge][0]:'Express #'+this.seed):'To '+STOPS[dest];
    const body=`<div class="shed-nav">${panes.map(([id,name,img])=>`
      <button data-action="tab-${id}" aria-pressed="${active===id}">${icon(img,19)}${name}</button>`).join('')}
      <div class="bank">${icon('fruit',22)} ${s.bank}<span> fruit</span></div>
      </div><div class="shed-content">${active==='cars'?this.cars():active==='shop'?this.workshop():active==='route'?this.route():this.expressPage()}</div>`;
    return this.ticket('Rail shed',s.finished===8?'All stops restored':(s.finished?STOPS[s.finished-1]:BEGIN)+' · '+s.cars+' orchard car'+(s.cars===1?'':'s'),
      body,roundButton('home','ticket','Title menu')+roundButton('settings','gear','Settings')+
      `<span class="spacer"></span>`+button('depart',action,'play','hot','data-main'),'wide shed',false);
  }
}
