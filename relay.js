// MoveBeat - collegamento tra schermo e telefoni tramite Firebase Realtime Database.
// Struttura dei dati:  rooms/CODICE/host            -> presenza dello schermo
//                      rooms/CODICE/players/ID      -> {name, color, t}
//                      rooms/CODICE/motion/ID       -> {s:[[t,ax,ay,az],...], e, n}  (ultimo pacchetto di misure)
//                      rooms/CODICE/buzz/ID         -> {t, ms}  (lo schermo chiede al telefono di vibrare)
(function (global) {
  'use strict';

  const COLORS = ['#ff4fa3', '#3fc7ff', '#ffd23f', '#9bea3a', '#ff8a3d', '#b06bff', '#2de3c0', '#ff5a5a']; // rosa, azzurro, giallo, lime, arancio, viola, turchese, rosso
  const MAX_PLAYERS = 8;
  let _db = null;

  function db() {
    if (_db) return _db;
    if (typeof firebase === 'undefined') {
      throw new Error('Non riesco a caricare Firebase: controlla la connessione a internet.');
    }
    const cfg = global.MOVEBEAT_FIREBASE;
    if (!cfg || !cfg.databaseURL || /INSERISCI/.test(JSON.stringify(cfg))) {
      throw new Error('Manca la configurazione di Firebase (file firebase-config.js).');
    }
    if (!firebase.apps.length) firebase.initializeApp(cfg);
    _db = firebase.database();
    return _db;
  }

  const base = (code) => 'rooms/' + code;

  function withTimeout(promise, ms, message) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(message)), ms);
      promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
    });
  }

  function cleanCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  // ------------------------------------------------------------------ SCHERMO
  function host(opts) {
    const d = db();
    const root = base(opts.code);
    let lastList = [];
    const hostRef = d.ref(root + '/host');
    const markPresent = () => { hostRef.set({ t: Date.now() }); hostRef.onDisconnect().remove(); };
    markPresent();

    d.ref('.info/connected').on('value', (s) => {
      const on = s.val() === true;
      if (on) markPresent();
      if (opts.onStatus) opts.onStatus(on ? 'Collegato a Firebase' : 'Connessione persa, riprovo...');
    });

    d.ref(root + '/players').on('value', (s) => {
      const v = s.val() || {};
      lastList = Object.keys(v)
        .map((id) => ({ id, name: String(v[id].name || 'Giocatore'), color: v[id].color || COLORS[0], t: v[id].t || 0, style: String(v[id].style || ''), dancer: typeof v[id].dancer === 'number' ? v[id].dancer : -1 }))
        .sort((a, b) => (a.t - b.t) || (a.id < b.id ? -1 : 1))
        .slice(0, MAX_PLAYERS);
      opts.onPlayers(lastList);
    });

    const attachedAt = performance.now();
    const motion = d.ref(root + '/motion');
    const onBatch = (s) => {
      if (performance.now() - attachedAt < 600) return; // ignora i vecchi dati rimasti nel database
      const v = s.val();
      if (!v || !v.s) return;
      const samples = Array.isArray(v.s) ? v.s : Object.values(v.s);
      opts.onSamples(s.key, { s: samples, e: v.e });
    };
    motion.on('child_added', onBatch);
    motion.on('child_changed', onBatch);

    return {
      code: opts.code,
      buzz(pid, ms) {
        const ids = pid == null ? lastList.map((p) => p.id) : [pid];
        ids.forEach((id) => d.ref(root + '/buzz/' + id).set({ t: Date.now(), ms: ms || 80 }));
      },
      // informazioni sulla canzone per i telefoni (es. quanti ballerini ci sono nel video) e scelta del ballerino fatta dallo schermo
      setMeta(obj) { try { d.ref(root + '/meta').set(obj); } catch (e) {} },
      setDancer(pid, k) { try { d.ref(root + '/players/' + pid).update({ dancer: k }); } catch (e) {} },
      close() {
        hostRef.remove();
      },
    };
  }

  // ------------------------------------------------------------------ TELEFONO
  async function join(opts) {
    const d = db();
    const code = cleanCode(opts.code);
    const root = base(code);
    if (code.length < 4) throw Object.assign(new Error('Scrivi il codice che vedi sullo schermo.'), { code: 'bad-code' });

    const hostSnap = await withTimeout(d.ref(root + '/host').once('value'), 10000, 'Non riesco a collegarmi a Firebase. Controlla internet.');
    if (!hostSnap.exists()) {
      throw Object.assign(new Error('Stanza non trovata. Controlla il codice e che lo schermo sia aperto.'), { code: 'no-room' });
    }
    const ps = await withTimeout(d.ref(root + '/players').once('value'), 10000, 'Non riesco a leggere i giocatori.');
    const cur = ps.val() || {};
    const ids = Object.keys(cur);
    if (ids.length >= MAX_PLAYERS) {
      throw Object.assign(new Error('La partita è piena (massimo 8 giocatori).'), { code: 'full' });
    }
    const used = new Set(ids.map((i) => cur[i].color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[0];
    const name = String(opts.name || '').trim().slice(0, 16) || 'Giocatore';
    let style = String(opts.style || '').slice(0, 20); // stile dei giudizi scelto da questo giocatore

    const meRef = d.ref(root + '/players').push();
    const pid = meRef.key;
    const motionRef = d.ref(root + '/motion/' + pid);
    const buzzRef = d.ref(root + '/buzz/' + pid);
    const register = () => {
      meRef.set({ name, color, t: Date.now(), style });
      meRef.onDisconnect().remove();
      motionRef.onDisconnect().remove();
      buzzRef.onDisconnect().remove();
    };
    register();

    buzzRef.on('value', (s) => {
      const v = s.val();
      if (v && Date.now() - v.t < 3000 && opts.onBuzz) opts.onBuzz(v.ms || 80);
    });
    d.ref('.info/connected').on('value', (s) => {
      const on = s.val() === true;
      if (on) register(); // se la connessione cade e torna, ci riscriviamo tra i giocatori
      if (opts.onStatus) opts.onStatus(on);
    });

    // ballerino scelto (dal telefono o dallo schermo) e informazioni sul video
    d.ref(root + '/meta').on('value', (s) => { if (opts.onMeta) opts.onMeta(s.val() || {}); });
    d.ref(root + '/players/' + pid + '/dancer').on('value', (s) => { const v = s.val(); if (opts.onDancer && typeof v === 'number') opts.onDancer(v); });
    let n = 0;
    return {
      pid, name, color,
      setDancer(k) { try { meRef.update({ dancer: k | 0 }); } catch (e) {} },
      send(samples, e) { motionRef.set({ s: samples, e, n: ++n }); },
      setStyle(id) { style = String(id || '').slice(0, 20); try { meRef.update({ style }); } catch (e) {} },
    };
  }

  global.MoveRelay = { host, join, cleanCode, COLORS, MAX_PLAYERS };
})(window);
