/* =========================================================
   게임 데이터: 수준별 분류 기준, 물건 목록, 대사
   - 1수준: 분류 기준 2개 / 2수준: 분류 기준 3개
   - 크기 분류(빨래)는 두 수준 모두 기준 2개 (큰/작은)
   ========================================================= */

// ---------- 빨래 (크기 분류) ----------
// art: images/ 폴더의 그림 이름 (없으면 이모지로 나옴)
const CLOTHES = [
  { type: 'shirt',  name: '셔츠',   emoji: '👔', art: 'cloth_shirt' },
  { type: 'pants',  name: '바지',   emoji: '👖', art: 'cloth_pants' },
  { type: 'socks',  name: '양말',   emoji: '🧦', art: 'cloth_socks' },
  { type: 'coat',   name: '외투',   emoji: '🧥', art: 'cloth_coat' },
  { type: 'tshirt', name: '티셔츠', emoji: '👕', art: 'cloth_tshirt' },
];

// ---------- 과일 (색깔 분류) ----------
const FRUITS = {
  red:    [ { name: '사과', emoji: '🍎', art: 'fruit_apple' },
            { name: '딸기', emoji: '🍓', art: 'fruit_strawberry' },
            { name: '체리', emoji: '🍒', art: 'fruit_cherry' },
            { name: '딸기', emoji: '🍓', art: 'fruit_strawberry' } ],
  yellow: [ { name: '바나나', emoji: '🍌', art: 'fruit_banana' },
            { name: '레몬',   emoji: '🍋', art: 'fruit_lemon' },
            { name: '바나나', emoji: '🍌', art: 'fruit_banana' },
            { name: '레몬',   emoji: '🍋', art: 'fruit_lemon' } ],
  green:  [ { name: '청사과', emoji: '🍏', art: 'fruit_greenapple' },
            { name: '멜론',   emoji: '🍈', art: 'fruit_melon' },
            { name: '키위',   emoji: '🥝', art: 'fruit_kiwi' } ],
};
const COLOR_BINS = {
  red:    { label: '빨간색 칸', color: '#ff5d5d' },
  yellow: { label: '노란색 칸', color: '#ffd23f' },
  green:  { label: '초록색 칸', color: '#5cc96b' },
};

// ---------- 블럭 (모양 분류) ----------
// 색깔을 일부러 섞어서 "모양"만 보고 나누도록 함
const BLOCK_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc'];
const SHAPE_BINS = {
  circle:   { label: '동그라미 바구니' },
  square:   { label: '네모 바구니' },
  triangle: { label: '세모 바구니' },
};

// ---------- 선물 (무늬 분류) ----------
const GIFT_COLORS = ['#ff8fab', '#74c0fc', '#ffd166', '#8ce99a', '#c3a6ff', '#ffa94d'];
const PATTERN_BINS = {
  dots:    { label: '땡땡이 무늬' },
  stripes: { label: '줄무늬' },
  stars:   { label: '별 무늬' },
};
const REWARD_TOYS = [
  { name: '곰 인형', emoji: '🧸', art: 'reward_teddy' },
  { name: '자동차',  emoji: '🚗', art: 'reward_car' },
  { name: '공룡',    emoji: '🦖', art: 'reward_dino' },
  { name: '로봇',    emoji: '🤖', art: 'reward_robot' },
  { name: '풍선',    emoji: '🎈', art: 'reward_balloon' },
  { name: '공',      emoji: '⚽', art: 'reward_ball' },
  { name: '요요',    emoji: '🪀', art: 'reward_yoyo' },
  { name: '연',      emoji: '🪁', art: 'reward_kite' },
  { name: '팽이',    emoji: '🎯', art: 'reward_top' },
];
const REWARD_SNACKS = [
  { name: '쿠키',       emoji: '🍪', art: 'reward_cookie' },
  { name: '막대 사탕',  emoji: '🍭', art: 'reward_lollipop' },
  { name: '도넛',       emoji: '🍩', art: 'reward_donut' },
  { name: '주스',       emoji: '🧃', art: 'reward_juice' },
  { name: '초콜릿',     emoji: '🍫', art: 'reward_chocolate' },
  { name: '아이스크림', emoji: '🍦', art: 'reward_icecream' },
  { name: '컵케이크',   emoji: '🧁', art: 'reward_cupcake' },
  { name: '사탕',       emoji: '🍬', art: 'reward_candy' },
  { name: '푸딩',       emoji: '🍮', art: 'reward_pudding' },
];

// ---------- 수준 설정 ----------
const LEVELS = {
  1: {
    label: '1수준',
    clothes: ['shirt', 'pants', 'socks'],          // 큰 것 + 작은 것 = 6벌
    colors: ['red', 'yellow'],                       // 기준 2개
    shapes: ['circle', 'square'],                    // 기준 2개
    blocksPerShape: 4,
    patterns: ['dots', 'stripes'],                   // 기준 2개
    giftsPerPattern: 3,
  },
  2: {
    label: '2수준',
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
  mom:     { name: '엄마', art: 'npc_mom',
             look: { hair: 'long', hairColor: '#5b3a29', skin: '#ffd9b8', shirt: '#ff9db5', pants: '#6c7bd9', extra: 'apron' }, h: 33 },
  dad:     { name: '아빠', art: 'npc_dad',
             look: { hair: 'short', hairColor: '#2b2b2b', skin: '#f3c9a0', shirt: '#6fb3ff', pants: '#4a4a6a', extra: 'tie' }, h: 37 },
  sibling: { name: '동생', art: 'npc_sibling',
             look: { hair: 'pigtail', hairColor: '#3b2a20', skin: '#ffe0c4', shirt: '#ffd166', pants: '#ff8c69' }, h: 24 },
  guide:   { name: '안내', art: 'npc_guide', emoji: '🏠' },
};

// ---------- 캐릭터 만들기 선택지 ----------
const MAKER = {
  hair:      [ ['short', '짧은 머리'], ['bob', '단발'], ['pigtail', '양갈래'], ['long', '긴 머리'] ],
  hairColor: [ '#2b2b2b', '#6b4226', '#c68642', '#f2c14e' ],
  skin:      [ '#ffe0c4', '#f3c9a0', '#d9a074', '#a8714a' ],
  shirt:     [ '#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc' ],
};
