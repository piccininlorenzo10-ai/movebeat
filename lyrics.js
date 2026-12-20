/* Testo della canzone: formato LRC ("[01:23.50] parole"), una riga per verso. */
(function (root) {
  function parse(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
      const tags = [...raw.matchAll(/\[(\d+):(\d+(?:[.,]\d+)?)\]/g)];
      if (!tags.length) continue;
      const line = raw.replace(/\[[^\]]*\]/g, '').trim();
      for (const m of tags) out.push({ t: (+m[1]) * 60 + parseFloat(m[2].replace(',', '.')), text: line });
    }
    return out.sort((a, b) => a.t - b.t);
  }
  function fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return '[' + String(m).padStart(2, '0') + ':' + (s < 10 ? '0' : '') + s.toFixed(2) + ']'; }
  // riga corrente al tempo t: {i, cur, next, p} (p = avanzamento 0..1 della riga)
  function at(lines, t) {
    let i = -1; for (let k = 0; k < lines.length; k++) { if (lines[k].t <= t) i = k; else break; }
    // salta le righe vuote come "corrente" (pause strumentali): la riga resta visibile solo se ha testo
    const cur = i >= 0 ? lines[i] : null, nx = lines[i + 1] || null;
    let p = 0; if (cur) { const end = nx ? nx.t : cur.t + 5; p = Math.max(0, Math.min(1, (t - cur.t) / Math.max(0.5, Math.min(end - cur.t, 6) * 0.92))); }
    return { i, cur: cur && cur.text ? cur : null, next: nx && nx.text ? nx : (lines[i + 2] && !nx ? null : nx && nx.text ? nx : null), p };
  }
  root.MoveLyrics = { parse, fmt, at };
})(typeof window !== 'undefined' ? window : this);
