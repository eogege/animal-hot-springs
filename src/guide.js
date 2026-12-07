import { act, isActiveTab, state } from './state.js';
import { guestScreenPoint } from './renderer.js';
import { icon } from './icons.js';

export function setupGuide(canvas, activate) {
  const letter = document.createElement('dialog');
  letter.id = 'opening-letter';
  letter.setAttribute('aria-labelledby', 'opening-title');
  letter.setAttribute('aria-describedby', 'opening-message');
  letter.innerHTML = `<article class="letter-sheet">
    <div class="letter-landscape" aria-hidden="true"><span class="letter-postmark">雪樱<br>山邮</span></div>
    <h2 id="opening-title">给小店长的一封信</h2>
    <p id="opening-message">山谷里的雪樱浮岛汤屋重新开张啦～我是猫掌柜橘团，以后就由你当小店长，一起招待爱泡汤的小动物们吧！</p>
    <div class="letter-signature"><img src="./assets/animals/ginger_cat.webp" alt=""><span>猫掌柜 · 橘团</span></div>
    <button type="button" id="take-key">接过汤屋钥匙</button>
  </article>`;
  document.body.append(letter);
  const bell = document.querySelector('#bell');
  const drawer = document.querySelector('#drawer');
  const folio = canvas.closest('.folio');
  const overlay = document.createElement('div');
  overlay.className = 'guide-overlay';
  overlay.setAttribute('popover', 'manual');
  overlay.innerHTML = '<div class="guide-aperture" aria-hidden="true"></div><img class="guide-paw" src="./assets/ui/guide_paw.webp" alt="">';
  const aperture = overlay.firstElementChild;
  const paw = overlay.lastElementChild;
  const shield = document.createElementNS('http://www.w3.org/2000/svg','svg');
  shield.setAttribute('class','guide-shield');
  shield.setAttribute('aria-hidden','true');
  const darkArea = document.createElementNS(shield.namespaceURI,'path');
  darkArea.setAttribute('fill-rule','evenodd');
  darkArea.setAttribute('fill','transparent');
  shield.append(darkArea);
  overlay.prepend(shield);
  const note = document.querySelector('.host-note');
  document.body.append(overlay);
  let target, closing = false;
  const accept = () => {
    if (closing) return;
    closing = true;
    activate('click');
    letter.classList.add('fold-away');
    setTimeout(() => {
      letter.close();
      letter.classList.remove('fold-away');
      closing = false;
      bell.focus({preventScroll:true});
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  letter.querySelector('button').addEventListener('click', accept);
  letter.addEventListener('cancel', e => { e.preventDefault(); accept(); });

  function mark(element, name) {
    if (target !== element && target) delete target.dataset.guideTarget;
    target = element;
    if (target && target.dataset.guideTarget !== name) target.dataset.guideTarget = name;
  }
  function hide() {
    mark(null);
    if (overlay.matches(':popover-open')) overlay.hidePopover();
    const card = overlay.querySelector('.keeper-guide');
    if (card) { card.style.cssText = ''; card._guidePosition = ''; note.before(card); }
  }
  function show(bounds, element, name, host) {
    // The top layer keeps the cutout aligned to the viewport even above a modal notebook.
    if (overlay.parentElement !== host) host.append(overlay);
    if (!overlay.matches(':popover-open')) overlay.showPopover();
    const card = document.querySelector('.keeper-guide');
    if (card.parentElement !== overlay) overlay.append(card);
    const frame = folio.getBoundingClientRect();
    const middleX = bounds.x + bounds.width / 2;
    const middleY = bounds.y + bounds.height / 2;
    const pad = element ? 5 : 2;
    const left = Math.max(1, bounds.x - pad);
    const top = Math.max(1, bounds.y - pad);
    const right = Math.min(innerWidth - 1, bounds.right + pad);
    const bottom = Math.min(innerHeight - 1, bounds.bottom + pad);
    const width = Math.max(1,right-left), height = Math.max(1,bottom-top);
    function place(node,x,y,w,h) {
      const style = `left:${x}px;top:${y}px;width:${w}px;` + (h == null ? '' : `height:${h}px;`);
      if (node.style.cssText !== style && node._guidePosition !== style) {
        node.style.cssText = style;
        node._guidePosition = style;
      }
    }
    place(aperture,left,top,width,height);
    const round = !element && name !== 'stove-meter';
    aperture.classList.toggle('round',round);
    const rx = round ? width*.46 : Math.min(16,width/2);
    const ry = round ? height*.46 : Math.min(16,height/2);
    const curve = `A${rx} ${ry} 0 0 1`;
    const path = `M0 0H${innerWidth}V${innerHeight}H0Z M${left+rx} ${top} H${right-rx} ${curve} ${right} ${top+ry} V${bottom-ry} ${curve} ${right-rx} ${bottom} H${left+rx} ${curve} ${left} ${bottom-ry} V${top+ry} ${curve} ${left+rx} ${top} Z`;
    if (darkArea.getAttribute('d') !== path) darkArea.setAttribute('d',path);
    mark(element || aperture, name === 'stove-meter' ? 'stove' : name);
    const side = middleX > frame.left + frame.width * .66 ? -1 : 1;
    const size = Math.min(65, Math.max(43, frame.width * .13));
    const pawX = side > 0 ? right - 6 : left - size + 6;
    const below = bottom + size * .78 < frame.bottom;
    paw.dataset.side = side > 0 ? 'right' : 'left';
    paw.dataset.vertical = below ? 'below' : 'above';
    paw.hidden = name === 'arrival';
    place(paw, Math.max(0,Math.min(innerWidth-size,pawX)), below ? bottom-8 : top-size+8,size,size);
    const cardWidth = Math.min(390, frame.width - 32);
    const cardTop = middleY >= innerHeight / 2
      ? Math.min(frame.top + frame.height * .17, top - card.offsetHeight - 22)
      : Math.max(frame.top + frame.height * .69, bottom + 22);
    place(card,frame.left+(frame.width-cardWidth)/2,
      Math.max(frame.top+6,Math.min(frame.bottom-card.offsetHeight-6,cardTop)),cardWidth);
  }
  return function followGuide(spots) {
    if (!state.openingSeen && isActiveTab() && !letter.open && !document.getElementById('stage-loading') && !document.querySelector('dialog[open]')) {
      act('openLetter');
      letter.showModal();
    }
    if (state.guideStep >= 5 || letter.open || document.getElementById('stage-loading')) {
      hide();
      return;
    }
    const open = document.querySelector('dialog[open]');
    let element, name, spot;
    if (open) {
      if (state.guideStep === 3 && open === drawer && drawer.dataset.page === '0') {
        element = drawer.querySelector('[data-action="temperature"][aria-pressed="false"]:enabled');
        name = 'temperature';
        if (element && target !== element) element.scrollIntoView({block:'nearest'});
      }
    } else if (state.guideStep === 0) { element = bell; name = 'bell'; }
    else if (state.guideStep === 3) { element = document.querySelector('.menu [data-tab="0"]'); name = 'pools'; }
    else if (state.guideStep === 4) { element = document.querySelector('#theme'); name = 'theme'; }
    else if (state.guideStep === 2) {
      spot = spots.find(h => h.action === 'stove');
      name = 'stove';
    } else {
      const guest = state.guests.find(g => g.need);
      if (guest) {
        spot = spots.find(h => h.action === 'guest' && h.id === guest.id);
        name = 'wish';
      } else {
        const arriving = state.guests.find(g => !g.served && ['walking','jumping_in','bathing'].includes(g.phase));
        if (arriving) {
          const position = guestScreenPoint(arriving);
          if (position) spot = {...position,r:20};
          name = 'arrival';
        } else { element = bell; name = 'bell'; }
      }
    }
    if (element) return show(element.getBoundingClientRect(), element, name, open || document.body);
    if (spot) {
      const box = canvas.getBoundingClientRect();
      const rect = new DOMRect(box.left+spot.x-spot.r,box.top+spot.y-spot.r,spot.r*2,spot.r*2);
      if (name === 'stove' && state.stove.phase === 'roast') {
        const meter = spots.find(h => h.action === 'stove' && h.halfWidth !== undefined);
        if (meter) {
          const left = Math.min(rect.left,box.left+meter.x-meter.halfWidth);
          const top = Math.min(rect.top,box.top+meter.y-meter.halfHeight);
          const right = Math.max(rect.right,box.left+meter.x+meter.halfWidth);
          return show(new DOMRect(left,top,right-left,rect.bottom-top),null,'stove-meter',document.body);
        }
      }
      return show(rect, null, name, document.body);
    }
    hide();
  };
}

let treatTimer;
export function showGuideTreat(amount) {
  let notice = document.getElementById('guide-treat');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'guide-treat';
    notice.setAttribute('role', 'status');
    document.querySelector('.folio').append(notice);
  }
  notice.innerHTML = `${icon('acorn')}<b>+${amount} 橡果</b><span>掌柜的小礼</span>`;
  notice.hidden = false;
  clearTimeout(treatTimer);
  treatTimer = setTimeout(() => { notice.hidden = true; }, 2200);
}
