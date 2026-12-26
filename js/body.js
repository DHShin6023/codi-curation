// 체형 수치 → 그림 좌표. 몸과 옷이 같은 좌표를 쓰기 때문에 체형이 바뀌면 옷도 함께 맞춰진다.
(function (root) {
  const CX = 200, GROUND = 872, PX = 4.15; // 1cm = 4.15px
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const DEFAULT = { frame: 'f', height: 163, weight: 55, shoulder: 0, belly: 0, hip: 0, leg: 0,
                    skin: '#e9b995', hair: 'bob', hairColor: '#2a2422', skirts: true };
  const LIMITS = { height: [95, 200], weight: [12, 150] };

  function normalize(b) {
    const o = Object.assign({}, DEFAULT, b);
    for (const k of ['height', 'weight']) {
      const n = Number(o[k]);
      o[k] = Number.isFinite(n) && n > 0 ? clamp(n, ...LIMITS[k]) : DEFAULT[k];
    }
    for (const k of ['shoulder', 'belly', 'hip', 'leg']) o[k] = clamp(Number(o[k]) || 0, -1, 1);
    if (!['f', 'm'].includes(o.frame)) o.frame = 'f';
    return o;
  }

  function measure(input) {
    const b = normalize(input), male = b.frame === 'm';
    const h = b.height * PX;
    const head = lerp(19.6, 22.6, clamp((b.height - 100) / 70, 0, 1.15)) * PX;
    const R = h - head;
    const adult = clamp((b.height - 105) / 45, 0, 1);
    const bmi = b.weight / (b.height / 100) ** 2;
    const f = clamp((bmi - lerp(15.8, 21.5, adult)) / 21, -0.28, 0.95);
    const pick = (fv, mv) => lerp((fv + mv) / 2, male ? mv : fv, adult);
    const legK = 1 + b.leg * 0.035;
    const Y = v => GROUND - v;

    const m = { b, h, head, CX, GROUND, u: h / 700, f, fem: male ? 0 : adult };
    m.topY = Y(h); m.chinY = Y(R);
    m.headCy = Y(R + head / 2); m.headS = head / 100;
    m.neckY = Y(R * 0.962); m.shY = Y(R * 0.94); m.armY = Y(R * 0.838);
    m.waistY = Y(R * 0.71 * legK); m.hipY = Y(R * 0.595 * legK);
    m.crotchY = Y(R * 0.535 * legK); m.kneeY = Y(R * 0.3 * legK); m.ankleY = Y(h * 0.047);

    m.nk = h * pick(0.031, 0.038) * (1 + f * 0.25);
    m.sh = h * pick(0.108, 0.128) * (1 + f * 0.16) * (1 + b.shoulder * 0.09);
    m.chest = h * pick(0.086, 0.097) * (1 + f * 0.48) * (1 + b.shoulder * 0.03);
    m.waist = h * pick(0.067, 0.083) * (1 + f * 0.85) * (1 + b.belly * 0.13);
    m.hip = h * pick(0.1, 0.092) * (1 + f * 0.55) * (1 + b.hip * 0.1);
    m.hip = Math.max(m.hip, m.waist * 0.94);
    m.arm = h * pick(0.0215, 0.025) * (1 + f * 0.5);

    // 다리 중심선과 반폭
    m.legX = { hip: m.hip * 0.52, knee: m.hip * 0.52 + h * 0.003, ankle: m.hip * 0.47 + h * 0.006 };
    m.legW = { thigh: m.hip * 0.48, knee: h * 0.032 * (1 + f * 0.45), calf: h * 0.033 * (1 + f * 0.45), ankle: h * 0.0165 * (1 + f * 0.2) };

    // 팔: 어깨 → 팔꿈치 → 손목. 골반이 넓으면 팔이 바깥으로 비켜난다.
    const ex = Math.max(m.sh + h * 0.012, m.waist + m.arm * 0.6 + h * 0.008);
    const wx = Math.max(m.sh + h * 0.03, m.hip + h * 0.022);
    m.armPts = [[m.sh - m.arm * 0.95, m.shY + m.arm * 0.95], [ex, lerp(m.armY, m.waistY, 0.92)], [wx, m.hipY + h * 0.012]];

    // y에서의 몸통 반폭
    const stops = [[m.armY, m.chest], [m.waistY, m.waist], [m.hipY, m.hip]];
    m.wAt = y => {
      if (y <= stops[0][0]) return stops[0][1];
      for (let i = 0; i < 2; i++) {
        const [y0, w0] = stops[i], [y1, w1] = stops[i + 1];
        if (y <= y1) { const t = (y - y0) / (y1 - y0); return lerp(w0, w1, (1 - Math.cos(t * Math.PI)) / 2); }
      }
      return m.hip;
    };
    // y에서의 다리 [중심, 반폭]
    m.legAt = y => {
      const calfY = lerp(m.kneeY, m.ankleY, 0.3);
      const s = [[m.crotchY, m.legX.hip, m.legW.thigh], [m.kneeY, m.legX.knee, m.legW.knee],
                 [calfY, lerp(m.legX.knee, m.legX.ankle, 0.3), m.legW.calf], [m.ankleY, m.legX.ankle, m.legW.ankle]];
      if (y <= s[0][0]) return [s[0][1], s[0][2]];
      for (let i = 0; i < 3; i++) if (y <= s[i + 1][0]) {
        const t = (y - s[i][0]) / (s[i + 1][0] - s[i][0]);
        return [lerp(s[i][1], s[i + 1][1], t), lerp(s[i][2], s[i + 1][2], t)];
      }
      return [s[3][1], s[3][2]];
    };
    return m;
  }

  const api = { measure, normalize, DEFAULT, LIMITS, clamp, lerp };
  if (typeof module !== 'undefined') module.exports = api; else root.Body = api;
})(typeof window !== 'undefined' ? window : globalThis);
