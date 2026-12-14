// MoveBeat - trova da solo i battiti al minuto e il primo battito di una canzone.
// Uso: MoveBeats.detect(datiAudioMono, frequenzaCampionamento) -> { bpm, offset, confidence }
(function (global) {
  'use strict';

  const HOP_SEC = 0.01; // un valore dell'inviluppo ogni 10 millisecondi
  const LAG = -0.005;

  // Inviluppo "quanto cresce l'energia" in due bande: bassi (cassa) e acuti (rullante, charleston).
  function bandFlux(x, hop, win, n) {
    const env = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      let e = 0;
      for (let j = i * hop; j < i * hop + win; j++) e += x[j] * x[j];
      e = Math.log(1 + 3000 * e / win);
      env[i] = Math.max(0, e - prev);
      prev = e;
    }
    let mx = 0; for (let i = 0; i < n; i++) if (env[i] > mx) mx = env[i];
    if (mx > 0) for (let i = 0; i < n; i++) env[i] /= mx;
    return env;
  }

  function onsetEnvelope(ch, sr) {
    const hop = Math.max(1, Math.round(sr * HOP_SEC)), win = hop * 2, n = Math.floor((ch.length - win) / hop);
    if (n < 100) return null;
    const low = new Float32Array(ch.length), high = new Float32Array(ch.length);
    const a = 1 - Math.exp(-2 * Math.PI * 180 / sr); // taglio a circa 180 Hz
    let y = 0, last = 0;
    for (let i = 0; i < ch.length; i++) { y += a * (ch[i] - y); low[i] = y; high[i] = ch[i] - last; last = ch[i]; }
    const lo = bandFlux(low, hop, win, n), hi = bandFlux(high, hop, win, n);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = 0.6 * lo[i] + 0.4 * hi[i];
    // toglie la media locale
    const w = 50; let sum = 0; const o2 = new Float32Array(n);
    for (let i = 0; i < n; i++) { sum += out[i]; if (i >= 2 * w) sum -= out[i - 2 * w]; const cnt = Math.min(i + 1, 2 * w); o2[i] = Math.max(0, out[i] - sum / cnt); }
    let mx = 0; for (let i = 0; i < n; i++) if (o2[i] > mx) mx = o2[i];
    if (mx > 0) for (let i = 0; i < n; i++) o2[i] /= mx;
    o2.hopSec = hop / sr; // passo reale in secondi
    return o2;
  }

  // Punteggio di una griglia: l'inviluppo deve essere alto sui battiti e piu' basso a meta' tra due battiti
  function at(env, t) { const i = Math.round(t); return Math.max(env[i - 1] || 0, env[i] || 0, env[i + 1] || 0); }
  function combScore(env, bpm, phaseSec) {
    const per = 60 / bpm / env.hopSec;
    let sb = 0, sm = 0, k = 0;
    for (let t = phaseSec / env.hopSec; t + per < env.length - 1; t += per, k++) { sb += at(env, t); sm += at(env, t + per / 2); }
    return k ? (sb - 0.6 * sm) / k : 0;
  }

  function bestPhase(env, bpm) {
    const per = 60 / bpm, steps = Math.max(8, Math.round(per / env.hopSec));
    let best = 0, bp = 0;
    for (let i = 0; i < steps; i++) {
      const ph = i * (per / steps), sc = combScore(env, bpm, ph);
      if (sc > best) { best = sc; bp = ph; }
    }
    return { phase: bp, score: best };
  }

  function detect(ch, sr, opts) {
    opts = opts || {};
    const minBpm = opts.minBpm || 75, maxBpm = opts.maxBpm || 175, center = opts.center || 118;
    const env = onsetEnvelope(ch, sr);
    if (!env) return null;
    // 1) tempo approssimativo con l'autocorrelazione dell'inviluppo
    const H = env.hopSec, minLag = Math.round(60 / maxBpm / H), maxLag = Math.round(60 / minBpm / H);
    const ac = new Float32Array(maxLag + 2);
    const L = Math.min(env.length, Math.round(120 / H)); // bastano i primi 2 minuti
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
      let s = 0; for (let i = 0; i + lag < L; i++) s += env[i] * env[i + lag];
      ac[lag] = s / (L - lag);
    }
    let cand = [];
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (ac[lag] >= ac[lag - 1] && ac[lag] >= ac[lag + 1]) {
        const bpm = 60 / (lag * H);
        const prior = Math.exp(-Math.pow(Math.log2(bpm / center), 2) / (2 * 0.5 * 0.5)); // preferisce i tempi "normali"
        cand.push({ bpm, score: ac[lag] * (0.6 + 0.4 * prior), lag });
      }
    }
    if (!cand.length) return null;
    cand.sort((a, b) => b.score - a.score);
    cand = cand.slice(0, 6);
    // 2) affina: per ogni candidato cerca il tempo (a passi di 0,1) e la fase che fanno combaciare meglio i battiti
    let best = null;
    const tryBpm = (b) => {
      const { phase, score } = bestPhase(env, b);
      const prior = Math.exp(-Math.pow(Math.log2(b / center), 2) / (2 * 0.4 * 0.4));
      const tot = score * (0.75 + 0.25 * prior);
      if (!best || tot > best.tot) best = { bpm: b, phase, tot, raw: score };
    };
    for (const c of cand) for (let b = c.bpm - 2; b <= c.bpm + 2; b += 0.1) tryBpm(b);
    const b0 = best.bpm;
    for (let b = b0 - 0.1; b <= b0 + 0.1; b += 0.02) tryBpm(b);
    // tolleranza sul tempo del battito 1: tra 0 e un periodo
    const per = 60 / best.bpm;
    let offset = best.phase - LAG; // l'inviluppo segna l'attacco un attimo dopo che e' avvenuto
    if (offset < 0) offset += per;
    // se il battito cade molto presto nel brano (< 0.05s) va bene cosi'
    while (offset - per >= 0) offset -= per;
    const confidence = Math.max(0, Math.min(1, best.raw / (cand[0].score + 1e-9) > 1 ? 1 : 0.5 + best.raw));
    return { bpm: Math.round(best.bpm * 10) / 10, offset: Math.round(offset * 1000) / 1000, confidence };
  }

  global.MoveBeats = { detect, onsetEnvelope };
  if (typeof module !== 'undefined') module.exports = global.MoveBeats;
})(typeof window !== 'undefined' ? window : globalThis);
