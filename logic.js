/* logic.js – Quine–McCluskey minimalizálás, lefedés, hazárd-keresés, K-tábla geometria.
   Változósorrend: az első változó az MSB (mint a diákon: ABCD). */
(function (G) {
  const VARS = ['A', 'B', 'C', 'D'];

  // term: string a változók számával, pl. '-10-' (A=-, B=1, C=0, D=-)
  const bits = (m, n) => m.toString(2).padStart(n, '0');
  const covers = (t, m) => { const b = bits(m, t.length); for (let i = 0; i < t.length; i++) if (t[i] !== '-' && t[i] !== b[i]) return false; return true; };
  const litCount = t => [...t].filter(c => c !== '-').length;
  const termMinterms = (t) => { const n = t.length, out = []; for (let m = 0; m < (1 << n); m++) if (covers(t, m)) out.push(m); return out; };

  function primeImplicants(n, ones, dc) {
    let cur = [...new Set([...ones, ...dc])].map(m => bits(m, n));
    const primes = new Set();
    const steps = []; // Quine táblázat oszlopai
    while (cur.length) {
      steps.push([...cur]);
      const used = new Set(), next = new Set();
      for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) {
        const a = cur[i], b = cur[j]; let diff = -1, cnt = 0;
        for (let k = 0; k < n; k++) if (a[k] !== b[k]) { cnt++; diff = k; }
        if (cnt === 1 && a[diff] !== '-' && b[diff] !== '-') {
          next.add(a.slice(0, diff) + '-' + a.slice(diff + 1)); used.add(a); used.add(b);
        }
      }
      cur.forEach(t => { if (!used.has(t)) primes.add(t); });
      cur = [...next];
    }
    // csak azok a prímek, amelyek legalább egy 1-est lefednek
    return { primes: [...primes].filter(p => ones.some(m => covers(p, m))).sort(termOrder), steps };
  }
  function termOrder(a, b) { return litCount(a) - litCount(b) || (a < b ? 1 : -1); }

  // minimális lefedés: kevesebb term, utána kevesebb literál (n<=4, kimerítő keresés)
  function minimalCover(primes, ones) {
    if (!ones.length) return [];
    const essential = [], distinguished = {};
    for (const m of ones) { const c = primes.filter(p => covers(p, m)); if (c.length === 1) { distinguished[m] = c[0]; if (!essential.includes(c[0])) essential.push(c[0]); } }
    const left = ones.filter(m => !essential.some(p => covers(p, m)));
    const cand = primes.filter(p => !essential.includes(p));
    let best = null;
    const N = cand.length;
    for (let size = 0; size <= N && !best; size++) {
      const combo = [];
      const rec = (start) => {
        if (combo.length === size) {
          if (left.every(m => combo.some(p => covers(p, m)))) {
            const lits = combo.reduce((s, p) => s + litCount(p), 0);
            if (!best || lits < best.lits) best = { set: [...combo], lits };
          }
          return;
        }
        for (let i = start; i < N; i++) { combo.push(cand[i]); rec(i + 1); combo.pop(); }
      };
      rec(0);
    }
    return { cover: [...essential, ...(best ? best.set : [])].sort(termOrder), essential, distinguished };
  }

  function minimize(n, ones, dc = []) {
    const { primes, steps } = primeImplicants(n, ones, dc);
    const mc = minimalCover(primes, ones);
    const cover = mc.cover || [];
    return { primes, cover, essential: mc.essential || [], distinguished: mc.distinguished || {}, redundant: primes.filter(p => !cover.includes(p)), steps };
  }

  // statikus 1-es hazárd: szomszédos (1 változóban eltérő) 1-es cellapár, amelyet nem fed közös term
  function staticHazards(n, ones, cover) {
    const res = [];
    for (const a of ones) for (let k = 0; k < n; k++) {
      const b = a ^ (1 << (n - 1 - k));
      if (b > a && ones.includes(b) && !cover.some(t => covers(t, a) && covers(t, b))) {
        // a két cellát lefedő "konszenzus" term
        const t = bits(a, n).split(''); t[k] = '-';
        res.push({ a, b, varIdx: k, fix: t.join('') });
      }
    }
    return res;
  }
  // redundáns (átfedő) termek a hazárdmentességhez: a hazárdpárokat lefedő prímimplikánsok
  function hazardFix(n, ones, dc, cover) {
    const { primes } = primeImplicants(n, ones, dc);
    const hz = staticHazards(n, ones, cover);
    const add = [];
    for (const h of hz) {
      if ([...cover, ...add].some(t => covers(t, h.a) && covers(t, h.b))) continue;
      const p = primes.filter(p => covers(p, h.a) && covers(p, h.b)).sort(termOrder)[0];
      if (p && !add.includes(p)) add.push(p);
    }
    return { hazards: hz, add };
  }

  // K-tábla geometria (a diák szerinti elrendezés)
  const GRAY = [0, 1, 3, 2];
  function kmapLayout(n) {
    // visszaad: cols/rows címkék + cell(m) -> {r,c}
    if (n === 2) return { colVars: 'A', rowVars: 'B', cols: ['0', '1'], rows: ['0', '1'], pos: m => ({ c: m >> 1, r: m & 1 }) };
    if (n === 3) return { colVars: 'AB', rowVars: 'C', cols: ['00', '01', '11', '10'], rows: ['0', '1'], pos: m => ({ c: GRAY.indexOf(m >> 1), r: m & 1 }) };
    return { colVars: 'AB', rowVars: 'CD', cols: ['00', '01', '11', '10'], rows: ['00', '01', '11', '10'], pos: m => ({ c: GRAY.indexOf(m >> 2), r: GRAY.indexOf(m & 3) }) };
  }
  // egy term téglalap-darabjai a táblán (körbefordulásnál több darab)
  function termRects(t, n) {
    const L = kmapLayout(n), ms = termMinterms(t);
    const cs = [...new Set(ms.map(m => L.pos(m).c))].sort((a, b) => a - b);
    const rs = [...new Set(ms.map(m => L.pos(m).r))].sort((a, b) => a - b);
    const segs = (arr, size) => {
      if (arr.length === size) return [[0, size - 1, false, false]];
      // összefüggő-e?
      const contiguous = arr.every((v, i) => i === 0 || v === arr[i - 1] + 1);
      if (contiguous) return [[arr[0], arr[arr.length - 1], false, false]];
      // körbefordul: két darab (a végéről nyitott)
      const a = arr.filter(v => v >= arr.find((x, i) => i > 0 && x !== arr[i - 1] + 1));
      const b = arr.filter(v => !a.includes(v));
      return [[b[0], b[b.length - 1], true, false], [a[0], a[a.length - 1], false, true]]; // [start,end,openLeft,openRight]
    };
    const out = [];
    for (const c of segs(cs, L.cols.length)) for (const r of segs(rs, L.rows.length)) out.push({ c0: c[0], c1: c[1], r0: r[0], r1: r[1], openL: c[2], openR: c[3], openT: r[2], openB: r[3] });
    return out;
  }

  // HTML formázás: felülvonás
  function termHTML(t, vars = VARS) {
    if (!t.includes('0') && !t.includes('1')) return '1';
    return [...t].map((c, i) => c === '-' ? '' : (c === '1' ? `<i>${vars[i]}</i>` : `<i class="nb">${vars[i]}</i>`)).join('');
  }
  function sopHTML(cover, vars) { return cover.length ? cover.map(t => termHTML(t, vars)).join(' + ') : '0'; }
  function mintermHTML(m, n, vars) { return termHTML(bits(m, n), vars); }
  // NAND-alak a diák szerint: kétszeres tagadás, majd De Morgan
  function nandHTML(cover, vars) {
    if (!cover.length) return '0';
    const inner = cover.map(t => termHTML(t, vars)).join(' + ');
    const prod = cover.map(t => `<span class="ov">${termHTML(t, vars)}</span>`).join(' · ');
    return `<span class="ov"><span class="ov">${inner}</span></span> = <span class="ov">${prod}</span>`;
  }
  function termText(t, vars = VARS) { return [...t].map((c, i) => c === '-' ? '' : (c === '1' ? vars[i] : vars[i] + '̅')).join('') || '1'; }

  G.Logic = { VARS, bits, covers, litCount, termMinterms, minimize, primeImplicants, staticHazards, hazardFix, kmapLayout, termRects, termHTML, sopHTML, nandHTML, mintermHTML, termText, termOrder };
})(typeof window !== 'undefined' ? window : globalThis);
