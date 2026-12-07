// Keep species and bath indexes stable across saved guest books.
const sprites = ['shiba', 'capybara', 'ginger_cat', 'bunny', 'red_panda', 'arctic_fox', 'otter', 'hedgehog', 'corgi', 'polar_bear', 'hamster', 'fawn'];
const guests = [
  [
    '柴犬阿柴',
    '温汤',
    '温泉蛋',
    0,
    -1,
    0,
    '把赶路的木屐放得端端正正，才肯下水。',
    '今天的蛋黄软软的，和傍晚的太阳一样。',
  ],
  [
    '卡皮巴拉',
    '热汤',
    '柚子浴',
    1,
    0,
    0,
    '总能把一颗橘子稳稳顶到散场。',
    '橘子在头顶，云朵在水里。我坐了一下午。',
  ],
  [
    '软糯橘猫',
    '温汤',
    '温毛巾',
    0,
    -1,
    0,
    '入池之前，先把毛巾踩出两个小窝。',
    '掌柜递来的毛巾，正好盖住一只耳朵。',
  ],
  [
    '垂耳白兔',
    '足汤',
    '草莓大福',
    2,
    -1,
    65,
    '从春天的田埂带来一点莓果香。',
    '有一片花瓣贴在耳尖，回家才发现。',
  ],
  [
    '小熊猫团团',
    '热汤',
    '抹茶浴',
    1,
    3,
    155,
    '用蓬松的大尾巴数着木廊上的脚步。',
    '茶香顺着蒸汽往上爬，我也跟着打了个哈欠。',
  ],
  [
    '银狐阿雪',
    '足汤',
    '樱花浴',
    2,
    2,
    320,
    '雪落之前，总会来这里留下一个爪印。',
    '窗外下雪了，水面上的樱花还开着。',
  ],
  [
    '水獭小胖',
    '温汤',
    '牛奶浴',
    0,
    1,
    35,
    '口袋里藏着一颗最圆的小石头。',
    '把石头洗得亮亮的，送给今天添水的人。',
  ],
  [
    '刺猬团子',
    '热汤',
    '烤红薯',
    1,
    -1,
    105,
    '背上的秋叶，经常跟着一起进门。',
    '红薯掰开的那一声，像秋天轻轻说了晚安。',
  ],
  [
    '柯基短腿',
    '温汤',
    '蜂蜜柠檬水',
    0,
    -1,
    220,
    '跨过低低的木门槛，也要使足劲儿。',
    '今天走了一千步，最后三步是跑进汤屋的。',
  ],
  [
    '北极熊大白',
    '热汤',
    '牛奶浴',
    1,
    1,
    480,
    '身形像座雪山，却偏爱最小的茶盏。',
    '故乡的雪和这里的牛奶，都有柔软的白色。',
  ],
  [
    '仓鼠麻薯',
    '温汤',
    '糖炒栗子',
    0,
    -1,
    15,
    '会把一颗栗子捧在手心暖很久。',
    '带了两颗栗子，一颗自己吃，一颗留给明天。',
  ],
  [
    '梅花鹿清音',
    '私汤',
    '柚子浴',
    3,
    0,
    700,
    '穿过山间薄雾时，鹿角上还挂着露珠。',
    '枝头的月亮落进池里，我让它先泡。',
  ],
];
export const animals = guests.map(([name, temperature, treat, pool, bath, reputation, desc, diary], i) => ({
  name,
  sprite: './assets/animals/' + sprites[i] + '.webp',
  temperature,
  treat,
  pref: temperature + ' · ' + treat,
  pool,
  bath,
  reputation,
  desc,
  diary,
  vip: [5, 9, 11].includes(i),
}));
export const pools = [
  {
    name: '竹筒露天石池',
    capacity: 1,
    desc: '竹筒滴着山泉，圆石圈起一人份的清静。',
    temp: '温汤',
    color: '#A8D5C8',
    fee: 8,
    acorns: 0,
    gold: 0,
  },
  {
    name: '翡翠露天大汤',
    capacity: 2,
    desc: '青石蓄热，山泉沿着暖石缓缓注入。',
    temp: '热汤',
    color: '#8FC6C0',
    fee: 13,
    acorns: 280,
    gold: 2,
  },
  {
    name: '双木足汤桶',
    capacity: 2,
    desc: '木凳边一对小汤桶，朋友们可以并肩暖脚。',
    temp: '足汤',
    color: '#F5D5D8',
    fee: 19,
    acorns: 1200,
    gold: 10,
  },
  {
    name: '室内瓷砖私汤',
    capacity: 1,
    reputation: 220,
    desc: '推开障子门，是贵宾们偏爱的静谧私汤。',
    temp: '私汤',
    color: '#E9D8A6',
    fee: 28,
    acorns: 3800,
    gold: 28,
  },
];
export const baths = [
  { name: '柚子', desc: '鲜柚浮在水上，散出山野果香。', color: '#E9D8A6' },
  { name: '牛奶', desc: '温热的乳白色水面，像新铺的云。', color: '#E9E7D7' },
  { name: '樱花', desc: '胭脂色的花瓣在瓷沿边轻轻碰头。', color: '#F5D5D8' },
  { name: '抹茶', desc: '茶叶在蒸汽里舒展，汤色浅绿。', color: '#B9CD9F' },
];
export const temperatures = ['微温 38°', '暖汤 41°', '热汤 44°'];
export const recipes = [
  { name: '冬至金柚秘汤', temp: 2, bath: 0, hint: '冬至的果皮，在腾腾热气里泛金。' },
  { name: '宇治翠茶汤', temp: 1, bath: 3, hint: '茶末最爱不急不慢的暖意。' },
  { name: '云朵初乳汤', temp: 0, bath: 1, hint: '轻轻暖过，白云才不会散。' },
  { name: '落樱美人汤', temp: 1, bath: 2, hint: '花瓣在掌心般的温度里舒展。' },
  { name: '暖融奶盖汤', temp: 2, bath: 1, hint: '炉边的乳香，正等待热气托起。' },
  { name: '晨露花瓣汤', temp: 0, bath: 2, hint: '清晨的花，舍不得最后一滴露。' },
  { name: '炭焙煎茶汤', temp: 2, bath: 3, hint: '热浪翻滚时，茶香更浓。' },
  { name: '清风蜜柚汤', temp: 0, bath: 0, hint: '不烫手的泉水里，藏着一缕果香。' },
];
export function recipeIndex(temp, bath) {
  return recipes.findIndex(recipe => recipe.temp === temp && recipe.bath === bath);
}
export const flyers = [
  { name: '全岛迎客', targets: [], rep: 0, desc: '所有已解锁的客人均等受邀。' },
  { name: '柚子热汤特辑', targets: [1, 4, 7], rep: 0, desc: '卡皮巴拉、小熊猫、刺猬的来访权重 ×5。' },
  { name: '樱花私汤邀约', targets: [3, 5, 6], rep: 0, desc: '垂耳兔、银狐、水獭的来访权重 ×5。' },
  { name: '雪夜 VIP 专场', targets: [5, 9, 11], rep: 80, desc: '银狐、北极熊、梅花鹿的来访权重 ×5。' },
];
export const menu = [
  {name:'温泉牛奶', line:'奶瓶还是暖的呀。', icon:'water', sale:4, acorns:0, rep:0},
  {name:'蜂蜜柠檬', line:'杯底还藏着一片柠檬！', icon:'sun', sale:5, acorns:0, rep:0},
  {name:'暖焙茶', line:'好香，想再坐一会儿。', icon:'tea', sale:8, acorns:95, rep:15},
  {name:'糖心温泉蛋', line:'蛋黄软得刚刚好。', icon:'steam', sale:10, acorns:180, rep:40},
  {name:'炭烤蜜薯', line:'捧在爪心里暖乎乎的。', icon:'fire', sale:12, acorns:300, rep:75},
  {name:'草莓大福', line:'最后一口留给草莓！', icon:'flower', sale:15, acorns:460, rep:120},
];
export function menuSale(id, level) {
  return level ? { acorns:menu[id].sale + 3 * (level-1), rep:level } : {acorns:0, rep:0};
}
export const poolStages = [
  {level:1, name:'初始阶', passive:'基础泡汤'},
  {level:3, name:'进阶阶', passive:'稀有客人来访率 +18%'},
  {level:6, name:'灵泉阶', passive:'30% 概率获得双倍声誉星'},
  {level:10, name:'秘境传说阶', passive:'25% 概率额外掉落金橡果'},
];
export const poolTitles = [
  ['竹筒露天石池','苔石竹泉','听竹灵泉','竹影月秘境'],
  ['翡翠露天大汤','翠雾大汤','云翠灵泉','翡翠云海秘境'],
  ['双木足汤桶','桧木暖足','桧香灵泉','古木花庭秘境'],
  ['室内瓷砖私汤','瓷光雅汤','玉瓷灵泉','白瓷星河秘境'],
];
export const poolFee = (id, level) => level ? pools[id].fee + 4 * (level - 1) : 0;
export const staffSpeed = level => level ? 48 + level * 13 : 0;
export const staffInterval = (id, level) => id === 0 ? 24 / (1 + level * .45) : 5.5 / (1 + level * .4);
export const furniture = [
  { name: '阳台暖被', desc: '晒透的小被子裹着暖意，每级每分钟产 4 橡果。', acorns: 140, gold: 0, rate: 4 },
  {
    name: '复古茶席',
    desc: '微沸的茶汤暖着陶盏。每级每分钟产 8 橡果。',
    acorns: 480,
    gold: 2,
    rate: 8,
  },
  {
    name: '粉色浴袍架',
    desc: '把每件浴袍都晒出阳光的香气。每级每分钟产 14 橡果。',
    acorns: 1350,
    gold: 8,
    rate: 14,
  },
  { name: '灯笼祈福阵', desc: '小灯笼里藏着远客的心愿，每级每分钟产 22 橡果。', acorns: 3200, gold: 18, rate: 22 },
];
export const staff = [
  { name: '门童阿柴', species: 0, desc: '守在门廊摇铃，升级可缩短招呼客人的间隔。', acorns: 220, gold: 0 },
  { name: '账房小獭', species: 6, desc: '把池边的橡果收进钱匣，升级可加快收取。', acorns: 680, gold: 4 },
  { name: '侍汤白兔', species: 3, desc: '为客人送上心头好，也会端去烤好的点心。', acorns: 1650, gold: 12 },
];
export const snacks = [
  { name: '温泉蛋', desc: '敲开浅褐色的蛋壳，蛋黄还是软的。' },
  { name: '烤红薯', desc: '纸包里的红薯冒着热气，甜得像蜜。' },
  { name: '糖炒栗子', desc: '炉边的栗子噼啪响，一颗刚好捧满小爪。' },
];
export const achievements = [
  { name: '初次相逢', desc: '累计满足 5 次客人的心愿。', metric: 'served', target: 5, acorns: 35, gold: 1 },
  { name: '炉边学徒', desc: '收好 8 份炉边烤食。', metric: 'roasted', target: 8, acorns: 65, gold: 2 },
  { name: '半本爪印', desc: '图鉴记录 6 种动物。', metric: 'species', target: 6, acorns: 120, gold: 3 },
  { name: '门庭若市', desc: '累计接待 50 位汤客。', metric: 'visits', target: 50, acorns: 180, gold: 4 },
  { name: '百客盈门', desc: '累计接待 150 位汤客。', metric: 'visits', target: 150, acorns: 380, gold: 8 },
  { name: '秘汤宗师', desc: '发现全部 8 种隐藏秘汤配方。', metric: 'recipes', target: 8, acorns: 320, gold: 8 },
  { name: '四季皆汤', desc: '让四座汤池全部开汤。', metric: 'pools', target: 4, acorns: 450, gold: 10 },
  { name: '名汤千客', desc: '累计接待 400 位汤客。', metric: 'visits', target: 400, acorns: 900, gold: 16 },
  { name: '五星传说', desc: '将汤屋声誉提升至 950（五星传说温泉）。', metric: 'rep', target: 950, acorns: 1200, gold: 20 },
  { name: '一册团圆', desc: '与全部 12 种动物相逢。', metric: 'species', target: 12, acorns: 1500, gold: 25 },
];
