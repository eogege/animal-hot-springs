import { animals, pools, baths, furniture, staff, snacks, achievements } from './data.js';
import { temperatures, recipes, recipeIndex, flyers, menu, menuSale, poolFee, staffSpeed, staffInterval } from './data.js';

import { rankFor, newOrders, restoreOrders, currentOrders, cardsFor } from './journal.js';
import { createMarket } from './market.js';
import { createMail } from './mail.js';
import { isUnlocked, redeemCode, checkUrlCode, pendingGift, finishGift } from './license.js';
export { isUnlocked };
import { petSeconds, walkDuration, restArrival, phaseDuration, newEmployee, restoreEmployee,
  staffRoam, poolDropSpots, poolServeSpots, sendEmployee, moveEmployee } from './motion.js';
export { walkDuration };

const KEY = 'animal-onsen.story.v1';
const ownerKey = KEY + '.active-tab';
const tabId = globalThis.document ? globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random() : null;
let coordinateTabs = !!tabId, activeTab = !globalThis.document?.hidden, protectSave = false;
export const isActiveTab = () => activeTab;

function ownsTab() {
  if (!coordinateTabs) return true;
  try { return localStorage.getItem(ownerKey) === tabId; }
  catch { coordinateTabs = false; return true; }
}
function takeTab() {
  activeTab = true;
  if (!coordinateTabs || ownsTab()) return false;
  try { localStorage.setItem(ownerKey, tabId); }
  catch { coordinateTabs = false; }
  return true;
}
export const roastSeconds = 5.6;
export const goldenZone = [.56, .86];
const minEncounterDelay = 65, maxEncounterDelay = 110;
const encounterDelay = () => minEncounterDelay + (maxEncounterDelay - minEncounterDelay) * Math.random();
const makeStaffAI = () => staff.map((_,i) => newEmployee(i));
const blank = () => ({
  acorns: 35,
  gold: 1,
  rep: 0,
  visits: 0,
  guideStep: 0,
  openingSeen: false,
  guidePaidSteps: 0,
  guideRewardClaimed: false,
  buyoutGiftClaimed: false,
  served: 0,
  roasted: 0,
  pools: [1, 0, 0, 0],
  baths: [-1, -1, -1, -1],
  temps: [1, 2, 0, 1],
  recipes: [],
  menu: restoreMenu(),
  flyer: 0,
  furniture: [0, 0, 0, 0],
  staff: [0, 0, 0],
  seen: Array(12).fill(0),
  favor: Array(12).fill(0),
  guests: [],
  drops: [],
  claimed: [],
  orders: newOrders(),
  flowers: [1, 1, 1, 1],
  market: createMarket(),
  mail: createMail(),
  souvenirHundredths: 0,
  bgm: true,
  sfx: true,
  theme: 0,
  mix: [0.58, 0.5, 0.4, 0.42].map((volume, i) => ({ on: i < 2, volume })),
  staffMood: ['work', 'work', 'work'],
  staffTime: [34, 46, 58],
  staffJoy: [0, 0, 0],
  staffAI: makeStaffAI(),
  keeper: { mood: 'work', time: 16 },
  offline: 0,
  events: [],
  nextId: 1,
  incomeRemainder: 0,
  goldBonusRemainder: 0,
  stove: { phase: 'cold', snack: 0, elapsed: 0 },
  encounter: null,
  encounterIn: encounterDelay(),
  savedAt: Date.now(),
});
const finite = (n, min, max, otherwise = min) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : otherwise;
const whole = (n, min, max, fallback = min) => Math.floor(finite(n, min, max, fallback));
const index = (n, size) => Number.isInteger(n) && n >= 0 && n < size;
export const state = blank();
export const innRank = () => rankFor(state.rep);
export const orderCards = () => cardsFor(currentOrders(state));
export function countOrder(metric, amount = 1) {
  const card = orderCards().find(c => c.metric === metric);
  if (card && !card.claimed) state.orders.values[card.slot] = Math.min(card.target, card.value + amount);
}
function incomeMultiplier() {
  return steadyIncomeMultiplier() * (state.encounter?.kind === 'fever' ? 2 : 1);
}
function steadyIncomeMultiplier() {
  return (1 + innRank().bonus) * (1 + state.market.souvenirs.length * .03);
}
function scaledAcorns(base) {
  const ranked = Math.round(base * (1 + innRank().bonus));
  const amount = state.encounter?.kind === 'fever' ? ranked * 2 : ranked;
  const hundredths = state.souvenirHundredths + amount * state.market.souvenirs.length * 3;
  state.souvenirHundredths = hundredths % 100;
  return amount + Math.floor(hundredths / 100);
}
// Keep fractional promotion bonuses on small gold payouts until a whole nut is earned.
function rankedGold(base) {
  const hundredths = state.goldBonusRemainder + base * Math.round(innRank().bonus * 100);
  state.goldBonusRemainder = hundredths % 100;
  return base + Math.floor(hundredths / 100);
}
function deposit(amount) {
  state.acorns += amount;
  if (amount > 0) countOrder('income', amount);
  return amount;
}
export function earnAcorns(base) {
  return deposit(scaledAcorns(base));
}
function claimStamp(id) {
  const card = orderCards().find(c => c.id === id);
  if (!card || card.claimed || card.value < card.target) return '';
  state.orders.claimed[card.slot] = true;
  const amount = earnAcorns(card.acorns);
  const gold = rankedGold(card.gold);
  state.gold += gold;
  const reward = amount ? amount + ' 枚橡果' : gold + ' 枚金橡果';
  const message = '「' + card.name + '」已盖章，收下 ' + reward + '。';
  if (!state.orders.claimed.every(Boolean)) return message;
  state.orders = newOrders(state.orders.round + 1);
  return message + '三印已集齐，新委托到了！';
}
let visitorsClock = 0,
  cashierClock = 0,
  attendantClock = 0,
  saveClock = 0;
function event(type, detail = {}) {
  if (state.events.length >= 40) state.events.shift();
  state.events.push({ type, ...detail });
}
function incomeRate() {
  return state.furniture.reduce((v, level, i) => v + level * furniture[i].rate, 0);
}
function settleOffline(seconds) {
  if (!(seconds > 0)) return;
  const elapsed = Math.min(seconds, 8 * 3600);
  const earned = accrueIncome(elapsed, steadyIncomeMultiplier());
  // A brief app switch still earns income without interrupting play with a letter.
  if (seconds >= 60) state.offline += earned;
}
function accrueIncome(seconds, multiplier) {
  state.incomeRemainder += seconds * incomeRate() * multiplier / 60;
  // Accept an integer reached within floating-point rounding error.
  const earned = Math.floor(state.incomeRemainder + 1e-10);
  state.incomeRemainder = Math.max(0, state.incomeRemainder - earned);
  return deposit(earned);
}
function load(withOfflineIncome = true) {
  let encoded, raw;
  protectSave = false;
  try {
    encoded = globalThis.localStorage?.getItem(KEY);
    if (!encoded) return;
    raw = JSON.parse(encoded);
  } catch {
    if (!encoded) return;
  }
  if (!raw || ![1, 2, 3].includes(raw.version) || !Number.isFinite(raw.savedAt)) {
    protectSave = true;
    state.openingSeen = true;
    event('notice', {message: '这份存档暂时无法读取，原进度已保留。请更新页面重试，或在手账里确认重新开店。'});
    return;
  }
  state.orders = restoreOrders(raw.orders);
  state.flowers = state.flowers.map((initial, i) => whole(raw.flowers?.[i], 0, 1e12, initial));
  state.market = createMarket(raw.market);
  state.mail = createMail(raw.mail);
  state.souvenirHundredths = whole(raw.souvenirHundredths, 0, 99);
  for (const key of ['acorns', 'gold', 'rep', 'visits', 'served', 'roasted', 'nextId'])
    state[key] = whole(raw[key], 0, 1e12, state[key]);
  state.guideStep = index(raw.guideStep, 6) ? raw.guideStep : (state.visits >= 3 ? 5 : 0);
  state.guideRewardClaimed = raw.guideRewardClaimed === true;
  // Existing saves start on their current page. Only a newly opened inn gets the letter.
  state.openingSeen = raw.openingSeen !== false;
  state.guidePaidSteps = whole(raw.guidePaidSteps, 0, 5,
    state.guideRewardClaimed ? 5 : Math.min(state.guideStep, 4));
  state.buyoutGiftClaimed = raw.buyoutGiftClaimed === true;
  for (const [key, min, max] of [
    ['pools', 0, 10],
    ['baths', -1, 3],
    ['temps', 0, 2],
    ['furniture', 0, 10],
    ['staff', 0, 5],
    ['seen', 0, 1e9],
    ['favor', 0, 1e9],
  ])
    state[key] = state[key].map((v, i) => whole(raw[key]?.[i], min, max, v));
  state.pools[0] = Math.max(1, state.pools[0]);
  state.menu = restoreMenu(raw.menu);
  state.recipes = Array.isArray(raw.recipes)
    ? [...new Set(raw.recipes.filter(id => index(id, recipes.length)))] : [];
  if (index(raw.flyer, flyers.length) && state.rep >= flyers[raw.flyer].rep) state.flyer = raw.flyer;
  for (const key of ['bgm', 'sfx']) if (typeof raw[key] === 'boolean') state[key] = raw[key];
  state.theme = whole(raw.theme, 0, 2);
  state.offline = whole(raw.offline, 0, 1e12);
  state.mix = state.mix.map((track, i) => ({
    on: typeof raw.mix?.[i]?.on === 'boolean' ? raw.mix[i].on : i === 0 ? state.bgm : track.on,
    volume: finite(raw.mix?.[i]?.volume, 0, 1, track.volume),
  }));
  state.bgm = state.mix[0].on;
  state.staffMood = state.staffMood.map((v, i) =>
    state.staff[i] && ['nap', 'snack'].includes(raw.staffMood?.[i]) ? raw.staffMood[i] : v
  );
  if (['work', 'napping', 'celebrating'].includes(raw.keeper?.mood)) {
    state.keeper = { mood: raw.keeper.mood, time: finite(raw.keeper.time, 0, 60) };
  }
  state.staffAI = state.staffAI.map((ai,i) => state.staff[i] ? restoreEmployee(i,raw.staffAI?.[i]) : ai);
  state.staffMood = state.staffMood.map((mood,i) => state.staffAI[i].opacity < .99 ? 'work' : mood);
  state.staffJoy = state.staffJoy.map((_,i) => state.staff[i] ? finite(raw.staffJoy?.[i],0,.88) : 0);
  state.staffTime = state.staffTime.map((v, i) => finite(raw.staffTime?.[i], 0, 120, v));
  // Versions 1 and 2 had six milestones. The four-pool and full-album awards
  // moved when the ten-milestone journal was introduced.
  const oldMilestones = [0, 1, 2, 3, 6, 9];
  const claimed = Array.isArray(raw.claimed) ? raw.claimed : [];
  const migrated = [];
  for (const id of claimed) {
    if (!index(id, raw.version < 3 ? oldMilestones.length : achievements.length)) continue;
    let currentId = id;
    if (raw.version < 3) currentId = oldMilestones[id];
    // An earlier update may already have copied old IDs into a v3 record.
    // Only correct an impossible claim when its original goal is evidenced.
    else if (id === 4 && state.visits < achievements[4].target && state.pools.every(Boolean)) currentId = 6;
    else if (id === 5 && state.recipes.length < achievements[5].target && state.seen.every(Boolean)) currentId = 9;
    migrated.push(currentId);
  }
  state.claimed = [...new Set(migrated)];
  state.incomeRemainder = finite(raw.incomeRemainder, 0, 1);
  state.goldBonusRemainder = whole(raw.goldBonusRemainder, 0, 99);
  if (raw.stove && ['cold', 'roast', 'ready'].includes(raw.stove.phase))
    state.stove = {
      phase: raw.stove.phase,
      snack: whole(raw.stove.snack, 0, 2),
      elapsed: finite(raw.stove.elapsed, 0, 8),
    };
  const ids = new Set();
  restoreEncounter(raw);
  const validItem = (item) =>
    item &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 && item.id <= 1e12 &&
    !ids.has(item.id) &&
    index(item.pool, 4) &&
    state.pools[item.pool] > 0;
  if (Array.isArray(raw.guests))
    for (const g of raw.guests.slice(0, 32)) {
      if (!validItem(g) || !index(g.species, 12)) continue;
      const savedPhase = ({ walk: 'walking', soak: 'bathing' })[g.phase] || g.phase;
      if (!['walking', 'jumping_in', 'bathing', 'celebrating', 'rest', 'leave'].includes(savedPhase)) continue;
      let pool = g.pool, slot = whole(g.slot, 0, pools[pool].capacity - 1), phase = savedPhase;
      if (occupiesSeat(phase)) {
        // Older inns allowed two seats in every pool. Move a guest to an available seat,
        // or settle their bath and let them finish their visit in the lounge.
        if (!freeSlots(pool).length)
          pool = state.pools.findIndex((level, i) => level && freeSlots(i).length);
        if (pool < 0) {
          pool = g.pool;
          phase = 'rest';
          state.acorns += pools[pool].fee;
        } else if (!freeSlots(pool).includes(slot)) slot = freeSlots(pool)[0];
      }
      ids.add(g.id);
      state.guests.push({
        id: g.id,
        species: g.species,
        pool,
        slot,
        phase,
        progress: phase === savedPhase ? finite(g.progress, 0, 1) : 0,
        bathProgress: finite(g.bathProgress, 0, 1),
        joy: phase === 'bathing' ? finite(g.joy,0,petSeconds) : 0,
        entryWait: phase === 'walking' ? finite(g.entryWait,0,6) : 0,
        need: phase === 'bathing' && !g.served && !!g.need,
        served: !!g.served,
        fed: !!g.fed,
        drink: phase === 'rest' && index(g.drink, menu.length) ? g.drink : -1,
        saleRep: whole(g.saleRep, 1, 5),
        drank: !!g.drank,
        serviceLabel: animals[g.species].treat,
      });
    }
  if (Array.isArray(raw.drops))
    for (const d of raw.drops.slice(0, 8)) {
      if (!validItem(d) || !(d.amount > 0)) continue;
      ids.add(d.id);
      state.drops.push({ id: d.id, pool: d.pool, gold: !!d.gold, amount: whole(d.amount, 1, 1e12) });
    }
  state.nextId = Math.max(state.nextId, Math.max(...ids, 0) + 1);
  if (withOfflineIncome) settleOffline((Date.now() - raw.savedAt) / 1000);
}
export function save() {
  if (protectSave || !ownsTab()) return false;
  state.savedAt = Date.now();
  const { events, ...record } = state;
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(KEY, JSON.stringify({ ...record, version: 3 }));
    return true;
  } catch {
    return false;
  }
}
function occupiesSeat(phase) {
  return ['walking', 'jumping_in', 'bathing', 'celebrating'].includes(phase);
}
function freeSlots(pool) {
  const taken = state.guests
    .filter((g) => g.pool === pool && occupiesSeat(g.phase))
    .map((g) => g.slot);
  return Array.from({ length: pools[pool].capacity }, (_, s) => s).filter((slot) => !taken.includes(slot));
}
function temperatureMatch(a, p) {
  if (a.temperature === '温汤') return state.temps[p] === 1;
  if (a.temperature === '热汤') return state.temps[p] === 2;
  return a.pool === p;
}
function restoreMenu(saved) {
  return menu.map((_, i) => whole(saved?.[i],i < 2 ? 1 : 0,5));
}
function chooseWeighted(ids, weight) {
  let ticket = Math.random() * ids.reduce((total, id) => total + weight(id), 0);
  return ids.find(id => (ticket -= weight(id)) < 0) ?? ids.at(-1);
}
function invite() {
  const open = state.pools.map((level, p) => (level && freeSlots(p).length ? p : -1)).filter((p) => p >= 0);
  if (!open.length) return '汤池坐满啦，客人正在暖暖地泡汤。';
  const available = animals.map((a, i) => (state.rep >= a.reputation ? i : -1)).filter((i) => i >= 0);
  const targets = flyers[state.flyer].targets;
  const weight = i => targets.includes(i) ? 5 : 1;
  const advanced = open.filter(p => state.pools[p] >= 3);
  const rare = available.filter(i => animals[i].reputation > 0);
  let candidates = available;
  let eligible = open;
  if (state.visits && advanced.length && rare.length) {
    const weightSum = ids => ids.reduce((sum, id) => sum + weight(id), 0);
    const baseChance = weightSum(rare) / weightSum(available);
    const roll = Math.random();
    candidates = roll < baseChance + .18 ? rare : available.filter(i => !animals[i].reputation);
    if (candidates === rare && roll >= baseChance) eligible = advanced;
  }
  const species = state.visits ? chooseWeighted(candidates, weight) : 0;
  const animal = animals[species];
  const rank = (p) =>
    (animal.vip && p === 3 ? 12 : 0) +
    (p === animal.pool ? 1 : 0) +
    (temperatureMatch(animal, p) ? 6 : 0) +
    (animal.bath >= 0 && state.baths[p] === animal.bath ? 4 : 0) +
    freeSlots(p).length;
  const pool = eligible.sort((a, b) => rank(b) - rank(a))[0];
  const id = state.nextId++;
  // Leave one stride of space at the common entrance even after rapid bell taps.
  const entryWait=state.guests.filter(g=>g.phase==='walking').reduce((wait,g)=>
    Math.max(wait,(g.entryWait||0)+.72-g.progress*walkDuration(g.pool,g.slot)),0);
  state.guests.push({
    id,
    species,
    pool,
    slot: freeSlots(pool)[0],
    phase: 'walking',
    progress: 0, joy: 0, entryWait,
    need: false,
    served: false,
    fed: false,
    drink: -1,
    drank: false,
    serviceLabel: animal.treat,
  });
  state.seen[species]++;
  state.visits++;
  countOrder('visit');
  event('arrival', { guestId: id, pool });
  return animal.name + '沿着石阶上岛啦。';
}
function addDrop(pool, gold, amount) {
  amount = gold ? rankedGold(amount * (state.encounter?.kind === 'fever' ? 2 : 1)) : scaledAcorns(amount);
  const pile = state.drops.find((d) => d.pool === pool && d.gold === gold);
  if (pile) pile.amount += amount;
  else state.drops.push({ id: state.nextId++, pool, gold, amount });
  return amount;
}
function serve(g) {
  if (!g?.need) return '让这位客人安静地歇一会儿。';
  g.need = false;
  g.joy = 0;
  g.served = true;
  g.bathProgress = g.progress;
  g.phase = 'celebrating';
  g.progress = 0;
  const animal = animals[g.species];
  const match = animal.bath >= 0 && state.baths[g.pool] === animal.bath;
  const affection = match ? 4 : 2;
  state.favor[g.species] += affection;
  state.served++;
  countOrder('wish');
  state.rep += affection + Number(temperatureMatch(animal, g.pool));
  addDrop(g.pool, false, affection);
  event('heart', { guestId: g.id, pool: g.pool });
  return animal.name + '收到了' + animal.treat + '，好感 +' + affection + '。';
}
function collect(id) {
  const i = state.drops.findIndex((d) => d.id === id);
  if (i < 0) return '';
  const [d] = state.drops.splice(i, 1);
  if (d.gold) state.gold += d.amount;
  else deposit(d.amount);
  event('harvest', { ...d });
  return '拾起 ' + d.amount + ' 枚' + (d.gold ? '金橡果' : '橡果') + '。';
}
function chooseMenu(first = 0) {
  const options = state.menu.map((level,id) => level && id >= first && !isTrialLocked('menu',id) ? id : -1)
    .filter(id => id >= 0);
  return options[Math.floor(Math.random() * options.length)] ?? -1;
}
function sellMenu(guest,id,facilityBonus = 0) {
  const sale = menuSale(id,state.menu[id]);
  const amount = earnAcorns(sale.acorns + facilityBonus);
  state.rep += sale.rep;
  guest.saleRep = sale.rep;
  guest.drink = id;
  event('drink', {guestId:guest.id, pool:guest.pool, amount, drink:id});
  return amount;
}
function feed(selectedGuest, perfect = false) {
  const stove = state.stove;
  const guest = selectedGuest || state.guests.find((g) => g.phase === 'rest' && g.progress >= restArrival(g.pool,g.slot) && !g.fed);
  if (guest?.fed) return '这位客人已经吃过点心了。';
  const snack = snacks[stove.snack].name;
  const matched = guest && animals[guest.species].treat === snack;
  const gold = rankedGold((matched ? 2 : 1) * (perfect ? 2 : 1));
  let receipt = '';
  if (guest) {
    guest.fed = true;
    state.rep += matched ? 4 : 2;
    state.favor[guest.species] += matched ? 4 : 2;
    event('heart', { guestId: guest.id, pool: guest.pool });
    const side = chooseMenu(3);
    if (side >= 0) {
      const amount = sellMenu(guest,side);
      guest.drank = true;
      receipt = '加点' + menu[side].name + '，橡果 +' + amount + '，声誉 +' + guest.saleRep + '。';
    }
  }
  state.roasted++;
  countOrder('roast');
  state.gold += gold;
  if (perfect) countOrder('perfect');
  event('stoveHarvest', { gold: true, amount: gold, perfect });
  state.stove = { phase: 'cold', snack: (stove.snack + 1) % snacks.length, elapsed: 0 };
  return (perfect ? '完美焦香！' : '') + (guest ? animals[guest.species].name : '掌柜') + '收下' + snack + '，留下 ' + gold + ' 枚金橡果。' + receipt;
}
function tendStove() {
  const stove = state.stove;
  if (stove.phase === 'ready') return feed();
  if (stove.phase === 'cold') {
    stove.phase = 'roast';
    stove.elapsed = 0;
    event('sizzle');
    return snacks[stove.snack].name + '上炉了，指针入金色区时再轻点一次。';
  }
  const [start, end] = goldenZone.map(fraction => fraction * roastSeconds);
  if (stove.elapsed >= start - 1e-9 && stove.elapsed <= end + 1e-9) return feed(null, true);
  return stove.elapsed < start ? '再等一等，金橙色的一段最香。' : '香气足啦，马上就熟。';
}
function restoreEncounter(raw) {
  state.encounterIn = finite(raw.encounterIn, 0, maxEncounterDelay, state.encounterIn);
  const saved = raw.encounter;
  if (!saved || !['fever','ducks','merchant'].includes(saved.kind) || !(saved.remaining > 0)) return;
  const remaining = finite(saved.remaining, 0, saved.kind === 'fever' ? 22 : 20);
  const encounter = {kind:saved.kind, remaining};
  if (saved.kind === 'fever') encounter.arrival = finite(saved.arrival, 0, 3);
  if (saved.kind === 'ducks') {
    if (!Array.isArray(saved.ducks) || saved.ducks.length !== 3 ||
        !saved.ducks.every(d => d && index(d.pool,4) && state.pools[d.pool])) return;
    encounter.ducks = saved.ducks.map(d => ({pool:d.pool, tapped:!!d.tapped, jump:finite(d.jump,0,.65)}));
  }
  state.encounter = encounter;
}
const encounterNotes = {
  fever:'秘汤狂欢 · 全池双倍收益',
  ducks:'小鸭结伴来泡汤，点点它们收橡果。',
  merchant:'石阶边来了货郎，点开小包袱换一份山礼。',
};
function advanceEncounter(dt) {
  state.encounterIn -= dt;
  if (state.encounterIn <= 0 && !state.encounter) {
    const kind = ['fever','ducks','merchant'][Math.floor(Math.random() * 3)];
    const encounter = {kind, remaining: kind === 'fever' ? 22 : 20};
    if (kind === 'fever') encounter.arrival = 0;
    if (kind === 'ducks') {
      const open = state.pools.map((level,i) => level ? i : -1).filter(i => i >= 0);
      const first = Math.floor(Math.random() * open.length);
      encounter.ducks = Array.from({length:3}, (_,i) => ({pool:open[(first+i)%open.length], tapped:false, jump:0}));
    }
    state.encounter = encounter;
    state.encounterIn = encounterDelay();
    event('encounter', {message:encounterNotes[kind]});
  }
  const encounter = state.encounter;
  if (!encounter) return;
  encounter.remaining -= dt;
  if (encounter.remaining <= 0) {
    state.encounter = null;
    return;
  }
  if (encounter.kind === 'fever') {
    encounter.arrival -= dt;
    if (encounter.arrival <= 0) {
      invite();
      encounter.arrival = 3;
    }
  }
  if (encounter.kind === 'ducks') {
    for (const duck of encounter.ducks) duck.jump = Math.max(0,duck.jump-dt);
    if (encounter.ducks.every(d => d.tapped && !d.jump)) state.encounter = null;
  }
}
function tapDuck(id) {
  const duck = state.encounter?.kind === 'ducks' && state.encounter.ducks[id];
  if (!duck || duck.tapped) return '';
  duck.tapped = true;
  duck.jump = .65;
  const amount = earnAcorns(8 + Math.floor(Math.random()*5));
  countOrder('duck');
  event('duck', {id, amount});
  return '嘎！小鸭留下了 ' + amount + ' 枚橡果。';
}
function tradeParcel() {
  if (state.encounter?.kind !== 'merchant') return '';
  if (state.acorns < 25) return '换山礼需要 25 枚橡果，货郎还会等一会儿。';
  state.acorns -= 25;
  state.gold += 2;
  state.rep += 3;
  state.encounter = null;
  event('parcel');
  return '换得山礼：金橡果 +2，声誉 +3。';
}
function advanceGuest(g, dt) {
  if (g.joy > 0) g.joy = Math.max(0,g.joy-dt);
  if (g.entryWait > 0) {
    const waited = Math.min(dt,g.entryWait);
    g.entryWait -= waited;
    dt -= waited;
    if (!dt) return;
  }
  const duration=phaseDuration(g);
  const left=(1-g.progress)*duration;
  const remainder=Math.max(0,dt-left);
  g.progress=Math.min(1,g.progress+dt/duration);
  if (g.phase === 'rest' && g.progress >= restArrival(g.pool,g.slot) && g.drink >= 0 && !g.drank) {
    g.drank = true;
    const facilities = state.furniture.filter(Boolean).length;
    if (!state.menu[g.drink] || isTrialLocked('menu',g.drink)) g.drink = chooseMenu();
    sellMenu(g,g.drink,facilities * 2);
  }
  if (g.phase === 'bathing' && !g.served && g.progress >= 0.14) g.need = true;
  if (g.progress < 1) return;
  g.progress = 0;
  if (g.phase === 'celebrating') {
    g.phase = 'bathing';
    g.progress = g.bathProgress;
  } else if (g.phase === 'walking') {
    g.phase = 'jumping_in';
  } else if (g.phase === 'jumping_in') {
    g.phase = 'bathing';
    event('water', { guestId: g.id, pool: g.pool });
  } else if (g.phase === 'bathing') {
    const animal = animals[g.species],
      p = g.pool;
    const affinity = animal.bath >= 0 && animal.bath === state.baths[p];
    const secret = recipeIndex(state.temps[p], state.baths[p]) >= 0;
    const level = state.pools[p];
    const base = poolFee(p,level) + (g.served ? 3 : 0) + (affinity ? 4 : 0);
    const amount = Math.round(base * (secret ? 1.4 : 1));
    addDrop(p, false, amount);
    if (animal.vip) addDrop(p, true, 1);
    const bonusGold = level >= 10 && Math.random() < .25;
    if (bonusGold) addDrop(p, true, 1);
    const doubleStars = level >= 6 && Math.random() < .30;
    state.rep += (secret ? 2 : 1) * (doubleStars ? 2 : 1);
    state.favor[g.species] += affinity ? 2 : 1;
    g.need = false;
    g.phase = 'rest';
    const facilities = state.furniture.filter(Boolean).length;
    g.drink = Math.random() < .65 + facilities * .07 ? chooseMenu() : -1;
    event('reward', { guestId: g.id, pool: p, amount, secret, doubleStars, bonusGold });
  } else if (g.phase === 'rest') g.phase = 'leave';
  else { state.guests.splice(state.guests.indexOf(g), 1); return; }
  if (remainder > 1e-8) advanceGuest(g,remainder);
}
export function price(action, id) {
  if (action === 'menu' && index(id,menu.length)) {
    const lv = state.menu[id];
    return {acorns: lv ? (32 + id * 12) * lv * lv : menu[id].acorns, gold:0};
  }
  if (action === 'bath') return { acorns: 8, gold: 0 };
  const spec = {
    pool: [pools, state.pools],
    furniture: [furniture, state.furniture],
    staff: [staff, state.staff],
  }[action];
  if (!spec || !index(id, spec[0].length)) return { acorns: 0, gold: 0 };
  const item = spec[0][id],
    level = spec[1][id];
  if (!level) return { acorns: item.acorns, gold: item.gold };
  const base = action === 'pool' ? 68 + id * 55 : Math.ceil(item.acorns * 0.78);
  const acorns = Math.round(base * Math.pow(1.85, level - 1));
  const gold = level >= 2 && (action === 'pool' || action === 'staff') ? Math.round(Math.pow(1.5, level - 1)) : 0;
  return { acorns, gold };
}
function spend(action, id) {
  const cost = price(action, id);
  if (state.acorns < cost.acorns || state.gold < cost.gold) return false;
  state.acorns -= cost.acorns;
  state.gold -= cost.gold;
  return true;
}
export function progress(id) {
  const a = achievements[id];
  if (!a) return { value: 0, target: 1 };
  const count =
    a.metric === 'species'
      ? state.seen.filter(Boolean).length
      : a.metric === 'pools'
        ? state.pools.filter(Boolean).length
        : a.metric === 'recipes'
          ? state.recipes.length
          : state[a.metric];
  return { value: Math.min(count, a.target), target: a.target };
}
export function ready(id) {
  const { value, target } = progress(id);
  return index(id, achievements.length) && !state.claimed.includes(id) && value >= target;
}
export function isTrialLocked(action, id) {
  if (action === 'menu') return id >= 3 && !isUnlocked();
  return id > 0 && ['pool', 'staff', 'furniture'].includes(action) && !isUnlocked();
}
function upgrade(action, id) {
  const levels = action === 'pool' ? state.pools : state[action];
  if (!index(id, levels.length)) return '';
  if (isTrialLocked(action, id))
    return '试玩版暂未开放此项，在「汤屋手账」输入买断兑换码即可永久解锁完整版！';
  if (action === 'pool' && !levels[id] && state.rep < (pools[id].reputation || 0))
    return '声誉达到 ' + pools[id].reputation + ' 后，私汤就能开门迎客。';
  if (action === 'menu' && !levels[id] && state.rep < menu[id].rep)
    return '研发' + menu[id].name + '需要 ' + menu[id].rep + ' 声誉星。';
  if (levels[id] >= (action === 'staff' || action === 'menu' ? 5 : 10)) return '已经升到最高等级了。';
  if (!spend(action, id)) return '钱匣还差一些，再接待几位客人吧。';
  if (action === 'staff' && !levels[id]) state.staffAI[id] = newEmployee(id);
  levels[id]++;
  state.rep += 2;
  const item = { pool: pools, furniture, staff, menu }[action][id];
  return item.name + '已达到 ' + levels[id] + ' 级。';
}
function mixRecipe(pool, changed, message) {
  const id = recipeIndex(state.temps[pool], state.baths[pool]);
  if (id < 0) return message;
  const first = !state.recipes.includes(id);
  if (changed || first) countOrder('recipe');
  if (!first) return message;
  state.recipes.push(id);
  const amount = earnAcorns(15);
  state.rep += 2;
  return '发现「' + recipes[id].name + '」！橡果 +' + amount + '，声誉 +2。';
}
function advanceGuide(step) {
  if (state.guideStep !== step) return;
  state.guideStep++;
  if (state.guidePaidSteps > step) return;
  state.guidePaidSteps = step + 1;
  // Rewards are first-completion stamps. Replaying the lesson never pays twice.
  if (step === 4 && state.guideRewardClaimed) return;
  const acorns = [10, 15, 10, 15, 30][step];
  deposit(acorns);
  if (step === 4) {
    state.gold++;
    state.guideRewardClaimed = true;
  }
  event('guideTreat', { step, amount: acorns });
}

function staffWish(targetId) {
  const wishes = state.guests.filter(g => g.need);
  // Leave the first heart for the player while the keeper teaches this step.
  if (state.guideStep === 1) wishes.shift();
  return targetId == null ? wishes[0] : wishes.find(g => g.id === targetId);
}

export function act(action, id, extra) {
  resumeTab();
  if (action === 'pet') {
    const guest = state.guests.find(g => g.id === id);
    if (guest?.phase !== 'bathing' || guest.need || guest.joy > 0) return false;
    guest.joy = petSeconds;
    return true;
  }
  let message = '';
  if (action === 'openLetter') state.openingSeen = true;
  if (action === 'skipGuide') {
    state.guideStep = 5;
    if (!state.visits) invite();
  }
  if (action === 'replayGuide') state.guideStep = 0;
  if (action === 'stamp') message = claimStamp(id);
  if (action === 'bell') {
    const previousVisits = state.visits;
    message = invite();
    if (state.visits > previousVisits) advanceGuide(0);
  }
  if (action === 'guest') {
    const guest = state.guests.find((g) => g.id === id);
    const wish = guest?.need;
    const roasted = state.roasted;
    const canFeed = guest?.phase === 'rest' && guest.progress >= restArrival(guest.pool, guest.slot) && state.stove.phase === 'ready';
    message = canFeed ? feed(guest) : serve(guest);
    if (wish && guest.served) advanceGuide(1);
    if (state.roasted > roasted) advanceGuide(2);
  }
  if (action === 'drop') message = collect(id);
  if (action === 'stove') {
    const phase = state.stove.phase;
    message = tendStove();
    if (phase !== 'cold' && state.stove.phase === 'cold') advanceGuide(2);
  }
  if (action === 'duck' && index(id, 3)) message = tapDuck(id);
  if (action === 'merchant') message = tradeParcel();
  if (action === 'theme' && index(id, 3)) {
    if (state.guideStep === 4 && state.theme !== id && id === 2) {
      advanceGuide(4);
      message = '灯笼亮啦，恭喜小掌柜开店！';
    }
    state.theme = id;
  }
  if (action === 'track' && index(id, 4)) {
    state.mix[id].on = !state.mix[id].on;
    state.bgm = state.mix[0].on;
  }
  if (action === 'volume' && index(id, 4) && Number.isFinite(extra))
    state.mix[id].volume = finite(extra, 0, 1);
  if (action === 'keeper') {
    if (state.keeper.mood === 'napping') {
      state.keeper = { mood: 'celebrating', time: .88 };
      const amount = addDrop(0, false, 3);
      event('keeperWake', { amount });
      message = '猫掌柜伸了个懒腰，' + amount + ' 枚橡果滚到了石池边。';
    } else if (state.keeper.mood === 'work') message = invite();
  }
  if (action === 'wake' && index(id, 3) && state.staff[id]) {
    if (state.staffMood[id] !== 'work') {
      state.staffMood[id] = 'work';
      state.staffTime[id] = 33 + Math.random() * 28;
      state.staffJoy[id] = .88;
      const amount = earnAcorns(2 + state.staff[id]);
      event('staffBonus', { staffId: id, amount });
      message = staff[id].name + '抖抖围裙，翻出了 ' + amount + ' 枚橡果。';
    } else message = staff[id].name + '正忙着照看汤屋。';
  }
  if (['pool', 'furniture', 'staff', 'menu'].includes(action)) message = upgrade(action, id);
  if (action === 'flyer' && index(id, flyers.length)) {
    if (state.rep < flyers[id].rep) return '声誉达到 ' + flyers[id].rep + ' 后可以刊登。';
    state.flyer = id;
    message = '今日宣传单已换上「' + flyers[id].name + '」。';
  }
  if (action === 'temperature' && index(id, pools.length) && index(extra, temperatures.length)) {
    if (!state.pools[id]) return '先开启这座汤池。';
    const changed = state.temps[id] !== extra;
    state.temps[id] = extra;
    message = mixRecipe(id, changed, pools[id].name + '已调为' + temperatures[extra] + '。');
    if (changed) advanceGuide(3);
  }
  if (action === 'bath' && index(id, 4) && index(extra, baths.length)) {
    if (!state.pools[id]) return '先开启这座汤池。';
    const changed = state.baths[id] !== extra;
    if (changed && !spend(action, id)) return '添浴料需要 ' + price(action, id).acorns + ' 枚橡果。';
    state.baths[id] = extra;
    message = mixRecipe(id, changed, pools[id].name + '漫起了' + baths[extra].name + '的香气。');
    if (changed) advanceGuide(3);
  }
  if (action === 'claim' && ready(id)) {
    const a = achievements[id];
    state.claimed.push(id);
    earnAcorns(a.acorns);
    state.gold += rankedGold(a.gold);
    message = '收下了「' + a.name + '」的纪念礼。';
  }
  if (action === 'reset') {
    protectSave = false;
    const claimedGift = state.buyoutGiftClaimed || isUnlocked();
    Object.assign(state, blank());
    state.buyoutGiftClaimed = claimedGift;
    visitorsClock = cashierClock = attendantClock = saveClock = 0;
    message = '新的一页汤屋手账，写好了。';
  }
  if (action === 'bgm' || action === 'sfx') {
    state[action] = !state[action];
    if (action === 'bgm') state.mix[0].on = state.bgm;
    message = (action === 'bgm' ? '背景音乐' : '汤屋音效') + (state[action] ? '已开启。' : '已关闭。');
  }
  if (action === 'redeem') {
    return settleRedemption(redeemCode(extra));
  }
  if (action === 'offline') state.offline = 0;
  if (!save() && action === 'reset') return '本页已重新开店，但浏览器未能写入存档。请允许本机存储后再保存。';
  return message;
}
export function tick(seconds) {
  if (!activeTab) return;
  const dt = finite(seconds, 0, 1);
  if (!dt) return;
  advanceEncounter(dt);
  visitorsClock += dt;
  cashierClock += dt;
  attendantClock += dt;
  saveClock += dt;
  state.keeper.time -= dt;
  if (state.keeper.time <= 0) {
    const napping = state.keeper.mood === 'work';
    state.keeper = { mood: napping ? 'napping' : 'work', time: napping ? 12 : 24 };
  }
  if (!Array.isArray(state.staffAI) || state.staffAI.length !== staff.length) state.staffAI = makeStaffAI();
  state.staff.forEach((level, i) => {
    if (!state.staffAI[i]) state.staffAI[i] = newEmployee(i);
    if (!level) return;
    state.staffJoy[i] = Math.max(0, state.staffJoy[i] - dt);
    state.staffTime[i] -= dt;
    // Finish the current walk on visible ground before putting away the tools.
    if (state.staffTime[i] > 0 || (state.staffMood[i] === 'work' && state.staffAI[i].mode === 'move')) return;
    const resting = state.staffMood[i] !== 'work';
    state.staffMood[i] = resting ? 'work' : Math.random() < 0.5 ? 'nap' : 'snack';
    state.staffTime[i] = resting ? 33 + Math.random() * 28 : 7 + Math.random() * 5;
  });
  for (const g of [...state.guests]) advanceGuest(g, dt);
  if (state.stove.phase === 'roast') {
    state.stove.elapsed += dt;
    if (state.stove.elapsed >= roastSeconds) state.stove.phase = 'ready';
  }
  for (let i = 0; i < 3; i++) {
    const level = state.staff[i];
    if (!level || state.staffMood[i] !== 'work' || state.staffJoy[i] > 0) continue;
    const ai = state.staffAI[i];
    const speed = staffSpeed(level);
    if (ai.mode === 'move') {
      moveEmployee(ai,speed*dt);
      continue;
    }
    if (ai.mode === 'act') {
      ai.timer -= dt;
      if (ai.timer > 0) continue;
      if (ai.job === 'invite') { invite(); visitorsClock = 0; }
      else if (ai.job === 'collect') {
        const drop = state.drops.find(d => d.id === ai.targetId);
        if (drop) collect(drop.id);
        cashierClock = 0;
      } else if (ai.job === 'serve') {
        const guest = staffWish(ai.targetId);
        if (guest) serve(guest);
        attendantClock = 0;
      } else if (ai.job === 'feed') {
        if (state.guideStep !== 2 && state.stove.phase === 'ready') feed();
        attendantClock = 0;
      }
      ai.job = null; ai.targetId = null; ai.mode = 'idle'; ai.timer = 1.1;
      continue;
    }
    // Idle: smartly look for real work matching this employee's role!
    ai.timer -= dt;
    if (i === 0 && visitorsClock >= staffInterval(i,level) && state.pools.some((lv, p) => lv && freeSlots(p).length)) {
      sendEmployee(ai,'bell','invite'); continue;
    }
    if (i === 1 && state.drops.length && cashierClock >= staffInterval(i,level)) {
      const drop = state.drops[0];
      sendEmployee(ai,poolDropSpots[drop.pool],'collect',drop.id); continue;
    }
    if (i === 2 && attendantClock >= staffInterval(i,level)) {
      const guest = staffWish();
      if (guest) {
        sendEmployee(ai,poolServeSpots[guest.pool],'serve',guest.id); continue;
      }
      if (state.guideStep !== 2 && state.stove.phase === 'ready') {
        sendEmployee(ai,'stove','feed'); continue;
      }
    }
    if (ai.timer <= 0) {
      const [a,b]=staffRoam[i];
      sendEmployee(ai,ai.node===a?b:a);
    }
  }
  accrueIncome(dt, incomeMultiplier());
  if (saveClock >= 5) {
    saveClock = 0;
    save();
  }
}
function settleRedemption(result) {
  if (!result.ok) return result.reason === 'storage'
    ? '浏览器未能保存兑换，请允许本机存储后重试。'
    : '兑换码有误，请核对后再输入（如 ONSEN-XXXX-YYYY）。';
  if (!pendingGift()) return '完整买断版已解锁，无需重复兑换啦！';
  if (!state.buyoutGiftClaimed) {
    deposit(88);
    state.gold += 3;
    state.buyoutGiftClaimed = true;
  }
  if (!save()) return '完整版已解锁。开业礼暂未写入存档，存储恢复后会自动补记。';
  finishGift();
  return '恭喜解锁完整买断版！送上开业礼 +88 橡果、+3 金橡果！';
}
function readSharedProgress(withOfflineIncome) {
  Object.assign(state, blank());
  visitorsClock = cashierClock = attendantClock = saveClock = 0;
  load(withOfflineIncome);
  event('stateSync');
}
function resumeTab() {
  const wasActive = activeTab;
  if (!takeTab()) {
    if (!wasActive && activeTab) event('stateSync');
    return false;
  }
  readSharedProgress(true);
  save();
  return true;
}
export function beginActivity() {
  if (globalThis.document?.hidden) return false;
  resumeTab();
  return !protectSave && ownsTab();
}
if (activeTab) takeTab();
load(activeTab);
const urlRedeem = checkUrlCode();
if (urlRedeem || (activeTab && pendingGift())) {
  resumeTab();
  event('notice', { message: settleRedemption(urlRedeem || {ok: true}) });
}
save();
if (globalThis.document) {
  let hiddenAt = 0;
  // A background/closing window must never write an old balance over the
  // currently operated inn. Re-focus (or the first action) adopts that save.
  globalThis.addEventListener('storage', e => {
    if (e.key !== ownerKey && e.key !== KEY) return;
    const wasActive = activeTab;
    activeTab = ownsTab();
    if (!activeTab && e.key === KEY && !document.hidden) readSharedProgress(false);
    else if (activeTab !== wasActive) event('stateSync');
  });
  globalThis.addEventListener('blur', () => { if (!hiddenAt) save(); });
  globalThis.addEventListener('focus', () => { if (!document.hidden && resumeTab()) hiddenAt = 0; });
  globalThis.addEventListener('pagehide', () => {
    if (!hiddenAt) save();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      save();
    } else {
      const resumed = resumeTab();
      if (!resumed && hiddenAt) settleOffline((Date.now() - hiddenAt) / 1000);
      hiddenAt = 0;
      save();
    }
  });
}
