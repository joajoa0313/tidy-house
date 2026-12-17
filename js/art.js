/* =========================================================
   그림 도우미
   - images/이름.png (배경은 .jpg) 가 있으면 그 그림을, 없으면 이모지/코드 그림을 씀
   - 새 그림은 images 폴더에 파일 이름만 맞춰 넣으면 자동으로 바뀜
   ========================================================= */

const IMG_DIR = 'images/';
const IMG_OK = {};   // 불러오기에 성공한 그림 이름 → 주소

// 게임이 찾아보는 모든 그림 이름 (docs/이미지_목록.md 와 같음)
const ALL_ART = [
  'title_bg', 'logo',
  'bg_living', 'bg_room', 'bg_kitchen', 'bg_playroom',
  'closet', 'fridge', 'basket', 'gift_pile',
  'closet_big', 'closet_small', 'fridge_open',
  'mom', 'dad', 'sibling', 'sticker',
  ...CHAR_PRESETS,
  ...CLOTHES.flatMap(c => [c.art, c.art + '_folded']),
  ...Object.values(FRUITS).flat().map(f => f.art),
  ...['circle', 'square', 'triangle'].flatMap(s => BLOCK_COLOR_KEYS.map(c => `block_${s}_${c}`)),
  ...REWARDS.map(r => r.art),
  ...LOOK_ART,
];
// 배경처럼 큰 그림은 jpg 로 먼저 찾아봄 (용량이 작음)
const JPG_FIRST = k => /^(bg_|title_bg)/.test(k);

function loadOne(k, ext) {
  return new Promise(res => {
    const img = new Image();
    const t = setTimeout(() => res(false), 8000);
    img.onload = () => { clearTimeout(t); IMG_OK[k] = IMG_DIR + k + '.' + ext; res(true); };
    img.onerror = () => { clearTimeout(t); res(false); };
    img.src = IMG_DIR + k + '.' + ext;
  });
}
function preloadArt(onProgress) {
  const keys = [...new Set(ALL_ART)];
  let n = 0;
  return Promise.all(keys.map(async k => {
    const [a, b] = JPG_FIRST(k) ? ['jpg', 'png'] : ['png', 'jpg'];
    if (!(await loadOne(k, a))) await loadOne(k, b);
    onProgress && onProgress(++n, keys.length);
  }));
}

const hasArt = k => !!IMG_OK[k];
const imgTag = (k, cls = '', alt = '') => `<img class="art-img ${cls}" src="${IMG_OK[k] || IMG_DIR + k + '.png'}" alt="${alt}" draggable="false">`;

// 그림이 있으면 그림, 없으면 대신 보여줄 HTML
function art(k, fallback, cls = '') {
  return hasArt(k) ? imgTag(k, cls) : fallback;
}
const emo = (e, cls = '') => `<span class="emo ${cls}">${e}</span>`;

// ---------- 사람 그리기 (주인공, 엄마, 아빠, 동생) ----------
function personSVG(o) {
  const { hair = 'short', hairColor = '#333', skin = '#ffe0c4', shirt = '#4dabf7', pants = '#555', extra } = o;
  const hairBack = {
    long:    `<path d="M20 50 Q18 18 50 18 Q82 18 80 50 L84 112 Q50 122 16 112 Z" fill="${hairColor}"/>`,
    bob:     `<path d="M19 70 Q14 18 50 18 Q86 18 81 70 Z" fill="${hairColor}"/>`,
    pigtail: `<circle cx="17" cy="52" r="11" fill="${hairColor}"/><circle cx="83" cy="52" r="11" fill="${hairColor}"/>
              <circle cx="22" cy="44" r="3.5" fill="#ff6b9a"/><circle cx="78" cy="44" r="3.5" fill="#ff6b9a"/>`,
    short:   ``,
  }[hair] || '';
  const hairFront = {
    short:   `<path d="M21 52 Q19 18 50 17 Q81 18 79 52 Q74 34 56 33 Q60 40 50 40 Q42 34 32 37 Q24 42 21 52 Z" fill="${hairColor}"/>`,
    bob:     `<path d="M21 58 Q19 18 50 17 Q81 18 79 58 Q74 36 50 34 Q26 36 21 58 Z" fill="${hairColor}"/>`,
    pigtail: `<path d="M22 50 Q20 18 50 17 Q80 18 78 50 Q70 32 50 33 Q30 32 22 50 Z" fill="${hairColor}"/>`,
    long:    `<path d="M21 56 Q19 18 50 17 Q81 18 79 56 Q72 32 50 33 Q28 32 21 56 Z" fill="${hairColor}"/>`,
  }[hair] || '';
  const extras = {
    apron: `<path d="M38 96 L62 96 L66 134 Q50 138 34 134 Z" fill="#fff" opacity=".92"/><circle cx="50" cy="114" r="4" fill="#ffb3c7"/>`,
    tie:   `<path d="M47 86 L53 86 L55 92 L52 118 L50 122 L48 118 L45 92 Z" fill="#e8590c"/>`,
  }[extra] || '';
  return `<svg class="person-svg" viewBox="0 0 100 170" xmlns="http://www.w3.org/2000/svg">
    <rect x="36" y="126" width="12" height="34" rx="6" fill="${pants}"/>
    <rect x="52" y="126" width="12" height="34" rx="6" fill="${pants}"/>
    <ellipse cx="41" cy="161" rx="9" ry="5" fill="#3d3d3d"/><ellipse cx="59" cy="161" rx="9" ry="5" fill="#3d3d3d"/>
    ${hair === 'long' ? hairBack : ''}
    <g class="arm-l"><rect x="19" y="86" width="12" height="38" rx="6" fill="${shirt}" transform="rotate(14 25 88)"/>
      <circle cx="20" cy="124" r="6" fill="${skin}"/></g>
    <g class="arm-r"><rect x="69" y="86" width="12" height="38" rx="6" fill="${shirt}" transform="rotate(-14 75 88)"/>
      <circle cx="80" cy="124" r="6" fill="${skin}"/></g>
    <path d="M29 88 Q50 78 71 88 L74 134 Q50 141 26 134 Z" fill="${shirt}"/>
    ${extras}
    <rect x="44" y="74" width="12" height="10" fill="${skin}"/>
    ${hair !== 'long' ? hairBack : ''}
    <circle cx="50" cy="50" r="29" fill="${skin}"/>
    <ellipse cx="40" cy="54" rx="3.4" ry="4.2" fill="#2b2b2b"/><ellipse cx="60" cy="54" rx="3.4" ry="4.2" fill="#2b2b2b"/>
    <circle cx="41.2" cy="52.6" r="1.1" fill="#fff"/><circle cx="61.2" cy="52.6" r="1.1" fill="#fff"/>
    <ellipse cx="33" cy="63" rx="5" ry="3" fill="#ff9aa2" opacity=".55"/><ellipse cx="67" cy="63" rx="5" ry="3" fill="#ff9aa2" opacity=".55"/>
    <path d="M43 64 Q50 71 57 64" stroke="#7a3b2e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${hairFront}
  </svg>`;
}

// 주인공 그림 (그림 캐릭터를 골랐으면 그 그림)
function heroHTML(c) {
  if (c.preset && hasArt(c.preset)) return imgTag(c.preset, 'person-img');
  return avatarHTML(c.look);
}
function npcHTML(id) {
  const n = NPCS[id];
  if (hasArt(n.art)) return imgTag(n.art, 'person-img');
  if (n.look) return personSVG(n.look);
  return emo(n.emoji || '🙂');
}

// ---------- 블럭 모양 ----------
function shapeSVG(shape, color, opts = {}) {
  const stroke = opts.stroke || 'rgba(0,0,0,.18)';
  const sw = opts.sw || 3;
  const shine = opts.noShine ? '' : '<ellipse cx="38" cy="34" rx="10" ry="6" fill="#fff" opacity=".45"/>';
  const body = {
    circle:   `<circle cx="50" cy="50" r="40" fill="${color}" stroke="${stroke}" stroke-width="${sw}"/>`,
    square:   `<rect x="12" y="12" width="76" height="76" rx="8" fill="${color}" stroke="${stroke}" stroke-width="${sw}"/>`,
    triangle: `<path d="M50 9 L92 86 Q93 90 88 90 L12 90 Q7 90 8 86 Z" fill="${color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
  }[shape];
  return `<svg class="shape-svg" viewBox="0 0 100 100">${body}${shape === 'triangle' && !opts.noShine ? '<ellipse cx="44" cy="50" rx="7" ry="4" fill="#fff" opacity=".45"/>' : shine}</svg>`;
}
// 바구니에 붙이는 모양 스티커
function shapeSticker(shape) {
  return `<span class="shape-sticker">${shapeSVG(shape, '#ffffff', { stroke: '#333', sw: 7, noShine: true })}</span>`;
}

// ---------- 선물 상자 (무늬) ----------
let _uid = 0;
function patternDef(pattern, color, id) {
  if (pattern === 'dots') return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="${color}"/><circle cx="7" cy="7" r="3.4" fill="#fff"/></pattern>`;
  if (pattern === 'stripes') return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill="${color}"/><rect width="6" height="14" fill="#fff"/></pattern>`;
  return `<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="${color}"/>
      <path d="M10 3 L12 8 L17 8 L13 11 L14.6 16 L10 13 L5.4 16 L7 11 L3 8 L8 8 Z" fill="#fff"/></pattern>`;
}
function giftSVG(pattern, color) {
  const id = 'gp' + (++_uid);
  return `<svg class="gift-svg" viewBox="0 0 100 100" overflow="visible">
    <defs>${patternDef(pattern, color, id)}</defs>
    <g class="gbox"><rect x="12" y="42" width="76" height="52" rx="4" fill="url(#${id})" stroke="rgba(0,0,0,.2)" stroke-width="2"/>
      <rect x="45" y="42" width="10" height="52" fill="#fff"/></g>
    <g class="glid"><rect x="6" y="28" width="88" height="16" rx="4" fill="url(#${id})" stroke="rgba(0,0,0,.2)" stroke-width="2"/>
      <rect x="45" y="28" width="10" height="16" fill="#fff"/>
      <path d="M50 29 C36 6 20 20 50 29 C80 20 64 6 50 29 Z" fill="#fff" stroke="#e3e3e3" stroke-width="1.5"/></g>
  </svg>`;
}
function patternSwatch(pattern) {
  const id = 'gp' + (++_uid);
  return `<svg class="swatch" viewBox="0 0 60 60"><defs>${patternDef(pattern, '#868e96', id)}</defs>
    <rect x="3" y="3" width="54" height="54" rx="10" fill="url(#${id})" stroke="#495057" stroke-width="3"/></svg>`;
}

// 칭찬 스티커
const stickerHTML = () => art('sticker', `<span class="sticker-fallback">⭐</span>`, 'sticker-img');
