(function () {
  const { COLORS, SLOTS, slotName, TREE, ITEMS, BY, place, fits } = Items, $ = id => document.getElementById(id);
  const small = matchMedia('(max-width:760px)');
  const KEY = 'codi-curation-v1', CARD_VB = '50 40 300 850';
  const HAIRS = [['short', '숏컷'], ['bob', '단발'], ['long', '긴머리'], ['tied', '묶음'], ['curly', '곱슬'], ['none', '없음']];
  const PRESETS = [
    ['여성', { frame: 'f', height: 163, weight: 55, hair: 'bob', hairColor: '#2a2422', skirts: true }],
    ['남성', { frame: 'm', height: 175, weight: 72, hair: 'short', hairColor: '#2a2422', skirts: false }],
    ['여자아이', { frame: 'f', height: 120, weight: 23, hair: 'tied', hairColor: '#2a2422', skirts: true }],
    ['남자아이', { frame: 'm', height: 122, weight: 24, hair: 'short', hairColor: '#2a2422', skirts: false }],
    ['여성 시니어', { frame: 'f', height: 155, weight: 57, hair: 'curly', hairColor: '#b7b3ac', skirts: true }],
    ['남성 시니어', { frame: 'm', height: 167, weight: 67, hair: 'short', hairColor: '#b7b3ac', skirts: false }]];
  // 고른 유형(성별·나이대). 예전 저장값에는 없으므로 체형에서 짐작한다
  const whoOf = b => PRESETS[b.who] && PRESETS[b.who][1].frame === b.frame ? +b.who : (b.height < 140 ? 2 : b.hairColor === '#b7b3ac' ? 4 : 0) + (b.frame === 'm' ? 1 : 0);
  const SEGS = [['frame', '골격', [['f', '여성형'], ['m', '남성형']]], ['shoulder', '어깨', [[-1, '좁은 편'], [0, '보통'], [1, '넓은 편']]],
    ['belly', '허리·배', [[-1, '날씬'], [0, '보통'], [1, '통통']]], ['hip', '골반', [[-1, '좁은 편'], [0, '보통'], [1, '넓은 편']]],
    ['leg', '다리', [[-1, '짧은 편'], [0, '보통'], [1, '긴 편']]],
    ['skin', '피부색', ['#f6d5bd', '#e9b995', '#cf9468', '#9a6440', '#5f3b28'].map((c, i) => [c, '피부색 ' + (i + 1), 1])], ['hair', '머리', HAIRS],
    ['hairColor', '머리색', [['#2a2422', '검정', 1], ['#5b3a28', '갈색', 1], ['#a8713f', '밝은 갈색', 1], ['#b7b3ac', '은발', 1]]]];
  const VIEWS = [['front', '앞면'], ['right', '오른쪽'], ['back', '뒷면'], ['left', '왼쪽']];
  const START = { top: { id: 'knit', c: 'ivory' }, bottom: { id: 'jeans', c: 'denim' }, shoes: { id: 'sneakers', c: 'white' } };

  // 저장값은 신뢰하지 않는다: 없는 아이템·색은 버린다
  function cleanOutfit(o) {
    const r = {}; for (const w of Object.values(o || {})) { const i = w && Object.hasOwn(BY, w.id) && BY[w.id]; if (i && i.c.includes(w.c)) r[i.slot] = { id: w.id, c: w.c }; } // 자리는 아이템 기준(분류가 바뀌어도 저장한 코디가 유지된다)
    if (r.dress) { delete r.top; delete r.bottom; } return r;
  }
  function cleanBody(b) {
    const r = Body.normalize(b); for (const k of ['skin', 'hairColor']) if (!/^#[0-9a-f]{6}$/i.test(r[k])) r[k] = Body.DEFAULT[k];
    if (!HAIRS.some(h => h[0] === r.hair)) r.hair = 'bob'; if (r.hairColor === '#33261f') r.hairColor = '#2a2422'; /* 예전 기본색 → 검정 */ r.skirts = r.skirts !== false; r.who = whoOf(r); return r;
  }
  function load() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 저장소를 못 쓰면 기본값 */ }
    s = s || {};
    return { body: cleanBody(s.body), outfit: s.outfit ? cleanOutfit(s.outfit) : START, tucked: !!s.tucked, closed: !!s.closed, closet: ['m', 'f'].includes(s.closet) ? s.closet : cleanBody(s.body).frame, looks: (Array.isArray(s.looks) ? s.looks : []).map(l => ({ outfit: cleanOutfit(l.outfit), tucked: !!l.tucked, closed: !!l.closed })), set: !!s.set };
  }
  const st = load(); let tab = 'bottom', sub = '', leaf = '', seed = 1, ideas = [], undo = [], draft, view = 'front';
  const has = (i, g = st.closet) => place(i, g) !== null && fits(i, st.body);
  const dropGrown = () => { const o = Object.assign({}, st.outfit); for (const k in o) if (!fits(BY[o[k].id], st.body)) delete o[k]; st.outfit = o; };
  dropGrown();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } }
  let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

  function change(outfit, tucked = st.tucked) { undo.push({ outfit: st.outfit, tucked: st.tucked }); if (undo.length > 50) undo.shift(); st.outfit = outfit; st.tucked = tucked; hideIdeas(); render(); }
  function hideIdeas() { $('ideas').hidden = true; ideas = []; }
  function wear(id, c) {
    const i = BY[id], o = Object.assign({}, st.outfit), cur = o[i.slot];
    if (cur && cur.id === id && (!c || c === cur.c)) delete o[i.slot];
    else { if ((i.slot === 'glasses' || i.slot === 'ear') && view === 'back') view = 'front'; /* 뒤에서는 안 보인다 */ o[i.slot] = { id, c: c || i.c[0] }; if (i.slot === 'dress') { delete o.top; delete o.bottom; } if (i.slot === 'top' || i.slot === 'bottom') delete o.dress; }
    change(o);
  }

  function renderTabs() { $('closets').innerHTML = [['m', '남성 옷장'], ['f', '여성 옷장']].map(([k, n]) => `<button type="button" id="closet-${k}" data-closet="${k}" aria-pressed="${k === st.closet}">${n}</button>`).join('');
    $('tabs').innerHTML = SLOTS.filter(([k]) => ITEMS.some(i => i.slot === k && has(i))).map(([k]) => `<button type="button" id="tab-${k}" data-tab="${k}" aria-pressed="${k === tab}">${slotName(k, st.closet)}${st.outfit[k] ? '<i></i>' : ''}</button>`).join(''); }
  const pics = {}; const pic = (i, c) => pics[st.closet + i.id + c] || (pics[st.closet + i.id + c] = Draw.thumb(i, c, st.closet)); // 옷장 그림은 한 번만 그린다
  function card(i) { const w = st.outfit[tab], on = w && w.id === i.id, c = on ? w.c : i.c[0];
    return `<div class="item${on ? ' on' : ''}"><button type="button" class="pic" id="i-${i.id}" data-id="${i.id}" aria-pressed="${!!on}" aria-label="${i.name} ${on ? '벗기' : '입기'}">${pic(i, c)}</button><b>${i.name}</b><div class="sw">${i.c.map(k => `<button type="button" id="c-${i.id}-${k}" data-id="${i.id}" data-c="${k}" title="${COLORS[k][0]}" aria-label="${i.name} ${COLORS[k][0]}" aria-pressed="${!!(on && k === c)}"><span style="background:${COLORS[k][1]}"></span></button>`).join('')}</div></div>`; }
  function toTop() { $('grid').scrollTop = 0; document.querySelector('.closet').scrollTop = 0; }
  const chips = (name, list, cur) => list.map(([k, n]) => `<button type="button" id="${name}-${k}" data-${name}="${k}" aria-pressed="${k === cur}">${n}</button>`).join('');
  function renderGrid() {
    const g = st.closet, tree = TREE[g][tab], node = tree && tree.find(t => t[0] === sub), kids = node && node[2];
    $('subs').hidden = !tree; if (tree) $('subs').innerHTML = chips('sub', [['', '전체'], ...tree], sub);
    $('leaves').hidden = !kids; if (kids) $('leaves').innerHTML = chips('leaf', [['', '전체'], ...kids], leaf);
    const at = i => place(i, g), list = ITEMS.filter(i => i.slot === tab && has(i)), order = tree ? tree.flatMap(([k, , c]) => c ? c.map(x => k + '.' + x[0]) : [k]) : [];
    if (tree) list.sort((a, b) => order.indexOf(at(a)) - order.indexOf(at(b)));
    const pick = p => list.filter(i => at(i) === p || at(i).startsWith(p + '.'));
    // 전체를 볼 때는 바로 아래 단계 이름으로 묶어서 보여준다
    const secs = (!tree ? [['', list]] : !sub ? tree.map(t => [t[1], pick(t[0])]) : !kids ? [['', pick(sub)]] : leaf ? [['', pick(sub + '.' + leaf)]] : kids.map(k => [k[1], pick(sub + '.' + k[0])])).filter(x => x[1].length);
    $('grid').innerHTML = secs.map(([n, l]) => (n ? `<h3>${n}</h3>` : '') + l.map(card).join('')).join('');
  }
  function render() {
    const f = document.activeElement && document.activeElement.id, o = st.outfit, b = st.body;
    // 휴대폰에서는 머리 위 빈 공간을 줄여 전신상을 크게 보여준다
    const top = small.matches ? Math.max(14, Math.round(Body.measure(b).topY - 48)) : 14;
    $('figure').innerHTML = Draw.figure(b, o, { ruler: true, vb: `-40 ${top} 480 ${894 - top}`, tucked: st.tucked, closed: st.closed, view });
    $('views').innerHTML = VIEWS.map(([k, n]) => `<button type="button" id="view-${k}" data-view="${k}" aria-pressed="${k === view}">${n}</button>`).join('');
    $('open-body').textContent = `${b.height}cm · ${b.weight}kg 체형 바꾸기`;
    renderTabs(); renderGrid();
    const ks = SLOTS.filter(([k]) => o[k]);
    $('worn').innerHTML = ks.length ? ks.map(([k]) => `<button type="button" data-off="${k}" aria-label="${Engine.title(o[k])} 벗기"><span style="background:${COLORS[o[k].c][1]}"></span>${BY[o[k].id].name} ×</button>`).join('') : '<p>옷장에서 아이템을 눌러 입혀보세요.</p>';
    $('undo').disabled = !undo.length; $('clear').disabled = $('save').disabled = $('share').disabled = !ks.length;
    $('tuck').disabled = !(o.top && o.bottom); $('tuck').setAttribute('aria-pressed', st.tucked);
    $('close').disabled = !(o.outer && (o.top || o.dress)) || !!BY[o.outer.id].d.pull; $('close').setAttribute('aria-pressed', st.closed);
    $('looks-wrap').hidden = !st.looks.length;
    $('looks').innerHTML = st.looks.map((l, i) => `<div class="look"><button type="button" class="wear" data-look="${i}" aria-label="저장한 코디 ${i + 1} 입기">${Draw.figure(b, l.outfit, { tucked: l.tucked, closed: l.closed, vb: CARD_VB })}</button><button type="button" class="del" data-del="${i}">삭제</button></div>`).join('');
    persist(); if (f && $(f)) $(f).focus({ preventScroll: true });
  }
  function renderIdeas() {
    const fig = o => `<div class="fig">${Draw.figure(st.body, o, { tucked: st.tucked, closed: st.closed, vb: CARD_VB })}</div>`;
    ideas = Engine.suggest(st.outfit, { seed, skirts: st.body.skirts, closet: st.closet, kid: st.body.height < 140, body: st.body });
    $('cards').innerHTML = `<article class="card">${fig(st.outfit)}<h3>지금 코디</h3><ul>${SLOTS.filter(([k]) => st.outfit[k]).map(([k]) => `<li>${Engine.title(st.outfit[k])}</li>`).join('')}</ul><button type="button" class="shop" data-shop="-1">이 코디 쇼핑하기</button></article>`
      + ideas.map((x, i) => `<article class="card"><button type="button" class="try" data-idea="${i}" aria-label="${x.label} 코디 입어보기">${fig(x.outfit)}<span>눌러서 입어보기</span></button><h3>${x.label}</h3><p>${x.why}</p>${x.tip ? `<p class="tip">${x.tip}</p>` : ''}<ul>${x.swaps.map(s => `<li>${s}</li>`).join('')}</ul><button type="button" class="shop" data-shop="${i}">이 코디 쇼핑하기</button></article>`).join('');
  }

  // 체형 입력창
  function renderSegs() { $('segs').innerHTML = SEGS.map(([k, n, os]) => `<div class="segrow"><span>${n}</span><div class="seg" role="group" aria-label="${n}">${os.map(([v, l, dot]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(draft[k]) === String(v)}" ${dot ? `class="dot" style="--c:${v};background:${v}" aria-label="${l}"` : ''}>${dot ? '' : l}</button>`).join('')}</div></div>`).join(''); }
  function fillForm() { $('height').value = draft.height; $('weight').value = draft.weight; $('skirts').checked = draft.skirts; renderPresets(); renderSegs(); }
  function openBody() { draft = Object.assign({}, st.body); fillForm(); $('body-dialog').showModal(); $('presets').querySelector('[aria-pressed=true]').focus(); }
  function renderPresets() { $('presets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${i === draft.who}">${p[0]}</button>`).join(''); }
  $('presets').onclick = e => { const b = e.target.closest('button'); if (b) { Object.assign(draft, { shoulder: 0, belly: 0, hip: 0, leg: 0 }, PRESETS[b.dataset.p][1], { who: +b.dataset.p }); fillForm(); $('presets').querySelector('[aria-pressed=true]').focus(); } };
  $('segs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; draft[k] = ['shoulder', 'belly', 'hip', 'leg'].includes(k) ? +v : v; if (k === 'frame') { draft.who = draft.who - draft.who % 2 + (v === 'm' ? 1 : 0); renderPresets(); } renderSegs(); const q = [...$('segs').querySelectorAll('button')].find(x => x.dataset.k === k && x.dataset.v === v); if (q) q.focus(); };
  $('body-form').onsubmit = () => { const was = st.body.frame, first = !st.set; st.body = cleanBody(Object.assign(draft, { height: +$('height').value, weight: +$('weight').value, skirts: $('skirts').checked })); st.set = true; dropGrown(); if (first || was !== st.body.frame) setCloset(st.body.frame); hideIdeas(); render(); };
  $('body-dialog').onclick = e => { if (e.target === $('body-dialog')) $('body-dialog').close(); };
  $('open-body').onclick = openBody;

  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; sub = leaf = ''; renderTabs(); renderGrid(); toTop(); $('tab-' + tab).focus({ preventScroll: true }); } };
  $('subs').onclick = e => { const b = e.target.closest('button'); if (b) { sub = b.dataset.sub; leaf = ''; renderGrid(); toTop(); $('sub-' + sub).focus({ preventScroll: true }); } };
  $('leaves').onclick = e => { const b = e.target.closest('button'); if (b) { leaf = b.dataset.leaf; renderGrid(); toTop(); $('leaf-' + leaf).focus({ preventScroll: true }); } };
  function setCloset(g) { if (g === st.closet) return; st.closet = g; sub = leaf = ''; if (g === 'm' && !ITEMS.some(i => i.slot === tab && place(i, 'm') !== null)) tab = 'bottom'; hideIdeas(); }
  $('closets').onclick = e => { const b = e.target.closest('button'); if (b) { setCloset(b.dataset.closet); render(); toTop(); } };
  $('grid').onclick = e => { const b = e.target.closest('button'); if (b) wear(b.dataset.id, b.dataset.c); };
  $('worn').onclick = e => { const b = e.target.closest('button'); if (b) { const o = Object.assign({}, st.outfit); delete o[b.dataset.off]; change(o); } };
  $('views').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.view; render(); } };
  // 전신상을 좌우로 끌면 끈 방향으로 90도씩 돈다
  let dragX = null;
  $('figure').onpointerdown = e => { if (e.button) return; dragX = e.clientX; $('figure').setPointerCapture(e.pointerId); };
  $('figure').onpointermove = e => { if (dragX === null || Math.abs(e.clientX - dragX) < 60) return; const i = VIEWS.findIndex(v => v[0] === view); view = VIEWS[(i + (e.clientX > dragX ? 1 : 3)) % 4][0]; dragX = e.clientX; render(); };
  $('figure').onpointerup = $('figure').onpointercancel = () => { dragX = null; };
  $('undo').onclick = () => { const u = undo.pop(); if (u) { st.outfit = u.outfit; st.tucked = u.tucked; hideIdeas(); render(); } };
  $('clear').onclick = () => change({});
  $('close').onclick = () => { st.closed = !st.closed; if (view === 'back') view = 'front'; hideIdeas(); render(); };
  $('tuck').onclick = () => change(st.outfit, !st.tucked);
  $('save').onclick = () => { st.looks.unshift({ outfit: st.outfit, tucked: st.tucked, closed: st.closed }); st.looks = st.looks.slice(0, 30); render(); toast(persist() ? '저장했어요. 화면 아래에서 볼 수 있어요.' : '이 브라우저에서는 저장할 수 없어요.'); };
  $('looks').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.del) { st.looks.splice(+b.dataset.del, 1); render(); } else { const l = st.looks[b.dataset.look]; st.closed = l.closed; change(l.outfit, l.tucked); dropGrown(); render(); scrollTo({ top: 0, behavior: 'smooth' }); } };
  $('finish').onclick = () => {
    if (!Engine.isReady(st.outfit)) return toast('상의와 하의, 또는 원피스를 먼저 골라주세요.');
    seed = 1; renderIdeas(); $('ideas').hidden = false; $('ideas').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('ideas').focus({ preventScroll: true });
  };
  $('again').onclick = () => { seed++; renderIdeas(); };
  // 쇼핑하기: 아이템마다 쇼핑몰의 일반 검색 결과로 연결한다(제휴 링크 아님)
  function openShop(o) {
    const ks = SLOTS.filter(([k]) => o[k]);
    $('shop-list').innerHTML = ks.map(([k]) => `<li>${Draw.thumb(BY[o[k].id], o[k].c, st.closet)}<div><small>${slotName(k, st.closet)}</small><strong>${Engine.title(o[k])}</strong></div><div class="go">${Share.malls(o[k], st.closet, st.body.height < 140).map(m => `<a href="${m.url}" target="_blank" rel="noopener noreferrer" aria-label="${Engine.title(o[k])} ${m.name}에서 찾기">${m.name}</a>`).join('')}</div></li>`).join('');
    $('shop-dialog').showModal(); $('shop-dialog').scrollTop = 0;
  }
  $('shop-dialog').onclick = e => { if (e.target === $('shop-dialog')) $('shop-dialog').close(); };
  $('cards').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.shop) return openShop(+b.dataset.shop < 0 ? st.outfit : ideas[b.dataset.shop].outfit); if (b) { change(ideas[b.dataset.idea].outfit); scrollTo({ top: 0, behavior: 'smooth' }); } };
  $('png').onclick = () => {
    const svg = Draw.figure(st.body, st.outfit, { tucked: st.tucked, closed: st.closed, view, attrs: 'width="960" height="1760"' }), img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = 960; c.height = 1760; const x = c.getContext('2d'); x.fillStyle = '#f3cd5a'; x.fillRect(0, 0, 960, 1760); x.drawImage(img, 0, 0, 960, 1760);
      c.toBlob(b => { if (!b) return toast('이미지를 만들지 못했어요.'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `코디_${VIEWS.find(v => v[0] === view)[1]}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); };
    img.onerror = () => toast('이미지를 만들지 못했어요.');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  // 공유: 링크에는 옷만 담는다
  const link = () => location.href.split('#')[0] + Share.encode(st.outfit, st.tucked, st.closed);
  const copy = () => { const no = () => prompt('아래 링크를 복사해 주세요.', link()); if (!navigator.clipboard) return no(); navigator.clipboard.writeText(link()).then(() => { $('share-dialog').close(); toast('링크를 복사했어요.'); }, no); };
  $('share').onclick = () => { $('share-go').hidden = !navigator.share; $('share-dialog').showModal(); };
  $('share-go').onclick = () => navigator.share({ title: '코디 큐레이션', text: '내가 고른 코디예요. 내 체형에 입혀보세요.', url: link() }).then(() => $('share-dialog').close(), e => { if (e.name !== 'AbortError') copy(); });
  $('share-copy').onclick = copy; $('share-close').onclick = () => $('share-dialog').close();
  $('share-dialog').onclick = e => { if (e.target === $('share-dialog')) $('share-dialog').close(); };
  function openLink() { // 공유받은 링크: 입던 코디는 되돌리기로 돌아갈 수 있게 남긴다
    const s = Share.decode(location.hash); if (!s) return; history.replaceState(null, '', location.pathname + location.search);
    for (const k in s.outfit) if (!fits(BY[s.outfit[k].id], st.body)) delete s.outfit[k];
    if (!Object.keys(s.outfit).length) return toast('이 링크의 코디를 불러오지 못했어요.');
    st.closed = s.closed; change(s.outfit, s.tucked); toast('공유받은 코디를 입혔어요.');
  }
  addEventListener('hashchange', openLink);
  $('wipe').onclick = () => {
    if (!confirm('체형과 저장한 코디를 이 기기에서 모두 지울까요? 되살릴 수 없어요.')) return;
    try { localStorage.removeItem(KEY); } catch (e) { return toast('이 브라우저에서는 지울 수 없어요.'); }
    location.reload();
  };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* 오프라인 기능만 빠진다 */ });
  small.addEventListener('change', render);
  render(); openLink(); if (!st.set) openBody();
})();
