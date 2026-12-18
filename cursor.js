/* cursor.js – CAD szálkereszt kurzor (pontos pont + lerp gyűrű, kontextus-állapotok) + grafitceruza nyom.
   Technika: Hyperplexed / "custom cursor follower" YouTube tutorialok – requestAnimationFrame lerp, mix-blend nélkül. */
(() => {
  if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'cx-dot';
  const r = document.createElement('div'); r.className = 'cx-ring'; r.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  const cv = document.createElement('canvas'); cv.className = 'cx-trail';
  document.body.append(cv, r, d); document.documentElement.classList.add('has-cx');
  const ctx = cv.getContext('2d'); let dpr = 1;
  const size = () => { dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  let mx = -100, my = -100, rx = -100, ry = -100, seen = false;
  const pts = [];
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY; if (!seen) { rx = mx; ry = my; seen = true; document.documentElement.classList.add('cx-on'); }
    pts.push({ x: mx, y: my, t: performance.now() });
    const t = e.target.closest?.('.km-cell, [data-toggle], [data-tog], .chk-row, a, button');
    let st = '';
    if (t) st = t.matches('.km-cell') ? 'snap' : t.matches('[data-toggle],[data-tog]') ? 'bit' : 'link';
    r.dataset.st = st;
    if (st === 'bit') { const k = t.dataset.toggle || t.dataset.tog; const on = t.querySelector?.('.on') || t.classList.contains('on') || !!t.querySelector?.('.inpad.on,.btnfill.on'); r.querySelector('b').textContent = k + (on ? '=1' : '=0'); }
    else r.querySelector('b').textContent = '';
  }, { passive: true });
  addEventListener('pointerdown', () => r.classList.add('down')); addEventListener('pointerup', () => r.classList.remove('down'));
  document.addEventListener('mouseleave', () => document.documentElement.classList.remove('cx-on'));
  document.addEventListener('mouseenter', () => seen && document.documentElement.classList.add('cx-on'));
  let trail = '226,235,231', tt = 0;
  const loop = () => {
    if (performance.now() - tt > 500) { tt = performance.now(); trail = getComputedStyle(document.documentElement).getPropertyValue('--trail').trim() || trail; }
    rx += (mx - rx) * .2; ry += (my - ry) * .2;
    d.style.transform = `translate(${mx}px,${my}px)`; r.style.transform = `translate(${rx}px,${ry}px)`;
    const now = performance.now();
    while (pts.length && now - pts[0].t > 420) pts.shift();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 1; i < pts.length; i++) {
      const a = 1 - (now - pts[i].t) / 420;
      ctx.strokeStyle = `rgba(${trail},${a * .35})`; ctx.lineWidth = 1 + a * 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
    }
    requestAnimationFrame(loop);
  };
  loop();
})();
