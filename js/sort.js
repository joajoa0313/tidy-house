/* =========================================================
   분류 팝업 (옷장 / 냉장고 / 바구니 / 선물 자리)
   사용법: 물건을 먼저 누르고 → 알맞은 곳을 누르기
   ========================================================= */

/*
 task = {
   kind: 'closet' | 'fridge' | 'basket' | 'gift',
   title, hint, wrongMsg, pickFirst,
   motion: 'fold' | 'drop',
   bins:  [{ id, label, look(HTML), cls }],
   items: [{ id, name, bin, html, miniHTML, scale }],
   placed: {}   // itemId -> true (팝업을 닫았다 열어도 기억)
 }
 돌려주는 값: Promise<true(다 함) | false(닫음)>
*/
function openSort(task) {
  return new Promise(resolve => {
    const stage = document.getElementById('stage');
    const modal = document.createElement('div');
    modal.className = 'modal';
    const binsHTML = task.bins.map(b => `
      <button class="bin bin-${task.kind} ${b.cls || ''}" data-bin="${b.id}">
        <div class="bin-body">${b.look || ''}<div class="bin-items"></div></div>
        <div class="bin-label">${b.label} <span class="bin-count"></span></div>
      </button>`).join('');
    modal.innerHTML = `
      <div class="panel panel-${task.kind}">
        <button class="panel-x" aria-label="닫기">✕</button>
        <h2 class="panel-title">${task.title}</h2>
        <p class="panel-hint">${task.hint}</p>
        <div class="bins bins-${task.kind}">
          ${task.kind === 'fridge' ? `<div class="fridge-frame">${art('fridge_open', '', 'fridge-open-img')}${binsHTML}</div>` : binsHTML}
        </div>
        <p class="panel-msg" aria-live="polite"></p>
        <div class="tray-wrap">
          <button class="tray-scroll l" aria-label="왼쪽으로">◀</button>
          <div class="tray"></div>
          <button class="tray-scroll r" aria-label="오른쪽으로">▶</button>
        </div>
      </div>`;
    stage.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add('show'));

    const tray = modal.querySelector('.tray');
    const msg = modal.querySelector('.panel-msg');
    let selected = null;
    let busy = false;

    const say = (t, cls = '') => { msg.textContent = t; msg.className = 'panel-msg ' + cls; };

    // 물건 놓기
    task.items.forEach(it => {
      if (task.placed[it.id]) {
        addMini(it);
        return;
      }
      const b = document.createElement('button');
      b.className = 'item';
      b.dataset.id = it.id;
      b.setAttribute('aria-label', it.name);
      b.innerHTML = `<span class="item-art" style="--s:${it.scale || 1}">${it.html}</span>`;
      tray.appendChild(b);
    });
    updateCounts();
    say(task.pickFirst);

    function addMini(it) {
      const box = modal.querySelector(`.bin[data-bin="${it.bin}"] .bin-items`);
      const m = document.createElement('span');
      m.className = 'mini' + (task.motion === 'fold' ? ' folded' : '');
      m.innerHTML = it.miniHTML || it.html;
      m.style.setProperty('--s', it.scale || 1);
      box.appendChild(m);
      return m;
    }
    function updateCounts() {
      task.bins.forEach(b => {
        const total = task.items.filter(i => i.bin === b.id).length;
        const done = task.items.filter(i => i.bin === b.id && task.placed[i.id]).length;
        const el = modal.querySelector(`.bin[data-bin="${b.id}"]`);
        el.querySelector('.bin-count').textContent = `${done}/${total}`;
        el.classList.toggle('full', done === total);
      });
    }

    tray.addEventListener('click', e => {
      const b = e.target.closest('.item');
      if (!b || busy) return;
      tray.querySelectorAll('.item.sel').forEach(x => x.classList.remove('sel'));
      if (selected === b) { selected = null; say(task.pickFirst); return; }
      selected = b;
      b.classList.add('sel');
      SFX.pick();
      const it = task.items.find(i => i.id === b.dataset.id);
      say(`${it.name}${hasBatchim(it.name) ? "을" : "를"} 골랐어요. 어디에 넣을까요?`);
    });

    modal.querySelectorAll('.bin').forEach(binEl => {
      binEl.addEventListener('click', async () => {
        if (busy) return;
        if (!selected) {
          say(task.pickFirst, 'warn');
          shake(binEl, 'nudge');
          return;
        }
        const it = task.items.find(i => i.id === selected.dataset.id);
        if (it.bin !== binEl.dataset.bin) {
          SFX.wrong();
          say(task.wrongMsg, 'warn');
          shake(binEl);
          shake(selected);
          return;
        }
        // 정답!
        busy = true;
        SFX.good();
        const from = selected;
        selected = null;
        task.placed[it.id] = true;
        const mini = addMini(it);
        mini.style.visibility = 'hidden';
        await fly(from, mini, it, task.motion);
        mini.style.visibility = '';
        mini.classList.add('pop');
        from.classList.add('gone');
        setTimeout(() => from.remove(), 300);
        updateCounts();
        binEl.classList.add('glow');
        setTimeout(() => binEl.classList.remove('glow'), 500);
        const left = task.items.filter(i => !task.placed[i.id]).length;
        if (left === 0) {
          say('다 정리했어요! 🎉', 'good');
          SFX.clear();
          setTimeout(() => close(true), 1300);
        } else {
          say(`잘했어요! 👍  ${left}개 남았어요.`, 'good');
          busy = false;
        }
      });
    });

    // 스크롤 버튼
    modal.querySelector('.tray-scroll.l').onclick = () => tray.scrollBy({ left: -tray.clientWidth * 0.6, behavior: 'smooth' });
    modal.querySelector('.tray-scroll.r').onclick = () => tray.scrollBy({ left: tray.clientWidth * 0.6, behavior: 'smooth' });
    modal.querySelector('.panel-x').onclick = () => close(false);

    function close(done) {
      modal.classList.remove('show');
      setTimeout(() => { modal.remove(); resolve(done); }, 300);
    }
  });
}

function shake(el, cls = 'shake') {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}

// 물건이 날아가서 들어가는 움직임 (옷은 접히면서 들어감)
function fly(fromEl, toEl, it, motion) {
  const a = fromEl.querySelector('.item-art').getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const c = document.createElement('div');
  c.className = 'flyer';
  c.innerHTML = it.html;
  Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px',
                           fontSize: getComputedStyle(fromEl.querySelector('.item-art')).fontSize });
  document.body.appendChild(c);
  fromEl.style.visibility = 'hidden';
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
    dur = 1300;
  } else {
    frames = [
      { transform: 'translate(0,0) scale(1) rotate(0)' },
      { transform: `translate(${tx * 0.5}px, ${ty * 0.5 - 90}px) scale(1.1) rotate(-12deg)`, offset: 0.5 },
      { transform: `translate(${tx}px, ${ty}px) scale(${end}) rotate(0)` },
    ];
    dur = 750;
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
    wrong: () => { tone(220, 0.15, 'square', 0, 0.05); tone(180, 0.18, 'square', 0.12, 0.05); },
    clear: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.11)),
    star:  () => [784, 988, 1175].forEach((f, i) => tone(f, 0.16, 'sine', i * 0.08)),
    open:  () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.05)),
    step:  () => tone(300, 0.03, 'sine', 0, 0.03),
  };
})();
