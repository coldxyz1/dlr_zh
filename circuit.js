/* circuit.js – kapuszintű hálózat: netlista, elrendezés, rajz (papír / DSCH), .sch export, szimuláció.
   Koordináták DSCH egységekben (5-ös rácson). */
(function (G) {
  const S = () => G.DSCH_SYMS;
  const L = () => G.Logic;

  /* ---------- netlista ---------- */
  // spec: {vars:['A','B','C'], outputs:[{name:'F', terms:['01-', ...]}], style:'nand'|'andor'}
  function buildNetlist(spec) {
    const n = spec.vars.length, nand = spec.style !== 'andor';
    const terms = []; // egyedi termek
    const keyOf = t => t;
    for (const [oi, o] of spec.outputs.entries()) {
      for (const t of o.terms) {
        let e = terms.find(x => x.key === keyOf(t));
        if (!e) { e = { key: t, t, lits: [...t].map((c, i) => c === '-' ? null : { v: i, pos: c === '1' }).filter(Boolean), outs: [] }; terms.push(e); }
        e.outs.push(oi);
      }
    }
    const needInv = Array(n).fill(false);
    terms.forEach(e => {
      e.kind = e.lits.length >= 2 ? 'gate' : 'pass';
      // a kapu/átvezetés ténylegesen használt literáljai (polaritással)
      e.uses = e.lits.map(l => ({ v: l.v, pos: e.kind === 'pass' && nand ? !l.pos : l.pos }));
      e.uses.forEach(u => { if (!u.pos) needInv[u.v] = true; });
    });
    return { n, nand, terms, needInv, vars: spec.vars, outputs: spec.outputs.map(o => ({ name: o.name, terms: o.terms })) };
  }

  /* ---------- elrendezés ---------- */
  function layout(spec) {
    const NL = buildNetlist(spec);
    const { n, nand, terms, needInv } = NL;
    const syms = [], wires = [];
    const anyInv = needInv.some(Boolean);
    const Gp = anyInv ? 70 : 30;
    const yRow = k => 20 + 30 * k;
    const xT = k => 40 + Gp * k, xF = k => xT(k) + 55;
    const railX = (v, pos) => pos ? xT(v) : xF(v);
    const railJ = {}; // rail -> y lista (leágazások)
    const addJ = (v, pos, y) => { (railJ[v + (pos ? 't' : 'f')] ||= []).push(y); };
    const net = (v, pos) => spec.vars[v] + (pos ? '' : "'");

    // bemenetek
    for (let k = 0; k < n; k++) {
      const y = yRow(k);
      syms.push({ key: 'button', x: 0, y, label: spec.vars[k], role: 'in', v: k });
      wires.push({ pts: [[5, y], [xT(k), y]], net: net(k, true) });
      if (needInv[k]) {
        syms.push({ key: 'inv', x: xT(k) + 10, y: y - 10, role: 'inv', v: k, inNet: net(k, true), outNet: net(k, false) });
        wires.push({ pts: [[xT(k), y], [xT(k) + 10, y]], net: net(k, true) });
        wires.push({ pts: [[xT(k) + 45, y], [xF(k), y]], net: net(k, false) });
      }
    }
    // 1. szint
    const xg = 40 + Gp * n + 20;
    let yc = yRow(n) + 10;
    const usedY = new Set();
    terms.forEach((e, i) => {
      e.netOut = 't' + i;
      if (e.kind === 'gate') {
        const key = (nand ? 'nand' : 'and') + e.uses.length;
        const sym = S()[key]; const h = sym.bb[3] - sym.bb[1];
        const ins = sym.pins.filter(p => p[4] !== 's').sort((a, b) => a[1] - b[1]);
        const outp = sym.pins.find(p => p[4] === 's');
        syms.push({ key, x: xg, y: yc, role: 'g1', term: i, inNets: e.uses.map(u => net(u.v, u.pos)), outNet: e.netOut, op: nand ? 'nand' : 'and' });
        e.uses.forEach((u, j) => {
          const py = yc + ins[j][1];
          wires.push({ pts: [[railX(u.v, u.pos), py], [xg, py]], net: net(u.v, u.pos) });
          addJ(u.v, u.pos, py); usedY.add(py);
        });
        e.outPt = [xg + outp[0], yc + outp[1]];
        yc += h + 15;
      } else {
        const u = e.uses[0]; const py = yc + 5;
        e.netOut = net(u.v, u.pos); // átvezetés: maga a sín
        e.outPt = [railX(u.v, u.pos), py]; addJ(u.v, u.pos, py); usedY.add(py);
        e.passNet = net(u.v, u.pos);
        yc += 15;
      }
    });
    const yGatesEnd = yc;
    // 2. szint (kimenetek)
    const T = terms.length;
    const laneX = i => xg + 50 + 10 * i;
    const xo = xg + 50 + 10 * T + 20;
    const termOutYs = new Set(terms.map(e => e.outPt[1]));
    let yo = yRow(n) + 10;
    const outGates = [];
    spec.outputs.forEach((o, oi) => {
      const idx = o.terms.map(t => terms.findIndex(e => e.key === t));
      const k = idx.length;
      let key = null;
      if (nand) key = k === 1 ? 'inv' : 'nand' + k;
      else key = k === 1 ? null : 'or' + k;
      let og;
      for (;;) {
        if (key) {
          const sym = S()[key];
          const ins = sym.pins.filter(p => !['s', 'out'].includes(p[4])).sort((a, b) => a[1] - b[1]);
          const outp = sym.pins.find(p => ['s', 'out'].includes(p[4]));
          const dy = -sym.bb[1];
          const inYs = ins.map(p => yo + dy + p[1]);
          if (inYs.some(y => termOutYs.has(y) || usedY.has(y))) { yo += 5; continue; }
          og = { key, x: xo, y: yo + dy, inYs, outPt: [xo + outp[0], yo + dy + outp[1]], h: sym.bb[3] - sym.bb[1] };
        } else {
          if (termOutYs.has(yo + 5) || usedY.has(yo + 5)) { yo += 5; continue; }
          og = { key: null, inYs: [yo + 5], outPt: [xo, yo + 5], h: 10 };
        }
        break;
      }
      og.idx = idx; og.name = o.name; og.netOut = 'out_' + o.name;
      og.inYs.forEach(y => usedY.add(y));
      outGates.push(og);
      if (og.key) syms.push({ key: og.key, x: og.x, y: og.y, role: 'g2', out: oi, inNets: idx.map(i => terms[i].netOut), outNet: og.netOut, op: nand ? (k === 1 ? 'not' : 'nand') : 'or' });
      yo += og.h + 25;
    });
    // sávok (lane) + bekötések
    terms.forEach((e, i) => {
      const lx = laneX(i);
      const targets = [];
      outGates.forEach(og => og.idx.forEach((ti, j) => { if (ti === i) targets.push(og.inYs[j]); }));
      const ys = [e.outPt[1], ...targets];
      wires.push({ pts: [e.outPt, [lx, e.outPt[1]]], net: e.netOut });
      const y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (y1 > y0) wires.push({ pts: [[lx, y0], [lx, y1]], net: e.netOut, lane: true });
      targets.forEach(y => wires.push({ pts: [[lx, y], [xo, y]], net: e.netOut }));
    });
    // kimeneti LED
    const xLed = xo + 70;
    outGates.forEach(og => {
      wires.push({ pts: [og.outPt, [xLed, og.outPt[1]]], net: og.key ? og.netOut : terms[og.idx[0]].netOut });
      syms.push({ key: 'light', x: xLed, y: og.outPt[1] - 15, label: og.name, role: 'out', net: og.key ? og.netOut : terms[og.idx[0]].netOut });
    });
    // sínek
    const yEnd = Math.max(yGatesEnd, ...outGates.map(o => o.outPt[1])) ;
    for (let k = 0; k < n; k++) {
      for (const pos of [true, false]) {
        if (!pos && !needInv[k]) continue;
        const js = railJ[k + (pos ? 't' : 'f')] || [];
        if (!js.length) continue;
        wires.push({ pts: [[railX(k, pos), yRow(k)], [railX(k, pos), Math.max(...js)]], net: net(k, pos), rail: true });
      }
    }
    return finish({ syms, wires, NL, spec, outGates, kind: 'gates' });
  }

  /* MUX 4-1 megvalósítás: data: ['0','1','C',"C'"] D0..D3, sel: [S1var, S0var] */
  function layoutMux(spec) {
    const vars = spec.vars, n = vars.length;
    const syms = [], wires = [];
    const needInv = Array(n).fill(false);
    spec.data.forEach(d => { if (d.endsWith("'")) needInv[vars.indexOf(d[0])] = true; });
    const anyInv = needInv.some(Boolean), Gp = anyInv ? 70 : 30;
    const yRow = k => 20 + 30 * k, xT = k => 40 + Gp * k, xF = k => xT(k) + 55;
    const railJ = {};
    const net = (v, pos) => vars[v] + (pos ? '' : "'");
    for (let k = 0; k < n; k++) {
      const y = yRow(k);
      syms.push({ key: 'button', x: 0, y, label: vars[k], role: 'in', v: k });
      wires.push({ pts: [[5, y], [xT(k), y]], net: net(k, true) });
      if (needInv[k]) {
        syms.push({ key: 'inv', x: xT(k) + 10, y: y - 10, role: 'inv', v: k, inNet: net(k, true), outNet: net(k, false) });
        wires.push({ pts: [[xT(k), y], [xT(k) + 10, y]], net: net(k, true) });
        wires.push({ pts: [[xT(k) + 45, y], [xF(k), y]], net: net(k, false) });
      }
    }
    const xm = 40 + Gp * n + 90, ym = yRow(n) + 10;
    const M = S().mpx41;
    const pin = nm => M.pins.find(p => p[4] === nm);
    const inNets = {};
    const conn = (v, pos, y, x2) => { const rx = pos ? xT(v) : xF(v); wires.push({ pts: [[rx, y], [x2, y]], net: net(v, pos) }); (railJ[v + (pos ? 't' : 'f')] ||= []).push(y); };
    // select
    ['S1', 'S0'].forEach((s, i) => { const v = vars.indexOf(spec.sel[i]); const y = ym + pin(s)[1]; conn(v, true, y, xm); inNets[s] = net(v, true); });
    // data
    spec.data.forEach((d, i) => {
      const nm = 'D' + i, y = ym + pin(nm)[1];
      if (d === '0' || d === '1') {
        const cx = xm - 25 - 15 * i;
        if (d === '1') syms.push({ key: 'vdd', x: cx, y: y - 10, role: 'const', val: 1 });
        else syms.push({ key: 'vss', x: cx, y: y, role: 'const', val: 0 });
        wires.push({ pts: [[cx, y], [xm, y]], net: 'c' + d });
        inNets[nm] = 'c' + d;
      } else {
        const v = vars.indexOf(d[0]), pos = !d.endsWith("'");
        conn(v, pos, y, xm); inNets[nm] = net(v, pos);
      }
    });
    syms.push({ key: 'mpx41', x: xm, y: ym, role: 'mux', inNets, outNet: 'out_' + spec.out });
    const yo = ym + pin('Y')[1], xLed = xm + 60;
    wires.push({ pts: [[xm + 20, yo], [xLed, yo]], net: 'out_' + spec.out });
    syms.push({ key: 'light', x: xLed, y: yo - 15, label: spec.out, role: 'out', net: 'out_' + spec.out });
    for (let k = 0; k < n; k++) for (const pos of [true, false]) {
      const js = railJ[k + (pos ? 't' : 'f')]; if (!js) continue;
      wires.push({ pts: [[pos ? xT(k) : xF(k), yRow(k)], [pos ? xT(k) : xF(k), Math.max(...js)]], net: net(k, pos), rail: true });
    }
    return finish({ syms, wires, spec, kind: 'mux' });
  }

  /* ---------- szegmensek, csomópontok ---------- */
  function finish(C) {
    // polyline -> szegmensek
    let segs = [];
    C.wires.forEach(w => { for (let i = 0; i < w.pts.length - 1; i++) { const [a, b] = [w.pts[i], w.pts[i + 1]]; if (a[0] !== b[0] || a[1] !== b[1]) segs.push({ a, b, net: w.net }); } });
    // pin pozíciók
    const pins = [];
    C.syms.forEach(s => { const d = S()[s.key]; d.pins.forEach(p => pins.push({ x: s.x + p[0], y: s.y + p[1], name: p[4], sym: s })); });
    // szétvágás T-csatlakozásoknál (végpont egy másik szegmens belsejében)
    const pts = new Map();
    const key = (x, y) => x + ',' + y;
    const endpoints = [];
    segs.forEach(s => { endpoints.push(s.a, s.b); });
    pins.forEach(p => endpoints.push([p.x, p.y]));
    const onInterior = (s, p) => {
      const [ax, ay] = s.a, [bx, by] = s.b;
      if (ax === bx && p[0] === ax) return p[1] > Math.min(ay, by) && p[1] < Math.max(ay, by);
      if (ay === by && p[1] === ay) return p[0] > Math.min(ax, bx) && p[0] < Math.max(ax, bx);
      return false;
    };
    const out = [];
    segs.forEach(s => {
      const cuts = endpoints.filter(p => onInterior(s, p));
      const uniq = [...new Map(cuts.map(p => [key(p[0], p[1]), p])).values()];
      const vert = s.a[0] === s.b[0];
      const all = [s.a, ...uniq, s.b].sort((p, q) => vert ? (p[1] - q[1]) * (s.a[1] <= s.b[1] ? 1 : -1) : (p[0] - q[0]) * (s.a[0] <= s.b[0] ? 1 : -1));
      for (let i = 0; i < all.length - 1; i++) out.push({ a: all[i], b: all[i + 1], net: s.net });
    });
    segs = out;
    const deg = new Map();
    segs.forEach(s => [s.a, s.b].forEach(p => deg.set(key(p[0], p[1]), (deg.get(key(p[0], p[1])) || 0) + 1)));
    pins.forEach(p => { const k = key(p.x, p.y); if (deg.has(k)) deg.set(k, deg.get(k) + 1); });
    C.cnc = [...deg.entries()].filter(([, d]) => d >= 3).map(([k]) => k.split(',').map(Number));
    C.segs = segs; C.pins = pins;
    // befoglaló doboz
    const xs = [], ys = [];
    segs.forEach(s => { xs.push(s.a[0], s.b[0]); ys.push(s.a[1], s.b[1]); });
    C.syms.forEach(s => { const b = S()[s.key].bb; xs.push(s.x + b[0], s.x + b[2]); ys.push(s.y + b[1], s.y + b[3]); });
    C.bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return C;
  }

  /* ---------- logikai kiértékelés (netlista alapján) ---------- */
  function evaluate(C, assign) { // assign: {A:0/1,...}
    const v = { c0: 0, c1: 1 };
    C.spec.vars.forEach(x => { v[x] = assign[x] ? 1 : 0; v[x + "'"] = assign[x] ? 0 : 1; });
    if (C.kind === 'mux') {
      const m = C.syms.find(s => s.role === 'mux');
      const sel = v[m.inNets.S1] * 2 + v[m.inNets.S0];
      v[m.outNet] = v[m.inNets['D' + sel]];
      return v;
    }
    C.syms.filter(s => s.role === 'g1').forEach(s => { const a = s.inNets.every(x => v[x]); v[s.outNet] = s.op === 'nand' ? (a ? 0 : 1) : (a ? 1 : 0); });
    C.syms.filter(s => s.role === 'g2').forEach(s => {
      const ins = s.inNets.map(x => v[x]);
      v[s.outNet] = s.op === 'not' ? 1 - ins[0] : s.op === 'nand' ? (ins.every(Boolean) ? 0 : 1) : (ins.some(Boolean) ? 1 : 0);
    });
    C.outGates.forEach(og => { v['out_' + og.name] = v[og.key ? og.netOut : C.NL.terms[og.idx[0]].netOut]; });
    return v;
  }

  /* ---------- időzítés (egységnyi kapukésleltetés) – hazárd bemutatásához ---------- */
  function timing(C, from, to, steps = 12, tc = 2) {
    let v = evaluate(C, from);
    const series = {}; const rec = () => Object.keys(v).forEach(k => (series[k] ||= []).push(v[k]));
    const setIn = a => C.spec.vars.forEach(x => { v[x] = a[x] ? 1 : 0; });
    for (let t = 0; t < steps; t++) {
      const p = { ...v };
      if (t === tc) setIn(to);
      if (t >= tc) {
        C.syms.filter(s => s.role === 'inv').forEach(s => { v[s.outNet] = 1 - p[s.inNet]; });
        C.syms.filter(s => s.role === 'g1').forEach(s => { const a = s.inNets.every(x => p[x]); v[s.outNet] = s.op === 'nand' ? (a ? 0 : 1) : (a ? 1 : 0); });
        C.syms.filter(s => s.role === 'g2').forEach(s => { const ins = s.inNets.map(x => p[x]); v[s.outNet] = s.op === 'not' ? 1 - ins[0] : s.op === 'nand' ? (ins.every(Boolean) ? 0 : 1) : (ins.some(Boolean) ? 1 : 0); });
        C.outGates.forEach(og => { v['out_' + og.name] = v[og.key ? og.netOut : C.NL.terms[og.idx[0]].netOut]; });
      }
      rec();
    }
    return series;
  }

  /* ---------- .sch export ---------- */
  function toSch(C, fileName) {
    const P = 'PROP' + ' '.repeat(132);
    const f = (n) => n.toFixed(3);
    let o = [];
    const [x0, y0, x1, y1] = C.bb;
    const now = new Date(); const pad = n => String(n).padStart(2, '0');
    o.push('DSCH 3.5');
    o.push(`VERSION ${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}. ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
    o.push(`BB(${x0},${y0},${x1},${y1})`);
    C.syms.forEach(s => {
      const d = S()[s.key], X = s.x, Y = s.y;
      const label = s.label || (d.title ? d.title[2] : s.key);
      o.push(`SYM  #${d.name}`);
      o.push(`BB(${d.bb[0] + X},${d.bb[1] + Y},${d.bb[2] + X},${d.bb[3] + Y})`);
      if (d.title) o.push(`TITLE ${d.title[0] + X} ${d.title[1] + Y}  #${label}`);
      o.push(`MODEL ${d.model}`);
      o.push(P);
      if (d.rec) o.push(`REC(${d.rec[0] + X},${d.rec[1] + Y},${d.rec[2]},${d.rec[3]},${d.rec[4] || ' '})`);
      else o.push('REC(0,0,0,0, )');
      o.push(`VIS ${d.vis ?? 0}`);
      d.pins.forEach(p => {
        const nm = (s.role === 'in' || s.role === 'out') ? label : p[4];
        o.push(`PIN(${p[0] + X},${p[1] + Y},${f(+p[2])},${f(+p[3])})${nm}`);
      });
      d.lig.forEach(l => o.push(`LIG(${l[0] + X},${l[1] + Y},${l[2] + X},${l[3] + Y})`));
      d.vlg.forEach(v => o.push('VLG ' + v));
      o.push('FSYM');
    });
    C.cnc.forEach(([x, y]) => o.push(`CNC(${x} ${y})`));
    C.segs.forEach(s => o.push(`LIG(${s.a[0]},${s.a[1]},${s.b[0]},${s.b[1]})`));
    o.push(`FFIG C:\\DSCH3.5\\${fileName}`);
    return o.join('\r\n') + '\r\n';
  }

  /* ---------- SVG rajz ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function toSVG(C, mode = 'paper', opts = {}) {
    const sc = opts.scale || 2.2, pad = 18;
    const [x0, y0, x1, y1] = C.bb;
    const W = (x1 - x0) * sc + pad * 2 + (mode === 'paper' ? 30 : 0), H = (y1 - y0) * sc + pad * 2;
    const X = x => (x - x0) * sc + pad + (mode === 'paper' ? 30 : 0), Y = y => (y - y0) * sc + pad;
    let g = [];
    // vezetékek
    C.segs.forEach((s, i) => g.push(`<line class="w" data-net="${esc(s.net)}" style="--i:${i}" x1="${X(s.a[0])}" y1="${Y(s.a[1])}" x2="${X(s.b[0])}" y2="${Y(s.b[1])}"/>`));
    C.cnc.forEach(([x, y]) => g.push(`<circle class="dot" cx="${X(x)}" cy="${Y(y)}" r="${sc * 1.5}"/>`));
    // szimbólumok
    C.syms.forEach((s, si) => {
      const d = S()[s.key];
      if (mode === 'dsch') {
        const lines = d.lig.map(l => `<line x1="${X(l[0] + s.x)}" y1="${Y(l[1] + s.y)}" x2="${X(l[2] + s.x)}" y2="${Y(l[3] + s.y)}"/>`).join('');
        let extra = '';
        if (/^(nand|nor|inv)/.test(s.key)) { const op = d.pins[d.pins.length - 1]; extra += `<circle class="bub" cx="${X(s.x + op[0] - 3)}" cy="${Y(s.y + op[1])}" r="${2.4 * sc}"/>`; }
        if (s.key === 'button') extra += `<rect class="btnfill" data-in="${esc(s.label)}" x="${X(s.x - 3)}" y="${Y(s.y - 3)}" width="${6 * sc}" height="${6 * sc}"/>`;
        if (s.key === 'light') extra += `<rect class="led" data-net="${esc(s.net)}" x="${X(s.x - 1)}" y="${Y(s.y + 1)}" width="${4 * sc}" height="${5 * sc}"/>`;
        const lab = s.label ? `<text class="lab" x="${X(s.x + (s.key === 'button' ? -6 : 7))}" y="${Y(s.y + (s.key === 'button' ? 3 : 6))}" text-anchor="${s.key === 'button' ? 'end' : 'start'}">${esc(s.label)}</text>` : '';
        const mux = s.key === 'mpx41' ? `<text class="lab sm" x="${X(s.x + 10)}" y="${Y(s.y + 3)}" text-anchor="middle">MPX4-1</text>` + d.pins.map(p => `<text class="pinl" x="${X(s.x + p[0] + 6)}" y="${Y(s.y + p[1] + 1.5)}">${p[4]}</text>`).join('') : '';
        g.push(`<g class="sym s-${s.key}" ${s.role === 'in' ? `data-toggle="${esc(s.label)}"` : ''}>${s.role === 'in' ? `<rect class="hit" x="${X(s.x - 22)}" y="${Y(s.y - 12)}" width="${X(s.x + 12) - X(s.x - 22)}" height="${Y(s.y + 12) - Y(s.y - 12)}"/>` : ''}${lines}${extra}${lab}${mux}</g>`);
      } else g.push(paperSym(s, d, X, Y, sc));
    });
    return `<svg class="circ ${mode}" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" height="${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kapuszintű kapcsolási rajz">${g.join('')}</svg>`;
  }
  // papíron (szabványos, európai jelölés mint a diákon)
  function paperSym(s, d, X, Y, sc) {
    const ins = d.pins.filter(p => !['s', 'out', 'Y'].includes(p[4]) && s.key !== 'button' && s.key !== 'light' && s.key !== 'vdd' && s.key !== 'vss');
    const outp = d.pins.find(p => ['s', 'out', 'Y'].includes(p[4]));
    if (s.key === 'button') return `<g class="sym" data-toggle="${esc(s.label)}"><rect class="hit" x="${X(s.x + 5) - sc * 10}" y="${Y(s.y) - sc * 4}" width="${sc * 14}" height="${sc * 8}"/><circle class="inpad" data-in="${esc(s.label)}" cx="${X(s.x + 5)}" cy="${Y(s.y)}" r="${sc * 2.6}"/><text class="lab big" x="${X(s.x + 5) - sc * 6}" y="${Y(s.y) + 5}" text-anchor="end">${esc(s.label)}</text></g>`;
    if (s.key === 'light') return `<g class="sym"><path class="arrow" d="M${X(s.x)} ${Y(s.y + 15) - 6} l9 6 l-9 6 z"/><circle class="led" data-net="${esc(s.net)}" cx="${X(s.x) + 20}" cy="${Y(s.y + 15)}" r="${sc * 3}"/><text class="lab big" x="${X(s.x) + 34}" y="${Y(s.y + 15) + 6}">${esc(s.label)}</text></g>`;
    if (s.key === 'vdd' || s.key === 'vss') { const p = d.pins[0]; return `<text class="lab big" x="${X(s.x + p[0]) - 4}" y="${Y(s.y + p[1]) + 6}" text-anchor="end">${s.key === 'vdd' ? '1' : '0'}</text>`; }
    if (s.key === 'mpx41') {
      const bx = X(s.x + 3), by = Y(s.y + 2), bw = 16 * sc, bh = 66 * sc;
      return `<g class="sym"><rect class="body" x="${bx}" y="${by}" width="${bw}" height="${bh}"/>` + d.pins.map(p => { const px = X(s.x + p[0]), py = Y(s.y + p[1]); const left = p[0] === 0; return `<line x1="${px}" y1="${py}" x2="${left ? bx : bx + bw}" y2="${py}"/><text class="pinl" x="${left ? bx + 3 : bx + bw - 3}" y="${py + 4}" text-anchor="${left ? 'start' : 'end'}">${p[4]}</text>`; }).join('') + `<text class="sym-t" x="${bx + bw / 2}" y="${by - 6}" text-anchor="middle">MPX 4-1</text></g>`;
    }
    const ys = ins.map(p => p[1]);
    const top = Math.min(...ys, outp[1]) - 5, bot = Math.max(...ys, outp[1]) + 5;
    const bx = X(s.x + 8), bw = 18 * sc, by = Y(s.y + top), bh = (bot - top) * sc;
    const inv = /nand|nor|inv/.test(s.key);
    const ch = /and/.test(s.key) ? '&amp;' : '1';
    let p = `<rect class="body" x="${bx}" y="${by}" width="${bw}" height="${bh}"/><text class="sym-t" x="${bx + bw / 2}" y="${by + bh / 2 + 6}" text-anchor="middle">${ch}</text>`;
    ins.forEach(q => p += `<line x1="${X(s.x + q[0])}" y1="${Y(s.y + q[1])}" x2="${bx}" y2="${Y(s.y + q[1])}"/>`);
    const oy = Y(s.y + outp[1]), ox = X(s.x + outp[0]);
    if (inv) p += `<circle class="bub" cx="${bx + bw + 4}" cy="${oy}" r="4"/><line x1="${bx + bw + 8}" y1="${oy}" x2="${ox}" y2="${oy}"/>`;
    else p += `<line x1="${bx + bw}" y1="${oy}" x2="${ox}" y2="${oy}"/>`;
    return `<g class="sym">${p}</g>`;
  }

  /* ---------- ellenőrzés: geometriai összeköttetés-kinyerés + szimuláció (teszthez) ---------- */
  function verifyGeometry(C) {
    const key = (x, y) => x + ',' + y;
    const parent = {};
    const find = a => { while (parent[a] !== a) a = parent[a] = parent[parent[a]] ?? parent[a]; return a; };
    const add = a => { if (!(a in parent)) parent[a] = a; };
    const uni = (a, b) => { add(a); add(b); parent[find(a)] = find(b); };
    C.segs.forEach(s => uni(key(...s.a), key(...s.b)));
    const pinNet = new Map();
    C.pins.forEach(p => { const k = key(p.x, p.y); add(k); pinNet.set(p, k); });
    // geometriai hálózatonként a netlista-nevek egyezzenek
    const names = {};
    C.segs.forEach(s => { const r = find(key(...s.a)); (names[r] ||= new Set()).add(s.net); });
    const problems = Object.values(names).filter(s => s.size > 1).map(s => [...s].join('='));
    // minden pin legyen bekötve (kivéve nem használt)
    const unconnected = C.pins.filter(p => { const k = key(p.x, p.y); return !C.segs.some(s => key(...s.a) === k || key(...s.b) === k); }).map(p => p.sym.key + ':' + p.name);
    return { problems, unconnected };
  }

  G.Circuit = { buildNetlist, layout, layoutMux, evaluate, timing, toSch, toSVG, verifyGeometry };
})(typeof window !== 'undefined' ? window : globalThis);
