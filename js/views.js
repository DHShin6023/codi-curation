// 전신상의 뒷면·옆면. 앞면(draw.js)과 같은 체형 좌표와 아이템 옵션을 쓴다.
// 옆면은 오른쪽을 보는 그림(착용자의 오른쪽 면) 하나로 그리고, 왼쪽 면은 좌우를 뒤집는다.
(function (root) {
  const node = typeof module !== 'undefined';
  const { lerp } = node ? require('./body.js') : root.Body, { BY, COLORS } = node ? require('./items.js') : root.Items;
  const K = (node ? require('./draw.js') : root.Draw).kit;
  const { n, pt, tone, lum, lineOf, curve, side, shell, neckCut, legs, cloth, fabric, piece, L, F, both, sides, hemOf, sleeves, ribbed, furry, FUR, RUB, RUBL, outerShape, outerSleeves, neckline, person, skirtLines, skirtPts, tiers, trimEdge, wrapTie, camiY, camiShape, camiStraps, jumpLegs, fit, bucketBag, shoulderBag, chainStrap, chainBody, shoeSide, HATS, HAIR_BACK, hexOf } = K;
  const hasOf = it => k => (it.d.x || []).includes(k), W = '#f8f7f3', y0 = v => v || '';
  const headAt = (m, g, dx = 0) => `<g transform="translate(${n(200 + dx)} ${n(m.headCy)}) scale(${n(m.headS * 1000) / 1000})">${g}</g>`;
  const isOpenSole = t => ['slide', 'corkslide', 'flipflop', 'mule', 'clog'].includes(t);

  /* ───────── 뒷면 ───────── */
  // 목 뒤를 감싸는 칼라. h: 접힌 높이
  function collarBack(m, hex, h = 17, w = 13, wrap) {
    const u = m.u, a = m.nk, y = m.neckY - 13 * u, d = `M${n(200 - a - 1 * u)} ${n(y)}Q200 ${n(y - 6 * u)} ${n(200 + a + 1 * u)} ${n(y)}L${n(200 + a + w * u)} ${n(y + h * u)}Q200 ${n(y + (h + 7) * u)} ${n(200 - a - w * u)} ${n(y + h * u)}Z`;
    return wrap ? wrap(d) : F(d, hex, lineOf(hex));
  }
  const bandBack = (m, hex, h = 12, w = 5) => collarBack(m, hex, h, w);
  function hoodBack(m, hex, fur) {
    const u = m.u, w = m.nk + 25 * u, y = m.neckY - 17 * u, P = k => `M${n(200 - w - k)} ${n(y + 6 * u)}Q200 ${n(y - 16 * u)} ${n(200 + w + k)} ${n(y + 6 * u)}C${n(200 + w + 8 * u + k)} ${n(y + 44 * u)} ${n(200 + 26 * u)} ${n(y + 82 * u + k)} 200 ${n(y + 86 * u + k)}C${n(200 - 26 * u)} ${n(y + 82 * u + k)} ${n(200 - w - 8 * u - k)} ${n(y + 44 * u)} ${n(200 - w - k)} ${n(y + 6 * u)}Z`;
    return (fur ? furry(P(9 * u), u, '#cdb48c') : '') + F(P(0), tone(hex, .04), lineOf(hex)) + L(`M200 ${n(y + 4 * u)}V${n(y + 84 * u)}`, lineOf(hex), 1.1) + L(`M${n(200 - w * .8)} ${n(y + 13 * u)}Q200 ${n(y + 34 * u)} ${n(200 + w * .8)} ${n(y + 13 * u)}`, lineOf(hex), 1.3);
  }
  function topBack(m, it, hex, tucked) {
    const d = it.d, u = m.u, e = d.e * u, c = cloth(it, hex), ln = lineOf(hex), has = hasOf(it), X = (s, v) => n(200 + s * v), st = d.stitch || ln;
    const hemY = tucked ? m.waistY + 14 * u : hemOf(m, d.len), nk = d.neck === 'open' || d.neck === 'v' ? [m.nk + 5 * u, m.neckY - 5 * u] : neckline(m, d.neck)[0];
    const sd = sides(m, hemY, tucked ? Math.min(e, 6 * u) : e, tucked ? .25 : d.box || (d.e < 5 ? .45 : .85), !d.sl, tucked ? 0 : d.flare, !tucked && d.flare ? m.waistY : 0), cut = neckCut(nk, 3 * u), cami = d.neck === 'cami';
    const woven = d.placket === 1 || d.neck === 'bow';
    let i = both(s => L(`M${X(s, m.wAt(m.waistY))} ${n(m.waistY - 14 * u)}q${n(-s * 16 * u)} ${n(4 * u)} ${n(-s * 24 * u)} ${n(16 * u)}`, ln, 1.2, 'opacity=".5"'));
    if (woven) i += L(`M${X(-1, m.sh + 20)} ${n(m.shY + 21 * u)}Q200 ${n(m.shY + 27 * u)} ${X(1, m.sh + 20)} ${n(m.shY + 21 * u)}`, st, 1.3) + both(s => L(`M${X(s, 6 * u)} ${n(m.shY + 25 * u)}L${X(s, 7 * u)} ${n(hemY + 12)}`, ln, 1, 'opacity=".55"')) + L(`M${n(200 - 5 * u)} ${n(m.shY + 25 * u)}q${n(5 * u)} ${n(9 * u)} ${n(10 * u)} 0`, ln, 1.3);
    if (d.nohem && !tucked) i += L(`M0 ${n(hemY - 4 * u)}H400`, ln, 1.1);
    if (d.flare) i += L(`M0 ${n(m.waistY)}Q200 ${n(m.waistY + 6 * u)} 400 ${n(m.waistY)}`, ln, 1.4) + [-.8, -.5, -.2, .2, .5, .8].map(k => L(`M${n(200 + k * m.waist)} ${n(m.waistY + 7 * u)}L${n(200 + k * (m.hip + d.flare * u))} ${n(hemY + 9)}`, ln, 1.1, 'opacity=".55"')).join('');
    if (has('sidepanel')) i += both(s => F(`M${X(s, m.chest + e - 9 * u)} ${n(m.shY)}H${X(s, m.chest + 90)}V${n(hemY + 30)}H${X(s, m.chest + e - 9 * u)}Z`, lum(hex) > .8 ? '#27345a' : '#f3f1ea'));
    if (has('number')) i += `<g transform="translate(200 ${n(m.armY + 26 * u)}) scale(${n(1.7 * u * 100) / 100})">` + L('M-21 -5q3 -12 12 -5q4 8 -12 27h17M5 -13h17l-10 30', lum(hex) > .8 ? '#27345a' : '#f3f1ea', 6) + '</g>';
    if (d.rib && !tucked) i += `<rect x="0" y="${n(hemY - 13 * u)}" width="400" height="40" fill="${tone(hex, -.1)}" opacity=".75"/>` + L(`M0 ${n(hemY - 13 * u)}H400`, ln, 1.2);
    let main = piece(cami ? camiShape(m, sd, 5 * u, true) : shell(nk, sd, 5 * u, cut), c, hex, i), slv, trim = '', hood = '';
    const arm = both(s => L(`M${pt(side([sd[0]], s)[0])}${curve(side(sd.slice(0, 3), s))}`, tone(hex, -.14), 3.4 * u)), wc = { fill: W, defs: '' };
    if (d.layer === 'shirt') { const s0 = sides(m, tucked ? hemY : hemY + 13 * u, tucked ? Math.min(e, 6 * u) : e * .8, .8, false);
      main = piece(shell([m.nk + 1, m.neckY - 9 * u], s0, 5 * u, neckCut([m.nk + 1, m.neckY - 9 * u], 3 * u)), wc, W) + main + arm; slv = sleeves(m, { d: { sl: 1, cuff: 1, sw: 1 } }, W, wc, e * .8, s0); trim = collarBack(m, W);
    } else if (d.layer === 'bustier') { const s0 = sides(m, tucked ? hemY : hemOf(m, .9), 5 * u, .3, false), y = m.armY + 2 * u, b = [[m.chest + 3 * u, y], [m.wAt(lerp(y, hemY, .5)) + 3 * u, lerp(y, hemY, .5)], [m.wAt(hemY) + 4 * u, hemY]], R = side(b, 1), Q = side(b, -1).reverse();
      main = piece(shell(nk, s0, 5 * u, cut), wc, W) + both(s => L(`M${X(s, m.chest * .55)} ${n(y + 2 * u)}L${X(s, m.nk + 15 * u)} ${n(m.neckY)}`, tone(hex, -.08), 5 * u)) + piece(`M${pt(R[0])}${curve(R)}Q200 ${n(hemY + 14 * u)} ${pt(Q[0])}${curve(Q)}Z`, c, hex, both(s => L(`M${X(s, m.chest * .5)} ${n(y)}L${X(s, m.waist * .45)} ${n(hemY + 12)}`, ln, 1.2)) + L(`M200 ${n(y)}V${n(hemY + 20)}`, '#b9bcc2', 1.8));
      slv = sleeves(m, { d: { sl: .4 } }, W, wc, 5 * u, s0);
    } else { slv = sleeves(m, it, d.slc || hex, d.slc ? { fill: d.slc, defs: '' } : c, e, sd, d.slc ? { rib: hex } : {}); if (!d.sl && !cami) trim += arm; }
    const k = d.neck, lt = tone(hex, .06);
    if (cami) trim += camiStraps(m, it, hex, true);
    else if (!d.layer) {
      if (k === 'collar' || k === 'open' || k === 'peter') trim += collarBack(m, k === 'peter' ? (lum(hex) > .8 ? tone(hex, -.04) : W) : d.colc || (d.pat && d.pat !== 'ribknit' ? tone(hex, -.05) : lt), k === 'peter' ? 25 : 17, k === 'peter' ? 17 : 13);
      else if (k === 'turtle') trim += collarBack(m, lt, 20, 6); else if (k === 'half') trim += collarBack(m, lt, 21, 9); else if (k === 'bow' || k === 'band' || k === 'ruffle') trim += bandBack(m, lt, 13, 6);
      else if (k === 'hood') hood = hoodBack(m, hex);
      else trim += L(`M${n(200 - nk[0])} ${n(nk[1])}Q200 ${n(nk[1] + 6 * u)} ${n(200 + nk[0])} ${n(nk[1])}`, tone(hex, -.14), 4.6 * u);
    } else if (d.layer === 'bustier') trim += L(`M${n(200 - nk[0])} ${n(nk[1])}Q200 ${n(nk[1] + 6 * u)} ${n(200 + nk[0])} ${n(nk[1])}`, '#dedbd2', 4.6 * u);
    return { defs: c.defs, main, trim, hood, sleeves: slv };
  }

  function bottomBack(m, it, hex) {
    const d = it.d, u = m.u, ln = lineOf(hex), c = fabric(it, hex), t = m.waistY - 5 * u, has = hasOf(it), X = (s, v) => n(200 + s * v), st = d.jean ? '#d59b55' : ln, w = m.wAt(t) + 3 * u;
    const end = lerp(m.crotchY, m.ankleY + 10 * u, d.len || 1); let path, i = '';
    const patch = (y = 25) => both(s => F(`M${X(s, 15 * u)} ${n(t + y * u)}h${n(s * 34 * u)}v${n(30 * u)}l${n(-s * 17 * u)} ${n(8 * u)}l${n(-s * 17 * u)} ${n(-8 * u)}Z`, tone(hex, -.05), st) + L(`M${X(s, 15 * u)} ${n(t + (y + 5) * u)}h${n(s * 34 * u)}`, st, 1));
    const yoke = L(`M${X(-1, m.hip + 20)} ${n(t + 14 * u)}L200 ${n(t + 25 * u)}L${X(1, m.hip + 20)} ${n(t + 14 * u)}`, st, 1.3);
    if (d.skirt) {
      const hw = m.hip + (6 + d.flare * .25) * u, ew = m.hip + d.flare * u;
      path = shell([0, t], skirtPts(m, d, t, end, w), 13 * u, 'Z');
      if (d.pleat) i += skirtLines(m, t + 12 * u, end, w, ew, hex, 7);
      else { i += both(s => L(`M${X(s, w * .5)} ${n(t + 12 * u)}L${X(s, w * .56)} ${n(m.hipY - 14 * u)}`, ln, 1.2)) + L(`M200 ${n(t)}V${n(d.jean ? end + 20 : m.hipY)}`, d.jean ? st : '#b9bcc2', 1.4); if (d.jean) i += yoke + patch(30); if (has('slit')) i += F(`M200 ${n(lerp(m.hipY, end, .7))}L${n(200 - 5 * u)} ${n(end + 20)}H${n(200 + 5 * u)}Z`, tone(hex, -.45), ln); }
      if (has('tier')) i += tiers([.3, .64].map(k => lerp(m.hipY - 14 * u, end, k)), hex, u);
      if (has('trim')) i += trimEdge(m, hex, end, u);
      if (d.mermaid) i += both(s => L(`M${X(s, hw * .3)} ${n(lerp(m.hipY, end, .62))}L${X(s, ew * .5)} ${n(end + 10)}`, ln, 1.1, 'opacity=".55"'));
      if (d.sheen) i += F(`M${n(200 + w * .3)} ${n(t)}L${n(200 + hw * .4)} ${n(end + 12)}h${n(18 * u)}L${n(200 + w * .5)} ${n(t)}Z`, 'rgba(255,255,255,.24)');
    } else {
      const edge = []; path = legs(m, t, 3 * u, d.k * u, d.hem * u, end, 5 * u, (d.curve || 0) * u, edge);
      const kx = m.legX.knee + (d.curve || 0) * .85 * u, kw = m.legW.knee + d.k * u;
      i += L(`M200 ${n(t)}V${n(m.crotchY + 6 * u)}`, st, 1.3) + both(s => L(`M200 ${n(m.crotchY - 1 * u)}Q${X(s, m.hip * .45)} ${n(m.crotchY + 9 * u)} ${X(s, m.hip * .8)} ${n(m.crotchY - 3 * u)}`, ln, 1.1, 'opacity=".5"'));
      if (d.jean) i += yoke + patch(); else if (has('plain')) i += yoke;
      else if (has('fatigue')) i += both(s => F(`M${X(s, 13 * u)} ${n(t + 24 * u)}h${n(s * 38 * u)}v${n(40 * u)}h${n(-s * 38 * u)}Z`, tone(hex, -.04), ln) + F(`M${X(s, 12 * u)} ${n(t + 22 * u)}h${n(s * 40 * u)}v${n(13 * u)}h${n(-s * 40 * u)}Z`, tone(hex, -.12), ln) + `<circle cx="${X(s, 32 * u)}" cy="${n(t + 30 * u)}" r="${n(2 * u)}" fill="${tone(hex, -.45)}"/>`);
      else if (has('doubleknee') || has('loop')) i += yoke + patch(28);
      else if (has('ewaist') || d.cuff) i += F(`M${X(1, 16 * u)} ${n(t + 27 * u)}h${n(33 * u)}v${n(36 * u)}h${n(-33 * u)}Z`, tone(hex, -.04), ln);
      else i += both(s => L(`M${X(s, 15 * u)} ${n(t + 30 * u)}h${n(s * 32 * u)}`, tone(hex, -.4), 2.6 * u) + `<circle cx="${X(s, 31 * u)}" cy="${n(t + 36 * u)}" r="${n(1.8 * u)}" fill="${tone(hex, -.45)}"/>` + L(`M${X(s, 30 * u)} ${n(t + 12 * u)}v${n(14 * u)}`, ln, 1.1));
      if (d.crease) i += both(s => L(`M${X(s, m.legX.hip)} ${n(m.crotchY)}L${X(s, m.legX.knee)} ${n(m.kneeY)}L${X(s, m.legX.ankle + d.hem * .15 * u)} ${n(end)}`, ln, 1.2, 'opacity=".8"'));
      else if ((d.len || 1) > .8) i += both(s => L(`M${X(s, kx - 13 * u)} ${n(m.kneeY)}q${n(s * 12 * u)} ${n(-6 * u)} ${n(s * 24 * u)} 0M${X(s, kx - 10 * u)} ${n(m.kneeY + 9 * u)}q${n(s * 10 * u)} ${n(-5 * u)} ${n(s * 20 * u)} 0`, ln, 1.2, 'opacity=".55"'));
      if (has('sideline')) { const f = lum(hex) > .8 ? '#27345a' : '#f3f1ea'; for (const k of [5, 11]) i += both(s => { const q = side(edge.map(p => [p[0] - k * u, p[1]]), s); return L(`M${pt(q[0])}${curve(q)}`, f, 2.8 * u); }); }
      if (has('curveseam')) i += both(s => { const z = side([[m.legX.hip, m.crotchY], [kx + 1 * u, m.kneeY], [m.legX.ankle + 3 * u, end]], s); return L(`M${pt(z[0])}${curve(z)}`, st, 1.3); });
      if (d.cargo) i += both(s => F(`M${X(s, m.legX.knee + 12 * u)} ${n(m.kneeY - 66 * u)}h${n(s * 60 * u)}v${n(50 * u)}h${n(-s * 60 * u)}Z`, tone(hex, -.07), ln) + F(`M${X(s, m.legX.knee + 10 * u)} ${n(m.kneeY - 68 * u)}h${n(s * 60 * u)}v${n(15 * u)}h${n(-s * 60 * u)}Z`, tone(hex, -.14), ln));
      if (d.sheen) i += both(s => L(`M${X(s, m.legX.hip + 4 * u)} ${n(m.hipY + 30 * u)}L${X(s, kx + kw * .3)} ${n(m.kneeY - 16 * u)}M${X(s, kx + kw * .3)} ${n(m.kneeY + 26 * u)}V${n(end - 44 * u)}`, '#fff', 8 * u, 'opacity=".15"'));
      if (d.jean) i += L(`M0 ${n(end - 5 * u)}H400`, st, 1.1, 'stroke-dasharray="3 2"');
      if (d.cuff) i += `<rect x="0" y="${n(end - 14 * u)}" width="400" height="30" fill="${tone(hex, -.15)}"/>`;
      if (has('para')) i += L(`M0 ${n(end - 15 * u)}H400`, ln, 1.3);
    }
    if (d.skirt && d.balloon) i += K.balloonFolds(t, end, w, m.hip + d.flare * u, hex, u); if (has('tulle')) i += K.tulle(t, end, w, m.hip + d.flare * u, hex, u); if (has('hemline')) i += [6, 12].map(k => L(`M0 ${n(end - k * u)}Q200 ${n(end + (19 - k) * u)} 400 ${n(end - k * u)}`, lum(hex) > .7 ? '#27345a' : '#f6f3ea', 2.4 * u)).join('');
    i += `<rect x="0" y="${n(t)}" width="400" height="${n(12 * u)}" fill="${tone(hex, -.07)}"/>` + L(`M0 ${n(t + 12 * u)}H400`, ln, 1.2);
    if (has('ewaist') || d.cuff) for (let k = -9; k <= 9; k++) i += L(`M${n(200 + k * w / 9)} ${n(t + 1)}v${n(15 * u)}`, ln, 1, 'opacity=".6"');
    else if (!d.skirt && !has('plain')) i += [-.62, 0, .62].map(k => `<rect x="${n(200 + k * w - 2.5 * u)}" y="${n(t - 1)}" width="${n(5 * u)}" height="${n(15 * u)}" fill="${tone(hex, .03)}" stroke="${st}" stroke-width=".9"/>`).join('');
    return { defs: c.defs, main: piece(path, c, hex, i) };
  }

  function dressBack(m, it, hex) {
    const d = it.d, u = m.u, e = d.e * u, c = fabric(it, hex), ln = lineOf(hex), has = hasOf(it), X = (s, v) => n(200 + s * v), cami = d.neck === 'cami', end = d.pants ? m.waistY + 7 * u : lerp(m.crotchY, m.ankleY, d.len), hem = d.pants ? 2 : 13 * u, nk = d.neck === 'v' ? [m.nk + 5 * u, m.neckY - 5 * u] : neckline(m, d.neck)[0];
    const sd = sides(m, end, e, d.e > 6 ? .4 : .15, !d.sl || cami, d.flare || 0, d.waist ? m.waistY : m.hipY); let i = '', under = '', slv, defs = c.defs;
    if (d.placket) i += L(`M0 ${n(m.shY + 21 * u)}Q200 ${n(m.shY + 27 * u)} 400 ${n(m.shY + 21 * u)}`, ln, 1.3); else if (!['knit', 'ribknit'].includes(d.pat) && !has('wrap') && !d.bib) i += L(`M200 ${n(cami ? camiY(m) : nk[1])}V${n(m.hipY - 10 * u)}`, '#b9bcc2', 1.5);
    if (d.seam) i += L(`M0 ${n(m.waistY)}Q200 ${n(m.waistY + 7 * u)} 400 ${n(m.waistY)}`, ln, 1.4);
    if (has('tier')) i += tiers((d.len < .4 ? [.46] : [.02, .36, .68]).map(k => lerp(m.waistY + 12 * u, end, k)), hex, u);
    else if (d.flare > 15) i += [-.7, -.35, .35, .7].map(k => L(`M${n(200 + k * m.waist * .8)} ${n(m.waistY + 12 * u)}L${n(200 + k * (m.hip + d.flare * u))} ${n(end + 10)}`, ln, 1.2, 'opacity=".5"')).join('');
    if (has('trim')) i += trimEdge(m, hex, end, u); if (has('pleat')) i += K.skirtLines(m, m.waistY + 8 * u, end, m.waist, m.hip + d.flare * u, hex, 7);
    if (d.belt || has('wrap')) i += `<rect x="0" y="${n(m.waistY - 6 * u)}" width="400" height="${n(12 * u)}" fill="${tone(hex, has('wrap') ? -.08 : -.16)}" stroke="${ln}"/>`;
    if (d.layer) { const wc = { fill: W, defs: '' }, s0 = sides(m, m.waistY + 16 * u, 5 * u, .3, false), k0 = neckline(m, 'crew')[0];
      under = piece(shell(k0, s0, 5 * u, neckCut(k0, 3 * u)), wc, W) + L(`M${n(200 - k0[0])} ${n(k0[1])}Q200 ${n(k0[1] + 6 * u)} ${n(200 + k0[0])} ${n(k0[1])}`, '#dedbd2', 4.6 * u); slv = sleeves(m, { d: { sl: d.sl } }, W, wc, 5 * u, s0);
    } else slv = sleeves(m, it, hex, c, e, sd);
    let main = piece(cami ? camiShape(m, sd, hem, true) : shell(nk, sd, hem, neckCut(nk, 3 * u)), c, hex, i);
    if (d.bib) { const w = m.wAt(m.waistY) + 4 * u, y = m.waistY - 22 * u, g = (c0, k) => both(s => L(`M${X(s, 8 * u)} ${n(m.waistY - 34 * u)}L${X(s, m.nk + 17 * u)} ${n(m.neckY + 1 * u)}`, c0, k * u, 'style="stroke-linecap:butt"'));
      main = g(ln, 11) + g(hex, 9) + piece(`M${X(1, 14 * u)} ${n(m.waistY - 42 * u)}Q${X(1, 22 * u)} ${n(y)} ${X(1, w)} ${n(y + 8 * u)}V${n(end)}H${X(-1, w)}V${n(y + 8 * u)}Q${X(-1, 22 * u)} ${n(y)} ${X(-1, 14 * u)} ${n(m.waistY - 42 * u)}Z`, c, hex); }
    if (d.pants) { const b = bottomBack(m, jumpLegs(it), hex); main = b.main + main; defs += b.defs; }
    const k = d.neck; let trim = k === 'collar' ? collarBack(m, tone(hex, .06)) : k === 'turtle' ? collarBack(m, tone(hex, .04), 20, 6) : cami ? camiStraps(m, it, hex, true) : '';
    if (!d.sl && !cami && !d.bib) trim += both(s => L(`M${pt(side([sd[0]], s)[0])}${curve(side(sd.slice(0, 3), s))}`, tone(hex, -.14), 2.4 * u));
    return { defs, main: under + main, trim, sleeves: slv };
  }

  function outerBack(m, it, hex) {
    const d = it.d, u = m.u, ln = lineOf(hex), has = hasOf(it), X = (s, v) => n(200 + s * v), c = fabric(it, hex), o = outerShape(m, it), { end, ny, gN, gather, rH, bodyEnd, ribW, sd, seams, q } = o, st = d.stitch || ln, wide = m.hip + 100 * u;
    const lapel = ['notch', 'peak', 'shawl', 'moto'].includes(d.col), row = (y, col = ln, w = 1.3, x = '', sag = 5) => L(`M${n(200 - wide)} ${n(y)}Q200 ${n(y + sag * u)} ${n(200 + wide)} ${n(y)}`, col, w, x);
    let i = '', t = '', hood = '';
    if (q) for (const y of seams) i += row(y, ln, 1.6) + row(y + 5 * u, '#fff', 3.4 * u, 'opacity=".16"');
    if (d.sheen) i += both(s => L(`M${X(s, m.chest * .6)} ${n(m.armY)}Q${X(s, m.chest * .68)} ${n(m.waistY - 20 * u)} ${X(s, m.waist * .6)} ${n(m.waistY)}`, '#fff', 7 * u, `opacity="${d.sheen}"`));
    if (gather) i += both(s => [.1, .3, .5, .72, .9].map(k => L(`M${X(s, ribW * k)} ${n(bodyEnd)}q${n(s * 2 * u)} ${n(-9 * u)} ${n(s * (k * 6 - 1) * u)} ${n(-17 * u)}`, ln, 1.1, 'opacity=".65"')).join(''));
    if (has('block')) i += F(`M0 0H400V${n(m.armY + 14 * u)}H0Z`, '#f3f1ea', ln);
    if (has('trucker')) { const y = m.armY - 8 * u; i += row(y, st, 1.2, '', 3) + row(y + 3 * u, st, 1, '', 3) + both(s => L(`M${X(s, m.chest * .52)} ${n(y + 5 * u)}L${X(s, m.waist * .3)} ${n(end)}`, st, 1.2) + F(`M${X(s, m.waist * .5)} ${n(end - 9 * u)}h${n(s * 24 * u)}v${n(7 * u)}h${n(-s * 24 * u)}Z`, tone(hex, .05), st) + `<circle cx="${X(s, m.waist * .5 + 5 * u)}" cy="${n(end - 5.5 * u)}" r="${n(2 * u)}" fill="#c78d4a"/>`) + row(end - 12 * u, st, 1.2, '', 2); }
    if (has('yoke') || has('workpatch') || has('chestflap') || ['rider', 'racer', 'safari', 'field', 'hunting'].includes(it.id)) i += row(m.shY + 25 * u, st, 1.3);
    if (it.id === 'rider' || it.id === 'safari') i += both(s => L(`M${X(s, m.chest * .78)} ${n(m.shY + 26 * u)}Q${X(s, m.chest * .66)} ${n(m.waistY - 20 * u)} ${X(s, m.waist * .72)} ${n(m.waistY)}`, ln, 1.2));
    const slitY = d.long ? m.hipY + 6 * u : lerp(m.waistY, end, .5);
    if ((lapel && it.id !== 'rider') || (d.long && !q) || it.id === 'hunting') { i += L(`M200 ${n(ny)}V${n(slitY)}`, ln, 1.1, 'opacity=".75"') + L(`M200 ${n(slitY)}L${n(200 + 2 * u)} ${n(end + 12)}`, tone(hex, -.45), 2.6 * u); if (['blazer', 'dblazer', 'lblazer', 'cordblazer'].includes(it.id)) i += both(s => L(`M${X(s, m.chest * .55)} ${n(m.armY)}Q${X(s, m.waist * .5)} ${n(m.waistY)} ${X(s, m.hip * .6)} ${n(end + 6)}`, ln, 1, 'opacity=".55"')); }
    if (it.id === 'polocoat' || it.id === 'dcoat') i += F(`M${n(200 - m.waist * .62)} ${n(m.waistY - 6 * u)}h${n(m.waist * 1.24)}v${n(13 * u)}h${n(-m.waist * 1.24)}Z`, tone(hex, -.07), ln) + both(s => `<circle cx="${X(s, m.waist * .5)}" cy="${n(m.waistY + .5 * u)}" r="${n(2.8 * u)}" fill="${d.btnc || tone(hex, -.5)}"/>`);
    if (has('gunflap')) i += F(`M0 0H400V${n(m.armY)}Q${X(1, m.chest * .5)} ${n(m.armY + 34 * u)} 200 ${n(m.armY + 34 * u)}Q${X(-1, m.chest * .5)} ${n(m.armY + 34 * u)} 0 ${n(m.armY)}Z`, tone(hex, .04), ln);
    if (has('waistcord')) i += row(m.waistY + 2 * u, ln, 1.3, 'stroke-dasharray="5 3"', 3);
    if (has('workzip')) i += row(m.shY + 26 * u, ln, 1.2) + row(m.shY + 29 * u, ln, 1, 'stroke-dasharray="3 2"') + row(end - 11 * u, ln, 1.1, '', 3) + both(s => L(`M${X(s, m.chest * .72)} ${n(m.shY + 28 * u)}Q${X(s, m.chest * .62)} ${n(m.armY + 20 * u)} ${X(s, m.waist * .8)} ${n(end)}`, ln, 1.1, 'opacity=".7"') + F(`M${X(s, m.waist * .5)} ${n(end - 9 * u)}h${n(s * 26 * u)}v${n(7 * u)}h${n(-s * 26 * u)}Z`, tone(hex, .05), ln));
    if (has('n3b')) i += row(m.waistY + 2 * u, ln, 1.2);
    if (has('drawhem')) i += row(end - 9 * u, ln, 1.1);
    if (has('belt') || has('tie')) i += `<rect x="0" y="${n(m.waistY - 7 * u)}" width="400" height="${n(14 * u)}" fill="${tone(hex, -.09)}" stroke="${ln}"/>` + both(s => `<rect x="${n(200 + s * m.waist * .7 - 2.5 * u)}" y="${n(m.waistY - 10 * u)}" width="${n(5 * u)}" height="${n(20 * u)}" fill="${tone(hex, .04)}" stroke="${ln}"/>`);
    if (has('hembelt')) i += `<rect x="0" y="${n(end - 13 * u)}" width="400" height="${n(24 * u)}" fill="${tone(hex, .05)}" stroke="${ln}"/>`;
    if (!q && !gather && !has('diamond')) i += both(s => L(`M${X(s, m.wAt(m.waistY) + d.e * .8 * u)} ${n(m.waistY - 16 * u)}q${n(-s * 14 * u)} ${n(5 * u)} ${n(-s * 20 * u)} ${n(17 * u)}`, ln, 1.1, 'opacity=".45"'));
    const nk = [gN, ny]; t += piece(shell(nk, sd, gather ? 0 : 4 * u, neckCut(nk, 3 * u)), c, hex, i);
    if (has('trimmed')) { const R = side(sd, 1), Q = side(sd, -1).reverse(), z = `M${pt(R[R.length - 1])}Q200 ${n(bodyEnd + 4 * u)} ${pt(Q[0])}`; t += L(z, d.trim || '#26262a', 8 * u) + L(z, hex, 2.2 * u, 'stroke-dasharray="3 3"') + L(`M${n(200 - gN)} ${n(ny)}Q200 ${n(ny + 6 * u)} ${n(200 + gN)} ${n(ny)}`, d.trim || '#26262a', 7 * u); }
    if (d.hem === 'rib') t += ribbed(`M${n(200 - ribW)} ${n(bodyEnd - 1)}H${n(200 + ribW)}L${n(200 + ribW - 2 * u)} ${n(end)}Q200 ${n(end + 5 * u)} ${n(200 - ribW + 2 * u)} ${n(end)}Z`, d.ribc || hex, u, has('varsity') ? [5, 11].map(k => L(`M0 ${n(bodyEnd + k * u)}H400`, FUR, 2.6 * u)).join('') : '');
    if (d.hem === 'shear') { const w = sd[sd.length - 1][0] + 2 * u; t += furry(`M${n(200 - w)} ${n(end - 8 * u)}H${n(200 + w)}v${n(12 * u)}Q200 ${n(end + 10 * u)} ${n(200 - w)} ${n(end + 4 * u)}Z`, u); }
    const lt = tone(d.colc || hex, .07), K2 = d.col;
    if (K2 === 'hood') hood = hoodBack(m, hex, has('fur')); else if (K2 === 'rib') t += collarBack(m, tone(hex, -.07), 14, 13, p => ribbed(p, d.ribc || hex, u, has('varsity') ? L(`M${n(200 - m.nk - 8 * u)} ${n(m.neckY - 5 * u)}Q200 ${n(m.neckY)} ${n(200 + m.nk + 8 * u)} ${n(m.neckY - 5 * u)}`, FUR, 2.6 * u) : ''));
    else if (K2 === 'shear') t += collarBack(m, FUR, 29, 21, p => furry(p, u)); else if (K2 === 'stand') t += collarBack(m, lt, d.tall ? 26 : 19, d.tall ? 15 : 10); else if (K2 === 'cord') t += collarBack(m, d.colc || '#6b4632', 23, 18);
    else if (K2 === 'v') t += has('bindv') ? L(`M${n(200 - gN)} ${n(ny)}Q200 ${n(ny + 6 * u)} ${n(200 + gN)} ${n(ny)}`, tone(hex, -.13), 9 * u) : ''; else if (K2 !== 'crew') t += collarBack(m, lt, K2 === 'shirt' ? 20 : 23, K2 === 'shirt' ? 16 : 15);
    return { cover: K.coverFront(m, sd, end, d.novs), defs: c.defs, main: t, hood, sleeves: d.novs ? '' : outerSleeves(m, it, hex, c, sd, -1) };
  }

  const { SHOE, HAND, WRAPS } = K, PLAT = { platmary: 14, platloafer: 14, platcanvas: 14 }, BAGS = ['shoulder', 'hobo', 'baguette'];
  const SOLE = { sneaker: [7, RUB], german: [7, '#b98a55'], canvas: [7, RUB], hightop: [7, RUB], runner: [10, RUB], chunky: [13, RUB], walker: [8, 0], workboot: [8, '#efe9da'], desert: [7, '#d9b887'], padding: [7, '#33333a'], furboot: [6, '#cfae82'], rainshort: [8, 0], rainlong: [8, 0], boat: [6, '#f4f1e9'], sandal: [5, '#c49a6c'], corkslide: [6, '#c49a6c'], clog: [6, '#c49a6c'], sportsandal: [8, '#3b3b40'], slide: [8, 0], flipflop: [5, 0], heelsandal: [3, '#c9a27a'] };
  const TALL = { hightop: 51, walker: 66, workboot: 54, desert: 38, runner: 31, chunky: 35, loafer: 24, tassel: 24, boat: 24, flat: 17, maryjane: 18, pump: 22, slingback: 12, padding: 26, sneaker: 29 };
  const HEELED = ['pump', 'slingback', 'heelsandal', 'mule', 'heelboot', 'midboots', 'western'];
  function shaftPath(m, s, shaft, ex) { const y1 = lerp(m.ankleY, m.kneeY, shaft), ps = [0, .25, .5, .75, 1].map(k => { const y = lerp(y1, m.ankleY + 4, k), [x, w] = m.legAt(y); return [x, w + ex * lerp(1, .3, k), y]; });
    const o = side(ps.map(p => [p[0] + p[1], p[2]]), s), i = side(ps.map(p => [Math.max(1, p[0] - p[1]), p[2]]), s).reverse(); return [`M${pt(o[0])}${curve(o)}L${pt(i[0])}${curve(i)}Z`, o[0], i[i.length - 1], y1]; }
  function shoesBack(m, it, hex) {
    const id = it.d.t, t = SHOE[id] || id, ln = lineOf(hex), wide = m.legW.ankle / m.u / 11.5, [sh, sc0] = PLAT[id] ? [14, id === 'platcanvas' ? RUB : id === 'platloafer' ? '#2b2b30' : tone(hex, lum(hex) > .7 ? -.08 : -.5)] : id === 'wedge' ? [17, '#d6b684'] : id === 'furslide' ? [8, '#d8c3a0'] : SOLE[t] || [5, 0], sc = sc0 || tone(hex, -.5), H = it.d.shaft ? 34 : (TALL[t] || 28) + (PLAT[id] ? 7 : 0), f = (d, c = hex, k = ln) => `<path d="${d}" fill="${c}" stroke="${k}" stroke-width=".9" stroke-linejoin="round"/>`, l = (d, c, w) => L(d, c, w), open = isOpenSole(t), strap = ['sandal', 'sportsandal', 'heelsandal'].includes(t), hl = HEELED.includes(t) && id !== 'wedge';
    let g = '';
    if (!open && !strap) g += f(`M-12 -${H}C-12 -${n(H * .6)} -14 -12 -14 -${sh}H14C14 -12 12 -${n(H * .6)} 12 -${H}Q0 -${H - 4} -12 -${H}Z`) + (it.d.shaft ? '' : f(`M-6 -${H - 1.5}Q0 -${H - 3.5} 6 -${H - 1.5}L7.5 -${sh}H-7.5Z`, t === 'german' && lum(hex) > .6 ? '#b9b3a6' : tone(hex, -.12))) + (it.d.shaft || H < 20 ? '' : l(`M0 -${H - 4}V-${sh}`, ln, .8));
    if (strap) g += f('M-12 -30Q0 -26 12 -30L12.3 -24Q0 -20 -12.3 -24Z') + (t === 'heelsandal' ? f('M-9 -25H9L10 -6H-10Z') : f('M-10 -13Q0 -10 10 -13L11 -5H-11Z'));
    if (t === 'slingback') g += l('M-12 -20Q0 -15 12 -20', ln, 3.4) + l('M-12 -20Q0 -15 12 -20', hex, 2.4);
    if (hl) g += f(t === 'heelboot' || t === 'midboots' || t === 'western' || t === 'mule' ? 'M-10 -11H10L8.5 0H-8.500Z' : 'M-9 -11Q0 -8 9 -11L3 0H-3Z', tone(hex, -.4)); else g += f(`M-14.5 -${sh}Q0 -${sh - 1.5} 14.5 -${sh}Q16.5 -1 13 0H-13Q-16.5 -1 -14.5 -${sh}Z`, sc, tone(sc, -.3));
    if (id === 'ankleheel' || id === 'ballet') g += f('M-11.8 -33Q0 -29 11.8 -33L11.5 -28Q0 -24 -11.5 -28Z') + (id === 'ankleheel' ? f('M-5 -30H5L7 -14H-7Z') : '');
    if (id === 'furslide') g += `<g transform="scale(.5)">${furry('M-30 -26C-20 -44 20 -44 30 -26L28 -14Q0 -20 -28 -14Z', .8, hex)}</g>`;
    let boot = '';
    if (it.d.shaft) boot = both(s => { const short = it.d.shaft < .5, [d, a, b, y1] = shaftPath(m, s, it.d.shaft, (short ? 1.6 : 3.5) * m.u); return piece(d, { fill: hex }, hex, L(`M${n((a[0] + b[0]) / 2)} ${n(y1)}V${n(m.ankleY + 4)}`, ln, 1) + (short ? '' : L(`M0 ${n(y1 + 7 * m.u)}H400`, ln, 1))) + (t === 'furboot' ? furry(`M${n(a[0] + s * 3)} ${n(y1 - 5 * m.u)}v${n(18 * m.u)}L${n(b[0] - s * 3)} ${n(y1 + 13 * m.u)}v${n(-18 * m.u)}Z`, m.u) : t === 'boot' && short ? L(`M${n((a[0] + b[0]) / 2 - 4)} ${n(y1 + 5)}q4 -12 8 0`, tone(hex, -.3), 3) : ''); });
    return boot + both(s => `<g transform="translate(${n(200 + s * m.legX.ankle)} 872) scale(${n(s * m.u * wide * 100) / 100} ${n(m.u * 100) / 100})">${g}</g>`);
  }

  function headBack(m, hat) {
    const { skin, hair, hairColor: hc } = m.b, ln = tone(skin, -.26), hl = lineOf(hc), S = (d, o = .45) => L(d, hl, 1.2, `opacity="${o}"`);
    const skull = F('M-37 -8C-38 -42 -20 -50 0 -50C20 -50 38 -42 37 -8C37 20 28 38 15 44Q0 48 -15 44C-28 38 -37 20 -37 -8Z', skin, ln), ears = F('M-37 -4q-9 -3 -7 8q2 9 9 9ZM37 -4q9 -3 7 8q-2 9 -9 9Z', skin, ln);
    const cap = 'M-39 2C-47 -48 -24 -64 2 -63C32 -62 47 -44 39 2C39 18 33 30 23 37Q0 43 -23 37C-33 30 -39 18 -39 2Z';
    let g = skull;
    if (hair === 'short') g = ears + skull + F(cap, hc, hl) + S('M2 -58C-6 -50 -10 -40 -10 -28M8 -50C20 -40 26 -24 28 -8M-20 -44C-28 -32 -32 -16 -32 0M-14 34v-9M0 37v-10M14 34v-9');
    if (hair === 'bob') g += F('M-42 -8C-46 -54 -20 -60 0 -60C20 -60 46 -54 42 -8C48 20 47 40 43 52Q0 62 -43 52C-47 40 -48 20 -42 -8Z', hc, hl) + S('M0 -58V-34M-10 -30C-18 0 -20 30 -20 54M10 -30C18 0 20 30 20 54M-30 -20C-34 10 -34 34 -33 50M30 -20C34 10 34 34 33 50');
    if (hair === 'long') g += F(HAIR_BACK.long, hc, hl) + S('M0 -58V-34M-10 -30C-18 20 -18 80 -16 130M10 -30C18 20 18 80 16 130M-32 -20C-38 30 -38 80 -36 126M32 -20C38 30 38 80 36 126M0 0V130');
    if (hair === 'curly') g = ears + skull + F('M-44 30C-62 22 -58 2 -52 -6C-62 -28 -46 -46 -34 -48C-26 -68 -6 -66 2 -64C18 -70 36 -62 38 -48C54 -44 58 -24 52 -8C60 6 58 24 44 30C34 44 18 40 10 46C0 38 -12 48 -20 42C-30 44 -38 40 -44 30Z', hc, hl) + S('M-30 -30q10 -12 18 0M0 -40q10 -10 18 0M-10 -10q10 -12 18 0M20 -14q10 -8 16 2M-36 4q10 -10 16 2M4 16q10 -10 18 0M-18 24q8 -10 16 0');
    if (hair === 'tied') g = ears + skull + F(cap, hc, hl) + S('M-34 -10C-20 -16 -10 -18 -4 -20M34 -10C20 -16 10 -18 4 -20M-26 26C-18 6 -10 -6 -4 -14M26 26C18 6 10 -6 4 -14M0 -60V-28') + F('M-8 -20C-20 4 -20 46 -2 80C18 48 20 6 8 -20Z', tone(hc, .05), hl) + S('M-4 -12C-10 14 -8 44 -2 70M4 -12C10 14 8 44 1 66') + F('M-9 -26Q0 -30 9 -26V-17Q0 -13 -9 -17Z', '#2340d9', '#1a2c96');
    if (hair === 'none') g = ears + skull;
    return headAt(m, g + hat);
  }
  function hatBack(it, hex) { const t = it.d.t, l = lineOf(hex);
    if (t === 'pearlband') return `<g transform="translate(0 2)">${HATS.pearlband(hex, l).replace(/M-43 -10C[^"]*Z/, 'M-42 -20C-46 -50 -24 -65 0 -65C24 -65 46 -50 42 -20L37 -22C38 -44 20 -56 0 -56C-20 -56 -38 -44 -37 -22Z')}</g>`;
    if (t === 'clip') return `<g transform="scale(-1 1)">${HATS.clip(hex, l)}</g>`;
    if (t === 'visor') return L('M-42 -14Q0 -24 42 -14', l, 10) + L('M-42 -14Q0 -24 42 -14', hex, 8) + F('M-5 -24H5V-13H-5Z', tone(hex, -.2), l);
    if (t === 'newsboy') return F('M-46 -22C-60 -54 -34 -78 0 -78C34 -78 60 -54 46 -22Q0 -12 -46 -22Z', hex, l) + L('M0 -78V-17M-6 -77C-28 -64 -34 -46 -32 -19M6 -77C28 -64 34 -46 32 -19', l, 1.2) + `<circle cx="0" cy="-78" r="4" fill="${tone(hex, -.1)}" stroke="${l}"/>`;
    if (t === 'kerchief') return F('M-43 -14C-48 -50 -26 -67 0 -67C26 -67 48 -50 43 -14L8 12H-8Z', hex, l) + [[-26, -36], [0, -52], [26, -36], [-10, -24], [12, -20], [0, -4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300" fill="${lum(hex) > .6 ? '#c8372f' : '#f6f1e6'}"/>`).join('') + F('M0 10L-14 34L-3 32L0 18L3 32L14 34Z', tone(hex, -.08), l);
    return t === 'ribbon' ? HATS.bow(0, 2, 1.05, hex, l) : t === 'band' ? L('M-42 -20C-44 -46 -24 -61.500 0 -61.500C24 -61.500 44 -46 42 -20', l, 7) + L('M-42 -20C-44 -46 -24 -61.500 0 -61.500C24 -61.500 44 -46 42 -20', hex, 5) : t === 'cap' ? F('M-42 -16C-46 -64 -22 -74 0 -74C22 -74 46 -64 42 -16Q28 -12 17 -12C17 -32 -17 -32 -17 -12Q-28 -12 -42 -16Z', hex, l) + L('M0 -74V-28M-20 -70Q-28 -48 -26 -20M20 -70Q28 -48 26 -20', l, 1.2) + L('M-18 -13Q0 -8 18 -13', tone(hex, -.2), 5) + `<circle cx="0" cy="-74" r="3" fill="${l}"/><rect x="-4" y="-15" width="8" height="7" rx="1" fill="#c3c7cd"/>` : t === 'beret' ? `<g transform="scale(-1 1)">${HATS.beret(hex, l)}</g>` : HATS[t](hex, l); }

  function jewelBack(m, it, hex) { const u = m.u, y = m.neckY, t = it.d.t, q = `M${n(200 - m.nk)} ${n(y - 7 * u)}Q200 ${n(y - 1 * u)} ${n(200 + m.nk)} ${n(y - 7 * u)}`;
    if (t === 'choker') return L(`M${n(200 - m.nk * .93)} ${n(y - 17 * u)}Q200 ${n(y - 13 * u)} ${n(200 + m.nk * .93)} ${n(y - 17 * u)}`, hex, 8 * u);
    return t === 'pearl' ? L(q, tone(hex, -.35), 7.6 * u, 'stroke-dasharray=".1 7"') + L(q, tone(hex, .4), 6 * u, 'stroke-dasharray=".1 7"') : L(q, tone(hex, t === 'chain' ? -.12 : -.35), t === 'layered' ? 3 : 1.8); }
  function jewelSide(m, P, it, hex) { const u = m.u, y = m.neckY, t = it.d.t, dk = tone(hex, -.35), a = `M${n(200 - m.nk * .9)} ${n(y - 8 * u)}`, f = 200 + m.nk * .8, line = (z, x) => L(`${a}Q${n(200 + m.nk * .3)} ${n(y + 4 * u)} ${n(x)} ${n(z)}`, dk, 1.8);
    if (t === 'choker') return L(`M${n(200 - m.nk * .8)} ${n(y - 22 * u)}Q200 ${n(y - 10 * u)} ${n(200 + m.nk * .8)} ${n(y - 13 * u)}`, hex, 9 * u);
    if (t === 'pearl') { const q = `${a}Q${n(200 + m.nk * .2)} ${n(y + 6 * u)} ${n(f)} ${n(y + 18 * u)}`; return L(q, dk, 7.6 * u, 'stroke-dasharray=".1 7"') + L(q, tone(hex, .4), 6 * u, 'stroke-dasharray=".1 7"'); }
    if (t === 'layered') return line(y + 14 * u, f) + line(y + 32 * u, 200 + P(m.shY + 20 * u)[1]) + line(m.armY - 10 * u, 200 + P(m.armY - 10 * u)[1]);
    if (t === 'longneck') { const z = lerp(m.armY, m.waistY, .5), x = 200 + P(z)[1] + 4 * u, c = 200 + P(m.armY)[1] + 4 * u; return L(`${a}Q${n(200 + m.nk * .5)} ${n(m.shY)} ${n(c)} ${n(m.armY)}V${n(z)}`, dk, 1.8) + F(`M${n(c)} ${n(z)}q${n(6 * u)} ${n(12 * u)} 0 ${n(22 * u)}q${n(-6 * u)} ${n(-10 * u)} 0 ${n(-22 * u)}Z`, hex, dk); }
    return L(`${a}Q${n(200 + m.nk * .2)} ${n(y + 4 * u)} ${n(f)} ${n(y + 22 * u)}`, tone(hex, -.12), 1.8); }
  function back(m, o, opt) {
    const p = person(m), u = m.u, skin = m.b.skin, ln = tone(skin, -.26), get = (k, fn, ...a) => o[k] ? fn(m, fit(m, BY[o[k].id]), hexOf(o[k]), ...a) : {}, canTuck = opt.tucked && o.top && o.bottom;
    const T = get('top', topBack, canTuck), D = get('dress', dressBack), B = get('bottom', bottomBack), O = get('outer', outerBack), cov = K.innerCover(m, O, o), hide = g => K.coverIn(cov, g);
    const shoe = o.shoes && BY[o.shoes.id], S = shoe ? shoesBack(m, shoe, hexOf(o.shoes)) : '', slim = o.bottom && !BY[o.bottom.id].d.skirt && BY[o.bottom.id].d.k <= 8 && !BY[o.bottom.id].d.len, over = shoe && shoe.d.shaft > .5 && slim;
    let sock = '', warm = ''; if (o.socks) { const h = hexOf(o.socks); const it = BY[o.socks.id]; if (it.d.warm) { sock = it.d.under ? K.socks(m, { d: it.d.under }, COLORS[it.d.under.c][1], true) : ''; warm = K.socks(m, { d: Object.assign({}, it.d, { under: 0 }) }, h, true); } else sock = K.socks(m, it, h, true); }
    const X = (s, v) => n(200 + s * v), neck = `M${X(-1, m.nk * .86)} ${n(m.headCy + 26 * m.headS)}Q${X(-1, m.nk * .86)} ${n(m.neckY - 20 * u)} ${X(-1, m.nk)} ${n(m.neckY - 8 * u)}Q${X(-1, m.nk)} ${n(m.neckY)} ${X(-1, m.sh * .7)} ${n(m.shY)}H${X(1, m.sh * .7)}Q${X(1, m.nk)} ${n(m.neckY)} ${X(1, m.nk)} ${n(m.neckY - 8 * u)}Q${X(1, m.nk * .86)} ${n(m.neckY - 20 * u)} ${X(1, m.nk * .86)} ${n(m.headCy + 26 * m.headS)}Z`;
    const nk = [m.nk, m.neckY - 4 * u], torso = F(shell(nk, sides(m, m.hipY, 0, 0, false), 4, neckCut(nk, 0)), skin, ln) + F(neck, skin) + L(`M${X(-1, m.nk * .86)} ${n(m.headCy + 26 * m.headS)}Q${X(-1, m.nk * .86)} ${n(m.neckY - 20 * u)} ${X(-1, m.nk)} ${n(m.neckY - 8 * u)}M${X(1, m.nk * .86)} ${n(m.headCy + 26 * m.headS)}Q${X(1, m.nk * .86)} ${n(m.neckY - 20 * u)} ${X(1, m.nk)} ${n(m.neckY - 8 * u)}`, ln, 1.3);
    const legBack = p.legsBack + both(s => L(`M${X(s, m.legX.knee - 9 * u)} ${n(m.kneeY)}q${n(s * 9 * u)} ${n(5 * u)} ${n(s * 18 * u)} 0`, ln, 1.2));
    const slv = O.sleeves ? 1 : o.top ? (BY[o.top.id].d.layer === 'shirt' ? 1 : BY[o.top.id].d.sl) : o.dress ? BY[o.dress.id].d.sl : 0, armFrom = slv > .7 ? .9 : slv ? slv * .75 : 0;
    const out = K.hoodOut(o), pack = K.strapped(o), top = out || (pack && !o.outer) ? y0(T.hood) : '', under = pack && (top || O.hood) && o.neck && BY[o.neck.id].d.t !== 'shawl'; // under: 목도리를 후드 위에 두른다
    let bag = '', bagFar = ''; // 앞면 기준 좌우가 뒤에서는 반대로 보인다
    if (o.bag) { const it = BY[o.bag.id], h = hexOf(o.bag), t = it.d.t, b = K.bagM(m, t), v = b.u, hx = 200 + m.armPts[2][0] + 3 * u, hy = m.armPts[2][1] + 24 * u;
      if (t === 'cross') { const x = 200 + m.hip + 2 * v, y = m.hipY - 22 * v; bag = L(`M${X(-1, m.sh * .62)} ${n(m.shY)}Q${X(-1, m.chest * .2)} ${n(m.waistY - 30 * u)} ${n(x - 20 * v)} ${n(y + 6 * v)}`, tone(h, -.25), 4 * v) + K.plainCross(b, h, x - 46 * v, y).replace(/<path[^>]*stroke="#b9bcc2"[^>]*\/>/, ''); }
      else if (K.CROSS.includes(t)) { const x = 200 + m.hip - 38 * v, y = m.hipY - 18 * v; bag = K.crossStrap(t, `M${X(-1, m.sh * .62)} ${n(m.shY)}Q${X(-1, m.chest * .2)} ${n(m.waistY - 30 * u)} ${n(x + 12 * v)} ${n(y + 3 * v)}`, v, h) + K.crossBody(t, b, h, x, y, 52 * v).replace(/<rect x[^>]*fill="#cda85a"\/>/, ''); }
      else if (BAGS.includes(t)) bag = shoulderBag(b, h, 200 - m.sh * .74, 200 - m.chest - 13 * v, 34 * v, t);
      else if (K.PACK.includes(t)) { const w = m.chest * .86, y = m.shY + 6 * u; bag = both(s => L(`M${X(s, m.sh * .58)} ${n(m.shY - 6 * u)}Q${X(s, m.sh * .56)} ${n(y + 6 * u)} ${X(s, w * .55)} ${n(y + 14 * u)}`, h, 11 * u)) + K.packBack(b, t, h).g; }
      else bag = `<g transform="translate(400 0) scale(-1 1)">${tote(b, t, h, hx, hy)}</g>`; }
    let nw = ''; if (o.neck) { const it = BY[o.neck.id], h = hexOf(o.neck), c = cloth(it, h), w = m.nk + 15 * u, y = m.neckY, wr = WRAPS.includes(it.d.t) && K.wrapNeck(m, it, h, 'back'); nw = wr ? `<defs>${wr.defs}</defs>` + wr.g : `<defs>${c.defs}</defs>` + piece(`M${X(-1, w)} ${n(m.chinY + 1 * u)}Q200 ${n(m.chinY - 8 * u)} ${X(1, w)} ${n(m.chinY + 1 * u)}Q${X(1, w + 10 * u)} ${n(y + 10 * u)} ${X(1, w * .7)} ${n(y + 17 * u)}Q200 ${n(y + 27 * u)} ${X(-1, w * .7)} ${n(y + 17 * u)}Q${X(-1, w + 10 * u)} ${n(y + 10 * u)} ${X(-1, w)} ${n(m.chinY + 1 * u)}Z`, c, h, L(`M${X(-1, w)} ${n(y - 2 * u)}Q200 ${n(y + 13 * u)} ${X(1, w)} ${n(y - 6 * u)}`, lineOf(h), 1.3)); }
    const jw = o.jewel ? jewelBack(m, BY[o.jewel.id], hexOf(o.jewel)) : '', uw = F(shell([m.nk + 16 * u, m.neckY + 3 * u], [[m.sh * .74, m.shY], [m.chest * .93, lerp(m.shY, m.armY, .7)], [m.chest + 1, m.armY + 8 * u], [m.waist + 1, m.waistY], [m.hip + 1, m.hipY]], 4, `Q200 ${n(m.neckY + 40 * u)} ${X(1, m.nk + 16 * u)} ${n(m.neckY + 3 * u)}Z`), '#f3f1ec', '#c9c5bb');
    const g = [legBack, torso, !o.bottom && !o.dress && p.suitBot, !o.top && !o.dress && uw, sock, shoe && shoe.d.shaft > .5 ? warm : '', over ? '' : S, !(shoe && shoe.d.shaft > .5) && !slim ? warm : '', canTuck && hide(T.main), hide(B.main), over ? S : '', !(shoe && shoe.d.shaft > .5) && slim ? warm : '', !canTuck && hide(T.main), hide(D.main), jw, hide(y0(T.trim) + (top ? '' : y0(T.hood)) + y0(D.trim)), O.sleeves && p.arms(.86), O.main, pack ? '' : O.hood, p.arms(armFrom), o.outer && !BY[o.outer.id].d.novs ? '' : y0(T.sleeves) + y0(D.sleeves), O.sleeves, pack ? '' : top, under ? '' : nw, bag, pack ? y0(O.hood) + top : '', under ? nw : '', headBack(m, (o.ear && ['short', 'tied', 'none'].includes(m.b.hair) ? both(s => `<g transform="translate(${s * 41} 13)">${K.EARS[BY[o.ear.id].d.t](hexOf(o.ear))}</g>`) : '') + (o.hat ? hatBack(BY[o.hat.id], hexOf(o.hat)) : ''))].filter(Boolean).join('');
    return { defs: [T, D, B, O].map(x => y0(x.defs)).join(''), g };
  }
  const tote = (b, t, hex, hx, hy) => HAND.includes(t) ? K.handBag(b, t, hex, hx, hy) : t === 'bucketbag' ? bucketBag(b, hex, hx, hy) : K.toteBag(b, t, hex, hx, hy); // b: 가방 배율이 들어간 체형

  /* ───────── 옆면(오른쪽을 본다) ───────── */
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  function profile(m) { // y → [등 쪽, 배 쪽] 거리
    const h = m.b.height * 4.15, fem = m.b.frame === 'f' && m.b.height > 140, fat = Math.max(0, m.f), W = m.legW;
    const stops = [[m.neckY - 6 * m.u, -m.nk * .95, m.nk * .62], [m.shY, -m.chest * .6, m.chest * .34], [m.armY, -m.chest * .74, m.chest * (fem ? .86 : .74)], [m.waistY, -m.waist * .56, m.waist * (.62 + fat * .5 + m.b.belly * .06)], [m.hipY, -m.hip * .86, m.hip * (.56 + fat * .2)],
      [m.crotchY + 6 * m.u, -m.hip * .72, m.hip * .54], [m.kneeY, -W.knee * 1.05 - h * .003, W.knee * 1.15], [lerp(m.kneeY, m.ankleY, .32), -W.calf * 1.36, W.calf * .72], [m.ankleY, -W.ankle * 1.45 - h * .004, W.ankle * .95 - h * .003]];
    return y => { if (y <= stops[0][0]) return stops[0].slice(1); for (let i = 0; i < stops.length - 1; i++) if (y <= stops[i + 1][0]) { const a = stops[i], b = stops[i + 1], t = ease((y - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } return stops[stops.length - 1].slice(1); };
  }
  // [y, 등, 배] 목록을 도형으로. topline: 목선
  const slab = (ps, hem = 0) => { const f = ps.map(p => [200 + p[2], p[0]]), b = ps.map(p => [200 + p[1], p[0]]).reverse(), z = f[f.length - 1]; return `M${pt(f[0])}${curve(f)}Q${n((z[0] + b[0][0]) / 2)} ${n(z[1] + hem)} ${pt(b[0])}${curve(b)}Z`; };
  function trunk(m, P, hemY, e, box, flare = 0, from = m.waistY, frontIn = 0) { // 상체 옷의 옆 윤곽
    const u = m.u, ps = [[m.neckY - 7 * u, -m.nk * .98 - 1 * u, m.nk * .62], [m.shY + 2 * u, -m.chest * .6 - e * .25, m.chest * .36 + e * .1]], N = Math.max(7, Math.round((hemY - m.armY) / (26 * u))), c = P(m.armY);
    for (let i = 0; i <= N; i++) { const y = lerp(m.armY, hemY, i / N), [b, f] = P(Math.min(y, m.crotchY - 4 * u)); let B = b - e * .7, Fr = f + e * .7; const k = box === true ? 1 : box || 0; B = Math.min(B, lerp(B, c[0] - e * .7, k)); Fr = Math.max(Fr, lerp(Fr, c[1] + e * .7, k)); if (flare && y > from) { const q = flare * u * (y - from) / (hemY - from) * .7; B -= q; Fr += q; } if (m.cover && y > m.waistY) { const q = lerp(0, 6 * u, Math.min(1, (y - m.waistY) / (m.hipY - m.waistY))); B = Math.min(B, b - q); Fr = Math.max(Fr, f + q); } ps.push([y, B, Math.max(B + 10, Fr - frontIn)]); }
    return ps;
  }
  function armS(m, t, drop) { const a = [-m.chest * .1, m.shY + drop], b = [-m.chest * .16, lerp(m.armY, m.waistY, .9)], c = [m.chest * .24, m.hipY + 6 * m.u], q = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2], r = 1 - t, dx = 2 * r * (q[0] - a[0]) + 2 * t * (c[0] - q[0]), dy = 2 * r * (q[1] - a[1]) + 2 * t * (c[1] - q[1]), l = Math.hypot(dx, dy); return [200 + r * r * a[0] + 2 * r * t * q[0] + t * t * c[0], r * r * a[1] + 2 * r * t * q[1] + t * t * c[1], dy / l, -dx / l]; }
  function tube(m, t0, t1, wf, drop, cap, N = 8) { const A = [], B = []; for (let i = 0; i <= N; i++) { const k = i / N, [x, y, nx, ny] = armS(m, lerp(t0, t1, k), drop), w = wf(k); A.push([x + nx * w, y + ny * w]); B.push([x - nx * w, y - ny * w]); } B.reverse(); const w = wf(0); return `M${pt(A[0])}${curve(A)}L${pt(B[0])}${curve(B)}` + (cap ? `A${n(w)} ${n(w * .95)} 0 0 1 ${pt(A[0])}Z` : 'Z'); }
  function handS(m, drop) { const [x, y] = armS(m, 1, drop); return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(m.u * 100) / 100}) rotate(-8)">${F('M-8 -5C-11 8 -12 18 -10 30C-9 42 -3 47 3 44C9 40 11 28 10 18L15 26C18 28 20 24 18 19C15 11 11 4 8 -5Z', m.b.skin, tone(m.b.skin, -.26))}${L('M-4 43C-5 36 -4 30 -3 26M2 43C2 36 2 31 3 27', tone(m.b.skin, -.26), 1)}</g>`; }
  function sleeveS(m, it, hex, c, extra = {}) {
    const d = it.d, len = d.sl === undefined ? 1.02 : d.sl, u = m.u, e = d.e * u; if (!len) return '';
    const es = e * .5 + (d.sw || 0) * .35 * u, w0 = m.arm * 1.22 + es, full = len > .7, rib = d.cuff === 'rib' || d.cuff === 'elastic' && 0 || (d.rib && full), w1 = full ? m.arm * .78 + 3 * u + (d.sw || 0) * .6 * u + e * .12 : m.arm + 3 * u + e * .4 + (d.sw || 0) * .6 * u, drop = w0 * .94, q = d.quilt, ln = lineOf(hex), ends = full && (rib || d.cuff), bl = ends ? len - .055 : len;
    const wf = t => { let w = lerp(w0, w1, t); if (d.puff) return lerp(m.arm * 1.15 + 5 * u, m.arm + 4 * u, t) + Math.sin(Math.PI * Math.min(1, t)) ** .75 * d.puff * .85 * u; if (rib) w = t > .9 ? lerp(w + u, m.arm * .72 + 4.5 * u, (t - .9) * 10) : w + 1.5 * u * t; if (q) w += Math.abs(Math.sin(t * Math.PI * q.arm)) * q.puff * u - q.puff * u * .4; return w; }, at = (t, k) => { const [x, y, nx, ny] = armS(m, t * bl, drop); return [x + nx * k * wf(t), y + ny * k * wf(t)]; };
    let i = '';
    if (q) for (let j = 1; j < q.arm; j++) { const a = at(j / q.arm, 1.1), b = at(j / q.arm, -1.1); i += L(`M${pt(a)}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 5 * u)} ${pt(b)}`, ln, 1.6); }
    else if (full) i += L(`M${pt(at(.5, 1))}Q${pt(at(.53, .4))} ${pt(at(.5, -.2))}M${pt(at(.58, 1))}L${pt(at(.57, .1))}`, ln, 1.2, 'opacity=".6"');
    if (d.puff) for (const k of [-.6, -.2, .2, .6]) i += L(`M${pt(at(1, k))}L${pt(at(.66, k * .9))}M${pt(at(.1, k * .8))}L${pt(at(.34, k * .8))}`, ln, 1.1, 'opacity=".55"');
    if (d.sheen) i += L(`M${pt(at(.14, -.4))}L${pt(at(.44, -.45))}M${pt(at(.56, -.4))}L${pt(at(.85, -.35))}`, '#fff', 5 * u, `opacity="${d.sheen}"`);
    if (extra.in) i += extra.in(at);
    let g = piece(tube(m, 0, bl, wf, drop, true, q || d.puff ? 20 : 8), c, hex, i);
    if (d.puff) g += piece(tube(m, len - .02, len + .035, () => m.arm + 5 * u, drop, false, 1), c, hex);
    if (d.raglan) g += L(`M${pt(at(.2, .98))}Q${n(200 + m.chest * .2)} ${n(m.shY)} ${n(200 + m.nk * .5)} ${n(m.neckY)}`, ln, 1.1);
    if (ends) { const w = rib ? m.arm * .72 + 4 * u : w1 + .8, b = tube(m, bl - .008, len + .012, () => w, drop, false, 1), ch = extra.rib || hex; g += rib ? ribbed(b, ch, u, extra.stripe ? L(`M${pt(at(1.02, 1.6))}L${pt(at(1.02, -1.6))}`, FUR, 2.8 * u) : '') : d.cuff === 'shear' ? furry(b, u) : piece(b, { fill: hex }, hex); }
    return g;
  }
  // 옆에서 본 칼라류: 목을 감싸는 띠
  function collarS(m, hex, h, kind, wrap) { const u = m.u, a = m.nk, y = m.neckY - 14 * u, b = 200 - a - 3 * u, f = 200 + a * .66 + 2 * u, tip = kind === 'point' ? `L${n(f + 7 * u)} ${n(y + (h + 21) * u)}L${n(f - 14 * u)} ${n(y + (h + 13) * u)}` : `L${n(f + 5 * u)} ${n(y + (h + 13) * u)}`;
    const d = `M${n(b)} ${n(y)}Q200 ${n(y + 2 * u)} ${n(f)} ${n(y + 12 * u)}${tip}Q200 ${n(y + (h + 8) * u)} ${n(b - 9 * u)} ${n(y + h * u)}Z`; return wrap ? wrap(d) : F(d, hex, lineOf(hex)); }
  function hoodS(m, hex, fur, out) { const u = m.u, f = 200 + m.nk * .66, b = 200 - m.nk, y = m.neckY - 20 * u, d = `${out ? `M${n(f + 13 * u)} ${n(m.neckY + 27 * u)}Q${n(f + 13 * u)} ${n(m.neckY + 6 * u)} ${n(f + 3 * u)} ${n(m.neckY - 5 * u)}Q200 ${n(y + 5 * u)}` : `M${n(f + 4 * u)} ${n(m.neckY + 16 * u)}Q${n(200 + m.nk * .3)} ${n(m.neckY - 8 * u)}`} ${n(b + 4 * u)} ${n(y)}C${n(b - 26 * u)} ${n(y - 6 * u)} ${n(b - 44 * u)} ${n(y + 26 * u)} ${n(b - 33 * u)} ${n(y + 62 * u)}Q${n(b - 12 * u)} ${n(y + 66 * u)} ${n(200)} ${n(m.neckY + (out ? 34 : 27) * u)}${out ? `Q${n(f)} ${n(m.neckY + 36 * u)} ${n(f + 13 * u)} ${n(m.neckY + 27 * u)}` : ''}Z`; return (fur ? L(d, '#cdb48c', 11 * u) : '') + F(d, tone(hex, .05), lineOf(hex)) + L(`M${n(b + 2 * u)} ${n(y + 10 * u)}Q${n(b - 20 * u)} ${n(y + 14 * u)} ${n(b - 24 * u)} ${n(y + 50 * u)}`, lineOf(hex), 1.2); }
  function topSide(m, P, it, hex, tucked, out) {
    const d = it.d, u = m.u, e = d.e * u, c = cloth(it, hex), ln = lineOf(hex), has = hasOf(it), hemY = tucked ? m.waistY + 14 * u : hemOf(m, d.len), k = d.neck, lt = tone(hex, .06), wc = { fill: W, defs: '' };
    const ps = trunk(m, P, hemY, tucked ? Math.min(e, 6 * u) : e, tucked ? .2 : d.box || .75, tucked ? 0 : d.flare || 0), cami = k === 'cami'; let i = '', trim = '', slv, main;
    if (d.placket === 1) i += L(`M100 ${n(m.shY + 21 * u)}H${n(200 - m.chest * .1)}`, d.stitch || ln, 1.2);
    if (has('sidepanel')) i += F(`M${n(200 - 9 * u)} ${n(m.shY)}h${n(18 * u)}V${n(hemY + 30)}h${n(-18 * u)}Z`, lum(hex) > .8 ? '#27345a' : '#f3f1ea');
    i += L(`M200 ${n(m.waistY)}V${n(hemY + 14)}`, ln, 1, 'opacity=".6"');
    if (d.rib && !tucked) i += `<rect x="0" y="${n(hemY - 13 * u)}" width="400" height="40" fill="${tone(hex, -.1)}" opacity=".75"/>` + L(`M0 ${n(hemY - 13 * u)}H400`, ln, 1.2);
    if (d.flare) i += L(`M0 ${n(m.waistY)}H400`, ln, 1.4) + [-.5, 0, .5].map(k => L(`M${n(200 + k * m.waist)} ${n(m.waistY + 6 * u)}L${n(200 + k * (m.hip * 1.5 + d.flare * u))} ${n(hemY + 9)}`, ln, 1.1, 'opacity=".55"')).join('');
    main = cami ? camiSide(m, P, ps, it, hex, c, i, 5 * u) : piece(slab(ps, 5 * u), c, hex, i);
    const hole = L(`M${n(200 - m.chest * .1)} ${n(m.shY + 1 * u)}C${n(200 + m.chest * .42)} ${n(m.shY + 16 * u)} ${n(200 + m.chest * .34)} ${n(m.armY + 8 * u)} ${n(200 - m.chest * .08)} ${n(m.armY + 10 * u)}C${n(200 - m.chest * .5)} ${n(m.armY + 4 * u)} ${n(200 - m.chest * .5)} ${n(m.shY + 18 * u)} ${n(200 - m.chest * .1)} ${n(m.shY + 1 * u)}Z`, tone(hex, -.14), 3.4 * u);
    if (d.layer) { const sh = d.layer === 'shirt', w2 = trunk(m, P, tucked ? hemY : sh ? hemY + 13 * u : hemOf(m, .9), (sh ? 7 : 5) * u, sh ? .75 : .3);
      if (!sh) { const y = m.armY - 4 * u, b2 = ps.filter(p => p[0] > y).map((p, j) => [j ? p[0] : y, p[1], p[2]]); main = L(`M${n(200 + m.chest * .5)} ${n(y + 4 * u)}Q200 ${n(m.shY - 6 * u)} ${n(200 - m.chest * .5)} ${n(y + 4 * u)}`, tone(hex, -.08), 4.5 * u) + piece(slab(b2, 8 * u), c, hex); }
      main = piece(slab(w2, 5 * u), wc, W) + main; slv = sleeveS(m, { d: { e: sh ? 6 : 5, sl: sh ? 1 : .4, cuff: sh ? 1 : 0 } }, W, wc); trim = sh ? hole + collarS(m, W, 13, 'point') : collarS(m, '#e9e6dd', 5);
    } else { slv = sleeveS(m, it, d.slc || hex, d.slc ? { fill: d.slc, defs: '' } : c, d.slc ? { rib: hex } : {}); if (!d.sl && !cami) trim += hole;
      if (has('wrap')) trim += wrapTie(m, hex, 200 + P(m.waistY)[1] * .55, m.waistY);
      trim += cami ? '' : k === 'hood' ? '' : k === 'collar' ? collarS(m, d.colc || (d.pat ? tone(hex, -.05) : lt), 13, 'point') : k === 'open' ? collarS(m, lt, 13, 'point') : k === 'peter' ? collarS(m, lum(hex) > .8 ? tone(hex, -.04) : W, 20) : k === 'turtle' ? collarS(m, lt, 12) : k === 'half' ? collarS(m, lt, 13) : k === 'band' || k === 'bow' || k === 'ruffle' ? collarS(m, lt, 8) : L(`M${n(200 - m.nk)} ${n(m.neckY - 6 * u)}Q200 ${n(m.neckY + (k === 'v' ? 2 : -2) * u)} ${n(200 + m.nk * .62)} ${n(m.neckY + 4 * u)}`, tone(hex, -.14), 4.6 * u);
      if (k === 'ruffle') { const z = 200 + P(m.armY)[1] + e * .7; trim += F(`M${n(200 + m.nk * .66)} ${n(m.neckY + 6 * u)}q${n(20 * u)} ${n(4 * u)} ${n(16 * u)} ${n(20 * u)}q${n(18 * u)} ${n(6 * u)} ${n(10 * u)} ${n(24 * u)}q${n(12 * u)} ${n(6 * u)} ${n(4 * u)} ${n(26 * u)}L${n(z - 8 * u)} ${n(m.armY + 26 * u)}Z`, lt, ln); }
      if (k === 'bow') trim += F(`M${n(200 + m.nk * .66)} ${n(m.neckY + 6 * u)}q${n(18 * u)} ${n(-8 * u)} ${n(16 * u)} ${n(6 * u)}l${n(2 * u)} ${n(46 * u)}l${n(-9 * u)} ${n(2 * u)}Z`, lt, ln); }
    return { defs: c.defs, main, trim, hood: k === 'hood' ? hoodS(m, hex, false, out) : '', sleeves: slv };
  }
  // 끈으로 거는 옷의 옆모습: 가슴 위에서 시작하는 몸판 + 어깨로 넘어가는 끈
  function camiSide(m, P, ps, it, hex, c, i, hem) { const u = m.u, y = camiY(m), w = it.d.strap || 3, q = ps.filter(p => p[0] > y + 4 * u), [b, f] = P(y), e = 2 * u, body = [[y - 6 * u, P(y - 6 * u)[1] + e * .4], [y + 6 * u, b - e]];
    const fr = [[200 + body[0][1], body[0][0]], ...q.map(p => [200 + p[2], p[0]])], bk = [[200 + body[1][1], body[1][0]], ...q.map(p => [200 + p[1], p[0]])].reverse(), z = fr[fr.length - 1], d = `M${pt(fr[0])}${curve(fr)}Q${n((z[0] + bk[0][0]) / 2)} ${n(z[1] + hem)} ${pt(bk[0])}${curve(bk)}Q200 ${n(y + 12 * u)} ${pt(fr[0])}Z`;
    const s = `M${n(200 + f * .72)} ${n(y - 3 * u)}Q${n(200 + f * .55)} ${n(m.shY + 2 * u)} ${n(200 - m.chest * .06)} ${n(m.shY - 7 * u)}Q${n(200 + b * .8)} ${n(m.shY + 4 * u)} ${n(200 + b * .74)} ${n(y + 7 * u)}`; const hs = `M${n(200 + f * .72)} ${n(y - 3 * u)}Q${n(200 + f * .62)} ${n(m.shY + 2 * u)} ${n(200 + m.nk * .5)} ${n(m.neckY - 2 * u)}L${n(200 - m.nk * .9)} ${n(m.neckY - 12 * u)}`, st = it.d.halter ? hs : s; return (it.d.strap === 0 ? '' : L(st, lineOf(hex), (w + 1.6) * u) + L(st, hex, w * u)) + piece(d, c, hex, i); }
  function dressSide(m, P, it, hex, left) {
    const d = it.d, u = m.u, c = fabric(it, hex), ln = lineOf(hex), has = hasOf(it), k = d.neck, cami = k === 'cami', end = d.pants ? m.waistY + 7 * u : lerp(m.crotchY, m.ankleY, d.len), hem = d.pants ? 2 : 10 * u, ps = trunk(m, P, end, d.e * u, 0, d.flare || 0, d.waist ? m.waistY : m.hipY); let i = '', under = '', slv, defs = c.defs, legs = '';
    if (d.seam) i += L(`M0 ${n(m.waistY)}H400`, ln, 1.4);
    if (has('tier')) i += tiers((d.len < .4 ? [.46] : [.02, .36, .68]).map(q => lerp(m.waistY + 12 * u, end, q)), hex, u);
    else if (d.flare > 15) i += [-.5, 0, .5].map(q => L(`M${n(200 + q * m.waist * .7)} ${n(m.waistY + 12 * u)}L${n(200 + q * (m.hip + d.flare * u))} ${n(end + 10)}`, ln, 1.2, 'opacity=".5"')).join('');
    if (has('trim')) i += trimEdge(m, hex, end, u); if (has('pleat')) i += K.skirtLines(m, m.waistY + 8 * u, end, m.waist, m.hip + d.flare * u, hex, 7);
    if (d.belt || has('wrap')) i += `<rect x="0" y="${n(m.waistY - 6 * u)}" width="400" height="${n(12 * u)}" fill="${tone(hex, has('wrap') ? -.08 : -.16)}" stroke="${ln}"/>`;
    if (d.layer) { const wc = { fill: W, defs: '' }; under = piece(slab(trunk(m, P, m.waistY + 16 * u, 5 * u, .3), 5 * u), wc, W) + collarS(m, '#e9e6dd', 5); slv = sleeveS(m, { d: { e: 5, sl: d.sl } }, W, wc); } else slv = sleeveS(m, it, hex, c);
    let main;
    if (d.bib) { const y = m.armY - 8 * u, z = m.waistY - 16 * u, [wb, wf] = P(z), f = q => 200 + P(q)[1] + 4 * u, bx = 200 + wb - 5 * u, S = `M${n(f(y) - 9 * u)} ${n(y + 4 * u)}Q${n(200 + P(y)[1] * .6)} ${n(m.shY)} ${n(200 - m.chest * .06)} ${n(m.shY - 7 * u)}Q${n(200 + P(m.armY)[0] * .95)} ${n(m.shY + 8 * u)} ${n(bx + 3 * u)} ${n(z)}`, fr = [y, lerp(y, z, .35), lerp(y, z, .7), z, end].map(q => [f(q), q]);
      main = L(S, ln, 10 * u) + L(S, hex, 8 * u) + piece(`M${pt(fr[0])}${curve(fr)}H${n(200 + P(end)[0] - 5 * u)}L${n(bx)} ${n(z)}Q${n(200 + wf * .3)} ${n(z)} ${n(f(y) - 20 * u)} ${n(y)}Z`, c, hex);
    } else main = cami ? camiSide(m, P, ps, it, hex, c, i, hem) : piece(slab(ps, hem), c, hex, i);
    if (d.pants) { const b = bottomSide(m, P, jumpLegs(it), hex, left); legs = b.main; main = legs + main; defs += b.defs || ''; }
    let trim = k === 'collar' ? collarS(m, tone(hex, .06), 13, 'point') : k === 'turtle' ? collarS(m, tone(hex, .04), 12) : ''; if (has('wrap')) trim += wrapTie(m, hex, 200 + P(m.waistY)[1] * .55, m.waistY);
    return { defs, main: under + main, legs, trim, sleeves: slv }; }

  function bottomSide(m, P, it, hex, left) {
    const d = it.d, u = m.u, ln = lineOf(hex), c = fabric(it, hex), t = m.waistY - 5 * u, end = lerp(m.crotchY, m.ankleY + 10 * u, d.len || 1), has = hasOf(it), st = d.jean ? '#d59b55' : ln; let ps, i = '';
    if (d.skirt) { ps = []; const N = 12; for (let j = 0; j <= N; j++) { const y = lerp(t, end, j / N), [b, f] = P(Math.min(y, m.hipY)), v = Math.max(0, (y - m.hipY) / (end - m.hipY)), k = d.balloon ? Math.sin(Math.min(1, v * 1.12) * Math.PI * .62) * d.flare * .8 * u : (d.mermaid ? Math.max(0, (v - .56) / .44) ** 1.25 : v) * d.flare * .75 * u; ps.push([y, b - 3 * u - k, f + 3 * u + k]); }
      const z = ps[ps.length - 1]; if (has('tier')) i += tiers([.3, .64].map(k => lerp(m.hipY - 14 * u, end, k)), hex, u); if (has('trim')) i += trimEdge(m, hex, end, u); if (has('tulle')) i += K.tulle(t, end, (ps[0][2] - ps[0][1]) / 2, (z[2] - z[1]) / 2, hex, u); if (d.balloon) i += K.balloonFolds(t, end, (ps[0][2] - ps[0][1]) / 2, (z[2] - z[1]) / 2, hex, u); if (has('hemline')) i += [6, 12].map(k => L(`M0 ${n(end - k * u)}H400`, lum(hex) > .7 ? '#27345a' : '#f6f3ea', 2.4 * u)).join(''); if (d.pleat) for (let j = 1; j < 8; j++) i += L(`M${n(200 + lerp(ps[0][1], ps[0][2], j / 8))} ${n(t + 12 * u)}L${n(200 + lerp(z[1], z[2], j / 8))} ${n(end + 8)}`, ln, 1.3, 'opacity=".8"'); else i += L(`M200 ${n(t + 12 * u)}V${n(end + 12)}`, st, 1.1, 'opacity=".7"');
      if (d.sheen) i += L(`M${n(200 + 14 * u)} ${n(t + 20 * u)}L${n(200 + 22 * u)} ${n(end)}`, '#fff', 14 * u, 'opacity=".22"');
    } else { ps = []; const N = 18, short = end < m.kneeY + 20 * u;
      for (let j = 0; j <= N; j++) { const y = lerp(t, end, j / N), [b, f] = P(y); let e = 3 * u, cv = 0; if (y > m.crotchY) { const q = (y - m.crotchY) / (m.ankleY - m.crotchY), k = d.k * .85 * u, h = d.hem * .95 * u; e = short ? lerp(4 * u, h, (y - m.crotchY) / (end - m.crotchY)) : q < .5 ? lerp(3 * u + k * .3, k, q * 2) : lerp(k, h, q * 2 - 1); cv = Math.sin(Math.PI * Math.min(1, q)) * (d.curve || 0) * .45 * u; }
        const base = short ? Math.max(0, (y - m.crotchY) / (end - m.crotchY)) : 0, hb = P(m.crotchY); ps.push([y, base ? Math.min(b, lerp(b, hb[0], .8)) - e : b - e - cv, base ? Math.max(f, lerp(f, hb[1], .8)) + e : f + e + cv]); }
      const mid = y => { let j = 1; while (j < ps.length - 1 && ps[j][0] < y) j++; return 200 + (ps[j][1] + ps[j][2]) / 2; };
      if (has('sideline')) { const q = ps.map(p => [200 + (p[1] + p[2]) / 2, p[0]]); for (const k of [-3.5, 3.5]) { const z = q.map(p => [p[0] + k * u, p[1]]); i += L(`M${pt(z[0])}${curve(z)}`, lum(hex) > .8 ? '#27345a' : '#f3f1ea', 2.8 * u); } }
      else { const z = ps.map(p => [200 + (p[1] + p[2]) / 2, p[0]]); i += L(`M${pt(z[0])}${curve(z)}`, d.jean ? st : ln, 1.1, 'opacity=".8"'); }
      if (d.jean || !(has('plain') || has('fatigue'))) i += L(`M${n(200 + 2 * u)} ${n(m.hipY - 8 * u)}Q${n(200 + 14 * u)} ${n(m.hipY - 14 * u)} ${n(200 + 26 * u)} ${n(t + 12 * u)}`, st, 1.4);
      if (has('fatigue')) i += F(`M${n(200 + 2 * u)} ${n(t + 13 * u)}h${n(90 * u)}V${n(m.hipY + 26 * u)}h${n(-90 * u)}Z`, tone(hex, -.05), ln) + F(`M${n(200 - m.hip)} ${n(t + 22 * u)}h${n(m.hip * .5)}v${n(13 * u)}h${n(-m.hip * .5)}Z`, tone(hex, -.12), ln);
      if (d.jean || has('doubleknee')) i += F(`M${n(200 - m.hip * 1.1)} ${n(t + 26 * u)}h${n(m.hip * .55)}v${n(32 * u)}l${n(-m.hip * .3)} ${n(7 * u)}h${n(-m.hip * .3)}Z`, tone(hex, -.05), st);
      if (d.cargo) { const x = mid(m.kneeY - 40 * u); i += F(`M${n(x - 24 * u)} ${n(m.kneeY - 66 * u)}h${n(48 * u)}v${n(52 * u)}h${n(-48 * u)}Z`, tone(hex, -.07), ln) + F(`M${n(x - 26 * u)} ${n(m.kneeY - 68 * u)}h${n(52 * u)}v${n(15 * u)}h${n(-52 * u)}Z`, tone(hex, -.14), ln) + [-15, 15].map(k => `<circle cx="${n(x + k * u)}" cy="${n(m.kneeY - 59 * u)}" r="${n(2 * u)}" fill="${tone(hex, -.45)}"/>`).join(''); }
      if (has('doubleknee')) { const a = lerp(m.crotchY, m.kneeY, .42), b = lerp(m.kneeY, m.ankleY, .36), x = mid(m.kneeY); i += F(`M${n(x)} ${n(a)}h${n(90 * u)}V${n(b)}h${n(-90 * u)}Z`, tone(hex, -.05), ln); }
      if (has('loop') && left) { const x = mid(m.crotchY); i += L(`M${n(x - 20 * u)} ${n(m.crotchY - 4 * u)}Q${n(x - 6 * u)} ${n(m.crotchY + 24 * u)} ${n(x + 4 * u)} ${n(m.crotchY - 4 * u)}`, tone(hex, -.32), 5.5 * u) + L(`M${n(x - 20 * u)} ${n(m.crotchY - 4 * u)}Q${n(x - 6 * u)} ${n(m.crotchY + 24 * u)} ${n(x + 4 * u)} ${n(m.crotchY - 4 * u)}`, tone(hex, .08), 3.6 * u); }
      if (has('curveseam')) { const x = mid(m.kneeY); i += L(`M${n(x)} ${n(m.kneeY - 14 * u)}h${n(80 * u)}M${n(x)} ${n(m.kneeY + 10 * u)}h${n(80 * u)}`, st, 1.1); }
      if (has('para')) { const x = mid(m.kneeY), a = mid(end), ey = end - 15 * u; i += [-10, 0, 10].map(k => L(`M${n(x + 60 * u)} ${n(m.kneeY + k * u)}Q${n(x + 14 * u)} ${n(m.kneeY + (k + 3) * u)} ${n(x)} ${n(m.kneeY + k * 1.5 * u)}`, ln, 1.2)).join('') + L(`M0 ${n(ey)}H400`, ln, 1.3) + [-14, -5, 5, 14].map(k => L(`M${n(a + k * u)} ${n(ey)}v${n(-17 * u)}`, ln, 1.1, 'opacity=".7"')).join('') + `<circle cx="${n(a)}" cy="${n(ey + 3 * u)}" r="${n(3 * u)}" fill="#26262a"/>`; }
      if (d.sheen) i += L(`M${n(200 + 14 * u)} ${n(m.hipY + 16 * u)}L${n(mid(m.kneeY) + 12 * u)} ${n(m.kneeY - 16 * u)}`, '#fff', 8 * u, 'opacity=".17"');
      if ((d.len || 1) > .8 && !d.crease) { const x = mid(m.kneeY); i += L(`M${n(x - 30 * u)} ${n(m.kneeY + 2 * u)}q${n(14 * u)} ${n(-6 * u)} ${n(26 * u)} ${n(-1 * u)}`, ln, 1.2, 'opacity=".55"'); }
      if (d.jean) i += L(`M0 ${n(end - 5 * u)}H400`, st, 1.1, 'stroke-dasharray="3 2"'); if (d.cuff) i += `<rect x="0" y="${n(end - 14 * u)}" width="400" height="30" fill="${tone(hex, -.15)}"/>`; }
    i += `<rect x="0" y="${n(t)}" width="400" height="${n(12 * u)}" fill="${tone(hex, -.07)}"/>` + L(`M0 ${n(t + 12 * u)}H400`, ln, 1.2); if (has('ewaist') || d.cuff) for (let k = -6; k <= 6; k++) i += L(`M${n(200 + k * 7 * u)} ${n(t + 1)}v${n(14 * u)}`, ln, 1, 'opacity=".6"');
    return { defs: c.defs, main: piece(slab(ps, d.skirt ? 9 * u : 0), c, hex, i) };
  }

  function outerSide(m, P, it, hex, open, left) {
    const d = it.d, u = m.u, e = d.e * u, ln = lineOf(hex), has = hasOf(it), c = fabric(it, hex), { end, gather, bodyEnd, q, seams } = outerShape(m, it), st = d.stitch || ln; if (d.pull) open = false;
    let ps = trunk(m, P, bodyEnd, e, d.box === undefined ? .7 : d.box, d.flare || 0, m.waistY, 0), i = '', t = '', hood = ''; const z = ps[ps.length - 1], px = 200 + z[2];
    if (gather) { z[1] = lerp(z[1], P(bodyEnd)[0], .55); z[2] = lerp(z[2], P(bodyEnd)[1], .55); }
    if (q) { const h = seams[1] - seams[0], np = ps.slice(0, 2), at = y => { let j = 1; while (j < ps.length - 1 && ps[j][0] < y) j++; const a = ps[j - 1], b = ps[j], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1))); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }; for (const [y, k] of [...seams.map(v => [v, 0]), ...seams.map(v => [v + h / 2, q.puff * u]), [bodyEnd, 0]].sort((a, b) => a[0] - b[0])) if (y > np[np.length - 1][0] + 4 * u) { const [b, f] = at(y); np.push([y, b - k, f + k]); } ps = np; for (const y of seams) i += L(`M80 ${n(y)}Q200 ${n(y + 5 * u)} 320 ${n(y)}`, ln, 1.6) + L(`M80 ${n(y + 5 * u)}Q200 ${n(y + 10 * u)} 320 ${n(y + 5 * u)}`, '#fff', 3.4 * u, 'opacity=".16"'); }
    if (has('block')) i += F(`M0 0H400V${n(m.armY + 14 * u)}H0Z`, '#f3f1ea', ln);
    if (has('trucker')) i += L(`M0 ${n(m.armY - 6 * u)}H400M0 ${n(end - 12 * u)}H400`, st, 1.2) + L(`M${n(200 + 10 * u)} ${n(m.armY - 6 * u)}L${n(200 + 4 * u)} ${n(end)}`, st, 1.1);
    if (has('gunflap')) i += F(`M0 0H${n(200 - 6 * u)}V${n(m.armY + 26 * u)}Q${n(200 - m.chest * .5)} ${n(m.armY + 34 * u)} 0 ${n(m.armY + 34 * u)}Z`, tone(hex, .04), ln);
    const lowY = d.long ? m.hipY - 14 * u : lerp(m.waistY, bodyEnd, .35), x = 200 + 10 * u;
    if (has('slant') || has('handwarm') || has('snapflap')) i += L(`M${n(x)} ${n(lowY + 18 * u)}L${n(x + 16 * u)} ${n(lowY - 16 * u)}`, tone(hex, -.35), 5 * u);
    if (has('slantzip')) i += L(`M${n(x)} ${n(lowY + 14 * u)}L${n(x + 14 * u)} ${n(lowY - 18 * u)}`, '#c9ccd1', 3 * u);
    if (has('bigpatch') || has('fourpocket') || has('workpatch') || has('knitpocket')) { const y = d.long || d.len > 1.2 ? m.hipY - 24 * u : lerp(m.waistY, bodyEnd, .2); i += F(`M${n(x)} ${n(y)}h${n(40 * u)}v${n(38 * u)}h${n(-40 * u)}Z`, tone(hex, -.03), ln) + (has('flapon') || has('fourpocket') ? F(`M${n(x - 1 * u)} ${n(y - 2 * u)}h${n(42 * u)}v${n(13 * u)}h${n(-42 * u)}Z`, tone(hex, -.1), ln) : ''); }
    if (has('welt')) i += F(`M${n(x)} ${n(m.hipY - 26 * u)}h${n(30 * u)}v${n(10 * u)}h${n(-30 * u)}Z`, tone(hex, -.06), ln);
    if (has('pouch')) i += F(`M${n(200 + 20 * u)} ${n(lerp(m.armY, m.waistY, .75))}h90V${n(bodyEnd - 12 * u)}h-90Z`, tone(hex, -.05), ln);
    if (gather) i += [-26, -13, 0, 13, 26].map(k => L(`M${n(200 + k * u)} ${n(bodyEnd)}q${n(k * .1 * u)} ${n(-9 * u)} ${n(k * .2 * u)} ${n(-17 * u)}`, ln, 1.1, 'opacity=".6"')).join('');
    if (!q) i += L(`M200 ${n(m.waistY - 10 * u)}V${n(end + 10)}`, ln, 1, 'opacity=".5"');
    if (has('waistcord')) i += L(`M0 ${n(m.waistY + 2 * u)}H400`, ln, 1.3, 'stroke-dasharray="5 3"');
    if (has('workzip')) i += L(`M0 ${n(m.shY + 26 * u)}H400M0 ${n(end - 11 * u)}H400`, ln, 1.1) + L(`M${n(x)} ${n(end - 14 * u)}L${n(x + 15 * u)} ${n(m.waistY - 24 * u)}`, tone(hex, -.36), 5 * u);
    if (has('n3b')) i += L(`M0 ${n(m.waistY + 2 * u)}H400`, ln, 1.2) + F(`M${n(x)} ${n(m.hipY - 30 * u)}h${n(34 * u)}v${n(42 * u)}h${n(-34 * u)}Z`, tone(hex, -.03), ln) + F(`M${n(x - 1 * u)} ${n(m.hipY - 32 * u)}h${n(36 * u)}v${n(15 * u)}h${n(-36 * u)}Z`, tone(hex, -.1), ln) + `<circle cx="${n(x + 17 * u)}" cy="${n(m.hipY - 22 * u)}" r="${n(2.6 * u)}" fill="#26262a"/>`;
    if (has('belt') || has('tie')) i += `<rect x="0" y="${n(m.waistY - 7 * u)}" width="400" height="${n(14 * u)}" fill="${tone(hex, -.09)}" stroke="${ln}"/>`; if (has('hembelt')) i += `<rect x="0" y="${n(end - 13 * u)}" width="400" height="24" fill="${tone(hex, .05)}" stroke="${ln}"/>`;
    const fe = ps.slice(1).map(p => [200 + p[2] - 1.5 * u, p[0]]);
    if (d.front === 'zip' || d.front === 'asym') i += L(`M${pt(fe[0])}${curve(fe)}`, d.zipc || '#c4c7cc', 3.4 * u);
    if (has('trimmed')) i += L(`M${pt(fe[0])}${curve(fe)}M0 ${n(bodyEnd)}H400`, d.trim || '#26262a', 8 * u); if (d.lining && open && d.col !== 'shear') i += L(`M${pt(fe[0])}${curve(fe)}`, d.lining, 1.6 * u);
    t += piece(slab(ps, gather ? 0 : 3 * u), c, hex, i);
    const E = ps[ps.length - 1], a = 200 + E[1], b = 200 + E[2];
    if (d.hem === 'rib') t += ribbed(`M${n(a)} ${n(bodyEnd - 1)}H${n(b)}L${n(b - 1 * u)} ${n(end + 1 * u)}H${n(a + 1 * u)}Z`, d.ribc || hex, u, has('varsity') ? [5, 11].map(k => L(`M0 ${n(bodyEnd + k * u)}H400`, FUR, 2.6 * u)).join('') : ''); if (d.hem === 'shear') t += furry(`M${n(a - 2 * u)} ${n(end - 8 * u)}H${n(b + 2 * u)}v${n(13 * u)}H${n(a - 2 * u)}Z`, u);
    const lt = tone(d.colc || hex, .07), k = d.col, nf = 200 + m.nk * .62;
    if (['notch', 'peak', 'shawl', 'moto'].includes(k)) { const by = lerp(m.armY, m.waistY, d.brk === undefined ? .6 : d.brk), bx = 200 + ps.reduce((w, p) => Math.abs(p[0] - by) < Math.abs(w[0] - by) ? p : w)[2]; t += F(`M${n(nf - 3 * u)} ${n(m.neckY + 2 * u)}Q${n(nf + 14 * u)} ${n(m.shY + 14 * u)} ${n(bx)} ${n(by)}Q${n(bx - 18 * u)} ${n(lerp(m.shY, by, .55))} ${n(nf - 14 * u)} ${n(m.shY + 12 * u)}Z`, lt, ln) + collarS(m, lt, 14); }
    else if (k === 'hood') hood = hoodS(m, hex, has('fur')); else if (k === 'rib') t += collarS(m, hex, 7, '', p => ribbed(p, d.ribc || hex, u)); else if (k === 'shear') t += collarS(m, FUR, 24, 'point', p => furry(p, u)); else if (k === 'stand') t += collarS(m, lt, d.tall ? 19 : 10); else if (k === 'cord') t += collarS(m, d.colc || '#6b4632', 17, 'point'); else if (k === 'shirt' || k === 'bal') t += collarS(m, lt, 15, 'point');
    else if (k === 'v') t += L(`M${n(200 - m.nk)} ${n(m.neckY - 5 * u)}Q200 ${n(m.neckY - 2 * u)} ${n(nf)} ${n(m.neckY + 8 * u)}`, has('trimmed') ? d.trim : tone(hex, -.13), 7 * u);
    let sl = d.novs ? '' : sleeveS(m, it, d.slc || hex, d.slc ? { fill: d.slc, defs: '' } : c, { rib: d.slc ? hex : d.ribc, stripe: has('varsity'), in: at => (has('armzip') && left ? F(`M${pt(at(.24, -.62))}L${pt(at(.24, .5))}L${pt(at(.42, .5))}L${pt(at(.42, -.62))}Z`, tone(hex, -.06), ln) + L(`M${pt(at(.27, .3))}L${pt(at(.38, -.45))}`, '#c9ccd1', 3 * u) + L(`M${pt(at(.38, -.45))}l0 ${n(9 * u)}`, '#c0392b', 2.6 * u) : '') + (has('sideline') ? [-.14, .14].map(v => L(`M${[.02, .2, .4, .6, .8, 1].map(r => pt(at(r, v))).join('L')}`, '#f3f1ea', 2.8 * u)).join('') : '') + (has('strap') ? L(`M${pt(at(.87, 1.2))}L${pt(at(.87, -1.2))}`, tone(hex, -.2), 8 * u) : '') });
    if (d.novs) t += L(`M${n(200 - m.chest * .1)} ${n(m.shY - 1 * u)}C${n(200 + m.chest * .5)} ${n(m.shY + 14 * u)} ${n(200 + m.chest * .42)} ${n(m.armY + 12 * u)} ${n(200 - m.chest * .08)} ${n(m.armY + 14 * u)}C${n(200 - m.chest * .58)} ${n(m.armY + 8 * u)} ${n(200 - m.chest * .58)} ${n(m.shY + 14 * u)} ${n(200 - m.chest * .1)} ${n(m.shY - 1 * u)}Z`, ln, 2.4 * u);
    if (has('epaulet')) sl += F(`M${n(200 - m.chest * .1 - 6 * u)} ${n(m.shY - 5 * u)}h${n(12 * u)}v${n(13 * u)}h${n(-12 * u)}Z`, tone(hex, .05), ln);
    // 옆에서 아우터가 가리는 범위(앞면의 coverFront와 같은 규칙). 신발·종아리 아래는 가리지 않는다
    const low = Math.max(end, m.ankleY - 55 * u), below = []; for (let y = end - 2 * u; y < 900; y += 12 * u) { const [q, f] = P(Math.min(y, m.ankleY)), g = Math.max(0, y - end) * (end > m.crotchY ? .34 : 1); below.push([y, Math.min(E[1] - g, q - 4 * u), Math.max(E[2] + g, f + 4 * u)]); }
    const cover = Object.assign([`M${n(200 - m.nk - 45 * u)} 0H${n(200 + m.nk + 45 * u)}V${n(m.neckY + 12 * u)}H${n(200 - m.nk - 45 * u)}Z`, slab([...ps, [end, E[1], E[2]]]), 'M' + below.map(p => pt([200 + p[2], p[0]])).join('L') + 'L' + below.map(p => pt([200 + p[1], p[0]])).reverse().join('L') + 'Z'], { end, far: [`M-60 ${n(low)}H460V900H-60Z`, 'M' + below.map(p => pt([200 + p[2] + 9 * u, p[0]])).join('L') + 'L' + below.map(p => pt([200 + p[1], p[0]])).reverse().join('L') + 'Z'] });
    return { cover, defs: c.defs, main: t, hood, sleeves: sl };
  }

  // 옆에서 본 발(240 좌표). 앞 발목에서 발끝·바닥·뒤꿈치를 지나 뒤 발목까지. hi: 1 굽, 2 낮은 굽
  const FOOTS = [[[112, 92], [[132, 110], [176, 118], [210, 129]], [[226, 138], [222, 150], [200, 150]], [[150, 150], [100, 149], [48, 149]], [[36, 150], [26, 147], [24, 134]]],
    [[106, 80], [[126, 102], [160, 118], [196, 127]], [[214, 132], [220, 144], [206, 146]], [[178, 145], [150, 144], [120, 142]], [[92, 126], [60, 112], [28, 108]]],
    [[106, 82], [[128, 106], [160, 120], [196, 129]], [[214, 134], [220, 146], [206, 148]], [[178, 147], [150, 146], [120, 144]], [[92, 131], [60, 120], [28, 116]]]];
  function footLine(m, P, fr, hi, y1, N, e) { // y1부터 앞선 → 발 → 뒤선. e(y): 여유
    const M = p => [fr[0] + p[0] * fr[1], 872 - (150 - p[1]) * fr[2]], yc = Math.max(y1 + 1, M([0, 56])[1]), E = typeof e === 'function' ? e : () => e, ys = Array.from({ length: N + 1 }, (_, k) => lerp(y1, yc, k / N)), f = ys.map(y => [200 + P(y)[1] + E(y), y]), b = ys.map(y => [200 + P(y)[0] - E(y), y]), S = FOOTS[hi || 0], a = f[N], z = b[N], s0 = M(S[0]); let q = [...f, ...K.bez(a, [a[0], a[1] + 7 * m.u], M([S[0][0] - 9, S[0][1] - 10]), s0)], p = s0;
    for (const c of S.slice(1)) { q = q.concat(K.bez(p, ...c.map(M))); p = q[q.length - 1]; }
    return [...q, ...K.bez(p, [p[0] - 1 * m.u, p[1] - 8 * m.u], [z[0], z[1] + 9 * m.u], z), ...b.slice(0, -1).reverse()]; }
  const footPath = (q, k = 0) => { const a = q[q.length - 1], b = q[0]; return `M${pt(b)}${curve(q)}Q${n((a[0] + b[0]) / 2)} ${n(b[1] + k)} ${pt(b)}Z`; };
  function footFrame(m, P, shaft, tall) { // 신발 옆그림(240 좌표) → 몸 좌표
    const k = m.b.height * 4.15 * .152 / 200, a = P(m.ankleY); let sx = k; if (shaft) { const c = P(lerp(m.kneeY, m.ankleY, .32)); sx = Math.max(k, (c[1] - c[0] + 7 * m.u) / 97); return [200 + (c[0] + c[1]) / 2 - 86 * sx, sx, k]; } if (tall) { const c = P(872 - tall * m.u); sx = Math.max(k, (c[1] - c[0] + 5 * m.u) / 84); return [200 + (c[0] + c[1]) / 2 - 79 * sx, sx, k]; } return [200 + a[0] - 35 * sx, sx, k]; }
  const place = (fr, g) => `<g transform="translate(${n(fr[0])} ${n(872 - 150 * fr[2])}) scale(${n(fr[1] * 1000) / 1000} ${n(fr[2] * 1000) / 1000})">${g}</g>`;
  // 긴 부츠는 앞면과 목 높이가 같도록 발목 위쪽만 늘린다
  const SHAFT_TOP = { boot: -76, lacelong: -76, western: -48, midboots: -18, rainlong: -72 };
  let clipId = 0;
  function shoeOn(m, P, it, hex) {
    const t = it.d.t, sh = it.d.shaft, g = shoeSide(it, hex); if (!(sh > .5)) return place(footFrame(m, P, sh, !sh && TALL[t] >= 50 ? TALL[t] : 0), g);
    if (t === 'thighboot') { const fr = footFrame(m, P, sh), a = 'vb' + (++clipId), y1 = K.sockTop(m, sh), y2 = 872 - 86 * fr[2], ps = Array.from({ length: 13 }, (_, j) => { const y = lerp(y1, y2, j / 12), [b, f] = P(y); return [y, b - 3.5 * m.u, f + 3.5 * m.u]; }), z = ps[12];
      z[1] = fr[0] - 200 + 42 * fr[1]; z[2] = fr[0] - 200 + 122 * fr[1]; ps[11] = [ps[11][0], Math.min(ps[11][1], z[1]), Math.max(ps[11][2], lerp(ps[11][2], z[2], .4))];
      return place(fr, `<clipPath id="${a}"><rect x="-60" y="60" width="360" height="140"/></clipPath><g clip-path="url(#${a})">${shoeSide({ d: { t: 'boot', shaft: .85 } }, hex)}</g>`) + piece(slab(ps), { fill: hex }, hex, L(`M0 ${n(y1 + 9 * m.u)}H400`, lineOf(hex), 1.2) + L(`M${n(200 + 5 * m.u)} ${n(y1 + 20 * m.u)}V${n(m.kneeY)}`, '#fff', 6 * m.u, 'opacity=".14"')); }
    const fr = footFrame(m, P, sh), cut = 60, y = 872 - (150 - cut) * fr[2], f = (y - lerp(m.ankleY, m.kneeY, sh)) / ((cut - SHAFT_TOP[t]) * fr[2]), a = 'vb' + (++clipId);
    return place(fr, `<clipPath id="${a}"><rect x="-60" y="-140" width="360" height="${140 + cut + .5}"/></clipPath><clipPath id="${a}l"><rect x="-60" y="${cut}" width="360" height="140"/></clipPath><g clip-path="url(#${a}l)">${g}</g><g transform="translate(0 ${n(cut * (1 - f))}) scale(1 ${n(f * 1000) / 1000})"><g clip-path="url(#${a})">${g}</g></g>`);
  }
  function sockSide(m, P, d, h, covered, hi) { // 옆에서 본 양말·스타킹
    hi = +hi || 0; const u = m.u, ln = lineOf(h), dk = lum(h) < .4, deep = tone(h, dk ? -.45 : -.38), fr = footFrame(m, P), mt = K.motif(d, h), X = v => n(fr[0] + v * fr[1]), Y = v => n(872 - (150 - v) * fr[2]); let g = mt ? mt.def : '';
    if (d.low) return covered ? '' : place(fr, F(K.LOW.side, h, ln) + L('M26 116C52 126 96 124 126 110', tone(h, dk ? .25 : -.2), 3));
    const line = (a, z, N, k) => Array.from({ length: N + 1 }, (_, j) => { const y = lerp(a, z, j / N), [b, f] = P(y); return k(y, b, f); }), cut = (y1, y2, N, e) => slab(line(y1, y2, N, (y, b, f) => [y, b - e(y), f + e(y)]), 4 * u);
    // 발끝·뒤꿈치 봉제선과 발목 주름
    const seams = hi ? '' : F(`M${X(184)} ${Y(104)}Q${X(172)} ${Y(132)} ${X(180)} ${Y(156)}H${X(236)}V${Y(104)}Z`, deep).replace('/>', ` opacity="${dk ? .3 : .16}"/>`) + F(`M${X(14)} ${Y(98)}Q${X(58)} ${Y(104)} ${X(74)} ${Y(156)}H${X(14)}Z`, deep).replace('/>', ` opacity="${dk ? .3 : .16}"/>`) + L(`M${X(186)} ${Y(112)}Q${X(173)} ${Y(132)} ${X(180)} ${Y(152)}M${X(22)} ${Y(100)}Q${X(58)} ${Y(105)} ${X(74)} ${Y(151)}`, ln, 1, 'opacity=".7"'), crease = L(`M${X(108)} ${Y(86)}Q${X(92)} ${Y(98)} ${X(74)} ${Y(96)}M${X(120)} ${Y(98)}Q${X(104)} ${Y(110)} ${X(88)} ${Y(109)}`, ln, 1.1, 'opacity=".5"');
    if (d.tights) { const a = m.waistY + 12 * u, sheer = d.tights < .8, p = covered || d.nofoot ? cut(a, m.ankleY + (d.nofoot ? -7 * u : 2), 19, () => 1.2) : footPath(footLine(m, P, fr, hi, a, 16, 1.2)), c = d.pat ? cloth({ d }, h) : { fill: h, defs: '' }, wb = (d.fleece ? 17 : 9) * u;
      const q = line(m.hipY, m.ankleY - 14 * u, 8, (y, b, f) => [200 + lerp(b, f, .62), y]), lit = k => K.softLight(q, k, u);
      g += (c.defs || '') + `<g opacity="${d.tights}">${F(p, c.fill)}</g>` + (mt ? F(p, mt.fill) : '') + K.rimShade(p, sheer ? h : deep, d.mesh ? .3 : sheer ? .95 : dk ? .8 : .6, u) + L(p, ln, d.mesh ? .9 : 1.2, `opacity="${d.mesh ? 1 : Math.min(1, d.tights + .25)}"`) + K.clipTo(p, `<rect x="0" y="${n(a)}" width="400" height="${n(wb)}" fill="${tone(h, dk ? .1 : -.16)}"/>`) + (d.gloss ? lit(1.5) : d.pt || d.mesh ? '' : lit(sheer ? .6 : dk ? .22 : .5));
      if (d.fleece) { const [b, f] = P(a); g += furry(`M${n(198 + b)} ${n(a - 5 * u)}H${n(202 + f)}v${n(9 * u)}H${n(198 + b)}Z`, u * .7, '#d9d2c4'); }
      if (d.nofoot) { const z = m.ankleY - 7 * u, [b, f] = P(z); g += L(`M${n(199 + b)} ${n(z - 3 * u)}Q200 ${n(z + 1 * u)} ${n(201 + f)} ${n(z - 3 * u)}`, tone(h, dk ? .28 : -.3), 1.4); }
      if (d.stirrup && !covered) g += place(fr, F('M46 60C52 92 58 122 60 149H82C82 118 78 92 74 60Z', h, ln));
      if (d.two) g += sockSide(m, P, { h: 1.2 }, h, covered, hi);
      if (d.back) { const q2 = line(m.crotchY + 8 * u, m.ankleY, 8, (y, b) => [200 + b + 1.6 * u, y]), c2 = tone(h, dk ? -.55 : -.42); g += L(`M${pt(q2[0])}${curve(q2)}`, c2, 2.6 * u) + (d.back === 2 ? `<g transform="translate(${n(q2[7][0] - 2 * u)} ${n(q2[7][1])}) scale(.6 1)">${HATS.bow(0, 0, .42 * u, tone(h, -.2), ln)}</g>` : ''); }
      return g; }
    const y1 = K.sockTop(m, d.h), y2 = d.warm ? m.ankleY + 6 * u : m.ankleY + 2, ex = d.ex ? d.ex * u : 1.5, e = y => { const v = Math.max(0, Math.min(1, (y - y1) / (y2 - y1))); return ex * (d.fur ? .75 + .4 * Math.sin(v * Math.PI) : 1) + (d.slouch || 0) * .8 * u * Math.abs(Math.sin((y - y1) / (10.5 * u) * Math.PI / 1.02)) * Math.min(1, v * 5) * (d.nofoot ? 1 : Math.min(1, (1 - v) * 3)); };
    const N = d.slouch ? 28 : Math.max(3, Math.round(d.h * 7)), bare = covered || d.nofoot, p = bare ? cut(y1, y2, N, e) : footPath(footLine(m, P, fr, hi, y1, N, e), 5 * u), G = y => { const [b, f] = P(Math.min(y, m.ankleY)); return [200 + b - e(y), 200 + f + e(y)]; }, [a, b] = G(y1);
    return g + K.sockSkin(p, d, h, G, y1, bare ? y2 : m.ankleY, u, mt, bare || d.mesh ? '' : seams + (d.slouch || d.op ? '' : crease)) + (d.frill ? K.frillAt(a, b, y1 - 1 * u, u, h) : ''); }
  function footSide(m, P, o) {
    const it = o.shoes && BY[o.shoes.id], shaft = it && it.d.shaft, covered = shaft || (it && TALL[it.d.t] >= 50), hi = it && it.d.t === 'kitten' ? 2 : it && ['pump', 'slingback', 'heelsandal', 'mule', 'ankleheel', 'wedge'].includes(it.d.t), sk = m.b.skin; let g = ''; const tall = shaft > .5;
    if (!covered) { const q = footLine(m, P, footFrame(m, P), +hi, m.ankleY - 34 * m.u, 4, 0); g += F(footPath(q), sk) + L(`M${pt(q[0])}${curve(q)}`, tone(sk, -.26), 1.3); } // 다리와 이음매 없이 잇는다
    let warm = ''; if (o.socks) { const k = BY[o.socks.id], h = hexOf(o.socks), z = covered || 0; if (k.d.warm) { if (k.d.under) g += sockSide(m, P, k.d.under, COLORS[k.d.under.c][1], z, hi); warm = sockSide(m, P, Object.assign({}, k.d, { under: 0 }), h, z, hi); } else g += (k.d.under ? sockSide(m, P, k.d.under, COLORS[k.d.under.c][1], z, hi) : '') + sockSide(m, P, k.d, h, z, hi); }
    return { foot: g, shoe: (tall ? warm : '') + (it ? shoeOn(m, P, it, hexOf(o.shoes)) : '') + (tall ? '' : warm), tall };
  }
  function headSide(m, hat, gl) {
    const { skin, hair, hairColor: hc } = m.b, ln = tone(skin, -.26), hl = lineOf(hc), S = d => L(d, hl, 1.2, 'opacity=".45"');
    const f = 'M-30 -34C-20 -50 4 -53 20 -46C30 -41 34 -31 34 -21C34 -14 34 -10 36 -5C39 1 43 6 44 9C45 12 41 14 38 14C37 17 41 19 41 21C41 23 38 24 38 25C41 27 40 30 37 31C39 36 38 43 31 46C23 49 12 47 4 42L-8 34C-18 32 -28 26 -33 14C-42 0 -41 -22 -30 -34Z';
    const face = F(f, skin, ln) + L('M20 -12Q26 -16 32 -12', tone(hc, -.1), 2.4) + '<ellipse cx="27" cy="0" rx="2.2" ry="3.6" fill="#2c211d"/>' + L('M31 24Q35 25 38 24', '#a8523f', 2.2) + '<ellipse cx="22" cy="17" rx="6" ry="3.6" fill="#dd6b55" opacity=".2"/>', ear = F('M-7 -6C-1 -10 5 -5 3 3C2 9 -2 13 -5 11C-8 8 -9 -2 -7 -6Z', skin, ln) + L('M-4 -2Q0 -3 -1 4', ln, 1.1);
    const crop = 'M31 -34C35 -50 14 -64 -8 -62C-34 -60 -48 -40 -45 -12C-44 4 -40 18 -30 27L-20 26C-16 18 -12 12 -10 6L-9 -8L-2 -10L1 -16C6 -26 18 -30 31 -34Z'; let h = '';
    if (hair === 'short') h = F(crop, hc, hl) + S('M22 -44C8 -44 -6 -38 -14 -26M10 -56C-12 -52 -30 -40 -36 -18M-34 6C-30 14 -28 18 -25 22') + ear;
    if (hair === 'bob') h = F('M31 -34C33 -52 10 -62 -8 -61C-38 -59 -50 -36 -47 -6C-50 20 -50 40 -44 52Q-20 60 8 50C12 30 9 8 12 -10C16 -22 24 -28 31 -34Z', hc, hl) + S('M14 -46C-2 -34 -8 0 -8 52M-8 -54C-26 -34 -30 10 -28 54');
    if (hair === 'long') h = F('M31 -34C33 -52 10 -62 -8 -61C-38 -59 -50 -36 -47 -6C-54 40 -62 86 -54 124Q-30 136 -8 124C2 80 6 20 12 -10C16 -22 24 -28 31 -34Z', hc, hl) + S('M14 -46C-4 -30 -8 40 -18 126M-8 -54C-28 -30 -34 50 -38 126');
    if (hair === 'tied') h = F('M-40 -26C-66 -38 -82 -14 -78 16C-76 38 -80 52 -68 68C-54 50 -50 20 -42 -4Z', tone(hc, -.06), hl) + F(crop, hc, hl) + S('M24 -44C4 -42 -20 -34 -42 -18M0 -14C-14 -14 -30 -14 -42 -14') + F('M-48 -26L-39 -30L-37 -8L-46 -4Z', '#2340d9', '#1a2c96') + ear;
    if (hair === 'curly') h = F('M32 -30C43 -42 30 -57 16 -56C8 -68 -12 -68 -20 -60C-36 -64 -51 -50 -48 -36C-60 -26 -60 -8 -52 0C-58 12 -50 28 -36 30C-26 36 -18 24 -12 14L-10 -6C-4 -4 -2 -8 2 -12C8 -22 22 -22 32 -30Z', hc, hl) + S('M-30 -40q10 -10 18 0M-4 -50q10 -8 18 0M-40 -14q10 -10 18 0M-18 -22q10 -10 18 0M-36 12q8 -8 16 0') + ear;
    if (hair === 'none') h = ear;
    return headAt(m, face + h + gl + hat, m.nk * .22);
  }
  function hatSide(it, h) { const t = it.d.t, l = lineOf(h);
    if (t === 'earmuff') return L('M-6 -6C-14 -34 -10 -54 -5 -66', l, 7) + L('M-6 -6C-14 -34 -10 -54 -5 -66', tone(h, -.25), 5) + furry('M-22 4A17 19 0 1 0 12 4A17 19 0 1 0 -22 4Z', .9, h);
    if (t === 'pearlband') return L('M-9 -6C-16 -28 -12 -46 -5 -58.5', l, 11) + L('M-9 -6C-16 -28 -12 -46 -5 -58.5', h, 9) + [[-10, -10], [-13, -22], [-13, -34], [-10, -46], [-6, -57]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.600" fill="#f7f2e6" stroke="#b9ad94" stroke-width=".9"/>`).join('');
    if (t === 'clip') return `<g transform="translate(-14 4) rotate(-26 27 -34)">${HATS.clip(h, l)}</g>`;
    if (t === 'visor') return L('M-45 -14Q0 -18 34 -26', l, 12) + L('M-45 -14Q0 -18 34 -26', h, 10) + F('M24 -30C46 -34 66 -24 73 -11C54 -16 40 -16 25 -18Z', tone(h, -.1), l);
    if (t === 'newsboy') return F('M-47 -18C-60 -54 -34 -78 -4 -78C26 -78 48 -56 38 -26Q-4 -14 -47 -18Z', h, l) + L('M-4 -78C-14 -56 -14 -36 -10 -18M-4 -78C16 -64 22 -44 20 -21', l, 1.2) + F('M22 -29C42 -34 58 -26 63 -16C48 -19 36 -18 23 -19Z', tone(h, -.14), l) + `<circle cx="-4" cy="-78" r="4" fill="${tone(h, -.1)}" stroke="${l}"/>`;
    if (t === 'trapper') return F('M-44 -28C-50 -68 -26 -80 -4 -80C18 -80 42 -68 34 -30Z', h, l) + furry('M14 -52Q38 -52 40 -40L38 -20Q24 -24 12 -22Z', 1, '#d8c5a2') + furry('M-46 -40C-30 -46 0 -44 12 -40C12 -20 14 10 6 34Q-6 44 -20 34C-24 24 -40 20 -46 -4Z', 1, '#d8c5a2');
    if (t === 'kerchief') return F('M-44 2C-54 -44 -30 -66 -4 -65C14 -64 26 -56 30 -40C10 -42 -4 -28 -8 -2Q-26 16 -44 2Z', h, l) + [[-34, -34], [-18, -52], [4, -54], [-24, -20], [-36, -8], [-10, -36], [16, -48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300" fill="${lum(h) > .6 ? '#c8372f' : '#f6f1e6'}"/>`).join('') + F('M-42 2L-62 20L-52 24L-42 12L-46 30L-36 28Z', tone(h, -.08), l);
    return t === 'ribbon' ? `<g transform="translate(-46 0) scale(.6 1)">${HATS.bow(0, 0, 1, h, l)}</g>` : t === 'band' ? L('M-9 -6C-16 -28 -12 -46 -5 -58.500', l, 11) + L('M-9 -6C-16 -28 -12 -46 -5 -58.500', h, 9) : t === 'cap' ? F('M-45 -14C-52 -60 -26 -75 -5 -75C20 -75 37 -58 36 -25Q-4 -12 -45 -14Z', h, l) + L('M-5 -75C-8 -52 -8 -34 -6 -17M-5 -75C14 -64 22 -46 23 -22', l, 1.2) + F('M22 -28C44 -32 64 -24 71 -13C54 -16 40 -16 24 -18Z', tone(h, -.12), l) + `<circle cx="-5" cy="-75" r="3" fill="${l}"/>` : `<g transform="translate(-6 0) scale(1.04 1)">${HATS[t](h, l)}</g>`; }
  const EDGE = { round: [-9, 13], boston: [-8, 13], square: [-7, 11], rect: [-5, 9], oval: [-6, 10], hexa: [-7, 12], cat: [-11, 11], avi: [-7, 15], navi: [-7, 13], big: [-10, 17], butter: [-9, 17], slim: [-4, 8], slimcat: [-8, 8], wrap: [-7, 11], shield: [-7, 14] };
  function glassSide(it, h) {
    const d = it.d, c = K.frameOf(d, h), id = 'gs' + (++clipId), thin = d.metal || d.rim, w = thin ? 1.8 : 3.2, [a, b] = EDGE[d.shape], wide = d.shape === 'shield' ? 17 : d.shape === 'wrap' ? 22 : 29, ln = tone(c, lum(c) < .24 ? .28 : -.35);
    const q = `M${wide} ${a + 1}Q${wide + 4} ${a - 1} 37 ${a}Q40.500 ${(a + b) / 2} 35 ${b}Q${wide + 2} ${b} ${wide - 1} ${(a + b) / 2}Z`, y = Math.max(a + 3, -3), tm = `M${wide + 1} ${y}L-4 ${y + 1}Q-9 ${y + 2} -9 ${y + 8}`;
    return (d.lens ? `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${K.LENS[d.lens](h)}</linearGradient>` : '') + L(tm, ln, w + .9) + L(tm, d.clear ? tone(h, .3) : c, w) + F(q, d.lens ? `url(#${id})` : 'rgba(255,255,255,.4)')
      + (d.rim === 'none' ? L(q, '#8b929b', .8) : d.rim ? L(q, '#8b929b', .8) + L(`M${wide} ${a + 1}Q${wide + 4} ${a - 1} 37 ${a}`, c, d.rim === 'brow' ? 4.2 : 2.6) : L(q, d.clear ? tone(h, -.1) : c, d.lens && !thin ? 2 : w * .8)); }

  function sideView(m, o, opt) {
    const left = opt.view === 'left', P = profile(m), u = m.u, skin = m.b.skin, ln = tone(skin, -.26), get = (k, fn, ...a) => o[k] ? fn(m, P, fit(m, BY[o[k].id]), hexOf(o[k]), ...a) : {}, canTuck = opt.tucked && o.top && o.bottom;
    const T = get('top', topSide, canTuck, K.hoodOut(o)), D = get('dress', dressSide, left), B = get('bottom', bottomSide, left), O = get('outer', outerSide, !!(o.top || o.dress) && !opt.closed, left), ft = footSide(m, P, o), cov = K.innerCover(m, O, o), hide = g => K.coverIn(cov, g); ft.foot = K.inShoe(ft.foot, o.shoes, 48 * m.b.height * 4.15 * .152 / 200);
    const bIt = o.bottom && BY[o.bottom.id], slim = bIt && !bIt.d.skirt && bIt.d.k <= 8 && !bIt.d.len, over = ft.tall && slim, legEnd = ft.tall ? lerp(m.ankleY, m.kneeY, BY[o.shoes.id].d.shaft) + 20 * u : m.ankleY + 5 * u;
    const ys = (a, b, k) => Array.from({ length: k + 1 }, (_, j) => lerp(a, b, j / k)), body = (a, b, k, e = 0) => slab(ys(a, b, k).map(y => { const [q, f] = P(y); return [y, q - e, f + e]; }));
    const leg = F(body(m.hipY - 10 * u, legEnd, 12), skin, ln), nx = m.nk * .22, neck = F(`M${n(200 - m.nk * .92)} ${n(m.neckY + 4 * u)}L${n(200 - m.nk * .72 + nx)} ${n(m.headCy + 18 * m.headS)}H${n(200 + m.nk * .62 + nx)}L${n(200 + m.nk * .66)} ${n(m.neckY + 6 * u)}Z`, skin) + L(`M${n(200 - m.nk * .92)} ${n(m.neckY + 4 * u)}L${n(200 - m.nk * .72 + nx)} ${n(m.headCy + 18 * m.headS)}M${n(200 + m.nk * .62 + nx)} ${n(m.chinY - 4 * u)}L${n(200 + m.nk * .66)} ${n(m.neckY + 6 * u)}`, ln, 1.3);
    const torso = F(body(m.neckY - 2 * u, m.hipY + 8 * u, 9), skin, ln) + neck, U = '#f3f1ec', UL = '#c9c5bb', suitT = F(body(m.shY + 24 * u, m.hipY, 7, 1), U, UL), suitB = F(body(m.waistY, lerp(m.crotchY, m.kneeY, .2), 6, 1), U, UL);
    const slv = O.sleeves ? 1 : o.top ? (BY[o.top.id].d.layer === 'shirt' ? 1 : BY[o.top.id].d.sl) : o.dress ? BY[o.dress.id].d.sl : 0, from = slv > .7 ? .9 : slv ? slv * .72 : 0;
    // 손 위치는 겉에 보이는 소매와 맞춘다
    const key = O.sleeves ? fit(m, BY[o.outer.id]).d : o.top ? fit(m, BY[o.top.id]).d : o.dress ? BY[o.dress.id].d : { e: 0 }, drop = slv ? (m.arm * 1.22 + (key.layer ? 6 * .5 : key.e * .5 + (key.sw || 0) * .35) * u) * .94 : m.arm * 1.15, arm = F(tube(m, from, 1.01, t => lerp(lerp(m.arm * 1.12, m.arm * .72, from), m.arm * .72, t), drop, !from), skin, ln) + handS(m, drop);
    // 가려진 쪽 다리·신발은 골반 아래로 갈수록 조금 앞으로 나온다
    const far = (() => { const S = bIt && bIt.d.skirt; const t = 9 * u / (m.ankleY - m.hipY), id = 'vb' + (++clipId); return `<clipPath id="${id}"><rect x="-60" y="${n(m.hipY)}" width="520" height="600"/></clipPath><g transform="matrix(1 0 ${n(t * 1000) / 1000} 1 ${n(-t * m.hipY)} 0)" clip-path="url(#${id})">${leg}${ft.foot}${over ? '' : ft.shoe}${S ? '' : y0(B.main)}${y0(D.legs)}${over ? ft.shoe : ''}</g>`; })();
    const pack = K.strapped(o), top = K.hoodOut(o) || (pack && !o.outer) ? y0(T.hood) : '';
    let near = '', behind = '', strap = '';
    if (o.bag) { const it = BY[o.bag.id], h = hexOf(o.bag), bl = lineOf(h), t = it.d.t, B = K.bagM(m, t), v = B.u, [ab, af] = P(m.armY), [hx, hy] = armS(m, 1, drop);
      if (K.PACK.includes(t)) { const x = 200 + ab - 6 * u, y = m.shY + 4 * u, z = m.hipY - 8 * u, w = (t === 'tacpack' ? 66 : 58) * u, ox = o.outer ? BY[o.outer.id].d.e * .6 * u : 0; behind = piece(`M${n(x + 14 * u - ox)} ${n(y)}Q${n(x - w * .5 - ox)} ${n(y - 6 * u)} ${n(x - w * .72 - ox)} ${n(y + 34 * u)}Q${n(x - w - ox)} ${n(lerp(y, z, .5))} ${n(x - w - ox)} ${n(z - 16 * u)}Q${n(x - w - ox)} ${n(z)} ${n(x - w * .7 - ox)} ${n(z)}H${n(x + 16 * u - ox)}Z`, { fill: h }, h, L(`M${n(x - w * .62 - ox)} ${n(y + 30 * u)}V${n(z)}`, bl, 1.4) + L(`M${n(x - w - 9 - ox)} ${n(lerp(y, z, .55))}H${n(x - w * .62 - ox)}`, bl, 1.4)); strap = L(`M${n(200 + ab * .5)} ${n(m.shY - 6 * u)}C${n(200 + af * .8)} ${n(m.shY - 2 * u)} ${n(200 + af * .9)} ${n(m.armY + 10 * u)} ${n(200 + ab * .7)} ${n(lerp(m.armY, m.waistY, .8))}`, bl, 12 * u) + L(`M${n(200 + ab * .5)} ${n(m.shY - 6 * u)}C${n(200 + af * .8)} ${n(m.shY - 2 * u)} ${n(200 + af * .9)} ${n(m.armY + 10 * u)} ${n(200 + ab * .7)} ${n(lerp(m.armY, m.waistY, .8))}`, h, 9.5 * u); }
      else if (t === 'cross' || K.CROSS.includes(t)) { const pc = t === 'cross', y = m.hipY - 18 * v, [wb, wf] = P(m.waistY), sp = q => pc ? L(q, tone(h, -.25), 4 * v) : K.crossStrap(t, q, v, h); // 가방은 오른쪽 골반에 걸린다
        if (left) strap = sp(`M${n(200 + wb)} ${n(m.waistY - 8 * u)}Q${n(200 - 24 * u)} ${n(m.armY)} ${n(200 - 6 * u)} ${n(m.shY - 6 * u)}Q${n(200 + 22 * u)} ${n(m.armY)} ${n(200 + wf + 5 * u)} ${n(m.waistY - 8 * u)}`);
        else strap = sp(`M${n(200 - 21 * v)} ${n(y + 4 * v)}Q${n(200 + ab * .9)} ${n(m.waistY - 20 * u)} ${n(200 + ab * .72)} ${n(m.shY + 14 * u)}M${n(200 + 22 * v)} ${n(y + 4 * v)}Q${n(200 + af * .9)} ${n(m.waistY - 20 * u)} ${n(200 + af * .6)} ${n(m.shY + 14 * u)}`) + (pc ? K.plainCross(B, h, 200 - 30 * v, y) : K.crossBody(t, B, h, 200 - 26 * v, y, 52 * v)); }
      else if (BAGS.includes(t)) { const g = shoulderBag(B, h, 200 - 2 * u, 200 - (left ? 4 : 16) * u, 34 * v, t); if (left) near = g; else behind = g; }
      else { const g = tote(B, t, h, hx + (left ? 2 : 12) * u, hy + 24 * u); if (left) near = g; else behind = g; } }
    let nw = ''; if (o.neck) { const it = BY[o.neck.id], h = hexOf(o.neck), c = cloth(it, h), y = m.neckY, b = 200 - m.nk - 13 * u, f = 200 + m.nk + 11 * u, wr = WRAPS.includes(it.d.t) && K.wrapNeck(m, it, h, 'side', P); nw = wr ? `<defs>${wr.defs}</defs>` + wr.g : `<defs>${c.defs}</defs>` + piece(`M${n(200 + m.nk * .5)} ${n(y + 4 * u)}H${n(f - 2 * u)}L${n(200 + P(m.armY)[1] + 13 * u)} ${n(m.armY)}V${n(y + 143 * u)}h${n(-20 * u)}V${n(m.armY)}Z`, c, h) + piece(`M${n(b + 4 * u)} ${n(m.chinY - 4 * u)}Q200 ${n(m.chinY + 6 * u)} ${n(f - 2 * u)} ${n(m.chinY + 7 * u)}Q${n(f + 9 * u)} ${n(y + 8 * u)} ${n(f - 6 * u)} ${n(y + 24 * u)}Q200 ${n(y + 27 * u)} ${n(b + 2 * u)} ${n(y + 13 * u)}Q${n(b - 8 * u)} ${n(y)} ${n(b + 4 * u)} ${n(m.chinY - 4 * u)}Z`, c, h, L(`M${n(b)} ${n(y - 2 * u)}Q200 ${n(y + 12 * u)} ${n(f)} ${n(y + 6 * u)}`, lineOf(h), 1.3)); }
    const jw = o.jewel ? jewelSide(m, P, BY[o.jewel.id], hexOf(o.jewel)) : '', head = headSide(m, (o.ear ? `<g transform="translate(-3 13)">${K.EARS[BY[o.ear.id].d.t](hexOf(o.ear))}</g>` : '') + (o.hat ? hatSide(BY[o.hat.id], hexOf(o.hat)) : ''), o.glasses ? glassSide(BY[o.glasses.id], hexOf(o.glasses)) : '');
    const g = [behind, K.coverIn(O.cover && [...O.cover, ...O.cover.far], far), leg, torso, !o.bottom && !o.dress && suitB, !o.top && !o.dress && suitT, ft.foot, over ? '' : ft.shoe, canTuck && hide(T.main), hide(B.main), over ? ft.shoe : '', !canTuck && hide(T.main), hide(D.main), jw, hide(y0(T.trim) + (top ? '' : y0(T.hood)) + y0(D.trim)), O.main, pack ? '' : O.hood, strap, arm, o.outer && !BY[o.outer.id].d.novs ? '' : y0(T.sleeves) + y0(D.sleeves), O.sleeves, pack ? y0(O.hood) : '', top, nw, head, near].filter(Boolean).join('');
    return { defs: [T, D, B, O].map(x => y0(x.defs)).join(''), g: left ? `<g transform="translate(400 0) scale(-1 1)">${g}</g>` : g };
  }

  const api = { layers: (m, o, opt) => opt.view === 'back' ? back(m, o, opt) : sideView(m, o, opt) };
  if (node) module.exports = api; else root.Views = api;
})(typeof window !== 'undefined' ? window : globalThis);
