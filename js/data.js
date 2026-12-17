/* =========================================================
   게임 데이터: 수준별 분류 기준, 물건 목록, 그림 이름
   - 1수준: 분류 기준 2개 / 2수준: 분류 기준 3개
   - 크기 분류(빨래)는 두 수준 모두 기준 2개 (큰 옷장 / 작은 옷장)
   - art: images/ 폴더의 그림 이름 (없으면 이모지·코드 그림으로 나옴)
   ========================================================= */

// ---------- 빨래 (크기 분류) : 그림은 이름.png + 이름_folded.png 한 쌍 ----------
const CLOTHES = [
  { type: 'shirt',  name: '셔츠',   emoji: '👔', art: 'shirt' },
  { type: 'pants',  name: '바지',   emoji: '👖', art: 'pants' },
  { type: 'socks',  name: '양말',   emoji: '🧦', art: 'socks' },
  { type: 'coat',   name: '외투',   emoji: '🧥', art: 'coat' },
  { type: 'tshirt', name: '티셔츠', emoji: '👕', art: 'tshirt' },
  // 더 넣을 옷 (extra): images/ 에 그림이 있을 때만 게임에 나옴 → docs/GPT_정리물건_그림목록.md
  { type: 'skirt',   name: '치마',   emoji: '👗', art: 'skirt',   extra: true },
  { type: 'dress',   name: '원피스', emoji: '👗', art: 'dress',   extra: true },
  { type: 'shorts',  name: '반바지', emoji: '🩳', art: 'shorts',  extra: true },
  { type: 'sweater', name: '스웨터', emoji: '🧶', art: 'sweater', extra: true },
  { type: 'hoodie',  name: '후드티', emoji: '🧥', art: 'hoodie',  extra: true },
  { type: 'pajamas', name: '잠옷',   emoji: '🛌', art: 'pajamas', extra: true },
  { type: 'vest',    name: '조끼',   emoji: '🦺', art: 'vest',    extra: true },
];

// ---------- 과일 (색깔 분류) ----------
// extra: images/ 에 그림이 있을 때만 게임에 나옴 (색깔마다 6개까지)
const FRUITS = {
  red:    [ { name: '사과',   emoji: '🍎', art: 'apple' },
            { name: '딸기',   emoji: '🍓', art: 'strawberry' },
            { name: '체리',   emoji: '🍒', art: 'cherry' },
            { name: '석류',   emoji: '🔴', art: 'pomegranate', extra: true },
            { name: '산딸기', emoji: '🔴', art: 'raspberry',   extra: true },
            { name: '토마토', emoji: '🍅', art: 'tomato',      extra: true } ],
  yellow: [ { name: '바나나', emoji: '🍌', art: 'banana' },
            { name: '레몬',   emoji: '🍋', art: 'lemon' },
            { name: '참외',   emoji: '🟡', art: 'chamoe',    extra: true },
            { name: '유자',   emoji: '🟡', art: 'yuja',      extra: true },
            { name: '망고',   emoji: '🥭', art: 'mango',     extra: true },
            { name: '골드키위', emoji: '🥝', art: 'gold_kiwi', extra: true } ],
  green:  [ { name: '청사과', emoji: '🍏', art: 'green_apple' },
            { name: '멜론',   emoji: '🍈', art: 'melon' },
            { name: '키위',   emoji: '🥝', art: 'kiwi' },
            { name: '청포도', emoji: '🍇', art: 'green_grape', extra: true },
            { name: '라임',   emoji: '🟢', art: 'lime',        extra: true },
            { name: '아보카도', emoji: '🥑', art: 'avocado',   extra: true } ],
};
// 지금 쓸 수 있는 옷·과일 (기본 + 그림이 들어온 extra)
const clothesAvail = () => CLOTHES.filter(c => !c.extra || hasArt(c.art)).map(c => c.type);
const fruitsAvail = col => FRUITS[col].filter(f => !f.extra || hasArt(f.art));
// 냉장고 칸 (위 → 아래 순서, fridge_open.png 의 세 칸)
const FRIDGE_ROWS = ['red', 'yellow', 'green'];
const COLOR_BINS = {
  red:    { label: '빨간색 칸', color: '#EF5350' },
  yellow: { label: '노란색 칸', color: '#FFD43B' },
  green:  { label: '초록색 칸', color: '#65BD63' },
};

// ---------- 블럭 (모양 분류) ----------
// 색깔을 일부러 섞어서 "모양"만 보고 나누도록 함
// 그림 이름: block_<모양>_<색>.png (없으면 코드로 그린 모양)
const BLOCK_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc', '#ffa94d'];
const BLOCK_COLOR_KEYS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];
const SHAPE_BINS = {
  circle:   { label: '동그라미 바구니', item: '동그라미 블럭' },
  square:   { label: '네모 바구니',     item: '네모 블럭' },
  triangle: { label: '세모 바구니',     item: '세모 블럭' },
};

// ---------- 선물 (무늬 분류) ----------
// 무늬마다 같은 색 세 가지를 똑같이 써서, 색이 아니라 무늬로 나누게 함
const GIFT_COLORS = ['#ff8fab', '#74c0fc', '#ffd166'];
const PATTERN_BINS = {
  dots:    { label: '땡땡이 무늬' },
  stripes: { label: '줄무늬' },
  stars:   { label: '별 무늬' },
};
// 선물 하나에 보물 하나 (2수준 선물 9개 = 보물 9개)
const REWARDS = [
  { name: '곰 인형',   emoji: '🧸', art: 'reward_bear' },
  { name: '로봇',      emoji: '🤖', art: 'reward_robot' },
  { name: '초콜릿',    emoji: '🍫', art: 'reward_chocolate' },
  { name: '사탕',      emoji: '🍬', art: 'reward_candy' },
  { name: '게임기',    emoji: '🎮', art: 'reward_game' },
  { name: '기차',      emoji: '🚂', art: 'reward_train' },
  { name: '인형',      emoji: '🪆', art: 'reward_doll' },
  { name: '공',        emoji: '⚽', art: 'reward_ball' },
  { name: '케이크',    emoji: '🍰', art: 'reward_cake' },
];

// ---------- 수준 설정 ----------
const LEVELS = {
  1: {
    label: '1수준', desc: '두 가지로 나누기',
    clothes: ['shirt', 'pants', 'socks'],          // 큰 것 + 작은 것 = 6벌
    colors: ['red', 'yellow'],                       // 기준 2개
    shapes: ['circle', 'square'],                    // 기준 2개
    blocksPerShape: 3,
    patterns: ['dots', 'stripes'],                   // 기준 2개
    giftsPerPattern: 3,
  },
  2: {
    label: '2수준', desc: '세 가지로 나누기',
    clothes: ['shirt', 'pants', 'socks', 'coat', 'tshirt'], // 10벌 (크기는 기준 2개 그대로)
    colors: ['red', 'yellow', 'green'],              // 기준 3개
    shapes: ['circle', 'square', 'triangle'],        // 기준 3개
    blocksPerShape: 3,
    patterns: ['dots', 'stripes', 'stars'],          // 기준 3개
    giftsPerPattern: 3,
  },
};

// ---------- 등장인물 (그림이 없으면 코드로 그린 사람이 나옴) ----------
const NPCS = {
  mom:     { name: '엄마', art: 'mom',
             look: { hair: 'long', hairColor: '#5b3a29', skin: '#ffd9b8', shirt: '#ff9db5', pants: '#6c7bd9', extra: 'apron' }, h: 45 },
  dad:     { name: '아빠', art: 'dad',
             look: { hair: 'short', hairColor: '#2b2b2b', skin: '#f3c9a0', shirt: '#6fb3ff', pants: '#4a4a6a', extra: 'tie' }, h: 50 },
  sibling: { name: '동생', art: 'sibling',
             look: { hair: 'pigtail', hairColor: '#3b2a20', skin: '#ffe0c4', shirt: '#ffd166', pants: '#ff8c69' }, h: 32 },
  guide:   { name: '안내', art: 'sticker', emoji: '🏠' },
};

// ---------- 캐릭터 ----------
const CHAR_PRESETS = ['char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6'];
// ---------- 내가 꾸미기 ----------
// 그림은 모두 1024×1536 투명 PNG, 같은 자리에 겹쳐 그림 (docs/GPT_꾸미기_그림목록.md)
// 그림이 아직 없으면 js/avatar.js 의 코드 그림으로 대신 보여 줌
const LOOK_TABS = [ ['face', '얼굴'], ['hair', '머리'], ['outfit', '옷'], ['pose', '몸짓'], ['shoes', '신발'], ['acc', '액세서리'] ];
const LOOK = {
  skin:   [ ['skin1', '밝은 피부', '#ffe0c4'], ['skin2', '살구색 피부', '#f0c096'], ['skin3', '갈색 피부', '#c68b5f'] ],
  face:   [ ['smile', '방긋'], ['laugh', '활짝'], ['wink', '찡긋'], ['wow', '깜짝'], ['shy', '수줍'] ],
  hair:   [ ['short', '짧은 머리'], ['curly', '곱슬머리'], ['side', '옆 가르마'], ['bob', '단발'],
            ['pigtail', '양갈래'], ['ponytail', '묶은 머리'], ['long', '긴 머리'], ['bun', '똥머리'] ],
  outfit: [ ['tee', '파란 티셔츠'], ['stripe', '줄무늬 티'], ['dress', '노란 원피스'], ['hoodie', '초록 후드티'], ['overall', '멜빵바지'], ['skirt', '분홍 치마'] ],
  pose:   [ ['stand', '차렷'], ['wave', '손 흔들기'], ['hooray', '만세'], ['hips', '허리에 손'] ],
  shoes:  [ ['sneakers', '흰 운동화'], ['red', '빨간 운동화'], ['boots', '노란 장화'], ['sandals', '샌들'], ['maryjane', '검은 구두'] ],
  acc:    [ ['none', '없음'], ['cap', '모자'], ['ribbon', '리본'], ['glasses', '안경'], ['crown', '왕관'], ['flower', '꽃핀'], ['scarf', '목도리'] ],
};
const LOOK_DEFAULT = { skin: 'skin1', face: 'smile', hair: 'short', outfit: 'tee', pose: 'stand', shoes: 'sneakers', acc: 'none' };
// 층별 그림 파일 이름 (아래에서 위로 겹치는 순서)
const lookLayers = l => [
  'body_' + l.skin, 'arms_' + l.pose + '_' + l.skin, 'face_' + l.face, 'outfit_' + l.outfit,
  'shoes_' + l.shoes, 'hair_' + l.hair, l.acc === 'none' ? null : 'acc_' + l.acc,
].filter(Boolean);
const LOOK_ART = [
  ...LOOK.skin.map(([s]) => 'body_' + s),
  ...LOOK.pose.flatMap(([p]) => LOOK.skin.map(([s]) => 'arms_' + p + '_' + s)),
  ...['face', 'hair', 'outfit', 'shoes', 'acc'].flatMap(k => LOOK[k].filter(([v]) => v !== 'none').map(([v]) => k + '_' + v)),
];
// GPT 그림 자리가 조금 어긋나면 여기서 맞춤: 파일 이름: [오른쪽 px, 아래 px, 크기 배율] (1024×1536 기준)
const LOOK_FIX = {};
