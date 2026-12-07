import { sound, unlockAudio } from './audio.js';

const flowers = ['樱花枝', '柚子叶', '雪松果', '暖阳雏菊'];
const souvenirs = [
  ['樱花晴天娃娃', 'sunDoll'], ['迷你招财猫', 'cat'], ['柚子香薰蜡烛', 'candle'],
  ['竹编小团扇', 'fan'], ['雪兔摆件', 'rabbit'], ['温泉小木屐', 'clogs'],
  ['星月风铃', 'chime'], ['草莓和果子挂件', 'berry'], ['小狐狸面具', 'fox'],
  ['暖手炭炉', 'stove'], ['金鱼琉璃铃', 'fish'], ['北极熊雪球', 'globe'],
];
const bubbleTypes = [
  { name:'奶油', score:2, art:'', className:'cream' },
  { name:'金橡果', score:5, art:'icon_gold_acorn.webp', className:'gold' },
  { name:'小鸭', score:8, art:'icon_duck.webp', className:'duck' },
];
const DAY_SPINS = 1, DAY_WISHES = 3, ROUND_MS = 15000, REST_MS = 60000;
const nat = (n, max = 1e12) => Number.isSafeInteger(n) ? Math.max(0, Math.min(max, n)) : 0;
const dateKey = () => new Date().toLocaleDateString('en-CA');
const randomIndex = n => Math.floor(Math.random() * n);

export function createMarket(raw = {}) {
  raw = raw || {};
  const day = dateKey();
  const ids = Array.isArray(raw.souvenirs) ? raw.souvenirs : [];
  const round = raw.round;
  const now = Date.now();
  const roundEnd = nat(round?.end, now + ROUND_MS);
  return {
    day, freeUsed: raw.day === day && raw.freeUsed === true,
    wishUsed: raw.day === day ? nat(raw.wishUsed, DAY_WISHES) : 0,
    souvenirs: [...new Set(ids.filter(id => Number.isInteger(id) && id >= 0 && id < souvenirs.length))],
    spins: nat(raw.spins), wishes: nat(raw.wishes), games: nat(raw.games),
    restingUntil: Math.max(roundEnd ? roundEnd + REST_MS : 0, nat(raw.restingUntil, now + ROUND_MS + REST_MS)),
    spinReady: nat(raw.spinReady, now + 700), wishReady: nat(raw.wishReady, now + 420),
    round: roundEnd ? {end: roundEnd, score: nat(round.score, 1000)} : null,
  };
}
function updateDay(market) {
  const day = dateKey();
  if (market.day === day) return;
  market.day = day;
  market.freeUsed = false;
  market.wishUsed = 0;
}
function awardFlower(state, count) {
  const id = randomIndex(flowers.length);
  state.flowers[id] += count;
  return flowers[id] + ' ×' + count;
}
function spin(ctx, payment) {
  const {state, earn} = ctx, m = state.market;
  const gold = payment === 'gold', cost = m.freeUsed ? 45 : 0;
  if ((gold && state.gold < 1) || (!gold && state.acorns < cost)) return '';
  if (gold) state.gold--;
  else if (cost) state.acorns -= cost;
  else m.freeUsed = true;
  m.spins++;
  const missing = souvenirs.map((_, id) => id).filter(id => !m.souvenirs.includes(id));
  // Golden capsules always contain a missing keepsake until the shelf is full.
  if (missing.length && (gold || Math.random() < .65)) {
    const id = missing[randomIndex(missing.length)];
    m.souvenirs.push(id);
    return '新收藏 · ' + souvenirs[id][0] + '，全局橡果收益 +3%！';
  }
  if (!gold && Math.random() < .45) return '花材礼袋 · ' + awardFlower(state, 2);
  return '橡果礼袋 · +' + earn(gold ? 150 : 32 + randomIndex(26)) + ' 橡果';
}
function wish(ctx) {
  const {state, earn} = ctx, m = state.market;
  if (m.wishUsed >= DAY_WISHES) return '';
  m.wishUsed++;
  m.wishes++;
  const roll = Math.random();
  if (roll < .55) return '池边开花了 · ' + awardFlower(state, 1);
  if (roll < .8) return '橡果暴击 · +' + earn(35 + randomIndex(36)) + ' 橡果';
  if (roll < .92) { state.gold++; return '水光里闪着 +1 金橡果'; }
  if (state.encounter && state.encounter.kind !== 'fever') return '池边开花了 · ' + awardFlower(state, 2);
  if (state.encounter) state.encounter.remaining = Math.max(15, state.encounter.remaining);
  else state.encounter = {kind:'fever', remaining:15, arrival:0};
  return '秘汤狂欢 · 接下来的 15 秒全池双倍收益！';
}
function settleRound(ctx, now) {
  const {state, earn} = ctx, m = state.market;
  if (!m.round || now < m.round.end) return '';
  const {score} = m.round;
  m.round = null;
  m.games++;
  const acorns = earn(score), stars = Math.ceil(score / 10);
  state.rep += stars;
  return '泡泡浴结算 · ' + score + ' 分，+' + acorns + ' 橡果、+' + stars + ' 声誉星，' + awardFlower(state, 1);
}

const uiImage = (file, cls = '') => '<img alt="" draggable="false" class="' + cls + '" src="./assets/ui/' + file + '">';
const machine = '<div class="mk-machine" aria-hidden="true"><div class="mk-dome"><i></i><i></i><i></i><i></i><i></i></div><div class="mk-pedestal"><span>福</span><b></b></div><div class="mk-capsule"><i></i><i></i></div></div>';
const pool = '<div class="mk-well" aria-hidden="true"><i></i><b></b>' + uiImage('icon_flower.webp') + '</div>';
export function marketPage() {
  return `<div class="mk-market" data-market-page>
    <section id="market-gacha" class="mk-card mk-gacha"><div class="mk-feature">${machine}<div><h3>温泉扭蛋机</h3><p>每件纪念物永久增加 3% 橡果收益。金橡果优先摇出未收藏的宝物，集齐后赠大礼袋。</p></div></div>
      <div class="mk-buttons"><button type="button" data-market="spin"></button><button type="button" data-market="gold">${uiImage('icon_gold_acorn.webp')}1 金橡果摇蛋</button></div>
      <output data-mk-result="gacha" class="mk-result"></output>
    </section>
    <section class="mk-card mk-shelf"><div class="mk-heading"><h3>纪念物陈列架</h3><small data-mk-shelf-count></small></div>
      <ol>${souvenirs.map(([name, art], id) => `<li data-gift="${id}"><canvas aria-hidden="true" width="112" height="94" data-mk-art="${art}"></canvas><span>${name}</span></li>`).join('')}</ol>
      <div class="mk-shelf-foot" data-mk-bonus></div>
    </section>
    <section id="market-wish" class="mk-card mk-fountain"><div class="mk-feature">${pool}<div><h3>山谷许愿池</h3><p>投一颗心愿石，等候花材、橡果或秘汤狂欢。</p></div></div>
      <button type="button" data-market="wish"></button><output data-mk-result="wish" class="mk-result"></output>
    </section>
    <section id="market-bubble" class="mk-card mk-bath"><div class="mk-heading"><h3>温泉泡泡浴</h3>${uiImage('icon_duck.webp','mk-duck')}</div>
      <p>戳破奶油泡 +2、金橡果 +5、小鸭 +8。得分换橡果和声誉星，再收一份花材。</p>
      <button type="button" data-market="bubble">来一局泡泡浴（15秒）</button>
      <div class="mk-play" hidden><div class="mk-scoreboard"><b data-mk-time></b><b data-mk-score></b><span data-mk-combo></span></div><div class="mk-water" aria-label="泡泡浴池"></div></div>
      <output data-mk-result="bubble" class="mk-result"></output>
    </section>
  </div>`;
}

// Inked miniatures all share a curved pen line, translucent shadow and muted gouache palette.
function drawKeepsake(canvas) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const ink = '#654b39', cream = '#fff5d8', pink = '#e9a6a0', leaf = '#9daf82', honey = '#e7be74';
  g.scale(2, 2); g.lineWidth = 1.4; g.strokeStyle = ink; g.lineCap = g.lineJoin = 'round';
  function pen(d, fill) {
    const path = new Path2D(d);
    if (fill) {g.fillStyle = fill; g.fill(path);}
    g.stroke(path);
  }
  function oval(x,y,rx,ry,fill,outline=true) {
    g.beginPath(); g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    g.fillStyle=fill; g.fill(); if(outline) g.stroke();
  }
  const eyes = (x, y) => {oval(x-4,y,1,1.3,ink,false);oval(x+4,y,1,1.3,ink,false);};
  oval(28,40,17,2.5,'#c1a27d66',false);
  switch(canvas.dataset.mkArt) {
    case 'sunDoll':
      pen('M27 7 Q24 1 29 3 Q33 5 29 8');
      pen('M23 22 Q21 28 15 35 Q19 40 24 36 Q28 41 32 36 Q36 40 40 35 L32 22Z',cream);
      oval(28,16,10,9,cream); eyes(28,17);pen('M23 24 Q28 26 34 24 L31 28 L24 27Z',pink);
      break;
    case 'cat':
      oval(29,30,11,10,cream);pen('M17 14 L18 4 L26 10 Q30 8 34 10 L40 5 L41 16 Q44 28 29 29 Q16 29 17 14Z',cream);
      pen('M18 5 L24 10 L19 12Z',pink);pen('M40 6 L39 12 L35 10Z',pink);
      eyes(29,18);oval(30,32,5,5,honey);oval(16,23,3,8,cream);pen('M22 26 Q28 29 36 26');
      break;
    case 'candle':
      pen('M16 20 Q28 16 41 20 L39 37 Q29 41 18 37Z','#eed4a3');oval(28,20,12,3,cream);
      pen('M28 18 Q21 14 29 4 Q36 12 28 18Z','#e4a763');oval(28,31,5,5,honey);pen('M28 26 Q30 22 34 24 Q31 27 28 26Z',leaf);
      break;
    case 'fan':
      pen('M18 40 L28 23 L31 25 L21 42Z','#bc9973');pen('M26 31 Q12 28 15 16 Q18 4 31 6 Q45 7 43 19 Q41 30 26 31Z','#e7d39e');
      pen('M26 30 Q22 22 19 16 M26 30 L26 10 M27 30 L35 10 M27 30 L40 17');break;
    case 'rabbit':
      oval(28,30,15,9,cream);pen('M22 24 Q10 3 16 4 Q23 5 27 23Z',cream);
      pen('M27 23 Q25 0 31 4 Q35 8 31 24Z',cream);pen('M17 9 L23 20 M30 9 L29 20');oval(18,28,1.5,1.5,'#9f625e',false);oval(43,28,4,4,cream);break;
    case 'clogs':
      for(const [x,y] of [[4,0],[-9,7]]) {
        g.save();g.translate(x,y);pen('M22 12 Q26 8 34 11 Q39 13 37 18 L29 32 Q26 36 19 32 Q16 30 18 25Z','#ce9c69');
        pen('M18 27 Q22 32 28 31 M21 22 L26 16 L31 23',null);g.restore();
      } break;
    case 'chime':
      pen('M28 2 L28 8 M28 28 L27 38');pen('M15 23 Q16 7 28 8 Q40 8 41 23 Q28 29 15 23Z','#acc5bf');
      pen('M31 12 Q23 13 28 19 Q21 18 23 13 Q26 10 31 12Z',cream);
      pen('M24 32 L33 31 L30 42 L23 42Z',pink);break;
    case 'berry':
      pen('M28 13 Q17 0 24 2 Q34 3 28 13');pen('M14 19 Q19 11 27 16 Q36 10 41 19 Q43 28 28 38 Q14 32 14 19Z',pink);
      pen('M22 13 L26 15 L29 10 L31 15 L36 14 L32 20 L27 17 L23 20Z',leaf);
      pen('M21 22 l1 2 M29 22 l1 2 M35 22 l-1 2 M24 29 l1 2 M30 29 l1 2');break;
    case 'fox':
      pen('M13 7 Q21 8 26 14 L32 14 Q38 8 44 6 L41 23 Q42 31 28 38 Q12 32 14 22Z',cream);
      pen('M16 10 L22 15 L17 16Z',pink);pen('M41 10 L35 15 L40 16Z',pink);
      pen('M17 22 Q21 26 25 24 M32 24 Q35 26 39 21');oval(28,30,2,1.5,ink,false);break;
    case 'stove':
      pen('M19 21 Q16 6 28 7 Q41 6 38 22');pen('M15 21 Q28 16 41 21 L39 35 Q29 42 17 35Z','#bd8e70');
      oval(28,21,13,4,honey);pen('M19 20 L36 23 M20 18 L39 21 M24 24 L30 18 M31 24 L36 18');pen('M21 31 Q28 34 35 31');break;
    case 'fish':
      pen('M28 1 L28 7 M28 31 L28 37');oval(28,19,14,13,'#c9dcd0');oval(26,20,5,3,'#db9372');
      pen('M30 20 L36 16 L35 23Z',pink);pen('M18 16 Q20 10 25 10');pen('M24 34 L32 34 L30 43 L24 41Z',cream);break;
    case 'globe':
      oval(28,22,15,15,'#d0ded4');oval(22,20,3.5,4,cream);oval(34,20,3.5,4,cream);oval(28,25,9,8,cream);eyes(28,24);oval(28,28,2,1.5,ink,false);
      pen('M17 33 L39 33 L42 39 Q31 42 14 39Z','#bd9874');break;
  }
  canvas.dataset.painted = '1';
}
function setText(el, text) { if (el.textContent !== text) el.textContent = text; }
export function updateMarket(container, state) {
  const root = container.querySelector('[data-market-page]');
  if (!root) return;
  const now = Date.now(), m = state.market;
  const today = m.day === dateKey(), free = !today || !m.freeUsed, left = DAY_WISHES - (today ? m.wishUsed : 0);
  const spinBtn = root.querySelector('[data-market=spin]');
  setText(spinBtn, free ? '免费扭蛋 · ' + DAY_SPINS + ' 次' : '45 橡果摇蛋');
  const gachaBusy = m.spinReady > now;
  spinBtn.disabled = gachaBusy || (!free && state.acorns < 45);
  root.querySelector('[data-market=gold]').disabled = gachaBusy || state.gold < 1;
  const wishBtn = root.querySelector('[data-market=wish]');
  setText(wishBtn,left ? '投掷心愿石 · 余 ' + left + ' 次' : '明日再来许愿');
  wishBtn.disabled = !left || m.wishReady > now;
  const count = m.souvenirs.length;
  setText(root.querySelector('[data-mk-shelf-count]'), '已收集 ' + count + ' / 12');
  setText(root.querySelector('[data-mk-bonus]'), '全局橡果收益 +' + count * 3 + '%');
  root.querySelectorAll('[data-gift]').forEach(item => {
    const owned = m.souvenirs.includes(+item.dataset.gift);
    item.classList.toggle('mk-owned',owned);
    item.setAttribute('aria-label',souvenirs[item.dataset.gift][0] + (owned ? '，已收集' : '，待收集'));
    const art = item.querySelector('canvas');
    if (!art.dataset.painted) drawKeepsake(art);
  });
  const start = root.querySelector('[data-market=bubble]'), playing = !!m.round;
  const rest = Math.max(0,Math.ceil((m.restingUntil-now)/1000));
  start.hidden = playing; start.disabled = !!rest;
  setText(start, rest && !playing ? '池面歇息中 · ' + rest + ' 秒' : '来一局泡泡浴（15秒）');
  const field = root.querySelector('.mk-play');
  field.hidden = !playing;
  if (playing) {
    setText(root.querySelector('[data-mk-time]'), Math.max(0,Math.ceil((m.round.end-now)/1000)) + ' 秒');
    setText(root.querySelector('[data-mk-score]'), m.round.score + ' 分');
  }
}

export function bindMarket(container, ctx) {
  const {state, resume, save, notify, isActive} = ctx;
  let slot = 0, lastSpawn = 0, lastHit = 0, combo = 0, session = 0, previousField;
  function announce(type, message) {
    if (!message) return;
    const el = container.querySelector('[data-mk-result="' + type + '"]');
    if (el) el.textContent = message;
    notify?.(message);
  }
  function burst(root, cls) {
    root.classList.remove(cls);
    void root.offsetWidth;
    root.classList.add(cls);
  }
  function addBubble(field, round, now) {
    const slotId = slot++ % 6;
    field.querySelector('[data-slot="' + slotId + '"]')?.remove();
    const roll = Math.random(), kind = roll < .67 ? 0 : roll < .9 ? 1 : 2, type = bubbleTypes[kind];
    const bubble = document.createElement('button');
    bubble.type = 'button';
    bubble.dataset.slot = slotId; bubble.dataset.bubble = kind; bubble.dataset.round = round.end;
    bubble.dataset.expires = Math.min(now + 2900, round.end);
    bubble.className = 'mk-bubble mk-' + type.className;
    bubble.setAttribute('aria-label',type.name + '泡泡，加' + type.score + '分');
    bubble.style.left = (17 + slotId % 3 * 33 + randomIndex(7) - 3) + '%';
    bubble.style.top = (slotId < 3 ? 30 : 73) + '%';
    const skin = document.createElement('span');
    skin.className = 'mk-bubble-skin';
    if (type.art) skin.innerHTML = uiImage(type.art);
    bubble.append(skin);
    field.append(bubble);
  }
  function tick() {
    const m = state.market, now = Date.now();
    if (m.round && now >= m.round.end && isActive() && !document.hidden && resume()) {
      const message = settleRound(ctx, now);
      if (message) { save(); announce('bubble',message); }
    }
    const root = container.querySelector('[data-market-page]');
    if (!root || !container.closest('dialog[open]')) return;
    updateMarket(container,state);
    if(!m.round || document.hidden || !isActive()) return;
    const field = root.querySelector('.mk-water');
    if (session !== m.round.end || previousField !== field) {
      session = m.round.end; previousField = field;
      field.replaceChildren(); slot = randomIndex(6); lastSpawn = lastHit = combo = 0;
      setText(root.querySelector('[data-mk-combo]'),'');
    }
    for (const b of field.querySelectorAll('[data-expires]')) if (+b.dataset.expires <= now) b.remove();
    if (now-lastSpawn >= 560) {
      addBubble(field,m.round,now);
      if (!lastSpawn) addBubble(field,m.round,now);
      lastSpawn = now;
    }
  }
  container.addEventListener('click', e => {
    const button = e.target.closest('[data-market], [data-bubble]');
    if (!button || button.disabled || !resume()) return;
    const m = state.market, now = Date.now();
    const root = button.closest('[data-market-page]');
    if (!root) return;
    updateDay(m);
    unlockAudio();
    if (button.hasAttribute('data-bubble')) {
      if (!m.round || m.round.end !== +button.dataset.round || +button.dataset.expires <= now) return;
      const type = bubbleTypes[+button.dataset.bubble];
      m.round.score += type.score;
      combo = now - lastHit <= 1250 ? combo + 1 : 1; lastHit = now;
      const point = document.createElement('span');
      point.className = 'mk-point'; point.textContent = '+' + type.score;
      point.style.left = button.style.left; point.style.top = button.style.top;
      button.replaceWith(point); setTimeout(() => point.remove(),600);
      setText(root.querySelector('[data-mk-combo]'), combo >= 2 ? '连击 ×' + combo : '');
      sound('water'); save(); updateMarket(container,state);
      return;
    }
    const action = button.dataset.market;
    if (action === 'bubble') {
      if (m.round || m.restingUntil > now) return;
      m.round = {end:now+ROUND_MS,score:0};
      m.restingUntil = m.round.end + REST_MS;
      setText(root.querySelector('[data-mk-result=bubble]'),'');
      save(); tick();
      root.querySelector('.mk-play').scrollIntoView({block:'nearest'});
      return;
    }
    const gacha = action === 'spin' || action === 'gold', card = button.closest('section');
    // A capsule finishes opening before the next purchase can begin.
    const cooldown = gacha ? 'spinReady' : 'wishReady';
    if (m[cooldown] > now) return;
    const message = gacha ? spin(ctx,action) : wish(ctx);
    if (!message) return;
    m[cooldown] = now + (gacha ? 700 : 420);
    burst(card,'mk-active'); sound(gacha ? 'harvest' : 'water');
    save(); updateMarket(container,state); announce(gacha ? 'gacha' : 'wish',message);
  });
  setInterval(tick,220);
}
