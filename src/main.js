import { setupGuide, showGuideTreat } from './guide.js';
import { state, act, tick, isActiveTab } from './state.js';
import { unlockAudio, setAudio, setAudioActive, sound } from './audio.js';
import { clearBursts, decodeStage, guestScreenPoint, render, spawnBurst } from './renderer.js';
import { icon } from './icons.js';
import { initUI, hud, note, openPanel, refreshPanel, showGuideGift } from './ui.js';

const canvas = document.querySelector('#scene');
const stageLoading = document.querySelector('#stage-loading');
decodeStage(state.theme).then(() => requestAnimationFrame(() => {
  stageLoading.classList.add('leaving');
  setTimeout(() => stageLoading.remove(), 250);
})).catch(() => {
  stageLoading.querySelector('[data-loading-message]').textContent = '汤屋画卷没能展开，请检查网络后再试。';
  const retry = stageLoading.querySelector('button');
  retry.hidden = false;
  retry.onclick = () => location.reload();
});

if (window.isSecureContext && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      console.warn('本次未能启用离线缓存，仍可联网游玩。');
    });
  }, { once:true });
}
const followGuideTarget = setupGuide(canvas, activate);
let spots = [],
  last = performance.now(),
  lastPaint = 0,
  lastHud = 0,
  panelSignature = '';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const petLines = ['暖呼呼~ ♡', '好舒服呀~', '咕噜咕噜~', '蹭蹭 ♡', '不想起来啦~'];
function bounceEl(selector) {
  if (reduced) return;
  const el = document.querySelector(selector);
  if (!el) return;
  el.animate([
    { transform: 'scale(1, 1)' },
    { transform: 'scale(1.16, .86)', offset: .32 },
    { transform: 'scale(.95, 1.07)', offset: .68 },
    { transform: 'scale(1, 1)' }
  ], { duration: 320, easing: 'cubic-bezier(.2,1.6,.4,1)' });
}
function activate(action, id, extra) {
  unlockAudio();
  if (action === 'click') {
    sound('click');
    return;
  }
  if (action === 'pet') {
    if (act(action,id)) {
      setAudioActive(isActiveTab());
      unlockAudio();
      sound('heart');
      const spot = spots.find(s => s.action === 'pet' && s.id === id);
      if (spot) {
        spawnBurst('celebrate', spot.x, spot.y);
        particle(spot.x, spot.y - 10, 'heart');
        popText(spot.x, spot.y - 10, petLines[Math.floor(Math.random() * petLines.length)], '#D05E54');
      }
    }
    return;
  }
  const previousStep = state.guideStep;
  const hadGift = state.guideRewardClaimed;
  const message = act(action, id, extra);
  if (action === 'reset') {
    clearBursts();
    for (const el of document.querySelectorAll('[data-stage-effect]')) {
      for (const animation of el.getAnimations()) animation.cancel();
      el.remove();
    }
    spots = [];
  }
  if (previousStep === 4 && state.guideStep === 5 && action === 'theme') showGuideGift(message, !hadGift);
  if (['bgm', 'sfx', 'volume', 'track', 'reset'].includes(action)) setAudio(state.bgm, state.sfx, state.mix);
  if (action === 'bell' || (action === 'keeper' && state.keeper.mood === 'work')) {
    sound('bell');
    const bellIcon = document.querySelector('.bell i');
    if (bellIcon && !reduced) {
      bellIcon.animate([
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'rotate(-20deg) scale(1.14)', offset: .2 },
        { transform: 'rotate(18deg) scale(1.1)', offset: .45 },
        { transform: 'rotate(-11deg) scale(1.04)', offset: .7 },
        { transform: 'rotate(6deg) scale(1.01)', offset: .86 },
        { transform: 'rotate(0deg) scale(1)' }
      ], { duration: 540, easing: 'ease-out' });
    }
    const keeper = spots.find(s => s.action === 'keeper');
    spawnBurst('bell', keeper?.x, keeper?.y);
  }
  else if (!['volume', 'guest', 'drop', 'stove', 'duck', 'merchant'].includes(action)) sound('click');
  note(message);
  hud();
}
initUI(activate);
setAudioActive(isActiveTab());
setAudio(state.bgm, state.sfx, state.mix);
for (const event of ['pointerdown', 'touchstart', 'touchend', 'WeixinJSBridgeReady']) {
  document.addEventListener(event, unlockAudio, { capture:true, passive:true, once:true });
}
if (window.WeixinJSBridge) unlockAudio();
function at(event) {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left, y = event.clientY - box.top;
  let best, bestLayer = -1, nearest = Infinity;
  for (const h of spots) {
    const distance = Math.hypot(x - h.x, y - h.y);
    const inside = h.halfWidth !== undefined
      ? Math.abs(x-h.x) <= h.halfWidth && Math.abs(y-h.y) <= h.halfHeight
      : distance <= h.r;
    const layer = h.layer ?? (h.action === 'pool' ? 0 : 1);
    if (inside && (layer > bestLayer || (layer === bestLayer && distance <= nearest))) {
      best = h;
      bestLayer = layer;
      nearest = distance;
    }
  }
  return best;
}
canvas.addEventListener('pointermove', (e) => {
  canvas.style.cursor = at(e) ? 'pointer' : 'default';
});
function stageAction(hit) {
  if (!hit) return;
  if (hit.action === 'pool') {
    activate('click');
    openPanel(0, hit.id);
    return;
  }
  activate(hit.action, hit.id);
}
canvas.addEventListener('click', (event) => stageAction(at(event)));
canvas.addEventListener('stageaction', (event) => stageAction(event.detail));
function popText(x, y, text, color = '#5B4334') {
  if (reduced) return;
  const box = canvas.getBoundingClientRect();
  const el = document.createElement('div');
  el.dataset.stageEffect = '';
  el.textContent = text;
  Object.assign(el.style, {
    position: 'fixed', left: box.left + x + 'px', top: box.top + y - 14 + 'px',
    transform: 'translate(-50%, 0)', pointerEvents: 'none', zIndex: 60,
    font: '800 14px YouYuan,KaiTi,STKaiti,"PingFang SC",sans-serif',
    color, whiteSpace: 'nowrap',
    textShadow: '0 1.5px 0 #FFF7E4, 1.5px 0 0 #FFF7E4, -1.5px 0 0 #FFF7E4, 0 -1.5px 0 #FFF7E4'
  });
  document.body.append(el);
  const anim = el.animate([
    { transform: 'translate(-50%, 4px) scale(.8)', opacity: 0 },
    { transform: 'translate(-50%, -10px) scale(1.08)', opacity: 1, offset: .22 },
    { transform: 'translate(-50%, -34px) scale(.96)', opacity: 0 }
  ], { duration: 1050, easing: 'ease-out' });
  anim.onfinish = () => el.remove();
}
function particle(x, y, name, fly = false) {
  if (reduced) return;
  const box = canvas.getBoundingClientRect(),
    left = box.left + x,
    top = box.top + y;
  const el = document.createElement('i');
  el.dataset.stageEffect = '';
  el.className = fly ? 'fly' : 'float';
  el.innerHTML = icon(name);
  el.style.left = left - 12 + 'px';
  el.style.top = top - 12 + 'px';
  document.body.append(el);
  if (fly) {
    const target = document
      .querySelector(name === 'gold' ? '.resources>div:nth-child(2)' : '#currency')
      .getBoundingClientRect();
    const dx = target.left + 16 - left,
      dy = target.top + 14 - top;
    const a = el.animate(
      [
        { transform: 'translate(0,0) scale(.7)' },
        { transform: `translate(${dx * 0.38}px,${dy * 0.75 - 25}px) scale(1.15)`, offset: 0.5 },
        { transform: `translate(${dx}px,${dy}px) scale(.55)` },
      ],
      { duration: 680, easing: 'ease-in-out' },
    );
    a.onfinish = () => {
      el.remove();
      bounceEl(name === 'gold' ? '.resources>div:nth-child(2)' : '.resources>div:nth-child(1)');
    };
  } else setTimeout(() => el.remove(), 1150);
}
function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.5));
  last = now;
  if (!document.hidden) {
    tick(dt);
    for (const ev of state.events.splice(0)) {
      if (ev.type === 'guideTreat') {
        if (ev.step < 4) showGuideTreat(ev.amount);
        continue;
      }
      if (ev.type === 'stateSync') {
        clearBursts();
        spots = [];
        setAudioActive(isActiveTab());
        setAudio(state.bgm, state.sfx, state.mix);
        hud();
        refreshPanel(true);
        continue;
      }
      if (ev.type === 'drink') {
        sound('harvest');
        const guest = guestScreenPoint(state.guests.find(g => g.id === ev.guestId));
        if (guest) {
          particle(guest.x - 8, guest.y - 12, 'star');
          particle(guest.x + 8, guest.y, 'acorn', true);
        }
        continue;
      }
      if (ev.type === 'encounter' || ev.type === 'notice') { note(ev.message); continue; }
      if (ev.type === 'duck' || ev.type === 'parcel') {
        const duck = ev.type === 'duck';
        sound(duck ? 'quack' : 'harvest');
        const spot = spots.find(s => s.action === (duck ? 'duck' : 'merchant') && (!duck || s.id === ev.id));
        if (spot) {
          spawnBurst(duck ? 'celebrate' : 'harvest', spot.x, spot.y);
          particle(spot.x,spot.y,duck ? 'acorn' : 'gold',true);
          popText(spot.x, spot.y, duck ? '嘎嘎 +' + ev.amount : '奇遇礼袋！', '#B85D3B');
        }
        continue;
      }
      if (['stoveHarvest', 'staffBonus'].includes(ev.type)) {
        sound(ev.perfect ? 'perfect' : 'harvest');
        const source = ev.type === 'stoveHarvest'
          ? spots.find(s => s.action === 'stove')
          : spots.find(s => s.action === 'wake' && s.id === ev.staffId);
        if (source) {
          spawnBurst(ev.perfect ? 'perfect' : 'harvest', source.x, source.y);
          particle(source.x, source.y, ev.gold ? 'gold' : 'acorn', true);
          popText(source.x, source.y, ev.perfect ? '完美焦香！×2' : (ev.gold ? '+金橡果' : '+橡果'), ev.perfect ? '#C86D1F' : '#5B4334');
        }
        if (source && ev.perfect) {
          for (const [dx,dy] of [[-18,-6],[0,-18],[16,-3]]) particle(source.x+dx,source.y+dy,'star');
        }
        continue;
      }
      if (ev.type === 'keeperWake') {
        sound('harvest');
        const keeper = spots.find(s => s.action === 'keeper');
        if (keeper) {
          spawnBurst('harvest', keeper.x, keeper.y);
          particle(keeper.x + 6, keeper.y - 8, 'star');
          popText(keeper.x, keeper.y - 10, '喵！醒啦 +橡果', '#B85D3B');
        }
        continue;
      }
      if (['sizzle', 'water', 'heart', 'harvest'].includes(ev.type)) sound(ev.type);
      const h =
        spots.find((s) => s.action === 'drop' && s.id === ev.id) ??
        spots.find((s) => s.action === 'guest' && s.id === ev.guestId) ??
        guestScreenPoint(state.guests.find(g => g.id === ev.guestId)) ??
        spots.find((s) => s.action === 'pool' && s.id === ev.pool);
      if (h && ev.type === 'harvest') {
        spawnBurst('harvest', h.x, h.y);
        particle(h.x, h.y, ev.gold ? 'gold' : 'acorn', true);
        if (ev.amount) popText(h.x, h.y, '+' + ev.amount + (ev.gold ? ' 金橡果' : ' 橡果'), ev.gold ? '#C86D1F' : '#5B4334');
      }
      if (h && ev.type === 'reward') {
        spawnBurst(ev.secret ? 'perfect' : 'harvest', h.x, h.y);
        particle(h.x - 7, h.y - 10, 'star');
        if (ev.secret) particle(h.x + 10, h.y - 16, 'star');
        if (ev.doubleStars || ev.bonusGold) {
          const perks = [ev.doubleStars && '声誉翻倍',ev.bonusGold && '秘境金橡果'].filter(Boolean);
          popText(h.x,h.y-20,perks.join(' · '),'#966328');
        }
      }
      if (h && ev.type === 'heart') {
        spawnBurst('celebrate', h.x, h.y);
        popText(h.x, h.y - 8, '好舒服 ♡', '#C95A49');
        for (const [dx,dy,symbol] of [[-14,-5,'heart'],[14,-10,'heart'],[-8,-24,'star'],[18,3,'star']]) {
          particle(h.x + dx,h.y + dy,symbol);
        }
      }
    }
    if (now - lastPaint >= 1000 / (reduced ? 12 : 30) || !spots.length) {
      spots = render(canvas, state, now / 1000);
      followGuideTarget(spots);
      lastPaint = now;
    }
    if (now - lastHud > 400) {
      hud();
      const key = [state.visits, state.served, state.roasted, state.rep, state.gold, state.acorns,
        state.claimed.length, state.orders.round, ...state.orders.values, new Date().getDate()].join();
      if (panelSignature !== key) {
        refreshPanel();
        panelSignature = key;
      }
      lastHud = now;
    }
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (!document.hidden && state.offline > 0 && !document.querySelector('dialog[open]')) openPanel(4);
});
requestAnimationFrame(frame);


