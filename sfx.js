/* MoveBeat - effetti sonori sintetizzati (nessun file audio). MoveSfx.tick(), select(), count(), go(), judge(key,gold), star(n), fanfare(tier), applause(), join(), toggleMute() */
(function (root) {
  let ctx = null, master = null, vol = 0.7, muted = false, lastJ = 0;
  try { const v = localStorage.getItem('mb_vol'); if (v !== null) vol = Math.max(0, Math.min(1, +v)); muted = localStorage.getItem('mb_mute') === '1'; } catch (e) {}
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : vol * 0.5; master.connect(ctx.destination); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx;
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // nota MIDI -> Hz
  function tone(m, t0, dur, o) {
    const a = ac(); if (!a) return; o = o || {}; const t = a.currentTime + (t0 || 0), g = a.createGain(), os = a.createOscillator();
    os.type = o.type || 'triangle'; os.frequency.setValueAtTime(N(m), t); if (o.slide) os.frequency.exponentialRampToValueAtTime(N(m + o.slide), t + dur);
    const pk = o.vol === undefined ? 0.5 : o.vol; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.connect(g); g.connect(master); os.start(t); os.stop(t + dur + 0.03);
  }
  function noise(t0, dur, vol2, hp) {
    const a = ac(); if (!a) return; const t = a.currentTime + (t0 || 0), len = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 1500; g.gain.value = vol2 || 0.3; s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const api = {
    unlock() { ac(); },
    tick() { tone(84, 0, 0.05, { type: 'square', vol: 0.12 }); },
    select() { tone(72, 0, 0.09, { vol: 0.35 }); tone(79, 0.07, 0.16, { vol: 0.35 }); },
    back() { tone(72, 0, 0.08, { vol: 0.3 }); tone(65, 0.06, 0.14, { vol: 0.3 }); },
    join() { tone(76, 0, 0.1, { vol: 0.35 }); tone(83, 0.09, 0.18, { vol: 0.35 }); },
    count() { tone(69, 0, 0.18, { type: 'sine', vol: 0.5 }); },
    go() { tone(81, 0, 0.5, { type: 'sine', vol: 0.55 }); tone(88, 0, 0.5, { type: 'triangle', vol: 0.3 }); noise(0, 0.25, 0.2, 3000); },
    judge(key, gold, miss) { // un solo suono ogni ~90 ms, anche con 8 giocatori
      const a = ac(); if (!a) return; const now = a.currentTime; if (now - lastJ < 0.09) return; lastJ = now;
      if (gold) { if (miss) { tone(48, 0, 0.35, { type: 'sawtooth', vol: 0.25, slide: -5 }); return; } [84, 88, 91, 96].forEach((m, i) => tone(m, i * 0.05, 0.3, { vol: 0.35 })); noise(0, 0.3, 0.15, 5000); return; }
      if (key === 'X') tone(45, 0, 0.22, { type: 'sawtooth', vol: 0.2, slide: -4 });
      else if (key === 'OK') tone(72, 0, 0.1, { vol: 0.28 });
      else if (key === 'BENE') { tone(74, 0, 0.1, { vol: 0.3 }); tone(78, 0.06, 0.12, { vol: 0.3 }); }
      else if (key === 'SUPER') { tone(76, 0, 0.1, { vol: 0.35 }); tone(81, 0.06, 0.1, { vol: 0.35 }); tone(85, 0.12, 0.16, { vol: 0.35 }); }
      else { tone(81, 0, 0.1, { vol: 0.4 }); tone(85, 0.05, 0.1, { vol: 0.4 }); tone(88, 0.1, 0.1, { vol: 0.4 }); tone(93, 0.15, 0.22, { vol: 0.4 }); }
    },
    star(n) { const base = 72 + n * 2; tone(base, 0, 0.16, { vol: 0.35 }); tone(base + 7, 0.1, 0.16, { vol: 0.35 }); tone(base + 12, 0.2, 0.3, { vol: 0.4 }); },
    applause() { for (let i = 0; i < 26; i++) noise(i * 0.09 + Math.random() * 0.05, 0.12, 0.12 + Math.random() * 0.1, 800 + Math.random() * 2500); },
    fanfare(tier) { // 'none' | 'star' | 'super' | 'mega'
      const mel = tier === 'mega' ? [72, 76, 79, 84, 79, 84, 88, 91] : tier === 'super' ? [72, 76, 79, 84, 88] : tier === 'star' ? [72, 76, 79, 84] : [72, 69, 67];
      mel.forEach((m, i) => { tone(m, i * 0.14, 0.3, { vol: 0.4 }); tone(m - 12, i * 0.14, 0.3, { type: 'sine', vol: 0.25 }); });
      if (tier !== 'none') { api.applause(); } },
    record() { [84, 88, 91, 96, 100].forEach((m, i) => tone(m, 0.2 + i * 0.08, 0.3, { vol: 0.3 })); },
    setVol(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('mb_vol', vol); } catch (e) {} if (master) master.gain.value = muted ? 0 : vol * 0.5; return vol; },
    toggleMute() { muted = !muted; try { localStorage.setItem('mb_mute', muted ? '1' : '0'); } catch (e) {} ac(); if (master) master.gain.value = muted ? 0 : vol * 0.5; return muted; },
    isMuted() { return muted; },
  };
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => ac(), { once: true, capture: true }));
  root.MoveSfx = api;
})(window);
