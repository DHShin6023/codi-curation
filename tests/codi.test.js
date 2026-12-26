const test = require('node:test'), assert = require('node:assert');
const { measure, normalize } = require('../js/body.js'), { ITEMS, COLORS, BY, STYLES, TREE, SLOTS, slotName, place } = require('../js/items.js');
const Draw = require('../js/draw.js'), E = require('../js/engine.js');
const BODIES = []; for (const frame of ['f', 'm']) for (const [height, weight] of [[95, 13], [120, 40], [150, 38], [163, 55], [175, 72], [170, 140], [200, 60], [200, 150]]) for (const k of [-1, 0, 1]) BODIES.push({ frame, height, weight, shoulder: k, belly: k, hip: -k, leg: k });

test('아이템 데이터: 색·스타일이 모두 정의되어 있고 id가 겹치지 않는다', () => {
  assert.equal(new Set(ITEMS.map(i => i.id)).size, ITEMS.length);
  for (const i of ITEMS) { i.c.forEach(c => assert.ok(COLORS[c], i.id + c)); i.s.forEach(s => assert.ok(STYLES[s], i.id + s)); }
});
test('모든 체형 × 모든 아이템이 깨진 좌표 없이 그려진다', () => {
  for (const b of BODIES) for (const i of ITEMS) assert.doesNotMatch(Draw.figure(b, { [i.slot]: { id: i.id, c: i.c[0] } }), /NaN|undefined|Infinity/, i.id + JSON.stringify(b));
  for (const i of ITEMS) for (const c of i.c) assert.doesNotMatch(Draw.thumb(i, c), /NaN|undefined|Infinity/);
});
test('신체 순서와 체중 반영: 머리부터 발까지 순서가 맞고, 몸무게가 늘면 허리가 넓어진다', () => {
  for (const b of BODIES) { const m = measure(b), y = [m.topY, m.chinY, m.neckY, m.shY, m.armY, m.waistY, m.hipY, m.crotchY, m.kneeY, m.ankleY, m.GROUND]; y.reduce((a, c) => (assert.ok(a < c, JSON.stringify(b)), c)); }
  assert.ok(measure({ height: 165, weight: 80 }).waist > measure({ height: 165, weight: 55 }).waist);
});
test('잘못된 체형 입력은 안전한 값으로 바뀐다', () => { const b = normalize({ height: 'abc', weight: 9999, frame: '?' }); assert.equal(b.height, 163); assert.equal(b.weight, 150); assert.equal(b.frame, 'f'); });

const rnd = (() => { let s = 7; return n => (s = s * 16807 % 2147483647) % n; })();
function randomOutfit(dress) { const o = {}, put = k => { const l = ITEMS.filter(i => i.slot === k), i = l[rnd(l.length)]; o[k] = { id: i.id, c: i.c[rnd(i.c.length)] }; };
  dress ? put('dress') : (put('top'), put('bottom')); for (const k of ['shoes', 'outer', 'hat', 'bag', 'neck', 'socks', 'glasses']) if (rnd(2)) put(k); return o; }

test('제안: 항상 3개, 서로 다르고, 기준 옷은 유지되며, 원본을 바꾸지 않는다', () => {
  for (let n = 0; n < 200; n++) {
    const o = randomOutfit(n % 4 === 0), before = JSON.stringify(o), r = E.suggest(o, { seed: n + 1 });
    assert.equal(r.length, 3, before); assert.equal(JSON.stringify(o), before);
    for (const x of r) { assert.deepEqual(x.outfit[x.anchor], o[x.anchor]); if (o.outer && x.kind === 'twist') assert.notEqual(x.outfit.outer.id, o.outer.id); assert.ok(E.isReady(x.outfit)); assert.ok(x.outfit.shoes); assert.ok(!(x.outfit.dress && (x.outfit.top || x.outfit.bottom))); assert.ok(E.diff(o, x.outfit).length > 0); assert.equal(x.swaps.length, E.diff(o, x.outfit).length); assert.doesNotMatch(x.why, /undefined|NaN/); }
    assert.ok(E.diff(r[0].outfit, r[1].outfit).length && E.diff(r[1].outfit, r[2].outfit).length && E.diff(r[0].outfit, r[2].outfit).length);
  }
});
test('제안: 최소 구성(상의+하의)과 원피스 하나로도 3개가 나온다', () => {
  assert.equal(E.suggest({ top: { id: 'tee', c: 'white' }, bottom: { id: 'jeans', c: 'denim' } }).length, 3);
  assert.equal(E.suggest({ dress: { id: 'floral', c: 'navy' } }).length, 3);
  assert.equal(E.suggest({ top: { id: 'tee', c: 'white' } }).length, 0);
});
test('제안: 치마 제외·아이 설정을 지킨다', () => {
  const o = { top: { id: 'shirt', c: 'white' }, bottom: { id: 'slacks', c: 'black' }, shoes: { id: 'loafer', c: 'black' } };
  for (let s = 1; s < 25; s++) { for (const x of E.suggest(o, { seed: s, skirts: false })) for (const k in x.outfit) assert.ok(!BY[x.outfit[k].id].fem); for (const x of E.suggest(o, { seed: s, kid: true })) assert.ok(!BY[x.outfit.shoes.id].grown); }
});
test('조사: 받침에 맞게 붙는다', () => { assert.equal(E.josa('블랙 후드 티셔츠', '은', '는'), '블랙 후드 티셔츠는'); assert.equal(E.josa('울 롱코트', '을', '를'), '울 롱코트를'); assert.equal(E.josa('블루종', '을', '를'), '블루종을'); });
test('분류표: 모든 아이템이 유효한 칸에 있고, 모든 칸에 아이템이 2개 이상 있다', () => {
  for (const g of ['m', 'f']) for (const slot in TREE[g]) {
    const leaves = TREE[g][slot].flatMap(([k, , c]) => c ? c.map(x => k + '.' + x[0]) : [k]), its = ITEMS.filter(i => i.slot === slot);
    for (const i of its) { const p = place(i, g); assert.ok(p === null || leaves.includes(p), g + i.id + p); assert.ok(place(i, 'm') || place(i, 'f'), i.id); }
    for (const l of leaves) assert.ok(its.filter(i => place(i, g) === l).length >= (slot === 'outer' && l === 'other.etc' ? 1 : 2), g + slot + l);
  }
});
test('분류표: 남성 옷장은 2026-12-26 분류표의 이름·순서와 같다', () => {
  const flat = s => TREE.m[s].map(([, n, c]) => n + (c ? ':' + c.map(x => x[1]).join(',') : ''));
  assert.deepEqual(flat('outer'), ['코트:싱글 코트,더블 코트,피코트,기타 코트', '자켓:사파리/헌팅 자켓,슈트/블레이저 자켓,트러커,워크 자켓,레더/라이더스 자켓,트레이닝 자켓,아노락,나일론/코치 자켓', '블루종/MA-1:블루종,MA-1/밀리터리', '패딩:숏 패딩,미드 패딩,롱 패딩,경량/패딩 베스트,기타 패딩', '기타 아우터:후드 집업,플리스/뽀글이,가디건,바람막이,기타등등']);
  assert.deepEqual(flat('top'), ['셔츠/블라우스', '니트/스웨터', '맨투맨/스웻 셔츠', '티셔츠:긴소매 티셔츠,반소매 티셔츠,피케/카라 티셔츠,민소매 티셔츠', '후드티', '기타 상의']);
  assert.deepEqual(flat('bottom'), ['데님', '슈트 팬츠/슬랙스', '코튼 팬츠:치노 팬츠,퍼티그/밀리터리 팬츠,코듀로이 팬츠,워크/오피서 팬츠', '트레이닝/조거 팬츠', '기타 팬츠:커브드 팬츠,파라슈트 팬츠,기타등등']);
  assert.deepEqual(flat('shoes'), ['구두', '스니커즈', '부츠/워커', '샌들/슬리퍼', '기타 신발:패딩/퍼 신발,장화류,기타등등']);
});
test('제안: 남성 옷장에서는 남성 옷장 아이템만 나온다', () => {
  const o = { outer: { id: 'bomber', c: 'khaki' }, top: { id: 'tee', c: 'white' }, bottom: { id: 'jeans', c: 'denim' } };
  for (let s = 1; s < 25; s++) { const r = E.suggest(o, { seed: s, closet: 'm' }); assert.equal(r.length, 3); for (const x of r) for (const k in x.outfit) assert.notEqual(place(BY[x.outfit[k].id], 'm'), null, x.outfit[k].id); }
});
test('아우터: 열고 여민 상태 모두 모든 체형에서 그려진다', () => {
  for (const i of ITEMS.filter(i => i.slot === 'outer')) for (const b of BODIES) for (const closed of [false, true]) assert.doesNotMatch(Draw.figure(b, { top: { id: 'tee', c: 'white' }, bottom: { id: 'jeans', c: 'denim' }, outer: { id: i.id, c: i.c[0] } }, { closed }), /NaN|undefined|Infinity/, i.id + JSON.stringify(b));
});
test('상의: 넣어 입어도 모든 체형에서 그려진다', () => {
  for (const i of ITEMS.filter(i => i.slot === 'top')) for (const b of BODIES) assert.doesNotMatch(Draw.figure(b, { top: { id: i.id, c: i.c[0] }, bottom: { id: 'jeans', c: 'denim' } }, { tucked: true }), /NaN|undefined|Infinity/, i.id);
});
test('아우터·상의·하의: 색만 빼면 같은 그림인 아이템이 없다', () => {
  const seen = new Map(); for (const i of ITEMS.filter(i => TREE.f[i.slot])) { const g = Draw.thumb(i, i.c[0]).replace(/#[0-9a-f]{6}/g, '').replace(/id="\w+"|url\(#\w+\)/g, ''); assert.ok(!seen.has(g), i.id); seen.set(g, i.id); }
});
test('신발: 옷장용 옆모습과 착용용 정면이 모두 있고 서로 다른 그림이다', () => {
  const strip = x => x.replace(/#[0-9a-f]{6}/g, '').replace(/id="\w+"|url\(#\w+\)/g, ''), seen = new Set(), bare = Draw.figure({}, {}).length;
  for (const i of ITEMS.filter(i => i.slot === 'shoes')) { const t = strip(Draw.thumb(i, i.c[0])); assert.ok(t.length > 1200, i.id); assert.ok(!seen.has(t), i.id); seen.add(t); assert.ok(Draw.figure({}, { shoes: { id: i.id, c: i.c[0] } }).length > bare + 600, i.id); }
});
test('신발: 모든 체형에서 긴바지·반바지와 함께 그려진다', () => {
  for (const i of ITEMS.filter(i => i.slot === 'shoes')) for (const b of BODIES) for (const p of ['slimjeans', 'bermuda']) assert.doesNotMatch(Draw.figure(b, { bottom: { id: p, c: BY[p].c[0] }, shoes: { id: i.id, c: i.c[0] } }), /NaN|undefined|Infinity/, i.id);
});
for (const view of ['right', 'back', 'left']) test('방향: ' + view + ' — 모든 체형 × 모든 아이템이 깨진 좌표 없이 그려지고 앞면과 다르다', () => {
  for (const i of ITEMS) for (const b of BODIES) { const o = i.slot === 'dress' ? {} : { top: { id: 'tee', c: 'white' }, bottom: { id: 'jeans', c: 'denim' } }; o[i.slot] = { id: i.id, c: i.c[0] };
    for (const opt of [{}, { tucked: true, closed: true }]) { const g = Draw.figure(b, o, { ...opt, view }); assert.doesNotMatch(g, /NaN|undefined|Infinity/, i.id + JSON.stringify(b)); assert.notEqual(g, Draw.figure(b, o, opt)); } }
});
test('방향: 입은 아이템은 옆·뒤에서도 보인다 (뒤에서 안경·머리에 가린 귀걸이만 예외)', () => {
  const strip = x => x.replace(/id="\w+"|url\(#\w+\)/g, '');
  for (const i of ITEMS) for (const view of ['right', 'back', 'left']) if (!(['glasses', 'ear'].includes(i.slot) && view === 'back')) assert.notEqual(strip(Draw.figure({}, { [i.slot]: { id: i.id, c: i.c[0] } }, { view })), strip(Draw.figure({}, {}, { view })), i.id + view);
});
test('분류표: 원피스는 미니·미디·롱·점프수트로 나뉘고 남성 옷장에는 없다', () => {
  assert.deepEqual(TREE.f.dress.map(x => x[1]), ['미니 원피스', '미디 원피스', '롱 원피스', '점프수트']);
  for (const i of ITEMS.filter(i => i.slot === 'dress')) assert.equal(place(i, 'm'), null, i.id);
});
test('여성 맞춤: 공용 상의·아우터는 여성 체형에서 품이 줄고, 남성 체형에서는 그대로다', () => {
  const f = measure({ frame: 'f', height: 163 }), m = measure({ frame: 'm', height: 175 }); f.soft = f.fem; m.soft = m.fem;
  for (const id of ['knit', 'sweat', 'shirt', 'bomber', 'hoodie']) { assert.ok(Draw.kit.fit(f, BY[id]).d.e < BY[id].d.e, id); assert.equal(Draw.kit.fit(m, BY[id]), BY[id]); }
  assert.equal(Draw.kit.fit(f, BY.jeans), BY.jeans);
});
test('스타킹·타이츠: 신발·치마와 함께 앞·옆·뒤 모두 그려진다', () => {
  for (const { id, c: [c] } of ITEMS.filter(i => i.slot === 'socks')) for (const s of ITEMS.filter(i => i.slot === 'shoes')) for (const view of ['front', 'right', 'back']) assert.doesNotMatch(Draw.figure({}, { bottom: { id: 'mini', c: 'black' }, shoes: { id: s.id, c: s.c[0] }, socks: { id, c } }, { view }), /NaN|undefined|Infinity/, id + s.id);
});
test('제안: 원피스·점프수트마다 3개가 나오고 남성 옷장에는 여성 전용 소품이 섞이지 않는다', () => {
  for (const i of ITEMS.filter(i => i.slot === 'dress')) assert.equal(E.suggest({ dress: { id: i.id, c: i.c[0] } }, { closet: 'f' }).length, 3, i.id);
  for (let s = 1; s < 12; s++) for (const x of E.suggest({ top: { id: 'shirt', c: 'white' }, bottom: { id: 'slacks', c: 'black' }, bag: { id: 'tote', c: 'black' } }, { seed: s, closet: 'm' })) for (const k in x.outfit) assert.ok(!BY[x.outfit[k].id].fem, x.outfit[k].id);
});
test('옷장 순서: 하의 → 상의 → 아우터 → 양말 → 신발 → 소품, 남성은 「양말」', () => {
  const ks = SLOTS.map(s => s[0]).filter(k => k !== 'dress'); assert.deepEqual(ks.slice(0, 5), ['bottom', 'top', 'outer', 'socks', 'shoes']);
  assert.equal(slotName('socks', 'm'), '양말'); assert.equal(slotName('socks', 'f'), '양말·스타킹');
  assert.ok(TREE.m.socks.some(x => x[1] === '슈트용 양말')); for (const i of ITEMS.filter(i => i.slot === 'socks' && place(i, 'm') !== null)) assert.ok(!i.d.tights && !i.d.mesh, i.id);
});
test('여성 스타킹: 망사만 4종 이상이고 양말·스타킹이 40종 이상이다', () => {
  const f = ITEMS.filter(i => i.slot === 'socks' && place(i, 'f') !== null); assert.ok(f.length >= 40); assert.ok(f.filter(i => i.d.mesh).length >= 4);
});
test('아이 체형: 성인용 아이템은 입혀지지도 제안되지도 않는다', () => {
  const kid = { height: 120, weight: 23 }, g = ITEMS.filter(i => i.grown); assert.ok(g.length > 5); const strip = x => x.replace(/id="\w+"|url\(#\w+\)/g, '');
  for (const i of g) assert.equal(strip(Draw.figure(kid, { [i.slot]: { id: i.id, c: i.c[0] } })), strip(Draw.figure(kid, {})), i.id);
  const o = { top: { id: 'shirt', c: 'white' }, bottom: { id: 'jeans', c: 'denim' } }; for (let s = 1; s < 12; s++) for (const x of E.suggest(o, { seed: s, kid: true, closet: 'f' })) for (const k in x.outfit) assert.ok(!BY[x.outfit[k].id].grown);
});
test('안경/선글라스: 두 갈래로 나뉘고, 안경은 원형·스퀘어·반무테·기타 순서다', () => {
  for (const g of ['m', 'f']) { assert.equal(slotName('glasses', g), '안경/선글라스'); assert.deepEqual(TREE[g].glasses.map(x => x[1]), ['안경', '선글라스']); assert.deepEqual(TREE[g].glasses[0][2].map(x => x[1]), ['원형 프레임', '스퀘어 프레임', '반/무테', '기타 형태']); }
});
test('아우터: 안에 입은 옷은 앞·옆·뒤 모두 아우터 범위로 잘려 그려진다', () => {
  const w = i => ({ id: i.id, c: i.c[0] }), b = { frame: 'f', height: 158, weight: 44 };
  const inner = [{ dress: w(BY.shirtdress) }, { top: w(BY.tee), bottom: w(BY.tulle) }, { top: w(BY.shirt), bottom: w(BY.jeans) }];
  for (const O of ITEMS.filter(i => i.slot === 'outer')) for (const o of inner) for (const view of ['front', 'back', 'right', 'left']) for (const tucked of [false, true]) {
    const s = Draw.figure(b, { outer: w(O), ...o }, { view, tucked }), bare = Draw.figure(b, o, { view, tucked }), count = x => (x.match(/<clipPath id="o\d+"/g) || []).length;
    assert.doesNotMatch(s, /NaN|undefined|Infinity/, O.id + view); assert.ok(count(s) >= count(bare) + (o.dress ? 1 : 2), O.id + ' ' + view + ' ' + Object.keys(o));
  }
});
test('후드티: 후드 없는 아우터를 입으면 앞·옆·뒤 모두 후드가 아우터·배낭 끈보다 위에 그려진다', () => {
  const { tone, kit } = Draw, hoods = ITEMS.filter(i => i.slot === 'top' && i.d.neck === 'hood'), hex = c => COLORS[c][1]; assert.ok(hoods.length >= 3);
  for (const T of hoods) for (const O of ITEMS.filter(i => i.slot === 'outer')) for (const frame of ['m', 'f']) for (const view of ['front', 'right', 'back', 'left']) for (const bag of view === 'front' ? [null] : [null, 'backpack', 'cross']) {
    const oc = O.c[0], tc = T.c.find(c => c !== oc), o = { top: { id: T.id, c: tc }, outer: { id: O.id, c: oc }, bottom: { id: 'jeans', c: BY.jeans.c[0] }, ...(bag ? { bag: { id: bag, c: BY[bag].c[0] } } : {}) };
    assert.equal(kit.hoodOut(o), O.d.col !== 'hood', O.id); if (!kit.hoodOut(o)) continue;
    const s = Draw.figure({ frame, height: 175, weight: 65, hair: 'none' }, o, { view, closed: frame === 'm' }), at = s.lastIndexOf(`fill="${tone(hex(tc), view === 'back' ? .04 : .05)}"`), name = [T.id, O.id, view, bag].join(' ');
    assert.ok(at > 0, name + ' 후드 없음'); assert.ok(at > s.lastIndexOf(`stroke="${kit.lineOf(hex(oc))}"`) || kit.lineOf(hex(oc)) === kit.lineOf(hex(tc)), name + ' 아우터에 가림');
    if (bag === 'backpack' && view === 'back') assert.ok(at > s.lastIndexOf(`fill="${hex(o.bag.c)}"`), name + ' 배낭에 가림');
  }
});
test('울 스타디움 점퍼: 남녀 블루종 칸에 있고 소매가 몸통과 같은 원단이다', () => {
  const w = BY.woolvarsity; for (const g of ['m', 'f']) assert.equal(place(w, g), 'blouson.blouson'); assert.ok(!w.d.slc && BY.varsity.d.slc);
  for (const view of ['front', 'right', 'back', 'left']) { const s = Draw.figure({ frame: 'm', height: 181, weight: 85 }, { outer: { id: 'woolvarsity', c: 'navy' } }, { view }), id = s.match(/<pattern id="(p\d+)"/)[1]; assert.ok(s.split(`url(#${id})`).length > (view === 'front' || view === 'back' ? 3 : 2), view); }
});
test('스타디움 점퍼: 소매 끝 시보리가 앞·옆·뒤와 옷장 그림 모두 몸판 색이다', () => {
  const w = BY.varsity, rib = h => `height="8" fill="${Draw.tone(h, -.07)}"`; // 시보리 골지 무늬의 바탕색
  for (const c of w.c) for (const s of [Draw.thumb(w, c), ...['front', 'right', 'back', 'left'].map(view => Draw.figure({ frame: 'm', height: 181, weight: 85 }, { outer: { id: 'varsity', c } }, { view }))]) { assert.ok(s.includes(rib(COLORS[c][1])), c); assert.ok(!s.includes(rib(w.d.slc)), c); }
});
test('레더 스니커즈: 장식 없이 단순하다(점선 스티치·통기 구멍 없음)', () => {
  const s = Draw.thumb(BY.sneakers, 'white'); assert.doesNotMatch(s, /stroke-dasharray/); assert.ok((s.match(/<circle/g) || []).length === 0);
});
test('워크 자켓: 남녀 모두 자켓 아래 별도 칸에 프렌치·아메리칸 두 형태가 있다', () => {
  for (const g of ['m', 'f']) { assert.equal(TREE[g].outer.find(x => x[0] === 'jacket')[2].find(x => x[0] === 'work')[1], '워크 자켓'); assert.deepEqual(ITEMS.filter(i => place(i, g) === 'jacket.work').map(i => i.id), ['chore', 'uswork']); }
  assert.ok(BY.uswork.d.len < BY.chore.d.len && BY.uswork.d.e > BY.chore.d.e && BY.uswork.d.front === 'zip'); assert.equal(place(BY.n3b, 'm'), 'blouson.ma1');
});
test('가방: 크기가 키에 비례하고, 앞·옆·뒤와 옷장 그림이 모든 체형에서 그려진다', () => {
  const K = Draw.kit, bags = ITEMS.filter(i => i.slot === 'bag'), size = (b, t) => K.bagM(measure(b), t).u, cm = u => 82 * u / 4.15;
  for (const i of bags) { assert.ok(size({ frame: 'm', height: 190, weight: 85 }, i.d.t) > size({ frame: 'f', height: 150, weight: 45 }, i.d.t) * 1.2, i.id); for (const b of BODIES) for (const view of ['front', 'right', 'back', 'left']) assert.doesNotMatch(Draw.figure(b, { bag: { id: i.id, c: i.c[0] } }, { view }), /NaN|undefined|Infinity/, i.id + view); }
  const w = cm(size({ frame: 'm', height: 181, weight: 85 }, 'tote')); assert.ok(w > 32 && w < 42, '토트백 폭 ' + w);
  assert.ok(ITEMS.filter(i => place(i, 'm') === 'mil' && place(i, 'f') === 'mil').length >= 5);
});
test('웹앱 설정: 매니페스트와 화면이 가리키는 아이콘 파일이 실제 크기로 있다', () => {
  const fs = require('node:fs'), path = require('node:path'), R = path.join(__dirname, '..'), M = JSON.parse(fs.readFileSync(path.join(R, 'manifest.webmanifest'), 'utf8')), html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  assert.equal(M.display, 'standalone'); const w = f => fs.readFileSync(path.join(R, f)).readUInt32BE(16);
  for (const i of M.icons) assert.equal(w(i.src), parseInt(i.sizes), i.src);
  assert.match(html, /rel="manifest"/); assert.match(html, /rel="apple-touch-icon" href="icons\/apple-touch-icon.png"/); assert.equal(w('icons/apple-touch-icon.png'), 180); assert.ok(fs.existsSync(path.join(R, 'icons/icon.svg')));
});
const Share = require('../js/share.js'), fs = require('node:fs'), path = require('node:path'), at = f => path.join(__dirname, '..', f);
test('공유 링크: 모든 아이템·색이 그대로 돌아오고, 체형이 들어가지 않으며, 고친 링크는 걸러진다', () => {
  for (const i of ITEMS) for (const c of i.c) { const o = { [i.slot]: { id: i.id, c } }, h = Share.encode(o, true, false); assert.deepEqual(Share.decode(h), { outfit: o, tucked: true, closed: false }, i.id); assert.equal(encodeURI(h), h); }
  const h = Share.encode({ top: { id: 'tee', c: 'white', height: 181 }, bottom: { id: 'jeans', c: 'denim' }, body: { height: 181, weight: 85 } }, false, true);
  assert.equal(h, '#look=jeans.denim_tee.white&z=1'); assert.equal(Share.encode({}), '');
  assert.equal(Share.decode('#look=<img src=x>'), null); assert.equal(Share.decode(''), null); assert.equal(Share.decode('#look=' + 'a'.repeat(700)), null);
  assert.deepEqual(Share.decode('#look=tee.nocolor_constructor.x___proto__.x').outfit, {});
  assert.deepEqual(Object.keys(Share.decode('#look=tee.white_floral.navy').outfit), ['dress']);
});
test('쇼핑 검색: 모든 아이템이 두 쇼핑몰로 연결되고 검색어에 색과 이름이 들어간다', () => {
  for (const i of ITEMS) for (const m of Share.malls({ id: i.id, c: i.c[0] }, 'm', false)) { const u = new URL(m.url), q = u.searchParams.get('keyword') || u.searchParams.get('query'); assert.equal(u.protocol, 'https:'); assert.ok(q.startsWith('남성 ' + COLORS[i.c[0]][0] + ' '), q); assert.doesNotMatch(q, /[+/·()]|undefined/); }
  assert.ok(Share.words({ id: 'tee', c: 'white' }, 'f', true).startsWith('아동 '));
});
test('체형 규칙: 보통 체형은 제안이 그대로고, 고른 체형에 맞는 옷이 더 자주 나오며, 이유는 바뀐 옷만 말한다', () => {
  const o = { top: { id: 'tee', c: 'white' }, bottom: { id: 'jeans', c: 'denim' }, outer: { id: 'cardigan', c: 'navy' }, shoes: { id: 'sneakers', c: 'white' } }, coat = { top: { id: 'turtle', c: 'black' }, bottom: { id: 'slacks', c: 'gray' }, outer: { id: 'coat', c: 'camel' }, shoes: { id: 'derby', c: 'black' } }, body = x => normalize({ frame: 'm', height: 175, weight: 72, ...x });
  const strip = r => r.map(x => x.outfit), run = (b, n = 5) => [o, coat].flatMap(w => Array.from({ length: n }, (_, s) => E.suggest(w, { seed: s + 1, closet: 'm', body: b })).flat());
  assert.deepEqual(strip(run(body({}), 3)), strip(run(undefined, 3))); assert.deepEqual(strip(run(body({ height: 120, weight: 24, belly: 1 }), 3)), strip(run(undefined, 3)));
  const good = (rs, b) => rs.reduce((n, x) => n + E.bodyHits(x.outfit, b).reduce((a, h) => a + h.s, 0), 0), plain = run(undefined);
  for (const x of [{ height: 160 }, { leg: 1 }, { belly: 1 }, { hip: 1 }, { shoulder: 1 }, { shoulder: -1 }]) { const b = body(x), r = run(b); assert.equal(r.length, 30); assert.ok(good(r, b) > good(plain, b), JSON.stringify(x));
    for (const s of r) if (s.tip) assert.ok(E.bodyHits(s.outfit, b).some(h => h.tip === s.tip && h.ks.some(k => s.changed.includes(k)))); assert.ok(r.some(s => s.tip), JSON.stringify(x)); }
});
test('오프라인·미리보기: 화면이 쓰는 파일이 모두 저장 목록에 있고 실제로 있다', () => {
  const html = fs.readFileSync(at('index.html'), 'utf8'), sw = fs.readFileSync(at('sw.js'), 'utf8'), files = eval(sw.match(/FILES = (\[[^\]]+\])/)[1]);
  for (const [, f] of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+|[\w-]+\.(?:html|webmanifest))"/g)) assert.ok(files.includes(f), f);
  for (const f of files) assert.ok(fs.existsSync(at(f)), f);
  const og = html.match(/og:image" content="https:\/\/[^"]*?\/codi-curation\/([^"]+)"/)[1], png = fs.readFileSync(at(og)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
