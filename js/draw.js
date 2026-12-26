// 전신상과 옷을 SVG 문자열로 그린다. 입력은 body.measure() 결과 + 착장.
(function (root) {
  const node = typeof module !== 'undefined';
  const { measure, lerp } = node ? require('./body.js') : root.Body;
  const { COLORS, BY, fits } = node ? require('./items.js') : root.Items;
  let uid = 0;
  const n = v => Math.round(v * 10) / 10;
  const pt = p => n(p[0]) + ' ' + n(p[1]);

  function tone(hex, k) { // k<0 어둡게, k>0 밝게
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    return '#' + c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  }
  const lum = hex => [1, 3, 5].reduce((a, i, j) => a + parseInt(hex.slice(i, i + 2), 16) * [.3, .59, .11][j], 0) / 255;
  const lineOf = hex => lum(hex) < .24 ? tone(hex, .2) : tone(hex, -.3);

  function curve(ps, k = .85) { // 첫 점은 이미 그려졌다고 본다
    let d = '';
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[i - 1] || ps[i], b = ps[i], c = ps[i + 1], e = ps[i + 2] || c;
      d += `C${pt([b[0] + (c[0] - a[0]) / 6 * k, b[1] + (c[1] - a[1]) / 6 * k])} ${pt([c[0] - (e[0] - b[0]) / 6 * k, c[1] - (e[1] - b[1]) / 6 * k])} ${pt(c)}`;
    }
    return d;
  }
  const side = (ps, s) => ps.map(p => [200 + s * p[0], p[1]]);

  // 좌우 대칭 도형: 목 → 어깨 → 옆선 → 밑단
  function shell(neck, sides, hem, neckline) {
    const R = side(sides, 1), L = side(sides, -1).reverse(), nr = side([neck], 1)[0], nl = side([neck], -1)[0];
    const lastR = R[R.length - 1], firstL = L[0];
    return `M${pt(nr)}L${pt(R[0])}${curve(R)}Q200 ${n(lastR[1] + hem)} ${pt(firstL)}${curve(L)}L${pt(nl)}${neckline}`;
  }
  const neckCut = (neck, depth, v) => v === 'sq' ? `L${n(200 - neck[0] + 3)} ${n(neck[1] + depth)}Q200 ${n(neck[1] + depth * 1.08)} ${n(200 + neck[0] - 3)} ${n(neck[1] + depth)}L${pt([200 + neck[0], neck[1]])}Z` : v ? `L200 ${n(neck[1] + depth)}L${pt([200 + neck[0], neck[1]])}Z`
                                        : `Q200 ${n(neck[1] + depth * 2)} ${pt([200 + neck[0], neck[1]])}Z`;

  // 팔 중심선을 따라 소매 외곽을 만든다
  function limb(m, s, t0, t1, w0, w1, cap) {
    const [a0, b, c] = m.armPts, ease = Math.max(0, w0 - m.arm), a = cap ? [a0[0] - ease * .45, a0[1] + ease * .85] : a0, up = [], dn = [];
    const q = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2];
    for (let i = 0; i <= 6; i++) {
      const t = lerp(t0, t1, i / 6), r = 1 - t;
      const x = r * r * a[0] + 2 * r * t * q[0] + t * t * c[0], y = r * r * a[1] + 2 * r * t * q[1] + t * t * c[1];
      let dx = 2 * r * (q[0] - a[0]) + 2 * t * (c[0] - q[0]), dy = 2 * r * (q[1] - a[1]) + 2 * t * (c[1] - q[1]);
      const l = Math.hypot(dx, dy); dx /= l; dy /= l;
      const w = lerp(w0, w1, i / 6);
      up.push([x + dy * w, y - dx * w]); dn.push([x - dy * w, y + dx * w]);
    }
    const U = side(up, s), D = side(dn, s).reverse(), last = D[D.length - 1];
    return `M${pt(U[0])}${curve(U)}L${pt(D[0])}${curve(D)}` + (cap ? `A${n(w0)} ${n(w0)} 0 0 ${s > 0 ? 1 : 0} ${pt(U[0])}Z` : 'Z');
  }

  // 바지/다리: k는 무릎 여유, hem은 밑단 여유
  function legs(m, top, topE, k, hem, endY, drop = 0, curve_ = 0, edge) {
    const out = [[m.wAt(top) + topE, top], [m.wAt((top + m.hipY) / 2) + topE, (top + m.hipY) / 2], [m.hip + topE + k * .25, m.hipY]].filter((p, i) => !i || p[1] > top + 4);
    const inn = [], N = 5, y0 = m.crotchY + drop;
    for (let i = 1; i <= N; i++) {
      const t = i / N, y = lerp(m.crotchY, endY, t), [x, w] = m.legAt(y);
      const full = (y - m.crotchY) / (m.ankleY - m.crotchY), short = endY < m.kneeY + 20 * m.u, e = short ? lerp(topE + k * .3, hem, t) : full < .5 ? lerp(topE + k * .3, k, full * 2) : lerp(k, hem, full * 2 - 1);
      const W = short ? Math.max(w + e, m.hip + topE + k * .25 + hem * .12 * t - x) : w + e;
      const bow = curve_ * Math.sin(Math.PI * Math.min(1, t * 1.04)); out.push([x + W + bow, y]); inn.push([Math.max(1.6, x - W * .96 + Math.min(bow * .75, Math.max(0, W * .96 - w - 1))), y]);
    }
    if (edge) edge.push(...out);
    inn.reverse();
    const R = side(out, 1), Ri = side(inn, 1), Li = side(inn, -1).reverse(), L = side(out, -1).reverse(), c = [200, y0];
    return `M${pt(R[0])}${curve(R)}L${pt(Ri[0])}${curve(Ri)}L${pt(c)}L${pt(Li[0])}${curve(Li)}L${pt(L[0])}${curve(L)}Z`;
  }

  // 원단: 단색 또는 무늬
  function cloth(it, hex) {
    const id = 'p' + (++uid), p = it.d.pat, ln = lineOf(hex), dk = lum(hex) < .4;
    const P = (w, h, body, tr = '') => ({ fill: `url(#${id})`, defs: `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${tr}><rect width="${w}" height="${h}" fill="${hex}"/>${body}</pattern>` });
    if (p === 'stripe') return P(20, 15, `<rect width="20" height="5" fill="${dk ? '#f3efe4' : '#2b3a63'}"/>`);
    if (p === 'check') return P(30, 30, `<path d="M0 6h30M6 0v30" stroke="${tone(hex, -.55)}" stroke-width="9" opacity=".5"/><path d="M0 21h30M21 0v30" stroke="#f6ead0" stroke-width="2" opacity=".75"/>`);
    if (p === 'floral') { const a = dk ? '#f4e6d0' : '#fffaf0', b = dk ? '#e58a8f' : '#c14a55';
      const fl = (x, y, c) => [0, 72, 144, 216, 288].map(g => `<circle cx="${n(x + 3 * Math.cos(g * Math.PI / 180))}" cy="${n(y + 3 * Math.sin(g * Math.PI / 180))}" r="2.3" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.7" fill="#eebf45"/>`;
      return P(34, 34, fl(9, 9, a) + fl(26, 25, b) + `<path d="M24 7q3-4 6-2q-2 4-6 2M7 27q3-4 6-2q-2 4-6 2" fill="${dk ? '#9db98a' : '#4d7a50'}"/>`); }
    if (p === 'knit') return P(5, 6, `<path d="M.5 1l2 3l2-3" fill="none" stroke="${ln}" stroke-width=".8" opacity=".38"/>`);
    if (p === 'fleece') return P(11, 11, `<path d="M2 3q2-2 4 0M7 8q2-2 3 0M1 9q1-1 2 0" fill="none" stroke="${ln}" stroke-width="1.1" opacity=".45" stroke-linecap="round"/>`);
    if (p === 'cable') return P(34, 22, `<path d="M3 0V22M31 0V22" stroke="${ln}" stroke-width="1.4" opacity=".55"/><path d="M11 0C11 8 23 14 23 22M23 0C23 5 20 7 18.5 9M15.5 13C13 15 11 18 11 22" fill="none" stroke="${ln}" stroke-width="2" opacity=".75"/><path d="M8 0V22M26 0V22" stroke="#fff" stroke-width="1.4" opacity=".2"/>`);
    if (p === 'wool') { const a = tone(hex, dk ? .22 : -.2), b = tone(hex, dk ? -.3 : .25); return P(13, 12, `<path d="M1 2l2.4 .9M7 1l1.8 1.5M10.500 5l1.900 -.8M4 6.500l2 1M.8 9.500l1.800 -.9M8 10l2.300 .6" stroke="${a}" stroke-width=".9" opacity=".75" stroke-linecap="round"/><path d="M4.500 3.800l1.600 -.6M9 7.500l1.500 .7M3 10.800l1.500 .3" stroke="${b}" stroke-width=".9" opacity=".6" stroke-linecap="round"/>`); } // 멜톤 울: 짧은 보풀결
    if (p === 'ribknit') return P(5, 8, `<path d="M1 0V8" stroke="${ln}" stroke-width="1.1" opacity=".5"/>`);
    if (p === 'waffle') return P(6, 6, `<path d="M0 .5H6M.5 0V6" stroke="${ln}" stroke-width=".9" opacity=".28"/>`);
    if (p === 'cord') return P(6, 8, `<path d="M1 0V8" stroke="${tone(hex, -.3)}" stroke-width="1.7" opacity=".7"/><path d="M4 0V8" stroke="#fff" stroke-width="1.3" opacity=".16"/>`);
    if (p === 'boa') return P(16, 15, `<path d="M2 5a3 3 0 1 1 5 2M10 3a3 3 0 1 1 3 4M5 12a3 3 0 1 1 5 1M13 12a2.5 2.5 0 1 1 3 2" fill="none" stroke="${tone(hex, dk ? .28 : -.26)}" stroke-width="1.6" stroke-linecap="round"/>`);
    if (p === 'vstripe') return P(9, 9, `<path d="M4.5 0V9" stroke="${lum(hex) > .9 ? '#5b7fb5' : lum(hex) > .55 ? tone(hex, -.35) : '#e9e5dc'}" stroke-width="1.5"/>`);
    if (p === 'rugby') return P(20, 58, `<rect width="20" height="29" fill="#f3efe4"/>`);
    if (p === 'finerib') return P(3, 8, `<path d="M.8 0V8" stroke="${ln}" stroke-width=".7" opacity=".55"/>`);
    if (p === 'fur') return P(17, 15, `<path d="M2 1q1 4-1 7M6 4q2 4 0 8M10 0q1 4-1 7M14 5q2 4 0 8M4 11q1 2 0 4M12 11q1 2 0 4" fill="none" stroke="${tone(hex, dk ? .3 : -.2)}" stroke-width="1.3" stroke-linecap="round"/><path d="M4 3q1 3 0 5M12 2q1 3 0 5M8 8q1 3 0 5" fill="none" stroke="#fff" stroke-width="1.1" opacity="${dk ? .14 : .5}" stroke-linecap="round"/>`);
    if (p === 'dot') { const c = lum(hex) > .7 ? '#26262a' : '#f6f1e6'; return P(18, 18, `<circle cx="4.5" cy="4.5" r="2.3" fill="${c}"/><circle cx="13.5" cy="13.5" r="2.3" fill="${c}"/>`); }
    if (p === 'hound') { const c = dk ? '#ece4d3' : '#2b2b30'; return P(14, 14, `<path d="M0 0H7V7H0ZM7 7L10.5 3.500V0L7 3.500ZM7 7V10.500L3.500 14H0L7 7ZM14 7L10.500 10.500V14L14 10.500Z" fill="${c}" opacity=".8"/>`); }
    if (p === 'lace') { const c = tone(hex, dk ? .34 : -.2); return P(26, 26, `<path d="M0 0L26 26M26 0L0 26M13 0L26 13L13 26L0 13Z" stroke="${c}" stroke-width=".6" fill="none" opacity=".5"/>` + [0, 72, 144, 216, 288].map(a => `<ellipse cx="13" cy="8.500" rx="2.300" ry="3.900" fill="none" stroke="${c}" stroke-width="1.1" transform="rotate(${a} 13 13)"/>`).join('') + `<circle cx="13" cy="13" r="1.500" fill="${c}"/><circle cx="0" cy="0" r="2" fill="${c}"/><circle cx="26" cy="0" r="2" fill="${c}"/><circle cx="0" cy="26" r="2" fill="${c}"/><circle cx="26" cy="26" r="2" fill="${c}"/>`); }
    if (p === 'argyle') return P(40, 56, `<path d="M20 4L36 28L20 52L4 28Z" fill="${dk ? '#c9b48c' : tone(hex, -.4)}" opacity=".62"/><path d="M0 0L40 56M40 0L0 56" stroke="#f6ead0" stroke-width="1.2" stroke-dasharray="4 3"/>`);
    return { fill: hex, defs: '' };
  }
  // 도형 + 안쪽 디테일 + 음영. 디테일은 도형 밖으로 나가지 않게 잘린다.
  function piece(d, c, hex, inner = '', rule = '') {
    const id = 'c' + (++uid);
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.fill}"/><g clip-path="url(#${id})">${inner}<path d="${d}" fill="url(#SHADE)"/></g><path d="${d}" fill="none" stroke="${lineOf(hex)}" stroke-width="1.5" stroke-linejoin="round" ${rule}/>`;
  }
  const L = (d, c, w = 1.3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const F = (d, f, s) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="1.3" stroke-linejoin="round"` : ''}/>`;
  const both = fn => fn(1) + fn(-1);
  const buttons = (ys, x, c) => ys.map(y => `<circle cx="${n(x)}" cy="${n(y)}" r="2.3" fill="${c}"/>`).join('');

  // 몸통 옆선: 어깨에서 hem까지
  function sides(m, hemY, e, box, sleeveless, flare = 0, from) {
    const f = m.soft || 0, start = sleeveless ? [m.sh * .8, m.shY - 2] : [m.sh - m.arm * (.75 + .4 * f) + e * .2, m.shY + m.arm * (.12 - .16 * f) - e * .08]; // 여성 맞춤은 어깨 끝을 둥글게 넘긴다
    const ps = [start];
    if (sleeveless) ps.push([m.sh * .74 + e * .2, lerp(m.shY, m.armY, .6)]);
    const y0 = m.armY + (sleeveless ? 0 : e * .8), N = Math.max(7, Math.round((hemY - y0) / (34 * m.u)));
    for (let i = 0; i <= N; i++) {
      const y = lerp(y0, hemY, i / N);
      let w = m.wAt(y) + e;
      w = Math.max(w, lerp(w, m.chest + e, box === true || box === 1 ? 1 : box || 0));
      if (from && y > from) w = Math.max(w, m.wAt(from) + e) + flare * m.u * ((y - from) / (hemY - from));
      if (m.cover && y > m.waistY) w = Math.max(w, lerp(w, m.cover, Math.sin(Math.PI / 2 * Math.min(1, (y - m.waistY) / (m.hipY - m.waistY)))));
      ps.push([w, y]);
    }
    return ps;
  }
  const hemOf = (m, len) => len <= 1 ? lerp(m.armY, m.hipY, len) : m.hipY + (len - 1) * (m.hipY - m.waistY) * 1.1;

  function armAt(m, t, ease = 0) { // 팔 중심선 위의 점과 바깥쪽 법선
    const [a0, b, c] = m.armPts, a = [a0[0] - ease * .3, a0[1] + ease * .5], q = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2], r = 1 - t;
    const dx = 2 * r * (q[0] - a[0]) + 2 * t * (c[0] - q[0]), dy = 2 * r * (q[1] - a[1]) + 2 * t * (c[1] - q[1]), l = Math.hypot(dx, dy);
    return [r * r * a[0] + 2 * r * t * q[0] + t * t * c[0], r * r * a[1] + 2 * r * t * q[1] + t * t * c[1], dy / l, -dx / l];
  }
  function sleevePath(m, s, sd, len, wf, ease, raglan, fine) {
    const ts = fine ? Array.from({ length: 20 }, (_, i) => (i + 3) / 22) : len > .7 ? (m.soft > .5 ? [.09, .2, .36, .55, .75, .89, 1] : [.2, .36, .55, .75, .89, 1]) : m.soft > .5 ? [.2, .42, .7, 1] : [.42, .7, 1], out = [sd[0]], inn = [], pit = sd[1], u = m.u;
    if (raglan) out.unshift(raglan);
    for (const k of ts) { const t = len * k, [x, y, nx, ny] = armAt(m, t, ease), w = wf(t / len);
      if (y + ny * w > sd[0][1] + 5 * u) out.push([x + nx * w, y + ny * w]);
      if (y - ny * w > pit[1] + 7 * u) inn.push([x - nx * w, y - ny * w]); }
    if (!inn.length) { const [x, y, nx, ny] = armAt(m, len, ease), w = wf(1); inn.push([x - nx * w, Math.max(pit[1] + 2, y - ny * w)]); }
    inn.reverse(); const low = inn[inn.length - 1], arm = [Math.min(pit[0], low[0] + 2 * u), pit[1]]; inn.push(arm);
    const O = side(out, s), I2 = side(inn, s), a = O[0], b = I2[I2.length - 1];
    const cx = raglan ? (raglan[0] + arm[0]) / 2 + 2 * u : Math.min(sd[0][0] - 7 * u, arm[0] - 1 * u);
    return `M${pt(a)}${curve(O)}L${pt(I2[0])}${curve(I2)}Q${n(200 + s * cx)} ${n(lerp(a[1], b[1], raglan ? .5 : .62))} ${pt(a)}Z`;
  }
  // 소매 위의 띠(커프스·스트랩)
  function band(m, s, t0, t1, w0, w1, ease) {
    const f = (t, w, k) => { const [x, y, nx, ny] = armAt(m, t, ease); return [200 + s * (x + k * nx * w), y + k * ny * w]; };
    return `M${pt(f(t0, w0, 1))}L${pt(f(t1, w1, 1))}L${pt(f(t1, w1, -1))}L${pt(f(t0, w0, -1))}Z`;
  }
  function ribbed(d, hex, u, stripes) { // 시보리: 세로 골지
    const id = 'r' + (++uid), h = tone(hex, -.07);
    return `<pattern id="${id}" width="${n(4 * u)}" height="8" patternUnits="userSpaceOnUse"><rect width="${n(4 * u)}" height="8" fill="${h}"/><path d="M${n(u)} 0V8" stroke="${lineOf(hex)}" stroke-width="${n(1.1 * u)}" opacity=".6"/></pattern>` + piece(d, { fill: `url(#${id})` }, hex, stripes || '');
  }
  function sleeves(m, it, hex, c, e, sd, opt = {}) {
    const d = it.d, len = d.sl === undefined ? 1.02 : d.sl, u = m.u; if (!len) return '';
    const ease = e * .55 + (d.sw || 0) * .35 * u, w0 = m.arm + ease + 1.5, full = len > .7, rib = d.cuff === 'rib' || (d.rib && full);
    const w1 = full ? m.arm * .72 + 3 * u + (d.sw || 0) * .7 * u + e * .15 : m.arm + 3 + e * .4 + (d.sw || 0) * .7;
    const cw = rib ? m.arm * .66 + 3.5 * u : w1 + .8, ends = full && (rib || d.cuff), bl = ends ? len - .055 : len, ln = lineOf(hex), q = d.quilt;
    const wf = t => { let w = lerp(w0, w1, t); if (d.puff) return lerp(m.arm + 5 * u, m.arm + 3.5 * u, t) + Math.sin(Math.PI * Math.min(1, t)) ** .75 * d.puff * u; if (rib) w = t > .9 ? lerp(w + 1 * u, cw + 1, (t - .9) * 10) : w + 1.5 * u * t; if (q) w += Math.abs(Math.sin(t * Math.PI * q.arm)) * q.puff * u - q.puff * u * .4; return w; };
    return both(s => {
      let inner = '', extra = '';
      const at = (t, k) => { const [x, y, nx, ny] = armAt(m, t * bl, ease); return [200 + s * (x + nx * k * wf(t)), y + ny * k * wf(t)]; };
      if (q) for (let i = 1; i < q.arm; i++) { const t = i / q.arm, a = at(t, 1.1), b = at(t, -1.1); inner += L(`M${pt(a)}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 5 * u)} ${pt(b)}`, ln, 1.6) + L(`M${n(a[0])} ${n(a[1] + 4 * u)}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 9 * u)} ${n(b[0])} ${n(b[1] + 4 * u)}`, '#fff', 3 * u, 'opacity=".16"'); }
      else if (full) { // 팔꿈치 안쪽 주름
        const a = at(.5, -1), b = at(.47, .15), f = at(.58, -1), g = at(.56, -.1); inner += L(`M${pt(a)}Q${n((a[0] + b[0]) / 2)} ${n(a[1] - 6 * u)} ${pt(b)}M${pt(f)}L${pt(g)}`, ln, 1.2, 'opacity=".6"');
        if (rib) { const h = at(.84, -.8), i = at(.88, .1), j = at(.86, .9), k = at(.9, .3); inner += L(`M${pt(h)}Q${n(i[0])} ${n(h[1] + 1 * u)} ${pt(i)}M${pt(j)}L${pt(k)}`, ln, 1.2, 'opacity=".6"'); } }
      if (d.sheen) { const a = at(.12, .45), b = at(.45, .5), g = at(.55, .5), h = at(.85, .45); inner += L(`M${pt(a)}Q${n(b[0] + s * 3)} ${n((a[1] + b[1]) / 2)} ${pt(b)}M${pt(g)}L${pt(h)}`, '#fff', 5 * u, `opacity="${d.sheen}"`); }
      if (d.puff) for (const k of [-.6, -.2, .2, .6]) inner += L(`M${pt(at(1, k))}L${pt(at(.66, k * .9))}M${pt(at(.06, k))}L${pt(at(.32, k * .8))}`, ln, 1.1, 'opacity=".55"');
      if (opt.sleeve) inner += opt.sleeve(s, at);
      const body = piece(sleevePath(m, s, sd, bl, wf, ease, d.raglan ? [m.nk + 5 * u, m.neckY - 8 * u] : null, !!q || !!d.puff), c, hex, inner);
      if (d.puff) extra = piece(band(m, s, len - .02, len + .035, m.arm + 4.5 * u, m.arm + 4 * u, ease), c, hex);
      if (ends) { const b = band(m, s, bl - .008, len + .012, cw + (rib ? 1.2 : 0), cw, ease); extra = rib ? ribbed(b, opt.rib || hex, u, opt.stripe && opt.stripe(s, at)) : piece(b, { fill: opt.cuffFill || hex }, opt.cuffHex || hex, d.cuff === 'btn' || d.cuff === 1 ? `<circle cx="${n(at(1, .3)[0])}" cy="${n(at(1.02, .3)[1])}" r="${n(1.8 * u)}" fill="${tone(hex, -.4)}"/>` : ''); }
      return body + extra;
    });
  }

  function collar(m, hex, k = 1) {
    const y = m.neckY - 9 * m.u, u = m.u * k;
    return both(s => F(`M${n(200 + s * m.nk * .98)} ${n(y - 3)}L200 ${n(y + 22 * u)}L${n(200 + s * 15 * u)} ${n(y + 36 * u)}L${n(200 + s * (m.nk + 13 * u))} ${n(y + 12 * u)}Z`, hex, lineOf(hex)));
  }
  const turtle = (m, hex) => { const w = m.nk + 3, a = m.neckY + 5 * m.u, b = m.chinY - 1; // 목을 감싸는 띠
    return F(`M${n(200 - w)} ${n(b + 4)}Q200 ${n(b + 9)} ${n(200 + w)} ${n(b + 4)}L${n(200 + w + 4)} ${n(a)}Q200 ${n(a + 14)} ${n(200 - w - 4)} ${n(a)}Z`, hex, lineOf(hex)); };

  function neckline(m, kind) {
    const u = m.u;
    if (kind === 'v') return [[m.nk + 5 * u, m.neckY - 5 * u], 62 * u, true];
    if (kind === 'square') return [[m.nk + 17 * u, m.neckY - 1 * u], 34 * u, 'sq'];
    if (kind === 'boat') return [[m.nk + 20 * u, m.neckY + 0 * u], 7 * u, false];
    if (kind === 'open') return [[m.nk + 1, m.neckY - 9 * u], 60 * u, true];
    if (['collar', 'bow', 'half', 'band', 'peter', 'ruffle'].includes(kind)) return [[m.nk + 1, m.neckY - 9 * u], 14 * u, false];
    if (kind === 'turtle') return [[m.nk + 3, m.neckY - 6 * u], 4 * u, false];
    return [[m.nk + 5 * u, m.neckY - 5 * u], 10 * u, false];
  }
  // 후드티의 후드 앞자락. 아우터를 입으면 그 위로 꺼내 그린다
  const hoodFold = (m, hex) => { const u = m.u, ln = lineOf(hex); return both(s => F(`M${n(200 + s * (m.nk + 1))} ${n(m.chinY - 2)}C${n(200 + s * (m.nk + 26 * u))} ${n(m.chinY + 6 * u)} ${n(200 + s * (m.nk + 24 * u))} ${n(m.neckY + 20 * u)} 200 ${n(m.neckY + 34 * u)}C${n(200 + s * 9 * u)} ${n(m.neckY + 14 * u)} ${n(200 + s * m.nk)} ${n(m.neckY)} ${n(200 + s * (m.nk + 1))} ${n(m.chinY - 2)}Z`, tone(hex, .05), ln)); };
  function neckTrim(m, it, hex) {
    const u = m.u, ln = lineOf(hex), k = it.d.neck, [nk, dep] = neckline(m, k);
    const X = (s, v) => n(200 + s * v), ny = m.neckY - 9 * u;
    if (k === 'collar') { const ch = it.d.colc || (it.d.pat ? tone(hex, -.05) : tone(hex, .06)); return collar(m, ch) + (it.d.stitch ? both(s => L(`M${X(s, 14 * u)} ${n(ny + 32 * u)}L${X(s, m.nk + 9 * u)} ${n(ny + 12 * u)}`, it.d.stitch, 1)) : ''); }
    if (k === 'v' && it.d.vt) return L(`M${n(200 - nk[0])} ${n(nk[1])}L200 ${n(nk[1] + dep)}L${n(200 + nk[0])} ${n(nk[1])}`, ln, 6.6 * u, 'style="stroke-linecap:butt"') + L(`M${n(200 - nk[0])} ${n(nk[1])}L200 ${n(nk[1] + dep)}L${n(200 + nk[0])} ${n(nk[1])}`, tone(hex, -.12), 4.8 * u, 'style="stroke-linecap:butt"');
    if (k === 'open') return both(s => F(`M${X(s, m.nk)} ${n(ny - 4 * u)}Q${X(s, m.nk + 16 * u)} ${n(ny + 2 * u)} ${X(s, m.nk + 23 * u)} ${n(ny + 17 * u)}L${X(s, m.nk + 9 * u)} ${n(ny + 29 * u)}L${X(s, m.nk + 14 * u)} ${n(ny + 38 * u)}Q${X(s, 13 * u)} ${n(ny + 52 * u)} 200 ${n(ny + 61 * u)}L${X(s, m.nk)} ${n(ny - 4 * u)}Z`, tone(hex, .07), ln) + L(`M${X(s, m.nk + 9 * u)} ${n(ny + 29 * u)}L${X(s, m.nk - 1 * u)} ${n(ny + 22 * u)}`, ln, 1.2));
    if (k === 'band') return both(s => F(`M${X(s, m.nk)} ${n(ny - 5 * u)}Q${X(s, m.nk * .7)} ${n(ny + 11 * u)} ${X(s, 1 * u)} ${n(ny + 15 * u)}V${n(ny + 25 * u)}Q${X(s, m.nk + 3 * u)} ${n(ny + 21 * u)} ${X(s, m.nk + 8 * u)} ${n(ny + 5 * u)}Z`, tone(hex, -.04), ln)) + `<circle cx="200" cy="${n(ny + 20 * u)}" r="${n(1.9 * u)}" fill="${tone(hex, -.45)}"/>`;
    if (k === 'ruffle') { const y = m.neckY - 2 * u; let g = turtleBand(m, hex); for (const [w, a, z] of [[25, 16, 96], [15, 14, 84]]) g += both(s => { let q = `M200 ${n(y + 8 * u)}L${X(s, w * u)} ${n(y + a * u)}`; for (let j = 0; j < 6; j++) q += `q${n(s * 9 * u)} ${n(6 * u)} ${n(-s * 2 * u)} ${n(z / 6 * u)}`; return F(q + `L200 ${n(y + (a + z) * u)}Z`, tone(hex, w > 20 ? -.04 : .06), ln); }); return g + L(`M200 ${n(y + 10 * u)}V${n(y + 104 * u)}`, ln, 1.2); }
    if (k === 'peter') return both(s => F(`M${X(s, m.nk)} ${n(ny - 4 * u)}Q${X(s, m.nk * .8)} ${n(ny + 11 * u)} 200 ${n(ny + 14 * u)}C${X(s, 2 * u)} ${n(ny + 40 * u)} ${X(s, m.nk + 22 * u)} ${n(ny + 40 * u)} ${X(s, m.nk + 21 * u)} ${n(ny + 13 * u)}Q${X(s, m.nk + 12 * u)} ${n(ny - 1 * u)} ${X(s, m.nk)} ${n(ny - 4 * u)}Z`, lum(hex) > .8 ? tone(hex, -.04) : '#f8f7f3', ln));
    if (k === 'half') { const t = m.chinY + 6 * u, b = m.neckY + 62 * u; // 반집업: 세운 칼라 + 가슴까지 지퍼
      return both(s => F(`M200 ${n(t + 13 * u)}Q${X(s, m.nk * .8)} ${n(t + 11 * u)} ${X(s, m.nk + 4 * u)} ${n(t)}L${X(s, m.nk + 12 * u)} ${n(m.neckY + 4 * u)}Q${X(s, m.nk * .8)} ${n(m.neckY + 20 * u)} 200 ${n(m.neckY + 23 * u)}Z`, tone(hex, .05), ln)) + L(`M200 ${n(t + 13 * u)}V${n(b)}`, tone(hex, -.4), 5 * u) + L(`M200 ${n(t + 13 * u)}V${n(b)}`, '#c4c7cc', 2.6 * u, 'stroke-dasharray="1.6 1.1" style="stroke-linecap:butt"') + L(`M200 ${n(m.neckY + 26 * u)}v${n(9 * u)}`, '#eceef1', 2.8 * u); }
    if (k === 'square') return L(`M${n(200 - nk[0])} ${n(nk[1])}L${n(200 - nk[0] + 3)} ${n(nk[1] + dep)}Q200 ${n(nk[1] + dep * 1.08)} ${n(200 + nk[0] - 3)} ${n(nk[1] + dep)}L${n(200 + nk[0])} ${n(nk[1])}`, tone(hex, -.14), 3 * u);
    if (k === 'turtle') return turtle(m, tone(hex, .04));
    if (k === 'crew') return L(`M${n(200 - nk[0])} ${n(nk[1])}Q200 ${n(nk[1] + dep * 2)} ${n(200 + nk[0])} ${n(nk[1])}`, it.d.trimc && lum(hex) > .5 ? it.d.trimc : tone(hex, -.14), 5 * u) ;
    if (k === 'hood') return both(s => L(`M${n(200 + s * 8 * u)} ${n(m.neckY + 28 * u)}l${n(s * 2 * u)} ${n(34 * u)}`, '#f4f1ea', 2.4 * u));
    if (k === 'bow') { const y = m.neckY + 6 * u; return turtleBand(m, hex) + both(s => F(`M200 ${n(y)}C${n(200 + s * 14 * u)} ${n(y - 16 * u)} ${n(200 + s * 34 * u)} ${n(y - 10 * u)} ${n(200 + s * 30 * u)} ${n(y + 4 * u)}C${n(200 + s * 28 * u)} ${n(y + 14 * u)} ${n(200 + s * 12 * u)} ${n(y + 10 * u)} 200 ${n(y)}Z`, tone(hex, .05), ln)
      + F(`M200 ${n(y)}L${n(200 + s * 17 * u)} ${n(y + 52 * u)}L${n(200 + s * 6 * u)} ${n(y + 56 * u)}Z`, hex, ln)) + `<circle cx="200" cy="${n(y)}" r="${n(5 * u)}" fill="${hex}" stroke="${ln}"/>`; }
    return '';
  }
  const turtleBand = (m, hex) => F(`M${n(200 - m.nk - 1)} ${n(m.neckY - 12 * m.u)}Q200 ${n(m.neckY)} ${n(200 + m.nk + 1)} ${n(m.neckY - 12 * m.u)}l2 ${n(9 * m.u)}Q200 ${n(m.neckY + 14 * m.u)} ${n(200 - m.nk - 3)} ${n(m.neckY - 3 * m.u)}Z`, hex, lineOf(hex));

  // 끈으로 거는 옷(캐미솔·슬립): 가슴 위에서 시작하는 몸판과 어깨끈
  const camiY = m => lerp(m.shY, m.armY, .72);
  function camiShape(m, sd, hem, back) {
    const u = m.u, y = camiY(m), nk = [m.chest * .6, y - (back ? 1 : 12) * u];
    return shell(nk, [[m.chest * .95, y + 3 * u], ...sd.slice(2)], hem, `Q200 ${n(y + (back ? 3 : 16) * u)} ${pt([200 + nk[0], nk[1]])}Z`);
  }
  const camiStraps = (m, it, hex, back) => { const u = m.u, y = camiY(m), w = it.d.strap === undefined ? 3 : it.d.strap, a = [m.chest * .6 - w * .3 * u, y - (back ? 0 : 11) * u], b = it.d.halter ? [m.nk * .97, m.neckY - 9 * u] : [m.nk + 17 * u, m.neckY + 2 * u];
    if (!w) return L(`M${n(200 - m.chest * .6)} ${n(y - (back ? 1 : 12) * u)}Q200 ${n(y + (back ? 3 : 16) * u)} ${n(200 + m.chest * .6)} ${n(y - (back ? 1 : 12) * u)}`, tone(hex, -.16), 4 * u);
    if (it.d.halter && back) { const q = `M${n(200 - m.nk)} ${n(m.neckY - 11 * u)}Q200 ${n(m.neckY - 5 * u)} ${n(200 + m.nk)} ${n(m.neckY - 11 * u)}`; return L(q, lineOf(hex), (w + 1.6) * u) + L(q, hex, w * u); }
    return both(s => { const p = `M${n(200 + s * a[0])} ${n(a[1])}Q${n(200 + s * (a[0] + 1 * u))} ${n(lerp(a[1], b[1], .5))} ${n(200 + s * b[0])} ${n(b[1])}`; return L(p, lineOf(hex), (w + 1.6) * u, 'style="stroke-linecap:butt"') + L(p, hex, w * u, 'style="stroke-linecap:butt"'); })
      + (hasX(it, 'lace') && !back ? L(`M${n(200 - m.chest * .6)} ${n(y - 10 * u)}Q200 ${n(y + 18 * u)} ${n(200 + m.chest * .6)} ${n(y - 10 * u)}`, tone(hex, lum(hex) < .4 ? .35 : -.16), 5 * u, `stroke-dasharray=".1 ${n(5.6 * u)}"`) : ''); };
  const hasX = (it, k) => (it.d.x || []).includes(k);
  // 층층이 주름 잡은 단
  const tiers = (ys, hex, u) => ys.map(y => { let g = L(`M0 ${n(y)}Q200 ${n(y + 14 * u)} 400 ${n(y)}`, lineOf(hex), 1.5); for (let x = 50, j = 0; x < 352; x += 8, j++) { const v = y + 14 * u * .5 * (1 - ((x - 200) / 200) ** 2); g += L(`M${x} ${n(v + 2)}l${n((x - 200) * .025)} ${n((j % 3 ? 13 : 24) * u)}`, lineOf(hex), 1, 'opacity=".55"'); } return g; }).join('');
  // 앞을 겹쳐 묶는 랩 여밈
  function wrapFront(m, hex, vy, end) { const u = m.u, ln = lineOf(hex), x = 200 - m.waist * .62, y = m.waistY; return L(`M200 ${n(vy)}Q${n(200 - m.waist * .3)} ${n(lerp(vy, y, .6))} ${n(x - 40 * u)} ${n(y + 4 * u)}`, ln, 1.5) + (end ? L(`M${n(x)} ${n(y + 4 * u)}Q${n(200 - m.hip * .2)} ${n(lerp(y, end, .5))} ${n(200 - m.hip * .1)} ${n(end + 16)}`, ln, 1.4) : ''); }
  const wrapTie = (m, hex, x = 200 - m.waist * .62, y = m.waistY) => { const u = m.u, ln = lineOf(hex), h = tone(hex, -.08); return F(`M${n(x)} ${n(y)}l${n(-13 * u)} ${n(50 * u)}l${n(9 * u)} ${n(2 * u)}ZM${n(x)} ${n(y)}l${n(7 * u)} ${n(42 * u)}l${n(8 * u)} ${n(-3 * u)}Z`, h, ln) + both(s => F(`M${n(x)} ${n(y)}q${n(s * 9 * u)} ${n(-13 * u)} ${n(s * 19 * u)} ${n(-6 * u)}q${n(s * 1 * u)} ${n(11 * u)} ${n(-s * 19 * u)} ${n(6 * u)}Z`, h, ln)) + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(3.6 * u)}" fill="${h}" stroke="${ln}"/>`; };

  function top(m, it, hex, tucked) {
    const d = it.d, e = d.e * m.u, u = m.u, c = cloth(it, hex), ln = lineOf(hex), cami = d.neck === 'cami';
    const hemY = tucked ? m.waistY + 14 * u : hemOf(m, d.len), [nk, dep, v] = neckline(m, d.neck);
    const sd = sides(m, hemY, tucked ? Math.min(e, 6 * u) : e, tucked ? .25 : d.box || (d.e < 5 ? .45 : .85), !d.sl, tucked ? 0 : d.flare, !tucked && d.flare ? m.waistY : 0), path = cami ? camiShape(m, sd, 5 * u) : shell(nk, sd, 5 * u, neckCut(nk, dep, v));
    let inn = both(s => L(`M${n(200 + s * m.wAt(m.waistY))} ${n(m.waistY - 14 * u)}q${n(-s * 16 * u)} ${n(4 * u)} ${n(-s * 24 * u)} ${n(16 * u)}`, ln, 1.2, 'opacity=".5"'));
    const has = k => (d.x || []).includes(k), X = (s, v) => n(200 + s * v), st = d.stitch || ln;
    if (d.nohem && !tucked) inn += L(`M0 ${n(hemY - 4 * u)}H400`, ln, 1.1);
    if (has('yoke')) inn += both(s => L(`M200 ${n(m.armY - 16 * u)}Q${X(s, m.chest * .5)} ${n(m.armY - 8 * u)} ${X(s, m.sh + 20)} ${n(m.armY - 24 * u)}`, st, 1.2));
    if (has('flaps')) inn += both(s => F(`M${X(s, 15 * u)} ${n(m.armY)}h${n(s * 27 * u)}v${n(28 * u)}l${n(-s * 13.5 * u)} ${n(6 * u)}l${n(-s * 13.5 * u)} ${n(-6 * u)}Z`, tone(hex, -.03), st) + F(`M${X(s, 14 * u)} ${n(m.armY - 2 * u)}h${n(s * 29 * u)}v${n(8 * u)}l${n(-s * 14.5 * u)} ${n(7 * u)}l${n(-s * 14.5 * u)} ${n(-7 * u)}Z`, tone(hex, -.08), st) + `<circle cx="${X(s, 28.5 * u)}" cy="${n(m.armY + 8 * u)}" r="${n(2 * u)}" fill="#efe9dc"/>`);
    if (has('gather')) inn += both(s => [10, 20, 30].map(k => L(`M${X(s, k * u)} ${n(m.waistY + 2 * u)}l${n(s * 2 * u)} ${n(-22 * u)}`, ln, 1, 'opacity=".5"')).join(''));
    if (d.flare) inn += L(`M0 ${n(m.waistY)}Q200 ${n(m.waistY + 6 * u)} 400 ${n(m.waistY)}`, ln, 1.4) + [-.8, -.5, -.2, .2, .5, .8].map(k => L(`M${n(200 + k * m.waist)} ${n(m.waistY + 7 * u)}L${n(200 + k * (m.hip + d.flare * u))} ${n(hemY + 9)}`, ln, 1.1, 'opacity=".55"')).join('');
    if (has('wrap')) inn += wrapFront(m, hex, nk[1] + dep);
    if (d.sheen) inn += F(`M${n(200 - m.waist * .55)} ${n(m.armY - 30 * u)}L${n(200 - m.waist * .5)} ${n(hemY + 12)}h${n(13 * u)}L${n(200 - m.waist * .3)} ${n(m.armY - 30 * u)}Z`, lum(hex) < .4 ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.22)');
    if (has('gusset')) inn += F(`M${n(200 - 13 * u)} ${n(m.neckY + 5 * u)}L200 ${n(m.neckY + 36 * u)}L${n(200 + 13 * u)} ${n(m.neckY + 5 * u)}Z`, tone(hex, -.13), ln);
    if (has('corset')) inn += both(s => [.16, .52].map(k => L(`M${X(s, m.chest * k)} ${n(m.shY)}Q${X(s, m.waist * k * .86)} ${n(m.waistY)} ${X(s, m.hip * k)} ${n(hemY + 12)}`, ln, 1.4)).join('')) + L(`M200 ${n(m.shY)}V${n(hemY + 12)}`, ln, 1) + Array.from({ length: 7 }, (_, j) => lerp(m.armY + 2 * u, hemY - 6 * u, j / 6)).map(y => L(`M${n(200 - 4 * u)} ${n(y)}h${n(8 * u)}`, '#d9c39a', 2.4 * u)).join('');
    if (has('weltvest')) inn += both(s => L(`M${X(s, m.waist * .34)} ${n(m.waistY + 8 * u)}l${n(s * 26 * u)} ${n(-3 * u)}`, tone(hex, -.32), 4 * u) + L(`M${X(s, m.chest * .5)} ${n(m.armY + 10 * u)}L${X(s, m.waist * .5)} ${n(hemY + 9)}`, ln, 1, 'opacity=".6"'));
    if (has('kpocket') && !tucked) inn += both(s => L(`M${X(s, m.waist * .62)} ${n(m.waistY + 32 * u)}l${n(s * 15 * u)} ${n(-34 * u)}`, tone(hex, -.32), 3 * u));
    if (has('sidepanel')) inn += both(s => F(`M${X(s, m.chest + e - 9 * u)} ${n(m.shY)}H${X(s, m.chest + 90)}V${n(hemY + 30)}H${X(s, m.chest + e - 9 * u)}Z`, lum(hex) > .8 ? '#27345a' : '#f3f1ea'));
    if (has('number')) inn += L(`M${n(200 - 21 * u)} ${n(m.armY + 21 * u)}q${n(3 * u)} ${n(-12 * u)} ${n(12 * u)} ${n(-5 * u)}q${n(4 * u)} ${n(8 * u)} ${n(-12 * u)} ${n(27 * u)}h${n(17 * u)}M${n(200 + 5 * u)} ${n(m.armY + 13 * u)}h${n(17 * u)}l${n(-10 * u)} ${n(30 * u)}`, lum(hex) > .8 ? '#27345a' : '#f3f1ea', 6 * u);
    if (d.rib && !tucked) inn += `<rect x="0" y="${n(hemY - 13 * u)}" width="400" height="40" fill="${tone(hex, -.1)}" opacity=".75"/>` + L(`M0 ${n(hemY - 13 * u)}H400`, ln, 1.2);
    if (d.placket) { const b = d.placket < 1 ? m.neckY + (d.placket < .32 ? 62 : 80) * u : hemY + 9, a = m.neckY + (d.neck === 'open' ? 54 : d.neck === 'v' ? 60 : 12) * u; inn += L(`M${n(200 - 6 * u)} ${n(a)}V${n(b)}M${n(200 + 6 * u)} ${n(a)}V${n(b)}${d.placket < 1 ? 'h' + n(-12 * u) : ''}`, ln, 1);
      const ys = []; for (let y = a + 14 * u; y < b - 6 * u; y += 30 * u) ys.push(y); inn += buttons(ys, 200, lum(hex) < .3 ? '#cfcfd4' : tone(hex, -.35)); }
    if (d.pocket) inn += L(`M${n(200 + 18 * u)} ${n(m.armY + 4 * u)}h${n(26 * u)}v${n(24 * u)}l${n(-13 * u)} ${n(6 * u)}l${n(-13 * u)} ${n(-6 * u)}Z`, ln, 1.1);
    if (d.kanga && !tucked) { const y = lerp(m.waistY, hemY, .05); inn += F(`M${n(200 - 24 * u)} ${n(y)}h${n(48 * u)}l${n(18 * u)} ${n(30 * u)}V${n(hemY - 15 * u)}h${n(-84 * u)}V${n(y + 30 * u)}Z`, tone(hex, -.05), ln); }
    const back = d.neck === 'hood' ? F(`M${n(200 - m.nk - 24 * u)} ${n(m.neckY + 8 * u)}C${n(200 - m.nk - 28 * u)} ${n(m.chinY - 26 * u)} ${n(200 + m.nk + 28 * u)} ${n(m.chinY - 26 * u)} ${n(200 + m.nk + 24 * u)} ${n(m.neckY + 8 * u)}Z`, tone(hex, -.22), ln) : '';
    let main = piece(path, c, hex, inn), slv = sleeves(m, it, d.slc || hex, d.slc ? { fill: d.slc, defs: '' } : c, e, sd, d.slc ? { rib: hex } : {}), trim = neckTrim(m, it, hex), defs = c.defs;
    if (cami) trim = camiStraps(m, it, hex);
    if (has('wrap')) trim += wrapTie(m, hex);
    if (!d.sl && !d.layer && !cami) trim += both(s => L(`M${pt(side([sd[0]], s)[0])}${curve(side(sd.slice(0, 3), s))}`, tone(hex, -.14), 3 * u));
    if (d.layer === 'shirt') { // 흰 셔츠 위에 조끼
      const W = '#f8f7f3', wc = { fill: W, defs: '' }, wi = { d: { sl: 1, cuff: 1, sw: 1, neck: 'collar' } }, s0 = sides(m, tucked ? hemY : hemY + 13 * u, tucked ? Math.min(e, 6 * u) : e * .8, .8, false), [k1, d1] = neckline(m, 'collar');
      main = piece(shell(k1, s0, 5 * u, neckCut(k1, d1)), wc, W, L(`M200 ${n(m.neckY)}V${n(hemY + 30)}`, lineOf(W), 1.1) + buttons([m.neckY + 26 * u, m.neckY + 44 * u], 200, '#b9b5aa')) + main + both(s => L(`M${pt(side([sd[0]], s)[0])}${curve(side(sd.slice(0, 3), s))}`, tone(hex, -.14), 4.5 * u)); slv = sleeves(m, wi, W, wc, e * .8, s0);
      trim += collar(m, W); }
    if (d.layer === 'bustier') { // 흰 티셔츠 위에 뷔스티에
      const W = '#f8f7f3', wc = { fill: W, defs: '' }, wi = { d: { sl: .4, neck: 'crew' } }, s0 = sides(m, tucked ? hemY : hemOf(m, .9), 5 * u, .3, false), y = m.armY - 6 * u, w = m.chest + 3 * u;
      const b = [[w, y], [m.wAt(lerp(y, hemY, .5)) + 3 * u, lerp(y, hemY, .5)], [m.wAt(hemY) + 4 * u, hemY]], R = side(b, 1), Lf = side(b, -1).reverse();
      main = piece(shell(nk, s0, 5 * u, neckCut(nk, dep)), wc, W) + both(s => L(`M${X(s, m.chest * .62)} ${n(y - 6 * u)}L${X(s, m.nk + 17 * u)} ${n(m.neckY - 1 * u)}`, tone(hex, -.08), 5 * u))
        + piece(`M${pt(R[0])}${curve(R)}Q200 ${n(hemY + 14 * u)} ${pt(Lf[0])}${curve(Lf)}Q${n(200 - m.chest * .55)} ${n(y - 17 * u)} 200 ${n(y + 7 * u)}Q${n(200 + m.chest * .55)} ${n(y - 17 * u)} ${pt(R[0])}Z`, c, hex, both(s => L(`M${X(s, m.chest * .5)} ${n(y - 10 * u)}Q${X(s, m.chest * .3)} ${n(lerp(y, hemY, .5))} ${X(s, m.waist * .5)} ${n(hemY + 12)}`, ln, 1.3)) + L(`M200 ${n(y)}V${n(hemY + 20)}`, ln, 1.1) + buttons([.2, .4, .6, .8].map(t => lerp(y, hemY, t)), 200, '#d9c9a0'));
      trim = L(`M${n(200 - nk[0])} ${n(nk[1])}Q200 ${n(nk[1] + dep * 2)} ${n(200 + nk[0])} ${n(nk[1])}`, '#dedbd2', 5 * u); slv = sleeves(m, wi, W, wc, 5 * u, s0); }
    return { defs, back, main, trim, hood: d.neck === 'hood' ? hoodFold(m, hex) : '', sleeves: slv };
  }

  function skirtLines(m, topY, endY, w0, w1, hex, k = 6) {
    let s = ''; for (let i = -k; i <= k; i++) s += L(`M${n(200 + i / k * w0)} ${n(topY)}L${n(200 + i / k * w1)} ${n(endY + 8)}`, lineOf(hex), 1.3, 'opacity=".8"'); return s;
  }
  function skirtPts(m, d, t, end, w) { // 허리 → 골반 → 밑단
    const u = m.u, ew = m.hip + d.flare * u;
    if (d.mermaid) { const hw = m.hip + 5 * u; return [[w, t], [lerp(w, hw, .62), lerp(t, m.hipY, .45)], [hw, m.hipY], [hw - 1 * u, lerp(m.hipY, end, .34)], [hw - 1 * u, lerp(m.hipY, end, .6)], [lerp(hw, ew, .42), lerp(m.hipY, end, .82)], [ew, end]]; }
    if (d.balloon) { const hw = m.hip + 9 * u; return [[w, t], [lerp(w, hw, .7), lerp(t, m.hipY, .4)], [hw + 4 * u, lerp(m.hipY, end, .1)], [ew, lerp(m.hipY, end, .55)], [ew - 2 * u, lerp(m.hipY, end, .84)], [ew - 15 * u, end]]; }
    const hw = m.hip + (6 + d.flare * .25) * u; return [[w, t], [lerp(w, hw, .62), lerp(t, m.hipY, .45)], [hw, m.hipY], [lerp(hw, ew, .5), lerp(m.hipY, end, .5)], [ew, end]];
  }
  function bottom(m, it, hex) {
    const d = it.d, u = m.u, ln = lineOf(hex), c = fabric(it, hex), t = m.waistY - 5 * u;
    const end = lerp(m.crotchY, m.ankleY + 10 * u, d.len || 1), band = `<rect x="0" y="${n(t)}" width="400" height="${n(12 * u)}" fill="${tone(hex, -.07)}"/>` + L(`M0 ${n(t + 12 * u)}H400`, ln, 1.2);
    const has = k => (d.x || []).includes(k), X = (s, v) => n(200 + s * v); let path, inn = '', w = m.wAt(t) + 3 * u;
    if (d.skirt) {
      const hw = m.hip + (6 + d.flare * .25) * u, ew = m.hip + d.flare * u;
      path = shell([0, t], skirtPts(m, d, t, end, w), 13 * u, 'Z');
      if (d.pleat) inn += skirtLines(m, t + 12 * u, end, w, ew, hex, 7);
      else if (d.mermaid) inn += both(s => L(`M${X(s, w * .5)} ${n(t + 12 * u)}Q${X(s, hw * .5)} ${n(m.hipY)} ${X(s, hw * .42)} ${n(lerp(m.hipY, end, .6))}L${X(s, ew * .6)} ${n(end + 10)}`, ln, 1.2, 'opacity=".6"') + L(`M${X(s, hw * .2)} ${n(lerp(m.hipY, end, .66))}L${X(s, ew * .25)} ${n(end + 12)}`, ln, 1.1, 'opacity=".5"'));
      else if (has('tier')) inn += tiers([.3, .64].map(k => lerp(m.hipY - 14 * u, end, k)), hex, u) + skirtLines(m, t + 12 * u, t + 26 * u, w, w * 1.04, hex, 9);
      else if (has('wrapskirt')) inn += L(`M${n(200 + w * .45)} ${n(t + 12 * u)}Q${n(200 + hw * .5)} ${n(m.hipY)} ${n(200 + ew * .2)} ${n(end + 16)}`, ln, 1.6) + [.2, -.1, -.4].map(k => L(`M${n(200 + w * .5)} ${n(t + 16 * u)}Q${n(200 + w * (k + .2))} ${n(m.hipY)} ${n(200 + hw * k)} ${n(m.hipY + 30 * u)}`, ln, 1, 'opacity=".4"')).join('');
      else if (has('buttons')) inn += L(`M${n(200 - 8 * u)} ${n(t + 12 * u)}V${n(end + 20)}M${n(200 + 8 * u)} ${n(t + 12 * u)}V${n(end + 20)}`, ln, 1.1) + buttons(Array.from({ length: Math.max(3, Math.round((end - t) / (32 * u))) }, (_, j) => t + 26 * u + j * 32 * u).filter(y => y < end), 200, '#d9b36a') + both(s => F(`M${X(s, w * .42)} ${n(m.hipY - 24 * u)}h${n(s * 34 * u)}v${n(11 * u)}h${n(-s * 34 * u)}Z`, tone(hex, -.07), ln));
      else inn += both(s => L(`M${n(200 + s * w * .5)} ${n(m.hipY)}Q${n(200 + s * hw * .52)} ${n(lerp(m.hipY, end, .5))} ${n(200 + s * ew * .55)} ${n(end)}`, ln, 1.2, 'opacity=".55"'));
      if (d.balloon) inn += balloonFolds(t, end, w, ew, hex, u);
      if (has('tulle')) inn += tulle(t, end, w, ew, hex, u);
      if (has('zipskirt')) inn += both(s => L(`M${X(s, w * .45)} ${n(t + 14 * u)}L${X(s, ew * .52)} ${n(end + 10)}`, ln, 1.2)) + L(`M${n(200 + w * .45)} ${n(m.hipY - 14 * u)}l${n(24 * u)} ${n(-11 * u)}`, '#c9ccd1', 2.6 * u);
      if (has('hemline')) inn += [6, 12].map(k => L(`M0 ${n(end - k * u)}Q200 ${n(end + (13 - k) * u + 6 * u)} 400 ${n(end - k * u)}`, lum(hex) > .7 ? '#27345a' : '#f6f3ea', 2.4 * u)).join('');
      if (d.jean) { const st = '#d59b55'; inn += L(`M200 ${n(t)}V${n(end + 20)}M${n(200 + 8 * u)} ${n(t + 12 * u)}V${n(m.hipY)}q0 ${n(14 * u)} ${n(-8 * u)} ${n(18 * u)}M0 ${n(end + 6 * u)}Q200 ${n(end + 19 * u)} 400 ${n(end + 6 * u)}`, st, 1.1) + both(s => L(`M${X(s, w - 26 * u)} ${n(t + 12 * u)}Q${X(s, w - 18 * u)} ${n(t + 32 * u)} ${X(s, m.hip + 12 * u)} ${n(t + 38 * u)}`, st, 1.2)); }
      if (has('trim')) inn += trimEdge(m, hex, end, u) + both(s => F(`M${X(s, w * .4)} ${n(m.hipY - 22 * u)}h${n(s * 32 * u)}v${n(9 * u)}h${n(-s * 32 * u)}Z`, tone(hex, -.05), ln) + `<circle cx="${X(s, w * .4 + 16 * u)}" cy="${n(m.hipY - 17 * u)}" r="${n(2.6 * u)}" fill="#cda85a"/>`);
      if (has('slit')) inn += F(`M200 ${n(lerp(m.hipY, end, .62))}L${n(200 - 7 * u)} ${n(end + 20)}H${n(200 + 7 * u)}Z`, tone(hex, -.45), ln);
      if (d.sheen) inn += F(`M${n(200 - w * .5)} ${n(t)}L${n(200 - hw * .62)} ${n(end + 12)}h${n(20 * u)}L${n(200 - w * .3)} ${n(t)}Z`, 'rgba(255,255,255,.28)');
    } else {
      const edge = []; path = legs(m, t, 3 * u, d.k * u, d.hem * u, end, 5 * u, (d.curve || 0) * u, edge);
      const kx = m.legX.knee + (d.curve || 0) * .85 * u, kw = m.legW.knee + d.k * u;
      const st = d.jean ? '#d59b55' : ln;
      if (has('fade')) inn += both(s => [1, .75, .5].map(k => `<ellipse cx="${X(s, m.legX.hip)}" cy="${n(lerp(m.crotchY, m.kneeY, .5))}" rx="${n(m.legW.thigh * .6 * k)}" ry="${n(70 * u * k)}" fill="#fff" opacity=".08"/>`).join(''));
      if (!has('plain')) inn += L(`M200 ${n(t)}V${n(m.crotchY + 6 * u)}`, ln, 1.3) + L(`M${n(200 + 9 * u)} ${n(t + 12 * u)}V${n(m.hipY)}Q${n(200 + 9 * u)} ${n(m.crotchY - 8 * u)} 200 ${n(m.crotchY - 4 * u)}`, st, 1);
      if (!has('fatigue') && !has('plain') && !has('officer')) inn += both(s => L(`M${n(200 + s * (w - 26 * u))} ${n(t + 12 * u)}Q${n(200 + s * (w - 18 * u))} ${n(t + 32 * u)} ${n(200 + s * (m.hip + 12 * u))} ${n(t + 38 * u)}`, st, 1.2));
      if (d.crease) inn += both(s => L(`M${n(200 + s * m.legX.hip)} ${n(m.hipY)}L${n(200 + s * m.legX.knee)} ${n(m.kneeY)}L${n(200 + s * (m.legX.ankle + d.hem * .15 * u))} ${n(end)}`, ln, 1.2, 'opacity=".8"'));
      else if ((d.len || 1) > .8) inn += both(s => L(`M${n(200 + s * (m.legX.knee - 14 * u))} ${n(m.kneeY - 5 * u)}q${n(s * 12 * u)} ${n(7 * u)} ${n(s * 24 * u)} ${n(2 * u)}M${n(200 + s * (m.legX.ankle - 10 * u))} ${n(end - 24 * u)}q${n(s * 10 * u)} ${n(7 * u)} ${n(s * 22 * u)} ${n(1 * u)}`, ln, 1.2, 'opacity=".55"'));
      if (has('plain')) inn += L(`M200 ${n(t + 12 * u)}V${n(m.crotchY + 6 * u)}`, ln, 1.1, 'opacity=".6"');
      if (has('tuck')) inn += both(s => [15, 24].map(k => L(`M${X(s, k * u)} ${n(t + 12 * u)}l${n(s * 2 * u)} ${n(30 * u)}`, ln, 1.4)).join(''));
      if (has('fatigue')) inn += both(s => F(`M${X(s, 15 * u)} ${n(t + 13 * u)}H${X(s, m.hip + 40)}V${n(m.hipY + 26 * u)}H${X(s, 21 * u)}Q${X(s, 15 * u)} ${n(m.hipY + 26 * u)} ${X(s, 15 * u)} ${n(m.hipY + 18 * u)}Z`, tone(hex, -.05), ln) + L(`M${X(s, 18 * u)} ${n(t + 16 * u)}V${n(m.hipY + 17 * u)}q0 ${n(6 * u)} ${n(s * 5 * u)} ${n(6 * u)}H${X(s, m.hip + 40)}`, ln, .9, 'stroke-dasharray="3 2"') + L(`M${X(s, 15 * u)} ${n(t + 20 * u)}H${X(s, m.hip + 40)}`, ln, 1));
      if (has('officer')) inn += both(s => L(`M${X(s, w - 20 * u)} ${n(t + 14 * u)}L${X(s, m.hip + 1 * u)} ${n(m.hipY + 8 * u)}`, tone(hex, -.4), 2 * u) + L(`M${X(s, m.legX.hip)} ${n(m.hipY)}L${X(s, m.legX.knee)} ${n(m.kneeY)}V${n(end)}`, ln, 1, 'opacity=".45"')) + F(`M${X(-1, 15 * u)} ${n(m.hipY - 20 * u)}h${n(-19 * u)}v${n(8 * u)}h${n(19 * u)}Z`, tone(hex, -.12), ln);
      if (has('doubleknee')) inn += both(s => F(`M${X(s, 2 * u)} ${n(lerp(m.crotchY, m.kneeY, .42))}H${X(s, kx + kw + 30 * u)}V${n(lerp(m.kneeY, m.ankleY, .36))}H${X(s, 2 * u)}Z`, tone(hex, -.05), ln) + L(`M${X(s, 2 * u)} ${n(lerp(m.crotchY, m.kneeY, .42) + 4 * u)}H${X(s, kx + kw + 30 * u)}M${X(s, 2 * u)} ${n(lerp(m.kneeY, m.ankleY, .36) - 4 * u)}H${X(s, kx + kw + 30 * u)}`, d.stitch || ln, .9, 'stroke-dasharray="3 2"') + [-.55, .55].map(k => `<circle cx="${X(s, kx + kw * k)}" cy="${n(lerp(m.crotchY, m.kneeY, .42) + 8 * u)}" r="${n(1.7 * u)}" fill="#c78d4a"/>`).join(''));
      if (has('loop')) inn += L(`M${X(1, m.hip * .62)} ${n(m.crotchY + 4 * u)}Q${X(1, m.hip * .86)} ${n(m.crotchY + 24 * u)} ${X(1, m.hip + 14 * u)} ${n(m.crotchY - 2 * u)}`, tone(hex, -.32), 5.5 * u) + L(`M${X(1, m.hip * .62)} ${n(m.crotchY + 4 * u)}Q${X(1, m.hip * .86)} ${n(m.crotchY + 24 * u)} ${X(1, m.hip + 14 * u)} ${n(m.crotchY - 2 * u)}`, tone(hex, .08), 3.6 * u);
      if (has('sideline')) { const f = lum(hex) > .8 ? '#27345a' : '#f3f1ea', at = k => both(s => { const q = side(edge.map(p => [p[0] - k * u, p[1]]), s); return L(`M${pt(q[0])}${curve(q)}`, f, 2.8 * u); }); inn += at(5) + at(11); }
      if (has('curveseam')) inn += both(s => { const q = [[m.hip * .62, t + 34 * u], [m.legX.hip + 9 * u, m.crotchY + 20 * u], [kx + 3 * u, m.kneeY - 12 * u], [m.legX.ankle + 5 * u + (d.curve || 0) * .3 * u, end]]; const z = side(q, s); return L(`M${pt(z[0])}${curve(z)}`, st, 1.4) + L(`M${X(s, kx + 5 * u)} ${n(m.kneeY - 14 * u)}h${n(s * (kw + 20 * u))}M${X(s, kx + 5 * u)} ${n(m.kneeY + 10 * u)}h${n(s * (kw + 20 * u))}`, st, 1.1); });
      if (d.sheen) inn += both(s => L(`M${X(s, m.legX.hip + 6 * u)} ${n(m.hipY + 12 * u)}Q${X(s, kx + kw * .5)} ${n(lerp(m.crotchY, m.kneeY, .6))} ${X(s, kx + kw * .3)} ${n(m.kneeY - 12 * u)}M${X(s, kx + kw * .3)} ${n(m.kneeY + 30 * u)}V${n(end - 44 * u)}`, '#fff', 8 * u, 'opacity=".17"'));
      if (has('para')) inn += both(s => { const a = m.legX.ankle, ey = end - 15 * u; // 무릎 다트 + 밑단 스트링
        return [-10, 0, 10].map(k => L(`M${X(s, kx + kw + 24 * u)} ${n(m.kneeY + k * u)}Q${X(s, kx + kw * .4)} ${n(m.kneeY + (k + 3) * u)} ${X(s, kx + 2 * u)} ${n(m.kneeY + k * 1.5 * u)}`, ln, 1.2, 'opacity=".8"')).join('') + L(`M${X(s, 0)} ${n(ey)}H${X(s, 190)}`, ln, 1.3) + [-14, -7, 0, 7, 14, 21].map(k => L(`M${X(s, a + k * u)} ${n(ey)}q${n(s * 2 * u)} ${n(-9 * u)} ${n(s * k * .3 * u)} ${n(-19 * u)}`, ln, 1.1, 'opacity=".7"')).join('') + L(`M${X(s, a + 12 * u)} ${n(ey + 3 * u)}q${n(s * 6 * u)} ${n(6 * u)} ${n(s * 1 * u)} ${n(17 * u)}`, '#26262a', 2.2 * u) + `<circle cx="${X(s, a + 12 * u)}" cy="${n(ey + 3 * u)}" r="${n(3.2 * u)}" fill="#26262a"/>`; });
      if (d.cargo) inn += both(s => F(`M${n(200 + s * (m.legX.knee + 1 * u))} ${n(m.kneeY - 66 * u)}h${n(s * 60 * u)}v${n(50 * u)}h${n(-s * 60 * u)}Z`, tone(hex, -.07), ln) + F(`M${n(200 + s * (m.legX.knee - 1 * u))} ${n(m.kneeY - 68 * u)}h${n(s * 60 * u)}v${n(15 * u)}h${n(-s * 60 * u)}Z`, tone(hex, -.14), ln) + `<circle cx="${n(200 + s * (m.legX.knee + 14 * u))}" cy="${n(m.kneeY - 60 * u)}" r="${n(2 * u)}" fill="${tone(hex, -.45)}"/>`);
      if (d.jean) inn += L(`M0 ${n(end - 5 * u)}H400`, st, 1.1, 'stroke-dasharray="3 2"');
      if (d.cuff) inn += `<rect x="0" y="${n(end - 14 * u)}" width="400" height="30" fill="${tone(hex, -.15)}"/>`;
    }
    inn += band;
    if (has('officer')) inn += F(`M${n(200 - 9 * u)} ${n(t - 1)}H${n(200 + 24 * u)}L${n(200 + 29 * u)} ${n(t + 6 * u)}L${n(200 + 24 * u)} ${n(t + 13 * u)}H${n(200 - 9 * u)}Z`, tone(hex, .04), ln) + `<circle cx="${n(200 + 20 * u)}" cy="${n(t + 6 * u)}" r="${n(2.2 * u)}" fill="${tone(hex, -.5)}"/>`;
    if (has('ewaist')) for (let k = -9; k <= 9; k++) inn += L(`M${n(200 + k * w / 9)} ${n(t + 1)}v${n(15 * u)}`, ln, 1, 'opacity=".6"');
    if (d.draw) inn += both(s => L(`M200 ${n(t + 8 * u)}q${n(s * 7 * u)} ${n(10 * u)} ${n(s * 5 * u)} ${n(26 * u)}`, '#f2efe8', 2));
    if (['chino', 'widechino', 'fatigue', 'cord', 'widecord', 'work', 'mini'].includes(it.id)) inn += `<circle cx="200" cy="${n(t + 6 * u)}" r="${n(2.4 * u)}" fill="${tone(hex, -.45)}"/>`;
    if (d.jean) inn += `<circle cx="200" cy="${n(t + 6 * u)}" r="${n(3 * u)}" fill="#cfa869"/>`;
    return { defs: c.defs, main: piece(path, c, hex, inn) + (has('wrapskirt') ? wrapTie(m, hex, 200 + w * .5, t + 6 * u) : '') };
  }
  const balloonFolds = (t, end, w, ew, hex, u) => [-.8, -.55, -.3, -.05, .2, .45, .7].map((k, j) => L(`M${n(200 + k * w)} ${n(t + 12 * u)}Q${n(200 + k * ew * 1.05)} ${n(lerp(t, end, .5))} ${n(200 + k * ew * .96)} ${n(lerp(t, end, j % 2 ? .74 : .6))}M${n(200 + k * ew * .84)} ${n(end + 6)}q${n(k * 8 * u)} ${n(-12 * u)} ${n(k * 6 * u)} ${n(-22 * u)}`, lineOf(hex), 1.2, 'opacity=".65"')).join('');
  // 튤: 비치는 겹이 층층이 겹친다
  const tulle = (t, end, w, ew, hex, u) => [[.74, .14], [.87, .1]].map(([k, o]) => { const y = lerp(t, end, k); return F(`M0 0H400V${n(y)}Q200 ${n(y + 15 * u)} 0 ${n(y)}Z`, lum(hex) < .4 ? '#000' : tone(hex, -.4)).replace('/>', ` opacity="${o}"/>`) + L(`M0 ${n(y)}Q200 ${n(y + 15 * u)} 400 ${n(y)}`, lineOf(hex), 1, 'opacity=".7"'); }).join('') + Array.from({ length: 17 }, (_, j) => (j - 8) / 8).map((k, j) => L(`M${n(200 + k * w)} ${n(t + 12 * u)}Q${n(200 + k * lerp(w, ew, .5))} ${n(lerp(t, end, .5))} ${n(200 + k * ew)} ${n(end + 12)}`, j % 2 ? '#fff' : lineOf(hex), 1.1, `opacity="${j % 2 ? .28 : .42}"`)).join('');
  const trimEdge = (m, hex, y, u) => { const f = lum(hex) < .4 ? '#f1ece0' : '#26262a'; return L(`M0 ${n(y - 6 * u)}Q200 ${n(y + 7 * u)} 400 ${n(y - 6 * u)}`, f, 3.6 * u, `stroke-dasharray="${n(3 * u)} ${n(1.6 * u)}" style="stroke-linecap:butt"`); }; // 트위드 가장자리 장식

  // 점프수트의 바지 부분은 하의 그림을 그대로 쓴다
  const jumpLegs = it => ({ id: 'jump', d: { k: it.d.pants[0], hem: it.d.pants[1], len: it.d.len, jean: it.d.jean, draw: 0 } });
  function dress(m, it, hex) {
    const d = it.d, u = m.u, e = d.e * u, c = fabric(it, hex), ln = lineOf(hex), has = k => hasX(it, k), end = d.pants ? m.waistY + 7 * u : lerp(m.crotchY, m.ankleY, d.len), hem = d.pants ? 2 : 13 * u;
    const cami = d.neck === 'cami', [nk, dep, v] = neckline(m, d.neck), X = (s, k) => n(200 + s * k);
    const sd = sides(m, end, e, d.e > 6 ? .4 : .15, !d.sl || cami, d.flare || 0, d.waist ? m.waistY : m.hipY), path = cami ? camiShape(m, sd, hem) : shell(nk, sd, hem, neckCut(nk, dep, v));
    let inn = '', trim = cami || d.layer ? '' : neckTrim(m, it, hex), under = '', slv;
    if (d.placket) { inn += L(`M200 ${n(m.neckY)}V${n(end + 12)}`, ln, 1.1); const ys = []; for (let y = m.neckY + 28 * u; y < end; y += 34 * u) ys.push(y); inn += buttons(ys, 200, lum(hex) < .3 ? '#cfcfd4' : tone(hex, -.35)); }
    if (d.seam) inn += L(`M0 ${n(m.waistY)}Q200 ${n(m.waistY + 7 * u)} 400 ${n(m.waistY)}`, ln, 1.4);
    if (has('tier')) inn += tiers((d.len < .4 ? [.36] : [.02, .36, .68]).map(k => lerp(m.waistY + 12 * u, end, d.len < .4 ? k + .1 : k)), hex, u);
    else if (d.flare > 15) inn += [-.7, -.35, .35, .7].map(i => L(`M${n(200 + i * m.waist * .8)} ${n(m.waistY + 12 * u)}L${n(200 + i * (m.hip + d.flare * u))} ${n(end + 10)}`, ln, 1.2, 'opacity=".5"')).join('');
    if (has('pleat')) inn += skirtLines(m, m.waistY + 8 * u, end, m.waist, m.hip + d.flare * u, hex, 7);
    if (has('wrap')) inn += wrapFront(m, hex, nk[1] + dep, end);
    if (has('dart')) inn += both(s => L(`M${X(s, m.chest * .5)} ${n(m.armY + 6 * u)}Q${X(s, m.waist * .42)} ${n(m.waistY)} ${X(s, m.hip * .5)} ${n(m.hipY + 10 * u)}`, ln, 1.1, 'opacity=".6"'));
    if (d.sheen) inn += F(`M${n(200 - m.waist * .5)} ${n(m.armY)}Q${n(200 - m.waist * .55)} ${n(m.waistY)} ${n(200 - m.hip * .55)} ${n(end + 12)}h${n(18 * u)}Q${n(200 - m.waist * .3)} ${n(m.waistY)} ${n(200 - m.waist * .26)} ${n(m.armY)}Z`, lum(hex) < .4 ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.24)');
    if (has('trim')) { inn += trimEdge(m, hex, end, u) + both(s => [m.armY + 4 * u, m.hipY - 14 * u].map((y, j) => F(`M${X(s, (12 + j * 6) * u)} ${n(y)}h${n(s * 30 * u)}v${n(9 * u)}h${n(-s * 30 * u)}Z`, tone(hex, -.05), ln) + `<circle cx="${X(s, (27 + j * 6) * u)}" cy="${n(y + 5 * u)}" r="${n(2.6 * u)}" fill="#cda85a"/>`).join('')) + buttons([0, 1, 2, 3].map(j => m.neckY + (24 + j * 24) * u), 200, '#cda85a');
      trim = L(`M${n(200 - nk[0])} ${n(nk[1])}Q200 ${n(nk[1] + dep * 2)} ${n(200 + nk[0])} ${n(nk[1])}`, lum(hex) < .4 ? '#f1ece0' : '#26262a', 4 * u, `stroke-dasharray="${n(3 * u)} ${n(1.6 * u)}" style="stroke-linecap:butt"`); }
    if (d.belt) inn += `<rect x="0" y="${n(m.waistY - 6 * u)}" width="400" height="${n(12 * u)}" fill="${tone(hex, -.16)}" stroke="${ln}"/><rect x="${n(200 - 8 * u)}" y="${n(m.waistY - 8 * u)}" width="${n(16 * u)}" height="${n(16 * u)}" rx="2" fill="none" stroke="${tone(hex, -.5)}" stroke-width="2.4"/>`;
    if (d.layer) { // 안에 받쳐 입은 흰 티셔츠
      const W = '#f8f7f3', wc = { fill: W, defs: '' }, s0 = sides(m, m.waistY + 16 * u, 5 * u, .3, false), [k0, d0] = neckline(m, 'crew');
      under = piece(shell(k0, s0, 5 * u, neckCut(k0, d0)), wc, W) + L(`M${n(200 - k0[0])} ${n(k0[1])}Q200 ${n(k0[1] + d0 * 2)} ${n(200 + k0[0])} ${n(k0[1])}`, '#dedbd2', 5 * u); slv = sleeves(m, { d: { sl: d.sl } }, W, wc, 5 * u, s0);
    } else slv = sleeves(m, it, hex, c, e, sd);
    let main = piece(path, c, hex, inn);
    if (d.bib) { const st = d.jean ? '#d59b55' : ln, y = m.armY - 8 * u, w = m.chest * .52, side_ = m.wAt(m.waistY) + 4 * u, z = m.waistY - 14 * u; // 멜빵바지 가슴판
      main = both(s => L(`M${X(s, w - 5 * u)} ${n(y + 6 * u)}L${X(s, m.nk + 17 * u)} ${n(m.neckY + 1 * u)}`, ln, 11 * u, 'style="stroke-linecap:butt"') + L(`M${X(s, w - 5 * u)} ${n(y + 6 * u)}L${X(s, m.nk + 17 * u)} ${n(m.neckY + 1 * u)}`, hex, 9 * u, 'style="stroke-linecap:butt"'))
        + piece(`M${X(1, w)} ${n(y)}Q${X(1, w + 3 * u)} ${n(z - 6 * u)} ${X(1, side_)} ${n(z)}V${n(end)}H${X(-1, side_)}V${n(z)}Q${X(-1, w + 3 * u)} ${n(z - 6 * u)} ${X(-1, w)} ${n(y)}Z`, c, hex, L(`M0 ${n(y + 5 * u)}H400`, st, 1.1, 'stroke-dasharray="3 2"') + F(`M${n(200 - 21 * u)} ${n(y + 15 * u)}h${n(42 * u)}v${n(28 * u)}l${n(-21 * u)} ${n(7 * u)}l${n(-21 * u)} ${n(-7 * u)}Z`, tone(hex, -.05), st))
        + both(s => `<rect x="${n(200 + s * (w - 5 * u) - 5 * u)}" y="${n(y + 1 * u)}" width="${n(10 * u)}" height="${n(9 * u)}" rx="2" fill="none" stroke="#cda85a" stroke-width="${n(2.2 * u)}"/>`); }
    let defs = c.defs; if (d.pants) { const b = bottom(m, jumpLegs(it), hex); main = b.main + main; defs += b.defs; }
    if (cami) trim += camiStraps(m, it, hex); if (has('wrap')) trim += wrapTie(m, hex);
    if (!d.sl && !cami && !d.bib) trim += both(s => L(`M${pt(side([sd[0]], s)[0])}${curve(side(sd.slice(0, 3), s))}`, tone(hex, -.14), 2.4 * u));
    return { defs, main: under + main, trim, sleeves: slv };
  }

  const FUR = '#e9dcc3';
  function furry(d, u, hex = FUR) { const id = 'f' + (++uid); // 양털·퍼
    return `<pattern id="${id}" width="${n(9 * u)}" height="${n(9 * u)}" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${hex}"/><path d="M1 3q2-3 4 0t3 1M3 7q2-2 4 0" fill="none" stroke="${tone(hex, -.24)}" stroke-width="1.1"/></pattern>` + piece(d, { fill: `url(#${id})` }, hex); }

  function fabric(it, hex) { // 겉감: 기본 원단 + 퀼팅·스웨이드·트위드
    const has = k => (it.d.x || []).includes(k), ln = lineOf(hex);
    let c = cloth(it, hex);
    if (has('diamond')) { const id = 'q' + (++uid); c = { fill: `url(#${id})`, defs: `<pattern id="${id}" width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="17" height="17" fill="${hex}"/><path d="M0 0H17M0 0V17" stroke="${ln}" stroke-width="1.7"/><path d="M2 2.4H16" stroke="#fff" stroke-width="1.4" opacity=".16"/></pattern>` }; }
    if (has('suede')) { const id = 'q' + (++uid); c = { fill: `url(#${id})`, defs: `<pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="${hex}"/><path d="M2 3l1.6 .8M8 2l1 1.2M5 8l1.7-.4M11 10l-1 1.2M1 11l1.2 .4" stroke="${tone(hex, -.2)}" stroke-width="1"/></pattern>` }; }
    if (has('tweed')) { const id = 'q' + (++uid); c = { fill: `url(#${id})`, defs: `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${hex}"/><path d="M0 1.5H4M4 5.5H8M2 0V4M6 4V8" stroke="${tone(hex, lum(hex) < .4 ? .35 : -.28)}" stroke-width="1.2"/><path d="M5 2h1.6M1 6.5h1.6" stroke="#d58d97" stroke-width="1.1"/></pattern>` }; }
    return c;
  }
  function outerShape(m, it) {
    const d = it.d, u = m.u, e = d.e * u;
    const end = d.long ? lerp(m.crotchY, m.ankleY, d.long) : hemOf(m, d.len), ny = m.neckY - 9 * u, fy = m.neckY + 15 * u, gN = m.nk + 3 * u;
    const gather = d.hem === 'rib' || d.hem === 'elastic', rH = d.hem === 'rib' ? 17 * u : 0, bodyEnd = end - rH, ribW = m.wAt(end) + (d.hem === 'rib' ? 5 : 8) * u;
    let sd = sides(m, bodyEnd, e, d.box === undefined ? .7 : d.box, !!d.novs, d.flare || 0, m.waistY);
    if (gather) { const l = sd[sd.length - 1]; l[0] = Math.max(l[0], m.chest + e) + 1 * u; l[1] = bodyEnd - 13 * u; sd.push([lerp(l[0], ribW, .7), bodyEnd - 2 * u]); sd.push([ribW, bodyEnd]); }
    const q = d.quilt; let seams = [];
    if (q) { const y0 = m.shY + 26 * u, k = Math.max(2, Math.round((bodyEnd - y0) / (q.h * u))), h = (bodyEnd - y0) / k; for (let i = 0; i < k; i++) seams.push(y0 + h * i);
      const wide = y => { let i = 1; while (i < sd.length - 1 && sd[i][1] < y) i++; const a = sd[i - 1], b = sd[i]; return lerp(a[0], b[0], Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1] || 1)))); };
      const keep = d.novs ? sd.slice(0, 3) : sd.slice(0, 2), np = keep.slice(); for (const y of [...seams.map(v => [v, 0]), ...seams.map(v => [v + h / 2, q.puff * u]), [bodyEnd, 0]].sort((a, b) => a[0] - b[0])) if (y[0] > keep[keep.length - 1][1] + 4 * u) np.push([wide(y[0]) + y[1], y[0]]); sd = np; }
    return { end, ny, fy, gN, gather, rH, bodyEnd, ribW, sd, seams, q };
  }
  /* 아우터 옵션
     front  zip | btn | snap | db(더블) | toggle | asym(라이더 사선 지퍼) | fly(숨김 단추)
     col    rib shirt notch peak shawl bal moto crew v hood stand shear cord
     x      옷마다 고유한 디테일 목록 */
  // 아우터가 가리는 범위: 안에 입은 옷은 이 밖으로 그려지지 않는다.
  // 목 언저리(칼라·후드) + 아우터 윤곽 + 밑단 아래(천천히 퍼지며 드러남)
  const coverIn = (paths, g) => { if (!g || !paths) return g || ''; const id = 'o' + (++uid); return `<clipPath id="${id}">${paths.map(q => `<path d="${q}"/>`).join('')}</clipPath><g clip-path="url(#${id})">${g}</g>`; };
  // 치맛단이 아우터 밑단보다 아주 조금만 길면 실처럼 비치므로 아우터 안으로 넣는다
  function innerCover(m, O, o) {
    if (!O.cover) return null; const tp = o.top && BY[o.top.id].d, hood = tp && [tp.neck, tp.col].includes('hood'), nw = m.nk + 9 * m.u; // 후드가 아니면 목둘레만 보인다
    const C = Object.assign(O.cover.slice(), { end: O.cover.end }); if (!hood) C[0] = `M${n(200 - nw)} 0H${n(200 + nw)}V${n(m.neckY + 14 * m.u)}H${n(200 - nw)}Z`; else if (O.cover.far) C.push(`M0 0H${n(200 - m.nk * .5)}V${n(m.neckY + 46 * m.u)}H0Z`); // 옆에서 등 뒤로 늘어진 후드
    const w = o.dress || o.bottom, d = w && BY[w.id].d, u = m.u, end = O.cover.end;
    if (!d || d.pants || !(o.dress || d.skirt)) return C;
    const z = lerp(m.crotchY, m.ankleY + (o.dress ? 0 : 10 * u), d.len || 1) + 12 * u;
    return z > end - 2 * u && z < end + 22 * u ? C.filter((_, i) => i !== 2) : C;
  }
  // 막힌 신발 안의 발은 그리지 않는다(밑창 옆으로 살색이 비치지 않게)
  const SHUT = ['sneaker', 'german', 'canvas', 'hightop', 'runner', 'chunky', 'loafer', 'tassel', 'derby', 'oxford', 'monk', 'walker', 'workboot', 'desert', 'padding', 'boat', 'boot', 'heelboot', 'midboots', 'western', 'furboot', 'rainshort', 'rainlong'];
  const inShoe = (g, w, h) => { const t = w && BY[w.id].d.t; if (!g || !t || !SHUT.includes(SHOE[t] || t)) return g; const id = 'o' + (++uid); return `<clipPath id="${id}"><path d="M-60 -20H460V${n(872 - h)}H-60Z"/></clipPath><g clip-path="url(#${id})">${g}</g>`; };
  // 후드티 위에 후드 없는 아우터를 입으면 후드는 아우터 밖으로 나온다(후드 달린 아우터라면 그 후드 안에 겹친다)
  const hoodOut = o => !!(o.top && o.outer && BY[o.top.id].d.neck === 'hood' && BY[o.outer.id].d.col !== 'hood');
  // 꺼낸 후드 안쪽(목둘레)에는 아우터 깃이 아니라 목과 후드티가 보인다
  const hoodIn = (m, g) => coverIn([`M${n(200 - m.nk - 6 * m.u)} ${n(m.chinY - 4 * m.u)}H${n(200 + m.nk + 6 * m.u)}Q${n(200 + m.nk + 8 * m.u)} ${n(m.neckY + 14 * m.u)} 200 ${n(m.neckY + 34 * m.u)}Q${n(200 - m.nk - 8 * m.u)} ${n(m.neckY + 14 * m.u)} ${n(200 - m.nk - 6 * m.u)} ${n(m.chinY - 4 * m.u)}Z`], g);
  const strapped = o => !!(o.bag && ['cross', ...PACK, ...CROSS].includes(BY[o.bag.id].d.t)); // 배낭·크로스백 끈은 후드 밑으로 지나간다
  function coverFront(m, sd, end, novs) {
    const u = m.u, R = side(sd, 1), G = side(sd, -1).reverse(), z = sd[sd.length - 1][0], nw = m.nk + 45 * u, body = y => y < m.crotchY ? m.wAt(y) : (([x, w]) => x + w)(m.legAt(Math.min(y, m.ankleY))), below = [];
    for (let y = end - 2 * u; y < 900; y += 12 * u) below.push([Math.max(z + (y - end) * (end > m.crotchY ? .36 : 1), body(y) + 5 * u), y]);
    const line = ps => `M${side(ps, 1).map(pt).join('L')}L${side(ps, -1).reverse().map(pt).join('L')}Z`;
    return Object.assign([`M${n(200 - nw)} 0H${n(200 + nw)}V${n(m.neckY + 14 * u)}H${n(200 - nw)}Z`, `M200 ${n(m.neckY - 10 * u)}L${pt(R[0])}${curve(R)}L${n(200 + z)} ${n(end)}H${n(200 - z)}L${pt(G[0])}${curve(G)}Z`, line(below), ...(novs ? [`M0 ${n(m.shY - 1 * u)}H400V${n(m.armY + 6 * u)}H0Z`] : [])], { end });
  }
  function outer(m, it, hex, open) {
    if (it.d.pull) open = false; // 머리로 입는 아노락은 열 수 없다
    const d = it.d, u = m.u, e = d.e * u, ln = lineOf(hex), has = k => (d.x || []).includes(k), X = (s, v) => n(200 + s * v);
    const c = fabric(it, hex);
    const { end, ny, fy, gN, gather, rH, bodyEnd, ribW, sd, seams, q } = outerShape(m, it);

    const lapel = ['notch', 'peak', 'shawl', 'moto'].includes(d.col), vee = lapel || d.col === 'v';
    const brk = lapel || vee ? lerp(m.armY, m.waistY, d.brk === undefined ? .6 : d.brk) : fy;
    const db = d.front === 'db', asym = d.front === 'asym', ov = db ? 24 * u : 0;
    // 앞여밈 가장자리: [위, 아래]
    const edge = s => open ? [(vee ? 14 : 15) * u, (d.long ? 30 : 24) * u] : asym ? [-s * 12 * u, -s * 27 * u] : db && s > 0 ? [-ov, -ov] : [0, 0];
    const lining = d.lining || tone(hex, -.42);
    const back = F(shell([gN, ny], sd, 4 * u, `Q200 ${n(ny - 8 * u)} ${pt([200 + gN, ny])}Z`), lining) + hoodBack();

    function hoodBack() {
      if (d.col !== 'hood') return '';
      const w = m.nk + 27 * u, top = m.chinY - 30 * u, P = k => `M${n(200 - w - k)} ${n(m.neckY + 13 * u)}C${n(200 - w - 7 * u - k)} ${n(top - k)} ${n(200 + w + 7 * u + k)} ${n(top - k)} ${n(200 + w + k)} ${n(m.neckY + 13 * u)}Z`;
      return (has('fur') ? furry(P(12 * u), u, '#cdb48c') : '') + F(P(0), tone(hex, -.2), ln);
    }
    const roundFront = (s, g) => `Q${X(s, m.nk * .92)} ${n(fy)} ${pt([200 + s * gN, ny])}Z`;

    function panel(s) {
      const [g0, g1] = edge(s), S = side(sd, s), B = [200 + s * g0, brk], botY = bodyEnd + (gather ? 0 : 3 * u), P = v => 200 + s * v;
      const path = `M${pt([P(gN), ny])}L${pt(S[0])}${curve(S)}L${pt([P(g1), botY])}L${pt(B)}` + (vee ? `Q${n(P(d.col === 'v' ? Math.max(g0, m.nk * .75) : gN * .55 + g0 * .4))} ${n(lerp(ny, brk, .5))} ${pt([P(gN), ny])}Z` : roundFront(s, g0));
      const ex = y => lerp(g0, g1, (y - brk) / (end - brk)), line = (a, b, col, w, x) => L(`M${pt([P(a[0]), a[1]])}L${pt([P(b[0]), b[1]])}`, col, w, x);
      const box = (x, y, w, h, fill = tone(hex, -.05), st = ln) => F(`M${X(s, x)} ${n(y)}h${n(s * w)}v${n(h)}h${n(-s * w)}Z`, fill, st), btnC = d.btnc || (lum(hex) < .3 ? '#85878f' : tone(hex, -.5));
      const dot = (x, y, r = 2.6, col = btnC) => `<circle cx="${X(s, x)}" cy="${n(y)}" r="${n(r * u)}" fill="${col}" stroke="rgba(0,0,0,.35)" stroke-width=".7"/>`;
      let i = '', t = '';
      // 원단 표면
      if (q) for (const y of seams) i += L(`M200 ${n(y + 3 * u)}Q${X(s, m.chest * .5)} ${n(y + 5 * u)} ${X(s, m.hip + 90 * u)} ${n(y - 3 * u)}`, ln, 1.6) + L(`M200 ${n(y + 8 * u)}Q${X(s, m.chest * .5)} ${n(y + 10 * u)} ${X(s, m.hip + 90 * u)} ${n(y + 2 * u)}`, '#fff', 3.4 * u, 'opacity=".16"');
      if (d.sheen) i += L(`M${X(s, m.chest * .72)} ${n(m.armY)}Q${X(s, m.chest * .8)} ${n(m.waistY - 20 * u)} ${X(s, m.waist * .72)} ${n(m.waistY)}`, '#fff', 7 * u, `opacity="${d.sheen}"`);
      if (gather) for (const k of [.3, .5, .72, .9]) i += L(`M${X(s, ribW * k)} ${n(bodyEnd)}q${n(s * 2 * u)} ${n(-9 * u)} ${n(s * (k * 6 - 1) * u)} ${n(-17 * u)}`, ln, 1.1, 'opacity=".65"');
      if (!q && !gather && !has('diamond')) i += L(`M${X(s, m.wAt(m.waistY) + e * .8)} ${n(m.waistY - 16 * u)}q${n(-s * 14 * u)} ${n(5 * u)} ${n(-s * 20 * u)} ${n(17 * u)}`, ln, 1.1, 'opacity=".45"');
      if (has('block')) i += F(`M150 0H250V${n(m.armY + 14 * u)}L200 ${n(m.armY + 26 * u)}L150 ${n(m.armY + 14 * u)}Z`, '#f3f1ea', '#aaa') + F(`M0 0H400V${n(m.armY + 14 * u)}H0Z`, '#f3f1ea') + L(`M0 ${n(m.armY + 14 * u)}H400`, ln);
      // 주머니
      const lowY = d.long ? m.hipY - 14 * u : lerp(m.waistY, bodyEnd, .3), px = Math.max(g1, 0) + 15 * u;
      if (has('snapflap')) i += F(`M${X(s, m.waist * .5)} ${n(m.waistY + 24 * u)}L${X(s, m.waist * .92)} ${n(m.waistY - 18 * u)}l${n(s * 11 * u)} ${n(8 * u)}L${X(s, m.waist * .5 + 12 * u)} ${n(m.waistY + 33 * u)}Z`, tone(hex, -.07), ln) + dot(m.waist * .71 + 6 * u, m.waistY + 8 * u, 2.4, '#b9b6a6');
      if (has('slant')) i += L(`M${X(s, m.waist * .55)} ${n(lowY + 16 * u)}L${X(s, m.waist * .92)} ${n(lowY - 20 * u)}`, tone(hex, -.35), 6 * u) + L(`M${X(s, m.waist * .55)} ${n(lowY + 16 * u)}L${X(s, m.waist * .92)} ${n(lowY - 20 * u)}`, tone(hex, .06), 3.4 * u);
      if (has('slantzip')) i += L(`M${X(s, m.waist * .5)} ${n(lowY + 9 * u)}L${X(s, m.waist * .9)} ${n(lowY - 24 * u)}`, '#c9ccd1', 3 * u) + L(`M${X(s, m.waist * .5)} ${n(lowY + 9 * u)}l${n(-s * 1 * u)} ${n(8 * u)}`, '#e4e6ea', 2.4 * u);
      if (has('welt')) i += box(px, m.hipY - (d.long ? 22 : 30) * u, 32 * u, 10 * u);
      if (has('bigpatch')) i += F(`M${X(s, px)} ${n(m.hipY - 22 * u)}h${n(s * 40 * u)}v${n(38 * u)}q0 ${n(6 * u)} ${n(-s * 6 * u)} ${n(6 * u)}h${n(-s * 28 * u)}q${n(-s * 6 * u)} 0 ${n(-s * 6 * u)} ${n(-6 * u)}Z`, tone(hex, -.03), ln) + (has('flapon') ? box(px - 1 * u, m.hipY - 24 * u, 42 * u, 13 * u) : L(`M${X(s, px)} ${n(m.hipY - 14 * u)}h${n(s * 40 * u)}`, ln, 1));
      if (has('workzip')) { const st = d.stitch || (lum(hex) < .3 ? tone(hex, .3) : tone(hex, -.34)), y = m.armY - 4 * u, dbl = q => L(q, st, 1, 'stroke-dasharray="3 2"'); // 가슴 지퍼 주머니 + 사선 손주머니 + 어깨 절개
        i += L(`M0 ${n(m.shY + 24 * u)}H400`, ln, 1.2) + dbl(`M0 ${n(m.shY + 27 * u)}H400`) + dbl(`M0 ${n(end - 8 * u)}H400`) + L(`M0 ${n(end - 11 * u)}H400`, ln, 1);
        if (s > 0) i += F(`M${X(s, g0 + 11 * u)} ${n(y)}h${n(32 * u)}v${n(30 * u)}h${n(-32 * u)}Z`, tone(hex, -.03), ln) + L(`M${X(s, g0 + 14 * u)} ${n(y + 5 * u)}h${n(26 * u)}`, '#c9a35c', 2.4 * u) + L(`M${X(s, g0 + 15 * u)} ${n(y + 5 * u)}v${n(7 * u)}`, '#c9a35c', 2 * u);
        const a = [m.waist * .5, end - 14 * u], b = [m.waist * .84, m.waistY - 24 * u]; i += L(`M${X(s, a[0])} ${n(a[1])}L${X(s, b[0])} ${n(b[1])}`, tone(hex, -.36), 5 * u) + dbl(`M${X(s, a[0] - 6 * u)} ${n(a[1] - 2 * u)}L${X(s, b[0] - 6 * u)} ${n(b[1] - 3 * u)}`); }
      if (has('n3b')) { const y = m.armY - 4 * u, z = m.hipY - 30 * u, k = Math.max(g1, 0) + 17 * u; // 사선 손주머니 + 덮개 단추 아래주머니
        i += F(`M${X(s, k + 6 * u)} ${n(y + 34 * u)}L${X(s, k + 26 * u)} ${n(y + 6 * u)}l${n(s * 9 * u)} ${n(6 * u)}L${X(s, k + 15 * u)} ${n(y + 41 * u)}Z`, tone(hex, -.1), ln) + box(k, z, 38 * u, 42 * u, tone(hex, -.03)) + box(k - 1 * u, z - 2 * u, 40 * u, 15 * u, tone(hex, -.1)) + dot(k + 9 * u, z + 8 * u, 2.6, '#26262a') + dot(k + 29 * u, z + 8 * u, 2.6, '#26262a') + L(`M0 ${n(m.waistY + 2 * u)}H400`, ln, 1.2, 'opacity=".7"'); }
      if (has('workpatch')) { i += F(`M${X(s, px - 2 * u)} ${n(lowY - 12 * u)}h${n(s * 36 * u)}v${n(34 * u)}q0 ${n(6 * u)} ${n(-s * 6 * u)} ${n(6 * u)}h${n(-s * 24 * u)}q${n(-s * 6 * u)} 0 ${n(-s * 6 * u)} ${n(-6 * u)}Z`, tone(hex, -.03), ln); if (s > 0) i += F(`M${X(s, 16 * u)} ${n(m.armY)}h${n(27 * u)}v${n(26 * u)}q0 ${n(5 * u)} ${n(-5 * u)} ${n(5 * u)}h${n(-17 * u)}q${n(-5 * u)} 0 ${n(-5 * u)} ${n(-5 * u)}Z`, tone(hex, -.03), ln); }
      if (has('fourpocket')) for (const [y, w, h] of [[m.armY - 2 * u, 27, 28], [m.hipY - 32 * u, 36, 40]]) i += box(Math.max(g1, 0) + 13 * u, y, w * u, h * u, tone(hex, -.02)) + F(`M${X(s, Math.max(g1, 0) + 12 * u)} ${n(y - 1 * u)}h${n(s * (w + 2) * u)}v${n(8 * u)}l${n(-s * (w / 2 + 1) * u)} ${n(6 * u)}l${n(-s * (w / 2 + 1) * u)} ${n(-6 * u)}Z`, tone(hex, -.1), ln);
      if (has('tweedpocket')) for (const y of [m.armY + 8 * u, m.hipY - 34 * u]) i += box(14 * u, y, 28 * u, 26 * u, 'none') + box(14 * u, y, 28 * u, 5 * u, d.trim || '#26262a') + dot(28 * u, y + 9 * u, 2.4, '#d2ab5c');
      if (has('trucker')) { const st = d.stitch || tone(hex, -.35), y = m.armY - 4 * u; // 트러커: 요크, V 절개, 가슴 플랩 포켓
        i += L(`M200 ${n(y)}H${X(s, m.sh + 20)}M200 ${n(y + 3 * u)}H${X(s, m.sh + 20)}`, st, 1) + F(`M${X(s, 14 * u + g0)} ${n(y + 1 * u)}h${n(s * 28 * u)}v${n(11 * u)}l${n(-s * 14 * u)} ${n(7 * u)}l${n(-s * 14 * u)} ${n(-7 * u)}Z`, tone(hex, -.05), st) + dot(28 * u + g0, y + 13 * u, 2.2, '#c78d4a')
          + L(`M${X(s, 17 * u + g0)} ${n(y + 14 * u)}L${X(s, 10 * u + g1)} ${n(end)}M${X(s, 40 * u + g0)} ${n(y + 13 * u)}L${X(s, 19 * u + g1)} ${n(end)}`, st, 1.1) + box(0, end - 11 * u, 200, 20 * u, tone(hex, -.05), st) + L(`M${X(s, m.waist * .82)} ${n(m.waistY + 16 * u)}l${n(s * 4 * u)} ${n(-22 * u)}`, st, 1.2); }
      if (has('dpocket') && s > 0) i += F(`M${X(s, 14 * u + g1)} ${n(m.waistY - 2 * u)}q${n(18 * u)} ${n(-9 * u)} ${n(29 * u)} ${n(3 * u)}v${n(14 * u)}h${n(-29 * u)}Z`, tone(hex, .07), ln) + dot(28 * u + g1, m.waistY + 6 * u, 2.2, '#cdd0d5');
      if (has('kanga')) i += F(`M${X(s, g1)} ${n(m.waistY)}h${n(s * 26 * u)}l${n(s * 15 * u)} ${n(28 * u)}V${n(bodyEnd - 1)}H${X(s, g1)}Z`, tone(hex, -.05), ln);
      if (has('chestzip') && s > 0) i += (d.sheen || d.panel === 'none' ? '' : F(`M${X(s, 14 * u + g0)} ${n(m.armY)}h${n(30 * u)}v${n(28 * u)}h${n(-30 * u)}Z`, d.panel || tone(hex, -.22), ln)) + L(`M${X(s, 16 * u + g0)} ${n(m.armY + 5 * u)}h${n(26 * u)}`, '#d9dbdf', 2 * u);
      if (has('yoke')) i += L(`M200 ${n(m.armY - 8 * u)}Q${X(s, m.chest)} ${n(m.armY - 2 * u)} ${X(s, m.sh + 20)} ${n(m.armY - 12 * u)}`, ln, 1.4);
      if (has('gunflap') && s < 0) i += F(`M${X(s, 0)} ${n(ny)}H${X(s, m.sh + 20)}V${n(m.armY)}Q${X(s, m.chest * .7)} ${n(m.armY + 26 * u)} ${X(s, 6 * u)} ${n(m.armY + 14 * u)}Z`, tone(hex, .04), ln);
      if (d.hem === 'shear') i += '';
      if (has('drawhem')) i += L(`M0 ${n(end - 9 * u)}H400`, ln, 1.1);
      if (has('waistcord')) i += L(`M0 ${n(m.waistY + 2 * u)}H400`, ln, 1.3, 'stroke-dasharray="5 3"');
      if (has('logo') && s > 0) i += L(`M${X(s, 22 * u + g0)} ${n(m.armY + 2 * u)}v${n(18 * u)}M${X(s, 22 * u + g0)} ${n(m.armY + 11 * u)}m${n(14 * u)} ${n(-7 * u)}q${n(-14 * u)} ${n(-6 * u)} ${n(-13 * u)} ${n(7 * u)}q${n(1 * u)} ${n(12 * u)} ${n(13 * u)} ${n(6 * u)}`, FUR, 4 * u);
      if (has('handwarm')) i += L(`M${X(s, m.waist * .62)} ${n(m.waistY + 10 * u)}L${X(s, m.waist * .9)} ${n(m.waistY - 30 * u)}`, tone(hex, -.38), 4 * u);
      if (has('chestflap')) i += box(Math.max(g0, 0) + 15 * u, m.armY, 27 * u, 28 * u, tone(hex, -.02)) + F(`M${X(s, Math.max(g0, 0) + 14 * u)} ${n(m.armY - 1 * u)}h${n(s * 29 * u)}v${n(11 * u)}h${n(-s * 29 * u)}Z`, tone(hex, -.12), ln) + dot(Math.max(g0, 0) + 28.5 * u, m.armY + 6 * u, 2);
      if (has('knitpocket')) i += box(px, lerp(m.waistY, bodyEnd, .2), 32 * u, lerp(m.waistY, bodyEnd, .8) - m.waistY, tone(hex, -.03)) + box(px, lerp(m.waistY, bodyEnd, .2), 32 * u, 7 * u, tone(hex, -.12));
      // 여밈
      const zipL = L(`M${pt(B)}L${pt([P(g1), end + 2 * u])}`, tone(hex, -.4), 5.4 * u) + L(`M${pt(B)}L${pt([P(g1), end + 2 * u])}`, d.zipc || '#c4c7cc', 3 * u, 'stroke-dasharray="1.6 1.1" style="stroke-linecap:butt"');
      if (d.front === 'zip' || asym) i += zipL;
      if (has('stormflap')) i += L(`M${pt([P(g0 + 9 * u), brk])}L${pt([P(g1 + 9 * u), bodyEnd])}`, ln, 1.1, 'opacity=".8"');
      if (['btn', 'snap'].includes(d.front) && (!d.trim)) i += L(`M${pt([P(g0 + 11 * u), brk])}L${pt([P(g1 + 11 * u), end])}`, ln, 1, 'opacity=".7"');
      if (has('n3b') && s > 0) i += F(`M${pt([P(g0), brk])}L${pt([P(g0 + 13 * u), brk])}L${pt([P(g1 + 13 * u), end + 9])}L${pt([P(g1), end + 9])}Z`, tone(hex, -.05), ln) + [.1, .34, .58, .82].map(k => { const x = lerp(g0, g1, k) + 6.500 * u, yy = lerp(brk, end, k); return L(`M${X(s, x - 6 * u)} ${n(yy)}h${n(s * 9 * u)}`, '#1f1f22', 2.2 * u) + dot(x + 1 * u, yy, 3.2, '#26262a'); }).join(''); // 바람막이 덮개와 단추 고리
      if (has('snapstorm')) i += box(g0, brk, 10 * u, end + 20 - brk, tone(hex, -.03)) + [.06, .3, .54, .78].map(k => dot(lerp(g0, g1, k) + 5 * u, lerp(brk, end, k) + 8 * u, 2.4, d.zipc || tone(hex, -.45))).join('');
      const N = d.btn || 0, ys = Array.from({ length: N }, (_, k) => lerp(brk + (vee ? 9 : 14) * u, d.last ? lerp(m.waistY, end, d.last) : bodyEnd - 16 * u, N > 1 ? k / (N - 1) : 0));
      if (N && db) ys.forEach(y => { i += dot(open ? ex(y) + 11 * u : s > 0 ? 13 * u : 0, y, 3.4); if (s > 0 && !open) i += dot(-13 * u, y, 3.4); });
      else if (N && d.front !== 'toggle' && (s > 0 || d.front === 'snap' && open)) ys.forEach(y => { i += dot(ex(y) + (open ? 5.5 : 0) * u, y, d.front === 'snap' ? 3 : 2.8, d.front === 'snap' ? '#dcdcd6' : btnC); });
      if (has('trimmed')) { const tc = d.trim || '#26262a'; tp = `M${pt([P(gN), ny])}Q${X(s, m.nk * .92)} ${n(fy)} ${pt(B)}L${pt([P(g1), botY])}L${pt(S[S.length - 1])}`; i += L(tp, tc, 9 * u) + L(tp, hex, 2.4 * u, 'stroke-dasharray="3 3" style="stroke-linecap:butt"'); if (s > 0) ys.forEach(y => { i += dot(ex(y) + (open ? 4 : 0) * u, y, 3.2); }); }
      if (has('bindv')) i += L(`M${pt([P(gN), ny])}Q${n(P(Math.max(g0, m.nk * .75)))} ${n(lerp(ny, brk, .5))} ${pt(B)}L${pt([P(g1), end])}`, tone(hex, -.13), 14 * u) + ys.map(y => s > 0 ? dot(ex(y) + (open ? 4 : 0) * u, y, 3) : '').join('');
      if (has('belt')) i += `<rect x="0" y="${n(m.waistY - 7 * u)}" width="400" height="${n(14 * u)}" fill="${tone(hex, -.09)}" stroke="${ln}"/>`;
      if (has('hembelt')) i += box(-60, end - 13 * u, 300, 11 * u, tone(hex, .06)) + (s < 0 ? `<rect x="${X(s, g1 + 26 * u)}" y="${n(end - 15 * u)}" width="${n(13 * u)}" height="${n(14 * u)}" rx="2" fill="none" stroke="#cfd2d7" stroke-width="${n(3 * u)}"/>` : '');
      t += piece(path, c, hex, i);
      if (d.hem === 'rib') t += ribbed(`M${pt([P(ribW), bodyEnd - 1])}Q${X(s, ribW + 3 * u)} ${n(bodyEnd + rH / 2)} ${X(s, ribW - 2 * u)} ${n(end)}Q${X(s, ribW * .5)} ${n(end + 3 * u)} ${X(s, g1)} ${n(end + 3 * u)}V${n(bodyEnd)}Z`, d.ribc || hex, u, stripeH()) + (d.front === 'zip' ? L(`M${pt([P(g1), bodyEnd])}V${n(end + 2 * u)}`, d.zipc || '#c4c7cc', 3 * u) : '');
      if (d.hem === 'shear') t += furry(`M${X(s, g1)} ${n(end - 5 * u)}L${X(s, sd[sd.length - 1][0] + 2 * u)} ${n(end - 8 * u)}v${n(12 * u)}L${X(s, g1)} ${n(end + 8 * u)}Z`, u) + (open ? furry(`M${pt([P(g0 - 5 * u), brk])}h${n(s * 9 * u)}L${pt([P(g1 + 4 * u), end])}h${n(-s * 9 * u)}Z`, u) : '');
      return t + neck(s, g0, g1, P);
      function stripeH() { return has('varsity') ? [5, 11].map(k => L(`M0 ${n(bodyEnd + k * u)}H400`, FUR, 2.6 * u)).join('') : ''; }
    }

    function neck(s, g0, g1, P) {
      const pth = (a, z = 'Z') => a.map((p, k) => (k ? 'L' : 'M') + pt([P(p[0]), p[1]])).join('') + z, k = (d.lk || 1) * u, N0 = m.nk, col = tone(hex, .07);
      const dot = (x, y, r, f) => `<circle cx="${n(P(x))}" cy="${n(y)}" r="${n(r * u)}" fill="${f}" stroke="rgba(0,0,0,.35)" stroke-width=".7"/>`;
      if (d.col === 'rib') { let g = ''; // 짧은 골지 밴드 칼라
        for (let j = 0; j < 7; j++) { const t = j / 6; g += L(`M${X(s, lerp(g0 + 3 * u, N0 + 3 * u, t))} ${n(lerp(fy - 1 * u, ny - 5 * u, t * t))}L${X(s, lerp(g0 + 3 * u, N0 + 15 * u, t))} ${n(lerp(fy + 12 * u, ny + 5 * u, t * t))}`, ln, 1.1, 'opacity=".75"'); }
        if (has('varsity')) g += L(`M${X(s, g0)} ${n(fy + 6 * u)}Q${X(s, N0 + 3 * u)} ${n(fy + 3 * u)} ${X(s, N0 + 8 * u)} ${n(ny)}`, FUR, 2.6 * u);
        return piece(`M${X(s, N0 + 1 * u)} ${n(ny - 8 * u)}Q${X(s, N0 * .92)} ${n(fy - 3 * u)} ${X(s, g0)} ${n(fy - 2 * u)}V${n(fy + 12 * u)}Q${X(s, N0 + 11 * u)} ${n(fy + 9 * u)} ${X(s, N0 + 15 * u)} ${n(ny + 5 * u)}Z`, { fill: tone(d.ribc || hex, -.07) }, d.ribc || hex, g); }
      if (d.col === 'shirt' || d.col === 'cord' || d.col === 'bal' || d.col === 'shear') { const big = d.col === 'shirt' ? 1 : d.col === 'shear' ? 1.35 : 1.12, f = d.col === 'cord' ? (d.colc || '#6b4632') : col, b = big * u;
        const shp = `M${X(s, N0 - 1)} ${n(ny - 8 * u)}Q${X(s, N0 + 14 * b)} ${n(ny - 4 * u)} ${X(s, N0 + 23 * b)} ${n(ny + 12 * b)}L${X(s, N0 + 9 * b)} ${n(ny + 41 * b)}${d.col === 'shirt' ? '' : `Q${X(s, N0 + 2 * b)} ${n(ny + 42 * b)} ${X(s, N0 - 3 * b)} ${n(ny + 34 * b)}`}L${X(s, Math.max(g0, 0) + 1 * u)} ${n(fy + 1 * u)}Q${X(s, N0 * .85)} ${n(fy - 6 * u)} ${X(s, N0 - 1)} ${n(ny - 8 * u)}Z`;
        if (d.col === 'shear') return furry(shp, u);
        return piece(shp, { fill: f }, f, (d.col === 'cord' ? Array.from({ length: 14 }, (_, j) => L(`M${X(s, j * 4 * u)} 0V400`, tone(f, .18), 1)).join('') : '') + (has('trucker') ? L(`M${X(s, N0 + 19 * b)} ${n(ny + 12 * b)}L${X(s, N0 + 8 * b)} ${n(ny + 36 * b)}L${X(s, 3 * u)} ${n(fy + 1 * u)}`, d.stitch || ln, 1) : '')); }
      if (d.col === 'stand') { const top = m.chinY + (d.tall ? 0 : 9) * u, w = d.tall ? 17 : 9; const g = q || d.tall ? L(`M${X(s, 0)} ${n(lerp(top, fy, .62) + 7 * u)}Q${X(s, N0)} ${n(lerp(top, fy, .62) + 5 * u)} ${X(s, N0 + 25 * u)} ${n(lerp(top, fy, .5))}`, ln, 1.4) : '';
        return piece(`M${X(s, g0)} ${n(fy + 5 * u)}L${X(s, open ? g0 + 2 * u : 0)} ${n(top + 10 * u)}Q${X(s, N0 * .8)} ${n(top + 11 * u)} ${X(s, N0 + w * .6 * u)} ${n(top)}Q${X(s, N0 + w * 1.15 * u)} ${n(top + 8 * u)} ${X(s, N0 + (w + 4) * u)} ${n(m.neckY + 5 * u)}Q${X(s, N0)} ${n(fy + 7 * u)} ${X(s, g0)} ${n(fy + 5 * u)}Z`, { fill: col }, hex, g) + (d.front === 'zip' ? L(`M${X(s, g0)} ${n(fy + 6 * u)}L${X(s, open ? g0 + 2 * u : 0)} ${n(top + 10 * u)}`, d.zipc || '#c4c7cc', 3 * u) : has('tab') ? dot(g0 + 6 * u, fy - 4 * u, 2.2, tone(hex, -.45)) : ''); }
      if (d.col === 'hood') { const a = `M${X(s, N0 + 1)} ${n(m.chinY - 3 * u)}C${X(s, N0 + 26 * u)} ${n(m.chinY + 2 * u)} ${X(s, N0 + 31 * u)} ${n(m.neckY + 14 * u)} ${X(s, N0 + 12 * u)} ${n(fy + 10 * u)}Q${X(s, N0 * .6)} ${n(fy + 16 * u)} ${X(s, g0)} ${n(fy + 9 * u)}V${n(fy - 3 * u)}Q${X(s, N0 * .9)} ${n(m.neckY)} ${X(s, N0 + 1)} ${n(m.chinY - 3 * u)}Z`;
        return (has('fur') ? furry(`M${X(s, N0 + 2 * u)} ${n(m.chinY - 9 * u)}C${X(s, N0 + 42 * u)} ${n(m.chinY - 8 * u)} ${X(s, N0 + 46 * u)} ${n(m.neckY + 20 * u)} ${X(s, N0 + 16 * u)} ${n(fy + 20 * u)}Q${X(s, N0 + 10 * u)} ${n(fy + 6 * u)} ${X(s, N0 + 14 * u)} ${n(m.neckY)}Z`, u, '#cdb48c') : '') + F(a, col, ln) + (has('cords') ? L(`M${X(s, g0 + 7 * u)} ${n(fy + 9 * u)}q${n(s * 3 * u)} ${n(16 * u)} ${n(s * 1 * u)} ${n(34 * u)}`, '#f2efe8', 2.4 * u) : ''); }
      if (d.col === 'crew') return '';
      if (d.col === 'v') return '';
      // 라펠
      const G = [N0 * .86, ny + 25 * k], B = [g0, brk], roll = `Q${X(s, N0 * .5 + g0 * .5)} ${n(lerp(ny, brk, .62))} `;
      if (d.col === 'shawl') return F(`M${X(s, N0 - 1)} ${n(ny - 9 * u)}C${X(s, N0 + 22 * k)} ${n(ny + 2 * k)} ${X(s, N0 + 32 * k)} ${n(ny + 58 * k)} ${pt([P(g0), brk])}${roll}${X(s, N0 - 1)} ${n(ny - 9 * u)}Z`, col, ln);
      const peak = d.col === 'peak', moto = d.col === 'moto', notch = [N0 + (moto ? 13 : 15) * k, ny + 37 * k], tip = peak ? [N0 + 33 * k, ny + 26 * k] : [N0 + (moto ? 35 : 29) * k, ny + (moto ? 45 : 41) * k];
      const cor = F(`${pth([[N0 - 1, ny - 9 * u], [N0 + 15 * k, ny + 7 * k], [N0 + (peak ? 20 : 21) * k, ny + (peak ? 25 : 28) * k], notch, G])}`, tone(d.colc || hex, .03), ln);
      const lap = F(`M${pt([P(G[0]), G[1]])}L${pt([P(notch[0]), notch[1]])}L${pt([P(tip[0]), tip[1]])}Q${X(s, lerp(tip[0], g0, .35) + 6 * k)} ${n(lerp(tip[1], brk, .55))} ${pt([P(B[0]), B[1]])}${roll}${pt([P(G[0]), G[1]])}Z`, col, ln);
      return lap + cor + (moto ? dot(tip[0] - 6 * k, tip[1] + 3 * k, 2.4, '#d5d8dc') + dot(notch[0] + 1 * k, notch[1] - 8 * k, 2.2, '#d5d8dc') + L(`M${pt([P(tip[0] - 2 * k), tip[1] + 6 * k])}Q${X(s, lerp(tip[0], g0, .35) + 2 * k)} ${n(lerp(tip[1], brk, .55))} ${pt([P(g0 + 2 * u), brk - 5 * u])}`, '#c4c7cc', 2 * u) : '');
    }

    let main = panel(-1) + panel(1);
    if (d.pull) { // 앞판을 하나로 잇고 반집업·캥거루 주머니를 얹는다
      const zy = m.armY + 34 * u, upper = has('block') ? m.armY + 26 * u : 0, py = lerp(zy, m.waistY, .55), pb = bodyEnd - 12 * u, pw = m.chest * .74;
      main += `<rect x="198" y="${n(Math.max(zy, upper))}" width="4" height="${n(bodyEnd + 2 * u - Math.max(zy, upper))}" fill="${hex}"/>` + L(`M200 ${n(fy)}V${n(zy)}`, tone(hex, -.4), 5.4 * u) + L(`M200 ${n(fy)}V${n(zy)}`, '#c4c7cc', 3 * u, 'stroke-dasharray="1.6 1.1" style="stroke-linecap:butt"') + L(`M200 ${n(zy - 3 * u)}v${n(10 * u)}`, '#e4e6ea', 2.8 * u);
      if (has('pouch')) main += F(`M${n(200 - pw)} ${n(py)}H${n(200 + pw)}V${n(pb - 6 * u)}Q${n(200 + pw)} ${n(pb)} ${n(200 + pw - 6 * u)} ${n(pb)}H${n(200 - pw + 6 * u)}Q${n(200 - pw)} ${n(pb)} ${n(200 - pw)} ${n(pb - 6 * u)}Z`, tone(hex, -.04), ln) + F(`M${n(200 - pw - 1 * u)} ${n(py - 1 * u)}H${n(200 + pw + 1 * u)}V${n(py + 17 * u)}H${n(200 - pw - 1 * u)}Z`, tone(hex, -.12), ln) + both(s => `<circle cx="${X(s, pw * .72)}" cy="${n(py + 11 * u)}" r="${n(2.4 * u)}" fill="#dcdcd6" stroke="rgba(0,0,0,.35)" stroke-width=".7"/>`);
    }
    if (d.front === 'toggle') for (let j = 0; j < 4; j++) { const y = lerp(m.armY - 2 * u, m.hipY - 24 * u, j / 3); main += both(s => { const x = open ? lerp(15, 30, (y - fy) / (end - fy)) * u : 0; return F(`M${X(s, x + 20 * u)} ${n(y - 6 * u)}h${n(s * 9 * u)}v${n(12 * u)}h${n(-s * 9 * u)}l${n(-s * 6 * u)} ${n(-6 * u)}Z`, '#5b3a28', '#33211a') + L(`M${X(s, x + 16 * u)} ${n(y)}H${X(s, x + (open ? 5 : 0) * u)}`, '#3f2a1f', 2.2 * u) + (s > 0 ? L(`M${X(s, x - (open ? -2 : 9) * u)} ${n(y)}h${n((open ? 12 : 18) * u)}`, '#d9b173', 5.5 * u) : ''); }); }
    if (has('belt') && !open) main += `<rect x="${n(200 - 9 * u)}" y="${n(m.waistY - 10 * u)}" width="${n(20 * u)}" height="${n(20 * u)}" rx="${n(3 * u)}" fill="none" stroke="${tone(hex, -.55)}" stroke-width="${n(3.4 * u)}"/>` + F(`M${n(200 + 12 * u)} ${n(m.waistY - 6 * u)}l${n(14 * u)} ${n(5 * u)}l${n(8 * u)} ${n(44 * u)}l${n(-12 * u)} ${n(2 * u)}l${n(-9 * u)} ${n(-38 * u)}Z`, tone(hex, -.09), ln);
    if (has('tie') && !open) main += `<rect x="${n(200 - m.waist * .97)}" y="${n(m.waistY - 7 * u)}" width="${n(m.waist * 1.94)}" height="${n(15 * u)}" fill="${tone(hex, -.1)}" stroke="${ln}"/>` + F(`M198 ${n(m.waistY + 4 * u)}l${n(-15 * u)} ${n(66 * u)}l${n(13 * u)} ${n(3 * u)}l${n(9 * u)} ${n(-66 * u)}ZM202 ${n(m.waistY + 4 * u)}l${n(13 * u)} ${n(54 * u)}l${n(13 * u)} ${n(-4 * u)}l${n(-17 * u)} ${n(-52 * u)}Z`, tone(hex, -.06), ln) + `<rect x="${n(200 - 9 * u)}" y="${n(m.waistY - 9 * u)}" width="${n(18 * u)}" height="${n(18 * u)}" rx="5" fill="${tone(hex, -.13)}" stroke="${ln}"/>`;
    if (has('tie') && open) main += both(s => F(`M${X(s, 26 * u)} ${n(m.waistY)}h${n(s * 12 * u)}l${n(s * 5 * u)} ${n(96 * u)}h${n(-s * 13 * u)}Z`, tone(hex, -.1), ln));

    const sl = outerSleeves(m, it, hex, c, sd, 1);
    return { cover: coverFront(m, sd, end, d.novs), defs: c.defs, back, main, sleeves: sl };
  }

  function outerSleeves(m, it, hex, c, sd, near) { // near: MA-1 팔 주머니가 있는 쪽(뒤에서 보면 반대)
    const d = it.d, u = m.u, e = d.e * u, ln = lineOf(hex), has = k => (d.x || []).includes(k), X = (s, v) => n(200 + s * v);
    // 소매 위 디테일
    const sh = d.slc || hex, sc = d.slc ? { fill: d.slc, defs: '' } : has('vestcolor') ? c : c;
    const opt = { rib: d.ribc || hex, stripe: has('varsity') ? (s, at) => { const a = at(1.02, 1.6), b = at(1.02, -1.6); return L(`M${pt(a)}L${pt(b)}`, FUR, 2.8 * u); } : null,
      sleeve: (s, at) => { let g = ''; const quad = (t0, t1, k0, k1, f, st = ln) => F(`M${pt(at(t0, k0))}L${pt(at(t0, k1))}L${pt(at(t1, k1))}L${pt(at(t1, k0))}Z`, f, st);
        if (has('armzip') && s === near) { g += quad(.26, .43, -.35, .62, tone(hex, -.06)); const a = at(.28, -.2), b = at(.38, .5); g += L(`M${pt(a)}L${pt(b)}`, '#c9ccd1', 3 * u) + L(`M${pt(at(.31, -.15))}l${n(2 * u)} ${n(12 * u)}M${pt(at(.31, .1))}l${n(2 * u)} ${n(11 * u)}`, ln, 1.3) + L(`M${pt(a)}l${n(-1 * u)} ${n(9 * u)}`, '#c0392b', 2.6 * u); }
        if (has('strap')) g += quad(.85, .9, -1.2, 1.2, tone(hex, -.1));
        if (has('sleevezip')) g += L(`M${pt(at(.74, .35))}L${pt(at(1, .35))}`, '#c9ccd1', 2.6 * u);
        if (has('sideline')) for (const k of [.32, .62]) g += L(`M${[.06, .25, .45, .65, .85, 1].map(t => pt(at(t, k))).join('L')}`, '#f3f1ea', 2.8 * u);
        return g; } };
    if (d.cuff === 'shear') { opt.cuffFill = FUR; opt.cuffHex = FUR; }
    let sl = d.novs ? '' : sleeves(m, it, sh, sc, e, sd, opt);
    if (has('epaulet')) sl += both(s => { const a = [m.nk + 13 * u, m.neckY - 3 * u], b = [sd[0][0] + 3 * u, sd[0][1] + 3 * u]; return F(`M${X(s, a[0])} ${n(a[1])}L${X(s, b[0])} ${n(b[1] - 3 * u)}l${n(-s * 1 * u)} ${n(11 * u)}L${X(s, a[0])} ${n(a[1] + 10 * u)}l${n(-s * 5 * u)} ${n(-6 * u)}Z`, tone(hex, .05), ln) + `<circle cx="${X(s, a[0] + 3 * u)}" cy="${n(a[1] + 5 * u)}" r="${n(2 * u)}" fill="${tone(hex, -.45)}"/>`; });
    return sl;
  }

  // 신발은 두 벌로 그린다: 옷장용 옆모습(240 좌표, 바닥 y=150, 앞코가 오른쪽) / 착용용 정면
  const RUB = '#f4f1e9', RUBL = '#a9a498', STEEL = '#c3c7cd';
  // 새 여성 신발은 기본 그림에 굽·끈·밑창을 더해 만든다
  const SHOE = { ankleheel: 'pump', kitten: 'pump', platmary: 'maryjane', platloafer: 'loafer', platcanvas: 'canvas', slipon: 'canvas', ballet: 'flat', sockboot: 'heelboot', thighboot: 'boot', lacelong: 'boot', wedge: 'heelsandal', furslide: 'slide' };
  function shoePlus(id, hex) {
    const ln = lineOf(hex), dk = tone(hex, -.16), base = g => shoeSide({ d: { t: SHOE[id], shaft: SHOE[id] === 'boot' ? .85 : 0 } }, g || hex), P = (d, f = hex, i = '') => piece(d, { fill: f }, f, i), ring = L('M38 63C60 78 92 78 110 63', tone(hex, -.3), 6) + P('M34 58C58 48 88 48 112 58L110 68C88 60 60 60 38 69Z') + '<rect x="78" y="48" width="12" height="15" rx="2" fill="none" stroke="#cda85a" stroke-width="2.6"/>';
    const plat = (c, w) => P('M27 120H221C229 126 230 143 223 150H30C22 145 20 128 27 120Z', c, [36, 52, 68, 84, 100, 116, 132, 148, 164, 180, 196].map(x => L(`M${x} 141v10`, tone(c, lum(c) < .4 ? .35 : -.25), 2.4)).join('') + L('M22 126H228', w, 1.2, 'stroke-dasharray="3 2.2"'));
    if (id === 'ankleheel') return base() + P('M30 86C25 74 28 62 35 54L45 57C42 70 42 82 46 95Z') + ring;
    if (id === 'kitten') return `<g transform="translate(0 30) scale(1 .8)">${base()}</g>` + bow(166, 122, .5, tone(hex, .1), ln);
    if (id === 'platmary') return `<g transform="translate(0 -15)">${base()}</g>` + plat(tone(hex, lum(hex) > .7 ? -.08 : -.5), '#cbb99a');
    if (id === 'platloafer') return `<g transform="translate(0 -14)">${base()}</g>` + plat('#2b2b30', '#cbb99a');
    if (id === 'platcanvas') return `<g transform="translate(0 -14)">${base()}</g>` + P('M22 116H224C229 121 229 142 223 147C219 150 214 150 206 150H36C26 150 21 146 21 138Z', RUB, L('M18 122H232', lum(hex) > .75 ? '#27345a' : hex, 2) + L('M18 141H232', RUBL, 1.2));
    if (id === 'slipon') return P('M27 134C23 112 26 100 33 92C48 102 68 104 84 98L104 84C120 82 134 86 142 94C152 101 164 106 178 110C204 114 219 122 220 134Z', hex, F('M84 98L104 84C120 82 134 86 142 94C130 104 116 112 98 116Z', tone(hex, .1), ln) + F('M76 100L88 96L100 115L94 120Z', dk, ln) + L('M96 118C120 122 140 118 158 112', tone(hex, -.3), 1, 'stroke-dasharray="3 2.2"') + L('M36 98C40 112 41 124 40 134', ln, 1.2)) + P('M24 131H222C226 133 226 141 223 145C221 149 217 150 212 150H35C27 150 23 146 23 140Z', RUB, L('M20 136H230', lum(hex) > .75 ? '#27345a' : hex, 1.8));
    if (id === 'ballet') return base() + L('M52 114C66 92 92 74 110 64M150 116C124 104 66 82 40 62', ln, 7) + L('M52 114C66 92 92 74 110 64M150 116C124 104 66 82 40 62', hex, 5) + L('M36 56C58 46 90 46 112 57', ln, 7) + L('M36 56C58 46 90 46 112 57', hex, 5);
    if (id === 'sockboot') return base() + ribbed('M33 6Q78 13 125 6C124 20 122 34 123 50Q80 58 35 50C35 36 34 20 33 6Z', hex, 1.3) + L('M44 62C46 84 42 100 40 114M62 64C62 86 60 104 56 118M100 66C102 82 110 96 124 106', tone(hex, lum(hex) < .4 ? .22 : -.2), 1.2);
    if (id === 'thighboot') return P('M27 -172Q86 -160 145 -172C146 -130 137 -96 134 -66L36 -66C34 -96 26 -132 27 -172Z', hex, L('M100 -160C102 -120 100 -90 98 -60', '#fff', 7, 'opacity=".16"') + L('M20 -156Q86 -146 152 -156', ln, 1.2)) + base() + F('M37 -80Q86 -72 133 -80V-60Q86 -56 37 -60Z', hex);
    if (id === 'lacelong') { const q = [-62, -48, -34, -20, -6, 8, 22, 36, 50, 64].map(y => [y < 40 ? 128 - (y + 62) * .1 : 122, y]); return base() + F('M104 -74H137V-20C130 10 120 40 124 72L108 84C100 40 108 0 104 -74Z', dk, ln) + q.map(([x, y]) => L(`M${n(x + 4)} ${y}l-20 6`, '#f1ece0', 3)).join('') + q.map(([x, y]) => `<circle cx="${n(x - 18)}" cy="${y + 7}" r="2" fill="#c9ccd1" stroke="#555" stroke-width=".6"/>`).join(''); }
    if (id === 'wedge') return P('M24 104C70 110 118 128 226 131C232 138 230 147 222 150H34C25 146 21 122 24 104Z', '#d6b684', [112, 121, 130, 139].map(y => L(`M14 ${y - 4}Q100 ${y + 2} 236 ${y + 12}`, '#a47f4c', 1.6, 'stroke-dasharray="7 3"')).join('')) + P('M118 128C124 104 146 96 166 99C188 103 202 116 205 133C176 134 146 134 118 128Z', hex) + P('M29 106C24 88 28 66 36 52L46 54C42 72 42 92 47 109Z', hex) + ring;
    return P('M20 124C24 118 32 120 40 124C76 136 130 136 180 130C200 127 214 122 226 120C234 128 234 142 224 150H34C20 150 14 136 20 124Z', '#d8c3a0', L('M16 138C70 146 160 146 234 136', '#a2835a', 1.4)) + furry('M92 138C88 100 116 72 148 72C186 76 212 102 210 133C172 144 132 146 92 138Z', 1.5, hex);
  }
  function shoeSide(it, hex) {
    if (SHOE[it.d.t]) return shoePlus(it.d.t, hex);
    const t = it.d.t, ln = lineOf(hex), dk = tone(hex, -.16), dk2 = tone(hex, -.3), lt = tone(hex, .12), P = (d, f = hex, inner = '') => piece(d, { fill: f }, f, inner);
    const S = (d, x = '') => L(d, ln, 1.2, x), stitch = d => L(d, lum(hex) < .3 ? tone(hex, .32) : tone(hex, -.34), 1, 'stroke-dasharray="3 2.2"');
    const lin = lum(hex) > .75 ? '#dcd8ce' : tone(hex, -.38), shine = (d, w = 7, o = .16) => L(d, '#fff', w, `opacity="${o}"`);
    const lace = (pts, dx, dy, c, w = 3.6) => pts.map(([x, y]) => L(`M${x} ${y}l${dx} ${dy}`, tone(c, -.32), w + 1.4) + L(`M${x} ${y}l${dx} ${dy}`, c, w)).join('');
    const eyes = (pts, dx, dy, c = STEEL) => pts.map(([x, y]) => `<circle cx="${x + dx}" cy="${y + dy}" r="1.9" fill="${c}" stroke="rgba(0,0,0,.4)" stroke-width=".7"/>`).join('');
    const heeled = 'M22 133H224C228 137 227 146 219 150H132C113 150 101 143 82 143V150H26C23 145 22 139 22 133Z';
    const welt = P(heeled, tone(hex, -.55)) + L('M26 137H222', '#cbb99a', 1.1, 'stroke-dasharray="2.6 2"') + L('M26 143H81', tone(hex, -.2), 1);
    if (t === 'sneaker') { const p5 = [[111, 79], [120, 88], [130, 95], [141, 101], [152, 105]], cord = lum(hex) > .6 ? '#fdfcf8' : tone(hex, .7); // 장식 없는 가죽 단화: 매끈한 앞코, 끈 구멍 덧댐 한 장, 얇은 밑창
      return F('M88 88L103 66C108 62 115 64 119 72L127 87L105 100Z', lt, ln)
        + P('M27 136C22 115 24 100 30 87C36 80 44 81 50 87C60 94 74 95 88 88L106 75C127 97 152 106 180 111C206 115 221 123 222 137Z', hex, S('M88 88C96 107 113 119 138 121C150 121 159 117 164 108') + S('M24 104C32 103 39 98 42 82') + shine('M186 119C198 121 206 124 211 128', 4, lum(hex) < .4 ? .16 : .3))
        + L('M30 87C36 80 44 81 50 87C60 94 74 95 88 88', tone(hex, -.14), 3) + lace(p5, -10, 9, cord, 3.2)
        + P('M25 133H221C226 134 226 143 222 147C219 150 214 150 208 150H36C27 150 22 145 25 133Z', RUB); }
    if (t === 'runner') { const id = 'n' + (++uid), pt5 = [[112, 70], [121, 79], [131, 87], [143, 94], [155, 99]];
      return `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="5" height="5" fill="${lt}"/><circle cx="2.5" cy="2.5" r="1.15" fill="${dk2}" opacity=".55"/></pattern>`
        + F('M84 82L100 54C107 49 116 52 120 62L128 78L104 94Z', dk, ln)
        + piece('M24 130C18 104 20 82 28 68C34 61 44 63 50 71C60 82 76 84 88 78L106 64C126 88 152 98 182 102C208 106 222 114 224 128Z', { fill: `url(#${id})` }, hex,
          F('M150 132C158 114 178 104 200 105C214 109 223 118 224 132Z', hex, ln) + F('M18 132V78C36 82 54 100 58 132Z', dk2, ln) + F('M24 108C36 108 46 114 51 124L56 132H20Z', tone(hex, -.45)) + F('M86 79L106 64C126 88 152 98 180 102L160 113C132 110 104 100 86 79Z', hex, ln) + F('M98 92C96 108 86 120 70 130H98C110 122 118 112 122 104Z', dk, ln) + S('M122 104C126 116 122 126 114 132') + stitch('M156 130C164 116 180 108 200 108'))
        + L('M28 68C34 61 44 63 50 71C60 82 76 84 88 78', dk2, 5) + lace(pt5, -11, 9, '#f7f5ef') + eyes(pt5, -12, 10, dk2)
        + P('M14 118C34 128 66 122 104 125C150 129 192 126 225 117C232 122 232 132 226 140C219 148 208 150 194 150H40C24 150 13 146 10 136C8 128 10 121 14 118Z', RUB, F('M4 143C60 138 90 146 130 144C170 142 206 142 234 130V156H4Z', '#3a3a3f') + L('M12 131C50 138 86 131 122 134C164 137 200 134 229 127', RUBL, 1.4) + F('M30 131C44 135 58 134 70 131C62 141 40 141 30 131Z', tone(hex, -.05), RUBL) + [150, 164, 178, 192, 206].map(x => L(`M${x} 143v8`, '#77777d', 1.6)).join('')); }
    if (t === 'hightop') { const pt7 = [[114, 26], [115, 38], [116, 50], [118, 62], [122, 74], [130, 85], [142, 94]];
      return F('M92 24L98 6C106 2 116 4 119 12L122 66L100 84Z', dk, ln)
        + P('M34 134C28 112 34 80 32 22C50 12 70 14 104 20C108 48 108 66 118 80C130 96 152 104 178 108C204 112 220 120 221 134Z', hex,
          F('M24 14H46C48 60 46 100 44 134H24Z', dk) + stitch('M48 16C50 60 48 100 47 132') + S('M88 16C90 60 92 84 112 102C124 112 140 116 160 116') + stitch('M84 16C86 62 90 88 109 105C122 116 140 120 158 120') + S('M112 102C108 114 104 124 98 134') + stitch('M36 27C54 18 74 20 88 23'))
        + F('M168 132C168 114 184 106 200 111C214 115 222 122 223 134Z', RUB, RUBL) + L('M173 132C174 118 186 112 200 116', RUBL, 1) + lace(pt7, -14, 5, '#fbfaf5') + eyes(pt7, -16, 6)
        + P('M24 129H223C227 131 227 140 224 145C222 149 218 150 213 150H35C27 150 23 146 23 140Z', RUB, L('M20 134H230', hex === COLORS.white[1] ? '#c8372f' : hex, 2) + L('M20 144H230', RUBL, 1)); }
    if (t === 'loafer') return P('M27 134C22 115 24 101 31 91C46 104 74 108 94 98C101 88 111 83 121 86C130 95 152 102 180 108C208 114 224 123 224 135Z', hex,
        S('M44 98C50 110 52 122 51 134') + L('M150 101C178 104 202 112 214 125C198 127 176 124 150 118', dk2, 3.4) + L('M150 101C178 104 202 112 214 125C198 127 176 124 150 118', lt, 1.4, 'stroke-dasharray="3 2"') + F('M90 134C95 116 104 101 119 88L148 99C135 109 127 121 124 134Z', tone(hex, .16), ln) + stitch('M93 134C99 115 108 101 121 90M121 134C124 121 133 109 146 100') + F('M112 111L117 104L131 109L127 116Z', tone(hex, -.6), ln) + shine('M172 113C186 115 196 118 203 121', 4, .3) + shine('M60 116C68 119 76 120 82 119', 5))
        + L('M31 91C46 104 74 108 94 98', lin, 3.4) + welt;
    if (t === 'derby') { const pt4 = [[112, 79], [120, 88], [130, 96], [141, 102]];
      return F('M84 90L99 64C105 59 114 62 118 71L126 86L102 100Z', dk, ln)
        + P('M26 134C21 114 23 98 31 84C46 92 66 93 86 86L106 73C126 94 150 105 180 110C208 115 224 123 224 135Z', hex,
          S('M50 90C54 106 54 120 53 134') + F('M20 84H86L106 73C116 85 130 95 146 102C140 114 124 122 104 124C98 128 96 131 95 136H20Z', tone(hex, .06), ln) + stitch('M99 134C101 129 104 127 108 126C126 124 138 116 143 106') + S('M56 91C59 106 59 120 57 136') + S('M184 111C174 117 169 125 168 136') + stitch('M180 111C170 118 165 126 164 136') + shine('M196 119C205 121 211 124 215 128', 4, .34) + shine('M66 108C74 110 84 110 92 107', 5))
        + L('M31 84C46 92 66 93 86 86', lin, 3.4) + lace(pt4, -11, 9, tone(hex, -.4), 2.8) + eyes(pt4, -13, 11, tone(hex, -.55)) + welt; }
    if (t === 'boot' && it.d.shaft < .5) return L('M37 40C33 22 45 20 46 40', dk2, 4) + P('M34 36C36 70 24 100 27 134H224C224 122 208 114 184 109C154 104 134 94 129 76C126 62 128 48 129 35Q82 42 34 36Z', hex,
        F('M64 34C64 70 70 92 84 102C100 92 107 68 107 34Z', tone(hex, -.4), ln) + [70, 76, 82, 88, 94, 100].map(x => L(`M${x} 34V${n(100 - Math.abs(x - 85) * 1.6)}`, tone(hex, -.05), 1.1)).join('') + stitch('M60 36C60 72 67 96 84 107C104 95 111 70 111 36') + S('M84 107C86 118 84 126 82 134') + shine('M180 114C196 117 207 121 214 127', 5, .28) + shine('M44 60C44 82 38 98 37 114', 5) + S('M128 80C122 86 118 88 113 89M133 91C126 97 121 98 115 99', 'opacity=".7"')) + welt;
    if (t === 'boot') return P('M34 -76C34 -20 48 28 42 70C38 94 28 106 29 122C60 124 92 132 118 144H221C224 132 206 120 182 112C150 102 126 90 121 66C120 20 137 -20 136 -76Q86 -68 34 -76Z', hex,
        S('M86 -74C84 -20 84 60 80 126') + stitch('M36 -66Q86 -59 134 -66') + F('M126 -78H140V-20C134 -30 128 -46 126 -78Z', dk) + shine('M58 -52C60 -10 64 20 60 62', 8) + shine('M176 116C194 121 206 128 213 136', 5, .28) + S('M118 62C108 68 100 68 92 66M122 78C112 84 104 84 95 82M50 72C58 78 64 78 70 76', 'opacity=".75"')) + F('M29 121C46 122 62 125 78 130L74 150H34Z', tone(hex, -.5), ln) + F('M78 130C94 134 106 139 118 144H222Q225 150 218 150H120C104 144 92 138 77 134Z', tone(hex, -.55), ln);
    if (t === 'pump') return F('M30 78C66 90 120 106 156 117C120 126 64 116 44 90Z', '#e6cfb2', ln) + F('M29 108C40 109 53 113 64 118C50 127 45 138 44 150H36C36 134 33 120 29 108Z', tone(hex, -.22), ln)
        + P('M30 78C25 88 25 100 29 111C60 113 90 126 120 143C150 149 194 149 227 147C230 141 216 131 198 126C182 121 168 119 156 117C122 126 64 118 44 90C40 83 34 77 30 78Z', hex, shine('M168 125C186 128 200 133 210 140', 5, .3) + shine('M34 90C40 102 56 112 70 116', 4)) + L('M30 111C60 113 90 127 120 144C150 150 194 150 227 148', tone(hex, -.55), 2.4);
    if (t === 'flat') return F('M33 109C80 108 130 111 170 119C150 130 70 134 42 113Z', '#e6cfb2', ln) + P('M33 109C27 118 25 136 30 147H214C226 146 227 139 221 134C208 126 190 122 170 119C150 131 70 134 42 113C39 109 36 107 33 109Z', hex, shine('M184 127C198 130 207 134 213 138', 4, .32) + stitch('M31 119C60 140 146 138 172 125')) + F('M30 146H216Q221 150 212 150H34Q29 150 30 146Z', tone(hex, -.5))
        + F('M170 120C158 107 149 109 151 117C152 124 160 125 170 120C180 110 190 111 189 119C187 127 178 126 170 120Z', lt, ln) + L('M169 121L161 133M172 121L179 133', dk, 2.4) + `<ellipse cx="170" cy="120" rx="4" ry="3.4" fill="${hex}" stroke="${ln}"/>`;
    if (t === 'sandal') return F('M30 134C27 108 31 90 37 78C62 69 92 68 120 77L119 90C94 82 68 82 50 90C45 104 45 118 48 134Z', dk, ln)
        + P('M22 131C60 127 88 135 120 138C160 141 198 136 225 129C231 135 230 144 222 150H32C22 149 18 140 22 131Z', '#c49a6c', F('M10 143H240V154H10Z', '#3d342d') + [40, 60, 84, 110, 134, 158, 182, 204].map((x, i) => `<circle cx="${x}" cy="${138 + i % 3}" r="1.2" fill="#8b6540"/>`).join(''))
        + P('M80 136C84 108 98 86 116 76L136 88C124 100 118 118 118 140Z', hex, stitch('M85 136C89 110 102 91 117 81M113 138C113 118 119 101 130 90')) + P('M140 141C143 120 156 107 173 107C188 109 197 121 199 138Z', hex, stitch('M145 140C148 123 159 112 173 112C184 114 192 123 194 138'))
        + P('M36 82C62 72 92 71 122 80L121 92C94 84 66 85 46 93Z', hex, stitch('M42 89C66 80 94 80 118 89')) + `<rect x="74" y="72" width="15" height="17" rx="2.5" fill="none" stroke="#cda85a" stroke-width="3"/><path d="M81 81h11" stroke="#cda85a" stroke-width="2.4"/>`;
    // ── 구두
    const slick = 'M26 134C21 114 23 98 31 84C46 92 66 93 86 86L103 73C109 69 115 72 119 78C133 94 152 105 180 110C208 115 224 123 224 135Z', lof = 'M27 134C22 115 24 101 31 91C46 104 74 108 94 98C101 88 111 83 121 86C130 95 152 102 180 108C208 114 224 123 224 135Z';
    const broad = L('M31 84C46 92 66 93 86 86', lin, 3.4), gloss = shine('M196 119C205 121 211 124 215 128', 4, .34) + shine('M66 108C74 110 84 110 92 107', 5);
    if (t === 'oxford') { const p4 = [[108, 77], [116, 85], [125, 93], [135, 99]];
      return P(slick, hex, S('M50 90C54 106 54 120 53 134') + S('M86 86C92 104 104 116 126 120C140 118 148 112 152 104') + stitch('M82 88C89 108 102 120 126 124C143 122 152 114 157 105') + S('M178 110C168 117 163 125 162 136') + S('M174 109C164 116 159 125 158 136') + [0, 1, 2, 3].map(i => `<circle cx="${n(172 - i * 2.6)}" cy="${n(114 + i * 5)}" r="1" fill="${ln}"/>`).join('') + gloss) + broad + lace(p4, -9, 8, tone(hex, -.4), 2.6) + eyes(p4, -11, 10, tone(hex, -.55)) + welt; }
    if (t === 'tassel') return P(lof, hex, S('M44 98C50 110 52 122 51 134') + L('M128 94C160 98 200 110 214 125C198 128 160 126 126 116', dk2, 3.4) + L('M128 94C160 98 200 110 214 125C198 128 160 126 126 116', lt, 1.4, 'stroke-dasharray="3 2"') + stitch('M34 98C52 112 80 114 100 104') + shine('M176 112C190 115 198 118 204 121', 4, .3))
        + L('M31 91C46 104 74 108 94 98', lin, 3.4) + F('M96 97C104 88 112 84 122 86L134 96C126 100 118 104 112 110Z', lt, ln) + L('M118 97C126 98 132 102 136 107M117 98C120 104 121 108 121 113', dk2, 2.4) + [[136, 107, 18], [121, 113, 4]].map(([x, y, r]) => `<g transform="rotate(${-r} ${x} ${y})"><rect x="${x - 4}" y="${y - 2}" width="8" height="5" rx="2" fill="${dk}" stroke="${ln}"/>` + F(`M${x - 4} ${y + 3}L${x - 6} ${y + 16}H${x + 6}L${x + 4} ${y + 3}Z`, lt, ln) + L(`M${x - 2} ${y + 5}v10M${x + 2} ${y + 5}v10`, ln, .9) + '</g>').join('') + welt;
    if (t === 'monk') return P(slick, hex, S('M50 90C54 106 54 120 53 134') + S('M184 111C174 117 169 125 168 136') + stitch('M180 111C170 118 165 126 164 136') + F('M20 86L96 78C104 100 112 118 116 136H20Z', lt, ln) + gloss) + broad
        + [[0, 0], [9, 17]].map(([x, y]) => F(`M${88 + x} ${84 + y}L${118 + x * 1.7} ${76 + y}C${124 + x * 1.7} ${78 + y} ${126 + x * 1.7} ${84 + y} ${122 + x * 1.7} ${88 + y}L${90 + x} ${97 + y}Z`, tone(hex, .06), ln) + `<rect x="${n(104 + x * 1.4)}" y="${76 + y}" width="10" height="15" rx="2" fill="none" stroke="#cda85a" stroke-width="2.6" transform="rotate(-14 ${109 + x * 1.4} ${83 + y})"/>`).join('') + welt;
    // ── 스니커즈
    if (t === 'german' || t === 'canvas') { const g5 = [[112, 80], [121, 89], [131, 96], [142, 102], [153, 106]], can = t === 'canvas', sd = can ? hex : lum(hex) > .6 ? '#b9b3a6' : tone(hex, .22);
      return F('M86 90L101 67C107 63 115 65 119 73L126 87L104 100Z', can ? hex : lt, ln)
        + P('M27 134C23 114 25 100 31 88C37 82 44 83 50 88C60 95 74 96 88 89L106 75C128 99 152 106 178 110C204 114 219 122 220 134Z', hex, can
          ? stitch('M46 86C50 104 50 120 48 134') + S('M88 89C98 110 122 120 154 118') + stitch('M84 91C94 114 120 125 156 122') + S('M154 118C150 124 148 130 148 136')
          : F('M20 80H42C48 98 50 116 47 136H20Z', sd, ln) + F('M156 136C156 122 166 112 184 109C206 113 219 121 222 136Z', sd, ln) + F('M88 89L106 75C128 99 152 106 176 110L158 120C128 118 102 108 88 89Z', sd, ln) + S('M96 101C92 116 84 126 74 134M112 111C110 122 104 130 98 136') + stitch('M160 134C161 122 170 115 186 113'))
        + (can ? F('M172 134C172 118 186 110 200 114C213 117 221 124 222 136Z', RUB, RUBL) : '') + lace(g5, -11, 9, can ? '#fbfaf5' : lum(hex) > .6 ? '#fdfcf8' : tone(hex, .75), 3) + eyes(g5, -12, 10, dk2)
        + (can ? P('M24 131H222C226 133 226 141 223 145C221 149 217 150 212 150H35C27 150 23 146 23 140Z', RUB, L('M20 136H230', lum(hex) > .75 ? '#27345a' : hex, 1.8)) : P('M24 133H221C226 135 226 143 220 147C216 150 212 150 206 150H36C26 150 23 144 24 133Z', '#b98a55', L('M20 138H230', '#8f6538', 1) + L('M30 146H214', '#8f6538', 1, 'stroke-dasharray="2 3"'))); }
    if (t === 'chunky') { const g5 = [[112, 58], [121, 67], [132, 75], [144, 82], [156, 87]];
      return F('M84 70L100 42C108 37 117 40 121 50L128 66L104 82Z', dk, ln)
        + P('M26 122C20 94 22 72 30 58C36 51 46 53 51 60C61 70 76 72 88 66L106 52C126 76 152 86 182 90C208 95 222 104 224 122Z', hex, F('M18 126V66C34 70 50 88 54 126Z', dk, ln) + F('M54 126C60 104 76 94 98 92L122 126Z', lt, ln) + F('M88 66L106 52C126 76 152 86 178 90L160 102C130 100 104 88 88 66Z', dk, ln) + F('M144 126C150 108 170 96 196 94C214 99 223 108 226 126Z', tone(hex, -.08), ln) + stitch('M150 124C156 110 174 100 198 98M60 122C66 108 78 99 96 97') + F('M66 112C84 104 104 106 122 116L118 122C102 114 84 112 68 118Z', dk2) + [168, 178, 188].map(x => L(`M${x} 104l7 -2`, ln, 1.4)).join(''))
        + L('M30 58C36 51 46 53 51 60C61 70 76 72 88 66', dk2, 5) + lace(g5, -11, 9, '#f7f5ef', 4) + eyes(g5, -12, 10, dk2)
        + P('M14 112C24 118 44 116 62 120C92 126 120 118 150 122C182 124 208 118 226 112C235 118 236 134 228 143C221 150 210 150 198 150H40C22 150 12 146 9 134C7 124 9 116 14 112Z', RUB, L('M10 126C40 134 60 122 88 132C116 140 140 126 168 132C192 137 214 130 234 126', RUBL, 2) + F('M30 130C44 122 62 126 70 138C58 144 38 142 30 130Z', '#dcd6c8', RUBL) + F('M146 138C160 130 180 134 190 142H148Z', '#dcd6c8', RUBL) + F('M4 146H236V154H4Z', '#8d877b')); }
    // ── 끈 부츠 3종: 워커 / 워크 부츠 / 데저트 부츠
    if (t === 'walker' || t === 'workboot') { const w = t === 'walker', ps = w ? [[114, -4], [115, 9], [116, 22], [117, 35], [119, 48], [123, 61], [131, 73], [143, 83]] : [[118, 24], [119, 37], [121, 50], [125, 62], [133, 73], [144, 82]], y = w ? -18 : 12, lc = w ? '#1d1d20' : '#e8d9b4';
      return F(`M92 ${y + 8}L98 ${y - 8}C106 ${y - 12} 116 ${y - 10} 120 ${y - 2}L124 58L104 80Z`, dk, ln) + (w ? L(`M36 ${y + 3}C32 ${y - 14} 44 ${y - 16} 46 ${y + 3}`, dk2, 4) : '')
        + P(`M34 132C28 108 38 70 34 ${y}C52 ${y + 6} 78 ${y + 6} 106 ${y + 2}C110 30 110 56 122 70C134 86 156 94 182 98C210 103 225 114 226 132Z`, hex,
          S(`M50 ${y}C54 50 52 90 46 134`) + F(`M88 ${y - 4}H110L112 30C112 56 116 66 124 72C134 86 150 92 166 95L158 110C124 108 98 92 92 62Z`, tone(hex, .06), ln) + stitch(`M86 ${y + 4}C88 40 88 58 90 66C98 98 126 112 158 113`) + (w ? S('M186 99C176 106 170 118 170 134') + stitch('M182 98C172 105 166 118 166 134') : L('M150 96C182 98 210 106 220 122C200 126 172 122 146 112', dk2, 3.4) + L('M150 96C182 98 210 106 220 122C200 126 172 122 146 112', lt, 1.4, 'stroke-dasharray="3 2"')) + F(`M28 ${y - 4}H110V${y + 9}H28Z`, tone(hex, -.22), ln) + S('M54 60C64 66 74 66 84 62M54 74C66 80 78 78 88 74', 'opacity=".7"') + (w ? shine('M200 104C211 107 217 112 220 118', 5, .28) : ''))
        + lace(ps, -14, 5, lc, 3) + eyes(ps, -17, 6, w ? '#8d9096' : '#cda85a')
        + (w ? P('M24 130H228C232 134 231 142 228 146L222 150H118L112 143H88L84 150H28C23 146 22 138 24 130Z', tone(hex, -.6), L('M26 134H226', '#8d8676', 1.1, 'stroke-dasharray="2.6 2"') + [34, 46, 58, 70, 124, 138, 152, 166, 180, 194, 208].map(x => L(`M${x} 142v9`, 'rgba(255,255,255,.35)', 2)).join('')) : P('M24 130H228C232 134 231 144 224 150H28C22 146 21 138 24 130Z', '#efe9da', L('M26 134H226', '#b89a6a', 1.2, 'stroke-dasharray="2.6 2"') + L('M20 143H232', '#c9c0a9', 1))); }
    if (t === 'desert') return F('M88 66L98 46C106 42 115 45 118 54L126 78L104 92Z', dk, ln)
        + P('M30 134C24 112 30 84 32 58C48 64 68 66 88 62L104 54C112 76 126 92 150 101C168 107 184 108 198 111C214 115 223 123 224 134Z', hex, F('M20 50H88L104 54C112 76 122 88 138 96C132 112 118 120 100 122C96 128 95 132 95 138H20Z', tone(hex, .06), ln) + stitch('M98 136C99 129 101 126 104 125C122 123 136 114 142 99') + stitch('M36 64C52 70 70 71 86 68') + S('M50 64C54 90 54 114 50 134') + [[60, 90], [74, 104], [66, 116], [160, 116], [180, 122], [200, 120], [110, 106], [84, 82]].map(([x, y]) => L(`M${x} ${y}l4 -1.5`, dk, 1.2)).join(''))
        + L('M32 58C48 64 68 66 88 62', lin, 3) + lace([[110, 68], [117, 81]], -13, 8, tone(hex, -.35), 3) + eyes([[110, 68], [117, 81]], -15, 10, tone(hex, -.55)) + P('M24 132H223C227 135 227 144 222 150H29C23 146 22 138 24 132Z', '#d9b887', [138, 143].map(y => L(`M20 ${y}H230`, '#b08e5c', 1, 'stroke-dasharray="7 3"')).join(''));
    // ── 여성 부츠
    if (t === 'western') return P('M36 -52C48 -46 58 -40 84 -34C110 -40 120 -46 134 -52C136 -6 120 28 121 62C126 86 152 98 184 108C206 114 226 126 232 142H120C92 134 62 126 30 124C28 108 40 92 42 70C46 28 34 -8 36 -52Z', hex,
        stitch('M44 -40C60 -28 72 -24 84 -22C98 -25 112 -30 127 -40') + ['M84 -8C62 -10 54 6 62 22C68 34 80 30 84 44C88 30 100 34 106 22C114 6 106 -10 84 -8Z', 'M84 2C70 2 66 12 72 20C76 26 82 24 84 32C86 24 92 26 96 20C102 12 98 2 84 2Z'].map(d => L(d, lum(hex) < .3 ? tone(hex, .42) : tone(hex, .4), 1.5)).join('') + S('M42 72C70 84 98 80 121 64M80 82C74 100 72 114 72 126') + F('M150 144C152 122 166 108 186 109C210 116 226 128 234 146Z', tone(hex, -.1), ln) + shine('M196 120C210 125 219 132 224 138', 4, .3)) + L('M40 -46l-2 16M130 -46l2 16', dk2, 6) + F('M30 123C46 124 62 127 76 130L68 150H40Z', tone(hex, -.55), ln) + F('M76 130C92 133 108 138 120 142H232Q234 148 228 148H118C102 141 90 138 75 135Z', '#8b6540', '#5d4026');
    if (t === 'midboots') return P('M38 -18C40 20 48 46 42 78C38 98 28 108 29 122C60 124 92 132 118 144H221C224 132 206 120 182 112C150 102 126 92 121 70C120 40 130 16 130 -18Q84 -12 38 -18Z', hex, stitch('M38 -9Q84 -2 130 -9') + L('M70 -16C74 40 72 90 64 124', '#b9bcc2', 2.6) + L('M65 -16C69 40 67 90 59 124M75 -16C79 40 77 90 69 124', ln, 1) + shine('M96 4C96 30 98 50 98 66', 7) + shine('M176 116C194 121 206 128 213 136', 5, .28) + S('M118 66C108 72 100 72 92 70M124 82C112 88 104 88 95 86', 'opacity=".75"')) + F('M29 121C46 122 62 125 78 130L74 150H34Z', tone(hex, -.5), ln) + F('M78 130C94 134 106 139 118 144H222Q225 150 218 150H120C104 144 92 138 77 134Z', tone(hex, -.55), ln);
    if (t === 'heelboot') return P('M34 24C36 60 28 92 30 112C62 114 92 126 120 143H222C226 134 212 122 188 115C156 106 130 92 124 66C121 50 124 36 124 24Q78 32 34 24Z', hex, L('M72 28C76 60 74 92 66 114', '#b9bcc2', 2.4) + L('M67 28C71 60 69 92 61 114M77 28C81 60 79 92 71 116', ln, 1) + shine('M96 40C96 58 98 72 102 82', 6) + shine('M182 120C198 125 208 131 214 137', 5, .3) + S('M122 72C112 78 104 78 97 76', 'opacity=".75"')) + F('M30 111C46 112 62 116 76 121L70 150H38C38 134 34 122 30 111Z', tone(hex, -.45), ln) + F('M76 121C94 127 106 135 119 143H223Q225 149 218 149H121C104 138 92 130 75 125Z', tone(hex, -.55), ln);
    // ── 여성 구두·힐
    const heel = F('M29 108C40 109 53 113 64 118C50 127 45 138 44 150H36C36 134 33 120 29 108Z', tone(hex, -.22), ln), hsole = L('M30 111C60 113 90 127 120 144C150 150 194 150 227 148', tone(hex, -.55), 2.4);
    if (t === 'slingback') return heel + F('M30 108C60 111 92 122 120 138L150 118C120 118 80 114 46 104Z', '#e6cfb2', ln) + P('M96 132C110 116 132 112 156 117C168 119 182 121 198 126C216 131 230 141 227 147C194 149 150 149 120 143C112 139 104 135 96 132Z', hex, shine('M168 125C186 128 200 133 210 140', 5, .3)) + P('M28 111C26 100 28 92 32 88C42 98 54 108 68 116Z', hex) + L('M32 92C50 80 80 84 120 114', ln, 7) + L('M32 92C50 80 80 84 120 114', hex, 4.8) + `<circle cx="104" cy="101" r="4" fill="none" stroke="#cda85a" stroke-width="2.2"/>` + hsole;
    if (t === 'maryjane') return F('M33 101C80 104 130 108 166 116C140 124 70 126 42 106Z', '#e6cfb2', ln) + P('M33 101C26 112 26 126 30 136H80L96 143H220C228 138 222 128 204 122C190 118 178 117 166 116C140 126 70 126 42 106C39 102 36 99 33 101Z', hex, shine('M182 124C197 127 206 131 212 136', 4, .34) + stitch('M31 112C60 134 142 132 169 121')) + P('M90 124C92 104 104 90 122 88C132 90 138 100 140 122L126 122C124 106 120 100 116 100C110 102 106 110 105 124Z', hex) + `<rect x="121" y="93" width="11" height="11" rx="2" fill="none" stroke="#cda85a" stroke-width="2.4" transform="rotate(28 126 98)"/>` + F('M30 135H222Q226 143 216 146H96L80 141V150H32Z', tone(hex, -.55), ln);
    if (t === 'heelsandal') return heel + P('M28 106C60 108 92 124 122 140C150 145 196 145 228 143V148C194 151 150 151 119 146C90 130 60 114 30 112Z', '#c9a27a') + P('M150 143C152 124 164 114 180 114C194 116 204 126 206 143Z', hex, stitch('M155 142C158 127 167 119 180 119C191 120 199 129 201 142')) + P('M30 110C24 88 28 62 36 48L46 50C42 70 42 90 46 112Z', hex) + L('M38 63C60 78 92 78 110 63', dk2, 6) + P('M34 58C58 48 88 48 112 58L110 68C88 60 60 60 38 69Z', hex) + `<rect x="78" y="48" width="12" height="15" rx="2" fill="none" stroke="#cda85a" stroke-width="2.6"/>`;
    if (t === 'mule') return F('M30 117C46 119 60 122 74 126L70 150H38Z', tone(hex, -.4), ln) + P('M28 114C62 114 96 124 122 138H224V145H120C92 134 60 124 29 121Z', '#e6cfb2') + P('M84 126C98 102 128 98 156 108C186 116 220 126 228 143C190 147 146 146 118 141C106 136 96 131 84 126Z', hex, shine('M176 121C194 126 206 132 213 137', 5, .3) + stitch('M91 126C104 107 130 104 154 112')) + `<path d="M118 108h16M118 114h16" stroke="#cda85a" stroke-width="2.6"/>` + L('M29 122C60 125 92 135 120 146H227', tone(hex, -.55), 2.4);
    // ── 샌들·슬리퍼
    const cork = P('M22 130C56 126 84 133 118 136C160 140 198 134 226 127C232 134 231 144 222 150H32C21 149 17 139 22 130Z', '#c49a6c', F('M10 143H240V154H10Z', '#3d342d') + [40, 60, 84, 110, 134, 158, 182, 204].map((x, i) => `<circle cx="${x}" cy="${137 + i % 3}" r="1.2" fill="#8b6540"/>`).join('')), bk = (x, y, r = 0) => `<rect x="${x}" y="${y}" width="13" height="16" rx="2.5" fill="none" stroke="#cda85a" stroke-width="2.8" transform="rotate(${r} ${x + 6} ${y + 8})"/>`;
    if (t === 'corkslide') return cork + P('M84 138C84 112 92 92 110 84C126 86 134 104 136 140Z', hex, stitch('M89 137C89 114 96 98 110 90C122 92 128 108 130 138')) + P('M142 140C143 118 152 104 168 100C184 103 194 118 197 136Z', hex, stitch('M147 139C148 121 156 110 168 106C180 109 188 121 191 135')) + bk(103, 98, 8) + bk(162, 112, 8);
    if (t === 'slide') return P('M20 124C24 118 32 120 40 124C76 136 130 136 180 130C200 127 214 122 226 120C234 128 234 142 224 150H34C20 150 14 136 20 124Z', tone(hex, -.12), L('M16 138C70 146 160 146 234 136', dk2, 1.4) + [150, 165, 180, 195].map(x => L(`M${x} 146v6`, dk2, 2)).join('')) + P('M98 138C98 104 116 82 146 80C180 84 200 104 204 130C170 138 132 140 98 138Z', hex, stitch('M104 133C105 106 121 88 146 86C176 90 193 107 198 126') + F('M112 118C124 104 150 100 178 108L184 118C160 112 134 114 114 126Z', lt, ln) + shine('M122 98C130 92 140 90 150 91', 5));
    if (t === 'flipflop') return P('M20 132C60 128 90 136 124 138C166 140 200 136 226 131C232 137 230 146 222 150H32C20 149 16 138 20 132Z', tone(hex, .1), L('M14 141C80 146 160 146 236 140', dk2, 1.6)) + P('M88 138C98 112 126 98 156 96C166 97 172 104 176 116L180 135L172 136L166 118C163 110 158 107 152 107C130 110 112 122 102 139Z', hex, shine('M112 118C126 108 140 103 152 102', 3, .3)) + F('M170 128h10v9h-10Z', dk, ln);
    if (t === 'sportsandal') return P('M36 134C30 108 32 84 38 70L52 70C50 92 52 114 56 134Z', hex) + P('M38 66C62 58 92 58 116 66L120 82C94 74 64 74 40 84Z', hex, F('M72 54H100V84H72Z', dk, ln)) + P('M66 134C76 104 92 84 108 72L122 80C112 98 104 116 102 136Z', hex, stitch('M73 133C82 107 96 89 110 78')) + P('M134 136C134 112 146 98 166 96C188 98 202 112 206 134Z', hex, F('M150 90H176V140H150Z', dk, ln) + stitch('M139 135C140 116 149 103 166 101C184 103 196 115 201 133')) + `<rect x="104" y="94" width="12" height="9" rx="2" fill="${dk2}" stroke="${ln}"/>`
        + P('M18 126C24 120 34 124 44 128C80 136 150 136 190 130C206 127 216 122 226 118C236 124 236 140 226 146L220 150H34C18 148 12 134 18 126Z', '#3b3b40', L('M14 134C70 142 160 142 236 130', hex, 2.4) + [30, 46, 62, 78, 150, 166, 182, 198, 214].map(x => L(`M${x} 143v8`, '#8a8a90', 2.4)).join(''));
    // ── 패딩·퍼 / 장화 / 기타
    if (t === 'padding') return F('M32 88C60 76 96 74 120 80L118 96L40 104Z', tone(hex, -.45), ln) + P('M26 134C20 116 24 98 32 88C44 96 62 98 82 94C96 90 104 78 118 74C130 76 138 84 150 90C184 94 216 108 224 134Z', hex, ['M60 97C70 108 74 122 72 136', 'M96 88C110 102 116 120 114 136', 'M126 76C146 94 156 116 156 136', 'M160 92C184 104 196 120 197 136'].map(d => L(d, ln, 1.8) + L(d, '#fff', 4, 'opacity=".16" transform="translate(5 1)"')).join('') + shine('M40 106C48 110 52 116 54 124')) + L('M32 88C44 96 62 98 82 94C96 90 104 78 118 74', dk2, 5) + P('M22 130H225C230 134 229 144 222 150H30C21 147 19 138 22 130Z', '#33333a', [36, 54, 72, 90, 108, 126, 144, 162, 180, 198].map(x => L(`M${x} 143v8`, '#7b7b82', 2.6)).join('') + L('M20 137H230', '#7b7b82', 1));
    if (t === 'furboot') return P('M34 40C36 80 26 106 28 136H222C224 118 206 106 182 100C152 94 132 82 130 60L130 40Q82 48 34 40Z', hex, S('M84 48C86 80 84 110 82 136') + stitch('M80 48C82 80 80 110 78 134') + F('M20 136V104C34 104 46 114 50 136Z', dk, ln) + [[60, 78], [106, 74], [112, 100], [64, 104], [140, 112], [168, 116], [192, 122], [100, 122]].map(([x, y]) => L(`M${x} ${y}l4 -1.5`, dk, 1.2)).join('')) + furry('M28 24C44 18 116 18 134 24C140 32 140 44 134 52C112 60 50 60 30 52C24 44 24 32 28 24Z', 1.3) + P('M24 133H224C228 137 228 145 222 150H30C23 147 21 139 24 133Z', '#cfae82', L('M20 141H230', '#a2835a', 1));
    if (t === 'rainshort' || t === 'rainlong') { const lg = t === 'rainlong', y = lg ? -72 : 34;
      return P(lg ? 'M38 -72C38 -10 44 30 40 74C36 100 28 112 28 134H224C226 116 208 106 184 100C152 94 128 82 126 58C124 20 136 -20 136 -72Q88 -66 38 -72Z' : 'M34 34C36 72 26 104 28 134H224C226 116 208 106 184 101C154 95 132 86 129 64V34Q82 40 34 34Z', hex, F(`M20 ${y - 6}H146V${y + 13}H20Z`, dk, ln) + F('M144 138C146 118 160 106 182 100C208 106 224 118 228 138Z', lt, ln) + F('M20 138V100C36 104 46 116 48 138Z', lt, ln) + (lg ? S('M86 -58C84 0 86 70 84 134') : F('M66 47C66 74 72 90 84 98C98 90 106 72 106 47Z', tone(hex, -.35), ln)) + shine(lg ? 'M58 -44C60 0 62 30 60 66' : 'M48 56C48 78 44 92 43 106', 8, .34) + shine('M172 108C196 112 210 120 216 128', 6, .42) + S('M124 66C112 74 102 74 94 72', 'opacity=".7"')) + (lg ? F('M124 -52H146V-42H124Z', dk2, ln) + bk(120, -56) : L('M34 40C28 20 46 18 46 36', dk2, 4))
        + P('M22 131H226C231 135 230 144 226 150H112L106 145H88L84 150H28C22 146 20 138 22 131Z', tone(hex, -.4), [34, 48, 62, 76, 124, 140, 156, 172, 188, 204].map(x => L(`M${x} 143v8`, 'rgba(255,255,255,.35)', 2.4)).join('') + L('M20 137H232', tone(hex, .1), 1.4)); }
    if (t === 'boat') { const p2 = [[118, 90], [129, 97]];
      return P(lof, hex, S('M46 100C52 112 54 122 53 134') + L('M132 95C164 99 200 110 213 125C196 128 160 126 128 116', dk2, 3.4) + L('M132 95C164 99 200 110 213 125C196 128 160 126 128 116', lt, 1.6, 'stroke-dasharray="4 2.4"') + S('M96 98C98 112 110 118 128 116') + L('M34 104C52 116 78 119 97 111', '#e9dcc0', 3.2, 'stroke-dasharray="12 5"') + [[36, 105], [50, 112], [67, 116], [84, 115]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#cda85a" stroke="${ln}" stroke-width=".6"/>`).join(''))
        + L('M31 91C46 104 74 108 94 98', lin, 3.4) + lace(p2, -11, 8, '#e9dcc0', 3) + eyes(p2, -13, 10, '#cda85a') + P('M23 132H224C229 135 228 145 221 150H30C22 147 20 139 23 132Z', '#f4f1e9', L('M20 137H230', RUBL, 1, 'stroke-dasharray="3 2"') + [40, 60, 80, 100, 120, 140, 160, 180, 200].map(x => L(`M${x} 146v5`, RUBL, 1.2)).join('')); }
    if (t === 'clog') return cork + F('M96 128C120 128 140 122 150 112L104 100Z', tone(hex, -.45)) + P('M84 137C86 110 104 92 134 90C176 92 218 104 222 131C190 139 130 143 84 137Z', hex, stitch('M90 134C93 113 109 98 134 96C172 98 209 108 215 128') + [[66, 116], [72, 126], [82, 118]].map(() => '').join('') + shine('M160 102C182 106 198 112 206 119', 5)) + P('M88 126C96 108 116 98 140 100L142 113C122 112 108 120 102 134Z', lt, stitch('M94 126C102 113 119 104 138 105')) + bk(112, 99, -12);
    return '';
  }
  // 착용용 정면: 발목 가운데가 0,0 바닥 기준
  function shoes(m, it, hex) {
    const id = it.d.t, ln = lineOf(hex), t = SHOE[id] || id, dk = tone(hex, -.14), lt = tone(hex, .12), wide = m.legW.ankle / m.u / 11.5;
    const f = (d, c = hex, s = ln) => `<path d="${d}" fill="${c}" stroke="${s}" stroke-width=".9" stroke-linejoin="round"/>`, l = (d, c = ln, w = .8, x = '') => L(d, c, w, x);
    const body = 'M-11.5 -29C-12 -21 -15 -15 -15.5 -9C-15.5 -4 -14 -3 -11 -3H17C20.5 -3 21.5 -6 20.5 -10C18.5 -16 13 -20 11.5 -29Q0 -25 -11.5 -29Z';
    const tongue = c => f('M-6 -31Q1 -33.5 7 -31L9.5 -16Q4 -13 -2 -15Z', c), laces = (ys, c) => ys.map((y, i) => l(`M${-6.5 + i * .9} ${y}L${7.8 + i * .7} ${y + .8}`, tone(c, -.35), 2.3) + l(`M${-6.5 + i * .9} ${y}L${7.8 + i * .7} ${y + .8}`, c, 1.5)).join('');
    const thin = f('M-15.8 -4.5Q3 -2.5 20.8 -4.5Q22 -.6 18.5 0H-13Q-16.6 -.6 -15.8 -4.5Z', tone(hex, -.55)), glow = l('M9 -12Q15 -11 17 -7.5', '#fff', 1.6, 'opacity=".3"');
    let g = '', boot = '';
    if (t === 'sneaker') g = f(body) + tongue(lt) + l('M-7.5 -28C-6.5 -20 -5 -14 3 -13.5C10 -14 11.5 -20 8.500 -28') + laces([-27, -23.5, -20, -16.5], lum(hex) > .6 ? '#ffffff' : tone(hex, .7)) + l('M10 -10Q15 -9.500 17.500 -7.500', '#fff', 1.6, 'opacity=".35"') + f('M-15.700 -6Q3 -3.200 20.700 -6Q22 -1 18 0H-12.500Q-17 -1 -15.700 -6Z', RUB, RUBL);
    if (t === 'runner') g = f('M-12 -30C-13 -21 -17 -15 -17.5 -9L-15 -4H20L23 -10C20 -17 13.5 -21 12 -30Q0 -26 -12 -30Z', lt) + f('M-17 -6Q-13 -15 -4 -14.5H9Q18 -15 22.5 -7L20 -4H-15Z', hex) + f('M-12 -30Q-13 -21 -16 -15L-7 -18L-6.5 -29ZM12 -30Q13.5 -21 18 -16L11 -18L8 -29Z', dk) + tongue(hex) + laces([-28, -24.5, -21, -17.5], '#f7f5ef') + f('M-18.5 -9Q3 -4 23.5 -9.5Q26.5 -1.5 20.5 .6H-14Q-21 -1 -18.5 -9Z', RUB, RUBL) + l('M-17.5 -2.2Q3 1 23 -2.4', '#3a3a3f', 1.8) + l('M-17.5 -6Q3 -1.6 23.8 -6.4', RUBL, .7);
    if (t === 'hightop') g = f('M-13 -51C-12.5 -34 -13 -22 -15 -14L-15.5 -5H20.5C21 -13 14.5 -18 13.5 -26C13 -34 13 -42 13 -51Q0 -47 -13 -51Z') + f('M-6 -53Q1 -55.5 7 -53L9.5 -17Q4 -14 -2 -16Z', dk) + l('M-8.5 -49L-4 -15.5M9 -49L11.5 -16') + laces([-48, -43.5, -39, -34.5, -30, -25.5, -21], '#fbfaf5') + f('M-12 -6Q-10 -16 3 -16Q15 -16 18 -6Z', RUB, RUBL) + f('M-15.9 -7.5Q3 -4.5 20.9 -7.5Q22.6 -1 18 0H-12.5Q-17.2 -1 -15.9 -7.5Z', RUB, RUBL) + l('M-15.2 -5Q3 -2.2 20.6 -5', lum(hex) > .9 ? '#c8372f' : hex, 1);
    if (t === 'loafer') g = f('M-12 -21C-15 -15 -16 -9 -15.5 -4H20.5C22 -9 17 -16 12.5 -21Q0 -15 -12 -21Z') + l('M-9.5 -10Q3 -1 15 -10', dk, 1.8) + l('M-9.5 -10Q3 -1 15 -10', ln, .7) + f('M-14 -15.5Q1 -20 16 -15L17 -10Q2 -14.5 -14.8 -10.5Z', lt) + f('M-1 -15.5Q2 -14.2 5 -15.4L4 -13.5H0Z', tone(hex, -.5)) + thin + glow;
    if (t === 'derby') g = f(body) + l('M-12 -8.5Q3 -15.5 17.5 -8.5') + tongue(dk) + f('M-11.5 -29L-6 -28L-2.5 -15.5Q-8 -12 -14.5 -14Q-12 -21 -11.5 -29ZM11.5 -29L7 -28L9 -15.5Q13 -12.5 18 -15Q12.5 -21 11.5 -29Z', lt) + laces([-26.5, -23, -19.5], tone(hex, -.4)) + thin + glow;
    if (t === 'flat') g = f('M-13 -13C-15 -8 -15 -3 -13.5 -.6H18.5C22 -5 17 -11 12 -13Q8 -7.5 1.5 -7.5T-13 -13Z') + f('M1.5 -7.8q-5.5 -3.8 -5.8 -.6q.4 2.8 5.8 .6q5.5 -3.8 5.8 -.6q-.4 2.8 -5.8 .6Z', lt) + l('M-13 -.5H19', tone(hex, -.5), 1.2);
    if (t === 'pump') g = f('M-13.5 -16C-15.5 -9 -15 -3 -9 -1.2Q3 1.4 18 -.8C24.5 -4 19 -12 12.5 -17Q9 -7.5 2 -7.5T-13.5 -16Z') + l('M-9 -1.2Q3 1.8 15 -.8', tone(hex, -.55), 1.2) + glow;
    if (t === 'sandal') g = f('M-15 -5Q3 -2 21 -5Q23.5 -.5 19 .8H-13Q-17 -.2 -15 -5Z', '#c49a6c', '#8b6540') + l('M-15 -.4H21', '#3d342d', 1.8) + f('M-14 -13Q3 -20 17.5 -12L20 -6Q3 -13 -14.5 -7Z') + f('M-12 -25Q0 -21 12 -25L12.5 -30Q0 -26 -12 -30Z') + `<rect x="7" y="-29.5" width="4.5" height="4.5" rx=".8" fill="none" stroke="#cda85a" stroke-width="1.1"/>`;
    // ── 추가 신발 정면
    const low = 'M-12 -21C-15 -15 -16 -9 -15.5 -4H20.5C22 -9 17 -16 12.5 -21Q0 -15 -12 -21Z', solid = c => f('M-15.9 -7Q3 -4 20.9 -7Q22.6 -1 18 0H-12.5Q-17.2 -1 -15.9 -7Z', c, tone(c, -.3)), apron = l('M-9.5 -11Q3 -2 15 -11', dk, 1.8) + l('M-9.5 -11Q3 -2 15 -11', ln, .7), gold = '#cda85a';
    const bkl = (x, y) => `<rect x="${x}" y="${y}" width="4.5" height="4.5" rx=".8" fill="none" stroke="${gold}" stroke-width="1.1"/>`, corkF = f('M-15.5 -5.5Q3 -2.5 21.5 -5.5Q24 -.5 19.5 .8H-13.5Q-17.5 -.2 -15.5 -5.5Z', '#c49a6c', '#8b6540') + l('M-15 -.2H21', '#3d342d', 1.8);
    if (t === 'oxford') g = f(body) + l('M-12 -9Q3 -17 17.5 -9M-11.5 -7.5Q3 -15.5 17.3 -7.5') + l('M.5 -28L4 -14') + laces([-26.5, -23, -19.5], tone(hex, -.4)) + thin + glow;
    if (t === 'tassel') g = f(low) + apron + f('M-7 -18Q1 -14 8 -18L9 -13Q2 -10 -7 -13Z', lt) + l('M1.5 -13L-2 -9.5M1.5 -13L5.5 -9.5', dk, 1) + f('M-3.5 -10h3l1 5h-5ZM4 -10h3l1.2 5h-5Z', lt) + thin + glow;
    if (t === 'monk') g = f(body) + l('M-12 -8.5Q3 -15.5 17.5 -8.5') + f('M-11.8 -27L11.8 -25L13.5 -20.5L-13 -22Z', lt) + f('M-13.2 -20.5L14.5 -18.5L16.5 -14.5L-14.5 -16Z', lt) + bkl(5.5, -25.8) + bkl(7.5, -19.3) + thin + glow;
    if (t === 'german' || t === 'canvas') { const c = t === 'canvas', sd = lum(hex) > .6 ? '#b9b3a6' : tone(hex, .22); g = f(body) + (c ? f('M-12 -6Q-10 -16 3 -16Q15 -16 18 -6Z', RUB, RUBL) : f('M-14 -6Q-11 -15.5 3 -15.5Q16 -15.5 19 -6Z', sd) + f('M-11.5 -29L-6 -28L-2.5 -15.5L-7 -14.5ZM11.5 -29L7 -28L9 -15.5L13 -14.5Z', sd)) + tongue(c ? dk : lt) + laces([-27.5, -24, -20.5, -17], '#fbfaf5') + (c ? solid(RUB) + l('M-15.2 -4.8Q3 -2 20.6 -4.8', lum(hex) > .75 ? '#27345a' : hex, 1) : solid('#b98a55')); }
    if (t === 'chunky') g = f('M-12.5 -33C-13.5 -24 -17 -18 -18 -12L-16 -6H21L24 -13C21 -20 14 -24 12.5 -33Q0 -29 -12.5 -33Z') + f('M-17 -8Q-12 -18 3 -18Q19 -18 23 -8Z', lt) + f('M-12.5 -33Q-13 -24 -17 -17L-7 -20L-6.5 -32ZM12.5 -33Q14 -24 19 -18L11 -20L8 -32Z', dk) + tongue(hex).replace('<path', '<path transform="translate(0 -3)"') + laces([-31, -27.5, -24, -20.5], '#f7f5ef') + f('M-19 -12Q-8 -8 3 -10T24.5 -12.5Q28 -2 21.5 .8H-15Q-22 -1 -19 -12Z', RUB, RUBL) + l('M-18.5 -6.5Q-6 -2.5 5 -5.5T25.5 -6.5', RUBL, 1.1);
    if (t === 'walker' || t === 'workboot') { const w = t === 'walker', H = w ? 66 : 54, ys = []; for (let y = -H + 4; y < -17; y += 5) ys.push(y);
      g = f(`M-13.5 -${H}C-13 -40 -13.5 -24 -15.5 -14V-5H21V-14C16 -20 14.5 -26 14 -34C13.5 -42 13.5 -50 13.5 -${H}Q0 -${H - 4} -13.5 -${H}Z`) + f(`M-6 -${H + 2}Q1 -${H + 4} 7 -${H + 2}L9.5 -17Q4 -14 -2 -16Z`, dk) + (w ? l('M-13 -9.5Q3 -18 18.5 -9.5') : apron.replace(/-11/g, '-12')) + laces(ys, w ? '#1d1d20' : '#e8d9b4') + l(`M-8 -${H - 2}L-4 -16M9 -${H - 2}L11.5 -16`) + solid(w ? tone(hex, -.6) : '#efe9da') + (w ? glow : ''); }
    if (t === 'desert') g = f('M-12.5 -38C-12.5 -26 -15 -16 -15.5 -9L-14 -4H19L20.5 -10C18.5 -17 13 -22 12.5 -38Q0 -34 -12.5 -38Z') + f('M-6 -40Q1 -42 7 -40L9 -20Q4 -17 -2 -19Z', dk) + laces([-34, -28], tone(hex, -.35)) + l('M-13.5 -14Q-5 -14 -2 -19Q4 -16 9 -20Q12 -15 18 -15') + solid('#d9b887');
    if (t === 'slingback') g = f('M-13 -7C-9 -12 -3 -13.5 4 -13.5C13 -13.5 21 -10 21.5 -4Q21 -.6 14 -.4H-6Q-14 -1 -13 -7Z') + l('M-12 -20Q0 -16 12 -20', ln, 2.4) + l('M-12 -20Q0 -16 12 -20', hex, 1.6) + glow;
    if (t === 'maryjane') g = f('M-13 -15C-15.5 -9 -15.5 -4 -14 -1H19C23 -5 18 -13 12 -15Q9 -7.5 2 -7.5T-13 -15Z') + f('M-13 -16.5Q0 -12 12.5 -16.5L13 -13Q0 -8.5 -13.5 -13Z', lt) + bkl(7, -17.5) + l('M-14 -.6H19.5', tone(hex, -.55), 1.8);
    if (t === 'heelsandal') g = f('M-12 -4Q3 -1 19 -4Q21 -.5 17 .5H-10Q-14 0 -12 -4Z', '#c9a27a', '#8b6540') + f('M-12 -8Q3 -14 17 -8L18 -4Q3 -10 -12.5 -4Z') + f('M-12 -28Q0 -24 12 -28L12.3 -32Q0 -28.5 -12 -32Z') + bkl(7, -32);
    if (t === 'mule') g = f('M-14 -10Q-6 -19 3 -19Q14 -19 19.5 -9Q22 -2 15 -.5H-8Q-15 -2 -14 -10Z') + l('M-2 -14.5H8M-2 -12.3H8', gold, 1.2) + glow;
    if (t === 'corkslide') g = corkF + f('M-14 -21Q2 -26 15.5 -20L17 -14Q2 -20 -14.5 -15Z') + f('M-14.5 -12.5Q3 -18 18.5 -11.5L20.5 -5.5Q3 -11 -15 -6Z') + bkl(6, -22) + bkl(8, -14);
    if (t === 'slide') g = f('M-15.5 -7Q3 -4 21.5 -7Q24 -1 19.5 .8H-13.5Q-18 -.5 -15.5 -7Z', tone(hex, -.12)) + f('M-14.5 -17Q2 -23 17 -16.5L21 -6Q3 -10 -15.5 -6Z') + l('M-10 -12.5Q3 -16.5 15 -12', lt, 2.4);
    if (t === 'flipflop') g = f('M-15 -4Q3 -2 21 -4Q23 -.5 19 .6H-13Q-17 0 -15 -4Z', tone(hex, .1)) + l('M-13 -13Q-4 -9 3 -5Q8 -9 17 -10', ln, 3.4) + l('M-13 -13Q-4 -9 3 -5Q8 -9 17 -10', hex, 2.4);
    if (t === 'sportsandal') g = f('M-16 -7Q3 -4 22 -7Q24.5 -1 20 .8H-14Q-18 -.5 -16 -7Z', '#3b3b40', '#222') + f('M-14.5 -13Q3 -19 18.5 -12L20.5 -6Q3 -11 -15 -6.5Z') + f('M-12.5 -29Q0 -25 12.5 -29L13 -22.5Q0 -18.5 -13 -22.5Z') + f('M-3 -21H4V-11.5H-3Z', dk) + f('M-1 -14.5H8V-9.5H-1Z', tone(hex, -.3));
    if (t === 'padding') g = f('M-12.5 -24C-17 -17 -17.5 -10 -16.5 -4H21.5C23.5 -11 18.5 -19 12.5 -24Q0 -18 -12.5 -24Z') + l('M-15 -15Q2 -10 18 -15M-16.5 -9Q2 -3.5 21 -9', ln, 1.1) + l('M-14 -13Q2 -8 17 -13', '#fff', 1.8, 'opacity=".25"') + solid('#33333a');
    if (t === 'boat') g = f(low) + apron + f('M-6.5 -20Q1 -16 7.5 -20L10 -13Q3 -10 -4 -12.5Z', lt) + laces([-17.5, -14.5], '#e9dcc0') + solid('#f4f1e9');
    if (t === 'clog') g = corkF + f('M-14.5 -17Q3 -24 16 -17Q22 -11 20.5 -5.5Q3 -2.5 -15 -5.5Q-16.5 -11 -14.5 -17Z') + f('M-15 -15.5Q3 -21 18 -14.5L19.5 -10.5Q3 -16.5 -15.5 -11Z', lt) + bkl(7, -17);
    if (id === 'ankleheel' || id === 'ballet') g += (id === 'ballet' ? l('M-12 -12Q0 -22 11 -30M12 -12Q2 -22 -11 -30', ln, 2.6) + l('M-12 -12Q0 -22 11 -30M12 -12Q2 -22 -11 -30', hex, 1.8) : '') + f('M-11.5 -29Q0 -25 11.5 -29L11.8 -33Q0 -29.5 -11.5 -33Z') + (id === 'ankleheel' ? bkl(6.500, -33.500) : '');
    if (id === 'kitten') g += `<g transform="translate(3 -7) scale(.2)">${bow(0, 0, 1, lt, ln)}</g>`;
    if (id === 'slipon') g = f(body) + f('M-12 -6Q-9 -20 3 -20Q15 -20 18 -6Z', lt) + f('M-9 -29H9L10 -21Q2 -18 -8 -21Z', lt) + solid(RUB) + l('M-15.200 -4.800Q3 -2 20.600 -4.800', lum(hex) > .75 ? '#27345a' : hex, 1);
    if (id === 'platmary' || id === 'platloafer' || id === 'platcanvas') { const c = id === 'platcanvas' ? RUB : id === 'platloafer' ? '#2b2b30' : tone(hex, lum(hex) > .7 ? -.08 : -.5); g = `<g transform="translate(0 -6)">${g}</g>` + f('M-16 -10.500Q3 -7 21 -10.500Q23.500 -1 18.500 .5H-13Q-18 -1 -16 -10.500Z', c, tone(c, lum(c) < .3 ? .3 : -.3)) + l('M-16 -7.800Q3 -4.500 21.600 -7.800', id === 'platcanvas' ? (lum(hex) > .75 ? '#27345a' : hex) : '#cbb99a', .9); }
    if (id === 'wedge') g = f('M-14.500 -9Q3 -5 20.500 -9Q22.500 -1 18 .5H-12Q-16.500 -1 -14.500 -9Z', '#d6b684', '#a47f4c') + l('M-14.500 -4.500Q3 -1 21 -4.500', '#a47f4c', .9) + f('M-12.500 -11Q3 -19 17.500 -10.500L19 -6Q3 -11 -13.500 -6Z') + f('M-12 -28Q0 -24 12 -28L12.300 -32Q0 -28.500 -12 -32Z') + bkl(7, -32);
    if (id === 'furslide') g = f('M-15.500 -7Q3 -4 21.500 -7Q24 -1 19.500 .8H-13.500Q-18 -.5 -15.500 -7Z', '#d8c3a0', '#a2835a') + `<g transform="scale(.5)">${furry('M-31 -33C-14 -52 20 -52 36 -32L43 -11Q6 -20 -32 -11Z', .8, hex)}</g>`;
    if (it.d.shaft) { const rain = t === 'rainshort' || t === 'rainlong', fur = t === 'furboot';
      g = f('M-14 -34C-13.5 -24 -15 -14 -15.5 -4H20.5C22 -12 15 -18 14 -34Z', hex, hex) + l('M-14 -34C-13.5 -24 -15 -14 -15.5 -4M20.5 -4C22 -12 15 -18 14 -34', ln, 1) + l('M-10 -17Q1 -13 12 -18M-8 -21.5Q1 -18.5 9 -22', ln, .8, 'opacity=".7"') + (fur ? solid('#cfae82') : rain ? f('M-15.5 -5Q-12 -15 3 -15Q17 -15 20.5 -5Z', lt) + solid(tone(hex, -.4)) + l('M8 -12Q15 -11 17 -7', '#fff', 2, 'opacity=".45"') : t === 'western' ? l('M-13 -8Q3 -19 18 -8', tone(hex, .4), .9) + thin + glow : thin + glow);
      const y1 = lerp(m.ankleY, m.kneeY, it.d.shaft), short = it.d.shaft < .5;
      boot = both(s => { const ps = [0, .25, .5, .75, 1].map(k => { const y = lerp(y1, m.ankleY + 4, k), [x, w] = m.legAt(y); return [x, w + (short ? 1.6 : 3.5) * m.u, y]; });
        const o = side(ps.map(p => [p[0] + p[1], p[2]]), s), i = side(ps.map(p => [Math.max(1, p[0] - p[1]), p[2]]), s).reverse(), [x, w, y] = ps[2], X = v => n(200 + s * v);
        const path = `M${pt(o[0])}${curve(o)}L${pt(i[0])}${curve(i)}Z`, sheen = L(`M${X(x - w * .3)} ${n(y1 + 14 * m.u)}V${n(m.ankleY - 12 * m.u)}`, '#fff', 5 * m.u, `opacity="${rain ? .3 : .13}"`), rim = L(`M0 ${n(y1 + 7 * m.u)}H400`, ln, 1);
        const gore = F(`M${X(x + w + 4)} ${n(y1 - 2)}H${X(x + w * .55)}Q${X(x + w * .5)} ${n(y + 6 * m.u)} ${X(x + w + 4)} ${n(m.ankleY + 2)}Z`, tone(hex, -.35), ln), zip = id === 'sockboot' ? ribbed(`M${X(x + w + 4)} ${n(y1 - 2)}H${X(x - w - 4)}v${n(20 * m.u)}H${X(x + w + 4)}Z`, hex, m.u) : L(`M${X(x - w * .7)} ${n(y1)}V${n(m.ankleY)}`, '#b9bcc2', 1.6), lacing = id === 'lacelong' ? Array.from({ length: 11 }, (_, j) => { const yy = lerp(y1 + 12 * m.u, m.ankleY - 6 * m.u, j / 10), q = lerp(x, m.legX.ankle, 1); return L(`M${X(q - 6 * m.u)} ${n(yy)}L${X(q + 6 * m.u)} ${n(yy + 7 * m.u)}M${X(q + 6 * m.u)} ${n(yy)}L${X(q - 6 * m.u)} ${n(yy + 7 * m.u)}`, '#f1ece0', 1.7); }).join('') : '';
        if (t === 'western') { const top = `M${pt(o[0])}${curve(o)}L${pt(i[0])}${curve(i)}Q${X(x)} ${n(y1 + 16 * m.u)} ${pt(o[0])}Z`, sw = tone(hex, .4), c = y; return piece(top, { fill: hex }, hex, [1, .55].map(k => L(`M${X(x)} ${n(c - 14 * k * m.u)}q${n(-s * 13 * k * m.u)} ${n(2 * m.u)} ${n(-s * 8 * k * m.u)} ${n(16 * k * m.u)}q${n(s * 7 * k * m.u)} ${n(4 * m.u)} ${n(s * 8 * k * m.u)} ${n(12 * k * m.u)}q${n(s * 1 * m.u)} ${n(-8 * k * m.u)} ${n(s * 8 * k * m.u)} ${n(-12 * k * m.u)}q${n(s * 5 * k * m.u)} ${n(-14 * k * m.u)} ${n(-s * 8 * k * m.u)} ${n(-16 * k * m.u)}`, sw, 1.1)).join('')); }
        return piece(path, { fill: hex }, hex, t === 'rainlong' ? sheen + rim : t === 'midboots' || t === 'heelboot' ? sheen + zip : fur ? '' : short ? gore + (rain ? sheen : '') : sheen + rim + lacing) + (fur ? furry(`M${pt([o[0][0] + s * 3, o[0][1] - 5 * m.u])}L${pt([o[0][0] + s * 3, o[0][1] + 13 * m.u])}L${pt([i[i.length - 1][0] - s * 3, o[0][1] + 13 * m.u])}L${pt([i[i.length - 1][0] - s * 3, o[0][1] - 5 * m.u])}Z`, m.u) : ''); });
    }
    return both(s => `<g transform="translate(${n(200 + s * m.legX.ankle)} 872) scale(${n(s * m.u * wide * 100) / 100} ${n(m.u * 100) / 100})">${g}</g>`).replace(/^/, boot);
  }
  const sockTop = (m, h) => h <= 1 ? lerp(m.ankleY, m.kneeY, h) : lerp(m.kneeY, m.crotchY, h - 1); // 1=무릎, 2=허벅지 끝
  // 비치는 바탕 위에 얹는 무늬(바탕은 투명)
  function motif(d, hex, z = 1) { // z: 옆면 발처럼 줄여 그리는 곳에서 무늬 크기를 맞춘다
    if (!d.mesh && !d.pt) return null;
    const id = 'k' + (++uid), dk = lum(hex) < .4, ink = d.tights === 1 ? (dk ? '#f3efe4' : tone(hex, -.5)) : dk ? tone(hex, -.25) : lum(hex) > .75 ? hex : tone(hex, -.12);
    const P = (w, h, b) => ({ def: `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${n(z * 100) / 100})">${b}</pattern>`, fill: `url(#${id})` }), S = (q, w, c = ink) => `<path d="${q}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (d.mesh) { const w = d.mesh, h = n(w * 1.25), q = `M0 0L${w} ${h}M${w} 0L0 ${h}`; return P(w, h, S(q, w < 6 ? .75 : w < 12 ? 1.15 : 1.7, hex) + (d.gem ? `<circle cx="${w / 2}" cy="${h / 2}" r="1.500" fill="#f4f7fb" stroke="#9fa6b3" stroke-width=".5"/>` : '')); }
    if (d.pt === 'dot') return P(15, 17, `<circle cx="4" cy="4" r="1.900" fill="${ink}"/><circle cx="11.500" cy="12.500" r="1.900" fill="${ink}"/>`);
    if (d.pt === 'pindot') return P(9, 9, '<circle cx="2.300" cy="2.300" r="1" fill="#f3efe4"/><circle cx="6.800" cy="6.800" r="1" fill="#f3efe4"/>');
    if (d.pt === 'dotlight') return P(19, 21, `<circle cx="5" cy="5" r="2.900" fill="${ink}"/><circle cx="14.500" cy="15.500" r="2.900" fill="${ink}"/>`);
    if (d.pt === 'vline') return P(7.5, 10, S('M3.500 0V10', 1.9));
    if (d.pt === 'hstripe') return P(20, 24, '<rect width="20" height="12" fill="#f3efe4"/>');
    if (d.pt === 'dia') return P(17, 24, S('M8.500 0L17 12L8.500 24L0 12Z', 1.3) + `<path d="M8.500 7L12 12L8.500 17L5 12Z" fill="${ink}"/>`);
    if (d.pt === 'heart') return P(20, 22, [[5, 5], [15, 16]].map(([x, y]) => `<path d="M${x} ${y + 3.6}C${x - 6} ${y - 1} ${x - 2.6} ${y - 4.6} ${x} ${y - 1.5}C${x + 2.6} ${y - 4.6} ${x + 6} ${y - 1} ${x} ${y + 3.6}Z" fill="${ink}"/>`).join(''));
    if (d.pt === 'glitter') return P(13, 15, [[2, 3], [7, 1], [11, 6], [4, 9], [9, 12], [1, 13]].map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="${j % 2 ? .7 : 1.1}" fill="#fff" opacity="${j % 3 ? .55 : .95}"/>`).join(''));
    if (d.pt === 'leopard') return P(26, 28, ['M3 5q3-4 6-1M9 7q0 3-3 3', 'M16 3q4-2 6 2M21 8q-3 3-5 0', 'M9 17q4-3 6 1M14 21q-3 3-6 0', 'M20 18q4-1 4 3M20 24q-3-1-2-4', 'M1 24q3-3 5 0'].map(q => S(q, 2.5)).join(''));
    return P(27, 30, S('M0 0L27 30M27 0L0 30M13.500 0L27 15L13.500 30L0 15Z', .6) + [0, 72, 144, 216, 288].map(a => `<ellipse cx="13.500" cy="9.500" rx="2.900" ry="4.700" fill="${ink}" fill-opacity=".55" stroke="${ink}" stroke-width=".9" transform="rotate(${a} 13.5 15)"/>`).join('') + `<circle cx="13.500" cy="15" r="1.400" fill="#fff" opacity=".5"/><path d="M0 0q5 1 5 6q-5-1-5-6M27 0q-5 1-5 6q5-1 5-6M0 30q5-1 5-6q-5 1-5 6M27 30q-5-1-5-6q5 1 5 6" fill="${ink}"/>`); // 꽃 레이스
  }
  const clipTo = (q, g) => { const id = 'c' + (++uid); return `<clipPath id="${id}"><path d="${q}"/></clipPath><g clip-path="url(#${id})">${g}</g>`; };
  const bez = (a, b, c, d, N = 7) => Array.from({ length: N }, (_, j) => { const t = (j + 1) / N, q = 1 - t; return [0, 1].map(k => q * q * q * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t * t * t * d[k]); });
  // 발 윤곽(발목 바깥 → 바닥 → 발목 안쪽). 다리와 한 선으로 이어져 발목에 이음매가 없다
  function footPts(m, o, i, back) {
    const u = m.u, a = m.legX.ankle, P = (x, y) => [a + x * u, 872 + y * u], c = (p, q) => [p[0], p[1] + q * u];
    if (back) { const l = P(11.8, -4), k = P(-11.8, -4); return [...bez(o, c(o, 7), P(12.6, -13), l), ...bez(l, P(9, .8), P(-9, .8), k), ...bez(k, P(-12.6, -13), c(i, 7), i)]; }
    const t = P(17, -14), e = P(18.5, -.8), h = P(-11.5, -.8);
    return [...bez(o, c(o, 5), P(12.5, -19), t), ...bez(t, P(23, -8), P(23, -2), e), ...bez(e, P(9, 1.6), P(-3, 1.4), h), ...bez(h, P(-15, -4), P(-13, -13), i)];
  }
  const legPts = (m, y1, y2, e, N) => Array.from({ length: N + 1 }, (_, k) => { const y = lerp(y1, y2, k / N), [x, w] = m.legAt(y), q = typeof e === 'function' ? e(y) : e; return [x + w + q, Math.max(.8, x - w - q), y]; });
  // 허리부터 발끝까지의 하체(맨다리·스타킹)
  function lowerBody(m, t, e, back, nofoot) {
    const ps = legPts(m, m.crotchY + 8 * m.u, nofoot ? m.ankleY - 7 * m.u : m.ankleY, e, 11), o = [[m.wAt(t) + e, t], [m.wAt((t + m.hipY) / 2) + e, (t + m.hipY) / 2], [m.hip + e, m.hipY], ...ps.map(p => [p[0], p[2]])], i = ps.map(p => [p[1], p[2]]), z = o[o.length - 1], w = i[i.length - 1];
    const h = [...o, ...(nofoot ? [w] : footPts(m, z, w, back)), ...i.slice(0, -1).reverse()], R = side(h, 1), G = side(h, -1).reverse();
    return `M${pt(R[0])}${curve(R)}L200 ${n(m.crotchY + 1 * m.u)}L${pt(G[0])}${curve(G)}Z`;
  }
  // 가장자리로 갈수록 짙어지는 음영: 둥근 다리의 입체감, 비치는 스타킹의 옆선
  const rimShade = (path, c, k, u) => clipTo(path, [[17, .22], [11, .26], [6, .3], [3, .3]].map(([w, o]) => L(path, c, w * u, `opacity="${n(o * k * 100) / 100}"`)).join(''));
  const softLight = (ps, k, u) => { const q = `M${pt(ps[0])}${curve(ps)}`; return [[11, .1], [7, .13], [3.5, .16]].map(([w, o]) => L(q, '#fff', w * u, `opacity="${n(o * k * 100) / 100}"`)).join(''); };
  // 양말 한 짝의 표면. 앞·옆·뒤와 옷장 그림이 함께 쓴다. G(y): 그 높이의 [왼쪽, 오른쪽] x
  function sockSkin(path, d, hex, G, y1, y2, u, mt, extra = '') {
    if (d.fur) return furry(path, u, hex);
    const ln = lineOf(hex), dk = lum(hex) < .4, deep = tone(hex, dk ? -.45 : -.38), bar = lum(hex) > .6 ? '#27345a' : '#f6f3ea', c = d.pat ? cloth({ d }, hex) : { fill: hex, defs: '' };
    const arc = (y, k = 5, t = 0) => { const [a, b] = G(y); return `M${n(a - 2)} ${n(y - t)}Q${n((a + b) / 2)} ${n(y + k * 2 * u)} ${n(b + 2)} ${n(y + t)}`; }, cuff = (d.warm ? 11 : d.h > .7 ? 11 : d.h > .3 ? 14 : 7) * u; let i = '';
    if (!d.pat && !d.mesh && !d.op && !d.pt) i += Array.from({ length: 22 }, (_, j) => { const f = t => y => { const [a, b] = G(y); return lerp(a, b, t); }, g = f((j + .5) / 22); return L(`M${n(g(y1))} ${n(y1)}L${n(g(lerp(y1, y2, .5)))} ${n(lerp(y1, y2, .5))}L${n(g(y2))} ${n(y2)}`, ln, .6, 'opacity=".2"'); }).join(''); // 편직 결
    if (d.x && d.x.includes('cuffband')) i += L(arc(y1 + 6 * u), tone(hex, -.2), 16 * u);
    if (!d.mesh && !d.lace) i += (d.pat === 'ribknit' || d.pat === 'cable' ? '' : Array.from({ length: 13 }, (_, j) => { const [a, b] = G(y1), x = lerp(a, b, (j + .5) / 13), k = 1 - Math.abs(j - 6) / 6.5; return L(`M${n(x)} ${n(y1 - 1)}v${n(cuff + 5 * u * k)}`, ln, 1, 'opacity=".5"'); }).join('')) + L(arc(y1 + cuff), ln, 1.1, 'opacity=".8"');
    if (d.bars) i += [6, 15].map(k => L(arc(y1 + cuff + k * u), bar, 5 * u)).join('');
    if (d.slouch) for (let y = y1 + cuff + 7 * u, j = 0; y < y2 - 5 * u; y += 10.5 * u, j++) { const t = (j % 2 ? 2.6 : -2.6) * u; i += L(arc(y + 2.5 * u, 5, t), deep, 5 * u, 'opacity=".16"') + L(arc(y, 5, t), ln, 1.1, 'opacity=".85"') + L(arc(y - 3.5 * u, 5, t), '#fff', 3 * u, `opacity="${dk ? .1 : .4}"`); }
    if (d.warm) i += L(arc(y2 - 8 * u), ln, 1.1, 'opacity=".8"');
    const [ax, bx] = G(lerp(y1, y2, .5)), body = piece(path, c, hex, i + extra + (d.op ? '' : rimShade(path, deep, dk ? .75 : lum(hex) > .8 ? .36 : .5, u)));
    const lace = d.lace ? clipTo(path, [0, 6, 12].map(k => L(arc(y1 + k * u), hex, 8 * u)).join('') + L(arc(y1 + 4 * u), tone(hex, dk ? .4 : -.3), 1.2) + L(arc(y1 + 11 * u), tone(hex, dk ? .42 : -.26), 5 * u, `stroke-dasharray=".1 ${n(7 * u)}"`) + L(arc(y1 + 21 * u), hex, 8 * u, `stroke-dasharray=".1 ${n(7 * u)}"`)) : '';
    return (c.defs || '') + (d.mesh ? L(path, hex, 1.1) + clipTo(path, [0, 3].map(k => L(arc(y1 + k * u), hex, 6 * u)).join('')) : d.op ? `<g opacity="${d.op}">${body}</g>` + rimShade(path, hex, .8, u) : body) + (mt ? F(path, mt.fill) : '') + lace;
  }
  const frillAt = (x0, x1, y, u, hex) => { const k = 6, w = (x1 - x0 + 8 * u) / k; let q = `M${n(x0 - 1 * u)} ${n(y)}L${n(x0 - 4 * u)} ${n(y + 11 * u)}`; for (let j = 0; j < k; j++) q += `q${n(w / 2)} ${n(6 * u)} ${n(w)} 0`; return F(q + `L${n(x1 + 1 * u)} ${n(y)}Z`, tone(hex, lum(hex) < .4 ? .1 : -.03), lineOf(hex)) + Array.from({ length: k - 1 }, (_, j) => L(`M${n(lerp(x0, x1, (j + 1) / k))} ${n(y + 1 * u)}L${n(x0 - 4 * u + w * (j + 1))} ${n(y + 10 * u)}`, lineOf(hex), .9)).join(''); };
  const LOW = { front: 'M-12.6 -14Q0 -5 13.5 -17C17 -13 22 -8 19 -1Q4 2 -12 -1Q-13.6 -7 -12.6 -14Z', back: 'M-11.8 -13Q0 -9 11.8 -13L11.5 -4Q0 2 -11.5 -4Z', side: 'M24 112C50 122 96 120 128 106C158 116 190 120 210 129C226 138 222 150 200 150L48 149C36 150 26 147 24 134Z' };
  function socks(m, it, hex, back) {
    const d = it.d, u = m.u, ln = lineOf(hex), dk = lum(hex) < .4, deep = tone(hex, dk ? -.45 : -.38), at = g => both(s => `<g transform="translate(${n(200 + s * m.legX.ankle)} 872) scale(${n(s * m.u * 100) / 100} ${n(m.u * 100) / 100})">${g}</g>`);
    if (d.under) return socks(m, { d: d.under }, COLORS[d.under.c][1], back) + socks(m, { d: Object.assign({}, d, { under: 0 }) }, hex, back);
    if (d.low) return at(F(back ? LOW.back : LOW.front, hex, ln) + L(back ? 'M-11 -11.500Q0 -7.500 11 -11.500' : 'M-11.500 -12Q0 -3.500 13 -14.500', tone(hex, dk ? .25 : -.2), 1.4));
    const mt = motif(d, hex); let g = mt ? mt.def : '';
    // 발끝(앞)·뒤꿈치(뒤)의 봉제선
    const toe = s => { const X = v => n(200 + s * (m.legX.ankle + v * u)), Y = v => n(872 + v * u); return back ? F(`M${X(-13)} ${Y(-17)}Q${X(0)} ${Y(-24)} ${X(13)} ${Y(-17)}V${Y(4)}H${X(-13)}Z`, deep).replace('/>', ` opacity="${dk ? .3 : .16}"/>`) + L(`M${X(-13)} ${Y(-17)}Q${X(0)} ${Y(-24)} ${X(13)} ${Y(-17)}`, ln, 1, 'opacity=".7"') : F(`M${X(-14)} ${Y(-6)}Q${X(4)} ${Y(-12.5)} ${X(23)} ${Y(-8)}V${Y(4)}H${X(-14)}Z`, deep).replace('/>', ` opacity="${dk ? .3 : .16}"/>`) + L(`M${X(-14)} ${Y(-6)}Q${X(4)} ${Y(-12.5)} ${X(23)} ${Y(-8)}`, ln, 1, 'opacity=".7"'); };
    const crease = s => { const X = v => n(200 + s * (m.legX.ankle + v * u)), Y = v => n(m.ankleY + v * u); return L(`M${X(-10)} ${Y(-5)}Q${X(-4)} ${Y(0)} ${X(3)} ${Y(-2)}M${X(11)} ${Y(1)}Q${X(5)} ${Y(5)} ${X(-3)} ${Y(4)}`, ln, 1.1, 'opacity=".55"'); };
    if (d.tights) { // 스타킹·타이츠: 다리 전체
      const t = m.waistY + 12 * u, p = lowerBody(m, t, 1.1, back, d.nofoot), c = d.pat ? cloth(it, hex) : { fill: hex, defs: '' }, bw = (d.fleece ? 17 : 9) * u, sheer = d.tights < .8, wv = m.wAt(t) + 2;
      const lit = k => both(s => softLight([.05, .25, .45, .62, .8, .95].map(q => { const y = lerp(m.crotchY, m.ankleY, q), [x, w] = m.legAt(y); return [200 + s * (x + w * .12), y]; }), k, u));
      g += (c.defs || '') + `<g opacity="${d.tights}">${F(p, c.fill)}${F(p, 'url(#SHADE)')}</g>` + (mt ? F(p, mt.fill) : '') + rimShade(p, sheer ? hex : deep, d.mesh ? .3 : sheer ? .95 : dk ? .8 : .6, u) + L(p, ln, d.mesh ? .9 : 1.2, `opacity="${d.mesh ? 1 : Math.min(1, d.tights + .25)}"`)
        + clipTo(p, L(`M${n(200 - wv)} ${n(t + bw / 2)}Q200 ${n(t + bw / 2 + 6 * u)} ${n(200 + wv)} ${n(t + bw / 2)}`, tone(hex, dk ? .1 : -.16), bw)) + (d.gloss ? lit(1.5) : d.pt || d.mesh ? '' : lit(sheer ? .6 : dk ? .22 : .5)) + (sheer || d.nofoot || d.pt || d.pat ? '' : both(crease));
      if (d.fleece) g += furry(`M${n(200 - m.wAt(t) - 2)} ${n(t - 5 * u)}Q200 ${n(t)} ${n(200 + m.wAt(t) + 2)} ${n(t - 5 * u)}v${n(9 * u)}Q200 ${n(t + 9 * u)} ${n(200 - m.wAt(t) - 2)} ${n(t + 4 * u)}Z`, u * .7, '#d9d2c4');
      if (d.nofoot) g += both(s => { const [q, w] = m.legAt(m.ankleY - 10 * u); return L(`M${n(200 + s * (q - w - 1))} ${n(m.ankleY - 11 * u)}Q${n(200 + s * q)} ${n(m.ankleY - 7 * u)} ${n(200 + s * (q + w + 1))} ${n(m.ankleY - 11 * u)}`, tone(hex, dk ? .28 : -.3), 1.4); });
      if (d.stirrup) g += at(F('M-11.500 -36C-13 -22 -13.500 -12 -12.500 -2L-6 -1C-7 -12 -6 -24 -5 -36ZM11.500 -36C11 -26 9 -16 9.500 -2L4 -1C3.500 -14 4.500 -26 5 -36Z', hex, ln));
      if (d.two) g += socks(m, { d: { h: 1.2 } }, hex, back) + both(s => { const y = sockTop(m, 1.2), [q, w] = m.legAt(y); return bow(200 + s * q, y + 5 * u, .3 * u, hex, ln); });
      if (d.back && back) g += both(s => { const ps = Array.from({ length: 9 }, (_, j) => { const y = lerp(m.crotchY + 8 * u, m.ankleY, j / 8); return [m.legAt(y)[0], y]; }), q = side(ps, s), sc = tone(hex, dk ? -.55 : -.42); return L(`M${pt(q[0])}${curve(q)}V${n(872 - 6 * u)}`, sc, 2.2 * u) + (d.back === 2 ? bow(q[7][0], q[7][1], .42 * u, tone(hex, -.2), ln) : F(`M${n(q[8][0] - 6 * u)} ${n(872 - 5 * u)}L${n(q[8][0])} ${n(m.ankleY - 10 * u)}L${n(q[8][0] + 6 * u)} ${n(872 - 5 * u)}Z`, sc).replace('/>', ' opacity=".75"/>')); });
      return g;
    }
    const y1 = sockTop(m, d.h), y2 = d.nofoot ? m.ankleY + 6 * u : m.ankleY, N = d.slouch ? 28 : Math.max(3, Math.round(d.h * 6)), ex = d.ex ? d.ex * u : 1.6;
    const e = y => { const v = (y - y1) / (y2 - y1); return ex * (d.fur ? .75 + .4 * Math.sin(v * Math.PI) : 1) + (d.slouch || 0) * .8 * u * Math.abs(Math.sin((y - y1) / (10.5 * u) * Math.PI / 1.02)) * Math.min(1, v * 5) * (d.nofoot ? 1 : Math.min(1, (1 - v) * 4)); };
    return g + both(s => { const ps = legPts(m, y1, y2, e, N), o = ps.map(p => [p[0], p[2]]), i = ps.map(p => [p[1], p[2]]), z = o[N], w = i[N], h = [...o, ...(d.nofoot ? [[(z[0] + w[0]) / 2, z[1] + 4 * u], w] : footPts(m, z, w, back)), ...i.slice(0, -1).reverse()], q = side(h, s);
      const G = y => { const [x, w2] = m.legAt(Math.min(y, m.ankleY)), v = e(Math.min(Math.max(y, y1), y2)); return [200 + s * x - w2 - v, 200 + s * x + w2 + v]; }, [a, b] = G(y1);
      return sockSkin(`M${pt(q[0])}${curve(q)}Q${n((a + b) / 2)} ${n(y1 + 5 * u)} ${pt(q[0])}Z`, d, hex, G, y1, y2, u, mt, d.nofoot || d.mesh ? '' : toe(s) + (d.slouch || d.op ? '' : crease(s))) + (d.frill ? frillAt(a, b, y1 - 1 * u, u, hex) : ''); });
  }
  // 옷장 그림: 실제 상품 사진처럼 펼쳐 놓은 한 켤레
  function sockFlat(d, hex) {
    const ln = lineOf(hex), dk = lum(hex) < .4, deep = tone(hex, dk ? -.45 : -.38);
    if (d.low) { const one = `<path d="M34 78C48 66 70 70 88 84C110 98 140 96 158 84C184 78 214 84 226 102C234 118 222 130 200 130H58C36 130 24 100 34 78Z" fill="${hex}" stroke="${ln}" stroke-width="1.6"/>` + F('M42 80C54 72 70 76 86 89C110 104 140 102 158 91C140 88 108 86 90 80C72 70 54 70 42 80Z', deep).replace('/>', ' opacity=".45"/>') + L('M37 84C52 74 70 79 86 92C110 107 142 105 162 91', tone(hex, dk ? .3 : -.16), 2.4) + L('M190 86C182 98 182 116 190 130M58 130C60 116 52 104 36 100', ln, 1.1, 'opacity=".7"') + L('M70 116H176', '#fff', 7, 'opacity=".16"');
      return { v: '6 26 240 128', g: `<g transform="translate(14 -34)">${one}</g>` + one }; }
    const h = d.h, T = h <= 1 ? 156 - h * 230 : -74 - (h - 1) * 150, A = 150, W = y => { const v = (A - y) / 230; return 23 + (v < .62 ? v * 24 : 14.9 + Math.sin(Math.min(1, (v - .62) / .3) * Math.PI) * 3 + Math.max(0, v - .9) * 12); }, sl = y => d.slouch ? d.slouch * 1.5 * Math.abs(Math.sin((y - T) / 10.5 * Math.PI / 1.02)) * Math.min(1, (y - T) / 14) * Math.min(1, (A - y) / 20) : 0;
    const G = y => { const w = W(Math.min(y, A)) + sl(y); return [90 - w, 90 + w]; }, N = d.slouch ? 40 : 9, ys = Array.from({ length: N + 1 }, (_, k) => lerp(T, A, k / N)), F1 = ys.map(y => [G(y)[1], y]), B1 = ys.map(y => [G(y)[0], y]), f = F1[N], b = B1[N];
    const toe = [205, 208], q = [...F1, ...bez(f, [114, 164], [128, 168], [150, 170]), ...bez([150, 170], [176, 172], [198, 170], [214, 180]), ...bez([214, 180], [226, 190], [222, 207], toe), ...bez(toe, [170, 211], [140, 205], [112, 208]), ...bez([112, 208], [80, 213], [60, 200], [60, 180]), ...bez([60, 180], [60, 168], [67, 160], b), ...B1.slice(0, -1).reverse()];
    const path = `M${pt(q[0])}${curve(q)}Q90 ${n(T + 8)} ${pt(q[0])}Z`, mt = motif(d, hex), op = `opacity="${dk ? .32 : .15}"`, patch = q2 => F(q2 + 'Z', deep).replace('/>', ` ${op}/>`);
    const rib = Array.from({ length: 5 }, (_, j) => L(`M${n(62 + j * 6)} ${n(186 - j * 5)}Q${n(74 + j * 5)} ${n(192 - j * 2)} ${n(88 + j * 4)} ${n(208 - j)}`, ln, .7, 'opacity=".28"')).join('');
    const extra = d.mesh ? '' : patch('M50 166Q84 172 100 214H40') + L('M58 167Q86 173 101 210', ln, 1.1, 'opacity=".75"') + rib + patch('M190 160Q178 188 188 216H240V160') + L('M191 168Q180 188 188 211', ln, 1.1, 'opacity=".75"') + (d.slouch || d.op ? '' : L('M112 150Q100 158 86 156M116 160Q104 168 92 167M70 146Q78 150 86 149', ln, 1.1, 'opacity=".45"')) + softLight([[100, T + 26], [99, lerp(T, A, .6)], [101, 150], [124, 184], [168, 190]], d.op ? .7 : dk ? .22 : .6, 2.2);
    const one = () => sockSkin(path, d, hex, G, T, A, 1.25, mt, extra) + (d.frill ? frillAt(...G(T), T, 1.5, hex) : '');
    const dx = 30, dy = -9; return { v: `${n(44 - (d.frill ? 8 : 0))} ${n(T + dy - 10)} ${n(222 + (d.frill ? 8 : 0))} ${n(232 - T - dy)}`, g: (mt ? mt.def : '') + `<g transform="translate(${dx} ${dy})">${one()}</g><path d="${path}" fill="#000" opacity=".12" transform="translate(4 1)"/>` + (d.op || d.mesh ? `<path d="${path}" fill="#f2f0ec" opacity="${d.mesh ? .8 : .55}"/>` : '') + one() };
  }
  const FOOT = 'M-11 -34C-12 -20 -14 -8 -12 -1Q4 2 19 -1C23 -7 16 -14 11 -21Q10 -28 11 -34Z';

  // 머리 기준 좌표: 중심 0,0 / 반폭 37 / 반높이 50
  const HAIR_BACK = {
    bob: 'M-42 -8C-46 -54 -20 -60 0 -60C20 -60 46 -54 42 -8C48 20 47 40 43 52Q0 62 -43 52C-47 40 -48 20 -42 -8Z',
    long: 'M-42 -8C-46 -54 -20 -60 0 -60C20 -60 46 -54 42 -8C52 40 54 90 48 128Q0 140 -48 128C-54 90 -52 40 -42 -8Z',
    tied: 'M26 -44C50 -58 66 -38 60 -4C57 20 62 34 54 50C46 34 44 8 34 -12Z',
    curly: 'M-44 30C-62 22 -58 2 -52 -6C-62 -28 -46 -46 -34 -48C-26 -68 -6 -66 2 -64C18 -70 36 -62 38 -48C54 -44 58 -24 52 -8C60 6 58 24 44 30Z' };
  const FRINGE = 'M-39 0C-46 -50 -22 -60 2 -59C30 -60 46 -44 39 0C37 -14 34 -22 29 -29C12 -20 -10 -22 -22 -34C-29 -26 -36 -16 -39 0Z';
  const HAIR_FRONT = {
    short: 'M-39 -2C-47 -48 -24 -64 4 -62C32 -62 46 -44 39 -2L35 -4C35 -18 32 -26 26 -31C12 -24 -8 -26 -22 -36C-30 -28 -34 -18 -35 -4Z',
    bob: 'M-42 34C-50 -40 -24 -60 0 -60C24 -60 50 -40 42 34C36 26 38 -4 27 -32C10 -20 -14 -20 -27 -32C-38 -4 -36 26 -42 34Z',
    long: 'M-43 70C-48 -40 -24 -60 0 -60C24 -60 48 -40 43 70C34 40 38 -6 2 -45C-38 -6 -34 40 -43 70Z',
    tied: FRINGE, curly: 'M-40 0C-54 -14 -46 -30 -40 -34C-40 -52 -22 -58 -14 -56C-4 -66 14 -64 18 -56C32 -60 42 -44 40 -34C50 -26 48 -10 40 0C38 -16 32 -24 24 -26C14 -18 4 -28 -4 -24C-14 -18 -24 -28 -28 -24C-35 -18 -38 -10 -40 0Z',
    none: '' };
  const bow = (x, y, k, h, l) => `<g transform="translate(${x} ${y}) scale(${k})">` + both(s => F(`M0 2L${s * 12} 34L${s * 21} 29Z`, tone(h, -.1), l) + F(`M0 0C${s * 10} -17 ${s * 30} -17 ${s * 31} -4C${s * 32} 11 ${s * 12} 13 0 0Z`, h, l) + L(`M${s * 5} -1L${s * 17} -4`, l, 1)) + F('M-5 -6Q0 -8 5 -6V6Q0 8 -5 6Z', tone(h, -.08), l) + '</g>';
  const HATS = {
    band: (h, l) => F('M-43 -10C-48 -46 -25 -65 0 -65C25 -65 48 -46 43 -10L37 -14C39 -42 21 -55 0 -55C-21 -55 -39 -42 -37 -14Z', h, l) + L('M-29 -48Q-16 -60 2 -61', '#fff', 2, 'opacity=".3"'),
    ribbon: (h, l) => both(s => F(`M${s * 42} -16C${s * 47} -25 ${s * 55} -23 ${s * 55} -14C${s * 55} -4 ${s * 48} -4 ${s * 42.5} -8Z`, h, l)),
    bow,
    cap: (h, l) => F('M-42 -18C-46 -64 -22 -74 0 -74C22 -74 46 -64 42 -18Q0 -32 -42 -18Z', h, l) + L('M0 -74V-28M-20 -70Q-28 -48 -24 -24M20 -70Q28 -48 24 -24', l, 1.2) + F('M-39 -21Q0 -40 39 -21Q49 -8 34 -10Q0 -20 -34 -10Q-49 -8 -39 -21Z', tone(h, -.12), l) + `<circle cx="0" cy="-74" r="3" fill="${l}"/>`,
    beanie: (h, l) => F('M-42 -22C-46 -66 -24 -80 0 -80C24 -80 46 -66 42 -22Z', h, l) + F('M-44 -36Q0 -46 44 -36L43 -14Q0 -24 -43 -14Z', tone(h, -.08), l) + L('M-30 -38V-17M-18 -40V-19M-6 -41V-20M6 -41V-20M18 -40V-19M30 -38V-17', l, 1.1),
    bucket: (h, l) => F('M-36 -28C-38 -64 -28 -72 0 -72C28 -72 38 -64 36 -28Z', h, l) + F('M-37 -34Q0 -42 37 -34L56 -12Q0 -2 -56 -12Z', tone(h, .06), l) + L('M-46 -20Q0 -14 46 -20', l, 1, 'opacity=".7"'),
    beret: (h, l) => F('M-41 -28C-66 -50 -38 -78 6 -74C48 -72 58 -46 40 -26Q0 -40 -41 -28Z', h, l) + L('M6 -74l3 -8', h, 4) + F('M-41 -30Q0 -43 40 -28L40 -22Q0 -36 -41 -24Z', tone(h, -.2)),
    fedora: (h, l) => `<ellipse cx="0" cy="-24" rx="66" ry="11" fill="${tone(h, -.12)}" stroke="${l}"/>` + F('M-38 -27C-38 -60 -34 -76 -20 -76Q0 -66 20 -76C34 -76 38 -60 38 -27Q0 -17 -38 -27Z', h, l) + F('M-38 -41Q0 -31 38 -41V-28Q0 -18 -38 -28Z', tone(h, -.5)) };
  Object.assign(HATS, {
    visor: (h, l) => F('M-41 -22Q0 -42 41 -22L42 -11Q0 -30 -42 -11Z', h, l) + F('M-41 -17Q0 -36 41 -17Q56 0 38 -3Q0 -16 -38 -3Q-56 0 -41 -17Z', tone(h, -.1), l) + L('M-34 -14Q0 -30 34 -14', '#fff', 2, 'opacity=".3"'),
    trapper: (h, l) => both(s => furry(`M${s * 32} -26C${s * 52} -22 ${s * 56} 10 ${s * 49} 38Q${s * 40} 46 ${s * 33} 36C${s * 36} 14 ${s * 34} -6 ${s * 32} -26Z`, 1, '#d8c5a2')) + F('M-41 -30C-46 -70 -24 -80 0 -80C24 -80 46 -70 41 -30Z', h, l) + L('M0 -80V-46', l, 1.2) + furry('M-43 -48Q0 -60 43 -48L44 -18Q0 -30 -44 -18Z', 1, '#d8c5a2'),
    earmuff: (h, l) => L('M-42 -2C-50 -48 -26 -68 0 -68C26 -68 50 -48 42 -2', l, 7) + L('M-42 -2C-50 -48 -26 -68 0 -68C26 -68 50 -48 42 -2', tone(h, -.25), 5) + both(s => furry(`M${s * 32} 4A15 18 0 1 0 ${s * 62} 4A15 18 0 1 0 ${s * 32} 4Z`, .9, h)),
    straw: (h, l) => `<ellipse cx="0" cy="-24" rx="86" ry="17" fill="${h}" stroke="${l}"/>` + [66, 74, 80].map(x => `<ellipse cx="0" cy="-24" rx="${x}" ry="${n(x * .19)}" fill="none" stroke="${l}" stroke-width=".9" opacity=".6"/>`).join('') + F('M-37 -28C-38 -62 -26 -74 0 -74C26 -74 38 -62 37 -28Q0 -18 -37 -28Z', tone(h, .05), l) + ['M-37 -52Q0 -44 37 -52', 'M-34 -61Q0 -54 34 -61'].map(d => L(d, l, .9, 'opacity=".6"')).join('') + F('M-38 -42Q0 -32 38 -42V-28Q0 -18 -38 -28Z', lum(h) < .3 ? '#e8dcc0' : '#26262a'),
    newsboy: (h, l) => F('M-46 -26C-60 -54 -34 -78 0 -78C34 -78 60 -54 46 -26Q0 -40 -46 -26Z', h, l) + L('M0 -78V-37M-6 -77C-28 -64 -34 -46 -32 -31M6 -77C28 -64 34 -46 32 -31', l, 1.2) + F('M-36 -28Q0 -42 36 -28Q44 -14 31 -16Q0 -26 -31 -16Q-44 -14 -36 -28Z', tone(h, -.14), l) + `<circle cx="0" cy="-78" r="4" fill="${tone(h, -.1)}" stroke="${l}"/>`,
    pearlband: (h, l) => HATS.band(h, l) + [-68, -51, -34, -17, 0, 17, 34, 51, 68].map(a => `<circle cx="${n(41 * Math.sin(a * Math.PI / 180))}" cy="${n(-18 - 42 * Math.cos(a * Math.PI / 180))}" r="4.600" fill="#f7f2e6" stroke="#b9ad94" stroke-width=".9"/>`).join(''),
    kerchief: (h, l) => F('M-43 -4C-50 -48 -26 -67 0 -67C26 -67 50 -48 43 -4L37 -10C36 -32 20 -44 0 -44C-20 -44 -36 -32 -37 -10Z', h, l) + [[-30, -42], [-16, -54], [0, -57], [16, -54], [30, -42], [-39, -24], [39, -24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300" fill="${lum(h) > .6 ? '#c8372f' : '#f6f1e6'}"/>`).join(''),
    clip: (h, l) => `<g transform="translate(27 -34) rotate(38)">${F('M-15 -4H15Q19 0 15 4H-15Q-19 0 -15 -4Z', h, tone(h, -.4))}${[-11, -4, 3, 10].map(x => `<circle cx="${x}" cy="0" r="2.400" fill="#fbfdff" stroke="#97a0ae" stroke-width=".7"/>`).join('')}</g>` });
  // 귀걸이: 한 짝의 모양. 귓불이 0,0
  const EARS = {
    stud: h => `<circle r="4.600" fill="${lum(h) > .75 ? '#f7f2e6' : h}" stroke="${tone(h, -.4)}" stroke-width="1"/><circle cx="-1.300" cy="-1.500" r="1.200" fill="#fff"/>`,
    hoop: h => `<circle cy="11" r="11" fill="none" stroke="${tone(h, -.4)}" stroke-width="4"/><circle cy="11" r="11" fill="none" stroke="${h}" stroke-width="2.600"/>`,
    drop: h => L('M0 0V12', '#b99a4a', 1.6) + F('M0 9C7 18 7 27 0 28C-7 27 -7 18 0 9Z', h, tone(h, -.4)) + L('M-2 18v5', '#fff', 1.4, 'opacity=".7"') + '<circle r="2.400" fill="#cda85a"/>',
    bow: h => bow(0, 0, .42, h, tone(h, lum(h) < .3 ? .4 : -.4)) };
  const earrings = (it, hex) => both(s => `<g transform="translate(${s * 40} 13)">${EARS[it.d.t](hex)}</g>`);
  // 안경: 렌즈 모양(오른쪽 눈 기준, +x가 바깥) × 테 방식 × 렌즈 종류
  const SHAPES = {
    round: 'M-11 0A11 11 0 1 0 11 0A11 11 0 1 0 -11 0Z', boston: 'M-11.500 -5C-10 -10.500 9 -11 11.500 -6C12.500 1 7.500 11 0 11C-7.500 11 -12.500 2 -11.500 -5Z',
    square: 'M-12 -5.500Q-12 -9 -9 -9H9.500Q13 -9 12.500 -5.500L11.500 5Q11 9 7 9H-6.500Q-10.500 9 -11 5Z', rect: 'M-12 -4Q-12 -6.500 -9 -6.500H10Q13 -6.500 12.500 -4L12 3.500Q11.500 6.500 8.500 6.500H-8Q-11.500 6.500 -11.700 3.500Z',
    oval: 'M-12 0C-12 -10 12 -10 12 0C12 10 -12 10 -12 0Z', hexa: 'M-6.500 -9.500H6.500L12 0L6.500 9.500H-6.500L-12 0Z', cat: 'M-11.500 -5C-8 -9 6 -8.500 16 -13C15 -3 11 9 1 9C-7 9 -11 3 -11.500 -5Z',
    avi: 'M-10.500 -8C-6 -10.500 8 -10.500 12.500 -7.500C14.500 1 9 13.500 1 13.500C-7 13.500 -12 1 -10.500 -8Z', navi: 'M-11 -8.500H10Q14 -8.500 13.500 -4L12 6Q11 11 5 11H-3Q-9 11 -10 5Z',
    big: 'M-12.500 -8Q-12 -12 -7 -12H9Q15.500 -12 15 -5L13.500 8Q12.500 15 4 15H-3Q-11 15 -12 7Z', butter: 'M-12 -4C-9 -12 6 -12 16.500 -10C18 2 13 15 3 14.500C-7 14 -13 4 -12 -4Z',
    slim: 'M-12 -3Q-11 -5.500 0 -5.500Q14 -6.500 14.500 -4Q14 5.500 4 5.500Q-10 6 -12 -3Z', slimcat: 'M-12 -2C-8 -6 6 -5 16.500 -10.500C15 0 10 6 1 6C-7 6 -11 3 -12 -2Z', wrap: 'M-13 -5C-4 -9.500 10 -10 20 -8C20 2 12 9 2 8.500C-8 7.500 -12 2 -13 -5Z' };
  const LENS = { // 옆그림과 같은 렌즈 색
    sun: h => `<stop offset="0" stop-color="${tone(lum(h) > .4 ? '#3a3b40' : h, -.12)}"/><stop offset="1" stop-color="${tone(lum(h) > .4 ? '#3a3b40' : h, .16)}"/>`,
    grad: h => `<stop offset="0" stop-color="${tone(lum(h) > .4 ? '#6b4632' : h, -.1)}" stop-opacity=".95"/><stop offset="1" stop-color="${lum(h) > .4 ? '#6b4632' : h}" stop-opacity=".25"/>`,
    tint: h => `<stop offset="0" stop-color="${h}" stop-opacity=".78"/><stop offset="1" stop-color="${h}" stop-opacity=".45"/>`,
    mirror: h => `<stop offset="0" stop-color="${tone(h, -.45)}"/><stop offset=".55" stop-color="${h}"/><stop offset="1" stop-color="${tone(h, .6)}"/>` };
  const frameOf = (d, h) => d.lens === 'tint' ? (d.metal ? '#b08d45' : '#2b2b30') : d.lens === 'mirror' ? (d.metal ? '#8d9299' : '#2b2b30') : d.metal ? tone(h, -.2) : h;
  function glass(it, hex) {
    const d = it.d, id = 'l' + (++uid), fr = frameOf(d, hex), w = d.w || (d.metal ? 1.7 : 3.2), ln = tone(fr, lum(fr) < .24 ? .28 : -.35), lens = d.lens ? `url(#${id})` : 'rgba(255,255,255,.3)', def = d.lens ? `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${LENS[d.lens](hex)}</linearGradient>` : '';
    const mir = g => both(s => `<g transform="translate(${s * 17.5} 2) scale(${s} 1)">${g}</g>`), shine = d.lens ? L('M-6 -4L-1 5M-1.500 -5L1.500 1', '#fff', 1.8, 'opacity=".3"') : L('M-6 -3L-3 3M-3 -4.500L-.500 .5', '#fff', 1.3, 'opacity=".65"');
    const pads = d.metal || d.rim ? both(s => `<ellipse cx="${s * 5.6}" cy="5.500" rx="1.200" ry="2.300" fill="#f5efe6" stroke="${ln}" stroke-width=".6"/>`) : '';
    const line = (q, k = w, x = '') => d.metal || d.clear ? L(q, fr, k, x) : L(q, ln, k + .9, x) + L(q, fr, k, x);
    if (d.shape === 'shield') { const q = 'M-35 -8Q0 -14 35 -8Q38 5 26 12Q12 15 5 6Q0 1.500 -5 6Q-12 15 -26 12Q-38 5 -35 -8Z'; return def + F(q, lens, ln) + L('M-35 -8Q0 -14 35 -8', fr, 3.6) + L('M-24 -5l7 11M-17 -6.500l4 6', '#fff', 2.4, 'opacity=".28"') + line('M-35 -7l-4 1M35 -7l4 1', 3); }
    const S = SHAPES[d.shape], cut = (y, h, g) => clipTo(`M-20 ${y}H24V${y + h}H-20Z`, g); let rim;
    if (d.rim === 'none') rim = L(S, '#8b929b', .8, 'opacity=".75"') + `<circle cx="-10" cy="-1.500" r="1" fill="${fr}"/><circle cx="10.500" cy="-1.500" r="1" fill="${fr}"/>`;
    else if (d.rim === 'half') rim = L(S, '#8b929b', .7, 'opacity=".6"') + cut(-14, 14.5, line(S, w));
    else if (d.rim === 'brow') rim = L(S, '#b9a26a', 1.3) + cut(-16, 13, line(S, 4.2));
    else rim = d.clear ? L(S, tone(hex, -.3), w + .9, 'opacity=".6"') + L(S, tone(hex, .35), w, 'opacity=".8"') : line(S);
    const bw = d.metal || d.rim ? 1.7 : 2.8, by = d.rim === 'none' ? .5 : -1.5, br = `M-6 ${by}Q0 ${by - 4} 6 ${by}` + (d.two ? 'M-8 -7.500H8' : ''), hy = ['cat', 'slimcat'].includes(d.shape) ? -8 : d.shape === 'butter' || d.shape === 'big' ? -6 : -3.5;
    return def + mir(F(S, lens) + shine + rim) + pads + line(br, bw) + line(`M-29.500 ${hy}l-8 1M29.500 ${hy}l8 1`, d.metal || d.rim ? 1.7 : 2.8) + (d.metal || d.rim || d.clear ? '' : both(s => `<circle cx="${s * 28.6}" cy="${hy + .4}" r=".9" fill="#d9dbdf"/>`));
  }

  function bucketBag(m, hex, hx, hy) { // 손에 드는 버킷백
    const u = m.u, ln = lineOf(hex), y = hy + 34 * u, w = 27 * u, H = 58 * u;
    return L(`M${n(hx - w * .8)} ${n(y + 6 * u)}Q${n(hx)} ${n(hy - 44 * u)} ${n(hx + w * .8)} ${n(y + 6 * u)}`, tone(hex, -.22), 5 * u) + F(`M${n(hx - w)} ${n(y)}Q${n(hx)} ${n(y + 7 * u)} ${n(hx + w)} ${n(y)}L${n(hx + w * 1.22)} ${n(y + H - 8 * u)}Q${n(hx + w * 1.2)} ${n(y + H)} ${n(hx + w)} ${n(y + H)}H${n(hx - w)}Q${n(hx - w * 1.2)} ${n(y + H)} ${n(hx - w * 1.22)} ${n(y + H - 8 * u)}Z`, hex, ln)
      + L(`M${n(hx - w * 1.03)} ${n(y + 12 * u)}Q${n(hx)} ${n(y + 19 * u)} ${n(hx + w * 1.03)} ${n(y + 12 * u)}`, '#cda85a', 2 * u) + [-.6, -.2, .2, .6].map(k => L(`M${n(hx + k * w)} ${n(y + 4 * u)}v${n(9 * u)}`, ln, 1)).join('') + L(`M${n(hx)} ${n(y + 15 * u)}q${n(-6 * u)} ${n(14 * u)} ${n(-4 * u)} ${n(24 * u)}M${n(hx)} ${n(y + 15 * u)}q${n(6 * u)} ${n(12 * u)} ${n(5 * u)} ${n(20 * u)}`, tone(hex, -.3), 2 * u);
  }
  // 어깨에 메는 반달 모양 숄더백. x: 어깨끈이 걸리는 곳, cx: 가방 가운데
  function shoulderBag(m, hex, x, cx, w, t) { const u = m.u, ln = lineOf(hex), a = m.shY - 7 * u, hobo = t === 'hobo', bag = t === 'baguette', H = hobo ? 82 : bag ? 34 : 48; if (hobo) w *= 1.22; const y = lerp(m.armY, m.waistY, hobo ? .5 : bag ? .3 : .42);
    const st = `M${n(cx - w * .86)} ${n(y + 8 * u)}Q${n(x - 7 * u)} ${n(lerp(a, y, .4))} ${n(x)} ${n(a)}Q${n(x + 9 * u)} ${n(lerp(a, y, .4))} ${n(cx + w * .86)} ${n(y + 8 * u)}`, ring = both(s => `<circle cx="${n(cx + s * w * .86)}" cy="${n(y + 8 * u)}" r="${n(3 * u)}" fill="none" stroke="#cda85a" stroke-width="${n(1.8 * u)}"/>`), sw = hobo ? 9 : 5;
    return L(st, ln, (sw + 2) * u) + L(st, tone(hex, -.1), sw * u)
      + (bag ? F(`M${n(cx - w)} ${n(y + 4 * u)}Q${n(cx - w)} ${n(y)} ${n(cx - w + 4 * u)} ${n(y)}H${n(cx + w - 4 * u)}Q${n(cx + w)} ${n(y)} ${n(cx + w)} ${n(y + 4 * u)}V${n(y + H - 5 * u)}Q${n(cx + w)} ${n(y + H)} ${n(cx + w - 6 * u)} ${n(y + H)}H${n(cx - w + 6 * u)}Q${n(cx - w)} ${n(y + H)} ${n(cx - w)} ${n(y + H - 5 * u)}Z`, hex, ln) + L(`M${n(cx - w)} ${n(y + 19 * u)}Q${n(cx)} ${n(y + 25 * u)} ${n(cx + w)} ${n(y + 19 * u)}`, ln, 1.4) + `<rect x="${n(cx - 6 * u)}" y="${n(y + 15 * u)}" width="${n(12 * u)}" height="${n(10 * u)}" rx="2" fill="none" stroke="#cda85a" stroke-width="${n(2.4 * u)}"/>`
        : F(`M${n(cx - w)} ${n(y)}Q${n(cx)} ${n(y + (hobo ? 22 : 11) * u)} ${n(cx + w)} ${n(y)}C${n(cx + w * 1.18)} ${n(y + H * .7 * u)} ${n(cx + w * .8)} ${n(y + H * u)} ${n(cx + w * .4)} ${n(y + H * u)}H${n(cx - w * .4)}C${n(cx - w * .8)} ${n(y + H * u)} ${n(cx - w * 1.18)} ${n(y + H * .7 * u)} ${n(cx - w)} ${n(y)}Z`, hex, ln) + (hobo ? L(`M${n(cx - w * .6)} ${n(y + 24 * u)}q${n(w * .1)} ${n(20 * u)} ${n(w * .3)} ${n(34 * u)}M${n(cx + w * .55)} ${n(y + 22 * u)}q${n(-w * .05)} ${n(22 * u)} ${n(-w * .22)} ${n(32 * u)}M${n(cx - w * .05)} ${n(y + 26 * u)}v${n(18 * u)}`, ln, 1.2, 'opacity=".7"') : L(`M${n(cx - w * .9)} ${n(y + 7 * u)}Q${n(cx)} ${n(y + 17 * u)} ${n(cx + w * .9)} ${n(y + 7 * u)}`, '#cda85a', 1.8 * u))) + ring; }
  // 손에 드는 가방(여성): 탑핸들·라탄·클러치·파우치
  const HAND = ['tophandle', 'basket', 'clutch', 'pouch'];
  function handBag(m, t, hex, hx, hy) { const u = m.u, ln = lineOf(hex), X = v => n(hx + v * u), gold = '#cda85a';
    if (t === 'tophandle') { const y = hy + 26 * u, Y = v => n(y + v * u); return L(`M${X(-13)} ${Y(4)}C${X(-13)} ${Y(-32)} ${X(13)} ${Y(-32)} ${X(13)} ${Y(4)}`, ln, 7 * u) + L(`M${X(-13)} ${Y(4)}C${X(-13)} ${Y(-32)} ${X(13)} ${Y(-32)} ${X(13)} ${Y(4)}`, tone(hex, -.1), 5 * u) + F(`M${X(-29)} ${Y(2)}H${X(29)}L${X(34)} ${Y(46)}Q${X(34)} ${Y(50)} ${X(30)} ${Y(50)}H${X(-30)}Q${X(-34)} ${Y(50)} ${X(-34)} ${Y(46)}Z`, hex, ln) + F(`M${X(-29)} ${Y(2)}H${X(29)}L${X(31)} ${Y(20)}Q${X(0)} ${Y(32)} ${X(-31)} ${Y(20)}Z`, tone(hex, .07), ln) + `<rect x="${X(-5)}" y="${Y(20)}" width="${n(10 * u)}" height="${n(10 * u)}" rx="2" fill="${gold}"/>`; }
    if (t === 'basket') { const y = hy + 32 * u, Y = v => n(y + v * u), id = 'w' + (++uid), dk = tone(hex, -.32); return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${hex}"/><path d="M0 2.500H5M5 7.500H10M7.500 0V5M2.500 5V10" stroke="${dk}" stroke-width="2.200"/></pattern>` + L(`M${X(-22)} ${Y(4)}C${X(-22)} ${Y(-40)} ${X(22)} ${Y(-40)} ${X(22)} ${Y(4)}`, '#7a5230', 5 * u) + piece(`M${X(-38)} ${Y(0)}H${X(38)}L${X(31)} ${Y(56)}Q${X(30)} ${Y(61)} ${X(25)} ${Y(61)}H${X(-25)}Q${X(-30)} ${Y(61)} ${X(-31)} ${Y(56)}Z`, { fill: `url(#${id})` }, hex) + L(`M${X(-38)} ${Y(2)}H${X(38)}`, tone(hex, -.2), 5 * u); }
    if (t === 'clutch') { const y = hy + 6 * u, Y = v => n(y + v * u); return F(`M${X(-34)} ${Y(0)}H${X(40)}Q${X(43)} ${Y(0)} ${X(43)} ${Y(3)}V${Y(37)}Q${X(43)} ${Y(40)} ${X(40)} ${Y(40)}H${X(-34)}Q${X(-37)} ${Y(40)} ${X(-37)} ${Y(37)}V${Y(3)}Q${X(-37)} ${Y(0)} ${X(-34)} ${Y(0)}Z`, hex, ln) + F(`M${X(-37)} ${Y(2)}H${X(43)}L${X(6)} ${Y(25)}Q${X(3)} ${Y(27)} ${X(0)} ${Y(25)}Z`, tone(hex, .08), ln) + `<circle cx="${X(3)}" cy="${Y(23)}" r="${n(3.2 * u)}" fill="${gold}"/>`; }
    const y = hy + 12 * u, Y = v => n(y + v * u); return F(`M${X(-24)} ${Y(2)}Q${X(2)} ${Y(9)} ${X(28)} ${Y(2)}C${X(46)} ${Y(20)} ${X(44)} ${Y(48)} ${X(22)} ${Y(50)}H${X(-18)}C${X(-40)} ${Y(48)} ${X(-42)} ${Y(20)} ${X(-24)} ${Y(2)}Z`, hex, ln) + [-16, -8, 0, 8, 16, 23].map((k, j) => L(`M${X(k)} ${Y(7)}q${n((k - 3) * .35 * u)} ${n(14 * u)} ${n((k - 3) * .3 * u)} ${n((j % 2 ? 20 : 30) * u)}`, ln, 1.1, 'opacity=".7"')).join('') + L(`M${X(-24)} ${Y(2)}Q${X(2)} ${Y(9)} ${X(28)} ${Y(2)}`, gold, 4.4 * u) + `<circle cx="${X(0)}" cy="${Y(1)}" r="${n(3 * u)}" fill="${gold}"/><circle cx="${X(5)}" cy="${Y(1)}" r="${n(3 * u)}" fill="${gold}"/>`;
  }
  // 미니 체인백: 크로스백 본체에 누빔과 금색 체인
  const chainStrap = (d, u) => L(d, '#a37f38', 4.6 * u) + L(d, '#ecd08c', 3 * u, `stroke-dasharray="${n(3.4 * u)} ${n(2.6 * u)}" style="stroke-linecap:butt"`);
  function chainBody(m, hex, x, y, w) { const u = m.u, h = 36 * u, ln = lineOf(hex); let q = ''; for (let k = -4; k < 9; k++) q += `M${n(x + k * 11 * u)} ${n(y)}l${n(h)} ${n(h)}M${n(x + k * 11 * u)} ${n(y + h)}l${n(h)} ${n(-h)}`;
    return piece(`M${n(x + 4 * u)} ${n(y)}H${n(x + w - 4 * u)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + 5 * u)}V${n(y + h - 6 * u)}Q${n(x + w)} ${n(y + h)} ${n(x + w - 6 * u)} ${n(y + h)}H${n(x + 6 * u)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - 6 * u)}V${n(y + 5 * u)}Q${n(x)} ${n(y)} ${n(x + 4 * u)} ${n(y)}Z`, { fill: hex }, hex, L(q, ln, 1) + L(`M${n(x)} ${n(y + 17 * u)}Q${n(x + w / 2)} ${n(y + 25 * u)} ${n(x + w)} ${n(y + 17 * u)}`, ln, 1.6)) + `<rect x="${n(x + w / 2 - 4 * u)}" y="${n(y + 17 * u)}" width="${n(8 * u)}" height="${n(7 * u)}" rx="1.500" fill="#cda85a"/>`; }
  // 새들백: 반달 덮개
  const crossStrap = (t, q, u, hex) => t !== 'chain' ? L(q, lineOf(hex), 6 * u) + L(q, tone(hex, -.12), 4.4 * u) : chainStrap(q, u);
  function crossBody(t, m, hex, x, y, w) { if (t === 'chain') return chainBody(m, hex, x, y, w); const u = m.u, h = 46 * u, ln = lineOf(hex);
    if (t === 'musette' || t === 'mapcase') { const mu = t === 'musette', W = (mu ? 74 : 54) * u, H = (mu ? 60 : 72) * u, a = x + w / 2 - W / 2, b = a + W, web = tone(hex, lum(hex) < .3 ? .12 : -.16), fy = y + H * (mu ? .58 : .5), buck = k => F(`M${n(k - 3 * u)} ${n(y + H * .3)}h${n(6 * u)}V${n(y + H * .82)}h${n(-6 * u)}Z`, web, ln) + `<rect x="${n(k - 4.500 * u)}" y="${n(y + H * .6)}" width="${n(9 * u)}" height="${n(8 * u)}" rx="1.500" fill="none" stroke="#c0a468" stroke-width="${n(1.8 * u)}"/>`;
      return F(`M${n(a)} ${n(y + 2 * u)}H${n(b)}V${n(y + H - 6 * u)}Q${n(b)} ${n(y + H)} ${n(b - 6 * u)} ${n(y + H)}H${n(a + 6 * u)}Q${n(a)} ${n(y + H)} ${n(a)} ${n(y + H - 6 * u)}Z`, tone(hex, -.08), ln) + F(`M${n(a - 1.500 * u)} ${n(y)}H${n(b + 1.500 * u)}V${n(fy - 6 * u)}Q${n(b + 1.500 * u)} ${n(fy)} ${n(b - 5 * u)} ${n(fy)}H${n(a + 5 * u)}Q${n(a - 1.500 * u)} ${n(fy)} ${n(a - 1.500 * u)} ${n(fy - 6 * u)}Z`, hex, ln) + L(`M${n(a + 2 * u)} ${n(fy - 4 * u)}H${n(b - 2 * u)}`, lum(hex) < .3 ? tone(hex, .3) : tone(hex, -.3), 1, 'stroke-dasharray="3 2.400"')
        + (mu ? buck(a + W * .24) + buck(a + W * .76) : `<circle cx="${n(x + w / 2)}" cy="${n(fy - 9 * u)}" r="${n(3 * u)}" fill="#c0a468" stroke="#7d6630"/>` + [.2, .34, .48].map(k => F(`M${n(a + W * k)} ${n(fy + 5 * u)}h${n(5 * u)}v${n(19 * u)}h${n(-5 * u)}Z`, tone(hex, -.16), ln)).join('') + F(`M${n(a + W * .64)} ${n(fy + 5 * u)}H${n(b - 4 * u)}v${n(22 * u)}H${n(a + W * .64)}Z`, tone(hex, -.14), ln)); }
    return F(`M${n(x + 2 * u)} ${n(y)}H${n(x + w - 2 * u)}Q${n(x + w + 3 * u)} ${n(y + h * .55)} ${n(x + w * .84)} ${n(y + h)}H${n(x + w * .16)}Q${n(x - 3 * u)} ${n(y + h * .55)} ${n(x + 2 * u)} ${n(y)}Z`, tone(hex, -.08), ln) + F(`M${n(x)} ${n(y - 2 * u)}H${n(x + w)}C${n(x + w)} ${n(y + h * .74)} ${n(x)} ${n(y + h * .74)} ${n(x)} ${n(y - 2 * u)}Z`, hex, ln) + L(`M${n(x + 4 * u)} ${n(y + 2 * u)}C${n(x + 5 * u)} ${n(y + h * .6)} ${n(x + w - 5 * u)} ${n(y + h * .6)} ${n(x + w - 4 * u)} ${n(y + 2 * u)}`, tone(hex, lum(hex) < .3 ? .4 : -.35), 1, 'stroke-dasharray="3 2.400"') + `<circle cx="${n(x + w / 2)}" cy="${n(y + h * .56)}" r="${n(4 * u)}" fill="#cda85a" stroke="#8d6f2f"/>`; }
  // 가방 크기: 실물 치수(cm)를 기준으로 잡고 키(m.u)와 어깨너비에 비례시킨다. 값은 원래 도안 대비 배율
  const BAGK = { tote: 1.6, leather: 1.4, helmet: 1.55, duffel: 1.55, tophandle: 1.35, basket: 1.65, clutch: 1.3, pouch: 1.25, bucketbag: 1.5, shoulder: 1.5, hobo: 1.5, baguette: 1.45, cross: 1.4, chain: 1.45, saddle: 1.6, musette: 1.5, mapcase: 1.35 };
  const PACK = ['back', 'tacpack'], CROSS = ['chain', 'saddle', 'musette', 'mapcase'], TOTES = ['tote', 'leather', 'helmet', 'duffel'];
  let bagR = 0; const bagRef = () => bagR || (bagR = REF.sh / REF.u); // 기준 체형의 어깨 비율
  const bagM = (m, t) => { const w = m.sh / m.u / bagRef(), k = (BAGK[t] || 1) * Math.min(1.1, Math.max(.94, 1 + (w - 1) * .5)); return Object.assign({}, m, { u: m.u * k }); };
  // 손에 드는 큰 가방: 캔버스/레더 토트, 헬멧백, 더플백
  function toteBag(m, t, hex, hx, hy) {
    const u = m.u, ln = lineOf(hex), X = v => n(hx + v * u), st = lum(hex) < .3 ? tone(hex, .3) : tone(hex, -.3), web = tone(hex, lum(hex) < .3 ? .1 : -.14), dash = d => L(d, st, 1, 'stroke-dasharray="4 3"');
    const D = { tote: 30, leather: 27, helmet: 20, duffel: 26 }[t], y = hy + D * u, Y = v => n(y + v * u);
    const arch = (a, up, w, c, k = 0) => { const q = `M${X(-a)} ${Y(k)}C${X(-a + 1)} ${Y(-D * .55)} ${X(-7)} ${n(hy - up * u)} ${X(0)} ${n(hy - up * u)}S${X(a - 1)} ${Y(-D * .55)} ${X(a)} ${Y(k)}`; return L(q, tone(c, -.3), (w + 1.2) * u) + L(q, c, w * u); };
    if (t === 'tote') return arch(17, 5, 3.4, web, 9) + F(`M${X(-41)} ${Y(0)}H${X(41)}L${X(39)} ${Y(82)}Q${X(39)} ${Y(85)} ${X(36)} ${Y(85)}H${X(-36)}Q${X(-39)} ${Y(85)} ${X(-39)} ${Y(82)}Z`, hex, ln) + dash(`M${X(-40)} ${Y(6)}H${X(40)}`)
      + [-17, 17].map(k => F(`M${X(k - 2.4)} ${Y(0)}H${X(k + 2.4)}V${Y(13)}H${X(k - 2.4)}Z`, web, ln)).join('') + L(`M${X(-30)} ${Y(20)}q${n(5 * u)} ${n(26 * u)} ${n(1 * u)} ${n(50 * u)}M${X(29)} ${Y(24)}q${n(-6 * u)} ${n(22 * u)} ${n(-1 * u)} ${n(44 * u)}`, ln, 1.1, 'opacity=".4"');
    if (t === 'leather') return arch(19, 5, 4, tone(hex, -.12), 6) + F(`M${X(-42)} ${Y(0)}H${X(42)}L${X(48)} ${Y(61)}Q${X(48)} ${Y(65)} ${X(44)} ${Y(65)}H${X(-44)}Q${X(-48)} ${Y(65)} ${X(-48)} ${Y(61)}Z`, hex, ln) + L(`M${X(-43.500)} ${Y(15)}H${X(43.500)}`, ln, 1.2) + dash(`M${X(-46)} ${Y(60)}H${X(46)}`)
      + [-19, 19].map(k => `<rect x="${X(k - 3.500)}" y="${Y(3)}" width="${n(7 * u)}" height="${n(9 * u)}" rx="2" fill="${tone(hex, .06)}" stroke="${ln}"/><circle cx="${X(k)}" cy="${Y(7.500)}" r="${n(1.5 * u)}" fill="#d2ab5c"/>`).join('') + `<rect x="${X(-4.500)}" y="${Y(10.500)}" width="${n(9 * u)}" height="${n(9 * u)}" rx="2" fill="#d2ab5c" stroke="#8d6f2f"/>`;
    if (t === 'helmet') { const pk = s => { const a = s * 3, b = s * 38, z = s * 20.5; return F(`M${X(a)} ${Y(29)}H${X(b)}V${Y(77)}H${X(a)}Z`, tone(hex, -.05), ln) + F(`M${X(a - s)} ${Y(26)}H${X(b + s)}V${Y(38)}L${X(z)} ${Y(43)}L${X(a - s)} ${Y(38)}Z`, tone(hex, .05), ln) + `<circle cx="${X(z)}" cy="${Y(37.500)}" r="${n(1.9 * u)}" fill="#2b2b2e" stroke="#777"/>`; };
      return arch(15, 5, 5, web, 24) + F(`M${X(-41)} ${Y(3)}Q${X(-41)} ${Y(0)} ${X(-38)} ${Y(0)}H${X(38)}Q${X(41)} ${Y(0)} ${X(41)} ${Y(3)}L${X(43)} ${Y(80)}Q${X(43)} ${Y(85)} ${X(38)} ${Y(85)}H${X(-38)}Q${X(-43)} ${Y(85)} ${X(-43)} ${Y(80)}Z`, hex, ln) + L(`M${X(-37)} ${Y(5)}H${X(37)}`, '#c9a35c', 2 * u, `stroke-dasharray="${n(1.6 * u)} ${n(1 * u)}" style="stroke-linecap:butt"`)
        + [-15, 15].map(k => F(`M${X(k - 3)} ${Y(9)}H${X(k + 3)}V${Y(26)}H${X(k - 3)}Z`, web, ln) + L(`M${X(k - 3)} ${Y(11)}L${X(k + 3)} ${Y(17)}M${X(k + 3)} ${Y(11)}L${X(k - 3)} ${Y(17)}`, st, .9)).join('') + pk(-1) + pk(1) + L(`M${X(37)} ${Y(5)}l${n(3 * u)} ${n(8 * u)}`, '#c0392b', 2.4 * u); }
    // 더플백: 옆으로 누운 원통
    return arch(15, 5, 4.4, web, 40) + F(`M${X(-46)} ${Y(8)}Q${X(-44)} ${Y(0)} ${X(-36)} ${Y(0)}H${X(36)}Q${X(44)} ${Y(0)} ${X(46)} ${Y(8)}Q${X(50)} ${Y(28)} ${X(46)} ${Y(48)}Q${X(44)} ${Y(55)} ${X(36)} ${Y(55)}H${X(-36)}Q${X(-44)} ${Y(55)} ${X(-46)} ${Y(48)}Q${X(-50)} ${Y(28)} ${X(-46)} ${Y(8)}Z`, hex, ln) + L(`M${X(-39)} ${Y(1)}Q${X(-34)} ${Y(28)} ${X(-39)} ${Y(54)}M${X(39)} ${Y(1)}Q${X(34)} ${Y(28)} ${X(39)} ${Y(54)}`, ln, 1.2) + L(`M${X(-34)} ${Y(6)}H${X(34)}`, '#33343a', 2.6 * u) + L(`M${X(-34)} ${Y(6)}H${X(34)}`, '#a9adb4', 1.2 * u, 'stroke-dasharray="2 1.500"')
      + [-15, 15].map(k => F(`M${X(k - 2.800)} ${Y(8)}H${X(k + 2.800)}V${Y(55)}H${X(k - 2.800)}Z`, web, ln)).join('') + F(`M${X(-9)} ${Y(22)}H${X(9)}V${Y(42)}H${X(-9)}Z`, tone(hex, -.06), ln) + L(`M${X(-9)} ${Y(27)}H${X(9)}`, ln, 1) + `<rect x="${X(-49.500)}" y="${Y(20)}" width="${n(5 * u)}" height="${n(12 * u)}" rx="2" fill="${web}" stroke="${ln}"/>`;
  }
  // 등에 메는 가방: 뒤에서 본 모습(옷장 그림도 같은 도안)
  function packBack(m, t, hex) {
    const u = m.u, bl = lineOf(hex), tac = t === 'tacpack', X = (s, v) => n(200 + s * v), w = m.chest * (tac ? .92 : .86), y = m.shY + 6 * u, e = m.hipY - (tac ? 2 : 8) * u, web = tone(hex, lum(hex) < .3 ? .14 : -.16), P = `M${X(-1, w * .7)} ${n(y)}Q200 ${n(y - 16 * u)} ${X(1, w * .7)} ${n(y)}Q${X(1, w)} ${n(y + 8 * u)} ${X(1, w)} ${n(y + 40 * u)}L${X(1, w * 1.03)} ${n(e - 14 * u)}Q${X(1, w)} ${n(e)} ${X(1, w * .8)} ${n(e)}H${X(-1, w * .8)}Q${X(-1, w)} ${n(e)} ${X(-1, w * 1.03)} ${n(e - 14 * u)}L${X(-1, w)} ${n(y + 40 * u)}Q${X(-1, w)} ${n(y + 8 * u)} ${X(-1, w * .7)} ${n(y)}Z`;
    const zip = `M${X(-1, w * .8)} ${n(y + 46 * u)}Q${X(-1, w * .8)} ${n(y + 12 * u)} 200 ${n(y + 8 * u)}Q${X(1, w * .8)} ${n(y + 12 * u)} ${X(1, w * .8)} ${n(y + 46 * u)}`;
    const rows = (a, b, k, q) => Array.from({ length: k }, (_, j) => { const yy = lerp(a, b, j / (k - 1)); return L(`M${X(-1, w * q)} ${n(yy)}H${X(1, w * q)}`, web, 5 * u, 'style="stroke-linecap:butt"') + L(`M${Array.from({ length: 7 }, (_, i) => `${X(1, w * q * (i / 3 - 1) * .96)} ${n(yy - 2.500 * u)}v${n(5 * u)}`).join('M')}`, bl, 1); }).join('');
    const a = lerp(y, e, .55), inn = tac ? L(zip, '#2b2b2e', 2.4 * u) + F(`M${X(-1, w * .68)} ${n(y + 28 * u)}H${X(1, w * .68)}V${n(a - 8 * u)}H${X(-1, w * .68)}Z`, tone(hex, -.05), bl) + rows(y + 38 * u, a - 16 * u, 3, .68) + F(`M${X(-1, w * .78)} ${n(a)}H${X(1, w * .78)}V${n(e - 8 * u)}H${X(-1, w * .78)}Z`, tone(hex, -.07), bl) + L(`M${X(-1, w * .7)} ${n(a + 7 * u)}H${X(1, w * .7)}`, '#2b2b2e', 2 * u) + rows(a + 18 * u, e - 18 * u, 3, .78) + both(s => L(`M${X(s, w * 1.1)} ${n(a - 4 * u)}H${X(s, w * .72)}`, web, 4.6 * u) + `<rect x="${n(200 + s * w * .88 - 4 * u)}" y="${n(a - 8 * u)}" width="${n(8 * u)}" height="${n(8 * u)}" rx="1.500" fill="#2b2b2e"/>`)
      : L(zip, '#b9bcc2', 2 * u) + F(`M${X(-1, w * .74)} ${n(a)}H${X(1, w * .74)}V${n(e - 10 * u)}H${X(-1, w * .74)}Z`, tone(hex, -.08), bl) + L(`M${X(-1, w * .66)} ${n(a + 9 * u)}H${X(1, w * .66)}`, '#b9bcc2', 2 * u);
    return { path: P, g: piece(P, { fill: hex }, hex, inn) + L(`M${n(200 - 9 * u)} ${n(y - 6 * u)}q${n(9 * u)} ${n(-14 * u)} ${n(18 * u)} 0`, tone(hex, -.2), 4 * u) };
  }
  function plainCross(m, hex, x, y) { const u = m.u, ln = lineOf(hex);
    return F(`M${n(x)} ${n(y)}h${n(60 * u)}q${n(6 * u)} 0 ${n(6 * u)} ${n(8 * u)}v${n(30 * u)}q0 ${n(9 * u)} ${n(-9 * u)} ${n(9 * u)}h${n(-54 * u)}q${n(-9 * u)} 0 ${n(-9 * u)} ${n(-9 * u)}v${n(-30 * u)}q0 ${n(-8 * u)} ${n(6 * u)} ${n(-8 * u)}Z`, hex, ln) + L(`M${n(x)} ${n(y + 13 * u)}h${n(60 * u)}`, '#b9bcc2', 2 * u) + L(`M${n(x + 1 * u)} ${n(y + 24 * u)}h${n(58 * u)}`, ln, 1, 'opacity=".6"'); }
  function bag(m0, it, hex) {
    const t = it.d.t, m = bagM(m0, t), u = m.u, hx = 200 + m0.armPts[2][0] + 3 * m0.u, hy = m0.armPts[2][1] + 24 * m0.u;
    if (t === 'bucketbag') return { front: bucketBag(m, hex, hx, hy) };
    if (HAND.includes(t)) return { front: handBag(m, t, hex, hx, hy) };
    if (TOTES.includes(t)) return { front: toteBag(m, t, hex, hx, hy) };
    if (['shoulder', 'hobo', 'baguette'].includes(t)) return { front: shoulderBag(m, hex, 200 + m.sh * .74, 200 + m.chest + 13 * u, 34 * u, t) };
    if (CROSS.includes(t)) { const y = m.hipY - 18 * u, x = 200 - m.hip - 14 * u; return { front: crossStrap(t, `M${n(200 + m.sh * .62)} ${n(m.shY - 6 * m0.u)}Q${n(200 + m.chest * .3)} ${n(m.waistY - 30 * m0.u)} ${n(x + 40 * u)} ${n(y + 3 * u)}`, u, hex) + crossBody(t, m, hex, x, y, 52 * u) }; }
    if (t === 'cross') { const x = 200 - m.hip - 2 * u, y = m.hipY - 22 * u; return { front: L(`M${n(200 + m.sh * .62)} ${n(m.shY - 6 * m0.u)}Q${n(200 + m.chest * .3)} ${n(m.waistY - 30 * m0.u)} ${n(x + 26 * u)} ${n(y + 4 * u)}`, tone(hex, -.25), 4 * u) + plainCross(m, hex, x - 14 * u, y) }; }
    const st = s => `M${n(200 + s * m.sh * .6)} ${n(m.shY - 9 * u)}Q${n(200 + s * m.sh * .62)} ${n(m.armY)} ${n(200 + s * m.chest * .95)} ${n(lerp(m.armY, m.waistY, .75))}`;
    return { back: packBack(m, t, hex).g, strap: both(s => L(st(s), lineOf(hex), 13 * u) + L(st(s), hex, 10.5 * u) + (t === 'tacpack' ? L(st(s), tone(hex, lum(hex) < .3 ? .16 : -.18), 3 * u) : '')) + (t === 'tacpack' ? L(`M${n(200 - m.sh * .62)} ${n(m.armY + 2 * u)}H${n(200 + m.sh * .62)}`, tone(hex, -.25), 4.500 * u) + `<rect x="${n(200 - 5 * u)}" y="${n(m.armY - 3 * u)}" width="${n(10 * u)}" height="${n(10 * u)}" rx="2" fill="#2b2b2e"/>` : '') };
  }
  // 목걸이: 앞모습. 옆·뒤는 views.js
  function jewel(m, it, hex) { const u = m.u, y = m.neckY, t = it.d.t, dk = tone(hex, -.35), U = (w, d) => `M${n(200 - w)} ${n(y - 6 * u)}Q200 ${n(y + d * u)} ${n(200 + w)} ${n(y - 6 * u)}`, dot = (v, k) => `<circle cx="200" cy="${n(y + v * u)}" r="${n(k * u)}" fill="${hex}" stroke="${dk}"/>`;
    if (t === 'choker') { const a = y - 21 * u, w = m.nk * .97; return F(`M${n(200 - w)} ${n(a)}Q200 ${n(a + 15 * u)} ${n(200 + w)} ${n(a)}v${n(9 * u)}Q200 ${n(a + 25 * u)} ${n(200 - w)} ${n(a + 9 * u)}Z`, hex, lineOf(hex)) + `<circle cx="200" cy="${n(a + 18 * u)}" r="${n(3.4 * u)}" fill="#dfe3e8" stroke="#8f96a3"/>`; }
    if (t === 'pearl') { let g = ''; const w = m.nk + 1 * u, D = 50; for (let j = 0; j <= 14; j++) { const k = j / 14, q = 1 - k; g += `<circle cx="${n(q * q * (200 - w) + 2 * q * k * 200 + k * k * (200 + w))}" cy="${n(q * q * (y - 6 * u) + 2 * q * k * (y + D * u) + k * k * (y - 6 * u))}" r="${n(3.5 * u)}" fill="${tone(hex, .4)}" stroke="${dk}" stroke-width=".8"/>`; } return g; }
    if (t === 'layered') return L(U(m.nk, 34), dk, 1.7) + L(U(m.nk + 2 * u, 74), dk, 1.7) + L(U(m.nk + 4 * u, 122), dk, 1.7) + dot(14, 2.6) + dot(34, 3.4) + F(`M200 ${n(y + 54 * u)}l${n(5 * u)} ${n(8 * u)}l${n(-5 * u)} ${n(8 * u)}l${n(-5 * u)} ${n(-8 * u)}Z`, hex, dk);
    if (t === 'longneck') { const z = lerp(m.armY, m.waistY, .5); return L(`M${n(200 - m.nk - 2 * u)} ${n(y - 5 * u)}Q${n(200 - 19 * u)} ${n(lerp(y, z, .6))} 200 ${n(z)}Q${n(200 + 19 * u)} ${n(lerp(y, z, .6))} ${n(200 + m.nk + 2 * u)} ${n(y - 5 * u)}`, dk, 1.8) + F(`M200 ${n(z)}C${n(200 + 9 * u)} ${n(z + 12 * u)} ${n(200 + 8 * u)} ${n(z + 22 * u)} 200 ${n(z + 23 * u)}C${n(200 - 8 * u)} ${n(z + 22 * u)} ${n(200 - 9 * u)} ${n(z + 12 * u)} 200 ${n(z)}Z`, hex, dk); }
    return L(U(m.nk, 66), tone(hex, -.12), 1.8) + dot(32, 4);
  }
  // 넥워머·퍼·스카프·숄: 앞·옆·뒤를 한곳에서 그린다. P: 옆 윤곽
  const WRAPS = ['snood', 'furm', 'petit', 'silk', 'shawl'];
  function wrapNeck(m, it, hex, view, P) {
    const u = m.u, t = it.d.t, y = m.neckY, ln = lineOf(hex), c = cloth(it, hex), sd = view === 'side', bk = view === 'back', X = v => n(200 + v);
    const ring = (k, a, b, dip) => { const l = -m.nk * (sd ? .95 : 1) - k, q = m.nk * (sd ? .85 : 1) + k, d = bk ? -.35 : 1, z = sd ? 7 * u : 0; // 목을 감싸는 고리
      return `M${X(l + 3 * u)} ${n(a - z)}Q200 ${n(a + dip * d)} ${X(q - 3 * u)} ${n(a + z)}Q${X(q + 7 * u)} ${n(lerp(a, b, .5) + z)} ${X(q - 5 * u)} ${n(b + z)}Q200 ${n(b + dip * 1.25 * Math.max(d, .4))} ${X(l + 5 * u)} ${n(b - z)}Q${X(l - 7 * u)} ${n(lerp(a, b, .5) - z)} ${X(l + 3 * u)} ${n(a - z)}Z`; };
    if (t === 'shawl') { const e = lerp(m.armY, m.waistY, .95), w = m.sh + 27 * u, fr = (x, yy) => Array.from({ length: 7 }, (_, j) => L(`M${n(x + j * 5 * u)} ${n(yy)}v${n(9 * u)}`, hex, 1.8)).join('');
      if (sd) { const [b, f] = P(m.armY); return { defs: c.defs, g: piece(`M${X(-m.nk * .95)} ${n(y - 10 * u)}Q${X(b - 14 * u)} ${n(m.shY + 4 * u)} ${X(b - 21 * u)} ${n(m.armY + 20 * u)}L${X(b - 17 * u)} ${n(e)}Q200 ${n(e + 16 * u)} ${X(f + 13 * u)} ${n(e + 26 * u)}L${X(f + 15 * u)} ${n(m.armY)}Q${X(f)} ${n(m.shY + 8 * u)} ${X(m.nk * .72)} ${n(y - 2 * u)}Q200 ${n(y + 2 * u)} ${X(-m.nk * .95)} ${n(y - 10 * u)}Z`, c, hex, L(`M${X(-m.chest * .1)} ${n(m.shY + 10 * u)}Q${X(6 * u)} ${n(m.armY + 10 * u)} ${X(4 * u)} ${n(e + 8 * u)}`, ln, 1.2, 'opacity=".6"')) }; }
      if (bk) return { defs: c.defs, g: piece(`M${X(-m.nk - 5 * u)} ${n(y - 12 * u)}Q200 ${n(y - 5 * u)} ${X(m.nk + 5 * u)} ${n(y - 12 * u)}L${X(m.sh + 5 * u)} ${n(m.shY - 2 * u)}Q${X(w + 4 * u)} ${n(m.armY)} ${X(w)} ${n(e)}Q200 ${n(e + 34 * u)} ${X(-w)} ${n(e)}Q${X(-w - 4 * u)} ${n(m.armY)} ${X(-m.sh - 5 * u)} ${n(m.shY - 2 * u)}Z`, c, hex, both(s => L(`M${X(s * 40 * u)} ${n(m.shY + 8 * u)}Q${X(s * 50 * u)} ${n(m.armY)} ${X(s * 48 * u)} ${n(e + 20 * u)}`, ln, 1.2, 'opacity=".5"'))) };
      return { defs: c.defs, g: both(s => fr(s > 0 ? 200 + 9 * u : 200 - 40 * u, m.waistY + 50 * u) + piece(`M${X(s * (m.nk - 2 * u))} ${n(y - 13 * u)}L${X(s * (m.sh + 5 * u))} ${n(m.shY - 2 * u)}Q${X(s * (w + 4 * u))} ${n(m.armY)} ${X(s * w)} ${n(e)}Q${X(s * m.chest * .8)} ${n(e + 14 * u)} ${X(s * 44 * u)} ${n(m.waistY + 51 * u)}H${X(s * 7 * u)}L${X(s * 12 * u)} ${n(m.armY)}Q${X(s * m.nk * .7)} ${n(y + 14 * u)} ${X(s * (m.nk - 2 * u))} ${n(y - 13 * u)}Z`, c, hex, L(`M${X(s * (m.nk + 8 * u))} ${n(y + 2 * u)}Q${X(s * 34 * u)} ${n(m.armY)} ${X(s * 36 * u)} ${n(m.waistY + 40 * u)}M${X(s * m.sh * .8)} ${n(m.shY + 10 * u)}Q${X(s * m.chest)} ${n(m.armY)} ${X(s * m.chest * .9)} ${n(e)}`, ln, 1.2, 'opacity=".55"'))) }; }
    if (t === 'snood') return { defs: c.defs, g: piece(ring(17 * u, m.chinY + 4 * u, y + 24 * u, 15 * u), c, hex, L(`M100 ${n(y - 8 * u)}Q200 ${n(y + 16 * u)} 300 ${n(y - 6 * u)}M100 ${n(y + 8 * u)}Q200 ${n(y + 30 * u)} 300 ${n(y + 6 * u)}`, ln, 1.4, 'opacity=".7"')) };
    if (t === 'furm') { const tail = bk ? '' : sd ? piece(`M${X(m.nk * .4)} ${n(y + 8 * u)}L${X(P(m.armY)[1] + 17 * u)} ${n(m.armY)}L${X(P(m.armY)[1] + 10 * u)} ${n(m.waistY - 24 * u)}h${n(-24 * u)}Z`, c, hex) : both(s => piece(`M${X(s * 2 * u)} ${n(y + 12 * u)}L${X(s * (m.nk + 12 * u))} ${n(y + 8 * u)}Q${X(s * 48 * u)} ${n(m.armY)} ${X(s * 40 * u)} ${n(m.waistY - 24 * u)}Q${X(s * 22 * u)} ${n(m.waistY - 14 * u)} ${X(s * 6 * u)} ${n(m.waistY - 26 * u)}Z`, c, hex)); return { defs: c.defs, g: tail + piece(ring(20 * u, m.chinY + 5 * u, y + 22 * u, 14 * u), c, hex) }; }
    const thin = t === 'petit', bd = lum(hex) > .6 ? '#c8372f' : '#f3efe4', a = y - (thin ? 23 : 17) * u, b = y - (thin ? 7 : -1) * u, knot = (x, yy) => F(`M${n(x)} ${n(yy)}l${n(-9 * u)} ${n(29 * u)}l${n(15 * u)} ${n(-3 * u)}ZM${n(x)} ${n(yy)}l${n(26 * u)} ${n(16 * u)}l${n(-5 * u)} ${n(11 * u)}Z`, hex, ln) + L(`M${n(x - 7 * u)} ${n(yy + 25 * u)}l${n(11 * u)} ${n(-2 * u)}M${n(x + 23 * u)} ${n(yy + 16 * u)}l${n(-4 * u)} ${n(8 * u)}`, bd, 1.6) + `<ellipse cx="${n(x)}" cy="${n(yy)}" rx="${n(6 * u)}" ry="${n(5.400 * u)}" fill="${hex}" stroke="${ln}"/>`;
    const band = piece(ring(thin ? 1 * u : 7 * u, a, b, 9 * u), c, hex, L(`M100 ${n((a + b) / 2)}Q200 ${n((a + b) / 2 + 10 * u)} 300 ${n((a + b) / 2)}`, thin ? bd : ln, 1.4));
    if (thin) return { defs: c.defs, g: band + (bk ? '' : knot(200 + m.nk * (sd ? .75 : .5), (a + b) / 2 + (sd ? 9 : 4) * u)) };
    const z = m.armY + 6 * u, tri = sd ? `M${X(-m.nk * .3)} ${n(y - 2 * u)}L${X(P(m.armY)[1] + 5 * u)} ${n(z)}L${X(m.nk + 5 * u)} ${n(y)}Z` : bk ? `M${X(-m.sh * .62)} ${n(m.shY)}Q200 ${n(y - 16 * u)} ${X(m.sh * .62)} ${n(m.shY)}L200 ${n(m.armY + 20 * u)}Z` : `M${X(-m.nk - 11 * u)} ${n(y + 1 * u)}Q200 ${n(y + 12 * u)} ${X(m.nk + 11 * u)} ${n(y + 1 * u)}L200 ${n(z)}Z`;
    return { defs: c.defs, g: piece(tri, c, hex, L(tri, bd, 7 * u) + L(tri, ln, 1.2)) + (bk ? '' : band) };
  }
  function neckwear(m, it, hex) {
    const u = m.u, y = m.neckY, ln = lineOf(hex);
    if (WRAPS.includes(it.d.t)) return wrapNeck(m, it, hex, 'front');
    const c = cloth(it, hex), w = m.nk + 15 * u, fr = x => [0, 1, 2, 3, 4, 5].map(i => L(`M${n(x + i * 5 * u)} ${n(y + 142 * u)}v${n(9 * u)}`, hex, 1.8)).join('');
    return { defs: c.defs, g: fr(200 + 3 * u) + piece(`M${n(200 + 2 * u)} ${n(y + 4 * u)}L${n(200 + 27 * u)} ${n(y + 2 * u)}L${n(200 + 31 * u)} ${n(y + 143 * u)}H${n(200 + 1 * u)}Z`, c, hex)
      + piece(`M${n(200 - w)} ${n(m.chinY + 4 * u)}Q200 ${n(m.chinY + 15 * u)} ${n(200 + w)} ${n(m.chinY + 4 * u)}Q${n(200 + w + 10 * u)} ${n(y + 12 * u)} ${n(200 + w * .7)} ${n(y + 20 * u)}Q200 ${n(y + 38 * u)} ${n(200 - w * .7)} ${n(y + 20 * u)}Q${n(200 - w - 10 * u)} ${n(y + 12 * u)} ${n(200 - w)} ${n(m.chinY + 4 * u)}Z`, c, hex, L(`M${n(200 - w)} ${n(y)}Q200 ${n(y + 22 * u)} ${n(200 + w)} ${n(y + 2 * u)}`, ln, 1.3)) };
  }

  function person(m) {
    const { skin, hair, hairColor } = m.b, u = m.u, ln = tone(skin, -.26), P = d => F(d, skin, ln);
    const uw = '#f3f1ec', ul = '#c9c5bb'; // 기본 속옷(마네킹 바디수트)
    const neckD = `M${n(200 - m.nk * .84)} ${n(m.chinY - 13 * u)}Q${n(200 - m.nk * .88)} ${n(m.neckY - 20 * u)} ${n(200 - m.nk)} ${n(m.neckY - 8 * u)}Q${n(200 - m.nk)} ${n(m.neckY)} ${n(200 - m.sh * .7)} ${n(m.shY)}H${n(200 + m.sh * .7)}Q${n(200 + m.nk)} ${n(m.neckY)} ${n(200 + m.nk)} ${n(m.neckY - 8 * u)}Q${n(200 + m.nk * .88)} ${n(m.neckY - 20 * u)} ${n(200 + m.nk * .84)} ${n(m.chinY - 13 * u)}Z`;
    const torso = shell([m.nk, m.neckY - 4 * u], sides(m, m.hipY, 0, 0, false), 4, neckCut([m.nk, m.neckY - 4 * u], 0, false));
    const suitTop = shell([m.nk + 22 * u, m.neckY + 6 * u], [[m.sh * .74, m.shY], [m.chest * .93, lerp(m.shY, m.armY, .7)], [m.chest + 1, m.armY + 8 * u], [m.wAt(lerp(m.armY, m.waistY, .5)) + 1, lerp(m.armY, m.waistY, .5)], [m.waist + 1, m.waistY], [m.hip + 1, m.hipY]], 4, `Q200 ${n(m.neckY + 76 * u)} ${pt([200 + m.nk + 22 * u, m.neckY + 6 * u])}Z`);
    const suitBot = legs(m, m.waistY, 1, 1, 1, lerp(m.crotchY, m.kneeY, .22), 2);
    const hd = g => `<g transform="translate(200 ${n(m.headCy)}) scale(${n(m.headS * 1000) / 1000})">${g}</g>`;
    const hl = lineOf(hairColor), br = tone(hairColor, -.1);
    const face = P('M-37 -8C-38 -42 -20 -50 0 -50C20 -50 38 -42 37 -8C37 26 26 44 11 48.5Q0 51 -11 48.5C-26 44 -37 26 -37 -8Z')
      + F('M-37 -8C-38 -42 -20 -50 0 -50C20 -50 38 -42 37 -8C37 26 26 44 11 48.5Q0 51 -11 48.5C-26 44 -37 26 -37 -8Z', 'url(#SHADE)')
      + L('M-24 -9Q-17 -13 -10 -10M24 -9Q17 -13 10 -10', br, 2.4) + '<ellipse cx="-16.5" cy="2" rx="2.9" ry="3.6" fill="#2c211d"/><ellipse cx="16.5" cy="2" rx="2.9" ry="3.6" fill="#2c211d"/>'
      + L('M1 6Q5 15 -1 17', ln, 1.7) + L('M-8 29Q0 34 8 29', '#a8523f', 2.4) + '<ellipse cx="-23" cy="17" rx="6" ry="3.6" fill="#dd6b55" opacity=".2"/><ellipse cx="23" cy="17" rx="6" ry="3.6" fill="#dd6b55" opacity=".2"/>';
    const ears = P('M-37 -4q-9 -3 -7 8q2 9 9 9ZM37 -4q9 -3 7 8q-2 9 -9 9Z');
    const hand = s => { const [x, y] = m.armPts[2]; return `<g transform="translate(${n(200 + s * x)} ${n(y)}) scale(${n(s * m.u * 100) / 100} ${n(m.u * 100) / 100}) rotate(-5)">${P('M-9 -5C-12 8 -13 14 -14 24C-14 30 -10 31 -9 24L-7 18C-8 30 -7 42 -1 46C6 48 12 40 12 26C12 14 10 4 9 -5Z')}${L('M-1 44L0 30M5 43L6 30', ln, 1)}</g>`; };
    return {
      hairBack: hair !== 'none' && HAIR_BACK[hair] ? hd(F(HAIR_BACK[hair], tone(hairColor, -.14), hl)) : '',
      legs: P(lowerBody(m, m.waistY, 0)) + F(lowerBody(m, m.waistY, 0), 'url(#SHADE)'), legsBack: P(lowerBody(m, m.waistY, 0, 1)) + F(lowerBody(m, m.waistY, 0, 1), 'url(#SHADE)'),
      torso: P(torso) + F(neckD, skin) + F(`M${n(200 - m.nk * .84)} ${n(m.chinY - 11 * u)}Q200 ${n(m.chinY + 25 * u)} ${n(200 + m.nk * .84)} ${n(m.chinY - 11 * u)}Z`, tone(skin, -.17)) + F(torso, 'url(#SHADE)'),
      suitTop: F(suitTop, uw, ul), suitBot: F(suitBot, uw, ul),
      arms: t0 => both(s => P(limb(m, s, t0, 1.01, lerp(m.arm, m.arm * .66, t0), m.arm * .66, !t0)) + hand(s)),
      head: hd((hair === 'long' || hair === 'bob' ? '' : ears) + face + (HAIR_FRONT[hair] ? F(HAIR_FRONT[hair], hairColor, hl) : '')), hd };
  }

  const SHADE = '<linearGradient id="SHADE" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="320" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a1030" stop-opacity=".2"/></linearGradient>';
  const hexOf = w => COLORS[w.c][1];

  // 남녀 공용으로 그린 옷을 여성 체형에 입힐 때는 품·소매 폭을 줄이고 허리선을 살린다(일부러 큰 옷은 덜 줄인다)
  function fit(m, it) {
    const f = m.soft || 0; if (!f || (it.slot !== 'top' && it.slot !== 'outer')) return it;
    const d = it.d, own = !it.m, big = it.v === 3 ? .5 : 1, box = d.box === true ? 1 : d.box === undefined ? (it.slot === 'outer' ? .7 : d.e < 5 ? .45 : .85) : d.box;
    return Object.assign({}, it, { d: Object.assign({}, d, { box: box * (1 - .5 * f * big), e: d.e * (1 - (own ? .06 : .24) * f * big) }, d.sw && !own ? { sw: d.sw * (1 - .45 * f * big) } : {}) });
  }

  // 착장 전체 (figure=false면 옷만 — 목록 썸네일용)
  function layers(m, o, tucked, figure = true, closed = false) {
    const p = figure ? person(m) : null, get = (k, fn, ...a) => o[k] ? fn(m, fit(m, BY[o[k].id]), hexOf(o[k]), ...a) : {};
    const canTuck = tucked && o.top && o.bottom;
    const T = get('top', top, canTuck), D = get('dress', dress), B = get('bottom', bottom), O = get('outer', outer, !!(o.top || o.dress) && !closed), G = get('bag', bag), N = get('neck', neckwear), J = o.jewel ? jewel(m, BY[o.jewel.id], hexOf(o.jewel)) : '';
    const S = o.shoes ? shoes(m, BY[o.shoes.id], hexOf(o.shoes)) : '', sk = o.socks && BY[o.socks.id], warm = sk && sk.d.warm, K = !sk ? '' : warm ? (sk.d.under ? socks(m, { d: sk.d.under }, COLORS[sk.d.under.c][1]) : '') : socks(m, sk, hexOf(o.socks)), W = warm ? socks(m, { d: Object.assign({}, sk.d, { under: 0 }) }, hexOf(o.socks)) : '';
    const longBoot = o.shoes && BY[o.shoes.id].d.shaft > .5, slim = o.bottom && !BY[o.bottom.id].d.skirt && BY[o.bottom.id].d.k <= 8 && !BY[o.bottom.id].d.len;
    const hd = g => `<g transform="translate(200 ${n(m.headCy)}) scale(${n(m.headS * 1000) / 1000})">${g}</g>`;
    const hat = (o.ear ? hd(earrings(BY[o.ear.id], hexOf(o.ear))) : '') + (o.hat ? hd(HATS[BY[o.hat.id].d.t](hexOf(o.hat), lineOf(hexOf(o.hat)))) : ''), gl = o.glasses ? hd(glass(BY[o.glasses.id], hexOf(o.glasses))) : '';
    const hideInner = o.outer && !BY[o.outer.id].d.novs;
    const y = v => v || '', out = hoodOut(o), late = out || (strapped(o) && !o.outer), cov = innerCover(m, O, o), hide = g => coverIn(cov, g), shut = g => inShoe(g, o.shoes, 14 * m.u);
    // 맨팔은 소매 밖으로 나온 부분만 그린다
    const slv = O.sleeves ? 1 : o.top ? (BY[o.top.id].d.layer === 'shirt' ? 1 : BY[o.top.id].d.sl) : o.dress ? BY[o.dress.id].d.sl : 0, armFrom = slv > .7 ? .9 : slv ? slv * .75 : 0;
    const g = [y(G.back), p && p.hairBack, y(O.back), y(T.back), p && shut(p.legs), p && p.torso, p && !o.bottom && !o.dress && p.suitBot, p && !o.top && !o.dress && p.suitTop,
      shut(K), longBoot ? W : '', longBoot && slim ? '' : S, !longBoot && !slim ? W : '', canTuck ? hide(T.main) : '', hide(B.main), longBoot && slim ? S : '', !longBoot && slim ? W : '', canTuck ? '' : hide(T.main), hide(D.main), hide((late ? '' : y(T.hood)) + y(T.trim) + y(D.trim)), J,
      p && O.sleeves ? p.arms(.86) : '', y(O.main), p && p.arms(armFrom), hideInner ? '' : y(T.sleeves) + y(D.sleeves), y(O.sleeves), y(G.strap), late ? (out && p ? hoodIn(m, p.torso + y(T.main) + J) : '') + y(T.hood) : '', y(N.g), p && p.head, gl, hat, y(G.front)].filter(Boolean).join('');
    return { defs: [T, D, B, O, N].map(x => y(x.defs)).join(''), g };
  }
  // SHADE id는 SVG마다 고유해야 한다(숨겨진 SVG를 참조하면 음영이 사라짐)
  function wrap(vb, body, attrs = '', extra = '') {
    const id = 's' + (++uid);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${attrs}>${`<defs>${SHADE}${body.defs}</defs>${extra}${body.g}`.replace(/SHADE/g, id)}</svg>`;
  }
  function figure(body, o0, opt = {}) {
    const o = Object.fromEntries(Object.entries(o0).filter(([, w]) => w && fits(BY[w.id], body))); // 아이 체형에는 성인용 아이템을 그리지 않는다
    const m = measure(body), sk = o.bottom && BY[o.bottom.id].d; m.soft = m.fem;
    if (sk && sk.skirt && o.top && !opt.tucked) m.cover = m.hip + (8 + sk.flare * .25) * m.u; // 빼 입은 상의가 스커트 골반을 덮는다
    if (opt.only) for (const k of Object.keys(o)) if (k !== opt.only) delete o[k]; // 점검용: 같은 체형·폭에서 한 벌만
    let extra = `<ellipse cx="206" cy="875" rx="${n(m.hip + 46 * m.u)}" ry="9" fill="#000" opacity=".16"/>`;
    if (opt.ruler) for (let c = 0; c <= 200; c += 10) { const y = n(872 - c * 4.15), big = c % 50 === 0; extra += `<path d="M-40 ${y}h${big ? 22 : 11}" stroke="#1b1b1b" stroke-width="1.6" opacity=".55"/>` + (big && c ? `<text x="-13" y="${y + 5}" font-size="15" fill="#1b1b1b" opacity=".7" font-family="Pretendard,sans-serif">${c}</text>` : ''); }
    if (opt.ruler) extra += `<path d="M-40 ${n(m.topY)}H${n(200 - 48 * m.headS)}" stroke="#2340d9" stroke-width="1.6" stroke-dasharray="5 5"/>`;
    const lay = opt.view && opt.view !== 'front' ? (node ? require('./views.js') : root.Views).layers(m, o, opt) : layers(m, o, opt.tucked, true, opt.closed);
    return wrap(opt.vb || '-40 14 480 880', lay, opt.attrs || 'role="img" aria-label="코디를 입은 전신상"', extra);
  }
  const REF = measure({ frame: 'f', height: 168, weight: 58 }), REF_F = Object.assign({}, REF, { soft: 1 }); // 여성 옷장 그림은 여성 맞춤으로
  function thumb(it, c, g) {
    if (it.slot === 'shoes' && it.id === 'thighboot') return wrap('-60 -186 346 346', { defs: '', g: shoeSide(it, COLORS[c][1]) }, 'aria-hidden="true"');
    if (it.slot === 'shoes') return wrap(['longboots', 'rainlong', 'western', 'midboots', 'lacelong'].includes(it.id) ? (it.id === 'midboots' ? '2 -56 236 236' : '-8 -90 256 256') : ['hightop', 'walker', 'workboot'].includes(it.id) ? '2 -50 236 236' : it.d.shaft || it.id === 'desert' ? '2 -30 236 236' : '2 -12 236 236', { defs: '', g: shoeSide(it, COLORS[c][1]) }, 'aria-hidden="true"');
    const m = g === 'f' || !it.m && it.fm ? REF_F : REF, u = m.u, d = it.d, box = (x0, y0, x1, y1) => { const w = x1 - x0, h = y1 - y0, s = Math.max(w, h) * 1.1; return [(x0 + x1 - s) / 2, (y0 + y1 - s) / 2, s, s].map(n).join(' '); };
    const arm = m.armPts[2][0] + 24 * u; let v;
    if (it.slot === 'top') v = box(200 - arm, m.chinY, 200 + arm, hemOf(m, 1.12));
    if (it.slot === 'outer') v = box(200 - arm, m.chinY - (d.col === 'hood' ? 22 : 0), 200 + arm, d.long ? lerp(m.crotchY, m.ankleY, d.long) + 8 : Math.max(hemOf(m, d.len) + 6, hemOf(m, 1.1)));
    if (it.slot === 'bottom') { const e = lerp(m.crotchY, m.ankleY + 14, d.len || 1); v = box(120, m.waistY - 8, 280, e + 8); }
    if (it.slot === 'dress') v = box(200 - arm, m.chinY, 200 + arm, lerp(m.crotchY, m.ankleY, d.len) + 10);
    if (it.slot === 'socks') { // 비치는 것·발 없는 것은 마네킹 다리에 신겨 보여준다
      const h = COLORS[c][1], full = d.tights || (d.under || {}).tights;
      if (!full && !d.warm) { const f = sockFlat(d, h); return wrap(f.v, { defs: '', g: f.g }, 'aria-hidden="true"'); }
      const sk = '#ecd6c4', leg = F(lowerBody(m, m.waistY + 12 * u, 0, !!d.back), sk, tone(sk, -.2)) + F(lowerBody(m, m.waistY + 12 * u, 0, !!d.back), 'url(#SHADE)');
      v = full ? box(200 - m.hip, m.waistY + 4 * u, 200 + m.hip, 878) : box(200 - m.hip, sockTop(m, d.h) - 26 * u, 200 + m.hip, 878);
      return wrap(v, { defs: '', g: leg + socks(m, it, h, !!d.back) }, 'aria-hidden="true"'); }
    if (it.slot === 'hat') v = d.t === 'straw' ? box(110, m.headCy - 82, 290, m.headCy + 2) : d.t === 'trapper' ? box(140, m.headCy - 82, 260, m.headCy + 46) : d.t === 'clip' ? box(202, m.headCy - 58, 252, m.headCy - 10) : box(136, m.headCy - 82, 264, m.headCy + 20 * (d.t === 'earmuff'));
    if (it.slot === 'ear') return wrap('-34 -14 68 56', { defs: '', g: both(s => `<g transform="translate(${s * 17} ${d.t === 'stud' ? 14 : d.t === 'bow' ? 8 : 0}) scale(${d.t === 'bow' ? 1.1 : d.t === 'stud' ? 1.7 : 1.25})">${EARS[d.t](COLORS[c][1])}</g>`) }, 'aria-hidden="true"');
    if (it.slot === 'jewel') v = box(150, m.chinY, 250, d.t === 'longneck' ? m.waistY : m.neckY + (d.t === 'layered' ? 76 : 44) * u);
    if (d.t === 'ribbon') return wrap('-42 -40 84 84', { defs: '', g: bow(0, -8, 1.15, COLORS[c][1], lineOf(COLORS[c][1])) }, 'aria-hidden="true"');
    if (it.slot === 'glasses') v = box(160, m.headCy - 16, 240, m.headCy + 20);
    if (it.slot === 'neck') v = box(150, m.chinY, 250, m.neckY + (d.t === 'petit' ? 30 : d.t === 'snood' ? 52 : 152) * u); if (d.t === 'shawl') v = box(200 - m.sh - 32 * u, m.chinY, 200 + m.sh + 32 * u, m.waistY + 60 * u);
    if (it.slot === 'bag') { // 가방만 크게: 크로스백은 끈을 고리처럼 올려 상품 사진처럼
      const t = d.t, h = COLORS[c][1], b = bagM(m, t), U = b.u, hx = 200 + m.armPts[2][0] + 3 * u, hy = m.armPts[2][1] + 24 * u, only = (g, ...v) => wrap(box(...v), { defs: '', g }, 'aria-hidden="true"');
      if (PACK.includes(t)) return only(packBack(b, t, h).g, 200 - m.chest, m.shY - 14 * u, 200 + m.chest, m.hipY);
      if (t === 'cross' || CROSS.includes(t)) { const w = 52 * U, W = (t === 'musette' ? 74 : t === 'cross' ? 60 : 52) * U, x = 200 - w / 2, H = { cross: 47, musette: 60, mapcase: 72, saddle: 46, chain: 36 }[t] * U, q = `M${n(200 - W * .42)} ${n(302)}C${n(200 - W * .75)} ${n(300 - 78 * U)} ${n(200 + W * .75)} ${n(300 - 78 * U)} ${n(200 + W * .42)} ${n(302)}`;
        return only((t === 'cross' ? L(q, tone(h, -.25), 4 * U) : crossStrap(t, q, U, h)) + (t === 'cross' ? plainCross(b, h, 200 - 30 * U, 300) : crossBody(t, b, h, x, 300, w)), 200 - W * .6, 300 - 60 * U, 200 + W * .6, 300 + H); }
      const [q, z] = { tote: [44, 118], leather: [50, 95], helmet: [45, 108], duffel: [51, 84], tophandle: [36, 78], basket: [40, 96], clutch: [45, 48], pouch: [46, 64], bucketbag: [36, 95] }[t] || [0, 0];
      if (q) return only((TOTES.includes(t) ? toteBag(b, t, h, hx, hy) : t === 'bucketbag' ? bucketBag(b, h, hx, hy) : handBag(b, t, h, hx, hy)), hx - q * U, hy - 8 * U, hx + q * U, hy + z * U);
      const H = t === 'hobo' ? 82 : t === 'baguette' ? 34 : 48, w = (t === 'hobo' ? 48 : 40) * U, cx = 200 + m.chest + 13 * U, y = lerp(m.armY, m.waistY, t === 'hobo' ? .5 : t === 'baguette' ? .3 : .42); return only(shoulderBag(b, h, 200 + m.sh * .74, cx, 34 * U, t), cx - w, m.shY - 8 * u, cx + w, y + H * U); }
    return wrap(v, layers(m, { [it.slot]: { id: it.id, c } }, false, false), 'aria-hidden="true"');
  }

  // views.js(옆·뒤)가 함께 쓰는 그리기 도구
  const kit = { bagM, toteBag, packBack, plainCross, PACK, CROSS, TOTES, hoodOut, strapped, innerCover, inShoe, coverIn, coverFront, n, pt, lum, lineOf, curve, side, shell, neckCut, legs, cloth, fabric, piece, L, F, both, sides, hemOf, sleeves, ribbed, furry, FUR, RUB, RUBL, outerShape, outerSleeves, neckline, person, skirtLines, skirtPts, tiers, trimEdge, wrapTie, camiY, camiShape, camiStraps, jumpLegs, fit, socks, bucketBag, shoulderBag, chainStrap, chainBody, shoeSide, HATS, EARS, FOOT, balloonFolds, tulle, sockTop, sockSkin, bez, rimShade, softLight, glass, LENS, frameOf, motif, frillAt, LOW, clipTo, HAND, handBag, crossStrap, crossBody, WRAPS, wrapNeck, SHOE, HAIR_BACK, hexOf, tone };
  const api = { figure, thumb, tone, kit };
  if (node) module.exports = api; else root.Draw = api;
})(typeof window !== 'undefined' ? window : globalThis);
