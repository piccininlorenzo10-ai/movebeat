// Stili grafici dei giudizi (X, OK, BENE, SUPER, PERFETTO, ORO). Le immagini stanno in judge/<stile>/<voce>.png
const MoveJudge = (() => {
  const STYLES = [
    { id: 'neon', name: 'Neon', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'retro', name: 'Retro', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'cristalli', name: 'Cristalli', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'sagome', name: 'Sagome', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'primavera', name: 'Primavera', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'estate', name: 'Estate', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'pasqua', name: 'Pasqua', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'halloween', name: 'Halloween', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'inverno', name: 'Inverno', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-neon', name: 'Neon 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-retro', name: 'Retro 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-cristalli', name: 'Cristalli 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-sagome', name: 'Sagome 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-primavera', name: 'Primavera 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-estate', name: 'Estate 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-pasqua', name: 'Pasqua 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-halloween', name: 'Halloween 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'n-inverno', name: 'Inverno 2', has: ['x', 'ok', 'good', 'super', 'perfect', 'yeah'] },
    { id: 'testo', name: 'Solo scritte', has: [] },
  ];
  const MAP = { X: 'x', OK: 'ok', BENE: 'good', SUPER: 'super', PERFETTO: 'perfect', ORO: 'yeah', XORO: 'x' };
  function get() { let v = null; try { v = localStorage.getItem('mb_jstyle'); } catch (e) {} return STYLES.some((s) => s.id === v) ? v : 'neon'; }
  function set(id) { try { localStorage.setItem('mb_jstyle', id); } catch (e) {} }
  function next(d) { const i = STYLES.findIndex((s) => s.id === get()); const n = STYLES[(i + (d || 1) + STYLES.length) % STYLES.length].id; set(n); return n; }
  // indirizzo dell'immagine per una voce (null = usa la scritta)
  function url(key, style) { const st = STYLES.find((s) => s.id === (style || get())); const f = MAP[key]; if (!st || !f || !st.has.includes(f)) return null; return 'judge/' + st.id + '/' + f + '.png'; }
  function preload(style) { for (const k of Object.keys(MAP)) { const u = url(k, style); if (u) { const i = new Image(); i.src = u; } } }
  return { STYLES, get, set, next, url, preload };
})();
