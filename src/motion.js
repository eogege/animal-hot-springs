export const roomLayout = [
  { seats: [[211,665]], size: 65, sign: [208,660], drops: [240,697], water: 'M153 657Q166 635 214 636Q258 636 266 651Q280 677 227 686Q178 693 154 672Z' },
  { seats: [[194,554],[273,538]], size: 65, sign: [250,550], drops: [260,610], water: 'M103 574Q107 558 123 550L180 505L194 489L285 491L363 543Q348 570 305 577Q250 569 220 582L183 587L150 610L108 617Q120 594 103 574Z' },
  { seats: [[329,648],[365,631]], size: 41, sign: [353,643], drops: [380,676], water: 'M308 646Q324 634 346 643Q357 651 335 655Q316 659 308 650ZM345 626Q359 617 379 624Q392 631 373 636Q351 640 345 631Z' },
  { seats: [[249,385]], size: 43, sign: [247,380], drops: [244,431], water: 'M228 372L257 353L272 357L272 381L238 400L228 397Z' },
];

// Ground contacts in the original 540 × 960 illustration. The right-hand covered
// passage connects the two floors. Its concealed sections have zero visibility.
const points = {
  entry:[84,756], stair:[102,712], gate:[125,689], fork:[143,698], bend:[169,711],
  south:[208,720], path:[245,714], pebble:[280,703], terrace:[309,693], east:[343,687],
  lantern:[379,676], approach:[391,659], column:[393,636], porch:[394,614], door:[390,597],
  covered:[393,579,0], rafters:[420,554,0], wing:[439,530,0], stoveDoor:[417,524,0],
  stove:[402,519], outerWall:[450,495,0], outerNorth:[449,441,0], backCorner:[438,390,0],
  backDoor:[414,392,0], wardrobe:[382,416,0], lobbyDoor:[357,432], lobby:[327,451],
  clerk:[294,462], tile:[257,450], alcove:[247,427], privateLip:[245,414],
  stoneLip:[176,695], leftStep:[120,670], bamboo:[115,643], shore:[137,625],
  largeLip:[174,607], farShore:[214,597], cashierShore:[254,597], farLip:[283,589],
  nearBucket:[325,672], farBucket:[386,648],
  benchA:[146,704], benchB:[204,714], benchC:[264,711], benchD:[310,684],
  benchE:[367,672], benchF:[262,439], bell:[129,697]
};
const neighbors = new Map(Object.keys(points).map(name => [name, []]));
for (const chain of [
  'entry stair gate fork bend south path pebble terrace east lantern approach column porch door covered rafters wing',
  'wing stoveDoor stove', 'wing outerWall outerNorth backCorner backDoor wardrobe lobbyDoor lobby clerk tile alcove privateLip',
  'bend stoneLip', 'gate leftStep bamboo shore largeLip farShore cashierShore farLip',
  'terrace nearBucket', 'approach farBucket', 'fork benchA', 'south benchB',
  'pebble benchC', 'terrace benchD', 'lantern benchE', 'tile benchF', 'gate bell'
]) {
  const names = chain.split(' ');
  for (let i = 1; i < names.length; i++) {
    neighbors.get(names[i-1]).push(names[i]);
    neighbors.get(names[i]).push(names[i-1]);
  }
}

const paths = new Map();
function pathBetween(from, to) {
  const key = from + '/' + to;
  if (!paths.has(key)) {
    const seen = new Map([[from, null]]), queue = [from];
    for (let i=0; i<queue.length && !seen.has(to); i++) {
      for (const next of neighbors.get(queue[i])) if (!seen.has(next)) {
        seen.set(next, queue[i]);
        queue.push(next);
      }
    }
    const path = [];
    for (let name=to; name; name=seen.get(name)) path.unshift(name);
    paths.set(key, path);
  }
  return paths.get(key);
}
const seatLips = [['stoneLip'], ['largeLip','farLip'], ['nearBucket','farBucket'], ['privateLip']];
const benches = [['benchA'], ['benchB','benchC'], ['benchD','benchE'], ['benchF']];
const walkSpeed = 62, stride = 12;
const lerp = (a,b,k) => a+(b-a)*k;
function route(from, to) {
  const nodes = pathBetween(from,to).map(key => points[key]), stops = [0];
  for (let i=1; i<nodes.length; i++) {
    stops.push(stops[i-1]+Math.hypot(nodes[i][0]-nodes[i-1][0],nodes[i][1]-nodes[i-1][1]));
  }
  return {nodes, stops, distance:stops.at(-1)};
}
function pointAt(route, distance) {
  const {nodes, stops} = route;
  let i=1;
  while (i < stops.length-1 && stops[i] < distance) i++;
  const a=nodes[i-1], b=nodes[i];
  const k=Math.min(1,Math.max(0,(distance-stops[i-1])/(stops[i]-stops[i-1])));
  return {x:lerp(a[0],b[0],k), y:lerp(a[1],b[1],k), opacity:lerp(a[2]??1,b[2]??1,k),
    facing:b[0]<a[0]?-1:1};
}
function walker(route, progress) {
  const distance=Math.min(1,Math.max(0,progress))*route.distance;
  const at=pointAt(route,distance), foot=pointAt(route,Math.floor(distance/stride)*stride);
  return {...at, ground:at.y, pose:'walking', size:drySize(at.y), step:distance/stride, foot:[foot.x,foot.y]};
}
const drySize = y => Math.min(56,Math.max(39,39+(y-420)*.05));
export const petSeconds = .72;
const jumpSeconds = .55;
const visits = seatLips.map((lips,pool) => lips.map((lip,slot) => {
  const bench=benches[pool][slot], walk=route('entry',lip), rest=route(lip,bench), leave=route(bench,'entry');
  const arrival=jumpSeconds+rest.distance/walkSpeed;
  return {walk,rest,leave,lip:points[lip],bench:points[bench],arrival,restTime:arrival+11.7};
}));
export const walkDuration = (pool,slot=0) => visits[pool][slot].walk.distance/walkSpeed;
export const restArrival = (pool,slot) => visits[pool][slot].arrival/visits[pool][slot].restTime;
export function phaseDuration(g) {
  switch (g.phase) {
    case 'walking': return walkDuration(g.pool,g.slot);
    case 'jumping_in': return jumpSeconds;
    case 'celebrating': return .88;
    case 'bathing': return 25+(g.species%4)*1.5;
    case 'rest': return visits[g.pool][g.slot].restTime;
    case 'leave': return visits[g.pool][g.slot].leave.distance/walkSpeed;
  }
}
function jump(lip, seat, size, p, exiting) {
  // p runs from the bank to the seat in both directions. The water stays fixed
  // as the paws touch down and the body settles to its submerged depth.
  const ground=lerp(lip[1],seat[1],p), blend=Math.max(0,Math.min(1,(p-.42)/.48));
  return {x:lerp(lip[0],seat[0],p),ground, y:ground-4*p*(1-p)*size*.55,
    size:lerp(drySize(lip[1]),size,p), pose:'jumping_in', facing:(seat[0]<lip[0]?-1:1)*(exiting?-1:1),
    opacity:1, blend, waterY:p>.50?seat[1]:null};
}
export function guestPose(g, room) {
  const seat=room.seats[g.slot], v=visits[g.pool][g.slot], p=g.progress;
  const [x,ground]=seat, size=room.size;
  if (g.phase==='walking') {
    const a=walker(v.walk,p);
    if (g.entryWait>0) a.opacity=0;
    return a;
  }
  if (g.phase==='jumping_in') return jump(v.lip,seat,size,p,false);
  if (g.phase==='leave') {
    const a=walker(v.leave,p);
    a.opacity*=Math.min(1,(1-p)*v.leave.distance/12);
    return a;
  }
  if (g.phase==='rest') {
    const elapsed=p*v.restTime;
    if (elapsed<jumpSeconds) return jump(v.lip,seat,size,1-elapsed/jumpSeconds,true);
    if (elapsed<v.arrival) return walker(v.rest,(elapsed-jumpSeconds)/(v.arrival-jumpSeconds));
    const [bx,by]=v.bench;
    return {x:bx,y:by,ground:by,size:drySize(by),opacity:1,pose:g.drank&&elapsed-v.arrival<5?'snack':'stand'};
  }
  const celebrating=g.phase==='celebrating';
  const hop = celebrating ? Math.sin(Math.PI*2*p)**2*.21 :
    Math.sin(Math.PI*(g.joy||0)/petSeconds)**2*.20;
  return {x,y:ground-size*hop,ground,size,pose:g.phase,opacity:1,waterY:ground};
}

export const staffHomes=['fork','clerk','porch'];
export const staffRoam=[['bell','south'],['clerk','alcove'],['porch','lantern']];
export const poolDropSpots=['south','cashierShore','lantern','alcove'];
export const poolServeSpots=['stoneLip','cashierShore','nearBucket','privateLip'];
export function newEmployee(i) {
  const node=staffHomes[i], [x,y]=points[node];
  return {node,goal:node,x,y,mode:'idle',timer:1.5+i*1.2,facing:1,step:0,opacity:1,job:null,targetId:null};
}
const validJobs=[['invite'],['collect'],['serve','feed']];
export function restoreEmployee(i, saved) {
  const ai = newEmployee(i);
  if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.y)) return ai;
  if (!Object.hasOwn(points,saved.node) || !Object.hasOwn(points,saved.goal)) {
    // Pre-route saves could put an employee in water. Resume at the nearest
    // visible waypoint, including the exact waypoint if they were at a station.
    ai.node=ai.goal=Object.keys(points).filter(n=>(points[n][2]??1)===1)
      .reduce((best,n)=>Math.hypot(points[n][0]-saved.x,points[n][1]-saved.y)
        < Math.hypot(points[best][0]-saved.x,points[best][1]-saved.y)?n:best,ai.node);
    [ai.x,ai.y]=points[ai.node];
    return ai;
  }
  const a=points[saved.node], next=pathBetween(saved.node,saved.goal)[1], b=points[next]||a;
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const traveled=Math.hypot(saved.x-a[0],saved.y-a[1]);
  if (Math.abs(traveled+Math.hypot(saved.x-b[0],saved.y-b[1])-length)>.05 || traveled>length+.01) return ai;
  const k=length?traveled/length:0;
  ai.node=saved.node; ai.goal=saved.goal; ai.x=lerp(a[0],b[0],k); ai.y=lerp(a[1],b[1],k);
  ai.opacity=lerp(a[2]??1,b[2]??1,k);
  ai.job=validJobs[i].includes(saved.job)?saved.job:null;
  ai.mode=next?'move':ai.job && saved.mode==='act'?'act':'idle';
  ai.facing=saved.facing===-1?-1:1;
  if (Number.isFinite(saved.step)) ai.step=Math.max(0,saved.step)%2;
  if (Number.isFinite(saved.timer)) ai.timer=Math.max(0,Math.min(4,saved.timer));
  ai.targetId=Number.isSafeInteger(saved.targetId)?saved.targetId:null;
  return ai;
}
export function sendEmployee(ai, goal, job=null, targetId=null) {
  ai.goal=goal; ai.job=job; ai.targetId=targetId; ai.mode='move';
}
export function moveEmployee(ai, distance) {
  while (ai.node!==ai.goal && distance>0) {
    const next=pathBetween(ai.node,ai.goal)[1], from=points[ai.node], dest=points[next];
    const dx=dest[0]-ai.x, dy=dest[1]-ai.y, left=Math.hypot(dx,dy), travel=Math.min(distance,left);
    if (Math.abs(dest[0]-from[0])>.15*Math.abs(dest[1]-from[1])) ai.facing=dest[0]>from[0]?1:-1;
    if (travel===left) {
      ai.x=dest[0]; ai.y=dest[1]; ai.node=next; ai.opacity=dest[2]??1;
    } else {
      ai.x+=dx*travel/left; ai.y+=dy*travel/left;
      ai.opacity=lerp(ai.opacity,dest[2]??1,travel/left);
    }
    ai.step=(ai.step+travel/stride)%2;
    distance-=travel;
  }
  if (ai.node!==ai.goal) return false;
  ai.mode=ai.job?'act':'idle';
  ai.timer=ai.job?(ai.job==='invite'?1.5:1.25):1.8+Math.random()*1.4;
  return true;
}
