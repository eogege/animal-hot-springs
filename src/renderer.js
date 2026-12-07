import { drawAnimal } from './animals.js';
import { menu } from './data.js';
import { roastSeconds, goldenZone } from './state.js';
import { roomLayout, guestPose, newEmployee, restArrival } from './motion.js';
import { recipeIndex } from './data.js';
import { animals, pools, staff, snacks } from './data.js';

// Surveyed in half-resolution illustration pixels. All art, water masks, actors and taps
// use this single coordinate system, including the two separate wooden foot baths.
const W = 540, H = 960, TAU = 2 * Math.PI;
const rooms = roomLayout.map(room => ({...room,mask:new Path2D(room.water)}));
// The raised balcony and its four timber supports interrupt the painted lake.
const exposedWater = new Path2D();
exposedWater.rect(0,0,W,H);
exposedWater.addPath(new Path2D('M83 459H288V491L244 491L244 513Q239 518 233 513L233 491L195 490L195 500Q190 505 185 501L185 493L166 506V540Q160 545 155 540V518L119 554V587Q113 593 107 588V558L83 546Z'));
function clipWater(c,room) {
  c.clip(room.mask);
  if (room===rooms[1]) c.clip(exposedWater,'evenodd');
}
const nightLamps = [[64,476,44],[328,379,24],[369,580,45],[420,630,25],[415,490,24]];
const pale = ['#edc96b','#faf3dd','#f0b8bf','#9eb16e'];
const backgroundUrls = ['day','night'].map(theme =>
  new URL('../assets/stage_isometric_'+theme+'.webp',import.meta.url)
);
const backgrounds = [new Image(), new Image()];
function ensureBackground(idx) {
  const img = backgrounds[idx];
  if (!img.src) img.src = backgroundUrls[idx];
  return img;
}
ensureBackground(0);
export function decodeStage(theme) {
  const idx = theme === 2 ? 1 : 0;
  const img = ensureBackground(idx);
  const loaded = (img.complete && img.naturalWidth > 0)
    ? Promise.resolve()
    : new Promise((resolve, reject) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => reject(new Error('stage image failed')), { once: true });
      });
  const readyPromise = loaded.then(() => {
    setTimeout(() => ensureBackground(1 - idx), 1500);
    return typeof img.decode === 'function' ? img.decode().catch(() => {}) : undefined;
  });
  const timeout = new Promise(resolve => setTimeout(resolve, 6000));
  return Promise.race([readyPromise, timeout]);
}
const [duckArt, splashArt] = ['duck','splash'].map(name => {
  const image = new Image();
  image.src = new URL('../assets/ui/icon_' + name + '.webp', import.meta.url);
  return image;
});
const ready = img => img.complete && img.naturalWidth > 0;
function ellipse(c,x,y,rx,ry,color,rot=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,rot,0,TAU);
  c.fillStyle = color;
  c.fill();
}
function glow(c,x,y,r,center,edge) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,center); g.addColorStop(1,edge);
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
}
function steam(c,x,y,size,t,seed) {
  for(let i=0;i<3;i++) {
    const p=(t*.22+i/3+seed)%1;
    const xx=x+Math.sin(seed+i*2.3+t*.55)*size*.23;
    const yy=y-p*size*.64;
    c.beginPath();
    c.moveTo(xx,yy);
    c.bezierCurveTo(xx+size*.15,yy-size*.09,xx-size*.12,yy-size*.17,xx+Math.sin(t+i)*3,yy-size*.29);
    c.lineWidth=size*.053;
    c.strokeStyle='rgba(255,253,238,'+(Math.sin(p*Math.PI)*.35)+')';
    c.stroke();
  }
}
function ripples(c,x,y,size,t) {
  for(let i=0;i<2;i++) {
    const p=(t*.47+i/2)%1;
    c.beginPath();
    c.ellipse(x,y,size*(.26+p*.36),size*(.055+p*.07),-.04,-.24,Math.PI*1.64);
    c.strokeStyle='rgba(253,251,223,'+(.76*(1-p))+')';c.lineWidth=1.7-p;c.stroke();
  }
}
function floatBath(c,x,y,bath,i,t) {
  x+=Math.sin(t*.38+i)*1.8; y+=Math.cos(t*.49+i)*.9;
  if (bath===0) {
    ellipse(c,x,y,4.1,3.3,'#c69743');
    ellipse(c,x-.5,y-.8,3.7,3,'#ebbf51');
    ellipse(c,x+1.4,y-3,2.6,1,'#6f905a',-.5);
  } else if (bath===1) {
    ellipse(c,x,y,4.1,2.2,'rgba(255,251,231,.89)');
    ellipse(c,x+3,y-1.1,2.4,1.7,'rgba(255,253,239,.85)');
  } else if (bath===2) {
    ellipse(c,x,y,3.9,1.9,'#eda2ab',-.45+i);
    ellipse(c,x+1.9,y+.3,2.6,1.3,'#fad3cc',i);
  } else if (bath===3) {
    ellipse(c,x,y,4.6,1.6,'#698b59',-.4+i);
    ellipse(c,x+2,y-1.1,3,.8,'#aac17b',-.65+i);
  }
}
function twinkle(c,x,y,r,alpha) {
  c.save(); c.globalAlpha *= alpha;
  c.translate(x,y); c.beginPath(); c.moveTo(0,-r);
  c.quadraticCurveTo(.5,-.6,r*.8,0); c.quadraticCurveTo(.5,.6,0,r);
  c.quadraticCurveTo(-.5,.6,-r*.8,0); c.quadraticCurveTo(-.5,-.6,0,-r);
  c.fillStyle='#fff7c5'; c.fill(); c.restore();
}
function bathWater(c,room,index,bath,t,secret) {
  c.save(); clipWater(c,room);
  if (bath>=0) { c.globalAlpha=.34;c.fillStyle=pale[bath];c.fill(room.mask);c.globalAlpha=1; }
  for (const [x,y] of room.seats) {
    ripples(c,x-2,y+2,room.size*.8,t+index);
    if (bath<0) continue;
    const spread=room.size*(index===2?.29:.57);
    for (let i=0;i<5;i++) {
      const a=i*2.37+.5+Math.sin(t*.15+i)*.15;
      floatBath(c,x+Math.cos(a)*spread,y+Math.sin(a)*spread*.37,bath,i,t);
      if (secret) {
        const pulse = .5+.5*Math.sin(t*2.3+i*2.14);
        twinkle(c,x+Math.sin(a)*spread,y+Math.cos(a)*spread*.32,1.2+pulse*3.5,pulse);
      }
    }
  }
  c.restore();
}
// Each anchor sits on the painted bank or on exposed water, in illustration coordinates.
const ornaments = [
  [[158,657], [246,661]], [[147,601], [313,547]],
  [[306,649], [372,631]], [[227,393], [260,371]],
];
function poolOrnaments(c,id,level,t) {
  if (level < 2) return;
  const [[x,y],[tx,ty]] = ornaments[id];
  const scale = id >= 2 ? .72 : 1;
  c.save();
  c.translate(x,y); c.scale(scale,scale);
  ellipse(c,0,0,10,3,'rgba(78,54,37,.24)');
  glow(c,0,-15,20,'rgba(255,207,106,.6)','rgba(255,193,86,0)');
  c.strokeStyle='#654a35'; c.lineWidth=1.8;
  c.beginPath(); c.arc(0,-23,3,Math.PI,0); c.stroke();
  ellipse(c,0,-14,7,10,'#684937');
  ellipse(c,0,-14,5.8,8.7,'#e8a35d');
  ellipse(c,-1,-14,3.6,8.5,'#ffdb8a');
  for (const yy of [-22,-17,-11,-6]) {
    c.beginPath(); c.moveTo(-4.5,yy); c.quadraticCurveTo(0,yy+1,4.5,yy); c.stroke();
  }
  c.fillStyle='#7b573c'; c.fillRect(-1,-6,2,5);
  if (level >= 3) {
    c.strokeStyle='#b56649'; c.beginPath(); c.moveTo(0,-3); c.quadraticCurveTo(2,1,Math.sin(t+id)*2,4); c.stroke();
    ellipse(c,0,-5,2,1.6,'#c98664');
  }
  c.restore();
  if (level < 4) return;
  c.save();
  c.translate(tx+Math.sin(t*.65+id)*1.4,ty+Math.cos(t*.8+id)*.8);
  c.scale(scale,scale); c.rotate(-.17);
  ellipse(c,0,2,13,4.8,'#725442'); ellipse(c,0,0,13,4.6,'#b78758');
  ellipse(c,0,-.5,10.8,3.2,'#dfb780');
  ellipse(c,-5,-2,3.7,3.4,'#657c69'); ellipse(c,-5,-4,3.9,2,'#f7ebce');
  ellipse(c,-5,-4,2.7,1,'#a87b48');
  c.strokeStyle='#75533e';c.lineWidth=1.2;
  c.beginPath();c.moveTo(-.5,0);c.lineTo(9,-4);c.stroke();
  for (const [cx,cy,tint] of [[1,-1,'#a4b582'],[3.8,-2.4,'#ffedcf'],[6.6,-3.8,'#dfa0a1']])
    ellipse(c,cx,cy,2.2,2.1,tint);
  if (level >= 5) {
    ellipse(c,4,1,3,1.7,'#b98673'); ellipse(c,4,.5,2.5,1.4,'#f3ccc0');
  }
  c.restore();
  if (level < 6) return;
  const [sx,sy] = rooms[id].seats[0];
  const petals = level - 1;
  for (let j=0;j<petals;j++) {
    const phase = (t*.17+j/petals)%1, angle = j*2.4+t*.21;
    const px = sx + Math.cos(angle)*rooms[id].size*.61;
    const py = sy + Math.sin(angle)*rooms[id].size*.2 - 15 + phase*14;
    c.save();c.globalAlpha = Math.sin(phase*Math.PI);
    floatBath(c,px,py,2,j,t);
    glow(c,px+5,py-5,4,'rgba(255,220,124,.69)','rgba(255,220,124,0)');
    twinkle(c,px+5,py-5,2.5,.9); c.restore();
  }
}
function surface(c,x,y,size,room,t,bath) {
  c.save();clipWater(c,room);
  ripples(c,x,y+1,size,t);
  c.beginPath();
  c.moveTo(x-size*.36,y-1);
  c.quadraticCurveTo(x-size*.11,y+size*.1,x+size*.37,y-1);
  c.quadraticCurveTo(x,y+size*.17,x-size*.36,y-1);
  c.fillStyle='rgba(232,250,235,.64)'; c.fill();
  c.beginPath();c.ellipse(x,y,size*.35,size*.065,0,.1,Math.PI-.1);
  c.strokeStyle='rgba(255,252,223,.9)';c.lineWidth=1.3;c.stroke();
  if(bath>=0) floatBath(c,x+size*.35,y+1,bath,1,t);
  c.restore();
}
function drinkBubble(c, actor) {
  const drink = menu[actor.g.drink];
  if (!drink) return;
  const {x, y, size} = actor;
  const top = y - size - 50;
  c.save();
  c.font = 'bold 14px KaiTi,"Microsoft YaHei",sans-serif';
  const width = c.measureText(drink.line).width + 22;
  const left = Math.max(6, Math.min(W - width - 6, x - width / 2));
  const right = left + width;
  c.fillStyle = '#FFF2D9';
  c.strokeStyle = '#5B4334';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(left + 12, top);
  c.quadraticCurveTo((left + right) / 2, top - 2, right - 10, top);
  c.quadraticCurveTo(right + 2, top, right, top + 12);
  c.lineTo(right, top + 29);
  c.quadraticCurveTo(right, top + 40, right - 10, top + 40);
  c.lineTo(x + 5, top + 40);
  c.lineTo(x - 2, top + 47);
  c.lineTo(x - 5, top + 40);
  c.lineTo(left + 10, top + 40);
  c.quadraticCurveTo(left, top + 40, left, top + 29);
  c.lineTo(left, top + 11);
  c.quadraticCurveTo(left, top, left + 12, top);
  c.closePath();
  c.fill();
  c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#5B4334';
  c.fillText(drink.line, left + width / 2, top + 32);
  c.font = '12px KaiTi,"Microsoft YaHei",sans-serif';
  c.fillStyle = '#985F3E';
  c.fillText(drink.name + ' · 声誉 +' + (actor.g.saleRep || 1), left + width / 2, top + 15);
  c.restore();
}
function stepDust(c,a) {
  const age = a.step % 1;
  const [x,y] = a.foot;
  for (let i=0; i<3; i++) {
    const dx = -a.facing*(3+i*2+age*(3+i*1.5)), dy = age*(3+i*2);
    ellipse(c,x+dx,y+1-dy,1+age*2,.8+age, 'rgba(251,225,188,'+(1-age)*.65+')');
  }
}
function splash(c,x,y,size,age) {
  if (age < 0 || age >= 1) return;
  c.save(); c.translate(x,y); c.scale(size/60,size/60);
  c.globalAlpha *= 1-age;
  if (ready(splashArt)) {
    const width = 55 + age*26;
    const height = width*splashArt.naturalHeight/splashArt.naturalWidth * (.5 + .44*Math.sin(Math.PI*age));
    c.drawImage(splashArt,-width/2,-height+5,width,height);
  }
  c.beginPath(); c.ellipse(0,0,9+age*26,2+age*7,0,0,TAU);
  c.strokeStyle = '#fff6dc'; c.lineWidth = 2-age; c.stroke();
  c.restore();
}
function companion(c,x,y,size,t,room,showDuck) {
  const dx = x + size*.34 + Math.sin(t*.9)*2.6, dy = y+2+Math.sin(t*1.8)*1.5;
  if (showDuck && ready(duckArt)) {
    const width = size*.34, height = width*duckArt.naturalHeight/duckArt.naturalWidth;
    c.save(); clipWater(c,room);
    ellipse(c,dx,dy+1,width*.56,1.4,'rgba(239,249,225,.8)');
    c.restore();
    c.save(); c.translate(dx,dy); c.rotate(Math.sin(t*2.1)*.11);
    c.drawImage(duckArt,-width/2,-height+2,width,height); c.restore();
  }
  const p=(t*.42)%1;
  const alpha=Math.sin(p*Math.PI)*.86;
  const mx=x+size*.26+Math.sin(p*5)*5, my=y-size*(.48+p*.55);
  c.save(); c.globalAlpha*=alpha;
  if (Math.floor(t*.42)%2===0) {
    c.fillStyle='#E87E78';
    c.font='bold '+Math.round(size*.22)+'px sans-serif';
    c.fillText('♡',mx,my);
  } else {
    c.fillStyle='#9B6F4F';
    c.font='bold '+Math.round(size*.24)+'px serif';
    c.fillText('♪',mx,my);
  }
  // Cute tiny soap/steam bubble floating beside the bather
  const bp=(t*.55+.4)%1;
  const bx=x-size*.3+Math.cos(bp*4)*3.5, by=y-size*(.3+bp*.5);
  c.globalAlpha=Math.sin(bp*Math.PI)*.72;
  c.beginPath(); c.arc(bx,by,2.2+bp*1.4,0,TAU);
  c.fillStyle='rgba(255,250,240,.75)'; c.fill();
  c.strokeStyle='rgba(244,186,178,.85)'; c.lineWidth=1; c.stroke();
  c.restore();
}
const SVGNS='http://www.w3.org/2000/svg';
const signArt = new Image();
signArt.src = new URL('../assets/ui/sign_closed_hand.webp', import.meta.url);
const plainSignArt = new Image();
plainSignArt.src = new URL('../assets/ui/kit_wood_sign.webp', import.meta.url);
const pillArt = new Image();
pillArt.src = new URL('../assets/ui/kit_pill_cream.webp', import.meta.url);
const brushFont = ' YouYuan,KaiTi,STKaiti,"PingFang SC",sans-serif';
function paperCaption(c,x,y,width,text) {
  c.save();
  if (ready(pillArt)) c.drawImage(pillArt,x-width/2,y-19,width,38);
  c.fillStyle='#5B4334'; c.textAlign='center'; c.textBaseline='middle';
  c.font='bold 16px'+brushFont; c.fillText(text,x,y,width-18); c.restore();
}
function roastMeter(c,elapsed) {
  const x=412,y=443,w=126,h=15;
  const left=x-w/2,progress=Math.min(1,elapsed/roastSeconds);
  c.save();
  if (ready(plainSignArt)) c.drawImage(plainSignArt,left-15,y-30,w+30,66);
  c.fillStyle='#5B4334'; c.textAlign='center'; c.textBaseline='middle';
  c.font='bold 14px'+brushFont; c.fillText('黄金火候 · 点我出炉',x,y-15);
  c.fillStyle='#5B4334'; c.beginPath(); c.roundRect(left-1.5,y-1.5,w+3,h+3,5); c.fill();
  c.fillStyle='#f5ddae'; c.fillRect(left+1,y+1,w-2,h-2);
  const [start,end]=goldenZone;
  c.fillStyle='#da822e'; c.fillRect(left+w*start,y+1,w*(end-start),h-2);
  for (let i=0;i<3;i++) twinkle(c,left+w*start+8+i*10,y+h/2,3.2,1);
  const needle=left+w*progress;
  c.beginPath();c.moveTo(needle-5.5,y-8);c.lineTo(needle+5.5,y-8);c.lineTo(needle,y+4);c.closePath();
  c.fillStyle='#fff6d8'; c.fill(); c.strokeStyle='#5B4334'; c.lineWidth=1.8; c.stroke();
  c.restore();
}
function drawClosedSign(c, x, y) {
  if (!ready(signArt)) return;
  c.save();
  c.translate(x,y); c.rotate(-.045);
  c.drawImage(signArt,-43,-16,86,86*signArt.naturalHeight/signArt.naturalWidth);
  c.restore();
}
const badge=(art)=>'<path d="M-12 8Q-21-7-9-15 5-21 15-10 22 1 10 11l-12 1-7 7 1-8Z" fill="#fff0d2" stroke="#956d4d" stroke-width="1.4"/>'+art;
const smallIcon = name => '<image x="-12" y="-14" width="24" height="24" href="./assets/ui/icon_'+name+'.webp"/>';
const sleepy=badge('<path d="m-9 0 7-1-6 7 7-1m2-15 8-1-7 8 8-1" fill="none" stroke="#6f6878" stroke-width="1.8" stroke-linejoin="round"/>');
const snackArt=badge('<path d="M-10 5Q-12 0-6-3L5-9Q10-10 11-5 7 4-2 7q-7 3-8-2Z" fill="#ac6a61" stroke="#69483b" stroke-width="1.4"/><path d="m1-3 3-2" stroke="#ebcf81" stroke-width="2"/>');
const parcelArt=badge('<g fill="#b98a8e" stroke="#5B4334" stroke-width="1.5"><path d="M-3-6q-8-10-9-4t9 8q-13 9-8 13 8 5 21 0 6-4-7-14 12-5 8-9-4-2-10 6Z"/><path d="M-4-3q4 2 8-1m-5 3-6 7m8-6 4 6" fill="none"/></g>');
const duckLandings = [
  [[171,659],[213,677],[249,655]], [[141,580],[221,535],[308,550]],
  [[324,649],[366,631],[338,646]], [[239,389],[255,372],[265,367]]
];
function drawEncounter(c,state,t,mark,rectHit) {
  const e=state.encounter;
  if (!e) return;
  if (e.kind === 'fever') {
    paperCaption(c,270,185,260,'秘汤狂欢 · 全池双倍收益');
  } else if (e.kind === 'merchant') {
    const y=715+Math.sin(t*2.7)*2;
    mark('merchant',0,90,y,27,'货郎山礼 · 25 橡果换 2 金橡果和 3 声誉',parcelArt);
    paperCaption(c,100,y-32,178,'25 橡果换 2 金 · 3 星');
    rectHit('merchant',0,100,y-32,89,18);
  } else if (e.kind === 'ducks') {
    for (const [id,duck] of e.ducks.entries()) {
      if (duck.tapped && !duck.jump) continue;
      const [cx,cy]=duckLandings[duck.pool][id];
      const x=cx+Math.sin(t*.8+id)*3, y=cy+Math.cos(t*.9+id)*1.6;
      const jump=duck.tapped ? 1-duck.jump/.65 : 0;
      const size=duck.pool<2 ? 38 : 29;
      c.save();
      if (duck.tapped) {
        splash(c,x,y,size+12,jump);
        c.globalAlpha=Math.min(1,duck.jump*4);
      }
      if (ready(duckArt)) {
        const h=size*duckArt.naturalHeight/duckArt.naturalWidth;
        c.translate(x,y-Math.sin(Math.PI*jump)*24); c.rotate(Math.sin(t*2+id)*.065);
        c.drawImage(duckArt,-size/2,-h+3,size,h);
      }
      c.restore();
      if (!duck.tapped) mark('duck',id,x,y-size*.35,20,'戏水的小黄鸭 · '+(id+1));
    }
  }
}
const dropSVG = ['icon_acorn','icon_gold_acorn'].map(name => '<image x="-15" y="-16" width="30" height="30" href="./assets/ui/'+name+'.webp"/>');
function makeOverlay(canvas) {
  const root=document.createElementNS(SVGNS,'svg');
  root.setAttribute('viewBox','0 0 540 960');
  root.setAttribute('aria-label','汤屋互动点位');
  root.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible';
  canvas.after(root);
  return {root,nodes:new Map()};
}
function updateMarks(overlay,marks,canvas) {
  const visited=new Set();
  for(const m of marks) {
    const key=m.action+'/'+m.id;
    visited.add(key);
    let n=overlay.nodes.get(key);
    if(!n) {
      n=document.createElementNS(SVGNS,'g');
      if (m.action !== 'fitting') {
        n.setAttribute('tabindex','0'); n.setAttribute('role','button');
        const {action,id} = m;
        const activate = () => canvas.dispatchEvent(new CustomEvent('stageaction',{detail:{action,id}}));
        n.addEventListener('click', activate);
        n.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) activate();
          }
        });
      }
      overlay.root.append(n);overlay.nodes.set(key,n);
    }
    if(n.getAttribute('aria-label')!==m.label)n.setAttribute('aria-label',m.label);
    if(n._art!==m.art || n._radius!==m.r){
      n.innerHTML=(m.r ? '<circle r="'+m.r+'" fill="transparent" pointer-events="none"/>' : '') + m.art;
      n._art=m.art;n._radius=m.r;
    }
    const tr='translate('+m.x.toFixed(1)+' '+m.y.toFixed(1)+')';
    if(n.getAttribute('transform')!==tr)n.setAttribute('transform',tr);
  }
  for(const [key,n] of overlay.nodes) if(!visited.has(key)){n.remove();overlay.nodes.delete(key);}
}
const decor=[
  '<path d="m-17-4 23-10 13 8-23 12Z" fill="#cd9290" stroke="#7b5c4c"/><path d="m-14-3 19-8m-14 11 19-8" stroke="#f3d5bd"/>',
  '<ellipse cy="3" rx="13" ry="3.5" fill="#805d48"/><path d="M-7-3q-4-5 3-6h5q6 3 4 7-4 6-12 1m12-5 5-2-1 5" fill="#94aaa0" stroke="#625348"/><ellipse cx="8" cy="1" rx="3" ry="2.8" fill="#eddbbb"/>',
  '<path d="m-9-17 20-10m-17 10v24m15-32v21" fill="none" stroke="#795643" stroke-width="2.4"/><path d="m-8-13 7-5 7 2 4 8-4 2-2-3 2 14-12 5V-3l-3 3-3-1Z" fill="#e9acb0" stroke="#986c6e"/><path d="m-2-16 4 6-7 13" fill="none" stroke="#fff1de"/>',
  '<path d="M-18-6q18 12 36 0" fill="none" stroke="#755841"/>'+[-13,0,13].map((x,i)=>'<g transform="translate('+x+' '+(i===1?2:-2)+')"><path d="M0-2v5m0 8v4" stroke="#8b6448"/><ellipse cy="7" rx="4" ry="5.5" fill="#f5b56e" stroke="#ac7952"/></g>').join(''),
];
function weather(c,t,theme,fever) {
  if (fever && theme===0) theme=1;
  const count=([22,58,76][theme]||22)*(fever?2:1);
  for(let i=0;i<count;i++){
    const a=i*12.489;
    const y=((i*43.17+t*(theme===0?2:theme===1?10:13)*(1+(i%4)*.19))%960);
    const x=((i*109.173+Math.sin(t*.38+a)*13+t*(theme===0?1.5:theme===1?6:2.5))%560)-10;
    if(theme===1){
      ellipse(c,x,y,2.8+Math.sin(t+i)*.8,1.25,'rgba(227,139,151,.72)',a+t*.5);
      if(i%4===0)ellipse(c,x+.9,y-.7,1.7,.85,'rgba(255,221,213,.85)',a+t*.5);
    } else if(theme===2)ellipse(c,x,y,1+(i%3)*.35,1+(i%3)*.35,'rgba(248,247,242,'+(.3+(i%4)*.14)+')');
    else ellipse(c,x,y,1.3,1.3,'rgba(255,247,200,'+(.35+.2*Math.sin(t+a))+')');
  }
}
const bursts = [];
export function clearBursts() { bursts.length = 0; }
let lastView = { ox: 0, oy: 0, s: 1 };
export function guestScreenPoint(guest) {
  if (!guest) return;
  const pose = guestPose(guest, rooms[guest.pool]);
  if (pose.opacity <= 0) return;
  return {x:lastView.ox + pose.x*lastView.s, y:lastView.oy + (pose.y-pose.size*.4)*lastView.s};
}
export function spawnBurst(kind, sx, sy) {
  const x = sx == null ? 302 : (sx - lastView.ox) / lastView.s;
  const y = sy == null ? 392 : (sy - lastView.oy) / lastView.s;
  bursts.push({ kind, x, y, born: performance.now() / 1000, seed: Math.random() * 10 });
  if (bursts.length > 24) bursts.shift();
}
function drawBursts(c, t) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i], dur = b.kind === 'perfect' ? 1.15 : .88;
    const age = (t - b.born) / dur;
    if (age >= 1) { bursts.splice(i, 1); continue; }
    if (age < 0) continue;
    const fade = 1 - age;
    c.save();
    if (b.kind === 'bell') {
      for (let r = 0; r < 2; r++) {
        const p = Math.max(0, Math.min(1, age * 1.25 - r * .22));
        if (p <= 0 || p >= 1) continue;
        c.beginPath(); c.arc(b.x, b.y, 12 + p * 54, 0, TAU);
        c.strokeStyle = `rgba(244,189,78,${(1 - p) * .72})`; c.lineWidth = 2.4 - p * 1.6; c.stroke();
      }
      c.font = 'bold 14px serif'; c.fillStyle = `rgba(218,125,44,${fade})`;
      for (let k = 0; k < 3; k++) {
        const ang = -2.2 + k * .65;
        c.fillText('♪', b.x + Math.cos(ang) * (16 + age * 34), b.y + Math.sin(ang) * (14 + age * 28));
      }
    } else if (b.kind === 'celebrate') {
      glow(c, b.x, b.y, 20 + age * 34, `rgba(255,224,132,${fade * .36})`, 'rgba(255,224,132,0)');
      for (let r = 0; r < 2; r++) {
        const p = Math.max(0, Math.min(1, age * 1.3 - r * .25));
        if (p <= 0 || p >= 1) continue;
        c.beginPath(); c.ellipse(b.x, b.y + 8, 12 + p * 34, 4 + p * 11, 0, 0, TAU);
        c.strokeStyle = `rgba(255,250,232,${(1 - p) * .85})`; c.lineWidth = 2 - p; c.stroke();
      }
      for (let k = 0; k < 8; k++) {
        const ang = -Math.PI + (k + .5) * (Math.PI / 8);
        const dist = 10 + age * 34;
        const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - age * 10 + age * age * 26;
        ellipse(c, b.x + dx, b.y + dy, 2.5 * fade + .8, 3.2 * fade + .8, `rgba(222,248,242,${fade * .9})`);
      }
      for (let k = 0; k < 5; k++) {
        const ang = b.seed + k * (TAU / 5) + age * .5;
        twinkle(c, b.x + Math.cos(ang) * (14 + age * 30), b.y - 10 + Math.sin(ang) * (10 + age * 22), 5.5 * fade + 1.5, fade);
      }
    } else if (b.kind === 'perfect') {
      glow(c, b.x, b.y, 26 + age * 46, `rgba(255,196,84,${fade * .48})`, 'rgba(255,196,84,0)');
      c.beginPath(); c.arc(b.x, b.y, 10 + age * 46, 0, TAU);
      c.strokeStyle = `rgba(255,212,102,${fade * .85})`; c.lineWidth = 2.8 * fade; c.stroke();
      for (let k = 0; k < 12; k++) {
        const ang = b.seed + k * (TAU / 12);
        const rad = 12 + age * (36 + (k % 3) * 10);
        const px = b.x + Math.cos(ang) * rad, py = b.y + Math.sin(ang) * rad - age * 14;
        if (k % 2 === 0) twinkle(c, px, py, 5 * fade + 1.5, fade);
        else ellipse(c, px, py, 2.4 * fade + .6, 2.4 * fade + .6, `rgba(247,154,54,${fade})`);
      }
    } else {
      c.beginPath(); c.arc(b.x, b.y, 6 + age * 26, 0, TAU);
      c.strokeStyle = `rgba(246,204,102,${fade * .8})`; c.lineWidth = 2 * fade; c.stroke();
      for (let k = 0; k < 6; k++) {
        const ang = b.seed + k * (TAU / 6);
        twinkle(c, b.x + Math.cos(ang) * (8 + age * 24), b.y + Math.sin(ang) * (8 + age * 24), 4 * fade + 1.2, fade);
      }
    }
    c.restore();
  }
}
function drawFireflies(c, t, alpha) {
  if (alpha <= .08) return;
  for (let i = 0; i < 11; i++) {
    const x = 68 + ((i * 79 + Math.sin(t * .45 + i * 2.1) * 28) % 404);
    const y = 260 + ((i * 63 + Math.cos(t * .38 + i * 1.7) * 22) % 410);
    const pulse = (.35 + .65 * Math.abs(Math.sin(t * 1.6 + i * 1.3))) * alpha;
    glow(c, x, y, 10, `rgba(255,222,126,${pulse * .55})`, 'rgba(255,222,126,0)');
    ellipse(c, x, y, 1.8, 1.8, `rgba(255,244,196,${pulse})`);
  }
}
const instances=new WeakMap();
export function render(canvas,state,t) {
  let view=instances.get(canvas);
  if(!view){view={c:canvas.getContext('2d'),overlay:makeOverlay(canvas),night:state.theme===2?1:0,last:t};instances.set(canvas,view);}
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return [];
  const ratio=Math.min(2.5,window.devicePixelRatio||1);
  const pw=Math.round(width*ratio),ph=Math.round(height*ratio);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const s=Math.min(width/W,height/H),ox=(width-W*s)/2,oy=(height-H*s)/2;
  lastView = { ox, oy, s };
  const c=view.c,theme=state.theme||0;
  c.setTransform(pw/width,0,0,ph/height,0,0); c.clearRect(0,0,width,height); c.translate(ox,oy);c.scale(s,s);
  c.lineCap='round';c.lineJoin='round';
  const dt=Math.max(0,Math.min(.2,t-view.last));view.last=t;
  view.night=Math.max(0,Math.min(1,view.night+(theme===2?1:-1)*dt*1.55));
  if (theme === 2) ensureBackground(1);
  const paintedNight = ready(backgrounds[1]) ? view.night : 0;
  if (view.marginNight !== paintedNight) {
    canvas.closest('.folio')?.style.setProperty('--stage-night', String(paintedNight));
    view.marginNight = paintedNight;
  }
  if(ready(backgrounds[0])&&(view.night<1||!ready(backgrounds[1])))c.drawImage(backgrounds[0],0,0,W,H);
  if(view.night>0&&ready(backgrounds[1])){c.globalAlpha=view.night;c.drawImage(backgrounds[1],0,0,W,H);c.globalAlpha=1;}
  if(theme===1)glow(c,141,235,480,'rgba(255,175,147,.24)','rgba(255,208,162,0)');
  if(view.night>0)for(const [x,y,r] of nightLamps)glow(c,x,y,r,'rgba(255,169,70,'+(view.night*(.18+.07*Math.sin(t*1.35+x)))+')','rgba(247,153,57,0)');
  const hits=[],marks=[];
  function rectHit(action,id,x,y,halfWidth,halfHeight,layer=1) {
    hits.push({action,id,x:ox+x*s,y:oy+y*s,halfWidth:halfWidth*s,halfHeight:halfHeight*s,layer});
  }
  function mark(action,id,x,y,r,label,art='',tapY=y){
    const centerY = art ? y : tapY;
    const radius = Math.max(r*s,22);
    // The painted badges share screen space with bodies and the underlying pool.
    const layer = action === 'stove' ? 3 : art || action === 'duck' ? 2 : action === 'pool' ? 0 : 1;
    hits.push({action,id,x:ox+x*s,y:oy+centerY*s,r:radius,layer});
    if (art && tapY !== y) hits.push({action,id,x:ox+x*s,y:oy+tapY*s,r:radius,layer:1});
    marks.push({action,id,x,y:centerY,r:radius/s,label,art});
  }
  for(let i=0;i<rooms.length;i++){
    const room=rooms[i],open=state.pools[i]>0;
    if(open){
      bathWater(c,room,i,state.baths[i],t,recipeIndex(state.temps[i],state.baths[i])>=0);
      poolOrnaments(c,i,state.pools[i],t);
    }
    else {
      drawClosedSign(c,...room.sign);
      rectHit('pool',i,room.sign[0],room.sign[1]+4,43,19);
    }
    for (const [x,y] of room.seats) hits.push({action:'pool',id:i,x:ox+x*s,y:oy+y*s,r:Math.max(17,room.size*.53*s)});
    mark('pool',i,...room.sign,open?25:37,pools[i].name+(open?' · 汤池浴料':' · 待开汤'));
  }
  // Only the part behind the existing counter is visible above its hand-painted edge.
  c.save(); c.beginPath();c.moveTo(264,353);c.lineTo(341,353);c.lineTo(343,394);c.lineTo(268,422);c.closePath();c.clip();
  const keeper = state.keeper;
  const waking = keeper.mood === 'celebrating';
  const hop = waking ? Math.abs(Math.sin((1-keeper.time/.88)*TAU))*10 : 0;
  drawAnimal(c,2,302,415-hop,44,keeper.mood==='napping'?'napping':'stand',t,view.night>.5); c.restore();
  if (keeper.mood === 'napping') {
    c.save();
    // Cute expanding kawaii sleep bubble by the cat's nose
    const bub = 3.2 + Math.sin(t * 2.1) * 1.9;
    c.beginPath(); c.arc(312, 397, bub, 0, TAU);
    c.fillStyle = 'rgba(232,246,255,.72)'; c.fill();
    c.strokeStyle = 'rgba(130,152,188,.82)'; c.lineWidth = 1.1; c.stroke();
    c.beginPath(); c.arc(311 - bub * .28, 396 - bub * .28, Math.max(.8, bub * .28), 0, TAU);
    c.fillStyle = 'rgba(255,255,255,.92)'; c.fill();
    // Three gently drifting Zzz letters
    for (let k = 0; k < 3; k++) {
      const zp = (t * .38 + k * .33) % 1;
      const za = Math.sin(zp * Math.PI) * .9;
      c.globalAlpha = za;
      c.font = 'bold ' + Math.round(9 + zp * 5) + 'px YouYuan,KaiTi,sans-serif';
      c.fillStyle = view.night > .5 ? '#FFEAB8' : '#7B6478';
      c.fillText(k === 0 ? 'Z' : 'z', 314 + zp * 16 + Math.sin(zp * 5) * 2, 386 - zp * 22);
    }
    c.restore();
  }
  mark('keeper',0,302,392,21,keeper.mood==='napping'?'逗醒猫掌柜':'猫掌柜 · 摇铃揽客');
  const actors=state.guests.map(g=>({...guestPose(g,rooms[g.pool]),g}));
  for(let i=0;i<staff.length;i++) if(state.staff[i]){
    const mood = state.staffMood[i];
    const ai = state.staffAI?.[i] || newEmployee(i);
    const waking = state.staffJoy[i] > 0;
    const hop = waking ? Math.sin(Math.PI*state.staffJoy[i]/.88)**2*8 : 0;
    let pose = mood;
    if (waking) pose = 'stand';
    else if (mood === 'work') pose = ai.mode === 'move' ? 'walking' : ai.mode === 'act' ? 'job' : 'stand';
    actors.push({x:ai.x,y:ai.y-hop,ground:ai.y,size:[44,40,41][i],pose,
      facing:ai.facing,step:ai.step,foot:[ai.x,ai.y],employee:i,opacity:ai.opacity});

  }
  actors.sort((a,b)=>(a.ground??a.y)-(b.ground??b.y));
  for(const a of actors){
    if(!a.opacity)continue;
    const {x,y,size,pose,g}=a;
    c.save();c.globalAlpha=a.opacity;
    const wet = pose==='bathing'||pose==='celebrating';
    if (!wet && a.waterY == null) ellipse(c,x,(a.ground??y)+1,size*.3,size*.07,'rgba(74,54,41,.2)');
    if (pose==='walking') stepDust(c,a);
    if (pose==='celebrating') {
      glow(c, x, y - size * .22, size * .72, 'rgba(255,224,132,.42)', 'rgba(255,224,132,0)');
    }
    drawAnimal(c,g?g.species:staff[a.employee].species,x,y,size,pose,t,view.night>.5,a.facing,a.step,a.waterY,a.blend);
    if (pose === 'job') {
      const p = (t * .8 + a.employee * .25) % 1;
      twinkle(c, x + size * .45, y - size * .8 - p * 4, 2.2, Math.sin(p * Math.PI) * .55);
    }
    if (wet) {
      const room = rooms[g.pool];
      surface(c,x,a.ground,size,room,t+g.id*.19,state.baths[g.pool]);
      if (pose==='celebrating') {
        splash(c,x,a.ground,size,(g.progress*2)%1);
      }
      if (pose==='bathing') {
        splash(c,x,a.ground,size,g.progress*(25+(g.species%4)*1.5)/.72);
        companion(c,x,y,size,t+g.id,room,state.encounter?.kind!=='ducks');
      }
    }
    c.restore();
    if(g){
      const canFeed = g.phase==='rest' && g.progress >= restArrival(g.pool,g.slot) && !g.fed && state.stove.phase==='ready';
      if(g.need || canFeed){
        mark('guest',g.id,x+size*.23,y-size*(wet?.86:1.05),28,animals[g.species].name+' · 送上'+(g.need?g.serviceLabel:'点心'),badge(smallIcon(g.need?'heart':'tea')));
        hits.push({action:'guest',id:g.id,x:ox+x*s,y:oy+(y-size*.39)*s,r:Math.max(22,size*.45*s),layer:2});
      } else if (g.phase==='bathing') {
        mark('pet',g.id,x,y-size*.35,size*.38,animals[g.species].name+' · 轻轻摸摸');
      }
    }else if (state.staffMood[a.employee] !== 'work') {
      mark('wake',a.employee,x+size*.18,y-size*1.05,28,staff[a.employee].name+' · 逗醒',
        pose==='nap'?sleepy:snackArt);
      hits.push({action:'wake',id:a.employee,x:ox+x*s,y:oy+(y-size*.45)*s,r:Math.max(22,size*.45*s),layer:2});
    }
  }
  // One conversation at a time keeps overlapping lounge seats legible.
  const chatting = actors.filter(a => a.g?.phase === 'rest' && a.pose === 'snack' && a.g.drank)
    .sort((a,b) => a.g.progress - b.g.progress);
  if (chatting.length) drinkBubble(c, chatting[0]);
  rooms.forEach((room,i)=>{
    if(state.pools[i])room.seats.forEach(([x,y],j)=>steam(c,x-6,y-1,room.size,t,i+j));
  });
  if(state.stove.phase==='roast'){
    roastMeter(c,state.stove.elapsed);
    for(let i=0;i<12;i++){
      const p=(t*.6+i/12)%1;
      const x=415+Math.sin(i*9+t+p*2)*p*14,y=491-p*40;
      ellipse(c,x,y,1.5*(1-p)+.3,1.8*(1-p)+.1,'rgba(248,172,68,'+(1-p)+')');
    }
  }
  const stoveLabel={cold:'添柴烤制',roast:'黄金火候 · 出炉',ready:'收取炉边小食'};
  mark('stove',0,415,485,42,stoveLabel[state.stove.phase]+snacks[state.stove.snack].name,state.stove.phase==='ready'?badge(smallIcon('check')):'');
  if (state.stove.phase==='roast') rectHit('stove',0,412,443,78,38,3);
  for(const d of state.drops){
    const [x,y]=rooms[d.pool].drops;
    mark('drop',d.id,x+(d.gold?15:-11),y+Math.sin(t*2.7+d.id)*2,28,'拾取'+d.amount+'枚'+(d.gold?'金橡果':'橡果'),dropSVG[Number(d.gold)]);
  }
  // Upgraded lounge details sit on the terrace, tea table, peg rail and lantern gate.
  const fittings=[[107,502],[186,428],[374,395],[386,578]];
  state.furniture.forEach((level,i)=>{if(level)marks.push({action:'fitting',id:i,x:fittings[i][0],y:fittings[i][1],label:'',art:decor[i]});});
  weather(c,t,theme,state.encounter?.kind==='fever');
  drawFireflies(c,t,view.night);
  drawEncounter(c,state,t,mark,rectHit);
  drawBursts(c,t);
  updateMarks(view.overlay,marks,canvas);
  return hits;
}
