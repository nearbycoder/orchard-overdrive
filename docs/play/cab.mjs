import { icon } from '../assets/icons.mjs';
import { STOPS, FORKS, TRIALS, timeOf } from './handbook.mjs';
import { K, SIG } from './train.mjs';

function dial() {
  let ticks='';
  for(let j=0;j<=34;j++) {
    const color=j>27?'#ff774d':j>17?'#ffcb67':'#fff0c1';
    const width=j%4?1.6:3.2, top=j%4?22:28;
    ticks+='<path transform="rotate('+(-119+7*j)+' 80 80)" d="M80 16v'+(top-16)+'" stroke="'+color+'" stroke-width="'+width+'"/>';
  }
  return `<div class="dial" role="group" aria-label="Speedometer">
    <svg viewBox="0 0 160 160" aria-hidden="true" class="dial-face">
      <circle cx="80" cy="80" r="76" fill="#113945" stroke="#102833" stroke-width="7"/>
      <circle cx="80" cy="80" r="73" stroke="#ffde90" stroke-width="4" fill="none"/>
      <circle cx="80" cy="80" r="66" stroke="#7aa59d" fill="none" stroke-width="1.5"/>
      ${ticks}<g id="needle"><path d="m80 11 5 28h-10Z" fill="#ff5935" stroke="#fff0b1" stroke-width="1.5"/></g>
    </svg>
    <span class="dial-read"><b id="speed">84</b><small>KM/H</small></span>
    <span id="gear">COAST</span>
  </div>`;
}

const controls=[
  ['power','Power','W','RT'],['brake','Brake','S','LT'],
  ['switch','Switch','X','X'],['hose','Hose','Space','A'],['boost','Boost','Shift','Y'],
];

function control([id,label,key,pad]) {
  return `<button type="button" class="drive-btn ${id}" data-drive="${id}" id="b-${id}"
   aria-keyshortcuts="${key}" tabindex="-1"><span class="drive-symbol">${icon(id,29)}</span>
   <span id="text-${id}">${label}</span><kbd class="shortcut" data-pad="${pad}" data-key="${key}">${key}</kbd>
  </button>`;
}
function paint(el,str) {
  const text=String(str);
  if(el.textContent!==text) el.textContent=text;
}
const byId=id=>document.getElementById(id);
const visible=(el,val)=>{ if (el.hidden===!!val) el.hidden=!val; };

export class Cab {
  constructor(root,pace) {
    this.root=root;
    this.pace=pace;
    root.innerHTML=`
      <h1 class="sr-only">Driving controls</h1>
      <div class="hud-row">
        <div class="route-plate hud-plate">
          <div class="route-name"><span id="leg"></span><strong id="dest"></strong><span id="rem"></span></div>
          <div id="rail"><div id="trail"></div><div id="best-dot" hidden></div><div id="engine-dot"></div></div>
        </div>
        <div class="cargo-plate hud-plate">
          <span class="gauge-item hearts">${icon('shield',22)} <b id="hull" role="img"></b></span>
          <span class="gauge-item water" role="group" aria-label="Water">${icon('hose',20)}<b id="water"></b></span>
          <span class="gauge-item fruit" role="group" aria-label="Fruit">${icon('fruit',22)}<b id="fruit"></b></span>
          <span class="gauge-item plant" id="plant-stat" role="group" aria-label="Planted">${icon('plant',21)}<b id="planted"></b></span>
        </div>
        <div class="dust-plate hud-plate" id="storm">${icon('storm',24)}<div><small id="front">DUST BEHIND</small><b id="lead"></b></div></div>
        <button class="circle ink" id="sound-live" data-action="mute" aria-label="Mute"></button>
        <button class="circle ink" data-action="pause" aria-label="Pause">${icon('pause')}</button>
      </div>
      <div class="dispatch">
        <div id="alert" hidden></div>
        <span id="spoken" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></span>
        <div id="instruction" hidden></div>
      </div>
      <div class="drive-pad">
        <div class="traction">${dial()}${controls.slice(0,2).map(control).join('')}</div>
        <div class="implements">${controls.slice(2).map(control).join('')}</div>
      </div>
      <div class="press-meter" id="meter"><span id="fill"></span><strong id="pressure"></strong></div>
      <div id="runtime" role="group" aria-label="Express time">
        <span id="timer"></span><span id="gap" hidden aria-description="Time against your best in seconds. Negative means ahead."></span>
      </div>`;
    this.els={};
    for(const el of root.querySelectorAll('[id]')) this.els[el.id]=el;
    this.last='';
    this.hintKey='';
    this.plotCount=0;
  }
  setup(t,prefs) {
    this.last='';
    this.hintKey='';
    const s=t.state,e=this.els;
    paint(e.instruction,'');visible(e.instruction,false);
    paint(e.spoken,'');
    paint(e.dest,s.trial?TRIALS[s.trial][0]:STOPS[s.stage]);
    paint(e.leg,s.stage===8?'#'+s.seed:'0'+(s.stage+1));
    this.plotCount=t.posts.filter(p=>p.kind===K.PLANT).length;
    visible(e['plant-stat'],this.plotCount);
    e.rail.querySelectorAll('i').forEach(n=>n.remove());
    for(const p of t.posts) {
      if(p.kind===K.RAIN || p.lane<0) continue;
      const dot=document.createElement('i');
      dot.style.left=p.x*100/t.length+'%';
      dot.className=p.kind===K.PLANT?'green':p.kind===K.FORK?'fork':'';
      e.rail.appendChild(dot);
    }
    this.mute(prefs);
    this.update(t,prefs);
  }
  mute(prefs) {
    const button=this.els['sound-live'];
    button.innerHTML=icon(prefs.muted?'mute':'sound');
    button.setAttribute('aria-label',prefs.muted?'Unmute':'Mute');
  }
  event(s) {
    if(s.signal & SIG.FAST) this.hotPlot=90;
  }
  driver(input) {
    for(const k of this.root.querySelectorAll('.shortcut')) paint(k,input==='pad'?k.dataset.pad:k.dataset.key);
  }
  message(el,kind,main,sub,tag='') {
    const str=kind+'|'+main+'|'+sub+'|'+tag;
    if(el.dataset.id===str) return;
    el.dataset.id=str;
    el.className=kind;
    el.innerHTML=main?`<b>${main}</b>${sub?'<span>'+sub+'</span>':''}${tag?'<em>'+tag+'</em>':''}`:'';
    visible(el,main);
  }
  update(t,prefs) {
    const e=this.els, s=t.state, x=t.x;
    const {danger,plot,rain,points}=t.ahead();
    const a=this.els.alert, note=this.els.instruction;
    const driving=s.boost?'OVERDRIVE':s.braking?'BRAKING':s.throttle?'POWER':'COAST';
    paint(e.speed,s.speed); paint(e.gear,driving);
    e.needle.setAttribute('transform','rotate('+(-119+s.speed*1.4)+' 80 80)');
    const remain=Math.ceil(Math.max(0,t.length-x));
    paint(e.rem,remain+' m');
    e.rail.style.setProperty('--pos',Math.min(100,x/t.length*100)+'%');
    paint(e.lead,Math.max(0,Math.ceil(t.lead))+' m');
    const surge=t.squall>24;
    paint(e.front,surge?'DUST SURGE':'DUST BEHIND');
    e.storm.classList.toggle('surge',surge);
    e.storm.classList.toggle('danger',t.lead<64);
    const hullMax=s.kit&4?5:4;
    if(e.hull.dataset.health!==s.hull+'/'+hullMax) {
      e.hull.dataset.health=s.hull+'/'+hullMax;
      e.hull.innerHTML=Array.from({length:hullMax},(_,i)=>'<i class="'+(i>=s.hull?'lost':'')+'"></i>').join('');
      e.hull.setAttribute('aria-label','Hull '+s.hull+' of '+hullMax);
    }
    paint(e.water,s.water); paint(e.fruit,s.fruit);paint(e.planted,s.planted+'/'+this.plotCount);
    e.fill.style.width=(s.boost?Math.min(100,s.boost/((s.kit&32)?2.4:1.71)):s.charge)+'%';
    paint(e.pressure,s.boost?'OVERDRIVE':s.charge===100?'READY':'BOOST '+s.charge+'%');
    const isPlant=plot && Math.abs(plot.x-x)<=42;
    const needsSlow=isPlant && plot.value && s.speed>plot.value;
    const catchable=rain && Math.abs(rain.x-x)<=t.reach;
    const hose=e['b-hose'], lever=e['b-switch'], power=e['b-power'];
    power.classList.toggle('latched',!!s.throttle);
    power.setAttribute('aria-pressed',String(!!s.throttle));
    paint(e['text-power'],s.throttle?'Coast':'Power');
    paint(e['text-hose'],isPlant?'Plant':catchable?'Catch':s.water?'Water':'Hose');
    hose.setAttribute('aria-description',isPlant?'Plant with hose':catchable?'Catch rain with hose':s.water?'Water next car with hose':'Hose');
    lever.setAttribute('aria-description',points?'Throw the switch to select the other line':'Choose a line within 190 m of a fork');
    hose.classList.toggle('ready',!!(isPlant&&!needsSlow || catchable));
    lever.classList.toggle('ready',!!points);
    paint(e['text-switch'],points?(t.high(points.lane)?'Upper':'Lower'):'Switch');
    e['b-boost'].classList.toggle('ready',s.charge===100||!!s.boost);
    e['b-brake'].classList.toggle('latched',s.braking>0);
    e.meter.classList.toggle('ready',s.charge===100);
    paint(e.timer,s.stage===8?timeOf(s.tick):'');
    visible(e.runtime,s.stage===8);
    const comparison=s.stage===8&&this.pace.compare(t);
    visible(e['best-dot'],comparison);
    visible(e.gap,comparison&&comparison.ready);
    if(comparison) {
      e['best-dot'].style.left=(100*comparison.fraction)+'%';
      const ticks=comparison.delta;
      paint(e.gap,(ticks>0?'+':ticks<0?'−':'±')+(Math.abs(ticks)/60).toFixed(2));
      e.gap.classList.toggle('ahead',ticks<=0);
    }

    const d0=danger?danger.x-x:Infinity;
    const dp=plot?plot.x-x:Infinity;
    const dr=rain?rain.x-x:Infinity;
    // A turnout can open while we're still braking for the previous board.
    // Keep the immediate instruction until the wheels have crossed it.
    const focusPlot=dp<151 && dp<=d0;
    const focusHazard=d0<143;
    const showSwitch=points&&(!focusPlot||plot.x>points.x)&&(!focusHazard||danger.x>points.x);
    if(showSwitch) {
      const pair=FORKS[points.value], high=t.high(points.lane);
      this.message(a,'fork-plate',icon('switch',19)+' Switch',
        '<strong class="'+(high?'on':'')+'">↑ '+pair[0]+'</strong><strong class="'+(!high?'on':'')+'">↓ '+pair[1]+'</strong>',
        Math.max(0,Math.ceil(points.x-x))+' m');
    } else if(focusPlot) {
      const slow=plot.value && s.speed>plot.value;
      this.message(a,slow?'warning':'planting',slow?'BRAKE TO PLANT':isPlant?'PLANT NOW':'PLANT AHEAD',
        slow?plot.value+' km/h max':isPlant?'Use the hose':plot.value?plot.value+' km/h max':'Hose in the ring',dp>42?Math.ceil(dp)+' m':'');
    } else if(focusHazard) {
      const jump=danger.kind===K.JUMP;
      const good=jump?s.speed>=danger.value:s.speed<=danger.value;
      const type=['','','BEND','','GUST','JUMP','GATE'][danger.kind];
      const cue=s.boost?'SHIELDED':good?'STEADY':jump?'POWER':'BRAKE';
      this.message(a,good||s.boost?'safe':'warning',cue,type+' · '+danger.value+(jump?' MIN':' MAX'),Math.max(0,Math.ceil(d0))+' m');
    } else if(t.lead<60 && s.front>s.speed) {
      this.message(a,'warning','DUST CLOSING',s.charge===100?'Use boost':s.throttle?'Hold your speed':'Tap Power');
    } else if(catchable) {
      this.message(a,'rain-alert',absRound(dr)<=10?'PERFECT RANGE':'CATCH RAIN','Tap hose');
    } else this.message(a,'','','');
    let hint='';
    if(prefs.hints && s.stage===0) {
      if(x<139&&!s.caught&&!catchable) hint='Tap the blue hose when the ring appears.';
      else if(x<208&&s.caught&&!catchable&&s.water) hint='Tap again between balloons to water the tree.';
      else if(d0<136 && x<360) hint='Hold Brake to slow down. Release to coast.';
      else if(x>=356 && x<420) hint='Tap Power to go faster. Tap again to coast.';
      else if(showSwitch) hint=t.high(points.lane)?'Upper line set. Two more balloons ahead.':'Tap Switch to take the upper line.';
      else if(s.charge===100&&x<973&&!s.boosts) hint='Boost powers through hazards. Brake cancels it.';
    }
    if(prefs.hints && s.stage===1 && d0<125 && x<238) hint='Stay under the wind limit to keep the cars steady.';
    if(prefs.hints && s.stage===2 && d0<142 && x<246) hint='A jump needs speed. Tap Power to clear it.';
    if(prefs.hints && s.stage===4 && dp<138) hint='Plant with the hose. The seed tank is separate.';
    if(prefs.hints && focusPlot && plot.value && s.boost) hint='Brake out of overdrive. Planting needs a slow train.';
    if(s.trial && s.tick<300) hint=TRIALS[s.trial][1];
    // Do not read the metre countdown to screen readers on every frame.
    const live=(a.dataset.id||'').split('|').slice(0,3).join('|')+hint;
    if(live!==this.last) {
      this.last=live;
      const parts=[...a.querySelectorAll('b, span')].map(n=>n.textContent);
      if(showSwitch)parts.push(t.high(points.lane)?'Upper selected':'Lower selected');
      paint(e.spoken,[...parts,hint].filter(Boolean).join('. '));
    }
    if(hint!==this.hintKey) {
      this.hintKey=hint;
      paint(note,hint);visible(note,hint);
    }
  }
}
function absRound(n) { return Math.round(Math.abs(n)); }
