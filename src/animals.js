import { animals } from './data.js';

// Crop transparent export margins once. Runtime masking uses the scene waterline.
function loadArt(url) {
  const pair = [];
  const image = new Image();
  image.onload = () => {
    const scratch = document.createElement('canvas');
    scratch.width = image.naturalWidth;
    scratch.height = image.naturalHeight;
    const context = scratch.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const { width, height } = scratch;
    const rgba = context.getImageData(0, 0, width, height).data;
    let left = width, top = height, right = 0, bottom = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (rgba[4 * (y * width + x) + 3] < 14) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    for (let night = 0; night <= 1; night++) {
      const art = document.createElement('canvas');
      art.width = Math.max(1, right - left + 1);
      art.height = Math.max(1, bottom - top + 1);
      const brush = art.getContext('2d');
      brush.drawImage(image, -left, -top);
      if (night) {
        brush.globalCompositeOperation = 'source-atop';
        brush.fillStyle = 'rgba(41,49,82,.22)';
        brush.fillRect(0, 0, art.width, art.height);
      }
      pair[night] = art;
    }
  };
  image.src = url;
  return pair;
}

// A single 8:1 downsample in Chromium drops thin ink lines. Reuse half-size
// copies and choose the last one still larger than the actual device pixels.
const halfSize = new WeakMap();
function atPixelHeight(art, pixels) {
  let level=art;
  while (level.height >= 2*Math.max(16,pixels)) {
    let smaller=halfSize.get(level);
    if (!smaller) {
      smaller=document.createElement('canvas');
      smaller.width=Math.max(1,Math.round(level.width/2));
      smaller.height=Math.max(1,Math.round(level.height/2));
      smaller.getContext('2d').drawImage(level,0,0,smaller.width,smaller.height);
      halfSize.set(level,smaller);
    }
    level=smaller;
  }
  return level;
}

// Visible standing height of each pair's first frame, and the floor contact
// under the body in each cropped frame. Props and tails can extend asymmetrically.
// Frame two keeps the same pixel scale, including the rabbit's deliberate bow.
const staffFrames = {
  0: {walk:[435, .54, .54], work:[421, .55, .43]},
  6: {walk:[391, .58, .57], work:[418, .60, .62]},
  3: {walk:[426, .52, .52], work:[422, .51, .55]},
};
const sprites = new Map();
function getSprite(species) {
  if (sprites.has(species)) return sprites.get(species);
  const animal = animals[species];
  const id = animal.sprite.split('/').pop().replace('.webp', '');
  const record = { stand: loadArt(animal.sprite) };
  for (const pose of ['walk1', 'walk2', 'bath']) {
    record[pose] = loadArt('./assets/animals/poses/' + id + '_' + pose + '.webp');
  }
  if (id === 'ginger_cat') record.napping = loadArt('./assets/animals/poses/ginger_cat_nap.webp');
  if (staffFrames[species]) {
    for (const pose of ['work1', 'work2']) {
      record[pose] = loadArt('./assets/animals/poses/' + id + '_' + pose + '.webp');
    }
  }
  sprites.set(species, record);
  return record;
}
getSprite(0);
getSprite(2);

export function drawAnimal(ctx, species, x, y, size, pose='stand', t=0, night=false, facing=1, step=0, waterY=null, blend=0) {
  const record=getSprite(species), tint=Number(night);
  const walking=pose==='walking', jumping=pose==='jumping_in', working=pose==='job';
  const bathing=pose==='bathing' || pose==='celebrating';
  const asleep=pose==='nap' || pose==='napping';
  const frame=walking ? Math.floor(step)%2 : working ? Math.floor(t*2.4)%2 : 0;
  const key=walking ? 'walk'+(frame+1) : working ? 'work'+(frame+1) :
    jumping ? 'walk2' : bathing ? 'bath' : pose==='napping' ? 'napping' : 'stand';
  const stride=walking ? Math.sin(Math.PI*(step%1)) : 0;
  const breath=pose==='portrait'?0:Math.sin(t*(asleep?1.5:2.6)+species*1.3)*(asleep?.038:.019);
  const bob=walking ? -stride*size*.025 : bathing ? Math.sin(t*2+species)*size*.018 :
    pose==='snack' ? -Math.abs(Math.sin(t*7.2+species))*size*.036 : 0;
  const tilt=walking ? Math.sin(step*Math.PI)*.048 : bathing ? Math.sin(t*1.45+species)*.033 :
    pose==='snack' ? Math.sin(t*7.2+species)*.045 : pose==='nap' ? -.10+Math.sin(t*1.5)*.018 : 0;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  if (waterY != null) {
    ctx.beginPath();
    ctx.rect(x-size*2,waterY-size*3,size*4,size*3);
    ctx.clip();
  }
  ctx.translate(x,y+bob);
  // Switch hand-drawn keys at the apex, where the animal tucks its paws.
  // Drawing both transparently would give a jumping guest two faces and four ears.
  const landed=jumping && blend>=.5;
  const name=landed?'bath':key;
  const art=record[name]?.[tint] || record.stand[tint];
  if (art) {
    const group=name.startsWith('walk')?'walk':name.startsWith('work')?'work':null;
    const registration=group && staffFrames[species]?.[group];
    const unit=size/(registration?.[0] || art.height);
    const width=art.width*unit*(1-breath*.55), height=art.height*unit*(1+breath);
    const anchor=registration ? registration[name.endsWith('2')?2:1] : .5;
    const immersion=jumping?blend:bathing?1:0;
    const turn=walking||working||asleep||pose==='stand'||pose==='snack'||(jumping&&!landed);
    ctx.scale(turn?facing:1,1);
    ctx.rotate(tilt);
    const matrix=ctx.getTransform();
    const texture=atPixelHeight(art,height*Math.hypot(matrix.c,matrix.d));
    ctx.drawImage(texture,-width*anchor,-height*(1-immersion*.27),width,height);
  }
  ctx.restore();
}
