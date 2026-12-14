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
];

// ---------- 과일 (색깔 분류) ----------
const FRUITS = {
  red:    [ { name: '사과',   emoji: '🍎', art: 'apple' },
            { name: '딸기',   emoji: '🍓', art: 'strawberry' },
            { name: '체리',   emoji: '🍒', art: 'cherry' } ],
  yellow: [ { name: '바나나', emoji: '🍌', art: 'banana' },
            { name: '레몬',   emoji: '🍋', art: 'lemon' },
            { name: '바나나', emoji: '🍌', art: 'banana' } ],
  green:  [ { name: '청사과', emoji: '🍏', art: 'green_apple' },
            { name: '멜론',   emoji: '🍈', art: 'melon' },
            { name: '키위',   emoji: '🥝', art: 'kiwi' } ],
};
// 냉장고 칸 (위 → 아래 순서, fridge_open.png 의 세 칸)
const FRIDGE_ROWS = ['red', 'yellow', 'green'];
const COLOR_BINS = {
  red:    { label: '빨간색 칸', color: '#EF5350' },
  yellow: { label: '노란색 칸', color: '#FFD43B' },
  green:  { label: '초록색 칸', color: '#65BD63' },
};

// ---------- 블럭 (모양 분류) ----------
// 색깔을 일부러 섞어서 "모양"만 보고 나누도록 함
const BLOCK_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc'];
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
             look: { hair: 'long', hairColor: '#5b3a29', skin: '#ffd9b8', shirt: '#ff9db5', pants: '#6c7bd9', extra: 'apron' }, h: 36 },
  dad:     { name: '아빠', art: 'dad',
             look: { hair: 'short', hairColor: '#2b2b2b', skin: '#f3c9a0', shirt: '#6fb3ff', pants: '#4a4a6a', extra: 'tie' }, h: 40 },
  sibling: { name: '동생', art: 'sibling',
             look: { hair: 'pigtail', hairColor: '#3b2a20', skin: '#ffe0c4', shirt: '#ffd166', pants: '#ff8c69' }, h: 25 },
  guide:   { name: '안내', art: 'sticker', emoji: '🏠' },
};

// ---------- 캐릭터 ----------
const CHAR_PRESETS = ['char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6'];
const MAKER = {
  hair:      [ ['short', '짧은 머리'], ['bob', '단발'], ['pigtail', '양갈래'], ['long', '긴 머리'] ],
  hairColor: [ ['#2b2b2b', '검은색'], ['#6b4226', '갈색'], ['#c68642', '밝은 갈색'], ['#f2c14e', '노란색'] ],
  skin:      [ ['#ffe0c4', '밝은 피부'], ['#f3c9a0', '살구색 피부'], ['#d9a074', '갈색 피부'], ['#a8714a', '진한 갈색 피부'] ],
  shirt:     [ ['#ff6b6b', '빨간 옷'], ['#ffa94d', '주황 옷'], ['#ffd43b', '노란 옷'], ['#51cf66', '초록 옷'], ['#4dabf7', '파란 옷'], ['#b197fc', '보라 옷'] ],
};
// 별명 그림 버튼
const NICKS = [
  { name: '토끼',   emoji: '🐰' },
  { name: '곰돌이', emoji: '🧸', art: 'reward_bear' },
  { name: '별이',   emoji: '⭐', art: 'sticker' },
];
