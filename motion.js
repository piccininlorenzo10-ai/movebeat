/* MoveBeat - dai campioni del telefono ai "colpi" (picchi di movimento).
   const tr = MoveMotion.tracker({ sens: 3, onPeak(t) {...} });  tr.feed(tempoMs, ax, ay, az)  (tempoMs sull'orologio di performance.now())
   MoveMotion.median(offsets) -> {lat, dev, n} per misurare il ritardo di un telefono. */
(function (root) {
  function tracker(o) {
    o = o || {}; const T = { sens: o.sens || 3, e: 0, peaks: 0, ema: 0, armed: false, peakVal: 0, peakT: 0, refractUntil: 0, refr: o.refr || 250, onPeak: o.onPeak || function () {} };
    T.feed = function (now, ax, ay, az) {
      const mag = Math.sqrt(ax * ax + ay * ay + az * az);
      T.ema = T.ema * 0.6 + mag * 0.4; T.e = T.ema;
      if (now < T.refractUntil) return;
      if (!T.armed) { if (T.e > T.sens) { T.armed = true; T.peakVal = T.e; T.peakT = now; } }
      else if (T.e > T.peakVal) { T.peakVal = T.e; T.peakT = now; }
      else if (T.e < T.peakVal * 0.7 || now - T.peakT > 300) { T.armed = false; T.refractUntil = T.peakT + T.refr; T.peaks++; T.onPeak(T.peakT, T.peakVal); }
    };
    return T;
  }
  function median(offs) {
    const o = offs.slice().sort((a, b) => a - b); if (o.length < 4) return { lat: 0, dev: 0, n: o.length, ok: false };
    const med = o[Math.floor(o.length / 2)], dev = o.map((x) => Math.abs(x - med)).sort((a, b) => a - b)[Math.floor(o.length / 2)];
    return { lat: Math.max(-250, Math.min(400, Math.round(med))), dev: Math.round(dev), n: o.length, ok: true };
  }
  root.MoveMotion = { tracker, median };
})(typeof window !== 'undefined' ? window : this);
