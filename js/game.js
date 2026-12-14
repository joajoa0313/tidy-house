/* =========================================================
   우리 집 정리 대장 — 게임 흐름
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const GAME = {
  name: '', level: 1, sound: true,
  hero: { hair: 'short', hairColor: MAKER.hairColor[0], skin: MAKER.skin[0], shirt: MAKER.shirt[4], preset: null },
};

function resetProgress() {
  Object.assign(GAME, {
    stickers: 0, done: {}, met: {}, tasks: {}, giftSorted: false,
    scene: null, pos: { x: 50, y: 85 }, busy: false, guide: null, walkToken: 0,
  });
}

// 이름 + 아/야  (받침 있으면 "아", 없으면 "야")
function hasBatchim(s) {
  const c = s.charCodeAt(s.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return false;
  return (c - 0xAC00) % 28 !== 0;
}
const callName = () => GAME.name + (hasBatchim(GAME.name) ? '아' : '야');

// ---------- 화면 크기 맞추기 (16:9) ----------
function fitStage() {
  const st = $('#stage');
  const w = Math.min(window.innerWidth, window.innerHeight * 16 / 9);
  st.style.width = w + 'px';
  st.style.height = (w * 9 / 16) + 'px';
  st.style.fontSize = (w / 80) + 'px';
}

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
}

/* =========================================================
   1. 시작 화면 → 이름 → 캐릭터 → 수준
   ========================================================= */
function setupStart() {
  if (hasArt('title_bg')) $('#title').style.backgroundImage = `url(${IMG_DIR}title_bg.png)`;
  if (hasArt('logo')) $('#title .logo').innerHTML = imgTag('logo', 'logo-img');
  $('#title-hero').innerHTML = personSVG({ hair: 'pigtail', hairColor: '#6b4226', skin: '#ffe0c4', shirt: '#ffa94d', pants: '#5c6b8a' });

  $('#btn-start').onclick = () => { showScreen('name-screen'); setTimeout(() => $('#name-input').focus(), 300); };

  const goMaker = () => {
    const v = $('#name-input').value.trim();
    if (!v) { shake($('#name-input')); $('#name-warn').textContent = '별명을 써 주세요!'; return; }
    GAME.name = v;
    renderMaker();
    showScreen('maker-screen');
  };
  $('#btn-name').onclick = goMaker;
  $('#name-input').addEventListener('keydown', e => { if (e.key === 'Enter') goMaker(); });

  $('#btn-maker').onclick = () => showScreen('level-screen');
  $('#btn-maker-back').onclick = () => showScreen('name-screen');
  $$('.level-card').forEach(c => c.onclick = () => { GAME.level = +c.dataset.level; startGame(); });
  $('#btn-level-back').onclick = () => showScreen('maker-screen');
}

function renderMaker() {
  const h = GAME.hero;
  const preview = () => {
    $('#maker-preview').innerHTML = heroHTML(h);
    $('#maker-name').textContent = GAME.name;
  };
  const row = (key, items, render) => {
    const box = $(`#opt-${key}`);
    box.innerHTML = items.map((v, i) => render(v, i)).join('');
    $$('button', box).forEach(b => b.onclick = () => {
      h.preset = null;
      h[key] = b.dataset.v;
      renderMaker();
    });
  };
  row('hair', MAKER.hair, ([v, label]) =>
    `<button class="opt ${h.hair === v && !h.preset ? 'on' : ''}" data-v="${v}">
       <span class="opt-face">${personSVG({ hair: v, hairColor: h.hairColor, skin: h.skin, shirt: h.shirt })}</span>${label}</button>`);
  row('hairColor', MAKER.hairColor, v => `<button class="opt dot ${h.hairColor === v ? 'on' : ''}" data-v="${v}" style="--c:${v}" aria-label="머리 색"></button>`);
  row('skin', MAKER.skin, v => `<button class="opt dot ${h.skin === v ? 'on' : ''}" data-v="${v}" style="--c:${v}" aria-label="피부 색"></button>`);
  row('shirt', MAKER.shirt, v => `<button class="opt dot ${h.shirt === v ? 'on' : ''}" data-v="${v}" style="--c:${v}" aria-label="옷 색"></button>`);

  // 그림 캐릭터 (images/char_1.png ~ char_6.png 가 있을 때만 보임)
  const presets = ['char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6'].filter(hasArt);
  $('#preset-row').hidden = presets.length === 0;
  $('#opt-preset').innerHTML = presets.map(k =>
    `<button class="opt preset ${h.preset === k ? 'on' : ''}" data-v="${k}">${imgTag(k)}</button>`).join('');
  $$('#opt-preset button').forEach(b => b.onclick = () => { h.preset = b.dataset.v; renderMaker(); });
  preview();
}

/* =========================================================
   2. 집 안 장소들
   x, y, w, h 는 화면에 대한 % (왼쪽 위 기준)
   ax, ay 는 캐릭터가 걸어가서 서는 곳 (발 위치)
   ========================================================= */
const doorFB = label => `<div class="fb-door"><div class="fb-door-in"></div><i></i></div>`;

const SCENES = {
  living: {
    name: '거실', bg: 'bg_living', start: { x: 50, y: 86 },
    deco: `<div class="fb-window" style="left:24%;top:12%;width:13%;height:22%"></div>
           <div class="fb-window" style="left:63%;top:12%;width:13%;height:22%"></div>
           <div class="fb-rug" style="left:28%;top:70%;width:44%;height:17%"></div>
           <span class="deco-emo" style="left:27%;top:70%;font-size:9em">🛋️</span>
           <span class="deco-emo" style="left:71%;top:66%;font-size:6em">📺</span>
           <span class="deco-emo" style="left:40%;top:62%;font-size:3.6em">🪴</span>`,
    props: [],
    spots: [
      { id: 'toRoom', label: '방', art: 'door', fb: doorFB, x: 5, y: 20, w: 12, h: 43, ax: 11, ay: 80, go: 'room' },
      { id: 'toPlay', label: '놀이방', art: 'door', fb: doorFB, x: 44, y: 20, w: 12, h: 43, ax: 50, ay: 74, go: 'playroom' },
      { id: 'toKitchen', label: '주방', art: 'door', fb: doorFB, x: 83, y: 20, w: 12, h: 43, ax: 89, ay: 80, go: 'kitchen' },
      { id: 'gifts', label: '선물', art: 'gift_pile', x: 55, y: 66, w: 16, h: 20, ax: 52, ay: 92,
        fb: () => `<div class="fb-gifts">${emo('🎁')}${emo('🎁')}${emo('🎁')}</div>`,
        show: () => GAME.stickers >= 3 && !GAME.giftSorted, act: openGiftSort },
    ],
    npc: { id: 'mom', x: 78, y: 90 },
  },
  room: {
    name: '방', bg: 'bg_room', task: 'laundry', npcId: 'mom',
    deco: `<div class="fb-window" style="left:38%;top:12%;width:16%;height:24%"></div>
           <span class="deco-emo" style="left:34%;top:68%;font-size:11em">🛏️</span>
           <span class="deco-emo" style="left:54%;top:60%;font-size:3em">🧸</span>`,
    props: [
      { art: 'laundry_floor', x: 20, y: 74, w: 36, h: 16, hideWhen: () => GAME.done.laundry,
        fb: () => `<div class="fb-scatter">${['👕', '🧦', '👖', '👔', '🧦', '👕', '🧥'].map((e, i) =>
          `<span style="left:${8 + i * 13}%;top:${(i % 2) * 38}%;transform:rotate(${(i * 47) % 70 - 35}deg)">${e}</span>`).join('')}</div>` },
    ],
    spots: [
      { id: 'back', label: '거실', art: 'door', fb: doorFB, x: 3, y: 20, w: 12, h: 43, ax: 10, ay: 80, go: 'living' },
      { id: 'closet', label: '옷장', art: 'closet', x: 69, y: 15, w: 22, h: 53, ax: 74, ay: 84,
        fb: () => `<div class="fb-closet"><i></i><i></i></div>`, act: () => doTask('laundry') },
    ],
    npc: { id: 'mom', x: 58, y: 86 },
  },
  kitchen: {
    name: '주방', bg: 'bg_kitchen', task: 'fruits', npcId: 'dad',
    deco: `<div class="fb-cabinet" style="left:20%;top:8%;width:46%;height:16%"></div>
           <div class="fb-window" style="left:34%;top:28%;width:16%;height:18%"></div>
           <span class="deco-emo" style="left:24%;top:62%;font-size:3.4em">🪴</span>`,
    props: [
      { art: 'table', inBg: true, x: 32, y: 50, w: 32, h: 24, fb: () => `<div class="fb-table"><b></b><i></i><i></i></div>` },
      { art: 'fruit_pile', x: 36, y: 38, w: 24, h: 15, hideWhen: () => GAME.done.fruits,
        fb: () => `<div class="fb-pile">${(GAME.level === 2 ? ['🍎', '🍌', '🍏', '🍓', '🍋', '🥝', '🍒', '🍈'] : ['🍎', '🍌', '🍓', '🍋', '🍒', '🍌'])
          .map(e => `<span>${e}</span>`).join('')}</div>` },
    ],
    spots: [
      { id: 'back', label: '거실', art: 'door', fb: doorFB, x: 3, y: 20, w: 12, h: 43, ax: 10, ay: 80, go: 'living' },
      { id: 'fridge', label: '냉장고', art: 'fridge', x: 76, y: 14, w: 16, h: 56, ax: 76, ay: 86,
        fb: () => `<div class="fb-fridge"><i></i><i></i></div>`, act: () => doTask('fruits') },
    ],
    npc: { id: 'dad', x: 62, y: 88 },
  },
  playroom: {
    name: '놀이방', bg: 'bg_playroom', task: 'blocks', npcId: 'sibling',
    deco: `<div class="fb-bunting" style="left:18%;top:6%;width:40%;height:8%"></div>
           <div class="fb-rug round" style="left:20%;top:72%;width:34%;height:18%"></div>
           <span class="deco-emo" style="left:30%;top:46%;font-size:4em">🪁</span>`,
    props: [
      { art: 'toy_shelf', inBg: true, x: 58, y: 14, w: 34, h: 46,
        fb: () => `<div class="fb-shelf"><div>🚂🧸</div><div>🎲📚</div><div>🪀🤖</div></div>` },
      { art: 'toys_floor', x: 18, y: 74, w: 34, h: 14, hideWhen: () => GAME.done.blocks,
        fb: () => `<div class="fb-scatter blocks">${['circle', 'square', 'triangle', 'circle', 'square', 'circle', 'square']
          .filter(s => GAME.level === 2 || s !== 'triangle')
          .map((s, i) => `<span style="left:${4 + i * 15}%;top:${(i % 2) * 40}%;transform:rotate(${(i * 37) % 50 - 25}deg)">${shapeSVG(s, BLOCK_COLORS[i % 5])}</span>`).join('')}</div>` },
    ],
    spots: [
      { id: 'back', label: '거실', art: 'door', fb: doorFB, x: 3, y: 20, w: 12, h: 43, ax: 10, ay: 80, go: 'living' },
      { id: 'basket', label: '블럭 바구니', art: null, x: 61, y: 56, w: 28, h: 15, ax: 70, ay: 88,
        fb: () => `<div class="fb-baskets">${LEVELS[GAME.level].shapes.map(s => `<span>${art('basket', emo('🧺'))}${shapeSticker(s)}</span>`).join('')}</div>`,
        act: () => doTask('blocks') },
    ],
    npc: { id: 'sibling', x: 50, y: 86 },
  },
};

// 각 활동 설명
const TASKS = {
  laundry: {
    scene: 'room', npc: 'mom',
    hello: ['빨래 정리해주렴', '옷장을 눌러 봐. 큰 옷은 아빠 옷장에, 작은 옷은 네 옷장에 넣어 주렴.'],
    again: '옷장을 누르면 계속 정리할 수 있어.',
    thanks: () => `고마워~${callName()}`,
    doneTalk: '옷장이 아주 깔끔해졌어!',
  },
  fruits: {
    scene: 'kitchen', npc: 'dad',
    hello: ['과일 좀 정리해줄래?', '냉장고를 누르면 색깔 칸이 나와. 같은 색깔 과일끼리 넣어 줘.'],
    again: '냉장고를 누르면 계속 정리할 수 있어.',
    thanks: () => `고마워~${callName()}! 냉장고가 알록달록 예쁘다.`,
    doneTalk: '과일이 색깔별로 잘 들어갔네!',
  },
  blocks: {
    scene: 'playroom', npc: 'sibling',
    hello: ['장난감 정리를 도와줘', '바구니를 누르면 모양 스티커가 붙어 있어. 같은 모양 블럭끼리 넣자!'],
    again: '바구니를 누르면 계속 정리할 수 있어.',
    thanks: () => `고마워~${callName()}! 놀이방이 넓어졌어.`,
    doneTalk: '블럭이 모양별로 쏙쏙 들어갔어!',
  },
};
const TASK_ORDER = ['laundry', 'fruits', 'blocks'];

/* ---------- 분류 활동 만들기 ---------- */
function buildTask(key) {
  const L = LEVELS[GAME.level];
  if (key === 'laundry') {
    const items = [];
    L.clothes.forEach(t => {
      const c = CLOTHES.find(x => x.type === t);
      const pic = art(c.art, emo(c.emoji));
      const folded = art(c.art + '_folded', pic);
      items.push({ id: t + '-big', name: '큰 ' + c.name, bin: 'big', html: pic, miniHTML: folded, scale: 1 });
      items.push({ id: t + '-small', name: '작은 ' + c.name, bin: 'small', html: pic, miniHTML: folded, scale: 0.55 });
    });
    return {
      kind: 'closet', motion: 'fold',
      title: '👕 빨래 정리하기 — 크기에 따라 나누어요',
      hint: '옷을 먼저 누르고, 알맞은 옷장을 눌러요. 큰 옷은 아빠 옷장, 작은 옷은 내 옷장!',
      pickFirst: '먼저 아래에서 옷을 하나 골라요.',
      wrongMsg: '음… 크기를 다시 살펴볼까? 🤔',
      bins: [
        { id: 'big', label: '아빠 옷장 (큰 옷장)', cls: 'big', look: art('closet_big', '<div class="closet-fb big"><span class="rod"></span></div>', 'bin-img') },
        { id: 'small', label: '내 옷장 (작은 옷장)', cls: 'small', look: art('closet_small', '<div class="closet-fb small"><span class="rod"></span></div>', 'bin-img') },
      ],
      items: shuffle(items), placed: {},
    };
  }
  if (key === 'fruits') {
    const items = [];
    L.colors.forEach(col => FRUITS[col].forEach((f, i) =>
      items.push({ id: `${col}-${i}`, name: f.name, bin: col, html: art(f.art, emo(f.emoji)), scale: 0.9 })));
    return {
      kind: 'fridge', motion: 'drop',
      title: '🍎 과일 정리하기 — 색깔에 따라 나누어요',
      hint: '과일을 먼저 누르고, 같은 색깔 칸을 눌러요. 아래 과일은 옆으로 밀어서 더 볼 수 있어요.',
      pickFirst: '먼저 아래에서 과일을 하나 골라요.',
      wrongMsg: '음… 과일 색깔을 다시 볼까? 🤔',
      bins: L.colors.map(c => ({ id: c, label: COLOR_BINS[c].label, cls: 'shelf',
        look: `<span class="shelf-tag" style="--c:${COLOR_BINS[c].color}"></span>` })),
      items: shuffle(items), placed: {},
    };
  }
  if (key === 'blocks') {
    const items = [];
    L.shapes.forEach((s, si) => {
      for (let i = 0; i < L.blocksPerShape; i++) {
        const color = BLOCK_COLORS[(i + si * 2) % BLOCK_COLORS.length];
        items.push({ id: `${s}-${i}`, name: SHAPE_BINS[s].label.replace(' 바구니', ' 블럭'), bin: s, html: shapeSVG(s, color), scale: 0.8 });
      }
    });
    return {
      kind: 'basket', motion: 'drop',
      title: '🧩 블럭 정리하기 — 모양에 따라 나누어요',
      hint: '블럭을 먼저 누르고, 같은 모양 스티커가 붙은 바구니를 눌러요.',
      pickFirst: '먼저 아래에서 블럭을 하나 골라요.',
      wrongMsg: '음… 바구니 스티커 모양과 비교해 볼까? 🤔',
      bins: L.shapes.map(s => ({ id: s, label: SHAPE_BINS[s].label,
        look: `${art('basket', '<div class="basket-fb"></div>', 'bin-img')}${shapeSticker(s)}` })),
      items: shuffle(items), placed: {},
    };
  }
  if (key === 'gifts') {
    const items = [];
    L.patterns.forEach((p, pi) => {
      for (let i = 0; i < L.giftsPerPattern; i++) {
        const color = GIFT_COLORS[(i * 2 + pi) % GIFT_COLORS.length];
        items.push({ id: `${p}-${i}`, name: PATTERN_BINS[p].label + ' 선물', bin: p, pattern: p, color, html: giftSVG(p, color), scale: 0.9 });
      }
    });
    return {
      kind: 'gift', motion: 'drop',
      title: '🎁 선물 모으기 — 포장 무늬에 따라 나누어요',
      hint: '선물을 먼저 누르고, 같은 무늬 자리를 눌러요. 다 모으면 선물을 열 수 있어요!',
      pickFirst: '먼저 아래에서 선물을 하나 골라요.',
      wrongMsg: '음… 포장 무늬를 다시 살펴볼까? 🤔',
      bins: L.patterns.map(p => ({ id: p, label: PATTERN_BINS[p].label, look: patternSwatch(p) })),
      items: shuffle(items), placed: {},
    };
  }
}
const getTask = k => (GAME.tasks[k] = GAME.tasks[k] || buildTask(k));

/* =========================================================
   3. 장면 그리기 + 걷기
   ========================================================= */
function startGame() {
  resetProgress();
  showScreen('game');
  renderHUD();
  enterScene('living', null);
}

function enterScene(id, from) {
  const S = SCENES[id];
  GAME.scene = id;
  GAME.guide = null;
  const view = $('#view');
  const bgOn = hasArt(S.bg);
  view.className = 'view scene-' + id + (hasArt(S.bg) ? ' has-bg' : '');
  view.innerHTML = `
    <div class="bg">${hasArt(S.bg) ? imgTag(S.bg, 'bg-img') : '<div class="fb-wall"></div><div class="fb-floor"></div>'}</div>
    <div class="deco">${hasArt(S.bg) ? '' : S.deco}</div>
    <div class="floor-hit"></div>
    ${S.props.map((p, i) => `<div class="prop" data-i="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%">${p.inBg ? (bgOn ? '' : p.fb()) : art(p.art, p.fb())}</div>`).join('')}
    ${S.spots.map(s => `
      <button class="spot spot-${s.id}" data-id="${s.id}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%">
        <span class="spot-art">${s.go ? (bgOn ? '' : s.fb()) : art(s.art, s.fb ? s.fb() : '')}</span>
        <span class="spot-label">${s.label}</span>
        <span class="guide-arrow">▼</span>
      </button>`).join('')}
    <div class="npc" style="left:${S.npc.x}%;top:${S.npc.y}%;height:${NPCS[S.npc.id].h}%">${npcHTML(S.npc.id)}</div>
    <div class="hero"><div class="hero-body">${heroHTML(GAME.hero)}</div><div class="nametag">${GAME.name}</div></div>
    <div class="scene-banner">${S.name}</div>`;

  // 들어온 문 앞에 서기
  const entry = from && S.spots.find(s => s.go === from);
  GAME.pos = entry ? { x: entry.ax, y: entry.ay } : { ...(S.start || { x: 50, y: 85 }) };
  placeHero(true);
  refreshScene();
  $('#hud-place').textContent = S.name;

  view.querySelector('.floor-hit').addEventListener('pointerdown', e => {
    if (GAME.busy) return;
    const r = view.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 100;
    const y = (e.clientY - r.top) / r.height * 100;
    walkTo(clamp(x, 4, 96), clamp(y, 70, 95));
  });
  $$('.spot', view).forEach(b => b.addEventListener('click', () => useSpot(b.dataset.id)));

  onEnter(id);
}

function refreshScene() {
  const S = SCENES[GAME.scene];
  const view = $('#view');
  S.props.forEach((p, i) => $(`.prop[data-i="${i}"]`, view).classList.toggle('hidden', !!(p.hideWhen && p.hideWhen())));
  S.spots.forEach(s => {
    const el = $(`.spot[data-id="${s.id}"]`, view);
    el.classList.toggle('hidden', !!(s.show && !s.show()));
    el.classList.toggle('guided', GAME.guide === s.id);
  });
}
function setGuide(id) { GAME.guide = id; refreshScene(); }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function placeHero(instant) {
  const h = $('#view .hero');
  if (!h) return;
  if (instant) h.style.transition = 'none';
  h.style.left = GAME.pos.x + '%';
  h.style.top = GAME.pos.y + '%';
  h.style.zIndex = 10 + Math.round(GAME.pos.y);
}

function walkTo(x, y) {
  const h = $('#view .hero');
  const token = ++GAME.walkToken;
  const dx = x - GAME.pos.x, dy = y - GAME.pos.y;
  const dist = Math.hypot(dx, dy * 0.7);
  const ms = Math.max(120, dist * 24);
  if (Math.abs(dx) > 0.5) h.classList.toggle('flip', dx < 0);
  h.style.transition = `left ${ms}ms linear, top ${ms}ms linear`;
  h.classList.add('walking');
  GAME.pos = { x, y };
  void h.offsetWidth;
  placeHero(false);
  return new Promise(res => setTimeout(() => {
    if (token === GAME.walkToken) h.classList.remove('walking');
    res(token === GAME.walkToken);
  }, ms));
}

async function useSpot(id) {
  if (GAME.busy) return;
  const s = SCENES[GAME.scene].spots.find(x => x.id === id);
  if (!s) return;
  const arrived = await walkTo(s.ax, s.ay);
  if (!arrived || GAME.busy) return;
  if (s.go) {
    GAME.busy = true;
    await fadeTo(() => enterScene(s.go, GAME.scene));
    GAME.busy = false;
    return;
  }
  if (s.act) s.act();
}

// 장면 바뀔 때 깜빡임
async function fadeTo(fn) {
  const f = $('#fade');
  f.classList.add('on');
  await wait(260);
  fn();
  await wait(60);
  f.classList.remove('on');
  await wait(260);
}

/* ---------- NPC & 대화 ---------- */
function npcShow(on = true) {
  const n = $('#view .npc');
  if (n) n.classList.toggle('show', on);
}

function talk(who, text) {
  return new Promise(res => {
    const d = $('#dialog');
    const n = NPCS[who];
    $('.dlg-face', d).innerHTML = npcHTML(who);
    $('.dlg-name', d).textContent = n.name;
    $('.dlg-text', d).textContent = text;
    d.classList.add('show');
    speak(text);
    const done = () => {
      d.removeEventListener('click', done);
      document.removeEventListener('keydown', key);
      d.classList.remove('show');
      setTimeout(res, 180);
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } };
    setTimeout(() => { d.addEventListener('click', done); document.addEventListener('keydown', key); }, 350);
  });
}
async function talks(who, lines) {
  GAME.busy = true;
  for (const l of lines) await talk(who, l);
  GAME.busy = false;
}

function speak(text) {
  if (!GAME.sound || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}☀-➿~]/gu, ''));
  u.lang = 'ko-KR';
  u.rate = 0.95;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

/* ---------- 장면에 들어왔을 때 ---------- */
async function onEnter(id) {
  await wait(380);
  if (GAME.scene !== id) return;
  if (id === 'living') return livingEnter();
  const taskKey = SCENES[id].task;
  const T = TASKS[taskKey];
  if (GAME.done[taskKey]) { setGuide('back'); return; }
  npcShow(true);
  if (!GAME.met[taskKey]) {
    GAME.met[taskKey] = true;
    await wait(350);
    await talks(T.npc, T.hello);
  }
  setGuide(SCENES[id].spots.find(s => s.act).id);
}

async function livingEnter() {
  if (!GAME.met.intro) {
    GAME.met.intro = true;
    await talks('guide', [
      `${callName()}, 우리 집에 온 걸 환영해! 🏠`,
      '집 안 곳곳이 어질러져 있어. 문을 눌러서 방, 주방, 놀이방으로 가 보자!',
    ]);
  }
  if (GAME.stickers >= 3 && !GAME.giftSorted) {
    npcShow(true);
    refreshScene();
    if (!GAME.met.gift) {
      GAME.met.gift = true;
      await talks('mom', [
        `칭찬 스티커를 3개나 모았구나! 정말 대단해, ${callName()}!`,
        '엄마가 선물을 준비했어. 선물을 눌러 봐.',
        '같은 포장 무늬 선물끼리 모아 주면 선물을 열 수 있단다.',
      ]);
    }
    setGuide('gifts');
    return;
  }
  const next = TASK_ORDER.find(k => !GAME.done[k]);
  const door = { laundry: 'toRoom', fruits: 'toKitchen', blocks: 'toPlay' }[next];
  if (door) setGuide(door);
}

async function doTask(key) {
  const T = TASKS[key];
  if (GAME.done[key]) { await talks(T.npc, [T.doneTalk]); return; }
  GAME.busy = true;
  setGuide(null);
  const finished = await openSort(getTask(key));
  if (!finished) {
    GAME.busy = false;
    await talks(T.npc, [T.again]);
    setGuide(SCENES[GAME.scene].spots.find(s => s.act).id);
    return;
  }
  GAME.done[key] = true;
  refreshScene();
  npcShow(true);
  await talk(T.npc, T.thanks());
  await giveSticker();
  GAME.busy = false;
  if (GAME.stickers >= 3) {
    await talks(T.npc, ['우와, 칭찬 스티커를 3개 다 모았네!', '거실로 가 보자. 엄마가 기다리고 계셔!']);
  } else {
    await talks('guide', ['거실로 가서 다른 곳도 정리해 볼까?']);
  }
  setGuide('back');
}

/* ---------- 칭찬 스티커 ---------- */
function renderHUD() {
  $('#hud-face').innerHTML = heroHTML(GAME.hero);
  $('#hud-name').textContent = GAME.name;
  $('#hud-level').textContent = LEVELS[GAME.level].label;
  $('#hud-stickers').innerHTML = [0, 1, 2].map(i =>
    `<span class="slot ${i < GAME.stickers ? 'got' : ''}">${i < GAME.stickers ? stickerHTML() : ''}</span>`).join('');
  $('#btn-sound').textContent = GAME.sound ? '🔊' : '🔈';
}

async function giveSticker() {
  GAME.stickers++;
  const big = document.createElement('div');
  big.className = 'big-sticker';
  big.innerHTML = `<div class="bs-art">${stickerHTML()}</div><div class="bs-text">칭찬 스티커!</div>`;
  $('#stage').appendChild(big);
  SFX.star();
  speak('칭찬 스티커!');
  await wait(1300);
  const slot = $$('#hud-stickers .slot')[GAME.stickers - 1];
  const a = $('.bs-art', big).getBoundingClientRect(), b = slot.getBoundingClientRect();
  $('.bs-text', big).style.opacity = 0;
  await $('.bs-art', big).animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${b.width / a.width})` },
  ], { duration: 700, easing: 'ease-in', fill: 'forwards' }).finished;
  big.remove();
  renderHUD();
  shake(slot, 'pop');
}

/* =========================================================
   4. 선물 분류 → 선물 열기 (보상 화면)
   ========================================================= */
async function openGiftSort() {
  GAME.busy = true;
  setGuide(null);
  const task = getTask('gifts');
  const finished = await openSort(task);
  GAME.busy = false;
  if (!finished) { setGuide('gifts'); return; }
  GAME.giftSorted = true;
  refreshScene();
  await talks('mom', ['와! 같은 무늬끼리 잘 모았네.', '이제 선물을 하나씩 열어 보자!']);
  showReward(task);
}

function showReward(task) {
  const box = $('#reward');
  const L = LEVELS[GAME.level];
  const toys = shuffle(REWARD_TOYS), snacks = shuffle(REWARD_SNACKS);
  let ti = 0, si = 0;
  // 선물마다 장난감 1개 + 간식 1개
  const gifts = L.patterns.flatMap(p => task.items.filter(i => i.pattern === p)).map(g => ({
    ...g, contents: [toys[ti++ % toys.length], snacks[si++ % snacks.length]], opened: false,
  }));
  box.innerHTML = `
    <div class="confetti-layer"></div>
    <h2 class="rw-title">🎁 선물을 눌러서 열어 보세요!</h2>
    <div class="rw-groups">
      ${L.patterns.map(p => `
        <div class="rw-group"><div class="rw-mat">${patternSwatch(p)}<span>${PATTERN_BINS[p].label}</span></div>
          <div class="rw-gifts">${gifts.filter(g => g.pattern === p).map(g =>
            `<button class="rw-gift" data-id="${g.id}">${giftSVG(g.pattern, g.color)}</button>`).join('')}</div>
        </div>`).join('')}
    </div>
    <div class="rw-shelf"><span class="rw-shelf-title">내 보물</span><div class="rw-items"></div></div>
    <div class="rw-final hidden"></div>`;
  showScreen('reward');
  speak('선물을 눌러서 열어 보세요!');

  $$('.rw-gift', box).forEach(btn => btn.onclick = async () => {
    const g = gifts.find(x => x.id === btn.dataset.id);
    if (g.opened) return;
    g.opened = true;
    btn.classList.add('opening');
    SFX.open();
    await wait(650);
    btn.classList.add('opened');
    const from = btn.getBoundingClientRect();
    for (const [k, it] of g.contents.entries()) {
      popItem(it, from, k);
      await wait(260);
    }
    if (gifts.every(x => x.opened)) setTimeout(finale, 1500);
  });
}

async function popItem(it, from, k) {
  const shelf = $('#reward .rw-items');
  const slot = document.createElement('div');
  slot.className = 'rw-item';
  slot.innerHTML = `<span class="rw-item-art">${art(it.art, emo(it.emoji))}</span><span class="rw-item-name">${it.name}</span>`;
  slot.style.visibility = 'hidden';
  shelf.appendChild(slot);
  shelf.scrollLeft = shelf.scrollWidth;
  const to = $('.rw-item-art', slot).getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'flyer pop-flyer';
  f.innerHTML = art(it.art, emo(it.emoji));
  const size = to.width;
  Object.assign(f.style, { left: (from.left + from.width / 2 - size / 2) + 'px', top: (from.top + from.height * 0.3) + 'px',
                           width: size + 'px', height: size + 'px', fontSize: getComputedStyle($('.rw-item-art', slot)).fontSize });
  document.body.appendChild(f);
  const side = k === 0 ? -1 : 1;
  const tx = to.left - (from.left + from.width / 2 - size / 2);
  const ty = to.top - (from.top + from.height * 0.3);
  await f.animate([
    { transform: 'translate(0,0) scale(.2)', opacity: 0 },
    { transform: `translate(${side * 50}px,-140px) scale(2.2) rotate(${side * 12}deg)`, opacity: 1, offset: 0.35 },
    { transform: `translate(${side * 50}px,-120px) scale(2) rotate(0)`, offset: 0.6 },
    { transform: `translate(${tx}px,${ty}px) scale(1)` },
  ], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' }).finished;
  f.remove();
  slot.style.visibility = '';
  slot.classList.add('pop');
}

function finale() {
  const box = $('#reward');
  const fin = $('.rw-final', box);
  const items = $$('.rw-item', box).length;
  const other = GAME.level === 1 ? 2 : 1;
  fin.innerHTML = `
    <div class="fin-card">
      <div class="fin-hero">${heroHTML(GAME.hero)}</div>
      <h2>🎉 ${callName()}, 정리 대장 최고!</h2>
      <p>빨래, 과일, 블럭, 선물까지 모두 기준에 맞게 나누었어요.<br>선물 ${items}개를 받았어요!</p>
      <div class="fin-stickers">${stickerHTML()}${stickerHTML()}${stickerHTML()}</div>
      <div class="fin-btns">
        <button class="btn" id="fin-again">한 번 더 하기</button>
        <button class="btn btn-main" id="fin-other">${LEVELS[other].label} ${other === 2 ? '도전하기' : '해 보기'}</button>
        <button class="btn" id="fin-home">처음 화면</button>
      </div>
    </div>`;
  fin.classList.remove('hidden');
  confetti($('.confetti-layer', box));
  SFX.clear();
  speak(`${callName()}, 정리 대장 최고!`);
  $('#fin-again').onclick = () => startGame();
  $('#fin-other').onclick = () => { GAME.level = other; startGame(); };
  $('#fin-home').onclick = () => showScreen('title');
}

function confetti(layer) {
  const colors = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#ff8fab'];
  layer.innerHTML = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[i % 6]};animation-delay:${Math.random() * 1.5}s;animation-duration:${2.4 + Math.random() * 2}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
}

/* =========================================================
   5. 키보드 (화살표로 걷기, Enter로 가까운 곳 누르기)
   ========================================================= */
const keysDown = new Set();
document.addEventListener('keydown', e => {
  if (!$('#game').classList.contains('active') || GAME.busy || $('.modal')) return;
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (dir) {
    e.preventDefault();
    walkTo(clamp(GAME.pos.x + dir[0] * 5, 4, 96), clamp(GAME.pos.y + dir[1] * 4, 70, 95));
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    const spots = SCENES[GAME.scene].spots.filter(s => !(s.show && !s.show()));
    const near = spots.map(s => ({ s, d: Math.hypot(s.ax - GAME.pos.x, s.ay - GAME.pos.y) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 16) useSpot(near.s.id);
  }
});

/* =========================================================
   시작!
   ========================================================= */
window.addEventListener('resize', fitStage);
window.addEventListener('DOMContentLoaded', async () => {
  fitStage();
  resetProgress();
  await preloadArt();
  setupStart();
  $('#loading').remove();
  showScreen('title');

  $('#btn-sound').onclick = () => { GAME.sound = !GAME.sound; if (!GAME.sound) speechSynthesis?.cancel(); renderHUD(); };
  $('#btn-home').onclick = () => { if (confirm('처음 화면으로 갈까요? 지금까지 한 정리는 사라져요.')) { speechSynthesis?.cancel(); showScreen('title'); } };
});
