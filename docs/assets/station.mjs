import { CARS, controls } from '../play/handbook.mjs';
import { icon } from './icons.mjs';

const $ = id => document.getElementById(id);
const all = sel => [...document.querySelectorAll(sel)];
for (const el of all('[data-icon]')) el.innerHTML = icon(el.dataset.icon);

function text(tag, copy, cls='') {
  const el = document.createElement(tag);
  el.textContent = copy;
  if (cls) el.className = cls;
  return el;
}

function select(items, active) {
  for (const item of items) item.setAttribute('aria-pressed', String(item === active));
}

const sounds = new Map();
let last, sourceButton;
function quiet() {
  if (last) last.pause();
  if (sourceButton) sourceButton.classList.remove('playing');
  sourceButton = null;
  last = null;
}
function play(key, button) {
  const src = key === 'nell' ? 'media/nell.mp3' : 'assets/audio/' + key + '.mp3';
  const repeat = button && button === sourceButton;
  quiet();
  if (repeat) return;
  if (!sounds.has(key)) sounds.set(key, new Audio(src));
  const clip = last = sounds.get(key);
  clip.volume = key==='nell' ? .94 : .65;
  sourceButton = button;
  button?.classList.add('playing');
  clip.currentTime = 0;
  clip.onended = () => { if (last === clip) quiet(); };
  clip.play().catch(() => {
    if (last !== clip) return;
    quiet();
    $('audio-status').textContent = 'Sound unavailable.';
  });
}
let foley = false;
for (const key of ['whistle','nell']) {
  $(key).addEventListener('click', () => {
    foley = true;
    play(key,$(key));
    $('audio-status').textContent = key==='nell' ? 'Nell says “Hang on to your fruit!”' : 'Train whistle';
  });
}

function show(dialog) {
  quiet();
  dialog.showModal();
  document.documentElement.classList.add('in-dialog');
}
for (const dialog of all('dialog')) {
  dialog.querySelector('[data-dismiss]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('in-dialog'));
}
let openedFilm = false;
$('watch').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !$('cinema').showModal) return;
  e.preventDefault();
  show($('cinema'));
  const film = $('film');
  // WebKit may leave a default track disabled. Respect later choices in the player.
  if (!openedFilm && film.textTracks?.[0]) film.textTracks[0].mode = 'showing';
  openedFilm = true;
  film.play().catch(() => {});
});
$('cinema').addEventListener('close', () => $('film').pause());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { quiet(); $('film').pause(); }
});

const pictures = [
  ['needle-wells','Seven drops',
    'Take the upper line and catch all seven rain balloons for your first brass ticket.',
    'Overdrive on the white salt flats. The switch is set for the upper line.'],
  ['bellwater','A cloud on a string',
    'Catch a balloon to water one tree. Tap the hose again to pass the rain down the train.',
    'A hose arcs out from the pear car and the crew welcomes a fresh catch.'],
  ['sunspoke','The broken trestle',
    'Latch power before a gap. The jump board gives you a minimum speed.',
    'Three greenhouse cars approach a broken bridge with a minimum speed of 104 km/h.'],
  ['crown-nursery','Last call for fruit',
    'The nursery is just beyond the last switch. Something is tucked under the fig roots.',
    'The engine races past the glass dome of Crown Nursery at the end of the outward journey.'],
  ['homeward','Back through the storm',
    'Look for green rings on the way home. The same hose that caught the rain can put down roots.',
    'A new fruit tree sprouts next to the returning five-car train in the evening light.'],
  ['moonrise','The night express',
    'After the story, try seed 1706 under a full moon. Race your best time by keeping ahead of the blue diamond.',
    'The orchard train jumps a gap at 161 km/h as the hose snatches rain under a full moon.'],
];
let stop = 0;
const rows = all('[data-stop]');
function visit(index) {
  stop = (index + pictures.length) % pictures.length;
  select(rows,rows[stop]);
  const [src,title,body,description] = pictures[stop];
  $('shot').src = 'media/' + src + '.webp';
  $('shot').alt = description;
  $('large').src = $('shot').src;
  $('large').alt = description;
  $('gallery-title').textContent = rows[stop].querySelector('span').textContent;
  $('legend').replaceChildren(text('h3',title),text('p',body));
}
rows.forEach((button,i) => button.addEventListener('click', () => visit(i)));
for(const button of all('[data-step]')) button.addEventListener('click',() => visit(stop+Number(button.dataset.step)));
$('enlarge').addEventListener('click',()=>{
  visit(stop);
  show($('gallery'));
});
$('gallery').addEventListener('keydown', e => {
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    visit(stop+(e.key==='ArrowLeft'?-1:1));
  }
});

const ticketKey = 'nearbycoder.orchard-overdrive.sunbird.v1';
const fruits = all('[data-fruit]');
const stamps = all('.holes i');
const clue = [2,3,5];
const origins = ['','Chalk Bend','Needle Wells','Bellwater','Sunspoke','Crown Nursery'];
const directions = [
  'First the dew maker, then the flywheel, then the beekeeper.',
  'One punch. Now find the flywheel, then the beekeeper.',
  'Two punches. Look for the fruit that keeps bees.',
  'Sunbird ticket punched! Take this ticket into the game to paint your engine gold.',
];
let count = 0;
try { if (localStorage.getItem(ticketKey)==='punched') count=3; } catch {}
function showPunch(missed=false) {
  stamps.forEach((el,i) => el.classList.toggle('cut',i<count));
  $('riddle').textContent = (missed?'Try again. ':count===0?'Punch three fruits in order. ':'') + directions[count];
  $('reward').hidden=count!==3;
  $('orchard').classList.toggle('complete',count===3);
}
showPunch();
for(const button of fruits) button.addEventListener('click', () => {
  const i = Number(button.dataset.fruit);
  const car = CARS[i];
  select(fruits,button);
  $('variety').replaceChildren(
    text('p','Car 0'+i+' · '+origins[i],'eyebrow'),text('h3',car.name),text('p',car.text)
  );
  $('car').src='assets/cars/'+i+'.webp';
  if(count===3) return;
  const correct=clue[count]===i;
  count=correct?count+1:Number(clue[0]===i);
  if(correct && foley) play(count===3?'bell':'stamp');
  if(count===3) {
    try { localStorage.setItem(ticketKey,'punched'); } catch {}
  }
  showPunch(!correct && !count);
});

const schemes = all('[data-scheme]');
const touchButtons=['Power','Hold Brake','Hose','Switch','Boost','Pause','Tap'];
function scheme(button) {
  select(schemes,button);
  const n = Number(button.dataset.scheme);
  const table = controls.map(([symbol,label,key,pad,help],i) => {
    const item=document.createElement('div');
    item.className='operation';
    item.innerHTML = icon(symbol,26);
    const command = n===0 ? touchButtons[i] : n===1 ? key : pad;
    if (i===2 && n===0) help='Tap the blue drop or the playfield to catch, water or plant. Hold for easy catches.';
    if (i===5 && n===0) help='Tap Pause at the top of the cab to resume later, retry or open the shed.';
    if (i===6 && n===0) help='Tap any button. Swipe to scroll, and choose two cars to swap their positions.';
    item.append(text('b',label),text('kbd',command),text('p',help));
    return item;
  });
  $('guide').replaceChildren(...table);
}
for (const button of schemes) button.addEventListener('click', () => scheme(button));
scheme(schemes[matchMedia('(pointer: coarse)').matches?1:0]);
