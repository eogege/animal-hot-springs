const ranks = [
  ['林间小汤', 0, 0], ['暖木秘汤', 80, .12], ['樱雪名汤', 240, .25],
  ['秘境汤宿', 520, .40], ['传说温泉', 950, .60],
];

export function rankFor(rep) {
  const i = ranks.findLastIndex(([, threshold]) => rep >= threshold);
  const [name, threshold, bonus] = ranks[i];
  return { level: i + 1, name, threshold, bonus, next: ranks[i + 1]?.[1] ?? null };
}

const tasks = [
  ['visit', '招待 6 位客人', 6, 28, 0],
  ['income', '收集 120 枚橡果', 120, 32, 0],
  ['roast', '烤出 2 份炉边小食', 2, 0, 1],
  ['recipe', '调出 1 锅秘汤', 1, 26, 0],
  ['wish', '满足 5 次心愿', 5, 30, 0],
  ['duck', '轻戳 3 只温泉鸭', 3, 0, 1],
  ['perfect', '烤出 1 份完美焦香', 1, 0, 1],
];
const menus = [[0, 1, 2], [3, 4, 6], [1, 5, 0], [4, 2, 3], [6, 1, 0]];
function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
}
export function newOrders(round = 0) {
  return { day: today(), round, values: [0, 0, 0], claimed: [false, false, false] };
}
export function restoreOrders(raw) {
  if (raw?.day !== today() || !Number.isSafeInteger(raw.round) || raw.round < 0 || raw.round > 1e8)
    return newOrders();
  const book = newOrders(raw.round);
  for (const card of cardsFor(book)) {
    const value = raw.values?.[card.slot];
    book.values[card.slot] = Number.isFinite(value) ? Math.max(0, Math.min(card.target, Math.floor(value))) : 0;
    book.claimed[card.slot] = raw.claimed?.[card.slot] === true && book.values[card.slot] === card.target;
  }
  return book.claimed.every(Boolean) ? newOrders(book.round + 1) : book;
}
export function currentOrders(state) {
  if (state.orders.day !== today()) state.orders = newOrders();
  return state.orders;
}
export function cardsFor(book) {
  return menus[book.round % menus.length].map((index, slot) => {
    const [metric, name, target, acorns, gold] = tasks[index];
    return { id: book.round * 3 + slot, slot, metric, name, target, acorns, gold,
      value: book.values[slot], claimed: book.claimed[slot] };
  });
}

export function growthPage(state) {
  if (state.guideStep < 5) return '';
  const tasks = [
    ['wish','去许愿池许愿',state.market.wishes],
    ['gacha','摇一次扭蛋机',state.market.spins],
    ['bubble','玩一局泡泡浴',state.market.games],
    ['mail','派出山邮飞信',state.mail.sent],
  ];
  return `<section class="keeper-list"><div class="leaf-heading"><h3>店长成长清单</h3><small>已完成 ${tasks.filter(task => task[2] > 0).length} / 4</small></div>
    <div class="keeper-tasks">${tasks.map(([id,title,count]) => `<button type="button" data-jump="${id}">
      <i class="keeper-tick ${count ? 'done' : ''}" aria-hidden="true"></i><span>${title}</span><small>${count ? '已完成' : '去看看'}</small></button>`).join('')}</div></section>`;
}
