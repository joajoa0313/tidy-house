/* =========================================================
   우리 집 정리 대장 — 게임 흐름
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const GAME = {
  name: '', level: 0, sound: true, voice: true,
  hero: { preset: 'char_1', look: { ...LOOK_DEFAULT } },
};

// 진행 상황만 처음으로 (이름·캐릭터·수준은 그대로)
function resetProgress() {
  Object.assign(GAME, {
    stickers: 0, stickerFrom: {}, done: {}, met: {}, tasks: {}, giftSorted: false, treasures: [],
    round: {}, roundTasks: {}, split: {}, kids: {},
    scene: null, pos: { x: 50, y: 85 }, busy: false, guide: null, walkToken: 0,
  });
}
// 모두 처음으로 (이름·캐릭터·수준까지)
function resetAll() {
  resetProgress();
  GAME.name = '';
  GAME.hero = { preset: 'char_1', look: { ...LOOK_DEFAULT } };
  $('#name-input').value = '';
  $('#name-warn').textContent = '';
}

// 받침 확인 (이름 + 아/야, 을/를, 은/는)
function hasBatchim(s) {
  const c = s.charCodeAt(s.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return false;
  return (c - 0xAC00) % 28 !== 0;
}
const callName = () => classOn() ? '얘들아' : GAME.name + (hasBatchim(GAME.name) ? '아' : '야');

// ---------- 다 같이 하기 (전자칠판): 활동마다 아이들이 한 판씩 차례로 ----------
const CLASS = { on: false, names: [], order: 'random' };
const classOn = () => CLASS.on && CLASS.names.length > 0;
// cur: 지금 차례인 아이, last: 바로 앞 판을 한 아이
const TURN = {
  cur: '', last: '',
  reset() { this.cur = ''; this.last = ''; },
};
// 이 활동에서 나올 아이 순서 (모든 아이가 한 번씩). 무작위면 활동마다 새로 섞고, 앞 활동 마지막 아이가 맨 먼저 나오지 않게
function kidsFor(key) {
  if (GAME.kids[key]) return GAME.kids[key];
  let list = CLASS.order === 'seq' ? [...CLASS.names] : shuffle(CLASS.names);
  if (CLASS.order !== 'seq' && list.length > 1 && list[0] === TURN.last) list.push(list.shift());
  return (GAME.kids[key] = list);
}
const parseNames = t => [...new Set(t.split(/[\n,，]+/).map(s => s.trim()).filter(Boolean))].slice(0, 40);
const josa = (w, a, b) => w + (hasBatchim(w) ? a : b);

// ---------- 화면 크기 맞추기 (16:9, 잘라내지 않고 전체 보이기) ----------
function fitStage() {
  const st = $('#stage');
  const w = Math.min(window.innerWidth, window.innerHeight * 16 / 9);
  st.style.width = w + 'px';
  st.style.height = (w * 9 / 16) + 'px';
  st.style.fontSize = (w / 80) + 'px';
}


function showScreen(id) {
  speechSynthesis?.cancel();
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  $('#btn-teacher').hidden = id !== 'title';
  if (id === 'title') BGM.play(); else BGM.stop();
  const first = { 'name-screen': '#name-h', 'maker-screen': '#maker-h', 'teacher-screen': '#teacher-h' }[id];
  if (first) { const h = $(first); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

/* ---------- 소리 ---------- */
// 효과음·음악 (같은 스위치)
function setSound(on) {
  GAME.sound = on;
  if (!on) BGM.pause(); else BGM.resume();
}

// 시작 화면 음악: audio/title.mp3 를 작게 반복. 화면을 떠나면 천천히 꺼짐
// 브라우저는 사람이 한 번 누르기 전에는 소리를 못 내게 해서, 첫 누르기 때 시작됨
const BGM = (() => {
  const a = new Audio('audio/title.mp3');
  a.loop = true; a.volume = 0; a.preload = 'auto';
  const MAX = 0.35;
  let want = false, timer;
  const fade = (to, done) => {
    clearInterval(timer);
    timer = setInterval(() => {
      const d = to - a.volume;
      if (Math.abs(d) <= 0.04) { a.volume = to; clearInterval(timer); if (done) done(); }
      else a.volume = Math.min(1, Math.max(0, a.volume + Math.sign(d) * 0.04));
    }, 50);
  };
  const tryPlay = () => {
    if (!want || !GAME.sound || !a.paused) return;
    a.play().then(() => fade(MAX)).catch(() => {});
  };
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, tryPlay));
  return {
    play() { want = true; tryPlay(); },
    stop() { want = false; fade(0, () => { if (!want) a.pause(); }); },
    pause() { clearInterval(timer); a.pause(); a.volume = 0; },
    resume: tryPlay,
    el: a,
  };
})();
// 읽어 주기 (목소리)
function setVoice(on) {
  GAME.voice = on;
  if (!on) speechSynthesis?.cancel();
}

/* ---------- 선생님 설정 (수준·소리·움직임 줄이기, 브라우저에 저장) ---------- */
const SETTING_KEY = 'tidy-house-settings';
function loadSettings() {
  let st = {};
  try { st = JSON.parse(localStorage.getItem(SETTING_KEY)) || {}; } catch (e) {}
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  GAME.level = st.level === 2 ? 2 : 1;
  setSound(st.sound !== false);
  setVoice((st.voice ?? st.sound) !== false);   // 예전 설정(소리 하나)도 이어받음
  document.body.classList.toggle('reduce-motion', st.motion ?? reduce);
  CLASS.on = !!st.classMode;
  CLASS.names = Array.isArray(st.classNames) ? st.classNames.filter(x => typeof x === 'string').slice(0, 40) : [];
  CLASS.order = st.classOrder === 'seq' ? 'seq' : 'random';
}
function saveSettings() {
  try {
    localStorage.setItem(SETTING_KEY, JSON.stringify({
      level: GAME.level, sound: GAME.sound, voice: GAME.voice, motion: document.body.classList.contains('reduce-motion'),
      classMode: CLASS.on, classNames: CLASS.names, classOrder: CLASS.order,
    }));
  } catch (e) {}
}
function renderTeacher() {
  $$('.level-card').forEach(c => {
    const on = +c.dataset.level === GAME.level;
    c.classList.toggle('on', on);
    c.setAttribute('aria-checked', on);
  });
  $('#set-voice').setAttribute('aria-checked', GAME.voice);
  $('#set-sound').setAttribute('aria-checked', GAME.sound);
  $('#set-motion').setAttribute('aria-checked', document.body.classList.contains('reduce-motion'));
  $('#set-class').setAttribute('aria-checked', classOn());
  $('#btn-class-names').textContent = CLASS.names.length ? `✏️ 이름 ${CLASS.names.length}명` : '✏️ 이름';
}
function speak(text) {
  if (!GAME.voice || !window.speechSynthesis || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}☀-➿~▶◀✓]/gu, ''));
  u.lang = 'ko-KR';
  u.rate = 0.9;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

/* ---------- 확인 상자 (예 / 아니요) ---------- */
function askBox(text, yes = '네', no = '아니요') {
  return new Promise(res => {
    const m = document.createElement('div');
    m.className = 'modal ask show';
    m.setAttribute('role', 'alertdialog');
    m.innerHTML = `<div class="ask-card"><p>${text}</p>
      <div class="row-btns center"><button class="btn ask-no">${no}</button><button class="btn btn-main ask-yes">${yes}</button></div></div>`;
    $('#stage').appendChild(m);
    speak(text);
    const done = v => { m.remove(); document.removeEventListener('keydown', key); res(v); };
    const key = e => { if (e.key === 'Escape') done(false); };
    document.addEventListener('keydown', key);
    $('.ask-yes', m).onclick = () => done(true);
    $('.ask-no', m).onclick = () => done(false);
    $('.ask-no', m).focus();
  });
}

/* =========================================================
   1. 시작 화면 → 캐릭터 선택하기 → 이름 쓰기 → 수준
   ========================================================= */
function setupStart() {
  if (hasArt('title_bg')) $('#title').style.backgroundImage = `url(${IMG_OK.title_bg})`;
  if (hasArt('logo')) $('#title .logo').innerHTML = imgTag('logo', 'logo-img', '우리 집 정리 대장');
  $('#title-hero').innerHTML = hasArt('char_1') ? imgTag('char_1', 'person-img')
    : personSVG({ hair: 'pigtail', hairColor: '#6b4226', skin: '#ffe0c4', shirt: '#ffa94d', pants: '#5c6b8a' });

  $('#btn-start').onclick = () => {
    if (classOn()) {          // 다 같이 하기: 캐릭터·이름 쓰기 없이 바로 시작
      GAME.name = '우리 반';
      GAME.hero = { preset: 'char_1', look: { ...LOOK_DEFAULT } };
      startGame();
      return;
    }
    renderMaker();
    showScreen('maker-screen');
    speak('캐릭터 선택하기. 나는 어떤 모습일까? 마음에 드는 모습을 골라요.');
  };

  // 다시 듣기 버튼
  $$('.listen-btn').forEach(b => b.onclick = () => speak(b.dataset.say));

  // ----- 이름 쓰기 -----
  const input = $('#name-input');
  const goGame = () => {
    const v = input.value.replace(/\s+/g, ' ').trim();
    if (!v) {
      shake(input);
      $('#name-warn').textContent = '이름을 써 주세요!';
      speak('이름을 써 주세요!');
      return;
    }
    GAME.name = v;
    input.blur();
    startGame();
  };
  $('#btn-name').onclick = goGame;
  $('#btn-name-back').onclick = () => { renderMaker(); showScreen('maker-screen'); };
  // 한글 조합 중 Enter 는 무시 (글자가 두 번 들어가지 않게)
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); goGame(); } });
  input.addEventListener('input', () => { $('#name-warn').textContent = ''; });
  // 화면 키보드가 올라오면 입력칸이 보이게
  input.addEventListener('focus', () => setTimeout(() => input.scrollIntoView({ block: 'center' }), 300));

  // ----- 캐릭터 -----
  $('#btn-maker').onclick = () => {
    $('#name-preview').innerHTML = heroHTML(GAME.hero);
    $('#name-warn').textContent = '';
    showScreen('name-screen');
    speak('이름 쓰기. 게임에서 불릴 이름을 써요.');
    setTimeout(() => input.focus({ preventScroll: true }), 350);
  };
  $('#btn-maker-back').onclick = () => showScreen('title');
  $('#btn-custom').onclick = () => {
    const h = GAME.hero;
    if (h.preset) { h.lastPreset = h.preset; h.preset = null; }
    else h.preset = h.lastPreset || 'char_1';
    renderMaker();
  };

  // ----- 선생님 설정 -----
  $$('.lv-pics').forEach(p => p.innerHTML = p.dataset.fruits.split(',').map(f => {
    const fr = Object.values(FRUITS).flat().find(x => x.art === f);
    return `<span class="lv-fruit">${art(f, emo(fr.emoji))}</span>`;
  }).join(''));
  $('#btn-teacher').onclick = () => { renderTeacher(); showScreen('teacher-screen'); };
  $$('.level-card').forEach(c => c.onclick = () => { GAME.level = +c.dataset.level; SFX.pick(); renderTeacher(); });
  $('#set-voice').onclick = () => { setVoice(!GAME.voice); renderTeacher(); };
  $('#set-sound').onclick = () => { setSound(!GAME.sound); renderTeacher(); };
  $('#set-motion').onclick = () => { document.body.classList.toggle('reduce-motion'); renderTeacher(); };
  $('#btn-teacher-done').onclick = () => { saveSettings(); showScreen('title'); $('#btn-teacher').focus(); };
  // ----- 다 같이 하기 -----
  const panel = $('#class-panel'), ta = $('#class-names');
  const paintOrder = () => {
    $$('.order-pick [data-order]').forEach(b => b.setAttribute('aria-checked', b.dataset.order === CLASS.order));
    const n = parseNames(ta.value).length;
    $('#class-count').textContent = n ? `${n}명` : '';
  };
  const openPanel = () => {
    ta.value = CLASS.names.join('\n');
    paintOrder();
    panel.hidden = false;
    ta.focus();
  };
  $('#btn-class-names').onclick = openPanel;
  ta.addEventListener('input', paintOrder);
  $$('.order-pick [data-order]').forEach(b => b.onclick = () => { CLASS.order = b.dataset.order; TURN.reset(); paintOrder(); });
  $('#btn-class-done').onclick = () => {
    CLASS.names = parseNames(ta.value);
    CLASS.on = CLASS.names.length > 0 && (CLASS.on || panel.dataset.turnOn === '1');
    delete panel.dataset.turnOn;
    TURN.reset();
    panel.hidden = true;
    renderTeacher();
    $('#set-class').focus();
  };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); $('#btn-class-done').click(); } });
  $('#set-class').onclick = () => {
    if (classOn()) { CLASS.on = false; renderTeacher(); return; }
    CLASS.on = true;
    if (!CLASS.names.length) { panel.dataset.turnOn = '1'; openPanel(); }
    renderTeacher();
  };
  $('#btn-worksheet').onclick = () => { saveSettings(); location.href = 'worksheet.html'; };
}

function renderMaker() {
  const h = GAME.hero;
  const custom = !h.preset;
  $('#maker-preview').innerHTML = heroHTML(h);
  $('#preset-pane').hidden = custom;
  $('#custom-pane').hidden = !custom;
  $('#btn-custom').textContent = custom ? '그림 친구 고르기' : '내가 꾸밀래요';
  $('#maker-h').textContent = custom ? '내가 꾸미기' : '캐릭터 선택하기';

  // 그림 캐릭터 6명 (3열 2행)
  const presets = CHAR_PRESETS.filter(hasArt);
  if (!presets.length && !custom) { h.preset = null; return renderMaker(); }
  $('#opt-preset').innerHTML = presets.map((k, i) =>
    `<button class="preset ${h.preset === k ? 'on' : ''}" data-v="${k}" role="radio" aria-checked="${h.preset === k}" aria-label="친구 ${i + 1}">
       ${imgTag(k)}<span class="sel-mark" aria-hidden="true">✓</span></button>`).join('');
  $$('#opt-preset .preset').forEach(b => b.onclick = () => { h.preset = b.dataset.v; SFX.pick(); renderMaker(); $(`#opt-preset [data-v="${b.dataset.v}"]`).focus(); });

  // 내가 꾸미기
  if (custom) renderLook();
}

// 내가 꾸미기: 탭(얼굴·머리·옷·몸짓·신발·액세서리) + 그림 버튼
let lookTab = 'face';
const LOOK_CROP = { face: 'head', hair: 'head', acc: 'head', outfit: 'body', pose: 'body', shoes: 'feet' };
function renderLook() {
  const look = GAME.hero.look;
  $('#look-tabs').innerHTML = LOOK_TABS.map(([k, label]) =>
    `<button class="look-tab ${k === lookTab ? 'on' : ''}" role="tab" data-tab="${k}" aria-selected="${k === lookTab}">${label}</button>`).join('');
  $$('#look-tabs .look-tab').forEach(b => b.onclick = () => {
    lookTab = b.dataset.tab; SFX.pick(); renderLook(); $(`#look-tabs [data-tab="${lookTab}"]`).focus();
  });
  // 얼굴 탭은 피부색 + 표정 두 줄
  const rows = lookTab === 'face' ? [['skin', '피부색'], ['face', '표정']] : [[lookTab, '']];
  const tabName = LOOK_TABS.find(t => t[0] === lookTab)[1];
  $('#look-panel').innerHTML = rows.map(([key, title]) => `
    ${title ? `<p class="look-row-title">${title}</p>` : ''}
    <div class="look-opts ${rows.length > 1 ? 'two' : ''}" role="radiogroup" aria-label="${title || tabName}">
      ${LOOK[key].map(([v, label]) => {
        const on = look[key] === v;
        return `<button class="look-opt ${on ? 'on' : ''}" data-k="${key}" data-v="${v}" role="radio" aria-checked="${on}">
          <span class="look-thumb crop-${LOOK_CROP[lookTab]}">${avatarHTML({ ...look, [key]: v })}</span>
          <span class="look-name">${label}</span><span class="sel-mark" aria-hidden="true">✓</span></button>`;
      }).join('')}
    </div>`).join('');
  $$('#look-panel .look-opt').forEach(b => b.onclick = () => {
    look[b.dataset.k] = b.dataset.v;
    SFX.pick();
    speak(b.querySelector('.look-name').textContent);
    renderMaker();
    $(`#look-panel [data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`).focus();
  });
}


/* =========================================================
   2. 집 안 장소들
   x, y, w, h 는 배경(1600×900)에 대한 % (왼쪽 위 기준)
   ax, ay 는 캐릭터가 걸어가서 서는 곳 (발 위치)
   ========================================================= */
const doorFB = () => `<div class="fb-door"><div class="fb-door-in"></div><i></i></div>`;
const DOOR = { w: 12, h: 44 };

// 바닥에 흩어진 물건 (그림이 있으면 그림)
const scatter = (list, cls = '') => `<div class="scatter ${cls}">${list.map((h, i) =>
  `<span style="left:${(i / Math.max(1, list.length - 1)) * 82}%;top:${(i % 2) * 34}%;transform:rotate(${(i * 47) % 50 - 25}deg)">${h}</span>`).join('')}</div>`;

const SCENES = {
  living: {
    name: '거실', bg: 'bg_living', start: { x: 33, y: 92 },
    deco: `<div class="fb-window" style="left:21%;top:20%;width:18%;height:22%"></div>
           <div class="fb-window" style="left:60%;top:20%;width:18%;height:22%"></div>
           <div class="fb-rug" style="left:24%;top:78%;width:29%;height:18%"></div>`,
    props: [],
    spots: [
      { id: 'toRoom', label: '내 방', x: 5, y: 20, ...DOOR, ax: 21, ay: 86, go: 'room' },
      { id: 'toPlay', label: '놀이방', x: 44, y: 20, ...DOOR, ax: 40, ay: 86, go: 'playroom' },
      { id: 'toKitchen', label: '주방', x: 83, y: 20, ...DOOR, ax: 79, ay: 86, go: 'kitchen' },
      { id: 'gifts', label: '선물', art: 'gift_pile', x: 55, y: 66, w: 16, h: 20, ax: 52, ay: 93,
        fb: () => `<div class="fb-gifts">${emo('🎁')}${emo('🎁')}${emo('🎁')}</div>`,
        show: () => GAME.stickers >= 3 && !GAME.giftSorted, act: () => openGiftSort() },
    ],
    npc: { id: 'mom', x: 80, y: 92 },
  },
  room: {
    name: '내 방', bg: 'bg_room', task: 'laundry',
    deco: `<div class="fb-window" style="left:35%;top:10%;width:30%;height:32%"></div>`,
    props: [
      { x: 22, y: 72, w: 32, h: 22, hideWhen: () => GAME.done.laundry,
        html: () => scatter(LEVELS[GAME.level].clothes.map(t => { const c = CLOTHES.find(x => x.type === t); return art(c.art, emo(c.emoji)); }), 'clothes') },
    ],
    spots: [
      { id: 'back', label: '거실', x: 3, y: 20, ...DOOR, ax: 17, ay: 84, go: 'living' },
      { id: 'closet', label: '옷장', x: 63, y: 15, w: 34, h: 53, ax: 91, ay: 93,
        fb: () => `<div class="two-closets"><span class="cl-big">${art('closet', '<div class="fb-closet"><i></i><i></i></div>')}<b>큰 옷장</b></span><span class="cl-small">${art('closet', '<div class="fb-closet"><i></i><i></i></div>')}<b>작은 옷장</b></span></div>`, act: () => doTask('laundry') },
    ],
    npc: { id: 'mom', x: 62, y: 84 },
  },
  kitchen: {
    name: '주방', bg: 'bg_kitchen', task: 'fruits',
    deco: `<div class="fb-cabinet" style="left:27%;top:0%;width:42%;height:17%"></div>
           <div class="fb-window" style="left:37%;top:19%;width:24%;height:26%"></div>
           <div class="fb-table" style="left:32%;top:50%;width:32%;height:24%"><b></b><i></i><i></i></div>`,
    props: [
      // 식탁 상판 위에만 과일을 올림
      { x: 34, y: 41, w: 28, h: 11, hideWhen: () => GAME.done.fruits,
        html: () => `<div class="table-fruits">${LEVELS[GAME.level].colors.flatMap(c => FRUITS[c]).map(f => `<span>${art(f.art, emo(f.emoji))}</span>`).join('')}</div>` },
    ],
    spots: [
      { id: 'back', label: '거실', x: 3, y: 20, ...DOOR, ax: 21, ay: 84, go: 'living' },
      { id: 'fridge', label: '냉장고', art: 'fridge', x: 76, y: 14, w: 16, h: 56, ax: 73, ay: 90,
        fb: () => `<div class="fb-fridge"><i></i><i></i></div>`, act: () => doTask('fruits') },
    ],
    npc: { id: 'dad', x: 69, y: 94 },
  },
  playroom: {
    name: '놀이방', bg: 'bg_playroom', task: 'blocks',
    deco: `<div class="fb-bunting" style="left:5%;top:0%;width:90%;height:10%"></div>
           <div class="fb-shelf" style="left:58%;top:17%;width:34%;height:47%"><div>🚂 🧸</div><div>📚 📚</div><div>📚 📚</div></div>`,
    props: [
      { x: 24, y: 74, w: 28, h: 14, hideWhen: () => GAME.done.blocks,
        html: () => scatter(['circle', 'square', 'triangle', 'circle', 'square', 'triangle', 'square']
          .filter(s => LEVELS[GAME.level].shapes.includes(s))
          .map((s, i) => shapeSVG(s, BLOCK_COLORS[i % 5])), 'blocks') },
    ],
    spots: [
      { id: 'back', label: '거실', x: 3, y: 20, ...DOOR, ax: 15, ay: 86, go: 'living' },
      { id: 'basket', label: '블럭 바구니', x: 61, y: 56, w: 28, h: 15, ax: 70, ay: 92,
        fb: () => `<div class="scene-baskets">${LEVELS[GAME.level].shapes.map(s =>
          `<span>${art('basket', '<span class="basket-fb"></span>')}${shapeSticker(s)}</span>`).join('')}</div>`,
        act: () => doTask('blocks') },
    ],
    npc: { id: 'sibling', x: 58, y: 96 },
  },
};

// 각 활동 설명
const TASKS = {
  laundry: {
    npc: 'mom',
    hello: ['우리 가족 빨래가 다 말랐네.', '빨래 정리를 도와주렴.', '옷장을 눌러 봐. 큰 옷은 큰 옷장, 작은 옷은 작은 옷장이야.'],
    again: '옷장을 누르면 이어서 정리할 수 있어.',
    thanks: () => `고마워~ ${callName()}! ${classOn() ? '방이' : '네 방이'} 깔끔해졌네.`,
    doneTalk: '옷장이 아주 깔끔해졌어!',
  },
  fruits: {
    npc: 'dad',
    hello: ['아빠가 장 봐 온 과일이 식탁에 가득해.', '과일 좀 정리해 줄래?', '냉장고를 눌러 봐. 같은 색깔 과일끼리 넣어 줘.'],
    again: '냉장고를 누르면 이어서 정리할 수 있어.',
    thanks: () => `고마워~ ${callName()}! 냉장고가 알록달록 예쁘다.`,
    doneTalk: '과일이 색깔별로 잘 들어갔네!',
  },
  blocks: {
    npc: 'sibling',
    hello: ['우리 같이 놀던 블럭이 바닥에 흩어졌어.', '장난감 정리를 도와줘.', '바구니를 눌러 봐. 같은 모양 블럭끼리 넣자!'],
    again: '바구니를 누르면 이어서 정리할 수 있어.',
    thanks: () => `고마워~ ${callName()}! 우리 놀이방이 넓어졌어.`,
    doneTalk: '블럭이 모양별로 쏙쏙 들어갔어!',
  },
};
const TASK_ORDER = ['laundry', 'fruits', 'blocks'];
const TASK_SCENE = { laundry: 'room', fruits: 'kitchen', blocks: 'playroom' };

/* ---------- 분류 활동 만들기 ---------- */
function buildTask(key) {
  const L = LEVELS[GAME.level];
  // 혼자 하기: 쓸 수 있는 물건을 모두 / 다 같이 하기: 3개 묶음으로 나눠 아이마다 한 판씩 (r: 몇 번째 판)
  const team = classOn(), r = (GAME.round && GAME.round[key]) || 1, rid = team ? `r${r}-` : '';
  const sp = GAME.split || (GAME.split = {});
  // 묶음이 아이 수보다 모자라면 새로 섞어 묶음을 더 만듦 (판마다 다른 조합)
  const kidShare = (k, list) => { const g = sp[k] = sp[k] || []; while (g.length < r) g.push(...splitForKids(list, 3)); return g[r - 1]; };
  if (key === 'laundry') {
    // 같은 종류 옷(큰 것·작은 것)을 나란히 놓아 크기를 비교할 수 있게 함
    // 종류 순서와 짝 안의 큰/작은 순서는 매번 섞음
    // 다 같이 하기: 한 판에 옷 3종류(6벌), 판마다 다른 옷
    const types = team ? kidShare('laundry', clothesAvail()) : clothesAvail();
    const items = [];
    shuffle(types).forEach(t => {
      const c = CLOTHES.find(x => x.type === t);
      const pic = art(c.art, emo(c.emoji));
      const folded = art(c.art + '_folded', pic);
      const pair = [
        { id: rid + t + '-big', name: '큰 ' + c.name, bin: 'big', html: pic, miniHTML: folded, scale: 1, group: t },
        { id: rid + t + '-small', name: '작은 ' + c.name, bin: 'small', html: pic, miniHTML: folded, scale: 0.58, group: t },
      ];
      items.push(...(Math.random() < .5 ? pair : pair.reverse()));
    });
    return {
      kind: 'closet', motion: 'fold',
      title: '빨래 정리하기 · 크기로 나눠요',
      hint: '큰 옷은 큰 옷장, 작은 옷은 작은 옷장에 넣어요.',
      say: '빨래 정리하기. 큰 옷은 큰 옷장, 작은 옷은 작은 옷장에 넣어요. 옷을 누르고 옷장을 눌러요. 끌어다 놓아도 돼요.',
      pickFirst: '먼저 아래에서 옷을 하나 골라요.',
      hintFor: it => it.bin === 'big' ? '큰 옷은 큰 옷장이에요.' : '작은 옷은 작은 옷장이에요.',
      bins: [
        { id: 'big', label: '큰 옷장 (나)', cls: 'big', look: art('closet_big', '<span class="closet-fb big"><span class="rod"></span></span>', 'bin-img') },
        { id: 'small', label: '작은 옷장 (동생)', cls: 'small', look: art('closet_small', '<span class="closet-fb small"><span class="rod"></span></span>', 'bin-img') },
      ],
      items, placed: {},
    };
  }
  if (key === 'fruits') {
    const items = [];
    L.colors.forEach(col => (team ? kidShare('fruits-' + col, fruitsAvail(col)) : fruitsAvail(col)).forEach(f =>
      items.push({ id: `${rid}${col}-${f.art}`, name: f.name, bin: col, html: art(f.art, emo(f.emoji)), scale: 0.9 })));
    return {
      kind: 'fridge', motion: 'drop',
      title: '과일 정리하기 · 색깔로 나눠요',
      hint: '같은 색깔 과일끼리 냉장고 칸에 넣어요.',
      say: '과일 정리하기. 같은 색깔 과일끼리 냉장고 칸에 넣어요. 아래 과일은 옆으로 넘겨서 더 볼 수 있어요.',
      pickFirst: '먼저 아래에서 과일을 하나 골라요.',
      hintFor: it => `${it.name}${hasBatchim(it.name) ? '은' : '는'} ${COLOR_BINS[it.bin].label}이에요.`,
      // 냉장고 세 칸을 모두 보여 주고, 이번에 안 쓰는 칸은 꺼 둠
      bins: FRIDGE_ROWS.map(c => ({ id: c, label: COLOR_BINS[c].label, cls: 'shelf row-' + c, off: !L.colors.includes(c),
        look: `<span class="shelf-tag" style="--c:${COLOR_BINS[c].color}"></span>` })),
      items: shuffle(items), placed: {},
    };
  }
  if (key === 'blocks') {
    const items = [];
    // 모양마다 6색 (색은 일부러 섞어서 모양만 보고 나누게)
    const all = BLOCK_COLOR_KEYS.map((c, i) => i);
    L.shapes.forEach(s => (team ? kidShare('blocks-' + s, all) : all).forEach(ci =>
      items.push({ id: `${rid}${s}-${BLOCK_COLOR_KEYS[ci]}`, name: SHAPE_BINS[s].item, bin: s,
        html: art(`block_${s}_${BLOCK_COLOR_KEYS[ci]}`, shapeSVG(s, BLOCK_COLORS[ci])), scale: 0.8 })));
    return {
      kind: 'basket', motion: 'drop',
      title: '블럭 정리하기 · 모양으로 나눠요',
      hint: '바구니에 붙은 모양과 같은 블럭을 넣어요.',
      say: '블럭 정리하기. 바구니에 붙은 모양과 같은 블럭을 넣어요. 색깔이 아니라 모양을 봐요.',
      pickFirst: '먼저 아래에서 블럭을 하나 골라요.',
      hintFor: it => `${it.name}${hasBatchim(it.name) ? '은' : '는'} ${SHAPE_BINS[it.bin].label}에 넣어요.`,
      bins: L.shapes.map(s => ({ id: s, label: SHAPE_BINS[s].label,
        look: `${art('basket', '<span class="basket-fb"></span>', 'bin-img')}${shapeSticker(s)}` })),
      items: shuffle(items), placed: {},
    };
  }
  if (key === 'gifts') {
    const items = [];
    L.patterns.forEach(p => {
      const per = team ? 2 : L.giftsPerPattern;              // 다 같이 하기: 한 아이당 무늬마다 2개
      for (let i = 0; i < per; i++) {
        const color = GIFT_COLORS[(i + (r - 1) * 2) % GIFT_COLORS.length];   // 무늬마다 같은 색을 써서 색으로 맞힐 수 없게
        items.push({ id: `${rid}${p}-${i}`, name: PATTERN_BINS[p].label + ' 선물', bin: p, pattern: p, color, html: giftSVG(p, color), scale: 0.9 });
      }
    });
    return {
      kind: 'gift', motion: 'drop',
      title: '선물 모으기 · 무늬로 나눠요',
      hint: '포장 무늬가 같은 선물끼리 모아요. 색깔은 달라도 괜찮아요.',
      say: '선물 모으기. 포장 무늬가 같은 선물끼리 모아요. 색깔은 달라도 괜찮아요.',
      pickFirst: '먼저 아래에서 선물을 하나 골라요.',
      hintFor: it => `${PATTERN_BINS[it.bin].label}를 찾아봐요.`,
      bins: L.patterns.map(p => ({ id: p, label: PATTERN_BINS[p].label, look: patternSwatch(p) })),
      items: shuffle(items), placed: {},
    };
  }
}
const getTask = k => (GAME.tasks[k] = GAME.tasks[k] || Object.assign(buildTask(k), { key: k }));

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
  view.className = 'view scene-' + id + (bgOn ? ' has-bg' : '');
  view.innerHTML = `
    <div class="bg">${bgOn ? imgTag(S.bg, 'bg-img') : '<div class="fb-wall"></div><div class="fb-floor"></div>'}</div>
    <div class="deco">${bgOn ? '' : S.deco}</div>
    <div class="floor-hit"></div>
    ${S.props.map((p, i) => `<div class="prop" data-i="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%">${p.html()}</div>`).join('')}
    ${S.spots.map(s => `
      <button class="spot spot-${s.id} ${s.go ? 'spot-door' : ''}" data-id="${s.id}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%"
              aria-label="${s.go ? s.label + '(으)로 가기' : s.label}">
        <span class="spot-art">${s.go ? (bgOn ? '' : doorFB()) : (s.art ? art(s.art, s.fb()) : s.fb())}</span>
        <span class="spot-label">${s.label}</span>
        <span class="guide-arrow" aria-hidden="true">▼</span>
      </button>`).join('')}
    <div class="npc" style="left:${S.npc.x}%;top:${S.npc.y}%;height:${NPCS[S.npc.id].h}%">${npcHTML(S.npc.id)}</div>
    <div class="hero"><div class="hero-body">${heroHTML(GAME.hero)}</div><div class="nametag">${GAME.name}</div></div>
    <div class="scene-banner" aria-hidden="true">${S.name}</div>`;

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
    walkTo(clamp(x, 4, 96), clamp(y, 72, 96));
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
  view.classList.toggle('has-guide', !!GAME.guide);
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
  const ms = REDUCE_MOTION() ? 120 : Math.max(120, dist * 22);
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
  if (!s || (s.show && !s.show())) return;
  GAME.busy = true;            // 두 번 눌러도 한 번만
  const arrived = await walkTo(s.ax, s.ay);
  if (!arrived) { GAME.busy = false; return; }
  if (s.go) {
    await fadeTo(() => enterScene(s.go, GAME.scene));
    GAME.busy = false;
    return;
  }
  GAME.busy = false;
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

// 대화 한 줄: 얼굴·이름·대사 + [다시 듣기] [다음]
function talk(who, text) {
  return new Promise(res => {
    const d = $('#dialog');
    const n = NPCS[who];
    $('.dlg-face', d).innerHTML = npcHTML(who);
    $('.dlg-face', d).classList.toggle('is-guide', who === 'guide');
    $('.dlg-name', d).textContent = n.name;
    $('.dlg-text', d).textContent = text;
    d.classList.add('show');
    speak(text);
    const ok = $('.dlg-ok', d), listen = $('.dlg-listen', d);
    listen.onclick = () => speak(text);
    let ready = false;
    setTimeout(() => { ready = true; }, 350);      // 연속으로 눌러 대사를 건너뛰지 않게
    ok.onclick = () => {
      if (!ready) return;
      ok.onclick = null;
      d.classList.remove('show');
      setTimeout(res, 200);
    };
    setTimeout(() => ok.focus({ preventScroll: true }), 50);
  });
}
async function talks(who, lines) {
  GAME.busy = true;
  for (const l of lines) await talk(who, l);
  GAME.busy = false;
}

/* ---------- 장면에 들어왔을 때 ---------- */
async function onEnter(id) {
  await wait(380);
  if (GAME.scene !== id) return;
  if (id === 'living') return livingEnter();
  const taskKey = SCENES[id].task;
  const T = TASKS[taskKey];
  npcShow(true);
  if (GAME.done[taskKey]) { setGuide('back'); return; }
  if (!GAME.met[taskKey]) {
    GAME.met[taskKey] = true;
    await wait(300);
    await talks(T.npc, T.hello);
  }
  setGuide(SCENES[id].spots.find(s => s.act).id);
}

async function livingEnter() {
  if (!GAME.met.intro) {
    GAME.met.intro = true;
    await talks('mom', [
      `${callName()}, 오늘은 우리 가족이 다 함께 집을 정리하는 날이야!`,
      '네 방, 주방, 놀이방을 하나씩 깨끗하게 정리해 보자.',
      '반짝이는 문을 눌러서 가 보자.',
    ]);
  }
  if (GAME.stickers >= 3 && !GAME.giftSorted) {
    npcShow(true);
    refreshScene();
    if (!GAME.met.gift) {
      GAME.met.gift = true;
      await talks('mom', [
        `칭찬 스티커를 3장이나 모았구나! 우리 집이 반짝반짝해졌어, ${callName()}!`,
        '집 정리를 도와줘서 엄마가 선물을 준비했어. 선물을 눌러 봐.',
        '같은 포장 무늬 선물끼리 모아 주면 열 수 있단다.',
      ]);
    }
    setGuide('gifts');
    return;
  }
  // 아직 안 한 곳 중 첫 번째 문만 반짝 (방 → 주방 → 놀이방)
  const next = TASK_ORDER.find(k => !GAME.done[k]);
  const door = { laundry: 'toRoom', fruits: 'toKitchen', blocks: 'toPlay' }[next];
  if (door) setGuide(door);
}

// 다 같이 하기: 한 아이가 한 판을 다 하면, 다음 아이가 새 물건으로 한 번 더
// 판 수 = 아이 수 (활동마다 모든 아이가 한 번씩)
// 물건을 size개씩 묶어 아이들에게 나눔. 마지막 묶음이 모자라면 앞 물건으로 채우고, 적어도 2묶음
function splitForKids(list, size) {
  const s = shuffle(list), out = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  if (!out.length) return [[]];
  const last = out[out.length - 1];
  for (let j = 0; last.length < size && j < s.length; j++) if (!last.includes(s[j])) last.push(s[j]);
  while (out.length < 2) out.push(shuffle(s).slice(0, size));
  return out;
}
const roundsFor = key => kidsFor(key).length;
const AGAIN_LINE = {
  laundry: '다른 옷으로 한 번 더 정리해요.',
  fruits: '과일을 새로 섞었어요. 한 번 더 정리해요.',
  blocks: '새 블럭으로 한 번 더 정리해요.',
  gifts: '새 선물로 한 번 더 모아요.',
};
// 돌려주는 값: true(다 함) | false(닫음) | { jump: 활동 } | 'restart' (설정에서 고름)
async function sortRounds(key) {
  if (!classOn()) {
    const res = await openSort(getTask(key));
    return res === 'finish' ? true : res;
  }
  while (true) {
    const task = getTask(key);
    const r = GAME.round[key] || 1;
    TURN.cur = kidsFor(key)[r - 1];
    let res = true;
    if (!Object.keys(task.placed).length) {           // 새 판을 시작할 때만 차례 카드
      res = await turnCard(TURN.cur, r > 1 ? AGAIN_LINE[key] : '', key);
      if (res === true) res = await openSort(task);    // 카드에서 '시작'
    } else {
      res = await openSort(task);
    }
    if (!res || typeof res === 'object' || res === 'restart') return res;
    if (res === 'finish') return true;                 // 선생님이 이 활동을 마침
    if (res === true) (GAME.roundTasks[key] = GAME.roundTasks[key] || []).push(task);
    TURN.last = TURN.cur;                              // 'skip' 이면 다음 아이로 그냥 넘어감
    if (r >= roundsFor(key)) return true;
    GAME.round[key] = r + 1;
    GAME.tasks[key] = Object.assign(buildTask(key), { key });
  }
}

/* ---------- 설정 (모든 화면): 차례 바꾸기 · 다음 아이로 · 활동 바로 가기 · 이 활동 마치기 ----------
   ACTIVE: 지금 열려 있는 분류 화면이나 차례 카드 { key, host, close(v), nameEl } (없으면 집 안·보상 화면) */
let ACTIVE = null;
const ACT_LIST = [
  { key: 'laundry', n: 1, label: '빨래 · 크기' },
  { key: 'fruits', n: 2, label: '과일 · 색깔' },
  { key: 'blocks', n: 3, label: '블럭 · 모양' },
  { key: 'gifts', n: 4, label: '선물 · 무늬' },
];
function openMenu() {
  if ($('.act-menu')) return;
  const ctx = ACTIVE;
  const key = ctx ? ctx.key : null;
  const team = classOn() && !!ctx;
  const host = ctx ? ctx.host : $('#stage');
  const isDone = k => GAME.done[k] || (k === 'gifts' && GAME.giftSorted);
  const el = document.createElement('div');
  el.className = 'act-menu' + (ctx ? '' : ' on-stage');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '설정');
  el.innerHTML = `<div class="am-box">
      <div class="am-head"><h3>⚙️ 설정</h3><button class="btn am-close">닫기 ✕</button></div>
      ${team ? `<section><h4>차례 <small>이름을 누르면 그 아이 차례로 바꿔요</small></h4>
        <div class="am-row"><div class="am-kids"></div><button class="btn am-skip">⏭ 다음 아이로</button></div></section>` : ''}
      <section><h4>활동 바로 가기 <small>누르면 그 활동으로 바로 가요</small></h4>
        <div class="am-acts">${ACT_LIST.map(a => `<button class="btn am-act ${a.key === key ? 'now' : ''}" data-key="${a.key}">
          <b>${a.n}</b>${a.label}${a.key === key ? '<small>지금</small>' : isDone(a.key) ? '<small>다 함 ✓</small>' : ''}</button>`).join('')}</div>
        ${ctx ? '<button class="btn am-finish">✔ 이 활동은 다 한 것으로 하기</button>' : ''}</section>
    </div>`;
  host.appendChild(el);
  const shut = () => { el.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
  document.addEventListener('keydown', onKey, true);
  el.addEventListener('pointerdown', e => { if (e.target === el) shut(); });
  el.querySelector('.am-close').onclick = shut;
  el.querySelector('.am-close').focus();

  if (team) {
    const kids = kidsFor(key);
    const paint = () => {
      const now = (GAME.round[key] || 1) - 1;
      el.querySelector('.am-kids').innerHTML = kids.map((k, i) =>
        `<button class="am-kid ${i < now ? 'done' : i === now ? 'now' : ''}">${i < now ? '✓ ' : ''}<span></span></button>`).join('');
      el.querySelectorAll('.am-kid').forEach((b, i) => {
        b.querySelector('span').textContent = kids[i];
        b.onclick = () => {
          const at = (GAME.round[key] || 1) - 1;
          if (i === at) return;
          const pick = kids[i];
          if (i > at) { kids[i] = kids[at]; kids[at] = pick; }          // 뒤 차례 아이와 자리 바꿈
          else { kids.splice(at, 0, pick); }                            // 이미 한 아이: 지금 한 번 더, 지금 아이는 바로 다음
          TURN.cur = pick;
          if (ctx.nameEl) ctx.nameEl.textContent = pick;
          speak(`${pick} 차례예요.`);
          paint();
        };
      });
    };
    paint();
    el.querySelector('.am-skip').onclick = () => { shut(); ctx.close('skip'); };
  }
  el.querySelectorAll('.am-act').forEach(b => b.onclick = () => {
    shut();
    const k = b.dataset.key;
    if (ctx) ctx.close(k === key ? 'restart' : { jump: k });
    else leaveAndJump(k);
  });
  if (ctx) el.querySelector('.am-finish').onclick = () => { shut(); ctx.close('finish'); };
}
// 집 안(대화 중·걷는 중)이나 보상 화면에서 바로 가기
function leaveAndJump(k) {
  speechSynthesis?.cancel();
  $('#dialog').classList.remove('show');
  GAME.walkToken++;
  if (!$('#game').classList.contains('active')) showScreen('game');
  jumpTo(k);
}

// 활동을 처음부터 다시 (진행·차례·묶음 지우기)
function resetActivity(k) {
  delete GAME.done[k]; delete GAME.tasks[k]; delete GAME.round[k]; delete GAME.kids[k]; delete GAME.roundTasks[k];
  Object.keys(GAME.split).forEach(s => { if (s === k || s.startsWith(k + '-')) delete GAME.split[s]; });
  if (k === 'gifts') GAME.giftSorted = false;
}
// 다른 활동으로 바로 가기: 그 방으로 옮겨서 바로 시작
async function jumpTo(k, restart) {
  if (restart || GAME.done[k] || (k === 'gifts' && GAME.giftSorted)) resetActivity(k);
  const scene = k === 'gifts' ? 'living' : TASK_SCENE[k];
  GAME.met.intro = true;
  if (k === 'gifts') GAME.met.gift = true; else GAME.met[k] = true;
  GAME.busy = true;
  if (GAME.scene !== scene) await fadeTo(() => enterScene(scene, null));
  await wait(450);
  GAME.busy = false;
  if (k === 'gifts') return openGiftSort();
  return doTask(k);
}
// 설정에서 고른 결과 처리 ('restart' / { jump })
function handleJump(key, res) {
  if (res === 'restart') { jumpTo(key, true); return true; }
  if (res && typeof res === 'object' && res.jump) { jumpTo(res.jump); return true; }
  return false;
}
// "이번에는 ○○ 차례예요!" 큰 카드 (아이가 나올 시간을 주려고 버튼을 눌러야 시작)
// 돌려주는 값: true(시작) 또는 설정에서 고른 것
function turnCard(name, line, key) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'turn-card';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', name + ' 차례');
    el.innerHTML = `<div class="tc-box"><small>이번에는</small><b class="tc-name"></b><small>차례예요!</small>
      <p class="tc-line"></p><button class="btn btn-main btn-xl tc-go">시작 <span aria-hidden="true">▶</span></button></div>
      <button class="round-btn tc-menu" aria-label="설정"><span class="rb-ico" aria-hidden="true">⚙️</span><span class="rb-txt">설정</span></button>`;
    el.querySelector('.tc-name').textContent = name;
    el.querySelector('.tc-line').textContent = line;
    $('#stage').appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    speak(`${name} 차례예요. ${line}`);
    const done = v => { ACTIVE = null; el.remove(); res(v); };
    ACTIVE = { key, host: el, close: done, nameEl: el.querySelector('.tc-name') };
    const go = el.querySelector('.tc-go');
    go.focus();
    go.onclick = () => done(true);
    el.querySelector('.tc-menu').onclick = () => openMenu();
  });
}

async function doTask(key) {
  const T = TASKS[key];
  if (GAME.done[key]) { await talks(T.npc, [T.doneTalk]); return; }
  GAME.busy = true;
  setGuide(null);
  const finished = await sortRounds(key);
  if (handleJump(key, finished)) return;
  if (!finished) {
    GAME.busy = false;
    await talks(T.npc, [T.again]);
    setGuide(SCENES[GAME.scene].spots.find(s => s.act).id);
    return;
  }
  GAME.done[key] = true;
  refreshScene();
  npcShow(true);
  GAME.busy = true;
  await talk(T.npc, T.thanks());
  await giveSticker(key);
  GAME.busy = false;
  if (GAME.stickers >= 3) {
    await talks(T.npc, ['우와, 칭찬 스티커를 3장 다 모았네!', '거실로 가 보자. 엄마가 기다리고 계셔!']);
  } else {
    await talks('guide', ['거실로 가서 다른 곳도 정리하자!']);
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
  $('#hud-stickers').setAttribute('aria-label', `칭찬 스티커 ${GAME.stickers}장`);
}

async function giveSticker(key) {
  if (GAME.stickerFrom[key]) return;       // 같은 곳에서 두 번 받지 않게
  GAME.stickerFrom[key] = true;
  GAME.stickers = Object.keys(GAME.stickerFrom).length;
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
  if (!REDUCE_MOTION()) {
    await $('.bs-art', big).animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${b.width / a.width})` },
    ], { duration: 700, easing: 'ease-in', fill: 'forwards' }).finished;
  }
  big.remove();
  renderHUD();
  shake($$('#hud-stickers .slot')[GAME.stickers - 1], 'pop');
}

/* =========================================================
   4. 선물 분류 → 선물 열기 (보상 화면)
   ========================================================= */
async function openGiftSort() {
  if (GAME.busy) return;
  GAME.busy = true;
  setGuide(null);
  const finished = await sortRounds('gifts');
  if (handleJump('gifts', finished)) return;
  // 보물 열기: 다 같이 하기면 두 판의 선물을 모아 원래 개수만큼
  const L = LEVELS[GAME.level];
  const task = classOn() && GAME.roundTasks.gifts && GAME.roundTasks.gifts.length
    ? { items: L.patterns.flatMap(p => GAME.roundTasks.gifts.flatMap(t => t.items).filter(i => i.pattern === p).slice(0, L.giftsPerPattern)) }
    : getTask('gifts');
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
  const pool = shuffle(REWARDS);
  // 선물 하나에 보물 하나
  const gifts = L.patterns.flatMap(p => task.items.filter(i => i.pattern === p)).map((g, i) => ({
    ...g, content: pool[i % pool.length], opened: false,
  }));
  GAME.treasures = [];
  box.innerHTML = `
    <div class="confetti-layer"></div>
    <div class="rw-head">
      <h2 class="rw-title">선물을 눌러서 열어 보세요!</h2>
      <button class="round-btn rw-menu" aria-label="설정"><span class="rb-ico" aria-hidden="true">⚙️</span><span class="rb-txt">설정</span></button>
      <button class="round-btn rw-listen" aria-label="다시 듣기"><span class="rb-ico" aria-hidden="true">🔈</span><span class="rb-txt">다시 듣기</span></button>
    </div>
    <div class="rw-groups">
      ${L.patterns.map(p => `
        <div class="rw-group"><div class="rw-mat">${patternSwatch(p)}<span>${PATTERN_BINS[p].label}</span></div>
          <div class="rw-gifts">${gifts.filter(g => g.pattern === p).map(g =>
            `<button class="rw-gift" data-id="${g.id}" aria-label="${g.name} 열기">${giftSVG(g.pattern, g.color)}</button>`).join('')}</div>
        </div>`).join('')}
    </div>
    <div class="rw-shelf"><span class="rw-shelf-title">내 보물</span><div class="rw-items" aria-live="polite"></div></div>
    <div class="rw-final hidden"></div>`;
  showScreen('reward');
  speak('선물을 눌러서 열어 보세요!');
  $('.rw-menu', box).onclick = () => openMenu();
  $('.rw-listen', box).onclick = () => speak('선물을 눌러서 열어 보세요! 열린 보물은 아래 내 보물에 모여요.');

  let opening = false;
  $$('.rw-gift', box).forEach(btn => btn.onclick = async () => {
    const g = gifts.find(x => x.id === btn.dataset.id);
    if (g.opened || opening) return;
    g.opened = true;
    opening = true;
    btn.classList.add('opening');
    btn.setAttribute('aria-label', `${g.name} (열었어요)`);
    SFX.open();
    await wait(REDUCE_MOTION() ? 50 : 600);
    btn.classList.add('opened');
    GAME.treasures.push(g.content);
    speak(g.content.name);
    await popItem(g.content, btn.getBoundingClientRect());
    opening = false;
    if (gifts.every(x => x.opened)) setTimeout(finale, 900);
  });
  setTimeout(() => $('.rw-gift', box).focus({ preventScroll: true }), 300);
}

async function popItem(it, from) {
  const shelf = $('#reward .rw-items');
  const slot = document.createElement('div');
  slot.className = 'rw-item';
  slot.innerHTML = `<span class="rw-item-art">${art(it.art, emo(it.emoji))}</span><span class="rw-item-name">${it.name}</span>`;
  slot.style.visibility = 'hidden';
  shelf.appendChild(slot);
  shelf.scrollLeft = shelf.scrollWidth;
  if (!REDUCE_MOTION()) {
    const to = $('.rw-item-art', slot).getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'flyer pop-flyer';
    f.innerHTML = art(it.art, emo(it.emoji));
    const size = to.width;
    const x0 = from.left + from.width / 2 - size / 2, y0 = from.top + from.height * 0.3;
    Object.assign(f.style, { left: x0 + 'px', top: y0 + 'px', width: size + 'px', height: size + 'px', fontSize: (size * 0.8) + 'px' });
    document.body.appendChild(f);
    await f.animate([
      { transform: 'translate(0,0) scale(.2)', opacity: 0 },
      { transform: 'translate(0,-120px) scale(2.2)', opacity: 1, offset: 0.35 },
      { transform: 'translate(0,-110px) scale(2)', offset: 0.6 },
      { transform: `translate(${to.left - x0}px,${to.top - y0}px) scale(1)` },
    ], { duration: 1200, easing: 'ease-in-out', fill: 'forwards' }).finished;
    f.remove();
  }
  slot.style.visibility = '';
  slot.classList.add('pop');
}

function finale() {
  const box = $('#reward');
  const fin = $('.rw-final', box);
  fin.innerHTML = `
    <div class="fin-card" role="dialog" aria-labelledby="fin-h">
      <div class="fin-top">
        <div class="fin-hero">${heroHTML(GAME.hero)}</div>
        <div class="fin-text">
          <p class="fin-name">${GAME.name}</p>
          <h2 id="fin-h">같은 것끼리 척척 모았구나!</h2>
          <p class="fin-sub">우리 집이 반짝반짝 깨끗해졌어요.</p>
          <div class="fin-stickers" aria-label="칭찬 스티커 3장">${stickerHTML()}${stickerHTML()}${stickerHTML()}</div>
          <div class="fin-treasures" aria-label="받은 보물">${GAME.treasures.map(t => `<span title="${t.name}">${art(t.art, emo(t.emoji))}</span>`).join('')}</div>
        </div>
      </div>
      <div class="fin-btns">
        <button class="btn btn-main" id="fin-again">한 번 더<small>이름·캐릭터 그대로, ${LEVELS[GAME.level].label}</small></button>
        <button class="btn" id="fin-home">처음으로<small>캐릭터부터 새로</small></button>
      </div>
    </div>`;
  fin.classList.remove('hidden');
  if (!REDUCE_MOTION()) confetti($('.confetti-layer', box));
  SFX.clear();
  speak(`${callName()}, 같은 것끼리 척척 모았구나!`);
  $('#fin-again').onclick = () => startGame();
  $('#fin-home').onclick = () => { resetAll(); showScreen('title'); };
  $('#fin-again').focus({ preventScroll: true });
}

function confetti(layer) {
  const colors = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#ff8fab'];
  layer.innerHTML = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[i % 6]};animation-delay:${Math.random() * 1.5}s;animation-duration:${2.4 + Math.random() * 2}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
}

/* =========================================================
   5. 키보드 (화살표로 걷기, Enter로 가까운 곳 누르기)
   ========================================================= */
document.addEventListener('keydown', e => {
  if (!$('#game').classList.contains('active') || GAME.busy || $('.modal')) return;
  if (e.target.closest && e.target.closest('button, input')) return;   // 버튼에 포커스가 있으면 버튼이 처리
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (dir) {
    e.preventDefault();
    walkTo(clamp(GAME.pos.x + dir[0] * 5, 4, 96), clamp(GAME.pos.y + dir[1] * 4, 72, 96));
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
window.visualViewport && window.visualViewport.addEventListener('resize', fitStage);
window.addEventListener('DOMContentLoaded', async () => {
  fitStage();
  resetProgress();
  loadSettings();
  await preloadArt((n, all) => { $('#load-fill').style.width = (n / all * 100) + '%'; });
  setupStart();
  $('#loading').remove();
  showScreen('title');

  $('#btn-menu').onclick = () => openMenu();
  $('#btn-home').onclick = async () => {
    if (GAME.busy && $('.modal')) return;
    const started = Object.keys(GAME.done).length || Object.keys(GAME.met).length > 1 || Object.keys(GAME.tasks).length;
    if (started && !(await askBox('처음 화면으로 갈까요?<br>지금까지 정리한 것은 사라져요.', '네, 처음으로', '아니요, 계속할래요'))) return;
    speechSynthesis?.cancel();
    $('#dialog').classList.remove('show');
    resetAll();
    showScreen('title');
  };
});
