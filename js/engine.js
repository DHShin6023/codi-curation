// 코디 제안: 규칙으로 조합을 고르고, 이유도 실제로 바뀐 내용에서만 만든다(생성 AI 없음).
(function (root) {
  const node = typeof module !== 'undefined';
  const { COLORS, SLOTS, slotName, PATS, STYLES, ITEMS, BY, place } = node ? require('./items.js') : root.Items;
  const MAIN = ['outer', 'top', 'bottom', 'dress', 'shoes'];
  const worn = o => SLOTS.map(s => s[0]).filter(k => o[k]);
  const WARM_HEAD = ['trapper', 'earmuff', 'snood', 'furm', 'shawl'];
  const isReady = o => !!(o.dress || (o.top && o.bottom));
  const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

  function hsl(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
    const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
  }
  const HSL = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, Object.assign(hsl(v[1]), { neutral: !!v[2] })]));
  const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

  function profile(o) {
    const ks = worn(o), main = ks.filter(k => MAIN.includes(k)), its = main.map(k => BY[o[k].id]);
    const st = {}; ks.forEach(k => BY[o[k].id].s.forEach(s => { st[s] = (st[s] || 0) + (MAIN.includes(k) ? 2 : 1); }));
    const wear = ks.filter(k => !['glasses', 'jewel', 'ear'].includes(k));
    return { formal: avg(its.map(i => i.f)), warm: Math.max(0, ...['outer', 'top', 'dress'].filter(k => o[k]).map(k => BY[o[k].id].w)),
      styles: st, style: Object.keys(st).sort((a, b) => st[b] - st[a])[0], accents: [...new Set(wear.map(k => o[k].c).filter(c => !HSL[c].neutral))] };
  }

  const thick = d => (d.tights || 0) >= .8 || !!d.under && d.under.tights === 1; // 맨다리를 가려 주는 두께
  const HOSE = d => d.tights || d.under || d.warm || d.h > 1; // 치마·반바지와 신어야 보이는 것
  // 조합 자체의 완성도(높을수록 좋음)
  function harmony(o) {
    const p = profile(o), main = worn(o).filter(k => MAIN.includes(k)), its = main.map(k => BY[o[k].id]);
    let s = 0;
    const f = its.map(i => i.f), spread = Math.max(...f) - Math.min(...f); s -= Math.max(0, spread - 1) ** 2 * 1.6;       // 격식 차이
    s -= Math.max(0, p.accents.length - 1) * 1.7;                                                                       // 포인트 색은 1~2개
    for (let i = 0; i < p.accents.length; i++) for (let j = i + 1; j < p.accents.length; j++) { const g = hueGap(HSL[p.accents[i]].h, HSL[p.accents[j]].h); if (g > 45 && g < 150) s -= 1.6; }
    const L = k => HSL[o[k].c].l;
    if (o.top && o.bottom) { const g = Math.abs(L('top') - L('bottom')); s += g > .22 ? 1 : o.top.c === o.bottom.c ? .3 : -.7; }
    if (o.outer && (o.top || o.dress)) s += Math.abs(L('outer') - L(o.top ? 'top' : 'dress')) > .18 ? .8 : -.6;
    const pats = main.filter(k => PATS.includes(BY[o[k].id].d.pat)).length + (o.neck && BY[o.neck.id].d.pat ? 1 : 0); s -= Math.max(0, pats - 1) * 2.4;
    if (o.top && o.bottom && BY[o.top.id].v === 1 && BY[o.bottom.id].v === 3) s += .6;
    const denim = main.filter(k => BY[o[k].id].d.jean || ['denim', 'light', 'indigo'].includes(o[k].c)).length; if (denim > 1) s -= 1.5;
    // 계절감: 두꺼운 겉옷에 맨다리/샌들, 얇은 옷에 머플러 같은 조합을 막는다
    const cold = p.warm >= 4, short = o.bottom || o.dress, legs = short && (BY[short.id].d.len || 1) < (o.dress ? .3 : .5) && !(o.socks && thick(BY[o.socks.id].d)); // 도톰한 타이츠를 신으면 맨다리가 아니다
    if (legs && (cold || (o.neck && BY[o.neck.id].w === 5) || (o.hat && o.hat.id === 'beanie'))) s -= 6; else if (legs && p.warm === 3) s -= 2; if (p.warm >= 3 && o.shoes && BY[o.shoes.id].d.open) s -= 4; if (o.shoes && BY[o.shoes.id].d.rain) s -= 2;
    // 장화는 비 오는 날용이라 먼저 권하지 않는다
    if (p.warm >= 4 && o.top && BY[o.top.id].w <= 1) s -= 2.5; if (p.warm >= 4 && o.dress && BY[o.dress.id].w === 0) s -= 1.5;
    if (p.warm <= 2 && o.neck && BY[o.neck.id].w === 5) s -= 4; if (p.warm <= 2 && o.shoes && BY[o.shoes.id].w >= 4) s -= 2; if (p.warm <= 2 && o.socks && BY[o.socks.id].w >= 3) s -= 2; if (cold && o.socks && BY[o.socks.id].d.mesh) s -= 3; if (o.socks && HOSE(BY[o.socks.id].d) && (o.bottom && !BY[o.bottom.id].d.skirt && (BY[o.bottom.id].d.len || 1) > .5 || o.dress && BY[o.dress.id].d.pants)) s -= 4; if (p.warm <= 1 && o.hat && o.hat.id === 'beanie') s -= 2;
    if (o.socks && o.shoes && (BY[o.shoes.id].d.open || BY[o.shoes.id].d.bare || BY[o.shoes.id].d.shaft > .5)) s -= 3;
    for (const k of ['hat', 'bag', 'socks', 'glasses']) if (o[k]) s -= Math.max(0, Math.abs(BY[o[k].id].f - p.formal) - 1) * 1.6; // 소품 격식
    if (o.neck && o.jewel) s -= 1; if (o.neck && WARM_HEAD.includes(BY[o.neck.id].d.t) && p.warm <= 2) s -= 3; if (o.hat && WARM_HEAD.includes(BY[o.hat.id].d.t) && p.warm <= 3) s -= 4; if (o.hat && ['straw', 'visor'].includes(BY[o.hat.id].d.t) && p.warm >= 3) s -= 4; // 계절 소품
    const tot = Object.values(p.styles).reduce((a, b) => a + b, 0) || 1; s += (p.styles[p.style] || 0) / tot * 5;        // 스타일 응집도
    return s;
  }

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const same = (a, b) => (!a && !b) || (!!a && !!b && a.id === b.id && a.c === b.c);
  const diff = (a, b) => SLOTS.map(s => s[0]).filter(k => !same(a[k], b[k]));

  // 코디에서 가장 눈에 띄는 옷 하나 = 기준 아이템
  function anchorOf(o) {
    const w = { outer: 3, dress: 3, top: 2, bottom: 1.6 };
    return Object.keys(w).filter(k => o[k]).sort((a, b) => v(b) - v(a))[0];
    function v(k) { const i = BY[o[k].id]; return w[k] + (HSL[o[k].c].neutral ? 0 : 1.5) + (PATS.includes(i.d.pat) ? 1 : 0); }
  }

  // 같은 자리의 두 아이템이 얼마나 다른가(0에 가까울수록 비슷)
  function gap(a, b) {
    const x = BY[a.id], y = BY[b.id], len = i => i.d.len || i.d.long || 1;
    return (x.id === y.id ? 0 : .3) + (x.g !== y.g ? .7 : 0) + Math.abs(x.f - y.f) * .7 + Math.abs(x.v - y.v) * .5 + Math.abs(x.w - y.w) * .4 + (x.d.skirt ? 2.5 : 0) * !y.d.skirt + (y.d.skirt ? 2.5 : 0) * !x.d.skirt
      + (x.slot === 'bottom' ? Math.abs(len(x) - len(y)) * 3 : 0) + (x.s.some(t => y.s.includes(t)) ? 0 : 1.5);
  }

  const PLANS = {
    near:   { label: '비슷한 결', min: 1, max: 2 },
    expand: { label: '분위기 확장', min: 3, max: 7 },
    twist:  { label: '의외의 변주', min: 3, max: 8 }
  };

  // 체형 규칙: 고른 체형에 맞는 옷이면 점수를 더하고, 이유로 쓸 문장을 함께 돌려준다. 보통 체형과 아이는 해당 없음
  function bodyHits(o, b) {
    const hits = []; if (!b || b.height < 140) return hits;
    const male = b.frame === 'm', low = b.leg < 0 || (b.leg <= 0 && b.height < (male ? 168 : 158)), tall = b.leg > 0 || (b.leg >= 0 && b.height >= (male ? 181 : 170));
    const it = k => o[k] && BY[o[k].id], name = k => it(k).name, add = (ks, s, tip) => hits.push({ ks, s, tip }), T = it('top'), O = it('outer'), B = it('bottom'), D = it('dress'), S = it('shoes');
    if (low) {
      if (O) O.d.long > .3 ? add(['outer'], -1.2) : !O.d.long && O.d.len <= 1.06 && add(['outer'], 1, `짧은 기장의 ${josa(name('outer'), '이', '가')} 다리를 길어 보이게 해요.`);
      if (B && S && !B.d.skirt && (B.d.len || 1) > .8 && Math.abs(HSL[o.bottom.c].l - HSL[o.shoes.c].l) < .12) add(['bottom', 'shoes'], .9, '바지와 신발의 밝기를 맞춰 다리가 길게 이어져 보여요.');
    }
    if (tall && O && O.d.long >= .3) add(['outer'], 1, `긴 기장의 ${josa(name('outer'), '이', '가')} 큰 키와 잘 어울려요.`);
    if (b.belly > 0) {
      if (T) T.v === 1 ? add(['top'], -1.3) : T.d.len >= .95 && add(['top'], .9, `품이 여유로운 ${josa(name('top'), '이', '가')} 허리선을 편안하게 해줘요.`);
      if (D) D.v === 1 ? add(['dress'], -1.3) : add(['dress'], .7, `품이 여유로운 ${josa(name('dress'), '이', '가')} 허리선을 편안하게 해줘요.`);
    }
    if (b.hip > 0 && B) B.v === 1 ? add(['bottom'], -1.3) : (B.v === 3 || B.d.flare >= 14) && add(['bottom'], 1, `통이 넉넉한 ${josa(name('bottom'), '이', '가')} 골반에서 자연스럽게 떨어져요.`);
    const k = T ? 'top' : 'dress', N = T || D;
    if (b.shoulder > 0) { if (N && ['v', 'open'].includes(N.d.neck)) add([k], .9, `목선이 트인 ${josa(name(k), '이', '가')} 넓은 어깨와 균형을 맞춰줘요.`); if (N && N.d.puff) add([k], -1.2); }
    if (b.shoulder < 0) { if (O && ['notch', 'peak'].includes(O.d.col)) add(['outer'], 1, `깃이 각진 ${josa(name('outer'), '이', '가')} 어깨선을 또렷하게 잡아줘요.`); else if (N && N.d.puff) add([k], .9, `소매가 풍성한 ${josa(name(k), '이', '가')} 어깨선을 살려줘요.`); }
    return hits;
  }

  function suggest(o, opt = {}) {
    if (!isReady(o)) return [];
    const r = rng((opt.seed || 1) * 7919), base = profile(o), out = [];
    const pool = {}; for (const i of ITEMS) { if (i.fem && opt.skirts === false && !(o[i.slot] && o[i.slot].id === i.id)) continue; if (i.grown && opt.kid) continue; if (opt.closet && place(i, opt.closet) === null && !(o[i.slot] && o[i.slot].id === i.id)) continue; (pool[i.slot] = pool[i.slot] || []).push(i); }
    // 분류를 먼저 고르고 그 안에서 아이템을 고른다: 아이템 수가 많은 분류로 쏠리지 않게
    const kinds = {}; for (const k in pool) { const g = {}; for (const i of pool[k]) (g[i.g] = g[i.g] || []).push(i); kinds[k] = Object.values(g); }
    const one = a => a[Math.floor(r() * a.length)], pickOf = k => { const i = one(one(kinds[k])); return { id: i.id, c: i.c[Math.floor(r() * i.c.length)] }; };
    const start = Object.assign({}, o); // 신발이 없으면 제안에는 채워 넣는다
    const dir = base.formal >= 3 ? -1 : 1;

    for (const kind of Object.keys(PLANS)) {
      // 변주에서는 아우터를 풀어주고 안에 입은 옷을 기준으로 삼는다
      const plan = PLANS[kind], anchor = kind === 'twist' && o.outer ? anchorOf(Object.assign({}, o, { outer: undefined })) : anchorOf(o); let best = null, bs = -1e9;
      for (let n = 0; n < 5000; n++) {
        const c = Object.assign({}, start);
        if (kind === 'near') {
          const ks = worn(o).filter(k => k !== anchor); if (!c.shoes) c.shoes = pickOf('shoes');
          for (let j = 0, m = o.shoes ? 1 + Math.floor(r() * 2) : 1; j < m && ks.length; j++) { const k = ks.splice(Math.floor(r() * ks.length), 1)[0]; c[k] = pickOf(k); }
        } else {
          for (const k of ['dress', 'top', 'bottom', 'shoes', 'outer']) if (k !== anchor && (k === 'shoes' || c[k])) c[k] = pickOf(k);
          if (kind === 'twist' && o.dress && anchor !== 'dress' && r() < .5) { delete c.dress; c.top = pickOf('top'); c.bottom = pickOf('bottom'); }
          if (!o.outer && (o.dress || base.warm >= 2) && r() < (o.dress ? .7 : .4)) c.outer = pickOf('outer');
          for (const k of ['hat', 'bag', 'neck', 'socks', 'glasses', 'jewel', 'ear']) { if (!kinds[k]) continue; if (o[k] ? r() < .75 : (k === 'bag' ? r() < .5 : r() < .16)) c[k] = pickOf(k); else if (o[k] && k !== 'glasses' && r() < .3) delete c[k]; }
        }
        const d = diff(o, c), nd = o.shoes ? d.length : d.filter(k => k !== 'shoes').length;
        const solo = !!o.dress; if (nd > plan.max || d.length < (solo ? Math.min(2, plan.min) : plan.min)) continue;
        if (out.some(x => diff(x.outfit, c).filter(k => MAIN.includes(k)).length < (solo ? 1 : 2) && kind !== 'near')) continue;
        if (kind !== 'near' && !solo && MAIN.filter(k => k !== 'shoes' && o[k] && c[k] && o[k].id !== c[k].id).length < 1) continue; // 색만 바꾼 건 확장이 아니다
        if (kind === 'twist' && o.outer && c.outer.id === o.outer.id) continue;
        const p = profile(c); let s = harmony(c) + r() * 1.2; for (const h of bodyHits(c, opt.body)) s += h.s * 1.5;
        s -= Math.max(0, Math.abs(p.warm - base.warm) - (o.outer ? 0 : 1)) * 1.8;
        if (kind === 'near') { s -= Math.abs(p.formal - base.formal) * 3; s += (p.style === base.style ? 1.5 : 0) - (nd < 2 ? .8 : 0); if (d.every(k => !MAIN.includes(k))) s -= 1.5; for (const k of d) if (o[k] && c[k]) s -= gap(o[k], c[k]) * 1.5; }
        if (kind === 'expand') { s -= Math.abs(p.formal - (base.formal + dir * 1.1)) * 3; }
        if (kind === 'twist') { s += p.style !== base.style ? 2.5 : 0; if (out[1] && p.style === out[1].profile.style) s -= 3; const fresh = p.accents.filter(a => !base.accents.includes(a)).length; s += fresh === 1 ? 2 : fresh ? 0 : -1.5; }
        if (s > bs) { bs = s; best = { kind, anchor, label: plan.label, outfit: c, profile: p, changed: d }; }
      }
      if (best) out.push(Object.assign(best, explain(o, best, base, anchor, opt.closet), { tip: tipOf(best, opt.body) }));
    }
    return out;
  }

  // 체형 이유는 이번 제안에서 실제로 바뀐 옷에 대해서만 말한다
  const tipOf = (x, b) => (bodyHits(x.outfit, b).filter(h => h.tip && h.ks.some(k => x.changed.includes(k))).sort((p, q) => q.s - p.s)[0] || { tip: '' }).tip;
  const last = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28;
  const josa = (w, a, b) => w + (/[가-힣]$/.test(w) ? (last(w) ? a : b) : b);
  const ro = w => w + (/[가-힣]$/.test(w) && last(w) && last(w) !== 8 ? '으로' : '로');
  const title = w => COLORS[w.c][0] + ' ' + BY[w.id].name;

  function explain(o, x, base, anchor, closet) {
    const c = x.outfit, p = x.profile, a = title(o[anchor]), from = STYLES[base.style], to = STYLES[p.style];
    const swaps = x.changed.map(k => !o[k] ? `${slotName(k, closet)} 추가: ${title(c[k])}` : !c[k] ? `${slotName(k, closet)} 빼기: ${title(o[k])}`
      : o[k].id === c[k].id ? `${slotName(k, closet)} 색 변경: ${COLORS[o[k].c][0]} → ${COLORS[c[k].c][0]}` : `${slotName(k, closet)}: ${title(o[k])} → ${title(c[k])}`);
    let why;
    const df = p.formal - base.formal, fresh = p.accents.filter(k => !base.accents.includes(k)).map(k => COLORS[k][0]);
    if (x.kind === 'near') why = `고르신 ${josa(a, '은', '는')} 그대로 두고 ${x.changed.length}가지만 바꿨어요.`;
    else {
      why = `${josa(a, '을', '를')} 중심에 두고 `;
      why += from !== to ? `${from}에서 ${to} 쪽으로 넓혔어요.` : `${to} 안에서 다른 조합을 찾았어요.`;
      if (Math.abs(df) >= .5) why += df > 0 ? ' 더 갖춰 입은 느낌이에요.' : ' 더 편하게 입는 느낌이에요.';
    }
    if (fresh.length) why += ` 포인트 색은 ${fresh.join(', ')}예요.`.replace(/([가-힣])예요/, (m, ch) => ch + (last(ch) ? '이에요' : '예요'));
    return { styleName: to, why, swaps };
  }

  const api = { suggest, bodyHits, harmony, profile, isReady, diff, title, josa, ro, anchorOf };
  if (node) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
