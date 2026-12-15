/* MoveBeat - punteggio come in Just Dance.
   - Massimo di ogni canzone: 13.333 punti (qualunque durata).
   - Stelle: 2000, 4000, 6000, 8000, 10000; SUPERSTAR da 11000; MEGASTAR da 12000.
   - Ogni mossa vale una parte dei 13.333; il giudizio ne da' una percentuale secondo la precisione (0-100):
       X 0% | OK 15-30% | BENE 40-65% | SUPER 70-85% | PERFETTO 85-100% | mossa d'ORO 300-500% (X d'oro se sbagliata) */
(function (root) {
  const MAX = 13333, STAR_AT = [2000, 4000, 6000, 8000, 10000], SUPERSTAR = 11000, MEGASTAR = 12000;
  const WIN = 0.22, FULL_MS = 60, PEN = 0.35; // finestra (s), tolleranza piena (ms), costo di un colpo a vuoto (x valore mossa)
  const GOLD_MAX_W = 5; // l'oro al massimo vale 5 mosse normali
  const BANDS = [ // da precisione a (giudizio, % del valore)
    { key: 'X', from: 0, to: 12, p0: 0, p1: 0 },
    { key: 'OK', from: 12, to: 35, p0: 15, p1: 30 },
    { key: 'BENE', from: 35, to: 65, p0: 40, p1: 65 },
    { key: 'SUPER', from: 65, to: 85, p0: 70, p1: 85 },
    { key: 'PERFETTO', from: 85, to: 100.0001, p0: 85, p1: 100 },
  ];
  function judge(acc) {
    acc = Math.max(0, Math.min(100, acc)); if (acc >= 100) return { key: 'PERFETTO', pct: 100 };
    for (const b of BANDS) if (acc < b.to) return { key: b.key, pct: b.p0 + (b.p1 - b.p0) * (acc - b.from) / (b.to - b.from) };
    return { key: 'PERFETTO', pct: 100 };
  }
  // precisione di tempo 0-100: piena entro 60 ms, zero a 220 ms
  function timing(dtSec) { return Math.max(0, Math.min(100, 100 - (dtSec * 1000 - FULL_MS) / (WIN * 1000 - FULL_MS) * 100)); }
  function starsFor(score) {
    let n = 0; for (let i = 0; i < 5; i++) if (score >= STAR_AT[i]) n = i + 1;
    if (score >= MEGASTAR) return { stars: 5, tier: 'mega', label: 'MEGASTAR', n: 7 };
    if (score >= SUPERSTAR) return { stars: 5, tier: 'super', label: 'SUPERSTAR', n: 6 };
    return { stars: n, tier: n ? 'star' : 'none', label: n ? n + (n === 1 ? ' stella' : ' stelle') : 'Nessuna stella', n };
  }
  // valore di una mossa normale: 13.333 diviso tra le mosse (l'oro pesa come 5 mosse al massimo)
  function baseValue(moves) { let n = 0, g = 0; for (const m of moves) m.g ? g++ : n++; return MAX / Math.max(1, n + GOLD_MAX_W * g); }
  // punti di una mossa data la precisione (0-100)
  function points(base, gold, acc) {
    const j = judge(acc);
    if (gold) return { key: j.key === 'X' ? 'X' : 'ORO', gold: true, miss: j.key === 'X', pts: j.key === 'X' ? 0 : base * (3 + 2 * Math.max(0, Math.min(100, acc)) / 100), judge: j.key };
    return { key: j.key, gold: false, miss: j.key === 'X', pts: base * j.pct / 100, judge: j.key };
  }
  function createRun(moves) {
    const base = baseValue(moves); let total = 0, pen = 0; const log = [];
    return {
      base, get score() { return Math.max(0, Math.min(MAX, Math.round(total - pen))); },
      penalize() { pen += PEN * base; },
      add(i, acc) { const r = points(base, !!moves[i].g, acc); total += r.pts; log.push(Object.assign({ i }, r)); return r; },
      stars() { return starsFor(this.score); }, log,
    };
  }
  function difficulty(moves, duration) { const per = moves.length / Math.max(10, duration) * 60; return per < 30 ? 1 : per < 45 ? 2 : per < 60 ? 3 : per < 80 ? 4 : 5; }
  const api = { WIN, PEN, timing, MAX, STAR_AT, SUPERSTAR, MEGASTAR, judge, starsFor, baseValue, points, createRun, difficulty, BANDS };
  if (typeof module !== 'undefined') module.exports = api; else root.MoveScore = api;
})(typeof window !== 'undefined' ? window : this);
