/* MoveBeat - movimento continuo: capisce se una mossa e' "mani su" o "mani giu" dal video e controlla se il telefono si muove nel verso giusto.
   Il telefono manda anche l'accelerazione verticale (positiva = verso l'alto). Se non c'e', la direzione resta "non nota" e non toglie punti. */
(function (root) {
  const WIN_BEFORE = 0.2, WIN_AFTER = 0.22;
  // direzione di una mossa dal video: spostamento verticale del polso rispetto alla lunghezza del busto
  function refDirections(poses, moves, wrists) {
    const F = poses && poses.frames; if (!F || F.length < 4) return moves.map(() => ({ dir: 'any', mag: 0 }));
    const at = (t, j) => { // polso al tempo t (interpolato), solo se visibile
      let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (F[mid].t <= t) lo = mid; else hi = mid; }
      const a = F[lo], b = F[hi]; if (!a.p || !b.p || a.p[j][2] < 0.3 || b.p[j][2] < 0.3) return null; const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
      return [a.p[j][0] + (b.p[j][0] - a.p[j][0]) * u, a.p[j][1] + (b.p[j][1] - a.p[j][1]) * u];
    };
    const asp = (poses.w || 16) / (poses.h || 9);
    return moves.map((m) => {
      let up = 0, side = 0, n = 0;
      for (const j of wrists) {
        const a = at(m.t - WIN_BEFORE, j), b = at(m.t + WIN_AFTER, j), s0 = at(m.t, 11), s1 = at(m.t, 23); if (!a || !b) continue;
        const L = s0 && s1 ? Math.max(0.08, Math.hypot((s0[0] - s1[0]) * asp, s0[1] - s1[1])) : 0.25;
        up += -(b[1] - a[1]) / L; side += Math.abs(b[0] - a[0]) * asp / L; n++;
      }
      if (!n) return { dir: 'any', mag: 0 };
      up /= n; side /= n; const dir = Math.abs(up) >= 0.45 && Math.abs(up) >= side * 0.8 ? (up > 0 ? 'up' : 'down') : 'any';
      return { dir, mag: Math.abs(up) };
    });
  }
  // direzione del gesto fatto dal giocatore: prima accelera nel verso del gesto, poi frena. samples = [[tempoVideo, accVerticale], ...]
  function playerDir(samples, t, thr) {
    thr = thr || 2.2; let mx = 0, mxT = 0, mn = 0, mnT = 0, n = 0;
    for (const s of samples) { if (s[0] < t - WIN_BEFORE || s[0] > t + WIN_AFTER || s[1] == null) continue; n++; if (s[1] > mx) { mx = s[1]; mxT = s[0]; } if (s[1] < mn) { mn = s[1]; mnT = s[0]; } }
    if (!n) return { dir: 'none', conf: 0 };
    const big = Math.max(mx, -mn); if (big < thr) return { dir: 'unknown', conf: big / thr };
    const conf = Math.min(1, Math.min(mx, -mn) / (thr * 0.7) * 0.5 + big / (thr * 3) * 0.5);
    return { dir: mxT < mnT ? 'up' : 'down', conf };
  }
  // moltiplicatore della precisione: giusto 1, non chiaro 0.92, sbagliato (e netto) 0.7
  function factor(ref, pl) {
    if (!ref || ref.dir === 'any' || !pl || pl.dir === 'none') return 1; // senza dati verticali (tastiera, telefoni vecchi) non si toglie nulla
    if (pl.dir === 'unknown') return 0.92;
    return pl.dir === ref.dir ? 1 : (pl.conf >= 0.5 ? 0.7 : 0.88);
  }
  const api = { refDirections, playerDir, factor };
  if (typeof module !== 'undefined') module.exports = api; else root.MoveFlow = api;
})(typeof window !== 'undefined' ? window : this);
