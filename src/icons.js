const stickers = Object.freeze({
  acorn: 'icon_acorn', gold: 'icon_gold_acorn', star: 'icon_star',
  audio: 'icon_sound', bell: 'icon_bell', tub: 'tab_pools',
  staff: 'tab_staff', album: 'tab_book', journal: 'tab_journal',
  brand: 'icon_steam', steam: 'icon_steam', heart: 'icon_heart',
  sun: 'icon_sun', mute: 'icon_mute', tea: 'icon_tea',
  flower: 'icon_flower', moon: 'icon_moon', music: 'icon_music',
  water: 'icon_water', fire: 'icon_fire', wind: 'icon_wind',
  check: 'icon_check', close: 'icon_close', back: 'icon_back'
});

export function icon(name) {
  if (!Object.hasOwn(stickers, name)) return '';
  return '<img class="ui-sticker" alt="" draggable="false" src="./assets/ui/' + stickers[name] + '.webp">';
}

window.icon = icon;
