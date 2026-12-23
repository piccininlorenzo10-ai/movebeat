/* MoveBeat - effetti: 15 famiglie di scenografie x 8 colori = 120 sfondi a tempo,
   12 famiglie di vestiti x 10 colori = 120 vestiti per i ballerini (+ "come nel video"),
   contorno luminoso, specchio, doppioni e temi pronti.
   const fx = MoveFx.create(canvas);  fx.draw({video, t, mask:{w,h,step,data}, bpm, offset, opts}) */
(function (root) {
  // palette: [scuro, principale, secondo, chiaro]
  const PALS = [
    ['Neon rosa', '#12052e', '#ff4fa3', '#3df2ff', '#ffe6f5'], ['Fuoco', '#2a0500', '#ff3d00', '#ffb300', '#fff3c4'],
    ['Ghiaccio', '#04162e', '#35c4ff', '#9be7ff', '#f0fbff'], ['Oceano', '#021b3a', '#0077b6', '#00d4c8', '#d8fff8'],
    ['Caramella', '#2d0a3d', '#ff77c8', '#7df9ff', '#fff59d'], ['Tramonto', '#2b0f54', '#ff4f8b', '#ffb347', '#ffe28a'],
    ['Giungla', '#04210f', '#1faa59', '#c6ff3d', '#f2ffd0'], ['Oro', '#1a1200', '#ffc400', '#ff8f00', '#fff8dc'],
    ['Ciliegia', '#2b0010', '#e01e50', '#ff8fab', '#ffe5ec'], ['Lavanda', '#1b1040', '#9b6dff', '#d0b8ff', '#f5eeff'],
    ['Menta', '#02241f', '#2de2b0', '#a7ffe9', '#f0fffb'], ['Lava', '#150000', '#ff1744', '#ff9100', '#ffff8d'],
    ['Elettrico', '#050a30', '#2f5bff', '#00e5ff', '#e6fbff'], ['Bosco', '#0e1a0a', '#6fae32', '#c9a227', '#f0f5d0'],
    ['Cielo', '#1a3a7a', '#4fa8ff', '#ffffff', '#fff2b3'], ['Notte viola', '#07031a', '#6a1b9a', '#e040fb', '#ffe6ff'],
  ];
  const SCENE_FAMS = ['Griglia', 'Sole', 'Discoteca', 'Onde', 'Raggi', 'Stelle', 'Città', 'Bolle', 'Strisce', 'Rombi', 'Equalizer', 'Sipario', 'Montagne', 'Tunnel', 'Coriandoli'];
  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const PC = PALS.map((p) => p.slice(1).map(hex));
  const scenePal = (f, k) => (f * 5 + k * 2) % 16;
  const SCENES = [];
  SCENE_FAMS.forEach((fam, f) => { for (let k = 0; k < 8; k++) SCENES.push({ id: f + ':' + k, fam, f, k, pal: scenePal(f, k), name: fam + ' - ' + PALS[scenePal(f, k)][0] }); });
  // temi pronti: scenografia (+ doppioni colorati)
  const THEMES = [
    ['Notte in discoteca', '2:0', 1], ['Neon anni 80', '0:0', 0], ['Tramonto a Miami', '1:0', 0], ['Oceano', '3:3', 0],
    ['Festa di coriandoli', '14:2', 1], ['Spazio profondo', '5:0', 0], ['Citta di notte', '6:1', 0], ['Giungla', '12:3', 0],
    ['Ghiaccio', '13:2', 0], ['Fuoco e lava', '4:4', 1], ['Palco da concerto', '11:0', 1], ['Bolle di caramella', '7:2', 0],
    ['Equalizer', '10:0', 0], ['Tunnel del tempo', '13:0', 1], ['Montagne dorate', '12:0', 0], ['Strisce pop', '8:2', 1],
    ['Rombi elettrici', '9:5', 0], ['Onde lavanda', '3:1', 0], ['Raggi d\'oro', '4:3', 0], ['Discoteca ciliegia', '2:6', 1],
  ].map((t, i) => ({ id: 'T' + i, name: t[0], scene: t[1], dupes: t[2] }));
  const OLD = { neon: '0:0', sunset: '1:0', disco: '2:0', onde: '3:0', none: '0:0' };

  function rnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const css = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')';
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  function hsl(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }

  // ---------------- sfondi ----------------
  function scene(g, W, H, id, t, ph, pulse, bpm) {
    const [fs, ks] = (OLD[id] || id || '0:0').split(':'), f = +fs || 0, k = +ks || 0, P = PC[scenePal(f, k)], D = P[0], A = P[1], B = P[2], L = P[3];
    const bg = (c1, c2) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(c1)); gr.addColorStop(1, css(c2)); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    if (f === 0) { // griglia neon
      bg(D, mix(D, A, 0.45)); const r = g.createRadialGradient(W / 2, H * 0.55, 5, W / 2, H * 0.55, H * (0.5 + 0.12 * pulse)); r.addColorStop(0, css(A, 0.55 + 0.3 * pulse)); r.addColorStop(1, css(A, 0)); g.fillStyle = r; g.fillRect(0, 0, W, H);
      const hor = H * 0.62; g.strokeStyle = css(B, 0.8); g.lineWidth = 1.5;
      for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(W / 2 + i * 8, hor); g.lineTo(W / 2 + i * W * 0.09, H); g.stroke(); }
      const sh = (t * 0.6) % 1; for (let q = 0; q < 9; q++) { const u = (q + sh) / 9, y = hor + (H - hor) * u * u; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else if (f === 1) { // sole
      bg(D, mix(A, B, 0.6)); g.fillStyle = css(L); g.beginPath(); g.arc(W / 2, H * 0.5, H * (0.24 + 0.03 * pulse), 0, 7); g.fill();
      g.fillStyle = css(D, 0.55); for (let i = 0; i < 6; i++) g.fillRect(0, H * 0.55 + i * H * 0.06, W, 2 + i * 1.5); g.fillStyle = css(D); g.fillRect(0, H * 0.9, W, H * 0.1);
    } else if (f === 2) { // discoteca
      g.fillStyle = css(D); g.fillRect(0, 0, W, H); const cols = [A, B, L, mix(A, B, 0.5)], on = Math.floor(t * bpm / 60) % 2, th = H * 0.38, ty = H - th;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { g.fillStyle = css(cols[(i + j + on) % 4], 0.5 + 0.3 * pulse * ((i + j) % 2)); g.fillRect(i * W / 8, ty + j * th / 3, W / 8 - 2, th / 3 - 2); }
      g.globalCompositeOperation = 'lighter';
      for (let q = 0; q < 4; q++) { const a = Math.sin(t * 0.9 + q * 1.7) * 0.6, x = W * (0.15 + 0.23 * q), gr = g.createLinearGradient(x, 0, x + Math.tan(a) * H, H); gr.addColorStop(0, css(cols[q], 0.8)); gr.addColorStop(1, css(cols[q], 0));
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + Math.tan(a) * H + 60, H); g.lineTo(x + Math.tan(a) * H - 60, H); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    } else if (f === 3) { // onde
      bg(D, mix(D, A, 0.5)); for (let q = 0; q < 5; q++) { g.fillStyle = css(mix(A, B, q / 4), 0.4); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (0.45 + q * 0.1) + Math.sin(x * 0.02 + t * (1 + q * 0.3) + q) * (10 + 8 * pulse)); g.lineTo(W, H); g.closePath(); g.fill(); }
    } else if (f === 4) { // raggi
      bg(D, mix(D, A, 0.3)); const n = 16, rot = t * 0.25 + pulse * 0.05, R = Math.hypot(W, H);
      for (let i = 0; i < n; i += 2) { g.fillStyle = css(i % 4 ? B : A, 0.55); g.beginPath(); g.moveTo(W / 2, H * 0.6); g.arc(W / 2, H * 0.6, R, rot + i * Math.PI * 2 / n, rot + (i + 1) * Math.PI * 2 / n); g.closePath(); g.fill(); }
      g.fillStyle = css(L, 0.9); g.beginPath(); g.arc(W / 2, H * 0.6, H * (0.08 + 0.03 * pulse), 0, 7); g.fill();
    } else if (f === 5) { // stelle
      bg(D, mix(D, A, 0.35)); for (let i = 0; i < 90; i++) { const x = rnd(i) * W, y = rnd(i + 99) * H, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + rnd(i + 7)) + i)); g.fillStyle = css(L, tw); g.fillRect(x, y, 1 + rnd(i + 3) * 2, 1 + rnd(i + 3) * 2); }
      g.fillStyle = css(A); g.beginPath(); g.arc(W * 0.8, H * 0.28, H * 0.16, 0, 7); g.fill(); g.strokeStyle = css(B, 0.8); g.lineWidth = 4; g.beginPath(); g.ellipse(W * 0.8, H * 0.28, H * 0.27, H * 0.06, -0.4, 0, 7); g.stroke();
    } else if (f === 6) { // citta
      bg(D, mix(D, A, 0.55)); for (let layer = 0; layer < 2; layer++) { let x = 0, i = layer * 40; while (x < W) { const bw = 24 + rnd(i) * 34, bh = H * (0.25 + rnd(i + 5) * 0.4) * (layer ? 0.8 : 1); g.fillStyle = css(mix(D, A, layer ? 0.18 : 0.05)); g.fillRect(x, H - bh, bw, bh);
          for (let wy = H - bh + 8; wy < H - 10; wy += 12) for (let wx = x + 5; wx < x + bw - 6; wx += 10) if (rnd(wx * 3 + wy * 7 + i) > 0.55) { g.fillStyle = css(rnd(wx + wy) > 0.5 ? B : L, 0.5 + 0.3 * pulse * (wx % 20 < 10 ? 1 : 0)); g.fillRect(wx, wy, 4, 6); } x += bw + 3; i++; } }
    } else if (f === 7) { // bolle
      bg(mix(D, A, 0.2), mix(D, B, 0.45)); for (let i = 0; i < 28; i++) { const r = 8 + rnd(i) * 34 + 6 * pulse, x = (rnd(i + 20) * W + Math.sin(t * 0.6 + i) * 20 + W) % W, y = (H + 40 - ((t * (14 + rnd(i + 8) * 26) + rnd(i + 4) * H) % (H + 80))); g.fillStyle = css(i % 3 ? A : (i % 2 ? B : L), 0.35); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    } else if (f === 8) { // strisce oblique
      const n = 14, sw = (W + H) / n, off = (t * 40 + pulse * 10) % (sw * 2); for (let i = -4; i < n + 2; i++) { g.fillStyle = css(i % 2 ? A : mix(D, B, 0.5)); g.beginPath(); const x = i * sw + off; g.moveTo(x, 0); g.lineTo(x + sw, 0); g.lineTo(x + sw - H, H); g.lineTo(x - H, H); g.closePath(); g.fill(); }
    } else if (f === 9) { // rombi
      g.fillStyle = css(D); g.fillRect(0, 0, W, H); const s = 46; for (let y = -1; y < H / s + 2; y++) for (let x = -1; x < W / s + 2; x++) { const cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s * 0.6, a = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.4 + x * 0.5 + y * 0.8)) * (0.6 + 0.4 * pulse); g.fillStyle = css((x + y) % 3 ? A : B, a); g.beginPath(); g.moveTo(cx, cy - s * 0.4); g.lineTo(cx + s * 0.4, cy); g.lineTo(cx, cy + s * 0.4); g.lineTo(cx - s * 0.4, cy); g.closePath(); g.fill(); }
    } else if (f === 10) { // equalizer
      bg(D, mix(D, A, 0.3)); const n = 28, bw = W / n; for (let i = 0; i < n; i++) { const h = H * (0.12 + 0.5 * Math.abs(Math.sin(t * (1.5 + rnd(i) * 1.5) + i)) * (0.5 + 0.5 * pulse)); g.fillStyle = css(mix(A, B, i / n)); g.fillRect(i * bw + 2, H - h, bw - 4, h); g.fillStyle = css(L, 0.9); g.fillRect(i * bw + 2, H - h - 6, bw - 4, 4); }
    } else if (f === 11) { // sipario + riflettore
      bg(D, mix(D, A, 0.25)); g.fillStyle = css(A); const cw = W * 0.2 + 6 * pulse; for (const side of [0, 1]) { for (let i = 0; i < 6; i++) { g.fillStyle = css(mix(A, D, (i % 2) * 0.35)); const x = side ? W - cw + i * cw / 6 : i * cw / 6; g.fillRect(x, 0, cw / 6, H); } }
      g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(W / 2, H * 0.1, 10, W / 2, H * 0.85, H * 0.75); gr.addColorStop(0, css(L, 0.7)); gr.addColorStop(1, css(L, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2 - 20, 0); g.lineTo(W / 2 + 20, 0); g.lineTo(W * 0.85, H); g.lineTo(W * 0.15, H); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
      g.fillStyle = css(mix(D, B, 0.35)); g.fillRect(0, H * 0.88, W, H * 0.12);
    } else if (f === 12) { // montagne
      bg(mix(D, A, 0.6), mix(B, L, 0.5)); g.fillStyle = css(L, 0.9); g.beginPath(); g.arc(W * 0.22, H * 0.25, H * 0.1 + 2 * pulse, 0, 7); g.fill();
      for (let layer = 0; layer < 4; layer++) { g.fillStyle = css(mix(D, A, 0.2 + layer * 0.2)); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.5 + layer * 0.1) - Math.abs(Math.sin(x * 0.012 * (1 + layer * 0.4) + layer * 2)) * H * 0.22); g.lineTo(W, H); g.closePath(); g.fill(); }
    } else if (f === 13) { // tunnel
      g.fillStyle = css(D); g.fillRect(0, 0, W, H); for (let i = 12; i >= 0; i--) { const u = ((i + (t * 0.7) % 1) / 12), s = u * u; g.strokeStyle = css(i % 2 ? A : B, 0.3 + 0.7 * u); g.lineWidth = 2 + 6 * u; const w = W * 1.4 * s + 10, h = H * 1.4 * s + 6; g.strokeRect(W / 2 - w / 2, H / 2 - h / 2, w, h); }
    } else { // coriandoli
      bg(D, mix(D, A, 0.4)); for (let i = 0; i < 70; i++) { const x = (rnd(i) * W + Math.sin(t * 2 + i) * 12 + W) % W, y = ((t * (30 + rnd(i + 3) * 50) + rnd(i + 9) * H) % (H + 20)) - 10; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = css([A, B, L, mix(A, B, 0.5)][i % 4]); g.fillRect(-4, -2, 8 + 2 * pulse, 4); g.restore(); }
    }
  }

  function create(canvas) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    const vc = mk(W, H), vg = vc.getContext('2d', { willReadFrequently: true });
    const mS = mk(2, 2), mSg = mS.getContext('2d');
    const mB = mk(W, H), mBg = mB.getContext('2d', { willReadFrequently: true });
    const pc = mk(W, H), pg = pc.getContext('2d');
    let last = { idx: -1, alpha: null, mask: null, box: null };
    const mE = mk(2, 2), mEg = mE.getContext('2d');
    let plate = null, plateS = [];  // sfondo "vero" del video (senza ballerino), serve ad affinare il bordo del ritaglio
    // erode una mappa w*h di r punti (filtro minimo separabile)
    function erode(src, w, h, r) {
      const a = new Uint8Array(w * h), b = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = -r; k <= r; k++) { const xx = x + k, v = xx >= 0 && xx < w ? src[y * w + xx] : 0; if (v < m) m = v; } a[y * w + x] = m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = -r; k <= r; k++) { const yy = y + k, v = yy >= 0 && yy < h ? a[yy * w + x] : 0; if (v < m) m = v; } b[y * w + x] = m; }
      return b;
    }

    // Pulizia della maschera: niente buchi/lampeggi dentro il ballerino, così non si vede mai lo sfondo vero del video
    function cleanMask(mask, idx, n) {
      const w = mask.w, h = mask.h, N = w * h, D = mask.data, o0 = idx * N, op = Math.max(0, idx - 1) * N, on = Math.min(n - 1, idx + 1) * N;
      const a = new Uint8Array(N), b = new Uint8Array(N), c = new Uint8Array(N);
      for (let i = 0; i < N; i++) { const v = D[o0 + i], p = D[op + i] * 0.3, q = D[on + i] * 0.3; a[i] = v > p ? (v > q ? v : q) : (p > q ? p : q); }
      const R = 2; // chiusura morfologica (dilata poi erodi) per saldare fessure sottili
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < w && a[y * w + xx] > m) m = a[y * w + xx]; } b[y * w + x] = m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < h && b[yy * w + x] > m) m = b[yy * w + x]; } c[y * w + x] = m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = -R; k <= R; k++) { const xx = x + k; const v = xx >= 0 && xx < w ? c[y * w + xx] : 0; if (v < m) m = v; } b[y * w + x] = m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 255; for (let k = -R; k <= R; k++) { const yy = y + k; const v = yy >= 0 && yy < h ? b[yy * w + x] : 0; if (v < m) m = v; } c[y * w + x] = m; }
      for (let i = 0; i < N; i++) if (c[i] < a[i]) c[i] = a[i]; // la chiusura non toglie mai pezzi di persona
      // buchi piccoli e chiusi (non collegati al bordo) = ancora persona
      const THR = 110, lab = new Int32Array(N), st = [], maxHole = Math.round(N * 0.006);
      let L = 0;
      for (let s0 = 0; s0 < N; s0++) {
        if (lab[s0] || c[s0] >= THR) continue;
        L++; let cnt = 0, border = false; st.length = 0; st.push(s0); lab[s0] = L; const mem = [];
        while (st.length) { const p = st.pop(); mem.push(p); cnt++; const x = p % w, y = (p / w) | 0; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
          if (x > 0 && !lab[p - 1] && c[p - 1] < THR) { lab[p - 1] = L; st.push(p - 1); } if (x < w - 1 && !lab[p + 1] && c[p + 1] < THR) { lab[p + 1] = L; st.push(p + 1); }
          if (y > 0 && !lab[p - w] && c[p - w] < THR) { lab[p - w] = L; st.push(p - w); } if (y < h - 1 && !lab[p + w] && c[p + w] < THR) { lab[p + w] = L; st.push(p + w); } }
        if (!border && cnt <= maxHole) for (const p of mem) c[p] = 255;
      }
      return c;
    }
    function maskAlpha(mask, t) {
      const n = Math.floor(mask.data.length / (mask.w * mask.h)), idx = Math.max(0, Math.min(n - 1, Math.round(t / mask.step)));
      if (last.idx === idx && last.mask === mask) return last;
      if (mS.width !== mask.w) { mS.width = mask.w; mS.height = mask.h; }
      const im = mSg.createImageData(mask.w, mask.h), pm = cleanMask(mask, idx, n);
      for (let i = 0; i < mask.w * mask.h; i++) { const q = i * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = pm[i]; }
      mSg.putImageData(im, 0, 0);
      mBg.clearRect(0, 0, W, H); mBg.imageSmoothingEnabled = true; mBg.imageSmoothingQuality = 'high'; mBg.filter = 'blur(3.4px)'; mBg.drawImage(mS, 0, 0, W, H); mBg.filter = 'none';
      const d = mBg.getImageData(0, 0, W, H).data, a = new Uint8ClampedArray(W * H); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let i = 0; i < a.length; i++) { const v = (d[i * 4 + 3] - 118) * 3.2; a[i] = v < 0 ? 0 : v > 255 ? 255 : v; if (a[i] > 60) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      // zona interna sicura (maschera erosa): solo fuori da qui il bordo viene affinato con lo sfondo vero
      const pe = erode(pm, mask.w, mask.h, 2); if (mE.width !== mask.w) { mE.width = mask.w; mE.height = mask.h; }
      const im2 = mEg.createImageData(mask.w, mask.h); for (let i = 0; i < pe.length; i++) { const q = i * 4; im2.data[q] = im2.data[q + 1] = im2.data[q + 2] = 255; im2.data[q + 3] = pe[i]; } mEg.putImageData(im2, 0, 0);
      mBg.clearRect(0, 0, W, H); mBg.filter = 'blur(1.2px)'; mBg.drawImage(mE, 0, 0, W, H); mBg.filter = 'none';
      const d2 = mBg.getImageData(0, 0, W, H).data, core = new Uint8Array(W * H); for (let i = 0; i < core.length; i++) core[i] = d2[i * 4 + 3] > 200 ? 1 : 0;
      last = { idx, alpha: a, core, mask, box: [x0, y0, Math.max(x0 + 1, x1), Math.max(y0 + 1, y1)] }; return last;
    }
    // ballerino: com\'è nel video (tint = null) oppure tinto con un colore, alla Just Dance
    function person(vd, m, tint) {
      const out = pg.createImageData(W, H), o = out.data, al = m.alpha;
      for (let i = 0; i < al.length; i++) {
        let a = al[i]; if (!a) continue; const q = i * 4;
        if (plate && m.core[i] && plate.ok[i]) { // anche dentro: i pixel IDENTICI allo sfondo vero (alone/macchie di muro) vengono tolti
          const p3 = i * 3; if (Math.abs(vd[q] - plate.rgb[p3]) < 16 && Math.abs(vd[q + 1] - plate.rgb[p3 + 1]) < 16 && Math.abs(vd[q + 2] - plate.rgb[p3 + 2]) < 16) continue;
        } else if (plate && !m.core[i] && plate.ok[i]) { // bordo: se il pixel e' uguale allo sfondo vero del video, non e' ballerino
          const p3 = i * 3, dd = Math.max(Math.abs(vd[q] - plate.rgb[p3]), Math.abs(vd[q + 1] - plate.rgb[p3 + 1]), Math.abs(vd[q + 2] - plate.rgb[p3 + 2]));
          if (dd < 20) continue; if (dd < 48) { const u = (dd - 20) / 28; a = a * u * u * (3 - 2 * u); if (a < 2) continue; }
        }
        else if (plate && plate.wall && m.core[i] && !plate.ok[i]) { // dentro, sfondo vero ignoto: solo colori praticamente identici al muro (macchie di muro, non vestiti)
          const w = plate.wall; if (Math.max(Math.abs(vd[q] - w[0]), Math.abs(vd[q + 1] - w[1]), Math.abs(vd[q + 2] - w[2])) < 14) continue;
        } else if (plate && plate.wall && !m.core[i]) { // bordo dove lo sfondo vero non e' noto: se somiglia al muro del video (colore dominante), si toglie
          const w = plate.wall, dd = Math.max(Math.abs(vd[q] - w[0]), Math.abs(vd[q + 1] - w[1]), Math.abs(vd[q + 2] - w[2]));
          if (dd < 22) continue; if (dd < 46) { const u = (dd - 22) / 24; a = a * u * u * (3 - 2 * u); if (a < 2) continue; }
        }
        if (!tint) { o[q] = vd[q]; o[q + 1] = vd[q + 1]; o[q + 2] = vd[q + 2]; }
        else { const l = Math.pow((vd[q] * 0.3 + vd[q + 1] * 0.59 + vd[q + 2] * 0.11) / 255, 0.55), sh = 0.5 + 0.85 * l; o[q] = Math.min(255, tint[0] * sh); o[q + 1] = Math.min(255, tint[1] * sh); o[q + 2] = Math.min(255, tint[2] * sh); }
        o[q + 3] = a;
      }
      pg.putImageData(out, 0, 0); return pc;
    }
    function put(layer, color, glow, mirror, dx, sc, extra, m) {
      if (extra && m) { // ombra e riflesso sul pavimento
        const sx = mirror ? -sc : sc, fx0 = W / 2 + dx + ((m.box[0] + m.box[2]) / 2 - W / 2) * sx, fy = H + (m.box[3] - H) * sc, rw = Math.max(20, (m.box[2] - m.box[0]) * sc * 0.9);
        g.save(); g.translate(fx0, fy); g.scale(1, 0.16); const sh = g.createRadialGradient(0, 0, 0, 0, 0, rw); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, rw, 0, 7); g.fill(); g.restore();
        g.save(); g.globalAlpha = 0.2; g.translate(W / 2 + dx, 2 * fy - H); g.scale(sx, -sc); g.translate(-W / 2, -H); g.drawImage(layer, 0, 0); g.restore();
      }
      g.save(); g.translate(W / 2 + dx, H); g.scale(mirror ? -sc : sc, sc); g.translate(-W / 2, -H);
      if (glow) { g.shadowColor = color; g.shadowBlur = 16; }
      g.filter = 'blur(0.6px)'; g.drawImage(layer, 0, 0); if (glow) g.drawImage(layer, 0, 0); g.filter = 'none'; g.restore();
    }
    const parts = [];
    function draw(a) {
      const opts = Object.assign({ scene: '0:0', mirror: true, glow: true, dupes: 0, tint: 0 }, a.opts || {});
      const t = a.t, bpm = a.bpm || 100, per = 60 / bpm, ph = ((((t - (a.offset || 0)) / per) % 1) + 1) % 1, pulse = Math.exp(-ph * 4);
      const bgOk = a.bg && (a.bg.naturalWidth || a.bg.videoWidth || a.bg.width), bgw = bgOk ? (a.bg.naturalWidth || a.bg.videoWidth || a.bg.width) : 0, bgh = bgOk ? (a.bg.naturalHeight || a.bg.videoHeight || a.bg.height) : 0;
      if (bgOk && opts.bg) { // sfondo con immagine o video: si muove piano, pulsa a tempo, luci che scorrono e coriandoli
        const sp0 = PC[scenePal(...String(opts.scene).split(':').map(Number))] || PC[0], bi = Math.floor(((t - (a.offset || 0)) / per)), L = bi % 2 ? 0 : 1;
        const isImg = !(a.bg.videoWidth), kb = isImg ? 1.06 + 0.018 * Math.sin(t * 0.17) + 0.010 * pulse : 1.01 + 0.006 * pulse; // "respiro" lento + battito
        const s = Math.max(W / bgw, H / bgh) * kb, px = isImg ? Math.sin(t * 0.11) * W * 0.012 : 0, py = isImg ? Math.cos(t * 0.09) * H * 0.008 : 0;
        g.drawImage(a.bg, (W - bgw * s) / 2 + px, (H - bgh * s) / 2 + py, bgw * s, bgh * s);
        g.save(); g.globalCompositeOperation = 'lighter';
        // fasci di luce larghi che oscillano dal soffitto
        for (let q = 0; q < 3; q++) { const ang = Math.sin(t * (0.35 + q * 0.13) + q * 2.1) * 0.35, cx = W * (0.2 + q * 0.3), col = [sp0[1], sp0[2], sp0[3]][q];
          g.save(); g.translate(cx, -H * 0.05); g.rotate(ang); const bm = g.createLinearGradient(0, 0, 0, H * 1.15); bm.addColorStop(0, css(col, 0.16 + 0.16 * pulse)); bm.addColorStop(1, css(col, 0)); g.fillStyle = bm; g.beginPath(); g.moveTo(-W * 0.015, 0); g.lineTo(W * 0.015, 0); g.lineTo(W * 0.1, H * 1.15); g.lineTo(-W * 0.1, H * 1.15); g.closePath(); g.fill(); g.restore(); }
        // lampo di colore alternato a sinistra e a destra a ogni battito
        const gr = g.createRadialGradient(L ? W * 0.12 : W * 0.88, -H * 0.1, 0, L ? W * 0.12 : W * 0.88, -H * 0.1, H * 1.1); gr.addColorStop(0, css(sp0[1], 0.08 + 0.26 * pulse)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        // pavimento: riflesso luminoso che scorre e pulsa
        const fl = g.createLinearGradient(0, H * 0.62, 0, H); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, css(sp0[2], 0.1 + 0.2 * pulse)); g.fillStyle = fl; g.fillRect(0, H * 0.62, W, H * 0.38);
        const sx = ((t * 0.22) % 1.4 - 0.2) * W; const sh = g.createLinearGradient(sx - W * 0.18, 0, sx + W * 0.18, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,' + (0.05 + 0.07 * pulse) + ')'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, H * 0.58, W, H * 0.42);
        g.restore();
        // coriandoli, stelline e note che salgono; piu' vivaci sul battito
        const dt = Math.min(0.05, Math.max(0.001, t - (parts.t || t))); parts.t = t;
        if (parts.length < 55 && Math.random() < 0.5 + 0.8 * pulse) parts.push({ x: Math.random() * W, y: H * (0.9 + Math.random() * 0.15), v: 25 + Math.random() * 60, w: (Math.random() - 0.5) * 30, r: 4 + Math.random() * 9, k: (Math.random() * 4) | 0, c: [sp0[1], sp0[2], sp0[3], [255, 255, 255]][(Math.random() * 4) | 0], ph: Math.random() * 6.3, life: 1 });
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.y -= p.v * (1 + pulse * 1.2) * dt; p.x += (p.w + Math.sin(t * 2 + p.ph) * 14) * dt; p.life -= dt * 0.12; if (p.y < -20 || p.life <= 0) { parts.splice(i, 1); continue; }
          g.save(); g.globalAlpha = Math.min(1, p.life * 2) * (0.45 + 0.4 * Math.abs(Math.sin(t * 3 + p.ph))); g.translate(p.x, p.y); g.rotate(t * 1.5 + p.ph); g.fillStyle = css(p.c); g.shadowColor = css(p.c); g.shadowBlur = 8;
          if (p.k === 0) g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else if (p.k === 1) { g.beginPath(); for (let k = 0; k < 8; k++) { const an = Math.PI * k / 4, rr = k % 2 ? p.r * 0.3 : p.r; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); } else if (p.k === 2) { g.beginPath(); g.arc(0, 0, p.r / 2, 0, 7); g.fill(); } else { g.font = 'bold ' + Math.round(p.r * 2.2) + 'px sans-serif'; g.fillText('\u266A', -p.r / 2, p.r / 2); }
          g.restore(); }
        // bordi scuri morbidi: concentrano lo sguardo sul ballerino e rendono leggibili i punteggi
        const vg2 = g.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, Math.hypot(W, H) * 0.62); vg2.addColorStop(0, 'rgba(8,4,24,0)'); vg2.addColorStop(1, 'rgba(8,4,24,0.5)'); g.fillStyle = vg2; g.fillRect(0, 0, W, H);
      } else scene(g, W, H, opts.scene, t, ph, pulse, bpm);
      if (!a.video || !a.mask) return;
      vg.drawImage(a.video, 0, 0, W, H);
      const vd = vg.getImageData(0, 0, W, H).data, m = maskAlpha(a.mask, t), sp = PC[scenePal(...String(opts.scene).split(':').map(Number))] || PC[0];
      if (opts.dupes) {
        const c1 = sp[1], c2 = sp[2];
        put(person(vd, m, c1), css(c1), opts.glow, !opts.mirror, -W * 0.3, 0.74, opts.bg && bgOk, m);
        put(person(vd, m, c2), css(c2), opts.glow, !opts.mirror, W * 0.3, 0.74, opts.bg && bgOk, m);
      }
      put(person(vd, m, opts.tint ? sp[1] : null), opts.glow ? (opts.tint ? css(sp[1]) : css(sp[3])) : '#000', opts.glow, opts.mirror, 0, opts.pscale || 1, opts.bg && bgOk, m);
    }
    // sfondo vero: si campiona il video in vari momenti e, dove il ballerino non c'e', si fa la media
    function addPlateSample(video, mask, t) {
      vg.drawImage(video, 0, 0, W, H); const vd = vg.getImageData(0, 0, W, H).data, m = maskAlpha(mask, t);
      const w4 = W >> 2, h4 = H >> 2, small = new Uint8Array(w4 * h4);
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (m.alpha[y * W + x] > 8) small[Math.min(h4 - 1, y >> 2) * w4 + Math.min(w4 - 1, x >> 2)] = 255;
      const big = new Uint8Array(w4 * h4), R = 6; // allarga la zona del ballerino di ~24 punti
      for (let y = 0; y < h4; y++) for (let x = 0; x < w4; x++) { if (!small[y * w4 + x]) continue; for (let yy = Math.max(0, y - R); yy <= Math.min(h4 - 1, y + R); yy++) for (let xx = Math.max(0, x - R); xx <= Math.min(w4 - 1, x + R); xx++) big[yy * w4 + xx] = 1; }
      const smp = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0; if (big[(y >> 2) * w4 + (x >> 2)]) continue; const q = i * 4; smp[q] = vd[q]; smp[q + 1] = vd[q + 1]; smp[q + 2] = vd[q + 2]; smp[q + 3] = 1; }
      plateS.push(smp);
    }
    function finishPlate() {
      const N = plateS.length; if (N < 3) { plateS = []; plate = null; return false; }
      const rgb = new Uint8ClampedArray(W * H * 3), ok = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const q = i * 4; let n = 0, r = 0, gg = 0, b = 0;
        for (let k = 0; k < N; k++) { const s = plateS[k]; if (s[q + 3]) { n++; r += s[q]; gg += s[q + 1]; b += s[q + 2]; } }
        if (n < 3) continue; r /= n; gg /= n; b /= n; let n2 = 0, r2 = 0, g2 = 0, b2 = 0;
        for (let k = 0; k < N; k++) { const s = plateS[k]; if (s[q + 3] && Math.abs(s[q] - r) + Math.abs(s[q + 1] - gg) + Math.abs(s[q + 2] - b) < 60) { n2++; r2 += s[q]; g2 += s[q + 1]; b2 += s[q + 2]; } }
        if (n2 < 3) continue; const p3 = i * 3; rgb[p3] = r2 / n2; rgb[p3 + 1] = g2 / n2; rgb[p3 + 2] = b2 / n2; ok[i] = 1;
      }
      // colore del muro: mediana dei pixel dello sfondo vero nel terzo esterno del fotogramma (poco contrasto = muro uniforme)
      const hist = [[], [], []]; for (let i = 0; i < W * H; i += 7) { if (!ok[i]) continue; const x = i % W; if (x > W * 0.3 && x < W * 0.7) continue; for (let c = 0; c < 3; c++) hist[c].push(rgb[i * 3 + c]); }
      let wall = null; if (hist[0].length > 200) { wall = hist.map((h) => { h.sort((a, b) => a - b); return h[h.length >> 1]; }); }
      plateS = []; plate = { rgb, ok, wall }; last.idx = -1; return true;
    }
    return { draw, addPlateSample, finishPlate, hasPlate: () => !!plate, plateInfo: () => plate ? { ok: plate.ok.reduce((a, b) => a + b, 0) / plate.ok.length } : null };
  }
  root.MoveFx = { create, SCENES, THEMES, SCENE_FAMS, PC: PC };
})(typeof window !== 'undefined' ? window : this);
