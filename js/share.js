// 코디 공유 링크와 쇼핑몰 검색 주소. 체형(키·몸무게)은 어디에도 넣지 않는다.
(function (root) {
  const node = typeof module !== 'undefined';
  const { COLORS, SLOTS, BY } = node ? require('./items.js') : root.Items;
  // 코디 → '#look=hoodie.gray_jeans.denim&t=1'. # 뒤쪽은 서버로 전송되지 않는다
  function encode(o, tucked, closed) {
    const ids = SLOTS.map(s => s[0]).filter(k => o[k]).map(k => o[k].id + '.' + o[k].c);
    return ids.length ? '#look=' + ids.join('_') + (tucked ? '&t=1' : '') + (closed ? '&z=1' : '') : '';
  }
  // 링크는 누구나 고칠 수 있으므로 목록에 있는 아이템과 색만 받는다. 코디 링크가 아니면 null
  function decode(hash) {
    const m = /^#look=([\w.-]{1,600})((?:&[tz]=1)*)$/.exec(hash || ''); if (!m) return null;
    const outfit = {};
    for (const p of m[1].split('_')) { const [id, c] = p.split('.'), i = Object.hasOwn(BY, id) && BY[id]; if (i && i.c.includes(c)) outfit[i.slot] = { id, c }; }
    if (outfit.dress) { delete outfit.top; delete outfit.bottom; }
    return { outfit, tucked: m[2].includes('t'), closed: m[2].includes('z') };
  }
  const MALLS = [['무신사', 'https://www.musinsa.com/search/goods?keyword='], ['네이버', 'https://m.search.naver.com/search.naver?query=']];
  const words = (w, closet, kid) => [kid ? '아동' : closet === 'm' ? '남성' : '여성', COLORS[w.c][0], BY[w.id].name].join(' ').replace(/[+/·()]/g, ' ').replace(/\s+/g, ' ');
  const malls = (w, closet, kid) => MALLS.map(([name, url]) => ({ name, url: url + encodeURIComponent(words(w, closet, kid)) }));
  const api = { encode, decode, words, malls };
  if (node) module.exports = api; else root.Share = api;
})(typeof window !== 'undefined' ? window : globalThis);
