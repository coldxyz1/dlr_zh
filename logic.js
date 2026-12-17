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
  // redundáns (átfedő) termek a hazárdmentességhez.
  // A tárgy megoldásai szerint a vizsgálat a MEGVALÓSÍTOTT függvényen történik: a hurokba bevont közömbös
  // cellák is 1-nek számítanak (a hálózat ott 1-et ad), ezért azok határán is lehet hazárd.
  function hazardFix(n, ones, dc, cover) {
    const impl = [...new Set([...ones, ...dc])].filter(m => cover.some(t => covers(t, m))).sort((a, b) => a - b);
    const all = [...new Set([...ones, ...dc])];
    const hz = staticHazards(n, impl, cover);
    // jelölt javító tagok: az 1-esekből és közömbösökből képzett prímimplikánsok (0-t nem fedhetnek)
    let cur = all.map(m => bits(m, n)); const primes = new Set();
    while (cur.length) { const used = new Set(), next = new Set();
      for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) { const a = cur[i], b = cur[j]; let d = -1, c = 0; for (let k = 0; k < n; k++) if (a[k] !== b[k]) { c++; d = k; } if (c === 1 && a[d] !== '-' && b[d] !== '-') { next.add(a.slice(0, d) + '-' + a.slice(d + 1)); used.add(a); used.add(b); } }
      cur.forEach(t => { if (!used.has(t)) primes.add(t); }); cur = [...next]; }
    const cand = [...primes];
    const add = [];
    const open = () => hz.filter(h => ![...cover, ...add].some(t => covers(t, h.a) && covers(t, h.b)));
    // mohó: az a tag, amelyik a legtöbb még nyitott hazárdot fedi (egyenlőségnél kevesebb literál)
    for (let guard = 0; open().length && guard < 16; guard++) {
      const op = open();
      const best = cand.map(t => ({ t, k: op.filter(h => covers(t, h.a) && covers(t, h.b)).length })).filter(x => x.k)
        .sort((x, y) => y.k - x.k || litCount(x.t) - litCount(y.t) || (x.t < y.t ? 1 : -1))[0];
      if (!best) break; add.push(best.t);
    }
    return { hazards: hz, add, impl, dcUsed: impl.filter(m => dc.includes(m)) };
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

  /* ---------- képlet (algebrai alak) beolvasása ----------
     Írásmód: AB' + A'C' + AB'C'   vagy  A·!B + ~A~C   vagy  (AC)' (= a teljes AC szorzat tagadása, NAND)
     Tagadás: utótag ' vagy ’ vagy felülvonás-karakter (A̅), előtag ! ~ ¬ ; ÉS: egymás mellé írás, · * & ; VAGY: + | */
  function parseExpr(src) {
    const s = String(src).normalize('NFD').replace(/\s+/g, '')
      .replace(/^[A-Za-z]\w*(\([^)]*\))?=/, '')            // „Q =”, „F(A,B,C) =” előtag
      .replace(/[‘´′ʼ¯‾^]/g, "'")                          // egyéb tagadásjelek
      .replace(/[∧×∙•]/g, '*').replace(/[∨]/g, '+').replace(/[−–]/g, '');
    let i = 0;
    const peek = () => s[i];
    const isNegPost = c => c === "'" || c === '’' || c === '\u0332' || c === '\u0305' || c === '\u0304' || c === '`';
    const fail = msg => { throw new Error(msg + (i < s.length ? ` (a(z) ${i + 1}. karakternél: „${s[i]}”)` : '')); };
    function expr() { const t = [term()]; while (peek() === '+' || peek() === '|') { i++; t.push(term()); } return t.length === 1 ? t[0] : { op: 'or', a: t }; }
    function term() {
      const f = [factor()];
      for (;;) {
        const c = peek();
        if (c === '·' || c === '*' || c === '&' || c === '.' || c === '⋅') { i++; f.push(factor()); }
        else if (c && /[A-Da-d01(!~¬]/.test(c)) f.push(factor());
        else break;
      }
      return f.length === 1 ? f[0] : { op: 'and', a: f };
    }
    function factor() {
      let neg = 0;
      while (peek() === '!' || peek() === '~' || peek() === '¬') { i++; neg++; }
      let node;
      const c = peek();
      if (c === '(') { i++; node = expr(); if (peek() !== ')') fail('Hiányzó záró zárójel'); i++; node = { op: 'grp', a: [node] }; }
      else if (c && /[A-Da-d]/.test(c)) { i++; node = { op: 'var', v: c.toUpperCase() }; }
      else if (c === '0' || c === '1') { i++; node = { op: 'const', v: +c }; }
      else fail(c ? 'Váratlan karakter' : 'A képlet idő előtt véget ért');
      while (isNegPost(peek())) { i++; neg++; }
      for (let k = 0; k < neg; k++) node = { op: 'not', a: [node] };
      return node;
    }
    if (!s) throw new Error('Üres képlet');
    const ast = expr();
    if (i < s.length) fail('Nem értelmezhető rész');
    return ast;
  }
  function usedVars(ast, set = new Set()) { if (ast.op === 'var') set.add(ast.v); (ast.a || []).forEach(x => usedVars(x, set)); return set; }
  function evalAst(ast, env) {
    switch (ast.op) {
      case 'var': return env[ast.v]; case 'const': return ast.v; case 'grp': return evalAst(ast.a[0], env);
      case 'not': return 1 - evalAst(ast.a[0], env);
      case 'and': return ast.a.every(x => evalAst(x, env)) ? 1 : 0;
      case 'or': return ast.a.some(x => evalAst(x, env)) ? 1 : 0;
    }
  }
  const stripGrp = a => a.op === 'grp' ? stripGrp(a.a[0]) : a;
  function astHTML(ast, top = true) {
    switch (ast.op) {
      case 'var': return `<i>${ast.v}</i>`;
      case 'const': return String(ast.v);
      case 'grp': return `(${astHTML(ast.a[0], false)})`;
      case 'not': { const x = stripGrp(ast.a[0]); return x.op === 'var' ? `<i class="nb">${x.v}</i>` : `<span class="ov">${astHTML(x, false)}</span>`; }
      case 'and': return ast.a.map(x => astHTML(x, false)).join('');
      case 'or': return top ? ast.a.map(x => astHTML(x, false)).join(' + ') : ast.a.map(x => astHTML(x, false)).join(' + ');
    }
  }
  // szorzat-e (csak változók és tagadott változók ÉS-e)? ha igen: term-string
  function asProductTerm(ast, vars) {
    const t = vars.map(() => '-');
    const lits = ast.op === 'and' ? ast.a : [ast];
    for (const l of lits) {
      let x = stripGrp(l), neg = false;
      if (x.op === 'not' && stripGrp(x.a[0]).op === 'var') { neg = true; x = stripGrp(x.a[0]); }
      if (x.op !== 'var') return null;
      const k = vars.indexOf(x.v), want = neg ? '0' : '1';
      if (t[k] !== '-' && t[k] !== want) return 'zero';
      t[k] = want;
    }
    return t.join('');
  }
  // képletből: változók, 1-esek, és tagonkénti bontás
  function fromExpr(src, minVars = 2) {
    // mintermlista: „1,6,11” vagy „1,6,11 ; 3,5,7” (közömbösök) vagy „Y(1)=(1,6,11) Y(-)=(3,5,7)”
    const raw = String(src).replace(/\s+/g, '');
    const parts = raw.split(/;|\/|[A-Za-z]\w*\((?:-|–|d|x|X|dc)\)=?|(?:-|–|dc|x)[:=]/);
    const clean = p => (p || '').replace(/^[A-Za-z]\w*\(1\)=?|^[A-Za-z]\w*[:=]|^1[:=]/, '').replace(/[()\[\]{}]/g, '').replace(/,$/, '');
    const L1 = clean(parts[0]), L2 = clean(parts.slice(1).join(','));
    if (/^\d+(,\d+)*$/.test(L1) && (L2 === '' || /^\d+(,\d+)*$/.test(L2))) {
      const num = x => x ? [...new Set(x.split(',').map(Number))].sort((a, b) => a - b) : [];
      const ones = num(L1), dc = num(L2).filter(m => !ones.includes(m));
      if ([...ones, ...dc].some(m => m > 15)) throw new Error('Mintermek legfeljebb 15-ig (4 változó)');
      const mx = Math.max(...ones, ...dc);
      const n = Math.max(minVars, mx > 7 ? 4 : mx > 3 ? 3 : 2);
      return { list: true, vars: VARS.slice(0, n), n, ones, dc, terms: [] };
    }
    const ast = parseExpr(src);
    const used = usedVars(ast);
    let n = Math.max(minVars, ...[...used].map(v => VARS.indexOf(v) + 1));
    const vars = VARS.slice(0, n);
    const top = stripGrp(ast).op === 'or' ? stripGrp(ast).a : [ast];
    const mt = node => { const r = []; for (let m = 0; m < (1 << n); m++) { const env = {}; vars.forEach((v, k) => env[v] = (m >> (n - 1 - k)) & 1); if (evalAst(node, env)) r.push(m); } return r; };
    const terms = top.map(node => ({ html: astHTML(node), product: asProductTerm(node, vars), ms: mt(node) }));
    return { ast, vars, n, ones: mt(ast), terms, html: astHTML(ast) };
  }

  G.Logic = { parseExpr, fromExpr, astHTML, VARS, bits, covers, litCount, termMinterms, minimize, primeImplicants, staticHazards, hazardFix, kmapLayout, termRects, termHTML, sopHTML, nandHTML, mintermHTML, termText, termOrder };
})(typeof window !== 'undefined' ? window : globalThis);
