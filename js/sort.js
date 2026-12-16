/* =========================================================
   분류 팝업 (옷장 / 냉장고 / 바구니 / 선물 자리)
   두 가지 방법이 같은 판정(attempt)을 씀
     1) 물건을 누르고 → 알맞은 곳을 누르기
     2) 물건을 끌어다 알맞은 곳에 놓기
   ========================================================= */

/*
 task = {
   kind: 'closet' | 'fridge' | 'basket' | 'gift',
   title, hint, pickFirst, say(음성 안내),
   motion: 'fold' | 'drop',
   bins:  [{ id, label, look(HTML), cls, off(이번엔 안 쓰는 칸) }],
   items: [{ id, name, bin, html, miniHTML, scale }],
   placed: {}   // itemId -> true (팝업을 닫았다 열어도 기억)
 }
 돌려주는 값: Promise<true(다 함) | false(닫음)>
*/
const PRAISE = ['잘했어요!', '맞아요!', '최고예요!', '척척 잘하네!'];
const REDUCE_MOTION = () => document.body.classList.contains('reduce-motion');

function openSort(task) {
  return new Promise(resolve => {
    const stage = document.getElementById('stage');
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', task.title);

    const binHTML = b => `
      <button class="bin bin-${task.kind} ${b.cls || ''} ${b.off ? 'off' : ''}" data-bin="${b.id}"
              aria-label="${b.label}${b.off ? ' (이번에는 쓰지 않아요)' : ''}" ${b.off ? 'aria-disabled="true"' : ''}>
        <span class="bin-body">${b.look || ''}<span class="bin-items"></span></span>
        <span class="bin-label">${b.off ? '이번엔 안 써요' : b.label} <span class="bin-count"></span></span>
        <span class="bin-ok" aria-hidden="true">✓</span>
      </button>`;
    const binsHTML = task.bins.map(binHTML).join('');

    modal.innerHTML = `
      <div class="panel panel-${task.kind}">
        <div class="panel-head">
          <div class="ph-text">
            <h2 class="panel-title">${task.title}</h2>
            <p class="panel-hint">${task.hint}</p>
          </div>
          <button class="round-btn panel-listen" aria-label="다시 듣기"><span class="rb-ico" aria-hidden="true">🔈</span><span class="rb-txt">다시 듣기</span></button>
          <button class="round-btn panel-x" aria-label="닫기"><span class="rb-ico" aria-hidden="true">✕</span><span class="rb-txt">닫기</span></button>
        </div>
        <div class="bins bins-${task.kind}">
          ${task.kind === 'fridge' ? `<div class="fridge-frame">${art('fridge_open', '<div class="fridge-fb"></div>', 'fridge-open-img')}${binsHTML}</div>` : binsHTML}
        </div>
        <p class="panel-msg" aria-live="polite"></p>
        <div class="tray-wrap">
          <button class="tray-scroll l" aria-label="물건 줄 왼쪽으로 넘기기">◀</button>
          <div class="tray" role="list" aria-label="정리할 물건"></div>
          <button class="tray-scroll r" aria-label="물건 줄 오른쪽으로 넘기기">▶</button>
        </div>
      </div>`;
    stage.appendChild(modal);

    // 다 같이 하기: 지금 차례인 아이 이름
    const turnOn = typeof classOn === 'function' && classOn();
    const turnTag = document.createElement('div');
    const turnPop = document.createElement('div');
    if (turnOn) {
      if (!TURN.cur) TURN.next();
      turnTag.className = 'turn-tag';
      turnTag.setAttribute('aria-live', 'polite');
      turnPop.className = 'turn-pop';
      turnPop.setAttribute('aria-hidden', 'true');
      modal.querySelector('.ph-text').after(turnTag);
      modal.querySelector('.panel').appendChild(turnPop);
    }
    const paintTurn = () => { turnTag.innerHTML = '🙋 <b></b> 차례'; turnTag.querySelector('b').textContent = TURN.cur; };
    if (turnOn) paintTurn();
    requestAnimationFrame(() => modal.classList.add('show'));

    const tray = modal.querySelector('.tray');
    const msg = modal.querySelector('.panel-msg');
    const arrowL = modal.querySelector('.tray-scroll.l'), arrowR = modal.querySelector('.tray-scroll.r');
    const wrongCount = {};
    let selected = null;
    let busy = false;
    let closed = false;

    const say = (t, cls = '', voice = true) => {
      msg.textContent = t;
      msg.className = 'panel-msg ' + cls;
      if (voice) speak(t);
    };
    const itemOf = el => task.items.find(i => i.id === el.dataset.id);
    const binEl = id => modal.querySelector(`.bin[data-bin="${id}"]`);

    // 물건 놓기
    task.items.forEach(it => {
      if (task.placed[it.id]) { addMini(it); return; }
      const b = document.createElement('button');
      b.className = 'item';
      b.dataset.id = it.id;
      if (it.group) b.dataset.group = it.group;
      b.setAttribute('role', 'listitem');
      b.setAttribute('aria-label', it.name);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<span class="item-art" style="--s:${it.scale || 1}">${it.html}</span><span class="item-sel" aria-hidden="true">✓ 골랐어요</span>`;
      tray.appendChild(b);
    });
    markGroups();
    updateCounts();
    say(task.pickFirst, '', false);
    speak((turnOn ? `${TURN.cur} 차례예요. ` : '') + (task.say || `${task.hint}`));
    updateArrows();

    function addMini(it) {
      const box = binEl(it.bin).querySelector('.bin-items');
      const m = document.createElement('span');
      m.className = 'mini' + (task.motion === 'fold' ? ' folded' : '');
      m.innerHTML = it.miniHTML || it.html;
      m.style.setProperty('--s', it.scale || 1);
      box.appendChild(m);
      return m;
    }
    function updateCounts() {
      task.bins.forEach(b => {
        if (b.off) return;
        const total = task.items.filter(i => i.bin === b.id).length;
        const done = task.items.filter(i => i.bin === b.id && task.placed[i.id]).length;
        const el = binEl(b.id);
        el.querySelector('.bin-count').textContent = `${done}/${total}`;
        el.classList.toggle('full', done === total && total > 0);
      });
    }
    function select(b) {
      tray.querySelectorAll('.item.sel').forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
      modal.querySelectorAll('.bin.hint').forEach(x => x.classList.remove('hint'));
      selected = b;
      if (!b) return;
      b.classList.add('sel');
      b.setAttribute('aria-pressed', 'true');
      SFX.pick();
      const it = itemOf(b);
      say(`${it.name}${hasBatchim(it.name) ? '을' : '를'} 골랐어요. 어디에 넣을까요?`);
    }

    /* ---------- 판정 (누르기·끌기 공통) ---------- */
    async function attempt(itemEl, bEl, ghost) {
      if (busy || closed) { if (ghost) ghostBack(ghost, itemEl); return; }
      const it = itemOf(itemEl);
      if (!it || task.placed[it.id]) { if (ghost) ghost.remove(); return; }
      const bin = task.bins.find(b => b.id === bEl.dataset.bin);
      if (bin.off) {
        say('이 칸은 이번에는 쓰지 않아요.', 'warn');
        shake(bEl, 'nudge');
        if (ghost) ghostBack(ghost, itemEl);
        return;
      }
      if (it.bin !== bin.id) {
        // 오답: 물건은 제자리로
        SFX.wrong();
        wrongCount[it.id] = (wrongCount[it.id] || 0) + 1;
        shake(bEl);
        if (ghost) ghostBack(ghost, itemEl); else { shake(itemEl, 'back'); }
        select(null);
        if (wrongCount[it.id] >= 2) {
          const right = binEl(it.bin);
          right.classList.add('hint');
          say(`다시 해 볼까? 반짝이는 곳을 봐요. ${task.hintFor ? task.hintFor(it) : ''}`, 'warn');
        } else {
          say('다시 해 볼까?', 'warn');
        }
        return;
      }
      // 정답!
      busy = true;
      task.placed[it.id] = true;
      itemEl.disabled = true;
      select(null);
      SFX.good();
      const mini = addMini(it);
      mini.style.visibility = 'hidden';
      const fromRect = (ghost || itemEl.querySelector('.item-art')).getBoundingClientRect();
      if (ghost) ghost.remove();
      itemEl.style.visibility = 'hidden';
      await fly(fromRect, mini, it, task.motion);
      mini.style.visibility = '';
      mini.classList.add('pop');
      itemEl.classList.add('gone');
      markGroups();
      setTimeout(() => { itemEl.remove(); updateArrows(); }, 300);
      updateCounts();
      bEl.classList.remove('hint');
      bEl.classList.add('ok');
      setTimeout(() => bEl.classList.remove('ok'), 900);
      const left = task.items.filter(i => !task.placed[i.id]).length;
      if (turnOn) TURN.next();
      if (left === 0) {
        say('다 정리했어요! 🎉', 'good');
        SFX.clear();
        setTimeout(() => close(true), 1400);
      } else {
        const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
        if (turnOn) {
          // 다음 아이 이름을 크게 보여 주고 잠깐 기다림
          paintTurn();
          turnPop.innerHTML = '<small>다음은</small><b></b><small>차례!</small>';
          turnPop.querySelector('b').textContent = TURN.cur;
          turnPop.classList.remove('show'); void turnPop.offsetWidth; turnPop.classList.add('show');
          say(`${p} 다음은 ${TURN.cur} 차례예요. (${left}개 남음)`, 'good');
          setTimeout(() => { turnPop.classList.remove('show'); busy = false; }, 1600);
        } else {
          say(`${p} ${left}개 남았어요.`, 'good');
          busy = false;
        }
      }
    }

    /* ---------- 누르기 ---------- */
    let suppressClick = false;
    tray.addEventListener('click', e => {
      const b = e.target.closest('.item');
      if (!b || busy || b.disabled) return;
      if (suppressClick) { suppressClick = false; return; }
      if (selected === b) { select(null); say(task.pickFirst, '', false); return; }
      select(b);
    });
    modal.querySelectorAll('.bin').forEach(bEl => {
      bEl.addEventListener('click', () => {
        if (busy) return;
        if (!selected) {
          if (bEl.classList.contains('off')) { say('이 칸은 이번에는 쓰지 않아요.', 'warn'); shake(bEl, 'nudge'); return; }
          say(task.pickFirst, 'warn');
          shake(bEl, 'nudge');
          return;
        }
        attempt(selected, bEl, null);
      });
    });

    /* ---------- 끌어다 놓기 ---------- */
    // 터치: 옆으로 밀면 물건 줄 넘기기, 위로 끌면 끌어다 놓기 (스크롤로 잘못 놓이지 않게)
    let drag = null;
    tray.addEventListener('pointerdown', e => {
      const b = e.target.closest('.item');
      if (!b || busy || b.disabled || e.button > 0) return;
      drag = { b, id: e.pointerId, x0: e.clientX, y0: e.clientY, started: false, mouse: e.pointerType === 'mouse', ghost: null };
    });
    const binAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      return el && el.closest('.modal .bin');
    };
    const onMove = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.started) {
        const far = Math.hypot(dx, dy) > 10;
        if (!far) return;
        if (!drag.mouse && Math.abs(dx) > Math.abs(dy)) { drag = null; return; }   // 옆으로 = 넘기기
        if (busy) { drag = null; return; }
        drag.started = true;
        const src = drag.b.querySelector('.item-art');
        const r = src.getBoundingClientRect();
        const g = document.createElement('div');
        g.className = 'flyer drag-ghost';
        g.innerHTML = itemOf(drag.b).html;
        Object.assign(g.style, { width: r.width + 'px', height: r.height + 'px', fontSize: getComputedStyle(src).fontSize });
        document.body.appendChild(g);
        drag.ghost = g; drag.w = r.width; drag.h = r.height;
        drag.b.classList.add('dragging');
        select(null);
        try { drag.b.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
      drag.ghost.style.left = (e.clientX - drag.w / 2) + 'px';
      drag.ghost.style.top = (e.clientY - drag.h / 2) + 'px';
      const over = binAt(e.clientX, e.clientY);
      modal.querySelectorAll('.bin.over').forEach(x => x !== over && x.classList.remove('over'));
      if (over) over.classList.add('over');
    };
    const onUp = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.started) return;
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 400);
      d.b.classList.remove('dragging');
      modal.querySelectorAll('.bin.over').forEach(x => x.classList.remove('over'));
      const over = e.type === 'pointerup' ? binAt(e.clientX, e.clientY) : null;
      if (over) attempt(d.b, over, d.ghost);
      else ghostBack(d.ghost, d.b);
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function ghostBack(ghost, itemEl) {
      itemEl.classList.remove('dragging');
      const a = ghost.getBoundingClientRect(), b = itemEl.querySelector('.item-art').getBoundingClientRect();
      ghost.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px)` }],
        { duration: REDUCE_MOTION() ? 1 : 320, easing: 'ease-out', fill: 'forwards' }).finished.then(() => ghost.remove());
    }

    /* ---------- 물건 줄 넘기기 ---------- */

    function updateArrows() {
      const max = tray.scrollWidth - tray.clientWidth;
      arrowL.disabled = tray.scrollLeft <= 2;
      arrowR.disabled = tray.scrollLeft >= max - 2;
    }
    tray.addEventListener('scroll', updateArrows, { passive: true });
    arrowL.onclick = () => tray.scrollBy({ left: -tray.clientWidth * 0.7, behavior: REDUCE_MOTION() ? 'auto' : 'smooth' });
    arrowR.onclick = () => tray.scrollBy({ left: tray.clientWidth * 0.7, behavior: REDUCE_MOTION() ? 'auto' : 'smooth' });

    modal.querySelector('.panel-listen').onclick = () => speak(`${task.say || task.hint} ${msg.textContent}`);
    modal.querySelector('.panel-x').onclick = () => close(false);
    const onKey = e => { if (e.key === 'Escape' && !busy) close(false); };
    document.addEventListener('keydown', onKey);
    setTimeout(() => (tray.querySelector('.item') || modal.querySelector('.panel-x')).focus({ preventScroll: true }), 300);

    function close(done) {
      if (closed) return;
      closed = true;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('keydown', onKey);
      document.querySelectorAll('.drag-ghost').forEach(g => g.remove());
      modal.classList.remove('show');
      setTimeout(() => { modal.remove(); resolve(done); }, 300);
    }
  });
}

function shake(el, cls = 'shake') {
  if (REDUCE_MOTION()) cls = 'flash';
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}

// 물건이 날아가서 들어가는 움직임 (옷은 접히면서 들어감)
function fly(a, toEl, it, motion) {
  const b = toEl.getBoundingClientRect();
  if (REDUCE_MOTION()) return Promise.resolve();
  const c = document.createElement('div');
  c.className = 'flyer';
  c.innerHTML = it.html;
  Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', fontSize: (a.height * 0.8) + 'px' });
  document.body.appendChild(c);
  const tx = (b.left + b.width / 2) - (a.left + a.width / 2);
  const ty = (b.top + b.height / 2) - (a.top + a.height / 2);
  const end = Math.max(0.25, Math.min(1, b.height / a.height));
  let frames, dur;
  if (motion === 'fold') {
    // 1) 들어 올리기 → 2) 양옆 접기 → 3) 반으로 접기 → 4) 옷장으로 쏙
    frames = [
      { transform: 'translate(0,0) scale(1,1)' },
      { transform: 'translate(0,-30px) scale(1.15,1.15)', offset: 0.15 },
      { transform: 'translate(0,-30px) scale(0.62,1.1)', offset: 0.35 },
      { transform: 'translate(0,-30px) scale(0.62,0.5) rotateX(25deg)', offset: 0.55 },
      { transform: `translate(${tx * 0.5}px, ${ty * 0.5 - 60}px) scale(0.6,0.48)`, offset: 0.78 },
      { transform: `translate(${tx}px, ${ty}px) scale(${end},${end * 0.55})` },
    ];
    dur = 1200;
  } else {
    frames = [
      { transform: 'translate(0,0) scale(1) rotate(0)' },
      { transform: `translate(${tx * 0.5}px, ${ty * 0.5 - 90}px) scale(1.1) rotate(-12deg)`, offset: 0.5 },
      { transform: `translate(${tx}px, ${ty}px) scale(${end}) rotate(0)` },
    ];
    dur = 700;
  }
  return c.animate(frames, { duration: dur, easing: 'ease-in-out', fill: 'forwards' }).finished
    .then(() => c.remove());
}

// ---------- 효과음 (작은 소리) ----------
const SFX = (() => {
  let ctx;
  const tone = (f, t = 0.12, type = 'sine', when = 0, vol = 0.12) => {
    if (!GAME.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, ctx.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + t);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + t + 0.02);
    } catch (e) { /* 소리 없이 진행 */ }
  };
  return {
    pick:  () => tone(660, 0.08, 'triangle'),
    good:  () => { tone(660, 0.1); tone(880, 0.16, 'sine', 0.09); },
    wrong: () => { tone(330, 0.14, 'triangle', 0, 0.08); tone(262, 0.18, 'triangle', 0.12, 0.08); },
    clear: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.11)),
    star:  () => [784, 988, 1175].forEach((f, i) => tone(f, 0.16, 'sine', i * 0.08)),
    open:  () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.05)),
  };
})();

// 같은 종류끼리 묶어 보이기: 짝의 첫 물건 앞에 넓은 틈 (빨래)
function markGroups() {
  const items = $$('.tray .item:not(.gone)');
  items.forEach((b, i) => b.classList.toggle('grp-start', !!b.dataset.group && i > 0 && items[i - 1].dataset.group !== b.dataset.group));
}
