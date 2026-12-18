/* app.js – DLR ZH gyakorló
   Animációs technikák (YouTube/tutorial alapján):
   - SVG vonalrajzolás stroke-dasharray/stroke-dashoffset + (CSS-Tricks, egghead, Paul Ryan videó):
     a kapcsolási rajz és a K-tábla hurkai „megrajzolják magukat”
   - View Transitions API nézetváltáshoz (Kevin Powell)
   - Egérkövető spotlight kártyákon (Hyperplexed)
   - Élő logikai szimuláció a rajzon (logikai szimulátor tutorialok ötlete): 1 = piros, 0 = kék, mint a DSCH-ban
*/
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const L = window.Logic, C = window.Circuit;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOOP = ['#e23b2e', '#2b59d1', '#0f9d74', '#d98200', '#8e3fb8', '#c2185b', '#00838f'];
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ---------- routing + View Transitions ---------- */
function go() {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  const swap = () => {
    if (a === 'feladat' && window.TASKS.find(t => t.id === b)) renderTaskView(window.TASKS.find(t => t.id === b));
    else if (a === 'gyakorlo') renderGen();
    else if (a === 'puska') renderCheat();
    else renderHome();
    $$('.topnav a').forEach(x => x.classList.toggle('on', x.dataset.nav === (a === 'gyakorlo' ? 'gen' : a === 'puska' ? 'cheat' : a === 'feladat' ? 'none' : 'home')));
    scrollTo(0, 0);
  };
  if (document.startViewTransition && !reduce && !document.body.classList.contains('booting')) document.startViewTransition(swap); else swap();
}
addEventListener('hashchange', go);

/* ---------- közös: megoldás kiszámítása ---------- */
function solve(task, style) {
  const n = task.vars.length;
  const outs = task.outputs.map((o, i) => {
    const m = L.minimize(n, o.ones, o.dc || []);
    const cover = (task.cover && task.cover[i]) || m.cover;
    const r = { ...o, min: m, cover, final: cover };
    if (task.hazardCheck) { r.hz = L.hazardFix(n, o.ones, o.dc || [], cover); r.final = [...cover, ...r.hz.add]; }
    return r;
  });
  style = style || task.style;
  let circ = null, err = null;
  try {
    if (style === 'mux') circ = C.layoutMux({ vars: task.vars, sel: task.mux.sel, data: task.mux.data, out: task.outputs[0].name });
    else {
      const consts = outs.filter(o => !o.final.length || o.final.some(t => !/[01]/.test(t)));
      if (consts.length) err = 'A függvény konstans (mindig 0 vagy mindig 1), ehhez nem kell kapu.';
      else if (outs.some(o => o.final.length > 4)) err = (task.hazardCheck && outs.some(o => o.cover.length <= 4) ? 'A hazárdmentes alakhoz 4-nél több tag kell (a hazárd-vizsgálat lépésben látod mindet). ' : '') + 'Ehhez a függvényhez 4-nél több tag kell; a DSCH-ban legfeljebb 4 bemenetű NAND/VAGY kapu van, ezt kaszkádosítani kellene. Válassz egyszerűbb függvényt.';
      else {
        // a hivatalos megoldásokhoz igazodva: a fel nem használt bemenet (pl. A) nem kerül a rajzra
        const used = task.vars.map((_, i) => outs.some(o => o.final.some(t => t[i] !== '-')));
        const pick = t => [...t].filter((_, i) => used[i]).join('');
        circ = C.layout({ vars: task.vars.filter((_, i) => used[i]), outputs: outs.map(o => ({ name: o.name, terms: o.final.map(pick) })), style });
        if (used.includes(false)) circ.unused = task.vars.filter((_, i) => !used[i]);
      }
    }
  } catch (e) { err = 'Nem sikerült a rajzot elkészíteni: ' + e.message; }
  return { n, outs, style, circ, err };
}

/* ---------- K-tábla SVG ---------- */
function kmapSVG(n, vars, out, terms, opts = {}) {
  const Lay = L.kmapLayout(n), cs = 54, ox = 62, oy = 54;
  const W = ox + Lay.cols.length * cs + 14, H = oy + Lay.rows.length * cs + 14;
  const colV = n === 2 ? vars[0] : vars[0] + vars[1], rowV = n === 2 ? vars[1] : n === 3 ? vars[2] : vars[2] + vars[3];
  let g = `<line class="km-diag" x1="${ox - 46}" y1="${oy - 44}" x2="${ox}" y2="${oy}"/>`;
  g += `<text class="km-var" x="${ox - 10}" y="${oy - 30}" text-anchor="end">${colV}</text><text class="km-var" x="${ox - 36}" y="${oy - 4}" text-anchor="middle">${rowV}</text>`;
  Lay.cols.forEach((c, i) => g += `<text class="km-head" x="${ox + i * cs + cs / 2}" y="${oy - 10}" text-anchor="middle">${c}</text>`);
  Lay.rows.forEach((r, i) => g += `<text class="km-head" x="${ox - 12}" y="${oy + i * cs + cs / 2 + 5}" text-anchor="end">${r}</text>`);
  for (let m = 0; m < (1 << n); m++) {
    const p = Lay.pos(m), x = ox + p.c * cs, y = oy + p.r * cs;
    const val = out.ones.includes(m) ? '1' : (out.dc || []).includes(m) ? '–' : (opts.showZeros ? '0' : '');
    g += `<g class="km-cell" data-m="${m}"><rect x="${x}" y="${y}" width="${cs}" height="${cs}"/><text class="km-idx" x="${x + cs - 5}" y="${y + cs - 6}" text-anchor="end">${m}</text><text class="km-val ${val === '1' ? 'one' : val === '–' ? 'dc' : ''}" x="${x + cs / 2 - 4}" y="${y + cs / 2 + 8}" text-anchor="middle">${val}</text></g>`;
  }
  terms.forEach((t, k) => {
    const color = LOOP[k % LOOP.length], ins = 5 + (k % 4) * 3.5;
    L.termRects(t, n).forEach(rc => {
      const x0 = ox + rc.c0 * cs + (rc.openL ? -8 : ins), x1 = ox + (rc.c1 + 1) * cs - (rc.openR ? -8 : ins);
      const y0 = oy + rc.r0 * cs + (rc.openT ? -8 : ins), y1 = oy + (rc.r1 + 1) * cs - (rc.openB ? -8 : ins);
      const r = 12;
      let d;
      if (!rc.openL && !rc.openR && !rc.openT && !rc.openB) d = `M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0}`;
      else {
        // nyitott oldalú hurok (körbefordulás): csak a zárt oldalakat rajzoljuk
        const seg = [];
        if (!rc.openT) seg.push(`M${x0} ${y0} H${x1}`);
        if (!rc.openR) seg.push(`M${x1} ${y0} V${y1}`);
        if (!rc.openB) seg.push(`M${x0} ${y1} H${x1}`);
        if (!rc.openL) seg.push(`M${x0} ${y0} V${y1}`);
        d = seg.join(' ');
      }
      g += `<path class="loop" data-term="${t}" style="--c:${color};--d:${k * 0.35}s" d="${d}"/>`;
    });
  });
  (opts.marks || []).forEach(mk => {
    const p = Lay.pos(mk.m), cx = ox + p.c * cs + cs / 2, cy = oy + p.r * cs + cs / 2;
    g += `<circle class="hzmark" cx="${cx - 2}" cy="${cy}" r="19"/><text class="hzlab" x="${ox + p.c * cs + 5}" y="${oy + p.r * cs + 13}">${mk.label}</text>`;
  });
  return `<svg class="kmap" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Karnaugh-tábla ${esc(out.name)}"><defs><clipPath id="kc${opts.uid || ''}"><rect x="${ox}" y="${oy}" width="${Lay.cols.length * cs}" height="${Lay.rows.length * cs}"/></clipPath></defs>${g.replace(/<path class="loop"/g, `<path clip-path="url(#kc${opts.uid || ''})" class="loop"`)}</svg>`;
}
const termChip = (t, k, vars) => `<span class="chip-term" style="--c:${LOOP[k % LOOP.length]}">${L.termHTML(t, vars)}</span>`;

/* ---------- a megoldás lépései ---------- */
function renderSolution(task, host, opts = {}) {
  const st = { style: opts.style || task.style, sim: {} };
  const draw = () => {
    const S = solve(task, st.style);
    const { n, outs } = S, vars = task.vars;
    const isMux = st.style === 'mux', isNand = st.style === 'nand';
    const steps = [];
    // 0. képletből (ZH-típus)
    if (task.expr) steps.push(['Képletből igazságtábla (behelyettesítés)', exprHTML(task)]);
    // 1. igazságtábla
    let tt = `<div class="tt-wrap"><table class="tt"><thead><tr><th class="idx">#</th>${vars.map(v => `<th>${v}</th>`).join('')}${outs.map(o => `<th class="o">${o.name}</th>`).join('')}</tr></thead><tbody>`;
    for (let m = 0; m < (1 << n); m++) {
      const b = L.bits(m, n);
      tt += `<tr data-m="${m}"><td class="idx">${m}</td>${[...b].map(c => `<td>${c}</td>`).join('')}${outs.map(o => { const v = o.ones.includes(m) ? '1' : (o.dc || []).includes(m) ? '–' : '0'; return `<td class="o v${v === '1' ? 1 : v === '0' ? 0 : 'd'}">${v}</td>`; }).join('')}</tr>`;
    }
    tt += '</tbody></table></div>';
    let mint = '';
    if (task.showMinterm || opts.showMinterm) outs.forEach(o => { mint += `<p class="formula"><b>${o.name}</b>(${vars.join(',')}) = ${o.ones.map(m => L.mintermHTML(m, n, vars)).join(' + ')}</p>`; });
    steps.push(['Igazságtábla', `<p>A sorok sorszáma a bemeneti kombináció decimális értéke, <b>${vars[0]} a legnagyobb helyiérték (MSB)</b>. Ahol a függvény 1, azt a mintermet a specifikáció felsorolja; a „–” közömbös (nem teljesen specifikált) érték.</p>${tt}${mint ? `<h4>Mintermes kanonikus normálalak</h4><p class="hint">Minden 1-es sorhoz egy szorzat: a változó ponált, ha a sorban 1, negált, ha 0 (13. dia).</p>${mint}` : ''}`]);
    // 2. K-tábla
    let km = `<p>Töltsd ki a táblát: a cellák sarkában a minterm sorszáma áll. Az oszlopok/sorok sorrendje <b>00, 01, 11, 10</b> (Gray-kód), így a szomszédos cellák csak egy változóban térnek el – <b>a tábla szélei is szomszédosak</b>.</p><div class="kms">`;
    outs.forEach((o, i) => {
      km += `<figure class="kmfig" data-o="${i}"><figcaption>${o.name}</figcaption><div class="km-host" data-mode="cover">${kmapSVG(n, vars, o, o.cover, { uid: (opts.uid || '') + i })}</div>
        <div class="seg sm" role="group" aria-label="Hurkok"><button data-km="cover" aria-pressed="true">Lefedés</button><button data-km="primes" aria-pressed="false">Összes prímimplikáns</button><button data-km="none" aria-pressed="false">Üres</button></div></figure>`;
    });
    km += '</div>';
    steps.push(['Karnaugh-tábla és hurkok', km]);
    // 3. prímimplikánsok
    let pr = '';
    outs.forEach(o => {
      const m = o.min;
      pr += `<div class="prim"><h4>${o.name} prímimplikánsai</h4><ul class="plist">${m.primes.map(p => {
        const used = o.cover.includes(p), ess = m.essential.includes(p);
        const ms = L.termMinterms(p).filter(x => o.ones.includes(x) || (o.dc || []).includes(x));
        return `<li class="${used ? 'used' : 'unused'}"><span class="pt">${L.termHTML(p, vars)}</span><span class="pm">(${ms.join(', ')})</span><span class="badge">${ess ? 'lényeges' : used ? 'kell a lefedéshez' : 'redundáns'}</span></li>`;
      }).join('')}</ul>`;
      const extra = o.cover.filter(t => !m.primes.includes(t));
      if (extra.length) pr += `<p class="hint">Közös implikáns a másik kimenettel: ${extra.map(t => L.termHTML(t, vars)).join(', ')} – nem prímimplikánsa ${o.name}-nek, de a közös kapu miatt ezt használjuk.</p>`;
      pr += '</div>';
    });
    pr = `<p><b>Prímimplikáns</b>: a lehető legnagyobb hurok (2, 4, 8 cella), amelyből már nem hagyható el változó. <b>Lényeges</b> az a prímimplikáns, amely egyedül fed le egy mintermet (megkülönböztetett minterm, 22. dia). A minimális lefedés: az összes lényeges, plusz a lehető legkevesebb további, hogy minden 1-es le legyen fedve. A közömbös cellákat nem kötelező lefedni.</p><div class="prims">${pr}</div>`;
    if (task.showQuine) pr += quineHTML(task, outs[0], vars);
    steps.push(['Prímimplikánsok és lefedés', pr]);
    // 4. egyszerűsített alak
    let fm = outs.map(o => `<p class="formula big"><b>${o.name}</b> = ${o.cover.map((t, k) => termChip(t, k, vars)).join(' + ')}</p>`).join('');
    fm += `<p class="hint">Kiolvasás: egy hurokban az a változó marad meg, amelyik a hurok minden cellájában ugyanannyi: ha 1, ponáltan, ha 0, negáltan. Ami változik, az kiesik.</p>`;
    steps.push(['Egyszerűsített függvény', fm]);
    if (task.hazardCheck) steps.push(['Hazárd-vizsgálat és hazárdmentesítés', hazardGenHTML(S, task, opts.uid || 'x')]);
    // 5. átalakítás
    if (isMux) {
      const D = task.mux.data;
      steps.push(['Multiplexer programozása', `<p>MPX 4-1: a címző bemenetekre a változók kerülnek (<b>S1 = ${task.mux.sel[0]}</b>, <b>S0 = ${task.mux.sel[1]}</b>). Minden címhez (= igazságtábla-sorhoz) a megfelelő adatbemenetre azt az értéket kötjük, amit a függvény abban a sorban ad.</p>
        <table class="tt small"><thead><tr><th>S1=${task.mux.sel[0]}</th><th>S0=${task.mux.sel[1]}</th><th>Y</th><th>bekötés</th></tr></thead><tbody>${[0, 1, 2, 3].map(i => `<tr><td>${i >> 1}</td><td>${i & 1}</td><td>D${i}</td><td class="o">${D[i] === '1' ? '1 (VDD)' : D[i] === '0' ? '0 (VSS)' : esc(D[i])}</td></tr>`).join('')}</tbody></table>`]);
    } else if (isNand) {
      steps.push(['Átalakítás NAND kapukra (De Morgan)', `<p>Kétszer tagadjuk a függvényt (ettől nem változik), majd a belső tagadást a De Morgan-azonossággal szétbontjuk: <i>a VAGY tagadása = a tagadások ÉS-e</i> (37. dia).</p>${outs.map(o => `<p class="formula big"><b>${o.name}</b> = ${L.nandHTML(o.final, vars)}</p>`).join('')}
        <p>Ebből olvasható ki a kapuszintű terv: <b>minden szorzattag egy NAND kapu</b> (első szint), és ezek kimenetei egy <b>közös NAND kapuba</b> mennek (második szint). Az egyetlen literálból álló tagot nem kell kapuval tagadni: annak <b>negáltja</b> megy közvetlenül a kimeneti NAND-ra.</p>
        <p class="hint">Ha csak NAND kapud van: az inverter is megépíthető egy NAND kapuból, ha a két bemenetét összekötöd (A·A = A, így NAND(A,A) = A̅).</p>`]);
    } else {
      steps.push(['ÉS–VAGY alak', `<p>A diák rajzain (16., 57–58. dia) a hálózat ÉS kapukból (szorzatok) és egy VAGY kapuból (összeg) áll, a negált változókat inverter adja.</p>${outs.map(o => `<p class="formula big"><b>${o.name}</b> = ${L.sopHTML(o.final, vars)}</p>`).join('')}<p class="hint">ZH-n figyeld meg, milyen kaput kér a feladat! NAND-ra a fenti gombbal válthatsz.</p>`]);
    }
    // hazárd
    if (task.hazard) steps.push(['Statikus hazárd', hazardHTML(task, vars)]);
    // 6. papíron
    if (S.err) steps.push(['Papíron', `<p class="warn">${esc(S.err)}</p>`]);
    else {
      steps.push(['Papíron (ZH-rajz)', `${drawSteps(S, task)}<div class="circ-host paper-host" data-sim>${C.toSVG(S.circ, 'paper')}</div><p class="hint">Koppints a bemenetekre (A, B, …) a rajzon: <span class="c1">piros = 1</span>, <span class="c0">kék = 0</span>.</p>`]);
      // 7. DSCH
      steps.push(['DSCH 3.5-ben', dschHTML(S, task) + `<div class="circ-host dsch-host" data-sim>${C.toSVG(S.circ, 'dsch', { scale: 2 })}</div><div class="dl-row"><button class="btn main" data-dl>Kész DSCH fájl letöltése (.sch)</button><span class="hint">Tedd a DSCH3.5 mappába, majd <b>File → Open</b>. A fájlt ez az oldal generálja; ha a DSCH-d nem nyitná meg, a fenti lépésekkel pár perc alatt megrajzolod.</span></div>`]);
      // 8. ellenőrzés
      steps.push(['Ellenőrzés szimulációval', checkHTML(S, task)]);
    }
    host.innerHTML = `${opts.noToggle || isMux || task.style === 'mux' ? '' : `<div class="style-toggle seg" role="group" aria-label="Megvalósítás"><button data-style="nand" aria-pressed="${isNand}">NAND–NAND</button><button data-style="andor" aria-pressed="${!isNand}">ÉS–VAGY</button></div>`}
      <ol class="steps">${steps.map(([h, b], i) => `<li class="step" id="${(opts.uid || 'x')}s${i + 1}"><div class="step-n">${i + 1}</div><div class="step-b"><h3>${h}</h3>${b}</div></li>`).join('')}</ol>`;
    wire(S);
    observeDraw(host);
  };
  const wire = (S) => {
    $$('[data-style]', host).forEach(b => b.onclick = () => { st.style = b.dataset.style; draw(); });
    $$('.kmfig', host).forEach(fig => {
      const o = S.outs[+fig.dataset.o];
      $$('[data-km]', fig).forEach(b => b.onclick = () => {
        $$('[data-km]', fig).forEach(x => x.setAttribute('aria-pressed', x === b));
        const terms = b.dataset.km === 'cover' ? o.cover : b.dataset.km === 'primes' ? o.min.primes : [];
        $('.km-host', fig).innerHTML = kmapSVG(S.n, task.vars, o, terms, { uid: (opts.uid || '') + fig.dataset.o + b.dataset.km });
        observeDraw(fig, true);
      });
    });
    if (!S.circ) return;
    const dl = $('[data-dl]', host);
    if (dl) dl.onclick = () => {
      const name = (task.file || task.id || 'feladat').replace(/[^a-z0-9_-]/gi, '_') + '.sch';
      const blob = new Blob([C.toSch(S.circ, name)], { type: 'text/plain' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    // élő szimuláció
    const vals = {}; task.vars.forEach(v => vals[v] = 0);
    const apply = () => {
      const v = C.evaluate(S.circ, vals);
      $$('[data-sim] .w', host).forEach(w => { const x = v[w.dataset.net]; w.classList.toggle('h', x === 1); w.classList.toggle('l', x === 0); });
      $$('[data-sim] .led', host).forEach(e => e.classList.toggle('on', v[e.dataset.net] === 1));
      $$('[data-sim] [data-in]', host).forEach(e => e.classList.toggle('on', vals[e.dataset.in] === 1));
      $$('.chk-row', host).forEach(r => r.classList.toggle('cur', +r.dataset.m === task.vars.reduce((s, x) => s * 2 + vals[x], 0)));
      $$('[data-curin]', host).forEach(e => e.textContent = task.vars.map(x => vals[x]).join(''));
      $$('[data-curout]', host).forEach(e => { const o = S.outs[+e.dataset.curout]; e.textContent = v['out_' + o.name]; e.className = 'cur-val v' + v['out_' + o.name]; });
    };
    $$('[data-sim] [data-toggle]', host).forEach(el => { el.style.cursor = 'pointer'; el.onclick = () => { const k = el.dataset.toggle; vals[k] = 1 - vals[k]; apply(); }; });
    $$('[data-tog]', host).forEach(el => el.onclick = () => { const k = el.dataset.tog; vals[k] = 1 - vals[k]; apply(); });
    $$('.chk-row', host).forEach(r => r.onclick = () => { const m = +r.dataset.m; task.vars.forEach((x, i) => vals[x] = (m >> (task.vars.length - 1 - i)) & 1); apply(); r.classList.add('seen'); });
    const all = $('[data-runall]', host);
    if (all) all.onclick = async () => {
      all.disabled = true;
      for (let m = 0; m < (1 << task.vars.length); m++) { task.vars.forEach((x, i) => vals[x] = (m >> (task.vars.length - 1 - i)) & 1); apply(); const r = $(`.chk-row[data-m="${m}"]`, host); if (r) r.classList.add('seen'); await new Promise(res => setTimeout(res, reduce ? 60 : 380)); }
      all.disabled = false; const ok = $$('.chk-row', host).every(r => r.dataset.ok === '1');
      if (ok && window.confettiBurst) window.confettiBurst(all);
    };
    apply();
    // hazárd diagram
    $$('[data-haz]', host).forEach(el => el.innerHTML = timingSVG(task, el.dataset.haz === 'fix'));
    $$('[data-hzsel]', host).forEach(b => b.onclick = () => {
      const box = b.closest('.hzbox'), o = S.outs[+box.dataset.o], h = o.hz.hazards[+b.dataset.hzsel];
      $$('[data-hzsel]', box).forEach(x => x.setAttribute('aria-pressed', x === b));
      $('.hz-timing', box).innerHTML = hazardTimingHTML(task, o, h);
      observeDraw(box, true);
    });
    $$('.hzbox', host).forEach(box => { const b = $('[data-hzsel]', box); if (b) b.click(); });
  };
  draw();
}

/* képlet → mintermek: tagonként */
function exprHTML(task) {
  const r = L.fromExpr(task.expr), vars = r.vars, n = r.n, oname = task.outputs[0].name;
  const subset = (a, b) => a.length && a.every(x => b.includes(x));
  const rows = r.terms.map((t, k) => {
    let how;
    if (t.product === 'zero') how = 'ellentmondó szorzat (pl. A·A̅), mindig 0';
    else if (t.product) {
      const fixed = [...t.product].map((c, i) => c === '-' ? null : `${vars[i]} = ${c}`).filter(Boolean).join(', ');
      const free = [...t.product].map((c, i) => c === '-' ? vars[i] : null).filter(Boolean);
      how = `1, ha ${fixed}${free.length ? `; ${free.join(', ')} bármi → ${t.ms.length} sor` : ' → 1 sor'}`;
    } else how = 'nem egyszerű szorzat: soronként kiértékelve (vagy előbb De Morgan)';
    const absorbed = r.terms.some((u, j) => j !== k && subset(t.ms, u.ms) && (u.ms.length > t.ms.length || j < k));
    return `<tr><td class="f">${t.html}</td><td>${how}</td><td class="o">${t.ms.map(m => `${m}<sub>${L.bits(m, n)}</sub>`).join(', ') || '–'}${absorbed ? ' <span class="badge">elnyelt</span>' : ''}</td></tr>`;
  }).join('');
  return `<p class="formula big"><b>${oname}</b> = ${r.html}</p>
    <p>Nézd meg tagonként, <b>melyik sorban (bemeneti kombinációban) lesz 1</b>. Egy szorzattag akkor 1, ha minden betűje 1: a ponált változó 1, a felülvonásos (negált) változó 0 kell legyen. Ami a tagból hiányzik, az bármi lehet, ezért egy hiányzó változó 2, két hiányzó 4 sort jelent. A ${vars.join(',')} sorrendben ${vars[0]} az MSB: a sor sorszáma = ${vars.map((v, i) => `${1 << (n - 1 - i)}·${v}`).join(' + ')}.</p>
    <div class="tt-wrap"><table class="tt expr-t"><thead><tr><th>tag</th><th>mikor 1?</th><th class="o">mintermek (${vars.join('')})</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>A VAGY miatt ${oname} ott 1, ahol <b>legalább egy</b> tag 1 – a halmazok uniója:</p>
    <p class="formula"><b>${oname}</b>(1) = (${task.outputs[0].ones.join(', ')})</p>
    ${r.terms.some((t, k) => r.terms.some((u, j) => j !== k && subset(t.ms, u.ms))) ? '<p class="hint">„Elnyelt” tag: minden mintermje benne van egy másik tagban, ezért elhagyható (elnyelési szabály: X + XY = X). Ezt a K-tábla magától kiszűri.</p>' : ''}`;
}

function quineHTML(task, o, vars) {
  const n = task.vars.length, { steps, primes } = o.min;
  const cols = steps.map((col, i) => `<div class="qcol"><h5>${['I.', 'II.', 'III.', 'IV.'][i] || i + 1}</h5>${col.map(t => `<div class="qt ${primes.includes(t) ? 'p' : ''}"><span>(${L.termMinterms(t).filter(m => o.ones.includes(m) || (o.dc || []).includes(m)).join(',')})</span> ${L.termHTML(t, vars)}${primes.includes(t) ? '' : ' ✓'}</div>`).join('')}</div>`).join('');
  const chart = `<table class="tt small"><thead><tr><th></th>${o.ones.map(m => `<th>${m}</th>`).join('')}</tr></thead><tbody>${primes.map(p => `<tr><td class="pt">${L.termHTML(p, vars)}</td>${o.ones.map(m => `<td>${L.covers(p, m) ? (o.min.distinguished[m] === p ? '⊛' : '*') : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return `<h4>Quine-módszerrel (22–25. dia)</h4><p class="hint">1. lépés: az egy változóban eltérő termeket összevonjuk (✓ = felhasználva). Ami nem vonható tovább össze, az prímimplikáns.</p><div class="quine">${cols}</div><p class="hint">2. lépés: prímimplikáns-táblázat. ⊛ = megkülönböztetett minterm (csak egy prímimplikáns fedi le) → az a prímimplikáns lényeges.</p>${chart}`;
}

function drawSteps(S, task) {
  const c = S.circ, inv = c.syms.filter(s => s.role === 'inv').map(s => task.vars[s.v]);
  if (S.style === 'mux') return `<ol class="howto"><li>Rajzold fel a multiplexert téglalapként (MPX 4-1), bal oldalon a D0…D3 adatbemenetekkel és az S1, S0 címző bemenetekkel, jobb oldalon az Y kimenettel.</li><li>Az S1-re a(z) <b>${task.mux.sel[0]}</b>, az S0-ra a(z) <b>${task.mux.sel[1]}</b> változót kösd.</li><li>Az adatbemenetekre írd a konstansokat (vagy változót) a táblázat szerint: ${task.mux.data.map((d, i) => `D${i} = ${esc(d)}`).join(', ')}.</li><li>Az Y kimenet a függvény: ${S.outs[0].name}.</li></ol>`;
  const g1 = c.syms.filter(s => s.role === 'g1'), g2 = c.syms.filter(s => s.role === 'g2');
  const gname = s => (S.style === 'nand' ? 'NAND' : s.op === 'or' ? 'VAGY' : 'ÉS');
  return `<ol class="howto">
    <li>Bal oldalra írd fel a bemeneteket (${task.vars.join(', ')}), és húzz mindegyikből egy függőleges vezetéket („sín”).</li>
    ${inv.length ? `<li>A negált változókhoz (${inv.map(v => v + '̅').join(', ')}) tegyél egy-egy invertert: <b>„1” feliratú doboz, a kimenetén kis körrel</b>. A kimenetéből is sín indul.</li>` : ''}
    <li>Első szint: ${g1.length} db ${S.style === 'nand' ? 'NAND' : 'ÉS'} kapu – <b>„&amp;” feliratú doboz${S.style === 'nand' ? ', kimenetén körrel' : ''}</b>, minden szorzattaghoz egy: ${S.circ.NL.terms.filter(e => e.kind === 'gate').map(e => L.termHTML(e.t, S.circ.spec.vars)).join(', ')}.</li>
    <li>A kapuk bemeneteit kösd a megfelelő sínre. Ahol egy sínről leágazol, oda tegyél <b>pöttyöt</b>. Pötty nélküli keresztezés = nincs összeköttetés.</li>
    ${S.circ.NL.terms.some(e => e.kind === 'pass') ? `<li>Az egyliterálos tag(ok)nál nincs első szintű kapu: ${S.style === 'nand' ? '<b>a literál negáltja</b>' : 'a literál'} megy közvetlenül a kimeneti kapura.</li>` : ''}
    <li>Második szint: ${g2.map(s => `${s.op === 'not' ? 'egy inverter' : `egy ${s.inNets.length} bemenetű ${gname(s)} kapu`}`).join(' és ')}, a kimenete ${S.outs.map(o => o.name).join(', ')}.${S.outs.length > 1 ? ' A közös tag kapuját csak egyszer rajzold meg, a kimenetét kösd mindkét kimeneti kapura!' : ''}</li>
    ${S.circ.unused ? `<li>A(z) <b>${S.circ.unused.join(', ')}</b> bemenet a végső függvényben nem szerepel, ezért nem kell rá gomb (a hivatalos megoldás is elhagyja).</li>` : ''}
    <li>Írd mellé a végső függvényt: ${S.outs.map(o => `${o.name} = ${L.sopHTML(o.final, task.vars)}`).join('; ')}.</li></ol>`;
}

function dschHTML(S, task) {
  const c = S.circ;
  const cnt = {}; c.syms.forEach(s => cnt[s.key] = (cnt[s.key] || 0) + 1);
  const nm = { nand2: '2 bemenetű NAND', nand3: '3 bemenetű NAND', nand4: '4 bemenetű NAND', and2: '2 bemenetű AND', and3: '3 bemenetű AND', and4: '4 bemenetű AND', or2: '2 bemenetű OR', or3: '3 bemenetű OR', or4: '4 bemenetű OR', inv: 'Inv (inverter)' };
  const gates = Object.entries(cnt).filter(([k]) => nm[k]).map(([k, v]) => `<b>${v} db ${nm[k]}</b>`).join(', ');
  const tt = c.spec ? c.spec.vars.length : task.vars.length, iv = c.spec ? c.spec.vars : task.vars;
  return `<ol class="howto dsch">
    <li><b>Indítás:</b> csomagold ki a DSCH3.5 mappát, és futtasd a <code>DSCH3.5\\system\\Dsch35.exe</code>-t. <b>File → New</b>. Jobb oldalt a <b>Symbol Library</b> ablak (Basic fül) tartalmazza az elemeket – ha nem látod, nyisd meg a menüből.</li>
    <li><b>Bemenetek:</b> a Symbol Library első ikonja a <b>Button</b> (nyomógomb). Tegyél le ${tt} gombot egymás alá a bal szélre: ${iv.join(', ')}. (Átnevezés: dupla kattintás a gombra – nem kötelező, de segít.)</li>
    ${S.style === 'mux' ? `<li><b>Multiplexer:</b> <b>Insert → User Symbol</b>, majd tallózd ki a <code>DSCH3.5\\RT_LEV_SYMBOLS\\MPX4_1.sym</code> fájlt (a tanszéki MPX 4-1). Lábai: S1, S0 (címzés), D0…D3 (adat), Y (kimenet).</li>
    <li><b>Konstansok:</b> a Symbol Library első sorában a <b>VDD</b> (logikai 1, felfelé mutató nyíl) és a <b>VSS</b> (logikai 0, föld) szimbólum. Kösd a D bemenetekre: ${task.mux.data.map((d, i) => `D${i} → ${d === '1' ? 'VDD' : d === '0' ? 'VSS' : esc(d)}`).join(', ')}.</li>` : `<li><b>Kapuk:</b> ${gates}. Az inverter a háromszög alakú <b>Inv</b>, a kapukat a NAND / AND / OR sorokból választhatod (az ikon fölé víve kiírja a nevét).</li>`}
    <li><b>Kimenet:</b> ${S.outs.length} db <b>LED</b> (light) – a gombok alatti sorban. Logikai 1-nél pirosan világít.</li>
    <li><b>Huzalozás:</b> a <b>Line</b> eszközzel (alapértelmezett) nyomd le az egeret egy lábon, húzd a másikig és engedd el. Elágazást egy meglévő vezeték végpontjáról vagy egy lábról indíts. <b>Két keresztező vezeték nem kapcsolódik össze</b>, csak ha ott ér véget az egyik, vagy a <b>Connect</b> ikonnal összekötöd.</li>
    <li><b>Ellenőrzés:</b> <b>Simulate → Check Floating Lines</b> – kiírja a bekötetlen lábakat.</li>
    <li><b>Szimuláció:</b> <b>Simulate → Start Simulation</b> (vagy a lejátszás ikon). Kattints a gombokra (piros = 1), és figyeld a LED-et. Menj végig az igazságtábla minden során (lent, a 8. lépésben).</li>
    <li><b>Profi tipp:</b> <b>Simulate → Circuit Testing – Fault Simulation</b> → <b>Logic Simulation</b> → <b>Extract Truth-table</b>: a DSCH maga tölti ki a hálózat igazságtábláját – vesd össze az 1. lépés táblájával!</li>
    <li><b>Mentés:</b> <b>File → Save As</b> → pl. <code>${esc(task.id || 'feladat')}.sch</code>.</li></ol>
    <p class="hint">Így néz ki a kész kapcsolás DSCH-ban (IEEE-szimbólumokkal). Erre is rákattinthatsz: a gombok kapcsolnak.</p>`;
}

function checkHTML(S, task) {
  const n = task.vars.length;
  const rows = [];
  for (let m = 0; m < (1 << n); m++) {
    const a = {}; task.vars.forEach((x, i) => a[x] = (m >> (n - 1 - i)) & 1);
    const v = C.evaluate(S.circ, a);
    const cells = S.outs.map(o => { const exp = o.ones.includes(m) ? 1 : (o.dc || []).includes(m) ? '–' : 0; const got = v['out_' + o.name]; const ok = exp === '–' || exp === got; return { exp, got, ok }; });
    rows.push(`<tr class="chk-row" data-m="${m}" data-ok="${cells.every(c => c.ok) ? 1 : 0}"><td class="idx">${m}</td><td class="mono">${L.bits(m, n)}</td>${cells.map(c => `<td class="mono">${c.exp}</td><td class="mono v${c.got}">${c.got}</td><td>${c.ok ? '✓' : '✗'}</td>`).join('')}</tr>`);
  }
  return `<p>Kattints egy sorra: a rajzon beállnak a bemenetek, és látod, mit mutat a LED. DSCH-ban pontosan ezt kell látnod, amikor a gombokat ugyanígy állítod.</p>
    <div class="sim-bar"><span>Bemenet: <b class="mono" data-curin></b></span>${S.outs.map((o, i) => `<span>${o.name} = <b data-curout="${i}"></b></span>`).join('')}<span class="togs">${task.vars.map(v => `<button class="tog" data-tog="${v}">${v}</button>`).join('')}</span><button class="btn" data-runall>Összes sor lejátszása</button></div>
    <div class="tt-wrap"><table class="tt chk"><thead><tr><th class="idx">#</th><th>${task.vars.join('')}</th>${S.outs.map(o => `<th>${o.name} elvárt</th><th>${o.name} kapott</th><th></th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

/* ---------- általános hazárd-vizsgálat (ZH-típus) ---------- */
function hazardGenHTML(S, task, uid) {
  const vars = task.vars, n = vars.length;
  return S.outs.map((o, oi) => {
    const hz = o.hz.hazards, add = o.hz.add;
    const method = `<p><b>Módszer (statikus 1-es hazárd, ÉS–VAGY / NAND–NAND hálózat):</b> rajzold be a K-táblába a minimális lefedés hurkait. Keress <b>két szomszédos 1-est</b> (egy változóban térnek el), amelyek <b>különböző hurokban</b> vannak, és <b>nincs olyan hurok, amely mindkettőt tartalmazza</b>. Minden ilyen határ egy hazárd: ha ott csak az az egy változó vált, a kimenetnek 1-ben kellene maradnia, de az inverter késleltetése miatt egy pillanatra mindkét szorzattag 0 lesz → a kimeneten rövid 0 impulzus (tüske).</p>
      <p><b>Közömbösök:</b> a hurokba bevont közömbös („–”) cellák a kész hálózatban 1-et adnak, ezért a vizsgálatnál <b>1-esnek számítanak</b> – az ő határukon is lehet hazárd, azt is le kell fedni. A hurokba be nem vont közömbös 0-nak számít.</p>
      <p><b>Kiküszöbölés:</b> minden ilyen szomszédos párt fedj le egy <b>plusz (redundáns) hurokkal</b> – ez a két cellát összekötő prímimplikáns. Logikailag felesleges, de a változás alatt is 1-ben tartja a kimenetet.</p>`;
    if (!hz.length) return `<div class="hzbox" data-o="${oi}">${method}
      <div class="kms"><figure class="kmfig"><figcaption>${o.name} = ${L.sopHTML(o.cover, vars)}</figcaption>${kmapSVG(n, vars, o, o.cover, { uid: uid + 'hz0' + oi })}</figure></div>
      <p class="ok-box"><b>Nincs statikus hazárd.</b> Minden szomszédos 1-es pár közös hurokban van (vagy nincs szomszédos 1-es pár két különböző hurok között), így egyetlen bemenet változásakor sem lesz tüske. A hálózat így hazárdmentes, nem kell plusz tag.</p>
      <p class="hint">Ha egyszerre <b>több</b> bemenet változik, az funkcionális hazárd – az redundáns taggal nem szüntethető meg (csak szinkronizálással).</p></div>`;
    const marks = []; hz.forEach((h, k) => { marks.push({ m: h.a, label: 'H' + (k + 1) }); marks.push({ m: h.b, label: 'H' + (k + 1) }); });
    const rows = hz.map((h, k) => {
      const ta = o.cover.find(t => L.covers(t, h.a)), tb = o.cover.find(t => L.covers(t, h.b));
      const fix = [...o.cover, ...add].find(t => L.covers(t, h.a) && L.covers(t, h.b));
      const ba = L.bits(h.a, n), bb = L.bits(h.b, n), v = vars[h.varIdx];
      const fixed = vars.filter((_, i) => i !== h.varIdx).map((x, i2) => { const i = vars.indexOf(x); return `${x}=${ba[i]}`; }).join(', ');
      return `<tr><td><b>H${k + 1}</b></td><td class="mono">${h.a} (${ba}) ↔ ${h.b} (${bb})</td><td><b>${v}</b> vált, ${fixed}</td><td>${L.termHTML(ta, vars)} | ${L.termHTML(tb, vars)}</td><td class="o">${L.termHTML(fix, vars)}</td></tr>`;
    }).join('');
    return `<div class="hzbox" data-o="${oi}">${method}
      <h4>1. Szomszédos 1-esek két hurok határán</h4>
      <div class="kms"><figure class="kmfig"><figcaption>hazárdos: ${o.name} = ${L.sopHTML(o.cover, vars)}</figcaption>${kmapSVG(n, vars, o, o.cover, { uid: uid + 'hza' + oi, marks })}</figure>
      <figure class="kmfig"><figcaption>hazárdmentes: ${o.name} = ${L.sopHTML(o.final, vars)}</figcaption>${kmapSVG(n, vars, o, o.final, { uid: uid + 'hzb' + oi })}</figure></div>
      <div class="tt-wrap"><table class="tt expr-t"><thead><tr><th></th><th>cellapár</th><th>kritikus bemenetváltozás</th><th>külön hurkok</th><th class="o">plusz tag</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="hint">A táblán a hazárdos párok szaggatott körrel (H1, H2, …) jelölve. A tábla szélei is szomszédosak! ${hz.length > add.length ? 'Egy plusz tag több hazárdot is lefedhet.' : ''}</p>
      <h4>2. Hazárdmentes függvény</h4>
      <p class="formula big"><b>${o.name}</b> = ${o.final.map((t, k) => termChip(t, k, vars)).join(' + ')}</p>
      <p>A ${add.map(t => L.termHTML(t, vars)).join(', ')} tag ${add.length > 1 ? 'ok' : ''} logikailag redundáns (az igazságtábla nem változik), de ${add.length > 1 ? 'ezek' : 'ez'} nélkül a hálózat hazárdos. <b>A rajzot (és a DSCH-t) már ezzel a bővített alakkal készítjük.</b></p>
      <h4>3. Idődiagram (minden kapu 1 egység késleltetésű)</h4>
      ${hz.length > 1 ? `<div class="seg sm" role="group" aria-label="Hazárd kiválasztása">${hz.map((_, k) => `<button data-hzsel="${k}" aria-pressed="${k === 0}">H${k + 1}</button>`).join('')}</div>` : `<button data-hzsel="0" hidden></button>`}
      <div class="hz-timing"></div></div>`;
  }).join('');
}
function hazardTimingHTML(task, o, h) {
  const vars = task.vars, n = vars.length, v = vars[h.varIdx];
  const toArr = m => vars.map((_, i) => (m >> (n - 1 - i)) & 1);
  const run = (terms, from, to) => {
    const c = C.layout({ vars, outputs: [{ name: o.name, terms }], style: 'andor' });
    const a = {}, b = {}; vars.forEach((x, i) => { a[x] = from[i]; b[x] = to[i]; });
    return { c, s: C.timing(c, a, b, 11, 2) };
  };
  // az az irány, amelyben a tüske látszik
  let from = toArr(h.a), to = toArr(h.b);
  if (!run(o.cover, from, to).s['out_' + o.name].includes(0)) [from, to] = [to, from];
  const svg = (terms, fixed) => {
    const { c, s } = run(terms, from, to);
    const rows = [{ net: v, label: v }, ...(s[v + "'"] ? [{ net: v + "'", label: v + '̅' }] : []), ...c.NL.terms.map(e => ({ net: e.netOut, label: L.termText(e.t, vars) })), { net: 'out_' + o.name, label: o.name }];
    const step = 34, rh = 30, lw = 62, W = lw + step * 11 + 10, H = rows.length * rh + 26;
    let g = '';
    for (let t = 0; t <= 11; t++) g += `<line class="tgrid" x1="${lw + t * step}" y1="4" x2="${lw + t * step}" y2="${H - 18}"/>`;
    rows.forEach((r, i) => {
      const y0 = 10 + i * rh, hi = y0 + 4, lo = y0 + rh - 10, arr = s[r.net] || [];
      let d = `M${lw} ${arr[0] ? hi : lo}`;
      arr.forEach((x, t) => { d += ` V${x ? hi : lo} H${lw + (t + 1) * step}`; });
      const glitch = r.net === 'out_' + o.name && arr.includes(0);
      g += `<text class="tlab" x="${lw - 8}" y="${y0 + rh / 2 + 2}" text-anchor="end">${r.label}</text><path class="tw ${r.net.startsWith('out_') ? 'f' : ''} ${glitch ? 'glitch' : ''}" d="${d}"/>`;
    });
    g += `<text class="tlab sm" x="${lw + 2 * step}" y="${H - 4}" text-anchor="middle">${from.join('')}→${to.join('')}</text>`;
    const bad = s['out_' + o.name].includes(0);
    return `<figure><figcaption>${fixed ? `A plusz taggal (${L.termText(o.final.filter(t => !o.cover.includes(t)).find(t => L.covers(t, h.a) && L.covers(t, h.b)) || '', vars)}): ${bad ? 'még tüske ✗' : `${o.name} végig 1 – nincs hazárd ✓`}` : `Minimális (hazárdos) alak: ${o.name}-en rövid 0 impulzus ✗`}</figcaption><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="tsvg">${g}</svg></figure>`;
  };
  return `<p><b>${vars.join('')} = ${from.join('')} → ${to.join('')}</b> (csak ${v} változik, ${o.name}-nek végig 1-nek kellene lennie). A ${v}-t ponáltan tartalmazó tag azonnal kikapcsol, a ${v}̅-t tartalmazó viszont az inverter késése miatt csak egy lépéssel később kapcsol be – közben egyik tag sem 1, ezért ${o.name} egy pillanatra 0. (A másik irányban, ${v} 0→1-nél a két tag átfed, ott ennél a modellnél nem látszik tüske, de a valóságban a késleltetések arányától függ – ZH-n mindkét irányt hazárdosnak tekintjük.)</p>
    <div class="timings">${svg(o.cover, false)}${svg(o.final, true)}</div>`;
}

function hazardHTML(task, vars) {
  const h = task.hazard, n = vars.length;
  const from = h.from.join(''), to = h.to.join('');
  const o = task.outputs[0];
  return `<p>${esc(task.notes[0])}</p>
    <div class="kms"><figure class="kmfig"><figcaption>hazárdos: ${L.sopHTML(h.base[0], vars)}</figcaption>${kmapSVG(n, vars, o, h.base[0], { uid: 'hz1' })}</figure>
    <figure class="kmfig"><figcaption>hazárdmentes: ${L.sopHTML(task.cover[0], vars)}</figcaption>${kmapSVG(n, vars, o, task.cover[0], { uid: 'hz2' })}</figure></div>
    <h4>Idődiagram a ${from} → ${to} átmenetnél (minden kapu 1 egység késleltetésű)</h4>
    <div class="timing" data-haz="base"></div><div class="timing" data-haz="fix"></div>
    <p class="hint">${esc(task.notes[1])}</p>`;
}
function timingSVG(task, fixed) {
  const h = task.hazard, vars = task.vars;
  const terms = fixed ? task.cover[0] : h.base[0];
  const c = C.layout({ vars, outputs: [{ name: 'F', terms }], style: 'andor' });
  const a = {}, b = {}; vars.forEach((x, i) => { a[x] = h.from[i]; b[x] = h.to[i]; });
  const s = C.timing(c, a, b, 11, 2);
  const tl = c.NL.terms.map(e => ({ net: e.netOut, label: L.termText(e.t, vars) }));
  const rows = [{ net: 'A', label: 'A' }, { net: "A'", label: 'A̅' }, ...tl, { net: 'out_F', label: 'F' }];
  const step = 34, rh = 30, lw = 54, W = lw + step * 11 + 10, H = rows.length * rh + 26;
  let g = '';
  for (let t = 0; t <= 11; t++) g += `<line class="tgrid" x1="${lw + t * step}" y1="4" x2="${lw + t * step}" y2="${H - 18}"/>`;
  rows.forEach((r, i) => {
    const y0 = 10 + i * rh, hi = y0 + 4, lo = y0 + rh - 10;
    const arr = s[r.net] || [];
    let d = `M${lw} ${arr[0] ? hi : lo}`;
    arr.forEach((v, t) => { const y = v ? hi : lo; d += ` V${y} H${lw + (t + 1) * step}`; });
    const glitch = r.net === 'out_F' && arr.includes(0);
    g += `<text class="tlab" x="${lw - 8}" y="${y0 + rh / 2 + 2}" text-anchor="end">${r.label}</text><path class="tw ${r.net === 'out_F' ? 'f' : ''} ${glitch ? 'glitch' : ''}" d="${d}"/>`;
  });
  g += `<text class="tlab sm" x="${lw + 2 * step}" y="${H - 4}" text-anchor="middle">${h.from.join('')}→${h.to.join('')}</text>`;
  return `<figure><figcaption>${fixed ? 'A redundáns BC̅ taggal: F végig 1 – nincs hazárd ✓' : 'Hazárdos változat: F-en rövid 0 impulzus ✗'}</figcaption><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="tsvg">${g}</svg></figure>`;
}

/* ---------- rajz animáció: stroke-dasharray/dashoffset a valódi hosszal (WAAPI), amikor láthatóvá válik ---------- */
let io;
function drawSvg(svg) {
  if (svg.dataset.drawn) return; svg.dataset.drawn = 1;
  const els = $$('.w, .loop, .tw, .body, .sym line', svg);
  els.forEach((el, i) => {
    let len = 0; try { len = el.getTotalLength(); } catch {}
    if (!len) return;
    const delay = Math.min(i * 14, 1100) + (el.classList.contains('loop') ? 250 : 0);
    el.animate([{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], { duration: el.classList.contains('loop') ? 650 : 520, delay, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'backwards' });
  });
  $$('.km-val, .sym-t, .lab, .dot, .led, .inpad', svg).forEach((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 200 + Math.min(i * 10, 600), fill: 'backwards' }));
}
function observeDraw(root, now) {
  const targets = $$('.circ, .kmap, .tsvg', root);
  if (reduce || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  io ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { drawSvg(e.target); io.unobserve(e.target); } }), { threshold: .15 });
  targets.forEach(t => now ? drawSvg(t) : io.observe(t));
}

/* ---------- nézetek ---------- */
function renderHome() {
  const v = $('#view');
  const demo = window.TASKS[0], S = solve(demo, 'nand');
  v.innerHTML = `<section class="hero">
      <div class="hero-txt">
        <h1>Rajzold le papíron,<br>aztán építsd meg <span class="nowrap">DSCH-ban.</span></h1>
        <p class="lead">A kombinációs hálózatok gyakorlati ZH-feladatai (1–66. dia) lépésről lépésre: igazságtábla → Karnaugh-tábla → egyszerűsítés → NAND-alak → kapuszintű rajz → DSCH 3.5 → ellenőrzés. Minden feladathoz letölthető, kész <code>.sch</code> fájl.</p>
        <div class="hero-cta"><a class="btn main" href="#/feladat/zh1">Kezdd a ZH-feladattal</a><a class="btn" href="#/gyakorlo">Saját függvény megoldása</a></div>
      </div>
      <div class="hero-demo" aria-label="Élő bemutató: F = A̅B + AC̅ NAND kapukkal">
        <div class="demo-cap"><span class="hand">élő szimuláció</span><span class="mono" id="demoRow"></span></div>
        <div class="circ-host paper-host" data-sim id="demoCirc">${C.toSVG(S.circ, 'paper', { scale: 1.8 })}</div>
        <p class="formula">F = ${L.nandHTML(S.outs[0].cover, demo.vars)}</p>
      </div>
    </section>
    <section class="tasks-sec">
      <h2>ZH-típusú feladatok: képletből kapuáramkör</h2>
      <p class="sub">Ilyen lesz a ZH: adott egy algebrai alak (pl. Q = AB̅ + A̅C̅ + AB̅C̅) → igazságtábla → Karnaugh-tábla → legegyszerűbb alak → kapuszintű rajz. Az első a kiadott feladatlap.</p>
      <div class="cards">${window.TASKS.map((t, i) => t.zh && !t.hzTask ? `<a class="card spot zh" href="#/feladat/${t.id}"><span class="card-n">Z${t.id.slice(2)}</span><span class="card-tag">${t.tag}</span><span class="card-t">${t.outputs[0].name} = ${L.fromExpr(t.expr).html}</span><span class="card-f">${t.vars.length} változó · ${t.outputs[0].name}(1) = (${t.outputs[0].ones.join(', ')})</span></a>` : '').join('')}
        <a class="card spot gen" href="#/gyakorlo"><span class="card-n">+</span><span class="card-tag">Gyakorló</span><span class="card-t">Saját képlet beírása</span><span class="card-f">Írd be a ZH-n kapott függvényt (pl. AB' + A'C'), és lépésenként megoldja</span></a>
      </div>
    </section>
    <section class="tasks-sec">
      <h2>ZH-típusú feladatok: hazárd keresése és kiküszöbölése</h2>
      <p class="sub">Szomszédos 1-esek két hurok határán → statikus hazárd → redundáns (átfedő) hurok. Idődiagrammal, hazárdmentes kapuáramkörrel és DSCH-fájllal.</p>
      <div class="cards">${window.TASKS.filter(t => t.hzTask).map(t => `<a class="card spot zh" href="#/feladat/${t.id}"><span class="card-n">${t.id.toUpperCase()}</span><span class="card-tag">${t.tag}</span><span class="card-t">${t.expr ? `${t.outputs[0].name} = ${L.fromExpr(t.expr).html}` : `${t.outputs[0].name}(1) = (${t.outputs[0].ones.join(', ')})<br>${t.outputs[0].name}(–) = (${t.outputs[0].dc.join(', ')})`}</span><span class="card-f">${(() => { const o = t.outputs[0], c = L.minimize(t.vars.length, o.ones, o.dc || []).cover, h = L.hazardFix(t.vars.length, o.ones, o.dc || [], c); return h.hazards.length ? `${h.hazards.length} hazárdos pár → +${h.add.map(x => L.termHTML(x, t.vars)).join(', ')}` : 'nincs statikus hazárd'; })()}</span></a>`).join('')}
        <a class="card spot gen" href="#/gyakorlo"><span class="card-n">+</span><span class="card-tag">Gyakorló</span><span class="card-t">Saját függvény hazárd-vizsgálattal</span><span class="card-f">Kapcsold be a „Hazárd-vizsgálat” gombot a Saját feladat oldalon</span></a>
      </div>
    </section>
    <section class="tasks-sec">
      <h2>Feladatok a diákból</h2>
      <p class="sub">Mind a nyolc a diák mintapéldája, ZH-feladatként megfogalmazva. Sorrendben egymásra épülnek.</p>
      <div class="cards">${window.TASKS.filter(t => !t.zh).map((t, i) => `<a class="card spot" href="#/feladat/${t.id}"><span class="card-n">${String(i + 1).padStart(2, '0')}</span><span class="card-tag">${t.tag} · ${t.slides}</span><span class="card-t">${t.title}</span><span class="card-f">${t.outputs.map(o => `${o.name}(1) = (${o.ones.join(', ')})${o.dc && o.dc.length ? ` – (${o.dc.join(', ')})` : ''}`).join('<br>')}</span></a>`).join('')}
        <a class="card spot gen" href="#/gyakorlo"><span class="card-n">+</span><span class="card-tag">Gyakorló</span><span class="card-t">Saját feladat: kattintsd be a K-táblát</span><span class="card-f">2–4 változó, közömbösök, NAND / ÉS–VAGY / MUX, véletlen feladat</span></a>
        <a class="card spot cheat" href="#/puska"><span class="card-n">!</span><span class="card-tag">Összefoglaló</span><span class="card-t">ZH-puska: a 4 lépés és a DSCH kezelése</span><span class="card-f">Tipikus hibák, jelölések, gyorsbillentyűk</span></a>
      </div>
    </section>`;
  // élő demó: körbejárja az igazságtáblát
  const host = $('#demoCirc'), vals = { A: 0, B: 0, C: 0 };
  let m = 0, timer;
  const apply = () => {
    const vv = C.evaluate(S.circ, vals);
    $$('.w', host).forEach(w => { const x = vv[w.dataset.net]; w.classList.toggle('h', x === 1); w.classList.toggle('l', x === 0); });
    $$('.led', host).forEach(e => e.classList.toggle('on', vv[e.dataset.net] === 1));
    $$('[data-in]', host).forEach(e => e.classList.toggle('on', vals[e.dataset.in] === 1));
    $('#demoRow').textContent = `ABC = ${vals.A}${vals.B}${vals.C} → F = ${vv.out_F}`;
  };
  const tick = () => { m = (m + 1) % 8; vals.A = m >> 2 & 1; vals.B = m >> 1 & 1; vals.C = m & 1; apply(); };
  $$('[data-toggle]', host).forEach(el => { el.style.cursor = 'pointer'; el.onclick = () => { clearInterval(timer); const k = el.dataset.toggle; vals[k] = 1 - vals[k]; apply(); }; });
  apply(); if (!reduce) timer = setInterval(tick, 1600);
  addEventListener('hashchange', () => clearInterval(timer), { once: true });
  observeDraw(v);
  spotlight(v);
  if (!document.body.classList.contains('booting')) heroIn(); else addEventListener('dlr:booted', heroIn, { once: true });
}
function heroIn() {
  if (reduce || !window.gsap) return;
  gsap.from('.hero h1', { y: 30, opacity: 0, duration: .8, ease: 'power3.out' });
  gsap.from('.hero .lead, .hero-cta', { y: 20, opacity: 0, duration: .7, delay: .12, stagger: .08, ease: 'power3.out' });
  gsap.from('.card', { y: 26, opacity: 0, duration: .6, delay: .25, stagger: .05, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
}
function spotlight(root) {
  const wrap = $('.cards', root); if (!wrap) return;
  wrap.addEventListener('pointermove', e => $$('.spot', wrap).forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }));
}

const stmtHTML = t => t.expr ? esc(t.statement).replace('{expr}', `<span class="formula-in">${t.outputs[0].name} = ${L.fromExpr(t.expr).html}</span>`) : esc(t.statement);
function renderTaskView(t) {
  const i = window.TASKS.indexOf(t), prev = window.TASKS[i - 1], next = window.TASKS[i + 1];
  $('#view').innerHTML = `<article class="task">
    <header class="task-head">
      <p class="crumb"><a href="#/">Feladatok</a> / ${t.hzTask ? t.id.toUpperCase() : t.zh ? 'Z' + t.id.slice(2) : String(i + 1).padStart(2, '0')} · ${t.tag} · ${t.slides}</p>
      <h1>${t.title}</h1>
      <div class="statement"><span class="hand">Feladat</span><p>${stmtHTML(t)}</p></div>
      ${t.notes ? `<ul class="notes">${t.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    </header>
    <div id="sol"></div>
    <nav class="pn">${prev ? `<a class="btn" href="#/feladat/${prev.id}">← ${prev.title}</a>` : '<span></span>'}${next ? `<a class="btn main" href="#/feladat/${next.id}">${next.title} →</a>` : `<a class="btn main" href="#/gyakorlo">Gyakorolj saját feladattal →</a>`}</nav>
  </article>`;
  renderSolution(t, $('#sol'), { uid: t.id });
}

/* ---------- gyakorló: K-tábla szerkesztő ---------- */
function renderGen() {
  const st = store.get('dlr_gen', { n: 3, ones: [1, 3, 6, 7], dc: [], style: 'nand' });
  const v = $('#view');
  v.innerHTML = `<article class="task gen">
    <header class="task-head"><p class="crumb"><a href="#/">Feladatok</a> / Saját feladat</p><h1>Saját feladat lépésről lépésre</h1>
    <p class="lead">Kattints a cellákra: <b>üres → 1 → – (közömbös) → üres</b>. Vagy kérj véletlen feladatot, oldd meg papíron, aztán nézd meg a megoldást.</p></header>
    <div class="gen-ctrl">
      <div class="seg" role="group" aria-label="Változók száma">${[2, 3, 4].map(k => `<button data-n="${k}" aria-pressed="${st.n === k}">${k} változó</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="Megvalósítás"><button data-st="nand" aria-pressed="${st.style === 'nand'}">NAND</button><button data-st="andor" aria-pressed="${st.style === 'andor'}">ÉS–VAGY</button><button data-st="mux" aria-pressed="${st.style === 'mux'}" ${st.n > 3 ? 'disabled' : ''}>MUX 4-1</button></div>
      <button class="btn tgl" id="hzTgl" aria-pressed="${!!st.hz}">Hazárd-vizsgálat: ${st.hz ? 'BE' : 'KI'}</button>
      <button class="btn" id="rnd">Véletlen feladat</button><button class="btn" id="clr">Törlés</button>
    </div>
    <form class="expr-in" id="exprForm" autocomplete="off">
      <label for="exprIn"><span class="hand">ZH-képlet</span> F =</label>
      <input id="exprIn" spellcheck="false" placeholder="pl. AB' + A'C' + AB'C'" value="${esc(st.expr || '')}">
      <button class="btn main" type="submit">Beolvas és megold</button>
      <p class="hint">Bemásolhatod úgy is, ahogy a feladatlapon van (<code>Q = AB' + A'C'</code>), vagy mintermlistaként (<code>0,2,4,5</code>), közömbösökkel: <code>1,6,11 ; 0,3,5,7,9,14,15</code> (a <code>;</code> után a közömbösök). Tagadás: <code>A'</code> vagy <code>!A</code> · egész tag tagadása: <code>(AC)'</code> · ÉS: egymás mellé írás vagy <code>*</code> · VAGY: <code>+</code>. Változók: A, B, C, D (A az MSB).</p>
      <p class="warn" id="exprErr" hidden></p>
    </form>
    <div class="gen-edit"><div id="edKm"></div><div class="gen-spec"><p class="formula" id="spec"></p><button class="btn main" id="solveBtn">Megoldás lépésenként ↓</button><p class="hint">Tipp: előbb próbáld megoldani papíron, csak utána nyisd ki!</p></div></div>
    <div id="sol" hidden></div></article>`;
  const vars = () => L.VARS.slice(0, st.n);
  const save = () => store.set('dlr_gen', st);
  const dropExpr = () => { if (st.expr) { delete st.expr; $('#exprIn').value = ''; } };
  $('#exprForm').onsubmit = e => {
    e.preventDefault();
    const val = $('#exprIn').value.trim(), err = $('#exprErr');
    try {
      const r = L.fromExpr(val);
      st.n = r.n; st.ones = r.ones; st.dc = r.dc || []; err.hidden = true;
      if (r.list) delete st.expr; else st.expr = val;
      if (st.n > 3 && st.style === 'mux') st.style = 'nand';
      save(); ed(); show();
    } catch (x) { err.hidden = false; err.textContent = 'Nem értem a képletet: ' + x.message; $('#sol').hidden = true; $('#sol').innerHTML = ''; }
  };
  const ed = () => {
    const out = { name: 'F', ones: st.ones, dc: st.dc };
    $('#edKm').innerHTML = kmapSVG(st.n, vars(), out, [], { uid: 'ed', showZeros: false });
    $$('#edKm .km-cell').forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => { const m = +c.dataset.m; if (st.ones.includes(m)) { st.ones = st.ones.filter(x => x !== m); st.dc.push(m); } else if (st.dc.includes(m)) st.dc = st.dc.filter(x => x !== m); else st.ones.push(m); dropExpr(); st.ones.sort((a, b) => a - b); st.dc.sort((a, b) => a - b); save(); ed(); $('#sol').hidden = true; }; });
    $('#spec').innerHTML = `F(1) = (${st.ones.join(', ') || '–'})${st.dc.length ? `<br>F(–) = (${st.dc.join(', ')})` : ''}<br><span class="hint">sorrend: ${vars().join('')} (${vars()[0]} az MSB)</span>`;
    $$('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === st.n));
    $$('[data-st]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.st === st.style); if (b.dataset.st === 'mux') b.disabled = st.n > 3; });
  };
  $$('[data-n]').forEach(b => b.onclick = () => { dropExpr(); st.n = +b.dataset.n; const max = 1 << st.n; st.ones = st.ones.filter(m => m < max); st.dc = st.dc.filter(m => m < max); if (st.n > 3 && st.style === 'mux') st.style = 'nand'; save(); ed(); $('#sol').hidden = true; });
  $$('[data-st]').forEach(b => b.onclick = () => { st.style = b.dataset.st; save(); ed(); if (!$('#sol').hidden) show(); });
  $('#rnd').onclick = () => { dropExpr(); for (let tries = 0; tries < 50; tries++) { const max = 1 << st.n; st.ones = []; st.dc = []; for (let m = 0; m < max; m++) { const r = Math.random(); if (r < .42) st.ones.push(m); else if (st.n === 4 && r < .52) st.dc.push(m); } const cov = L.minimize(st.n, st.ones, st.dc).cover; if (st.ones.length >= 2 && cov.length >= 2 && cov.length <= 4 && cov.every(t => /[01]/.test(t))) break; } save(); ed(); $('#sol').hidden = true; };
  $('#hzTgl').onclick = () => { st.hz = !st.hz; save(); const b = $('#hzTgl'); b.setAttribute('aria-pressed', st.hz); b.textContent = 'Hazárd-vizsgálat: ' + (st.hz ? 'BE' : 'KI'); if (!$('#sol').hidden) show(); };
  $('#clr').onclick = () => { dropExpr(); st.ones = []; st.dc = []; save(); ed(); $('#sol').hidden = true; };
  const show = () => {
    if (!st.ones.length) { $('#sol').hidden = false; $('#sol').innerHTML = '<p class="warn">Jelölj be legalább egy 1-est a táblán.</p>'; return; }
    const task = { id: 'sajat', file: 'sajat_feladat', vars: vars(), outputs: [{ name: 'F', ones: [...st.ones], dc: [...st.dc] }], style: st.style, showMinterm: true };
    if (st.expr) task.expr = st.expr;
    if (st.hz && st.style !== 'mux') task.hazardCheck = true;
    if (st.style === 'mux') {
      const sel = vars().slice(0, 2), n = st.n;
      // 3 változónál: a C a 3. változó kerül az adatbemenetekre (0, 1, C, C̅)
      const data = [0, 1, 2, 3].map(i => {
        if (n === 2) return st.ones.includes(i) ? '1' : '0';
        const f0 = st.ones.includes(i * 2) ? 1 : st.dc.includes(i * 2) ? null : 0, f1 = st.ones.includes(i * 2 + 1) ? 1 : st.dc.includes(i * 2 + 1) ? null : 0;
        const a = f0 ?? f1 ?? 0, b = f1 ?? f0 ?? 0;
        return a === b ? String(a) : (a === 0 ? 'C' : "C'");
      });
      task.mux = { sel, data };
      if (n === 2 && st.dc.length) task.notes = ['A közömbös cellákat 0-nak vettük.'];
    }
    $('#sol').hidden = false;
    renderSolution(task, $('#sol'), { uid: 'gen', noToggle: true });
    if (st.style === 'mux' && st.n === 3) $('#sol').insertAdjacentHTML('afterbegin', `<p class="hint box">3 változónál a 4-1-es multiplexer címzésére A és B kerül, a harmadik változó (C) pedig az adatbemenetekre: minden AB párhoz megnézzük a C=0 és C=1 sort – ha mindkettő 0 → 0, mindkettő 1 → 1, ha C-vel egyezik → C, ha ellentétes → C̅.</p>`);
    $('#sol').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  $('#solveBtn').onclick = show;
  ed();
  observeDraw(v);
}

function renderCheat() {
  $('#view').innerHTML = `<article class="task cheat"><header class="task-head"><p class="crumb"><a href="#/">Feladatok</a> / ZH-puska</p><h1>ZH-puska: kombinációs hálózatok</h1></header>
  <div class="cheat-grid">
    <section class="sheet"><h2>A tervezés 4 lépése <small>(33. dia)</small></h2><ol class="howto">
      <li>Igazságtábla és/vagy Karnaugh-tábla megadása.</li><li>Függvény kiolvasása és egyszerűsítése a Karnaugh-táblán (minimalizálás).</li><li>A rendelkezésre álló kapukhoz igazodó alak felírása (pl. NAND-ra: kétszeres tagadás + De Morgan).</li><li>Kapuszintű realizáció (rajz), majd DSCH-ban megépítés és szimuláció.</li></ol></section>
    <section class="sheet"><h2>Karnaugh-tábla</h2><ul>
      <li>Oszlopok/sorok: <b>00, 01, 11, 10</b> – nem 00, 01, 10, 11!</li><li>3 változó: oszlop AB, sor C. 4 változó: oszlop AB, sor CD (mint a diákon).</li><li>Hurok mérete csak 1, 2, 4, 8, 16 lehet, téglalap alakú, a szélek és a sarkok körbefordulnak.</li><li>Minél nagyobb a hurok, annál kevesebb változó marad. Minden 1-est fedj le, a közömböst csak ha segít.</li><li>Cella sorszáma = a bemenet decimálisan, <b>A az MSB</b>.</li></ul></section>
    <section class="sheet"><h2>NAND-ra alakítás</h2><p class="formula">F = <span class="ov"><span class="ov">X + Y + Z</span></span> = <span class="ov"><span class="ov">X</span> · <span class="ov">Y</span> · <span class="ov">Z</span></span></p><ul>
      <li>Minden szorzattag → egy NAND kapu.</li><li>A tagok NAND-jainak kimenete → egy közös NAND → F.</li><li>Egy literálos tag (pl. A): a kimeneti NAND-ra <b>A̅</b> megy.</li><li>Inverter csak NAND-ból: a két bemenet összekötve.</li></ul></section>
    <section class="sheet"><h2>Többkimenetű hálózat</h2><ul><li>Keress közös tagokat (F1·F2 szorzatfüggvény prímimplikánsai).</li><li>A közös tag kapuját <b>csak egyszer</b> építsd meg, kimenetét kösd mindkét kimeneti kapura.</li><li>Néha egy nem-prím, de közös implikáns ad kevesebb kaput (52. dia: AC̅ helyett AB̅C̅).</li></ul></section>
    <section class="sheet"><h2>Hazárdok</h2><ul><li><b>Statikus</b>: egy bemenet változik, a kimenetnek nem kellene, mégis egy rövid impulzus jelenik meg. ‚1’-es típus: 1-ben kellene maradnia, de rövid 0-t mutat.</li><li>Oka: a kapuk késleltetése (pl. az inverter később állítja be a negált jelet).</li><li><b>Kiküszöbölés</b>: a két szomszédos, de külön hurokban lévő 1-est lefedő redundáns (átfedő) prímimplikáns.</li><li><b>Közömbösökkel</b>: a hurokba bevont „–” cella a kész hálózatban 1-et ad, ezért a hazárd-vizsgálatnál 1-esnek számít (pl. 3–7, 11–15 határ a mintamegoldásban → CD plusz hurok).</li><li><b>„A bemenetek EXNOR relációja”</b> (4 bemenet): mind egyforma → 0000 és 1111, azaz a 0-s és 15-ös minterm.</li><li><b>Dinamikus</b>: a kimenet a szintváltás közben többször vált – a statikus hazárdok megszüntetésével tűnik el. <b>Funkcionális</b>: több bemenet egyszerre változik – szinkronizálással.</li></ul></section>
    <section class="sheet"><h2>Multiplexer (MPX 4-1)</h2><ul><li>Y = D<sub>S1S0</sub>: a címzett adatbemenet kerül a kimenetre.</li><li>Függvény megvalósítása: címzésre a változók, adatbemenetekre az igazságtábla értékei (0/1) – ez a „programozás”.</li><li>3 változó MPX 4-1-gyel: A,B címez, a D-kre 0, 1, C vagy C̅ kerül.</li><li>DSCH: Insert → User Symbol → <code>RT_LEV_SYMBOLS\\MPX4_1.sym</code>; 1 = VDD, 0 = VSS.</li></ul></section>
    <section class="sheet wide"><h2>DSCH 3.5 gyorstalpaló</h2><table class="tt small left"><tbody>
      <tr><td>Indítás</td><td><code>DSCH3.5\\system\\Dsch35.exe</code>, File → New</td></tr>
      <tr><td>Bemenet</td><td><b>Button</b> (Symbol Library, Basic, első ikon) – kattintásra 0/1 vált a szimuláció alatt</td></tr>
      <tr><td>Kimenet</td><td><b>LED</b> (light) – 1 = piros</td></tr>
      <tr><td>Konstans</td><td><b>VDD</b> = 1, <b>VSS</b> = 0</td></tr>
      <tr><td>Kapuk</td><td>Inv, AND, NAND, OR, NOR, XOR – 2/3 bemenetű változatok; további szimbólumok: Insert → User Symbol (<code>ieee</code> mappa: nand4, and4, or4…)</td></tr>
      <tr><td>Vezeték</td><td><b>Line</b> eszköz: húzás lábtól lábig. Keresztezés ≠ összeköttetés (csak <b>Connect</b>-tel vagy ha ott ér véget)</td></tr>
      <tr><td>Mozgatás / törlés</td><td><b>Move</b>, <b>Cut</b>; Edit → Undo</td></tr>
      <tr><td>Nézet</td><td>Ctrl+A: View All; Esc: kijelölés törlése</td></tr>
      <tr><td>Ellenőrzés</td><td>Simulate → Check Floating Lines</td></tr>
      <tr><td>Szimuláció</td><td>Simulate → Start Simulation; gombokra kattintva tesztelsz</td></tr>
      <tr><td>Igazságtábla</td><td>Simulate → Circuit Testing – Fault Simulation → Logic Simulation → Extract Truth-table</td></tr>
      <tr><td>Idődiagram</td><td>Simulate → Timing Diagram (a hazárd itt látszik)</td></tr></tbody></table></section>
    <section class="sheet wide"><h2>Tipikus hibák</h2><ul class="cols">
      <li>Rossz Gray-sorrend a K-táblán (00, 01, <b>11</b>, 10).</li><li>Elfelejtett körbefordulás (a sarkok is egy hurok lehetnek!).</li><li>A közömböst is lefedi kötelezően – nem kell.</li><li>NAND-nál az egyliterálos tagot nem negálja.</li><li>Pötty nélküli elágazás a rajzon.</li><li>DSCH: két vezeték keresztben „összekötöttnek” hitt, pedig nem az.</li><li>Közös tagot kétszer építi meg többkimenetű hálózatnál.</li><li>Az MSB felcserélése (ABCD sorrend!).</li></ul></section>
  </div></article>`;
}

/* ---------- konfetti siker esetén (sebesség + csillapítás + gravitáció) ---------- */
window.confettiBurst = (el) => {
  if (reduce) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.append(cv);
  const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; const ctx = cv.getContext('2d'); ctx.scale(d, d);
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top;
  const P = Array.from({ length: 120 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, s = 6 + Math.random() * 9; return { x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: LOOP[i % LOOP.length], t: i % 3 ? 'rect' : 'bit', life: 1 }; });
  const tick = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    P.forEach(p => { p.vx *= .975; p.vy = p.vy * .975 + .38; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= .006;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
      if (p.t === 'bit') { ctx.font = '700 14px JetBrains Mono, monospace'; ctx.fillText(Math.random() < .5 ? '1' : '0', 0, 0); } else ctx.fillRect(-4, -2, 8, 4); ctx.restore(); });
    if (P.some(p => p.life > 0 && p.y < innerHeight + 30)) requestAnimationFrame(tick); else cv.remove();
  };
  tick();
};

/* téma váltó: alapból sötét */
const tb = $('#themeBtn');
const setTheme = t => {
  if (t === 'light') document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
  store.set('dlr_theme_v', t);
  try { localStorage.setItem('dlr_theme', t); } catch {}
  tb.textContent = t === 'light' ? '☾' : '☀';
  tb.setAttribute('aria-label', t === 'light' ? 'Sötét mód' : 'Világos mód');
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#e9f0ec' : '#11191c';
};
setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
tb.onclick = () => { const nt = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.startViewTransition && !reduce ? document.startViewTransition(() => setTheme(nt)) : setTheme(nt); };

go();
})();
