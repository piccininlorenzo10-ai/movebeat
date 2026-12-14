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
  const SCENE_FAMS = ['Griglia', 'Sole', 'Discoteca', 'Onde', 'Raggi', 'Stelle', 'Citta', 'Bolle', 'Strisce', 'Rombi', 'Equalizer', 'Sipario', 'Montagne', 'Tunnel', 'Coriandoli'];
  const OUTFIT_FAMS = ['Tinta unita', 'Maglia e pantaloni', 'Sfumato', 'Righe', 'Righe oblique', 'Pois', 'Scacchi', 'Mimetico', 'Metallo', 'Glitter', 'Galassia', 'Ologramma'];
  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const PC = PALS.map((p) => p.slice(1).map(hex));
  const scenePal = (f, k) => (f * 5 + k * 2) % 16, outfitPal = (f, k) => (f * 5 + k * 3) % 16;
  const SCENES = [], OUTFITS = [];
  SCENE_FAMS.forEach((fam, f) => { for (let k = 0; k < 8; k++) SCENES.push({ id: f + ':' + k, fam, f, k, pal: scenePal(f, k), name: fam + ' - ' + PALS[scenePal(f, k)][0] }); });
  const HAIRS = ['#1b1b1b', '#6b3a1f', '#f2d16b', '#ff4fa3', '#35c4ff', '#e53935', '#f5f5f5', '#7e57c2'].map(hex);
  const SKINS = ['#f6d3b3', '#e8b48a', '#c98f66', '#9a6340', '#7a4a2e', '#fbe0cf'].map(hex);
  const PANT_FAMS = [0, 2, 3, 6, 7, 0, 4, 8, 2, 0];
  function look(n) { // un look completo: maglia, pantaloni, scarpe, guanto, capelli, pelle
    const f = Math.floor(n / 10) % 12, k = n % 10, tp = outfitPal(f, k); let pp = (tp + 5 + k) % 16; if (pp === tp) pp = (pp + 1) % 16;
    return { top: { f, P: PC[tp] }, pants: { f: PANT_FAMS[k], P: PC[pp] }, shoes: k % 2 ? PC[(pp + 8) % 16][3] : PC[(pp + 8) % 16][0], glove: PC[(tp + 3) % 16][1], hair: HAIRS[(n * 3 + k) % 8], skin: SKINS[(n + k) % 6], tp, pp };
  }
  const LOOKS = []; for (let n = 0; n < 120; n++) LOOKS.push(look(n));
  OUTFIT_FAMS.forEach((fam, f) => { for (let k = 0; k < 10; k++) { const n = f * 10 + k, L = LOOKS[n]; OUTFITS.push({ id: 'o' + n, fam, f, k, n, pal: L.tp, name: fam + ' ' + PALS[L.tp][0] + ' + pantaloni ' + PALS[L.pp][0] }); } });
  function lookOf(id) { if (!id || id === 'original') return null; const m = /^o(\d+)$/.exec(id), q = /^(\d+):(\d+)$/.exec(id); const n = m ? +m[1] : q ? (+q[1] * 10 + +q[2]) : 0; return { n: n % 120, L: LOOKS[n % 120] }; }
  // temi pronti: scenografia + vestito + doppioni
  const THEMES = [
    ['Notte in discoteca', '2:0', '9:0', 1], ['Neon anni 80', '0:0', '0:0', 0], ['Tramonto a Miami', '1:0', '2:2', 0], ['Oceano', '3:3', '2:3', 0],
    ['Festa di coriandoli', '14:2', '5:2', 1], ['Spazio profondo', '5:0', '10:0', 0], ['Citta di notte', '6:1', '1:1', 0], ['Giungla', '12:3', '7:1', 0],
    ['Ghiaccio', '13:2', '8:3', 0], ['Fuoco e lava', '4:4', '2:1', 1], ['Palco da concerto', '11:0', '1:4', 1], ['Bolle di caramella', '7:2', '3:2', 0],
    ['Equalizer', '10:0', '0:6', 0], ['Tunnel del tempo', '13:0', '11:0', 1], ['Montagne dorate', '12:0', '8:1', 0], ['Strisce pop', '8:2', '5:4', 1],
    ['Rombi elettrici', '9:5', '6:2', 0], ['Onde lavanda', '3:1', '2:6', 0], ['Raggi d\'oro', '4:3', '8:0', 0], ['Discoteca ciliegia', '2:6', '4:1', 1],
    ['Cielo e sole', '1:7', '3:7', 0], ['Mimetico', '12:5', '7:0', 1], ['Ologramma', '0:6', '11:3', 0], ['Glitter party', '14:0', '9:4', 1],
  ].map((t, i) => ({ id: 'T' + i, name: t[0], scene: t[1], outfit: t[2], dupes: t[3] }));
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

  // ---------------- vestiti ----------------
  function colorAt(f, P, nx, ny, x, y, t, k, lum) {
    const D = P[0], A = P[1], B = P[2], L = P[3];
    switch (f) {
      case 0: return A;
      case 1: return ny < 0.48 ? A : B;
      case 2: return mix(A, B, Math.min(1, Math.max(0, ny)));
      case 3: return Math.floor(ny * 14) % 2 ? A : B;
      case 4: return Math.floor((nx + ny) * 12) % 2 ? A : B;
      case 5: { const sx = (x % 14) - 7, sy = (y % 14) - 7; return sx * sx + sy * sy < 12 ? L : A; }
      case 6: return (Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? A : B;
      case 7: { const v = Math.sin(x * 0.09 + Math.sin(y * 0.07) * 2) + Math.sin(y * 0.11 + Math.cos(x * 0.05) * 2); return v > 0.6 ? B : v > -0.4 ? A : D; }
      case 8: { const s = Math.sin(ny * 9 + nx * 2 + t * 1.2); return mix(A, L, Math.max(0, s) * 0.9); }
      case 9: return rnd(x * 7 + y * 13 + Math.floor(t * 12)) > 0.985 ? [255, 255, 255] : A;
      case 10: { const s = Math.sin(nx * 6 + ny * 4 + t * 0.4) * 0.5 + 0.5; return rnd(x * 3 + y * 5) > 0.992 ? L : mix(mix(D, A, 0.55), B, s * 0.6); }
      default: return hsl(ny * 220 + t * 60 + k * 36, 0.85, 0.55);
    }
  }

  // parti del corpo (da scheletro): 0 capelli, 1 pelle, 2 maglia, 3 guanto (mano destra), 4 pantaloni, 5 scarpe
  const SEGS = [ // [a, b, raggio (x larghezza spalle), parte]
    [0, 0, 0.62, 1], [7, 8, 0.45, 1], [11, 12, 0.5, 2], [11, 23, 0.42, 2], [12, 24, 0.42, 2], [23, 24, 0.5, 2], [11, 13, 0.27, 2], [12, 14, 0.27, 2], [13, 15, 0.23, 2], [14, 16, 0.23, 2],
    [15, 19, 0.2, 1], [16, 20, 0.22, 3], [23, 25, 0.36, 4], [24, 26, 0.36, 4], [25, 27, 0.3, 4], [26, 28, 0.3, 4], [27, 31, 0.2, 5], [28, 32, 0.2, 5], [27, 29, 0.18, 5], [28, 30, 0.18, 5],
  ];
  function labels(W, H, m, pose) {
    const lab = new Uint8Array(W * H), al = m.alpha, [x0, y0, x1, y1] = m.box;
    if (!pose) { for (let i = 0; i < al.length; i++) if (al[i]) { const ny = (((i / W) | 0) - y0) / (y1 - y0); lab[i] = ny < 0.1 ? 1 : ny < 0.5 ? 2 : ny < 0.92 ? 4 : 5; } return lab; }
    const P = pose.map((q) => [q[0] * W, q[1] * H, q[2]]), sw = Math.max(12, Math.hypot(P[11][0] - P[12][0], P[11][1] - P[12][1]));
    const segs = []; for (const [a, b, r, part] of SEGS) { const A = P[a], B = P[b]; if (A[2] < 0.25 || B[2] < 0.25) continue; segs.push([A[0], A[1], B[0], B[1], r * sw, part]); }
    const hc = P[0], hairY = hc[1] - 0.18 * sw;
    for (let i = 0; i < al.length; i++) {
      if (!al[i]) continue; const x = i % W, y = (i / W) | 0; let best = 1e9, part = 2;
      for (const [ax, ay, bx, by, r, pt] of segs) {
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let u = l2 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const d = Math.hypot(x - (ax + u * dx), y - (ay + u * dy)) / r; if (d < best) { best = d; part = pt; }
      }
      if (part === 1 && Math.abs(x - hc[0]) < 0.8 * sw && y < hairY && y > hc[1] - 1.2 * sw) part = 0;
      lab[i] = part;
    }
    return lab;
  }

  function create(canvas) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    const vc = mk(W, H), vg = vc.getContext('2d', { willReadFrequently: true });
    const mS = mk(2, 2), mSg = mS.getContext('2d');
    const mB = mk(W, H), mBg = mB.getContext('2d', { willReadFrequently: true });
    const pc = mk(W, H), pg = pc.getContext('2d');
    let last = { idx: -1, alpha: null, mask: null, box: null };

    function maskAlpha(mask, t) {
      const n = Math.floor(mask.data.length / (mask.w * mask.h)), idx = Math.max(0, Math.min(n - 1, Math.round(t / mask.step)));
      if (last.idx === idx && last.mask === mask) return last;
      if (mS.width !== mask.w) { mS.width = mask.w; mS.height = mask.h; }
      const im = mSg.createImageData(mask.w, mask.h), off = idx * mask.w * mask.h;
      for (let i = 0; i < mask.w * mask.h; i++) { const q = i * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = mask.data[off + i]; }
      mSg.putImageData(im, 0, 0);
      mBg.clearRect(0, 0, W, H); mBg.imageSmoothingEnabled = true; mBg.imageSmoothingQuality = 'high'; mBg.filter = 'blur(1.2px)'; mBg.drawImage(mS, 0, 0, W, H); mBg.filter = 'none';
      const d = mBg.getImageData(0, 0, W, H).data, a = new Uint8ClampedArray(W * H); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let i = 0; i < a.length; i++) { const v = (d[i * 4 + 3] - 100) * 2.4; a[i] = v < 0 ? 0 : v > 255 ? 255 : v; if (a[i] > 60) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      last = { idx, alpha: a, mask, box: [x0, y0, Math.max(x0 + 1, x1), Math.max(y0 + 1, y1)] }; return last;
    }
    function person(vd, m, outfit, t, pose) {
      const out = pg.createImageData(W, H), o = out.data, al = m.alpha, [x0, y0, x1, y1] = m.box, lk = lookOf(outfit), lab = lk ? labels(W, H, m, pose) : null;
      for (let i = 0; i < al.length; i++) {
        const a = al[i]; if (!a) continue; const q = i * 4;
        if (!lk) { o[q] = vd[q]; o[q + 1] = vd[q + 1]; o[q + 2] = vd[q + 2]; }
        else {
          const x = i % W, y = (i / W) | 0, l = Math.pow((vd[q] * 0.3 + vd[q + 1] * 0.59 + vd[q + 2] * 0.11) / 255, 0.55), part = lab[i], L = lk.L; let c, sh = 0.62 + 0.55 * l;
          const nx = (x - x0) / (x1 - x0), ny = (y - y0) / (y1 - y0);
          if (part === 2) { c = colorAt(L.top.f, L.top.P, nx, ny, x, y, t, lk.n % 10, l); if (L.top.f === 9 || L.top.f === 10) sh = 0.75 + 0.4 * l; }
          else if (part === 4) { c = colorAt(L.pants.f, L.pants.P, nx, ny, x, y, t, lk.n % 10, l); }
          else if (part === 5) c = L.shoes; else if (part === 3) { c = L.glove; sh = 0.9 + 0.3 * l; } else if (part === 0) { c = L.hair; sh = 0.7 + 0.4 * l; } else { c = L.skin; sh = 0.8 + 0.3 * l; }
          o[q] = Math.min(255, c[0] * sh); o[q + 1] = Math.min(255, c[1] * sh); o[q + 2] = Math.min(255, c[2] * sh);
        }
        o[q + 3] = a;
      }
      pg.putImageData(out, 0, 0); return pc;
    }
    function put(layer, color, glow, mirror, dx, sc) {
      g.save(); g.translate(W / 2 + dx, H); g.scale(mirror ? -sc : sc, sc); g.translate(-W / 2, -H);
      if (glow) { g.shadowColor = color; g.shadowBlur = 16; }
      g.drawImage(layer, 0, 0); if (glow) g.drawImage(layer, 0, 0); g.restore();
    }
    function glowOf(outfit) { const lk = lookOf(outfit); return lk ? css(lk.L.top.P[1]) : '#ff4fa3'; }
    function nextOutfit(outfit, n) { const lk = lookOf(outfit === 'original' ? 'o0' : outfit); return 'o' + ((lk.n + n) % 120); }
    function draw(a) {
      const opts = Object.assign({ scene: '0:0', outfit: 'o0', mirror: true, glow: true, dupes: 0 }, a.opts || {});
      if (opts.dancer === 'original') opts.outfit = 'original';
      const t = a.t, bpm = a.bpm || 100, per = 60 / bpm, ph = ((((t - (a.offset || 0)) / per) % 1) + 1) % 1, pulse = Math.exp(-ph * 4);
      scene(g, W, H, opts.scene, t, ph, pulse, bpm);
      if (!a.video || !a.mask) return;
      vg.drawImage(a.video, 0, 0, W, H);
      const vd = vg.getImageData(0, 0, W, H).data, m = maskAlpha(a.mask, t);
      if (opts.dupes) {
        const o1 = nextOutfit(opts.outfit, 37), o2 = nextOutfit(opts.outfit, 73);
        put(person(vd, m, o1, t, a.pose), glowOf(o1), opts.glow, !opts.mirror, -W * 0.3, 0.74);
        put(person(vd, m, o2, t, a.pose), glowOf(o2), opts.glow, !opts.mirror, W * 0.3, 0.74);
      }
      put(person(vd, m, opts.outfit, t, a.pose), glowOf(opts.outfit), opts.glow, opts.mirror, 0, 1);
    }
    return { draw };
  }
  root.MoveFx = { create, SCENES, OUTFITS, THEMES, SCENE_FAMS, OUTFIT_FAMS };
})(typeof window !== 'undefined' ? window : this);
