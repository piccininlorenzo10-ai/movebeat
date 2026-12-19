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
      penalize(mult) { pen += PEN * Math.max(base, MAX / 28) * (mult || 1); }, // nei balli fitti il valore di una mossa e' piccolo: la penale non scende sotto quella di un ballo da 28 mosse
      add(i, acc) { const r = points(base, !!moves[i].g, acc); total += r.pts; log.push(Object.assign({ i }, r)); return r; },
      stars() { return starsFor(this.score); }, log,
    };
  }
  // difficolta' proposta (1 Facile, 2 Medio, 3 Difficile, 4 Estremo): quante mosse al secondo, quante sono attaccate e,
  // se ci sono le pose, quanto si muove il ballerino (velocita' media di mani e piedi in altezze del corpo al secondo)
  const LEVELS = ['', 'Facile', 'Medio', 'Difficile', 'Estremo'];
  function energyOf(poses) {
    if (!poses || !poses.frames || poses.frames.length < 4) return null;
    const F = poses.frames, asp = (poses.w || 16) / (poses.h || 9); let sum = 0, n = 0;
    for (let i = 1; i < F.length; i++) { const dt = F[i].t - F[i - 1].t; if (dt <= 0 || dt > 0.3 || !F[i].p || !F[i - 1].p) continue;
      for (const j of [15, 16, 27, 28]) { const a = F[i].p[j], b = F[i - 1].p[j]; if (!a || !b || a[2] < 0.3 || b[2] < 0.3) continue; sum += Math.hypot((a[0] - b[0]) * asp, a[1] - b[1]) / dt; n++; } }
    return n ? sum / n : null;
  }
  function difficultyInfo(moves, duration, poses) {
    const d = Math.max(10, duration || 10), per = moves.length / d, srt = moves.map((m) => m.t).sort((a, b) => a - b); let fast = 0;
    for (let i = 1; i < srt.length; i++) if (srt[i] - srt[i - 1] < 0.4) fast++;
    const fr = moves.length > 1 ? fast / (moves.length - 1) : 0, en = energyOf(poses);
    const score = per * 1.0 + fr * 1.2 + (en == null ? 0 : Math.min(2.5, en) * 0.9);
    const level = score < 1.1 ? 1 : score < 1.9 ? 2 : score < 2.9 ? 3 : 4;
    return { level, name: LEVELS[level], score: Math.round(score * 100) / 100, perMin: Math.round(per * 60), energy: en };
  }
  function difficulty(moves, duration, poses) { return difficultyInfo(moves, duration, poses).level; }
  const api = { WIN, PEN, timing, MAX, STAR_AT, SUPERSTAR, MEGASTAR, judge, starsFor, baseValue, points, createRun, difficulty, difficultyInfo, LEVELS, BANDS };
  if (typeof module !== 'undefined') module.exports = api; else root.MoveScore = api;
})(typeof window !== 'undefined' ? window : this);
