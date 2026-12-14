/* MoveBeat - proposta delle mosse dal movimento del corpo.
   frames: [{t, p:[[x,y,vis]...33 punti MediaPipe]}] oppure p come oggetto {indice:[x,y,vis]}
   opts: {hand:'auto'|'left'|'right'|'both', sens:0.5 (0..1, piu' alto = piu' mosse), bpm, snap:true/false, offset, golds:n} */
(function (root) {
  const LW = 15, RW = 16, LS = 11, RS = 12;
  function smooth(a, k) { return a.map((_, i) => { let s = 0, n = 0; for (let j = i - k; j <= i + k; j++) if (a[j] !== undefined) { s += a[j]; n++; } return s / n; }); }
  function speeds(frames, wi) {
    const px = [], py = [], sw = [];
    for (const f of frames) {
      const w = f.p && f.p[wi], l = f.p && f.p[LS], r = f.p && f.p[RS];
      if (w && l && r && w[2] > 0.3) { px.push(w[0]); py.push(w[1]); sw.push(Math.hypot(l[0] - r[0], l[1] - r[1]) || 0.1); }
      else { px.push(null); py.push(null); sw.push(null); }
    }
    for (const a of [px, py, sw]) { let last = null; for (let i = 0; i < a.length; i++) { if (a[i] === null) a[i] = last; else last = a[i]; } for (let i = a.length - 1, nx = null; i >= 0; i--) { if (a[i] === null) a[i] = nx; else nx = a[i]; } }
    const sx = smooth(px, 1), sy = smooth(py, 1), v = [0];
    for (let i = 1; i < frames.length; i++) {
      const dt = Math.max(1e-3, frames[i].t - frames[i - 1].t);
      v.push(sx[i] === null ? 0 : Math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1]) / (sw[i] || 0.1) / dt);
    }
    return smooth(v, 1);
  }
  function propose(frames, opts) {
    opts = opts || {};
    if (!frames || frames.length < 5) return { moves: [], hand: null };
    const sens = opts.sens === undefined ? 0.5 : opts.sens;
    const sel = opts.hand || 'right';
    const sets = { left: [LW], right: [RW], both: [LW, RW], body: [LW, RW, 13, 14, 0, 27, 28], auto: [LW, RW] };
    const hands = sets[sel] || sets.body;
    const vs = hands.map((h) => speeds(frames, h));
    let series, used = sel;
    if (sel === 'auto') {
      const en = vs.map((v) => v.reduce((a, b) => a + b, 0));
      const k = en[0] >= en[1] ? 0 : 1; series = vs[k]; used = k === 0 ? 'left' : 'right';
    } else if (vs.length > 1) {
      // ogni punto del corpo e' scalato sulla propria "vivacita'", poi vale il piu' forte
      const sc = vs.map((v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length); return (m + sd) || 1; });
      series = vs[0].map((_, i) => Math.max(...vs.map((v, j) => v[i] / sc[j])));
    } else series = vs[0];
    const mean = series.reduce((a, b) => a + b, 0) / series.length;
    const sd = Math.sqrt(series.reduce((a, b) => a + (b - mean) * (b - mean), 0) / series.length);
    const thr = mean + (1.2 - 1.6 * sens) * sd;          // sens 0.5 -> media + 0.4 sd
    const period = opts.bpm ? 60 / opts.bpm : 0.6;
    const minGap = Math.max(0.18, (opts.gapBeats || 0.3) * period);
    let peaks = [];
    for (let i = 1; i < series.length - 1; i++) {
      if (series[i] > thr && series[i] >= series[i - 1] && series[i] > series[i + 1]) peaks.push({ t: frames[i].t, s: series[i] });
    }
    // distanza minima: tieni i piu' forti
    peaks.sort((a, b) => b.s - a.s);
    const kept = [];
    for (const p of peaks) if (kept.every((q) => Math.abs(q.t - p.t) >= minGap)) kept.push(p);
    kept.sort((a, b) => a.t - b.t);
    // oro: i piu' forti, distanziati
    const dur = frames[frames.length - 1].t - frames[0].t;
    const ng = opts.golds !== undefined ? opts.golds : dur < 25 ? 1 : dur < 70 ? 2 : 3;
    const gold = new Set();
    [...kept].sort((a, b) => b.s - a.s).forEach((p) => { if (gold.size < ng && [...gold].every((q) => Math.abs(q.t - p.t) >= 8) && p.t > 2) gold.add(p); });
    const moves = kept.map((p) => {
      let t = p.t;
      if (opts.snap && opts.bpm) { const off = opts.offset || 0, k = Math.round((t - off) / period), g = off + k * period; if (Math.abs(g - t) <= 0.12) t = g; }
      return { t: +t.toFixed(3), g: gold.has(p) ? 1 : 0, s: +p.s.toFixed(2) };
    });
    return { moves, hand: used, thr, mean };
  }
  const api = { propose };
  if (typeof module !== 'undefined') module.exports = api; else root.PoseMoves = api;
})(typeof window !== 'undefined' ? window : this);
