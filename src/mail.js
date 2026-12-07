export const flowers = ['樱花枝', '柚子叶', '雪松果', '暖阳雏菊'];
export const flowerMarks = ['flower', 'tea', 'acorn', 'sun'];
// Two of the six routes have a second correspondent. Revisit those routes to meet both.
export const letters = [
  { pair:[0,1], title:'阿柴的木屐约定', from:'阿柴', animal:0, place:'木屐铺',
    body:'上次落在门口的木屐，爷爷给它配了个伴。等樱花铺满小径，我就穿来，给你听听新鞋底的声音。小鹿也在樱花驿等你，再寄一枝樱花、一片柚叶，它就知道是你了。' },
  { pair:[1,3], title:'卡皮巴拉的橘子哲学', from:'卡皮巴拉', animal:1, place:'柚林池畔',
    body:'今天头顶的橘子滚进了池子。我原想赶紧捞，见它把天上那团云推得老远，就又坐了一会儿。给你捎两瓣果皮，等水热了，也让它们慢慢漂。' },
  { pair:[0,2], title:'银狐的初雪来信', from:'银狐', animal:5, place:'白松林',
    body:'雪落的时候，整座林子只剩炉钩碰到铁壶的声音。我在窗沿上印了一只爪，第二天旁边多了一串小鸟的脚印。原来我在等初雪的时候，也有谁在等我开窗。' },
  { pair:[2,3], title:'猫掌柜的汤屋旧事', from:'橘团', animal:2, place:'旧账房',
    body:'第一本账簿上，开张那天只记了半筐湿柴。晚上来了只淋雨的兔子，我们轮流烘耳朵，谁也没收谁的钱。下回再寄松果和雏菊，信使还会往雪线走一程，小熊就住在那儿。' },
  { pair:[0,3], title:'兔子的晒被日', from:'小白兔', animal:3, place:'向阳坡',
    body:'今天山坡上全是软乎乎的好太阳。我把最小的那床被子晒了两面，折好时，还有一朵雏菊睡在里面。明早第一个到汤屋的小客人，一定会闻到。' },
  { pair:[1,2], title:'水獭的石头口袋', from:'小水獭', animal:6, place:'石桥下',
    body:'桥下捡来的圆石头，每一颗都有名字。最大那颗叫「再坐一会儿」。我把它放在回汤屋的岔路口，你要是散步经过，就坐一会儿再走。' },
  { pair:[0,1], title:'山雀捎来的晚樱', from:'小鹿', animal:11, place:'樱花驿',
    body:'山腰的樱花早谢了，山顶上却刚开。山雀答应替我衔一小枝，途中偷啄了一口柚子。你打开信封时，若闻到一点酸，就是它来过的证据。' },
  { pair:[2,3], title:'雪熊的口袋太阳', from:'北极熊', animal:9, place:'雪线小屋',
    body:'去年压在书里的雏菊，被我夹在最冷的那一页。今晚翻到它，炉子里的松果刚好噼啪响了一下。我把这页寄给你，盼你下雪天也能展开一个小太阳。' },
];

const flightMs = 35000;

export function createMail(raw) {
  const owned = Array.isArray(raw?.owned) ? [...new Set(raw.owned.filter(id => Number.isInteger(id) && letters[id]))] : [];
  const flight = raw?.flight;
  const valid = Number.isInteger(flight?.id) && !!letters[flight.id] && Number.isSafeInteger(flight.due) && flight.due > 0;
  return { owned, sent: Math.max(owned.length, Number.isSafeInteger(raw?.sent) && raw.sent > 0 ? raw.sent : 0),
    flight: valid ? { id: flight.id, due: Math.min(flight.due, Date.now() + flightMs) } : null };
}
export function sendMail(state, pair, now = Date.now()) {
  if (state.mail.flight) return '信使还在送信。';
  if (pair.length !== 2 || pair[0] === pair[1] || !pair.every(id => Number.isInteger(id) && flowers[id] && state.flowers[id] >= 1))
    return '请从花篮里挑两种不同的花材，各放一份。';
  const route = letters.map((letter,id) => ({...letter,id})).filter(letter => pair.every(id => letter.pair.includes(id)));
  const letter = route.find(item => !state.mail.owned.includes(item.id)) || route[state.mail.sent % route.length];
  for (const id of pair) state.flowers[id]--;
  state.mail.flight = { id:letter.id, due:now + flightMs };
  state.mail.sent++;
  return '信使沿着花香出发了，35 秒后回来。';
}
export function receiveMail(state, earn, now = Date.now()) {
  const flight = state.mail.flight;
  if (!flight || flight.due > now) return null;
  const first = !state.mail.owned.includes(flight.id);
  state.mail.flight = null;
  let acorns = 0;
  if (first) {
    state.mail.owned.push(flight.id);
    acorns = earn(40);
    state.rep += 4;
  }
  return { id:flight.id, first, acorns };
}

export function mailPage(state, selected, icon, portrait) {
  const { owned, flight } = state.mail;
  const supplies = flowers.map((name,id) => {
    const active = selected.includes(id);
    return `<button type="button" class="flower-cutting" data-action="mail-flower" data-id="${id}"
      aria-pressed="${active}" ${flight || !state.flowers[id] || (selected.length >= 2 && !active) ? 'disabled' : ''}>
      ${icon(flowerMarks[id])}<b>${name}</b><small>余 ${state.flowers[id]} 份</small></button>`;
  }).join('');
  const slots = (flight ? letters[flight.id].pair : [0,1].map(slot => selected[slot])).map(id => flowers[id] || '待放花材');
  const postage = flight ? `<div class="flight-time" role="timer"></div>
      <button type="button" class="ink-buy mail-primary" data-action="mail-collect" data-id="0" disabled>取回信笺</button>` :
    `<button type="button" class="ink-buy mail-primary" data-action="mail-send" data-id="0" ${selected.length === 2 ? '' : 'disabled'}>派出信使</button>`;
  return `<section class="post-desk"><div class="post-desk-top"><div><h3>山邮信包</h3><p>挑两种不同花材，各一份。信使往返约 35 秒。</p></div>
      <i class="postmark">山谷<br>邮驿</i></div><div class="flower-basket">${supplies}</div>
      <div class="post-packet"><b>${slots.join(' ＋ ')}</b>${postage}</div></section>
    <section class="letters-section"><div class="leaf-heading"><h3>山邮信箱</h3><small>已收 ${owned.length} / 8</small></div>
      <div class="letter-shelf">${letters.map((letter,id) => {
        const read = owned.includes(id);
        return `<button type="button" data-action="mail-read" data-id="${id}" class="letter-print ${read ? 'received' : ''}" ${read ? '' : 'disabled'}>
          <span class="letter-thumbnail">${read ? portrait(letter.animal) : icon('journal')}</span>
          <span><small>${read ? letter.place + ' · 来信' : '花香线索'}</small><strong>${read ? letter.title : letter.pair.map(i => flowers[i]).join(' × ')}</strong></span></button>`;
      }).join('')}</div></section>`;
}

export function updateMailClock(panel, flight) {
  const timer = panel.querySelector('.flight-time');
  if (!flight || !timer) return;
  const remaining = Math.max(0, Math.ceil((flight.due - Date.now()) / 1000));
  const text = remaining ? '归巢还需 ' + remaining + ' 秒' : '信使归来，带回一封信';
  if (timer.textContent !== text) timer.textContent = text;
  panel.querySelector('[data-action="mail-collect"]').disabled = remaining > 0;
}

export function letterPostcard(id, portrait) {
  const letter = letters[id];
  return `<article class="guest-postcard mail-letter"><div class="post-photo"><div class="post-scene">${portrait(letter.animal,'post-portrait')}</div>
    <div class="post-caption"><small>${letter.place} 寄出</small><h3 id="postcard-name">${letter.title}</h3></div></div>
    <blockquote><b>亲爱的小店长，</b>${letter.body}<cite>—— ${letter.from} 手书</cite></blockquote></article>`;
}
