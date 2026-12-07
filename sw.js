// This allowlist is also the release inventory read by tools/build_dist.mjs.
// Bump SOURCE_VERSION after editing PNGs when hosting the unbuilt source.
const SOURCE_VERSION = "release-5e3fdd9809f4c6489473";
const FILES = [
  "assets/ui/logo_title.webp",
  "assets/ui/text_bell_cta.webp",
  "assets/ui/title_pools.webp",
  "assets/ui/title_lounge.webp",
  "assets/ui/title_album.webp",
  "assets/ui/title_journal.webp",
  "assets/ui/sign_closed_hand.webp",
  "assets/animals/arctic_fox.webp",
  "assets/animals/bunny.webp",
  "assets/animals/capybara.webp",
  "assets/animals/corgi.webp",
  "assets/animals/fawn.webp",
  "assets/animals/ginger_cat.webp",
  "assets/animals/hamster.webp",
  "assets/animals/hedgehog.webp",
  "assets/animals/otter.webp",
  "assets/animals/polar_bear.webp",
  "assets/animals/poses/arctic_fox_bath.webp",
  "assets/animals/poses/arctic_fox_walk1.webp",
  "assets/animals/poses/arctic_fox_walk2.webp",
  "assets/animals/poses/bunny_bath.webp",
  "assets/animals/poses/bunny_walk1.webp",
  "assets/animals/poses/bunny_walk2.webp",
  "assets/animals/poses/bunny_work1.webp",
  "assets/animals/poses/bunny_work2.webp",
  "assets/animals/poses/capybara_bath.webp",
  "assets/animals/poses/capybara_walk1.webp",
  "assets/animals/poses/capybara_walk2.webp",
  "assets/animals/poses/corgi_bath.webp",
  "assets/animals/poses/corgi_walk1.webp",
  "assets/animals/poses/corgi_walk2.webp",
  "assets/animals/poses/fawn_bath.webp",
  "assets/animals/poses/fawn_walk1.webp",
  "assets/animals/poses/fawn_walk2.webp",
  "assets/animals/poses/ginger_cat_bath.webp",
  "assets/animals/poses/ginger_cat_nap.webp",
  "assets/animals/poses/ginger_cat_walk1.webp",
  "assets/animals/poses/ginger_cat_walk2.webp",
  "assets/animals/poses/hamster_bath.webp",
  "assets/animals/poses/hamster_walk1.webp",
  "assets/animals/poses/hamster_walk2.webp",
  "assets/animals/poses/hedgehog_bath.webp",
  "assets/animals/poses/hedgehog_walk1.webp",
  "assets/animals/poses/hedgehog_walk2.webp",
  "assets/animals/poses/otter_bath.webp",
  "assets/animals/poses/otter_walk1.webp",
  "assets/animals/poses/otter_walk2.webp",
  "assets/animals/poses/otter_work1.webp",
  "assets/animals/poses/otter_work2.webp",
  "assets/animals/poses/polar_bear_bath.webp",
  "assets/animals/poses/polar_bear_walk1.webp",
  "assets/animals/poses/polar_bear_walk2.webp",
  "assets/animals/poses/red_panda_bath.webp",
  "assets/animals/poses/red_panda_walk1.webp",
  "assets/animals/poses/red_panda_walk2.webp",
  "assets/animals/poses/shiba_bath.webp",
  "assets/animals/poses/shiba_walk1.webp",
  "assets/animals/poses/shiba_walk2.webp",
  "assets/animals/poses/shiba_work1.webp",
  "assets/animals/poses/shiba_work2.webp",
  "assets/animals/red_panda.webp",
  "assets/animals/shiba.webp",
  "assets/sky_paper_grain.webp",
  "assets/stage_isometric_day.webp",
  "assets/stage_isometric_night.webp",
  "assets/ui/app_icon_192.png",
  "assets/ui/app_icon_512.png",
  "assets/ui/guide_paw.webp",
  "assets/ui/icon_acorn.webp",
  "assets/ui/icon_back.webp",
  "assets/ui/icon_bell.webp",
  "assets/ui/icon_check.webp",
  "assets/ui/icon_close.webp",
  "assets/ui/icon_duck.webp",
  "assets/ui/icon_fire.webp",
  "assets/ui/icon_flower.webp",
  "assets/ui/icon_gold_acorn.webp",
  "assets/ui/icon_heart.webp",
  "assets/ui/icon_moon.webp",
  "assets/ui/icon_music.webp",
  "assets/ui/icon_mute.webp",
  "assets/ui/icon_sound.webp",
  "assets/ui/icon_splash.webp",
  "assets/ui/icon_star.webp",
  "assets/ui/icon_steam.webp",
  "assets/ui/icon_sun.webp",
  "assets/ui/icon_tea.webp",
  "assets/ui/icon_water.webp",
  "assets/ui/icon_wind.webp",
  "assets/ui/kit_card_paper.webp",
  "assets/ui/kit_cta_bell.webp",
  "assets/ui/kit_notebook_frame.webp",
  "assets/ui/kit_pill_cream.webp",
  "assets/ui/kit_tab_label.webp",
  "assets/ui/kit_title_banner.webp",
  "assets/ui/kit_wood_sign.webp",
  "assets/ui/tab_book.webp",
  "assets/ui/tab_journal.webp",
  "assets/ui/tab_pools.webp",
  "assets/ui/tab_staff.webp",
  "index.html",
  "manifest.webmanifest",
  "panels.css",
  "src/guide.js",
  "src/market.js",
  "src/mail.js",
  "src/animals.js",
  "src/audio.js",
  "src/data.js",
  "src/icons.js",
  "src/journal.js",
  "src/license.js",
  "src/main.js",
  "src/motion.js",
  "src/renderer.js",
  "src/state.js",
  "src/ui.js",
  "styles.css"
];
const scope = self.registration.scope;
const prefix = 'animal-hot-springs|' + scope + '|';
const cacheName = prefix + SOURCE_VERSION;
const indexURL = new URL('index.html', scope).href;
const allowed = new Set(FILES.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  // addAll is atomic: a broken upload leaves the previous worker in control.
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...allowed].map(url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  let key = url.href;
  if (event.request.mode === 'navigate') {
    // Share links may include campaign parameters. Only serve our two real entry paths.
    url.search = '';
    if (url.href !== scope && url.href !== indexURL) return;
    key = indexURL;
  }
  if (!allowed.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    // The published package is pinned as a unit until all tabs on the previous version close.
    // Source previews prefer live edits when online.
    if (SOURCE_VERSION.startsWith('source-')) {
      try {
        const fresh = await fetch(event.request);
        if (fresh.ok) {
          await cache.put(key, fresh.clone());
          return fresh;
        }
        return fresh;
      } catch { /* A previously installed source preview can also run offline. */ }
    }
    return (await cache.match(key)) || fetch(event.request);
  })());
});
