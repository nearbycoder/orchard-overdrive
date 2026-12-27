// Small immediate-mode drawing vocabulary shared by the cab and the scenery.
export const PI = Math.PI, TAU = 2 * PI;
export const { sin, cos, exp, sqrt, floor, abs, min, max, round } = Math;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const mod = (n, m) => (n % m + m) % m;
export const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
export const noise = v => { const s = Math.sin(v * 12.9898 + 99.7) * 43758.545; return s - Math.floor(s); };
export const ink = '#102f38', cream = '#fff2cf', coral = '#e84931', teal = '#0c6563', brass = '#ffbd4e';
export function gradient(c, x, y, x2, y2, ...stops) {
  const gr = c.createLinearGradient(x, y, x2, y2);
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
  return gr;
}
export function box(c, x, y, w, h, col, r = 0, edge = '', lineWidth = 1) {
  c.fillStyle = col;
  if (!r && !edge) { c.fillRect(x, y, w, h); return; }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = lineWidth; c.stroke(); }
}
export function circle(c, x, y, r, color, edge = null, lineWidth = 1) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  c.fillStyle = color; c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = lineWidth; c.stroke(); }
}
export function oval(c, x, y, rx, ry, col, theta = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, theta, 0, TAU);
  c.fillStyle = col; c.fill();
}
export function path(c, coords, fill, stroke, lineWidth = 1) {
  c.beginPath(); c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i+1]);
  if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lineWidth; c.stroke(); }
}
export function line(c, color, w, ...coords) { path(c, coords, null, color, w); }
export function label(c, str, x, y, size, color = cream, edge = '', width = 9999) {
  c.font = '800 ' + size + 'px Condensed, sans-serif';
  c.textBaseline = 'middle'; c.textAlign = 'center';
  if (edge) { c.strokeStyle = edge; c.lineWidth = 4; c.strokeText(str, x, y, width); }
  c.fillStyle = color; c.fillText(str, x, y, width);
}
export function sprite(w, h, draw) {
  const can = document.createElement('canvas');
  can.width = w; can.height = h;
  const c = can.getContext('2d');
  c.lineCap = 'round'; c.lineJoin = 'round';
  draw(c);
  return can;
}
export async function loadArt() {
  const keys = ['balloon','sky','salt','dust','mesas','clouds','locomotive','glasshouse',
                'tree1','tree2','tree3','tree4','tree5','stops','garden'];
  const out = {};
  await Promise.all(keys.map(async key => {
    const img = new Image();
    img.src = new URL('../assets/' + key + '.webp', import.meta.url);
    await img.decode();
    out[key] = img;
  }));
  return out;
}

export function drawTree(c,art,kind,x,y,size,lean=0) {
  const index=kind%4;
  c.save();
  c.translate(x,y);c.rotate(lean);
  c.drawImage(art.garden,(index%2)*500,floor(index/2)*458,500,458,
              -size*.5,-size*.916,size,size*.916);
  c.restore();
}

export const fruitTint = ['', '#ff8c18', '#d2d62a', '#ffab66', '#b476cc', '#d75769'];
const fruitPal = [null, ['#ffdc4a','#ffa11a','#d03b0e'], ['#fff177','#c4da30','#699023'],
  ['#fff08e','#ffb451','#e55121'], ['#f2bcdd','#bb69aa','#5c387a'], ['#ffa98c','#d24d68','#782d52']];

function fruitShape(c, n) {
  const [light, mid, dark] = fruitPal[n];
  const shade = c.createRadialGradient(-4,-5,0,0,1,10.3);
  shade.addColorStop(0,light); shade.addColorStop(.55,mid); shade.addColorStop(1,dark);
  c.lineWidth = 1.2; c.strokeStyle = '#5e3b27';
  c.beginPath();
  if (n === 2 || n === 5) {
    c.moveTo(-1,-11); c.bezierCurveTo(-6,-11,-4,-5,-8,0);
    c.bezierCurveTo(-15,15,14,15,8,0); c.bezierCurveTo(4,-6,5,-11,-1,-11);
  } else c.ellipse(0,0,9.4,n === 4 ? 10.3 : 9.2,-.2,0,TAU);
  c.fillStyle = shade; c.fill(); c.stroke();
  if (n === 3) {
    c.beginPath(); c.moveTo(0,-8); c.quadraticCurveTo(4,0,0,7);
    c.strokeStyle='#c4542d'; c.lineWidth=.8; c.stroke();
  }
  line(c,'#523527',1.5,0,-8,-1,-14);
  oval(c,3.4,-11.6,5.1,2.5,'#255b32',-.65);
  oval(c,3.7,-12.3,3.6,1.3,'#a5c748',-.65);
  oval(c,-4,-3,2.7,1.3,'#ffffc4bb',-.8);
}
export function fruitSprite(n) {
  return sprite(104,120,c => { c.scale(4,4); c.translate(13,17); fruitShape(c,n); });
}
export function getFruits() { return [null, ...[1,2,3,4,5].map(fruitSprite)]; }

export function sparkle(c, x, y, r, color) {
  path(c,[x,y-r,x+r*.19,y-r*.2,x+r*.8,y,x+r*.18,y+r*.17,x,y+r,x-r*.17,y+r*.18,x-r*.7,y,x-r*.16,y-r*.18],color);
}
export function halo(c, x, y, r, col) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col); g.addColorStop(1,col.slice(0,7)+'00');
  box(c,x-r,y-r,r*2,r*2,g);
}
