/* MoveBeat - transizioni tra schermate: scia luminosa diagonale (mai stacchi netti). MoveSweep.go(url) */
(function () {
  const css = document.createElement('style');
  css.textContent = '#mbsw{position:fixed;inset:-10vh -30vw;z-index:99999;pointer-events:none;transform:translateX(-130%) skewX(-18deg);background:linear-gradient(100deg,#0a0226 0 55%,#8f5bff 62%,#ff4fa3 70%,#3df2ff 78%,#fff 80%,#0a0226 81% 100%);opacity:.0}'
    + '#mbsw.in{opacity:1;animation:mbIn .42s cubic-bezier(.6,0,.3,1) forwards}#mbsw.out{opacity:1;transform:translateX(0) skewX(-18deg);animation:mbOut .55s cubic-bezier(.5,0,.2,1) forwards}'
    + '@keyframes mbIn{from{transform:translateX(-130%) skewX(-18deg)}to{transform:translateX(0) skewX(-18deg)}}@keyframes mbOut{from{transform:translateX(0) skewX(-18deg)}to{transform:translateX(130%) skewX(-18deg);opacity:1}}'
    + '@media (prefers-reduced-motion:reduce){#mbsw{display:none}}';
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'mbsw';
  function add() { if (!el.parentNode) document.body.appendChild(el); }
  let go = false;
  function reveal() { add(); el.className = 'out'; setTimeout(() => { el.className = ''; }, 600); }
  function leave(url) { if (go) return; go = true; add(); el.className = 'in'; setTimeout(() => { location.href = url; }, 400); }
  try { if (sessionStorage.getItem('mb_sw')) { sessionStorage.removeItem('mb_sw'); document.addEventListener('DOMContentLoaded', reveal); if (document.readyState !== 'loading') reveal(); } } catch (e) {}
  window.addEventListener('pageshow', (e) => { go = false; if (e.persisted) { el.className = ''; } });
  window.MoveSweep = { go(url) { try { sessionStorage.setItem('mb_sw', '1'); } catch (e) {} leave(url); } };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || a.target) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    e.preventDefault(); MoveSweep.go(u.href);
  });
})();
