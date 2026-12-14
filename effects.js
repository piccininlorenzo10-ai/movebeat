/* MoveBeat - effetti: sfondo scenografico a tempo + ballerino colorato con contorno luminoso, specchio e doppioni.
   Usa la sagoma del ballerino (maschera) salvata dall'analisi del corpo.
   const fx = MoveFx.create(canvas);  fx.draw({video, t, mask:{w,h,step,data}, bpm, offset, opts}) */
(function (root) {
  const PALETTE = ['#ff4fa3', '#3df2ff', '#ffd21f', '#7dff5a'];
  const SCENES = { none: 'Nessuna (solo ballerino)', neon: 'Neon', sunset: 'Tramonto', disco: 'Discoteca', onde: 'Onde' };
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function scene(g, W, H, name, t, beat, pulse, hue) {
    if (name === 'none') { g.fillStyle = '#12082a'; g.fillRect(0, 0, W, H); return; }
    if (name === 'neon') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a0638'); gr.addColorStop(0.6, '#4a1384'); gr.addColorStop(1, '#0d0330');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const r = g.createRadialGradient(W / 2, H * 0.55, 5, W / 2, H * 0.55, H * (0.5 + 0.12 * pulse));
      r.addColorStop(0, 'rgba(255,79,163,' + (0.55 + 0.3 * pulse) + ')'); r.addColorStop(1, 'rgba(255,79,163,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
      // pavimento a griglia in prospettiva
      const hor = H * 0.62; g.strokeStyle = 'rgba(61,242,255,0.75)'; g.lineWidth = 1.5;
      for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(W / 2 + i * 8, hor); g.lineTo(W / 2 + i * W * 0.09, H); g.stroke(); }
      const sh = (t * 0.6) % 1; for (let k = 0; k < 9; k++) { const u = (k + sh) / 9, y = hor + (H - hor) * u * u; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = '#0d0330'; g.fillRect(0, 0, W, 0);
    } else if (name === 'sunset') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b0f54'); gr.addColorStop(0.45, '#ff4f8b'); gr.addColorStop(0.75, '#ffb347'); gr.addColorStop(1, '#ff7a3d');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(W / 2, H * 0.5, H * (0.24 + 0.03 * pulse), 0, 7); g.fill();
      g.fillStyle = 'rgba(43,15,84,0.55)'; for (let i = 0; i < 6; i++) { const y = H * 0.55 + i * H * 0.06; g.fillRect(0, y, W, 2 + i * 1.5); }
      g.fillStyle = '#3a0f5e'; g.fillRect(0, H * 0.9, W, H * 0.1);
    } else if (name === 'disco') {
      g.fillStyle = '#0b0420'; g.fillRect(0, 0, W, H);
      const cols = PALETTE; const tiles = 8, th = H * 0.38, ty = H - th; const on = Math.floor(t * (bpmOf.bpm || 120) / 60) % 2;
      for (let i = 0; i < tiles; i++) for (let j = 0; j < 3; j++) { g.fillStyle = cols[(i + j + on) % 4]; g.globalAlpha = 0.5 + 0.3 * pulse * ((i + j) % 2); g.fillRect(i * W / tiles, ty + j * th / 3, W / tiles - 2, th / 3 - 2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const a = Math.sin(t * 0.9 + k * 1.7) * 0.6, x = W * (0.15 + 0.23 * k); const gr = g.createLinearGradient(x, 0, x + Math.tan(a) * H, H); gr.addColorStop(0, cols[k] + 'cc'); gr.addColorStop(1, cols[k] + '00');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + Math.tan(a) * H + 60, H); g.lineTo(x + Math.tan(a) * H - 60, H); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    } else if (name === 'onde') {
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0a2a6b'); gr.addColorStop(1, '#6a1b9a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 5; k++) { g.fillStyle = 'hsla(' + (190 + k * 30 + hue) + ',90%,60%,0.35)'; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (0.45 + k * 0.1) + Math.sin(x * 0.02 + t * (1 + k * 0.3) + k) * (10 + 8 * pulse)); g.lineTo(W, H); g.closePath(); g.fill(); }
    }
  }
  const bpmOf = { bpm: 120 };

  function create(canvas) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    const vc = mk(W, H), vg = vc.getContext('2d', { willReadFrequently: true });
    const mS = mk(2, 2), mSg = mS.getContext('2d');
    const mB = mk(W, H), mBg = mB.getContext('2d', { willReadFrequently: true });
    const pc = mk(W, H), pg = pc.getContext('2d');
    let last = { idx: -1, alpha: null };

    function maskAlpha(mask, t) {
      const n = Math.floor(mask.data.length / (mask.w * mask.h)), idx = Math.max(0, Math.min(n - 1, Math.round(t / mask.step)));
      if (last.idx === idx && last.mask === mask) return last.alpha;
      if (mS.width !== mask.w) { mS.width = mask.w; mS.height = mask.h; }
      const im = mSg.createImageData(mask.w, mask.h), off = idx * mask.w * mask.h;
      for (let i = 0; i < mask.w * mask.h; i++) { const k = i * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = mask.data[off + i]; }
      mSg.putImageData(im, 0, 0);
      mBg.clearRect(0, 0, W, H); mBg.imageSmoothingEnabled = true; mBg.imageSmoothingQuality = 'high'; mBg.filter = 'blur(1.2px)'; mBg.drawImage(mS, 0, 0, W, H); mBg.filter = 'none';
      const d = mBg.getImageData(0, 0, W, H).data, a = new Uint8ClampedArray(W * H);
      for (let i = 0; i < a.length; i++) { const v = (d[i * 4 + 3] - 100) * 2.4; a[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
      last = { idx, alpha: a, mask }; return a;
    }
    function person(vd, alpha, mode, color) {
      const out = pg.createImageData(W, H), o = out.data, c = rgb(color);
      for (let i = 0; i < alpha.length; i++) {
        const a = alpha[i]; if (!a) continue; const k = i * 4;
        if (mode === 'color') { const l = Math.pow((vd[k] * 0.3 + vd[k + 1] * 0.59 + vd[k + 2] * 0.11) / 255, 0.55), s = 0.5 + 0.85 * l; o[k] = Math.min(255, c[0] * s); o[k + 1] = Math.min(255, c[1] * s); o[k + 2] = Math.min(255, c[2] * s); }
        else { o[k] = vd[k]; o[k + 1] = vd[k + 1]; o[k + 2] = vd[k + 2]; }
        o[k + 3] = a;
      }
      pg.putImageData(out, 0, 0); return pc;
    }
    function put(layer, color, opts, mirror, dx, sc) {
      g.save(); g.translate(W / 2 + dx, H); if (mirror) g.scale(-sc, sc); else g.scale(sc, sc); g.translate(-W / 2, -H);
      if (opts.glow) { g.shadowColor = color; g.shadowBlur = 16; }
      g.drawImage(layer, 0, 0); if (opts.glow) g.drawImage(layer, 0, 0); g.restore();
    }
    function draw(a) {
      const opts = Object.assign({ scene: 'neon', dancer: 'color', color: PALETTE[0], mirror: true, glow: true, dupes: 0 }, a.opts || {});
      const t = a.t, bpm = a.bpm || 100, per = 60 / bpm, ph = ((((t - (a.offset || 0)) / per) % 1) + 1) % 1, pulse = Math.exp(-ph * 4);
      bpmOf.bpm = bpm;
      scene(g, W, H, opts.scene, t, ph, pulse, (t * 20) % 360);
      if (!a.video || !a.mask) return;
      vg.drawImage(a.video, 0, 0, W, H);
      const vd = vg.getImageData(0, 0, W, H).data, al = maskAlpha(a.mask, t);
      const cols = [opts.color].concat(PALETTE.filter((c) => c !== opts.color));
      if (opts.dupes) {
        put(person(vd, al, opts.dancer, cols[1]), cols[1], opts, !opts.mirror, -W * 0.3, 0.74);
        put(person(vd, al, opts.dancer, cols[2]), cols[2], opts, !opts.mirror, W * 0.3, 0.74);
      }
      put(person(vd, al, opts.dancer, cols[0]), cols[0], opts, opts.mirror, 0, 1);
    }
    return { draw };
  }
  root.MoveFx = { create, SCENES, PALETTE };
})(typeof window !== 'undefined' ? window : this);
