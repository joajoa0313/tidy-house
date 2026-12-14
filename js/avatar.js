/* =========================================================
   내가 꾸미기 — 층을 겹쳐 그리는 캐릭터
   - 모든 층은 같은 판(1024×1536)에 그려서 그대로 겹침
   - images/ 에 GPT 그림이 있으면 그 그림, 없으면 아래 코드 그림
   - 코드 그림 좌표는 600×1100 기준이고, 판 가운데로 옮겨 1.3배 키움
   ========================================================= */

const AV_W = 1024, AV_H = 1536;
const AV_FIT = 'translate(122 60) scale(1.3)';
const AV_LINE = 'rgba(110,60,30,.38)';
let _avId = 0;

const skinColor = s => (LOOK.skin.find(x => x[0] === s) || LOOK.skin[0])[2];
const mirror = pts => pts.map(([x, y]) => [600 - x, y]);

// 팔 모양 (어깨 → 팔꿈치 → 손)
const ARM_PATHS = {
  stand:  { l: [[212, 480], [186, 600], [174, 712]], r: null },
  wave:   { l: [[212, 480], [186, 600], [174, 712]], r: [[388, 480], [466, 418], [496, 298]] },
  hooray: { l: [[212, 480], [142, 372], [118, 248]], r: null },
  hips:   { l: [[212, 480], [146, 592], [196, 690]], r: null },
};

const AV_DRAW = {
  body(l) {
    const c = skinColor(l.skin);
    return `<g stroke="${AV_LINE}" stroke-width="5">
      <rect x="228" y="690" width="64" height="300" rx="30" fill="${c}"/>
      <rect x="308" y="690" width="64" height="300" rx="30" fill="${c}"/>
      <ellipse cx="258" cy="1000" rx="40" ry="20" fill="${c}"/><ellipse cx="342" cy="1000" rx="40" ry="20" fill="${c}"/>
      <path d="M205 462 Q300 432 395 462 L388 706 Q300 726 212 706 Z" fill="${c}"/>
      <rect x="272" y="392" width="56" height="80" fill="${c}" stroke="none"/>
      <circle cx="152" cy="292" r="30" fill="${c}"/><circle cx="448" cy="292" r="30" fill="${c}"/>
      <ellipse cx="300" cy="270" rx="150" ry="152" fill="${c}"/>
    </g>`;
  },
  arms(l) {
    const c = skinColor(l.skin);
    const p = ARM_PATHS[l.pose] || ARM_PATHS.stand;
    const arm = pts => {
      const s = pts.map(q => q.join(',')).join(' ');
      const [hx, hy] = pts[pts.length - 1];
      return `<polyline points="${s}" fill="none" stroke="${AV_LINE}" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${s}" fill="none" stroke="${c}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${hx}" cy="${hy}" r="28" fill="${c}" stroke="${AV_LINE}" stroke-width="5"/>`;
    };
    return arm(p.l) + arm(p.r || mirror(p.l));
  },
  face(l) {
    const eye = (x, big) => `<ellipse cx="${x}" cy="290" rx="${big ? 18 : 15}" ry="${big ? 25 : 20}" fill="#2b2b2b"/>
      <circle cx="${x + 5}" cy="282" r="${big ? 6 : 5}" fill="#fff"/>`;
    const happy = x => `<path d="M${x - 17} 296 Q${x} 274 ${x + 17} 296" stroke="#2b2b2b" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    const closed = x => `<path d="M${x - 17} 286 Q${x} 304 ${x + 17} 286" stroke="#2b2b2b" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    const smile = `<path d="M268 345 Q300 378 332 345" stroke="#7a3b2e" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    const cheeks = (o = .5) => `<ellipse cx="212" cy="338" rx="26" ry="15" fill="#ff8fa0" opacity="${o}"/><ellipse cx="388" cy="338" rx="26" ry="15" fill="#ff8fa0" opacity="${o}"/>`;
    return {
      smile: eye(248) + eye(352) + smile + cheeks(),
      laugh: happy(248) + happy(352) + `<path d="M262 338 Q300 398 338 338 Z" fill="#b5463a" stroke="#7a3b2e" stroke-width="5" stroke-linejoin="round"/>
        <path d="M282 372 Q300 360 318 372 Q300 388 282 372Z" fill="#ff8a8a"/>` + cheeks(),
      wink: eye(248) + happy(352) + smile + cheeks(),
      wow: eye(248, 1) + eye(352, 1) + `<ellipse cx="300" cy="358" rx="15" ry="19" fill="#b5463a" stroke="#7a3b2e" stroke-width="5"/>
        <path d="M226 240 Q248 228 270 240 M330 240 Q352 228 374 240" stroke="#5a3b2a" stroke-width="6" fill="none" stroke-linecap="round"/>` + cheeks(.35),
      shy: closed(248) + closed(352) + `<path d="M285 350 Q300 362 315 350" stroke="#7a3b2e" stroke-width="7" fill="none" stroke-linecap="round"/>` + cheeks(.85),
    }[l.face] || '';
  },
  outfit(l) {
    const top = (fill, extra = '') => `<g stroke="${AV_LINE}" stroke-width="5">
      <ellipse cx="206" cy="500" rx="46" ry="54" fill="${fill}"/><ellipse cx="394" cy="500" rx="46" ry="54" fill="${fill}"/>
      <path d="M196 456 Q300 426 404 456 L398 716 Q300 736 202 716 Z" fill="${fill}"/>
      <path d="M262 446 Q300 478 338 446" fill="none"/>${extra}</g>`;
    const shorts = f => `<path d="M206 698 L394 698 L400 812 L310 812 L300 760 L290 812 L200 812 Z" fill="${f}" stroke="${AV_LINE}" stroke-width="5"/>`;
    const pants = f => `<path d="M206 698 L394 698 L388 972 L310 972 L300 760 L290 972 L212 972 Z" fill="${f}" stroke="${AV_LINE}" stroke-width="5"/>`;
    const skirt = (f, y = 840) => `<path d="M208 690 L392 690 L438 ${y} Q300 ${y + 24} 162 ${y} Z" fill="${f}" stroke="${AV_LINE}" stroke-width="5"/>`;
    const id = 'av' + (++_avId);
    return {
      tee: shorts('#34508a') + top('#4dabf7'),
      stripe: pants('#5b7db8') + `<defs><pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#fff"/><rect width="40" height="20" fill="#ef5350"/></pattern></defs>` + top(`url(#${id})`),
      dress: skirt('#ffd43b', 860) + top('#ffd43b', `<path d="M262 446 Q300 500 338 446" fill="#fff"/>`),
      hoodie: pants('#8a8f98') + top('#63c27a', `<path d="M240 450 Q300 400 360 450" fill="#4fae66"/>
          <rect x="250" y="610" width="100" height="62" rx="18" fill="#4fae66"/>
          <path d="M282 470 L278 540 M318 470 L322 540" stroke="#fff" stroke-width="6"/>`),
      overall: shorts('#4f74b3') + top('#ffffff', `<path d="M244 560 L356 560 L362 716 Q300 732 238 716 Z" fill="#4f74b3"/>
          <path d="M226 470 L250 562 M374 470 L350 562" stroke="#4f74b3" stroke-width="20"/>
          <circle cx="252" cy="574" r="8" fill="#ffd43b"/><circle cx="348" cy="574" r="8" fill="#ffd43b"/>`),
      skirt: skirt('#b197fc', 830) + top('#ffb9ca', `<circle cx="300" cy="520" r="8" fill="#fff"/><circle cx="300" cy="580" r="8" fill="#fff"/>`),
    }[l.outfit] || '';
  },
  shoes(l) {
    const both = f => f(258) + f(342);
    const shoe = (fill, sole = '#e9e2da') => x => `<path d="M${x - 46} 1030 Q${x - 50} 980 ${x - 20} 972 L${x + 20} 972 Q${x + 50} 980 ${x + 46} 1030 Z"
        fill="${fill}" stroke="${AV_LINE}" stroke-width="5"/><rect x="${x - 48}" y="1022" width="96" height="14" rx="7" fill="${sole}" stroke="${AV_LINE}" stroke-width="4"/>`;
    return {
      sneakers: both(x => shoe('#ffffff', '#d9d3cb')(x) + `<path d="M${x - 16} 988 L${x + 16} 988 M${x - 18} 1002 L${x + 18} 1002" stroke="#74c0fc" stroke-width="6" stroke-linecap="round"/>`),
      red: both(x => shoe('#ef5350', '#fff')(x) + `<path d="M${x - 16} 990 L${x + 16} 990" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`),
      boots: both(x => `<path d="M${x - 38} 880 L${x + 38} 880 L${x + 40} 1000 Q${x + 54} 1006 ${x + 50} 1034 L${x - 48} 1034 Q${x - 50} 1000 ${x - 38} 990 Z"
          fill="#ffd43b" stroke="${AV_LINE}" stroke-width="5"/><rect x="${x - 40}" y="880" width="80" height="18" rx="6" fill="#f5b700"/>`),
      sandals: both(x => `<ellipse cx="${x}" cy="1026" rx="48" ry="12" fill="#c68642" stroke="${AV_LINE}" stroke-width="4"/>
          <path d="M${x - 34} 1000 Q${x} 984 ${x + 34} 1000 M${x - 28} 1018 L${x - 10} 984 M${x + 28} 1018 L${x + 10} 984" stroke="#a0522d" stroke-width="9" fill="none" stroke-linecap="round"/>`),
      maryjane: both(x => shoe('#3b3b3b', '#222')(x) + `<path d="M${x - 30} 982 L${x + 30} 982" stroke="#3b3b3b" stroke-width="10"/>
          <circle cx="${x + 22}" cy="982" r="7" fill="#ffd43b"/>`),
    }[l.shoes] || '';
  },
  hair(l) {
    const c = { short: '#2b2b2b', curly: '#6b4226', side: '#5a3b26', bob: '#2b2b2b', pigtail: '#3b2a20', ponytail: '#7a4a2a', long: '#2b2b2b', bun: '#3b2a20' }[l.hair] || '#2b2b2b';
    const st = `stroke="${AV_LINE}" stroke-width="5" fill="${c}"`;
    const cap = `<path d="M146 304 Q132 106 300 102 Q468 106 454 304 Q432 214 362 204 Q330 236 300 226 Q250 242 214 214 Q168 230 146 304 Z" ${st}/>`;
    const shine = `<path d="M210 160 Q250 130 300 128" stroke="#fff" stroke-opacity=".35" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    const sides = (y) => `<path d="M150 250 Q122 ${y - 120} 160 ${y} L222 ${y - 10} Q194 ${y - 140} 204 270 Z" ${st}/>
      <path d="M450 250 Q478 ${y - 120} 440 ${y} L378 ${y - 10} Q406 ${y - 140} 396 270 Z" ${st}/>`;
    const tie = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="#ff6b9a" stroke="${AV_LINE}" stroke-width="4"/>`;
    return {
      short: cap + shine,
      curly: [[160, 250], [170, 180], [215, 130], [270, 108], [330, 108], [385, 130], [430, 180], [440, 250], [230, 200], [300, 175], [370, 200]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="46" ${st}/>`).join('') + shine,
      side: `<path d="M146 304 Q128 100 300 98 Q472 104 454 304 Q442 202 384 186 Q306 252 196 216 Q164 236 146 304 Z" ${st}/>` + shine,
      bob: sides(420) + cap + shine,
      pigtail: `<circle cx="128" cy="330" r="56" ${st}/><circle cx="472" cy="330" r="56" ${st}/>` + cap + tie(166, 290) + tie(434, 290) + shine,
      ponytail: `<path d="M430 210 Q540 240 520 420 Q500 480 470 450 Q500 340 420 260 Z" ${st}/>` + cap + tie(440, 232) + shine,
      long: sides(640) + cap + shine,
      bun: `<circle cx="300" cy="92" r="62" ${st}/>` + cap + shine,
    }[l.hair] || '';
  },
  acc(l) {
    const L = `stroke="${AV_LINE}" stroke-width="5"`;
    return {
      cap: `<path d="M150 222 Q150 92 300 90 Q450 92 450 222 Z" fill="#ef5350" ${L}/>
        <path d="M300 214 Q430 206 512 236 Q440 258 300 232 Z" fill="#d84341" ${L}/><circle cx="300" cy="94" r="14" fill="#fff" ${L}/>`,
      ribbon: `<path d="M398 140 L338 100 L344 178 Z M398 140 L462 100 L454 178 Z" fill="#ff6b9a" ${L}/><circle cx="398" cy="140" r="20" fill="#ff8fb3" ${L}/>`,
      glasses: `<circle cx="248" cy="292" r="44" fill="#fff" fill-opacity=".15" stroke="#3b3b3b" stroke-width="9"/>
        <circle cx="352" cy="292" r="44" fill="#fff" fill-opacity=".15" stroke="#3b3b3b" stroke-width="9"/>
        <path d="M292 288 Q300 280 308 288 M204 286 L160 276 M396 286 L440 276" stroke="#3b3b3b" stroke-width="9" fill="none" stroke-linecap="round"/>`,
      crown: `<path d="M200 156 L222 62 L262 122 L300 44 L338 122 L378 62 L400 156 Z" fill="#ffd43b" ${L} stroke-linejoin="round"/>
        <circle cx="300" cy="128" r="14" fill="#ef5350"/><circle cx="246" cy="138" r="10" fill="#74c0fc"/><circle cx="354" cy="138" r="10" fill="#74c0fc"/>`,
      flower: [0, 72, 144, 216, 288].map(a => `<circle cx="${206 + 26 * Math.cos(a * Math.PI / 180)}" cy="${168 + 26 * Math.sin(a * Math.PI / 180)}" r="22" fill="#ffb9ca" ${L}/>`).join('')
        + `<circle cx="206" cy="168" r="16" fill="#ffd43b" ${L}/>`,
      scarf: `<path d="M232 428 Q300 470 368 428 L374 476 Q300 516 226 476 Z" fill="#ef5350" ${L}/>
        <path d="M322 480 L370 476 L380 594 L336 600 Z" fill="#ef5350" ${L}/><path d="M340 596 L344 610 M356 594 L360 608" stroke="#ef5350" stroke-width="6"/>`,
    }[l.acc] || '';
  },
};

// 층 하나 (그림 → 없으면 코드 그림)
function avatarLayer(key, look) {
  if (hasArt(key)) {
    const f = LOOK_FIX[key];
    const style = f ? ` style="transform:translate(${(f[0] / AV_W) * 100}%,${(f[1] / AV_H) * 100}%) scale(${f[2] || 1})"` : '';
    return imgTag(key, 'av-layer').replace('<img ', `<img${style} `);
  }
  const kind = key.split('_')[0];
  return `<svg class="av-layer" viewBox="0 0 ${AV_W} ${AV_H}" aria-hidden="true"><g transform="${AV_FIT}">${AV_DRAW[kind](look)}</g></svg>`;
}

// 꾸민 캐릭터 전체
function avatarHTML(look, cls = '') {
  const l = { ...LOOK_DEFAULT, ...look };
  return `<div class="avatar ${cls}" role="img" aria-label="내가 꾸민 캐릭터">${lookLayers(l).map(k => avatarLayer(k, l)).join('')}</div>`;
}
