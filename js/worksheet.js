/* =========================================================
   활동지 인쇄하기: 오려 붙이기 (같은 것끼리 나눠 붙이기)
   - 게임과 같은 물건·그림·분류 기준(수준)을 씀
   - 인쇄는 브라우저 인쇄(A4). 빨래(크기)는 가로, 나머지는 세로
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 처음 수준은 게임의 선생님 설정을 따름
let savedLevel = 1;
try { savedLevel = (JSON.parse(localStorage.getItem('tidy-house-settings')) || {}).level === 2 ? 2 : 1; } catch (e) {}
const WS = { topic: 'size', level: savedLevel };
// 주소로도 고를 수 있음: worksheet.html?topic=all&level=2
const Q = new URLSearchParams(location.search);
if (['size', 'color', 'shape', 'pattern', 'all'].includes(Q.get('topic'))) WS.topic = Q.get('topic');
if (['1', '2'].includes(Q.get('level'))) WS.level = +Q.get('level');

// 받침에 따라 '로/으로'
const ro = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 && c % 28 !== 8 ? '으로' : '로'); };
const pic = (k, fb) => art(k, `<span class="ws-emo">${fb}</span>`);

/* ---------- 주제별: 나눌 칸(cats)과 물건(items) ---------- */
const TOPICS = {
  size: {
    name: '빨래', what: '크기', unit: '옷',
    build(L) {
      const cats = [
        { id: 'big', label: '큰 옷', ask: '큰 옷', look: pic('closet_big', '🚪') },
        { id: 'small', label: '작은 옷', ask: '작은 옷', look: pic('closet_small', '🚪'), lookSmall: true },
      ];
      // 쓸 수 있는 옷 중에서 수준 개수만큼 골라요 (다시 섞기마다 바뀜)
      const items = shuffle(clothesAvail()).slice(0, L.clothes.length).flatMap(t => {
        const c = CLOTHES.find(x => x.type === t);
        return [
          { cat: 'big', html: pic(c.art, c.emoji), scale: 1, name: '큰 ' + c.name },
          { cat: 'small', html: pic(c.art, c.emoji), scale: .55, name: '작은 ' + c.name },
        ];
      });
      return { cats, items };
    },
  },
  color: {
    name: '과일', what: '색깔', unit: '과일',
    build(L) {
      const word = { red: '빨간색', yellow: '노란색', green: '초록색' };
      const cats = L.colors.map(c => ({ id: c, label: word[c], ask: word[c] + ' 과일', tint: COLOR_BINS[c].color, look: `<span class="ws-dot" style="background:${COLOR_BINS[c].color}"></span>` }));
      const items = L.colors.flatMap(c => {
        const list = shuffle(fruitsAvail(c));
        while (list.length < 3) list.push(list[list.length % list.length]);
        return list.slice(0, 3).map(f => ({ cat: c, html: pic(f.art, f.emoji), name: f.name }));
      });
      return { cats, items };
    },
  },
  shape: {
    name: '블럭', what: '모양', unit: '블럭',
    build(L) {
      const word = { circle: '동그라미', square: '네모', triangle: '세모' };
      const cats = L.shapes.map(s => ({ id: s, label: word[s], ask: word[s] + ' 블럭', look: shapeSVG(s, '#ffffff', { stroke: '#333', sw: 7, noShine: true }) }));
      const items = L.shapes.flatMap(s => shuffle(BLOCK_COLOR_KEYS.map((c, i) => i)).slice(0, 3).map(ci =>
        ({ cat: s, html: art(`block_${s}_${BLOCK_COLOR_KEYS[ci]}`, shapeSVG(s, BLOCK_COLORS[ci])), name: word[s] })));
      return { cats, items };
    },
  },
  pattern: {
    name: '선물', what: '무늬', unit: '선물',
    build(L) {
      const cats = L.patterns.map(p => ({ id: p, label: PATTERN_BINS[p].label, ask: PATTERN_BINS[p].label + ' 선물', look: patternSwatch(p) }));
      const items = L.patterns.flatMap(p => GIFT_COLORS.map(c => ({ cat: p, html: giftSVG(p, c), name: PATTERN_BINS[p].label })));
      return { cats, items };
    },
  },
};

/* ---------- 공통 머리 ---------- */
const head = (title, steps) => `
  <div class="ws-head">
    <div class="ws-title"><span class="ws-logo">우리 집 정리 대장</span><h2>${title}</h2></div>
    <div class="ws-who"><span>이름</span><i></i><span>날짜</span><i class="short"></i></div>
  </div>
  <ol class="ws-steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>`;

/* ---------- 빨래(크기): 큰 옷장·작은 옷장에 붙이기 (A4 가로) ----------
   옷장 크기와 붙이는 자리 크기를 실제로 다르게 그려서, 큰 옷 그림은 큰 자리에만 맞게 함 */
function sizePage() {
  const { items } = TOPICS.size.build(LEVELS[WS.level]);
  const n = items.length / 2;
  const closet = (cls, label) => `
    <div class="closet ${cls}">
      <div class="cl-crown"></div>
      <div class="cl-body">
        <span class="cl-door l"></span><span class="cl-door r"></span>
        <div class="cl-slots">${'<span class="cl-slot"></span>'.repeat(n)}</div>
      </div>
      <div class="cl-legs"><i></i><i></i></div>
      <b class="cl-label">${label}</b>
    </div>`;
  return `<section class="ws-page land size">
    ${head('빨래 정리하기 · 크기로 나눠요', ['아래 옷을 <b>점선</b>을 따라 오려요. ✂️', '<b>큰 옷</b>은 큰 옷장, <b>작은 옷</b>은 작은 옷장 빈칸에 붙여요.'])}
    <div class="closets">${closet('big', '큰 옷장')}${closet('small', '작은 옷장')}</div>
    <div class="ws-cut-title">✂️ 오려요</div>
    <div class="size-cards">${shuffle(items).map(it =>
      `<div class="ws-card ${it.cat}"><span class="ws-art">${it.html}</span></div>`).join('')}</div>
  </section>`;
}

/* ---------- 오려 붙이기 ---------- */
function cutPage(key) {
  if (key === 'size') return sizePage();
  const T = TOPICS[key], L = LEVELS[WS.level];
  const { cats, items } = T.build(L);
  return `<section class="ws-page cut n${cats.length}">
    ${head(`${T.name} 정리하기 · ${ro(T.what)} 나눠요`, ['아래 그림을 <b>점선</b>을 따라 오려요. ✂️', `같은 ${T.what}끼리 알맞은 칸에 붙여요.`])}
    <div class="ws-boxes">
      ${cats.map(c => `<div class="ws-box ${c.tint ? 'tint' : ''}" ${c.tint ? `style="--tint:${c.tint}"` : ''}>
        <div class="ws-box-head"><span class="ws-look ${c.lookSmall ? 'small' : ''}">${c.look}</span><b>${c.label}</b></div>
        <div class="ws-box-body"></div></div>`).join('')}
    </div>
    <div class="ws-cut-title">✂️ 오려요</div>
    <div class="ws-cards ${items.length > 6 ? 'c5' : 'c4'}">${shuffle(items).map(it =>
      `<div class="ws-card"><span class="ws-art" style="--s:${it.scale || 1}">${it.html}</span></div>`).join('')}</div>
  </section>`;
}

/* ---------- 그리기 ---------- */
function render() {
  const keys = WS.topic === 'all' ? Object.keys(TOPICS) : [WS.topic];
  $('#pages').innerHTML = keys.map(k => cutPage(k)).join('');
  $$('.ws-bar [data-k]').forEach(b => {
    const on = String(WS[b.dataset.k]) === b.dataset.v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
    b.setAttribute('role', 'radio');
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  await preloadArt();
  $$('.ws-bar [data-k]').forEach(b => b.onclick = () => {
    WS[b.dataset.k] = b.dataset.k === 'level' ? +b.dataset.v : b.dataset.v;
    render();
  });
  $('#ws-shuffle').onclick = render;
  $('#ws-print').onclick = () => window.print();
  render();
});
