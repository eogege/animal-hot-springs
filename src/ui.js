import { animals, pools, baths, furniture, staff, achievements, temperatures, recipes, recipeIndex, flyers } from './data.js';
import { menu, menuSale, poolStages, poolTitles, poolFee, staffSpeed, staffInterval } from './data.js';
import { sound } from './audio.js';
import { state, price, ready, progress, save, innRank, orderCards, isUnlocked, isTrialLocked } from './state.js';
import { icon } from './icons.js';
import { beginActivity, earnAcorns, isActiveTab } from './state.js';
import { growthPage } from './journal.js';
import { mailPage, updateMailClock, letterPostcard, sendMail, receiveMail } from './mail.js';
import { marketPage, bindMarket, updateMarket } from './market.js';
export { icon };

const $ = (selector) => document.querySelector(selector);
const dlg = $('#drawer');
const panel = $('#panel');
const postcard = $('#postcard');
const themeNames = ['暖日雪樱', '樱花午后', '雪夜秘汤'];
const themeIcons = ['sun', 'flower', 'moon'];
const trackNames = ['五声轻音乐', '泉水叮咚', '落雪微风', '柴火噼啪'];
const trackIcons = ['music', 'water', 'wind', 'fire'];
const titleArtwork = [
  'title_pools.webp', 'title_lounge.webp', 'title_album.webp', 'title_journal.webp',
];
const headers = [
  ['汤池浴料', 'BATH HOUSE'], ['员工装饰', 'INN & KEEPERS'],
  ['萌宠图鉴', 'GUEST BOOK'], ['汤屋手账', 'INN JOURNAL'],
  ['掌柜来信', 'FROM THE INN'], ['山间声景', 'SOUND MIXER'],
];
let handle, current = -1, poolId = 0, resetting = false, lounge = 0, messageUntil = 0;
let lastMarkup = '';
let journalTab = 'today', flowerPair = [];
const journalTabs = [['today','今日手账'],['market','游乐集市'],['mail','山邮飞信']];
const compactNumber = new Intl.NumberFormat('zh-CN', { notation:'compact', maximumFractionDigits:1 });
let stampedRound = null;
let stampTimer;
let guideCard, guideGift = '', giftTimer;
const guideLines = [
  '欢迎来到雪樱浮岛汤屋！点一下<b>「摇铃揽客」</b>，迎接第一位小客人吧。',
  '小客人的心愿冒出来啦。点一下<b>爱心气泡</b>，送上暖心服务吧。',
  '点右侧<b>砖砌暖炉</b>烤一份点心，再点暖炉收好它。',
  '点<b>「汤池浴料」</b>，换个水温或添一份浴料。调温免费哦。',
  '点右上角换到<b>「雪夜秘汤」</b>。我们一起看灯笼，也看看月亮。',
];

function nextTheme() {
  return state.guideStep === 4 && state.theme !== 2 ? 2 : (state.theme + 1) % 3;
}
function renderGuide() {
  const step = state.guideStep;
  if (step < 5) guideGift = '';
  document.body.dataset.guideStep = step;
  const waitingForGuest = step === 1 && !state.guests.some(g =>
    g.need || (!g.served && ['walking','jumping_in','bathing'].includes(g.phase)));
  document.body.classList.toggle('guide-ring-again', waitingForGuest);
  guideCard.hidden = step === 5 && !guideGift;
  if (guideCard.hidden) return;
  guideCard.dataset.step = guideGift ? 'gift' : step;
  let line = guideGift || guideLines[step];
  if (step === 0 && state.visits) line = '雪樱汤屋又开门啦！点一下<b>「摇铃揽客」</b>，和客人打声招呼吧。';
  if (step === 1 && !state.guests.some(g => g.need)) {
    line = waitingForGuest ? '这批客人都安顿好啦。汤池空出座位时，再<b>摇一次铃</b>，等新客人许愿吧。'
      : '让小客人先暖暖身子。等<b>爱心气泡</b>冒出来，就点一下送上服务吧。';
  }
  if (step === 4 && state.theme === 2) line = '窗外已经是雪夜啦。点右上角回到暖日，再换回<b>「雪夜秘汤」</b>，收下掌柜的祝福。';
  if (step === 2 && state.stove.phase === 'roast') line = '指针进入<b>金色区</b>时再点暖炉，就能烤出完美焦香。错过也可以等点心熟透再收。';
  if (step === 2 && state.stove.phase === 'ready') line = '点心熟啦！再点一下<b>砖砌暖炉</b>，收好这份炉边小食。';
  if (step === 3 && dlg.open && current === 0) line = '点一下发光的<b>水温按钮</b>。让第一池泉水换个温度吧。';
  if (guideCard._line === line) return;
  guideCard._line = line;
  const dots = guideCard.querySelector('.guide-count');
  dots.textContent = guideGift ? '开店贺信' : '';
  dots.setAttribute('aria-label', guideGift ? '开店贺信' : `第 ${step+1} 步，共 5 步`);
  if (!guideGift) for (let i = 0; i < 5; i++) {
    const dot = document.createElement('i');
    dot.classList.toggle('done',i <= step);
    dots.append(dot);
  }
  guideCard.querySelector('.guide-line').innerHTML = line;
  guideCard.querySelector('.guide-dismiss').textContent = guideGift ? '翻开成长清单' : '跳过';
}
export function showGuideGift(message, rewarded) {
  guideGift = message;
  if (rewarded) guideGift += `<span class="guide-gift-row"><b>${icon('acorn')} +30 橡果</b><b>${icon('gold')} +1 金橡果</b></span>`;
  clearTimeout(giftTimer);
  giftTimer = setTimeout(() => { guideGift = ''; renderGuide(); }, 10000);
}
function initGuide() {
  guideCard = document.createElement('aside');
  guideCard.className = 'keeper-guide';
  guideCard.setAttribute('aria-label', '猫掌柜引导');
  guideCard.innerHTML = `<span class="guide-portrait"><img src="./assets/animals/ginger_cat.webp" alt=""></span>
    <div class="guide-copy" aria-live="polite" aria-atomic="true">
      <div class="guide-byline"><b>猫掌柜</b><small class="guide-count"></small></div>
      <p class="guide-line"></p>
    </div><button type="button" class="guide-dismiss">跳过</button>`;
  $('.host-note').before(guideCard);
  guideCard.querySelector('button').onclick = () => {
    if (!guideGift) { handle('skipGuide'); renderGuide(); }
    else { guideGift = ''; renderGuide(); openPanel(3); }
  };
  // Modal drawers sit above the stage. Keep a skip control within their focus scope.
  for (const close of [$('#close'), $('.postcard-dismiss')]) {
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'guide-modal-skip';
    skip.textContent = '跳过引导';
    skip.onclick = () => handle('skipGuide');
    close.before(skip);
  }
}

function button(action, id, text, attrs = '') {
  return `<button type="button" data-action="${action}" data-id="${id}" ${attrs}>${text}</button>`;
}
function coins({acorns = 0, gold = 0}) {
  return [[acorns,'acorn','橡果'], [gold,'gold','金橡果']].filter(([n]) => n)
    .map(([n,mark,name]) => `<span class="coin-amt">${icon(mark)}<span aria-label="${n} 枚${name}">${n}</span></span>`).join('');
}
function upgrade(action, i, lv, max) {
  if (lv >= max) return '<span class="ink-tag">已达满级</span>';
  if (isTrialLocked(action, i)) return button('open-redeem', i, '完整版 · 去兑换', 'class="ink-buy trial-locked"');
  const label = lv ? '升至 Lv.' + (lv + 1) : {pool:'开汤', staff:'雇佣', furniture:'布置', menu:'研发上架'}[action];
  const cost = price(action, i);
  const short = state.acorns < cost.acorns || state.gold < cost.gold;
  return button(action, i, `${label} <span class="pay-cost">${coins(cost)}</span>`, `class="ink-buy${short ? ' short' : ''}"`);
}
function section(title, detail = '') {
  return `<div class="leaf-heading"><h3>${title}</h3><small>${detail}</small></div>`;
}
function meter(label, value, target) {
  return `<progress class="ink-meter" aria-label="${label}" max="${target}" value="${Math.min(value,target)}"></progress>`;
}
function portrait(i, cls = '') {
  return `<img draggable="false" class="animal-print ${cls}" src="${animals[i].sprite}" alt="">`;
}
function stat(label, before, after, units = '') {
  return `<div class="grow-stat"><span>${label}</span><b>${before}</b>${after == null ? '' : `<i aria-label="提升至">→</i><strong>${after}</strong>`}<small>${units}</small></div>`;
}
function poolEvolution(id,level) {
  const current = poolStages.findLastIndex(s => level >= s.level);
  const next = poolStages[current+1];
  const active = current === 0 ? poolStages[0].passive : poolStages.slice(1,current+1).map(s => s.passive).join(' · ');
  const shortPerks = ['基础泡汤','稀客 +18%','双星 30%','金果 25%'];
  const ladder = poolStages.map((s,j) => `<li title="${poolTitles[id][j]} · ${s.passive}" class="${j === current ? 'current' : j < current ? 'past' : ''}"><i></i><b>Lv.${s.level}</b><span>${s.name}</span><em>${shortPerks[j]}</em></li>`).join('');
  const decoration = [[2,'池畔点亮暖灯'],[4,'水面添茶点托盘'],[6,'池边落樱伴金光']].find(([threshold]) => threshold > level);
  return `<ol class="grow-stages" aria-label="汤池四阶进化">${ladder}</ol>
    ${active ? `<p class="grow-passive">已生效 · ${active}</p>` : ''}
    ${next ? `<p class="grow-preview"><b>Lv.${next.level} · ${poolTitles[id][current+1]}</b><span>${next.passive}</span></p>` : ''}
    ${decoration ? `<small class="grow-decor">Lv.${decoration[0]}　${decoration[1]}</small>` : ''}`;
}
function poolPage() {
  const i = poolId, p = pools[i], lv = state.pools[i];
  const recipe = recipes[recipeIndex(state.temps[i],state.baths[i])];
  const tabs = pools.map((_, j) => button('select-pool', j, `${['壹','贰','叁','肆'][j]}号池`, `aria-pressed="${i === j}"`)).join('');
  const bathCost = price('bath', i);
  return `<div class="folio-pages">
    <div class="folio-switch four" aria-label="选择汤池">${tabs}</div>
    <article class="pool-entry" data-growth="pool-${i}">
      <div class="pool-print print-${i}" role="img" aria-label="${p.name}手绘局部"></div>
      <div class="pool-caption"><span class="ink-tag">${lv ? '已开汤 · Lv.' + lv : '待开汤'}</span><span>${p.capacity} 席${i === 3 ? ' · 贵宾私汤' : ''}</span></div>
      <h3>${poolTitles[i][Math.max(0,poolStages.findLastIndex(s => lv >= s.level))]}</h3><p>${p.desc}${!lv && p.reputation ? " 开汤需声誉 " + p.reputation + "。" : ""}</p>
      <div class="pool-price">${stat('基础汤资',poolFee(i,lv),lv < 10 ? poolFee(i,lv+1) : null,'橡果')}${upgrade('pool',i,lv,10)}</div>
      ${poolEvolution(i,lv)}
    </article>
    ${section('水温', lv ? '随时免费调温' : '开汤后可调温')}
    <div class="folio-switch heat-switch" aria-label="选择水温">${temperatures.map((label,t) => button('temperature',i,label,`data-extra="${t}" aria-pressed="${state.temps[i] === t}" ${!lv ? 'disabled' : ''}`)).join('')}</div>
    ${section('今日浴料', lv ? '每次更换 ' + bathCost.acorns + ' 橡果' : '开汤后可调配')}
    <div class="bath-shelf">${baths.map((b,j) => button('bath',i,`<i class="bath-dot" style="--dye:${b.color}"></i><span>${b.name}</span>`,`class="bath-choice" data-extra="${j}" aria-pressed="${state.baths[i] === j}" ${!lv || state.baths[i] === j ? 'disabled' : ''}`)).join('')}</div>
    ${lv && recipe ? `<p class="soup-note">${icon('star')} ${recipe.name} · 汤资 +40%，声誉翻倍</p>` : ''}
    ${section('秘汤谱','已发现 ' + state.recipes.length + ' / ' + recipes.length)}
    <ul class="recipe-leaves">${recipes.map((r,j) => state.recipes.includes(j)
      ? `<li><h4>${r.name}</h4><small>${temperatures[r.temp]} · ${baths[r.bath].name}</small></li>`
      : `<li class="unwritten"><h4>待寻秘汤</h4><small>${r.hint}</small></li>`).join('')}</ul>
  </div>`;
}
function loungePage() {
  const member = lounge === 0;
  const action = member ? 'staff' : 'furniture';
  const entries = member ? staff : furniture;
  const switches = ['汤屋员工','休憩设施','汤屋食谱'].map((name,i) =>
    button('lounge',i,name,`aria-pressed="${lounge === i}"`)).join('');
  const cards = lounge === 2 ? menuPage() : entries.map((entry,i) => {
      const lv = state[action][i];
      const max = member ? 5 : 10;
      const comparison = member ? stat('巡逻速度',staffSpeed(lv),lv < max ? staffSpeed(lv+1) : null,'像素 / 秒')
        + stat('工作间隔',lv ? staffInterval(i,lv).toFixed(1) : '—',lv < max ? staffInterval(i,lv+1).toFixed(1) : null,'秒')
        : stat('自动收益',entry.rate*lv,lv < max ? entry.rate*(lv+1) : null,'橡果 / 分');
      return `<article class="ledger-item" data-growth="${action}-${i}"><div class="ledger-ill">${member ? portrait(entry.species) : icon(['journal','tea','flower','fire'][i])}</div>
      <div><div class="ledger-title"><h3>${entry.name}</h3><small>${lv ? 'Lv.' + lv : member ? '待雇佣' : '待布置'}</small></div><p>${entry.desc}</p>${comparison}
      ${lv < max ? `<small class="grow-decor">满级 Lv.${max} · ${member ? '工作间隔 ' + staffInterval(i,max).toFixed(1) + ' 秒' : '每分钟产 ' + max*entry.rate + ' 橡果'}</small>` : ''}
      ${upgrade(action,i,lv,max)}</div></article>`;
    }).join('');
  return `<div class="folio-pages"><div class="folio-switch lounge-switch" aria-label="员工装饰分类">${switches}</div>
    <div class="ledger-list">${cards}</div></div>`;
}
function menuPage() {
  const drinks = menu.slice(0,3), treats = menu.slice(3);
  return [drinks,treats].map((group,category) => section(category ? '炉边点心' : '汤后茶水',
    category ? '休憩点单 · 出炉时可加点' : '上架后由汤客随机点单') +
    group.map((entry,j) => {
      const i = j+category*3, lv = state.menu[i];
      const current = menuSale(i,lv), next = menuSale(i,Math.min(5,lv+1));
      return `<article class="ledger-item menu-item" data-growth="menu-${i}">
        <div class="dish-plate" aria-hidden="true"><i class="dish dish-${i}"><b></b></i></div>
        <div><div class="ledger-title"><h3>${entry.name}</h3><small>${lv ? 'Lv.'+lv : '待研发'}</small></div>
        <div class="menu-stars" aria-label="${lv} 星，共 5 星">${'★'.repeat(lv)}<span>${'☆'.repeat(5-lv)}</span></div>
        ${stat('每份橡果',current.acorns,lv < 5 ? next.acorns : null)}${stat('每份声誉',current.rep,lv < 5 ? next.rep : null)}
        ${lv ? '' : `<small class="grow-decor">研发门槛 · 声誉 ${entry.rep} 星</small>`}${upgrade('menu',i,lv,5)}</div></article>`;
    }).join('')).join('');
}
function refreshPostcard() {
  if (postcard.dataset.letter !== undefined) {
    if (!state.mail.owned.includes(Number(postcard.dataset.letter)) && postcard.open) postcard.close();
    return;
  }
  const id = Number(postcard.dataset.species), visits = state.seen[id];
  if (!visits) { if (postcard.open) postcard.close(); return; }
  const facts = postcard.querySelector('.guest-facts'), favor = state.favor[id];
  const key = favor + '/' + visits;
  if (facts.dataset.counts === key) return;
  facts.dataset.counts = key;
  const target = Math.max(10, Math.ceil(favor / 10) * 10);
  facts.innerHTML = `<dt>偏好</dt><dd>${animals[id].pref}</dd><dt>好感</dt><dd>${favor} / ${target} ${meter('好感度',favor,target)}</dd><dt>到访</dt><dd>${visits} 次</dd>`;
}
function openPostcard(id) {
  const a = animals[id];
  if (!a || !state.seen[id]) return;
  delete postcard.dataset.letter;
  $('.postcard-dismiss').setAttribute('aria-label','收起明信片，返回图鉴');
  postcard.dataset.species = id;
  $('#postcard-content').innerHTML = `<article class="guest-postcard">
    <div class="post-photo"><div class="post-scene">${portrait(id,'post-portrait')}</div>
    <div class="post-caption"><small>No. ${String(id+1).padStart(2,'0')}${a.vip ? ' · VIP' : ''}</small><h3 id="postcard-name">${a.name}</h3></div></div>
    <blockquote>「${a.diary}」</blockquote><p>${a.desc}</p>
    <dl class="guest-facts"></dl>
    </article>`;
  refreshPostcard();
  postcard.showModal();
  postcard.scrollTop = 0;
}
function openLetter(id, reward) {
  if (!state.mail.owned.includes(id)) return;
  postcard.dataset.letter = id;
  $('#postcard-content').innerHTML = letterPostcard(id,portrait);
  if (reward) {
    const receipt = document.createElement('p');
    receipt.className = 'mail-reward';
    receipt.textContent = `初次来信 · +${reward.acorns} 橡果 · +4 声誉星`;
    postcard.querySelector('.mail-letter').append(receipt);
  }
  $('.postcard-dismiss').setAttribute('aria-label','收起信笺，返回山邮信箱');
  postcard.showModal();
  postcard.scrollTop = 0;
}
function albumPage() {
  return `<div class="folio-pages">${section('山间来客', '已相遇 ' + state.seen.filter(Boolean).length + ' / ' + animals.length)}
    <div class="print-album">${animals.map((a,i) => {
      const known = state.seen[i] > 0;
      return button('postcard', i, `${portrait(i, known ? '' : 'silhouette')}<small>No. ${String(i+1).padStart(2,'0')}${a.vip && known ? ' · VIP' : ''}</small><strong>${known ? a.name : '尚未相遇'}</strong>`,`class="album-print" ${known ? '' : 'disabled'}`);
    }).join('')}</div></div>`;
}
function rankEntry() {
  const rank = innRank();
  const stars = Array.from({length:rank.level}, () => icon('star')).join('');
  const goal = rank.next ?? rank.threshold;
  return `<article class="rank-entry"><div class="rank-line"><div class="rank-stars" aria-hidden="true">${stars}</div>
    <small>全局收益 +${Math.round(rank.bonus * 100)}%</small></div><h3>${['一','二','三','四','五'][rank.level - 1]}星 · ${rank.name}</h3>
    <div class="rank-line"><span>${rank.next ? '距下一星还差 ' + (rank.next - state.rep) + ' 声誉' : '已晋升至五星'}</span>
    <small>${state.rep} / ${goal}</small></div>${meter('汤屋晋升',state.rep,goal)}</article>`;
}
function stampPagelet() {
  const orders = stampedRound || orderCards();
  const count = orders.filter(order => order.claimed).length;
  return `${section('今日印章委托', '已盖 ' + count + ' / 3 枚')}
    <div class="order-stack">${orders.map(o => `<article class="order-slip"><div><h4>${o.name}</h4>
      <div class="order-reward"><small>${o.value} / ${o.target}</small>${coins(o)}</div></div>
      ${o.claimed ? '<span class="cinnabar-seal">已达成</span>' : o.value >= o.target ?
        button('stamp',o.id,'盖章领奖','class="ink-buy"') : '<small class="pending-seal">待盖章</small>'}</article>`).join('')}</div>`;
}
function flyerPagelet() {
  return `${section('今日宣传单','免费切换')}
    <div class="flyer-rack">${flyers.map((f,j) => {
      const locked = state.rep < f.rep;
      return button('flyer',j,`<strong>${f.name}</strong><small>${locked ? '声誉 ' + f.rep + ' 开放' : f.desc}</small>
        ${state.flyer === j ? '<span class="flyer-mark">刊行中</span>' : ''}`,
        `class="flyer-slip" aria-pressed="${state.flyer === j}" ${locked ? 'disabled' : ''}`);
    }).join('')}</div>`;
}
function buyoutCard() {
  if (isUnlocked()) {
    return `<article class="buyout-card unlocked"><div class="ledger-title"><h3>完整买断版 · 已永久解锁</h3><span class="cinnabar-seal">正式版</span></div>
      <p>可经营全部 4 座汤池、雇佣 3 位员工、布置全部设施，并研发 6 道汤屋食谱。</p></article>`;
  }
  return `<article class="buyout-card"><div class="ledger-title"><h3>免费试玩版 · 兑换完整买断版</h3><small>一次买断永久畅玩</small></div>
    <p>试玩可经营 1 号石池，尝试 8 种秘汤与黄金烤炉，雇佣门童、布置暖被，并研发前 3 道饮品。兑换后开放全部汤池、员工、设施与 6 道食谱，另赠 <b>88 橡果、3 金橡果</b>。</p>
    <form class="redeem-row"><input id="buyout-input" type="text" aria-label="买断兑换码" placeholder="ONSEN-XXXX-YYYY" autocomplete="off" autocapitalize="characters" enterkeyhint="done" spellcheck="false" required><button type="submit" data-action="redeem" class="ink-buy">解锁完整版</button></form></article>`;
}
function journalPage() {
  if (journalTab === 'market') return marketPage();
  if (journalTab === 'mail') return mailPage(state,flowerPair,icon,portrait);
  const claimCount = state.claimed.length;
  const milestones = achievements.map((a,i) => {
    const p = progress(i), done = state.claimed.includes(i);
    return `<article class="milestone"><div class="ledger-title"><h3>${a.name}</h3><small>${p.value} / ${p.target}</small></div>
    <p>${a.desc}</p>${meter(a.name,p.value,p.target)}<div class="award-row"><span>${coins(a)}</span>
    ${done ? '<small>已领取</small>' : ready(i) ? button('claim',i,'领取纪念礼','class="ink-buy"') : '<small>待达成</small>'}</div></article>`;
  }).join('');
  return `${button('replayGuide',0,'重看引导','class="guide-replay"')}${rankEntry()}${stampPagelet()}${flyerPagelet()}${section('经营里程碑', '已领奖 ' + claimCount + ' / ' + achievements.length)}
    <div class="milestones">${milestones}</div>${section('本机存档')}
    <div class="save-actions">${button('save',0,'手动保存')}${button('resetAsk',0,'重新开店')}</div>
    ${resetting ? `<div class="reset-note"><p>重新开店会清空这台设备上的经营进度，保留已兑换的买断资格。</p>${button('cancel',0,'保留进度')} ${button('reset',0,'确认清空存档')}</div>` : ''}`;
}
function offlinePage() {
  return `<div class="folio-pages"><article class="ink-postcard"><div class="post-top"><span>掌 柜 亲 笔</span><i class="postmark">汤屋<br>山邮</i></div>${portrait(2,'post-portrait')}
  <h3>欢迎回到汤屋</h3><blockquote>离开时有我看店，钱匣里多了这些橡果。</blockquote><strong class="post-coins">+ ${coins({acorns:state.offline})}</strong>
  ${button('offline',0,'收好明信片','class="ink-buy"')}</article></div>`;
}
function audioPage() {
  return `<div class="folio-pages"><div class="track-list">${trackNames.map((name,i) => {
    const {on,volume} = state.mix[i], pct = Math.round(volume * 100);
    return `<div class="track"><div class="track-head"><span>${icon(trackIcons[i])}<b>${name}</b></span>
    ${button('track',i,'<i></i>',`class="track-switch" aria-label="${name}开关" aria-pressed="${on}"`)}</div>
    <div class="track-range"><input type="range" min="0" max="100" step="1" value="${pct}" data-track="${i}" aria-label="${name}音量"><output>${pct}%</output></div></div>`;
  }).join('')}</div>${button('sfx',0,'互动音效 · ' + (state.sfx ? '开' : '关'),`class="effect-switch" aria-pressed="${state.sfx}"`)}</div>`;
}

function paint() {
  const page = [poolPage,loungePage,albumPage,journalPage,offlinePage,audioPage][current];
  if (!page) return;
  let content = panel;
  if (current === 3) {
    content = panel.querySelector('.journal-entries');
    if (!content) {
      const tabs = journalTabs.map(([id,name]) => `<button type="button" data-journal="${id}">${name}</button>`).join('');
      panel.innerHTML = `<div class="folio-pages"><nav class="journal-tabs" aria-label="手账页签">${tabs}</nav><div class="growth-entry"></div><div class="license-entry"></div><div class="journal-entries"></div></div>`;
      content = panel.querySelector('.journal-entries');
    }
    const card = panel.querySelector('.license-entry');
    const growth = panel.querySelector('.growth-entry');
    for (const tab of panel.querySelectorAll('[data-journal]')) tab.setAttribute('aria-pressed',String(journalTab === tab.dataset.journal));
    const mailTab = panel.querySelector('[data-journal="mail"]');
    mailTab.classList.toggle('mail-arrived',!!state.mail.flight && state.mail.flight.due <= Date.now());
    card.hidden = growth.hidden = journalTab !== 'today';
    if (!growth.hidden) {
      const checklist = growthPage(state);
      if (growth._markup !== checklist) { growth.innerHTML = checklist; growth._markup = checklist; }
    }
    const unlocked = String(isUnlocked());
    if (card.dataset.unlocked !== unlocked) {
      card.dataset.unlocked = unlocked;
      card.innerHTML = buyoutCard();
    }
  }
  const html = page();
  if (html === lastMarkup) return;
  const {action,id,extra,track} = document.activeElement?.dataset || {};
  lastMarkup = html;
  content.innerHTML = html;
  if (current === 3 && journalTab === 'market') updateMarket(panel,state);
  if (current === 3 && journalTab === 'mail') updateMailClock(panel,state.mail.flight);
  const selector = track !== undefined ? `[data-track="${track}"]` : action ?
    `[data-action="${action}"][data-id="${id}"]${extra !== undefined ? '[data-extra="'+extra+'"]' : ''}` : '';
  if (selector) panel.querySelector(selector)?.focus({preventScroll:true});
}
export function openPanel(n, target) {
  if (!headers[n]) return;
  if (postcard.open) postcard.close();
  current = n;
  if (n === 3) { journalTab = 'today'; flowerPair = []; }
  if (n === 0 && pools[target]) poolId = target;
  else if (n === 0 && state.guideStep === 3 && !state.pools[poolId]) poolId = 0;
  resetting = false;
  $('#feedback').textContent = '';
  const heading = $('#panel-title');
  if (titleArtwork[n]) {
    const art = new Image();
    art.alt = headers[n][0];
    art.src = new URL('../assets/ui/' + titleArtwork[n], import.meta.url);
    heading.replaceChildren(art);
  } else {
    heading.textContent = headers[n][0];
  }
  $('#panel-en').textContent = headers[n][1];
  dlg.dataset.page = n;
  lastMarkup = '';
  paint();
  if (!dlg.open) dlg.showModal();
  $('#close').focus({preventScroll:true});
  panel.scrollTop = 0;
  if (n === 0 && state.guideStep === 3 && state.pools[poolId]) {
    panel.querySelector('.heat-switch').scrollIntoView({block:'nearest'});
  }
}
export function refreshPanel(force = false) {
  if (postcard.open) refreshPostcard();
  if (force && current === 4 && dlg.open && !state.offline) { dlg.close(); return; }
  if (dlg.open && current >= 0 && (current !== 5 || force)) paint();
  else if (force && state.offline > 0 && !dlg.open && !postcard.open) openPanel(4);
}
export function note(msg) {
  if (!msg) return;
  $('#note').textContent = msg;
  messageUntil = Date.now() + 4600;
  if (dlg.open) $('#feedback').textContent = msg;
}
export function hud() {
  renderGuide();
  for (const key of ['acorns','gold','rep']) {
    const el = $('#' + key), value = state[key];
    if (el.title !== String(value)) {
      el.textContent = value >= 10000 ? compactNumber.format(value) : value;
      el.setAttribute('aria-label', String(value));
      el.title = String(value);
    }
  }
  const soundIcon = $('#audio [data-icon]');
  const soundMark = state.sfx || state.mix.some(track => track.on && track.volume > 0) ? 'audio' : 'mute';
  if (soundIcon.dataset.icon !== soundMark) {
    soundIcon.dataset.icon = soundMark;
    soundIcon.innerHTML = icon(soundMark);
  }
  const theme = state.theme, themeControl = $('#theme');
  if (themeControl.dataset.current !== String(theme)) {
    themeControl.dataset.current = theme;
    document.body.dataset.theme = ['day','petal','night'][theme];
    const glyph = themeControl.querySelector('[data-theme-icon]');
    const label = themeControl.querySelector('[data-theme-label]');
    if (glyph) glyph.innerHTML = icon(themeIcons[theme]);
    if (label) label.textContent = themeNames[theme];
  }
  themeControl.setAttribute('aria-label', themeNames[theme] + '，切换至' + themeNames[nextTheme()]);
  if (Date.now() > messageUntil) {
    const hint = state.stove.phase === 'ready' ? '炉上点心熟了，轻点暖炉。'
      : state.drops.length ? '池边有橡果，点一下收好。'
      : state.guests.some(g=>g.need) ? '点点客人的心愿气泡。' : '摇响铜铃，迎接山间来客。';
    if ($('#note').textContent !== hint) $('#note').textContent = hint;
  }
}
export function initUI(onAction) {
  handle = onAction;
  bindMarket(panel,{state,resume:beginActivity,earn:earnAcorns,save,notify:note,isActive:isActiveTab});
  // Keep wall-clock delivery visible even while the rest of the inn is idle.
  setInterval(() => {
    if (current !== 3 || !dlg.open || !state.mail.flight) return;
    if (journalTab === 'mail') updateMailClock(panel,state.mail.flight);
    panel.querySelector('[data-journal="mail"]')?.classList.toggle('mail-arrived',state.mail.flight.due <= Date.now());
  },500);
  initGuide();
  if (window.visualViewport) {
    const fitDialogs = () => {
      const view = window.visualViewport;
      const style = document.documentElement.style;
      style.setProperty('--visible-height', view.height + 'px');
      style.setProperty('--keyboard-inset', Math.max(0, innerHeight - view.height - view.offsetTop) + 'px');
    };
    window.visualViewport.addEventListener('resize', fitDialogs);
    window.visualViewport.addEventListener('scroll', fitDialogs);
    fitDialogs();
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { handle('click'); openPanel(+b.dataset.tab); });
  $('#bell').onclick = () => {
    const b = $('#bell');
    b.classList.remove('ring');
    void b.offsetWidth;
    b.classList.add('ring');
    handle('bell');
  };
  $('#audio').onclick = () => { handle('click'); openPanel(5); };
  $('#theme').onclick = () => handle('theme',nextTheme());
  $('#close').onclick = () => dlg.close();
  $('.postcard-dismiss').onclick = () => postcard.close();
  postcard.addEventListener('click', event => {
    const box = postcard.getBoundingClientRect();
    if (event.target === postcard && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) postcard.close();
  });
  dlg.addEventListener('click', e => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    if (current === 4 && state.offline > 0) handle('offline');
    current = -1;
    clearTimeout(stampTimer);
    stampedRound = null;
    if (state.offline > 0 && !postcard.open) openPanel(4);
  });
  postcard.addEventListener('close', () => {
    if (state.offline > 0 && !dlg.open && !postcard.open) openPanel(4);
  });
  panel.addEventListener('input', e => {
    if (!e.target.matches('[data-track]')) return;
    const slider = e.target;
    slider.nextElementSibling.textContent = slider.value + '%';
    handle('volume',+slider.dataset.track,Number(slider.value)/100);
  });
  panel.addEventListener('click', e => {
    const tab = e.target.closest('[data-journal],[data-jump]');
    if (current === 3 && tab) {
      const jump = tab.dataset.jump;
      journalTab = tab.dataset.journal || (jump === 'mail' ? 'mail' : 'market');
      $('#feedback').textContent = '';
      paint();
      panel.scrollTop = 0;
      if (jump && jump !== 'mail') panel.querySelector('#market-' + jump)?.scrollIntoView({block:'start'});
      return;
    }
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const action = b.dataset.action, id = +b.dataset.id;
    if (action.startsWith('mail-')) {
      if (current !== 3 || journalTab !== 'mail' || !beginActivity()) return;
      if (action === 'mail-flower' && !state.mail.flight && state.flowers[id]) {
        if (flowerPair.includes(id)) flowerPair = flowerPair.filter(i => i !== id);
        else if (flowerPair.length < 2) flowerPair.push(id);
      } else if (action === 'mail-send') {
        note(sendMail(state,flowerPair));
        flowerPair = [];
        save();
      } else if (action === 'mail-collect') {
        const received = receiveMail(state,earnAcorns);
        if (received) {
          save();
          note(received.first ? `初次来信，收下 ${received.acorns} 橡果与 4 声誉星。` : '是老朋友的回信，夹回手账慢慢读。');
          paint();
          openLetter(received.id,received.first ? received : null);
        }
      } else if (action === 'mail-read') openLetter(id);
      paint();
      return;
    }
    if (action === 'redeem') return; // The form also supports a keyboard's Done/Enter action.
    if (action === 'open-redeem') {
      openPanel(3);
      const field = panel.querySelector('#buyout-input');
      field?.focus({preventScroll:true});
      field?.scrollIntoView({block:'center', behavior:'instant'});
      return;
    }
    if (action === 'replayGuide') {
      dlg.close();
      handle(action);
      $('#bell').focus({preventScroll:true});
      return;
    }
    if (['pool','staff','furniture','menu'].includes(action)) {
      const levels = action === 'pool' ? state.pools : state[action];
      const before = levels[id];
      handle(action,id);
      paint();
      if (levels[id] > before) {
        sound('harvest');
        panel.querySelector(`[data-growth="${action}-${id}"]`)?.classList.add('growth-flash');
      }
      return;
    }
    if (action === 'select-pool') poolId = id;
    else if (action === 'lounge') lounge = id;
    else if (action === 'postcard') { openPostcard(id); return; }
    else if (action === 'resetAsk' || action === 'cancel') resetting = action === 'resetAsk';
    else if (action === 'offline') { dlg.close(); return; }
    else if (action === 'save') note(save() ? '今日的汤屋手记已保存。' : '浏览器未能保存，请检查本机存储空间。');
    else if (action === 'stamp') {
      const orders = orderCards();
      const order = orders.find(o => o.id === id);
      if (!order || order.claimed || order.value < order.target) return;
      handle(action,id);
      if (orders.filter(o => !o.claimed).length === 1) {
        stampedRound = orders.map(o => ({...o, claimed:true}));
        clearTimeout(stampTimer);
        stampTimer = setTimeout(() => { stampedRound = null; refreshPanel(); },950);
      }
    } else {
      const wasMixing = state.guideStep === 3 && current === 0;
      if (action === 'reset') {
        clearTimeout(stampTimer);
        clearTimeout(giftTimer);
        stampedRound = null;
        guideGift = '';
        poolId = lounge = 0;
        resetting = false;
        panel.replaceChildren();
      }
      handle(action,id,+b.dataset.extra);
      if (wasMixing && state.guideStep === 4) {
        dlg.close();
        $('#theme').focus({preventScroll:true});
        return;
      }
      if (action === 'reset') {
        dlg.close();
        $('#bell').focus({preventScroll:true});
        return;
      }
    }
    paint();
  });
  panel.addEventListener('submit', e => {
    if (!e.target.matches('.redeem-row')) return;
    e.preventDefault();
    const field = e.target.querySelector('#buyout-input');
    handle('redeem', 0, field.value);
    paint();
    if (field.isConnected) field.focus({preventScroll:true});
    else $('#close').focus({preventScroll:true});
  });
  hud();
  if (state.offline > 0) openPanel(4);
}


