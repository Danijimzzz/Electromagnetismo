const Laplace = (() => {
  const E = typeof Expresion !== 'undefined' ? Expresion : require('../matematicas/expresion.js');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const f = (x, d = 4) => E.dec4(Math.abs(x) < 1e-12 ? 0 : x, d);
  const FACT = [1]; for (let k = 1; k <= 30; k++) FACT[k] = FACT[k - 1] * k;
  const cTxt = (c) => (E.exacto(c, 200) ? E.numTxt(c) : f(c, 4));
  const may = (s) => s[0].toUpperCase() + s.slice(1);
  function num(s, nom) {
    if (vacio(s)) throw new Error(`Es fehlt ${nom}`);
    const n = E.lee(s, may(nom), ['t', 's']);
    if (E.tieneX(n, 't') || E.tieneX(n, 's')) throw new Error(`${may(nom)} muss eine Zahl sein`);
    const v = E.valor(n, 0, {});
    if (!isFinite(v)) throw new Error(`${may(nom)} ist keine Zahl`);
    return v;
  }

  const limpia = (p) => { const q = p.slice(); while (q.length > 1 && Math.abs(q[q.length - 1]) < 1e-12 * Math.max(1, ...q.map(Math.abs))) q.pop(); return q; };
  const grado = (p) => limpia(p).length - 1;
  const pSuma = (a, b) => limpia(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + (b[i] || 0)));
  const pEsc = (a, k) => a.map((x) => x * k);
  const pMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return limpia(r); };
  const pDer = (a) => (a.length <= 1 ? [0] : a.slice(1).map((x, i) => x * (i + 1)));
  const pVal = (a, x) => a.reduceRight((s, c) => s * x + c, 0);
  const R = (n, d = [1]) => ({ n: limpia(n), d: limpia(d) });
  const rSuma = (a, b) => R(pSuma(pMul(a.n, b.d), pMul(b.n, a.d)), pMul(a.d, b.d));
  const rMul = (a, b) => R(pMul(a.n, b.n), pMul(a.d, b.d));
  const rDiv = (a, b) => { if (limpia(b.n).length === 1 && Math.abs(b.n[0]) < 1e-300) throw new Error('Division durch null in F(s)'); return R(pMul(a.n, b.d), pMul(a.d, b.n)); };
  const rDer = (a) => R(pSuma(pMul(pDer(a.n), a.d), pEsc(pMul(a.n, pDer(a.d)), -1)), pMul(a.d, a.d));
  const rPot = (a, k) => { let r = R([1]); for (let i = 0; i < Math.abs(k); i++) r = rMul(r, a); return k < 0 ? rDiv(R([1]), r) : r; };
  function pTxt(p, v = 's') {
    const q = limpia(p), ts = [];
    for (let i = q.length - 1; i >= 0; i--) {
      const c = q[i]; if (Math.abs(c) < 1e-12) continue;
      const pot = i === 0 ? '' : i === 1 ? v : `${v}^{${i}}`, a = Math.abs(c);
      const cuerpo = !pot ? cTxt(a) : Math.abs(a - 1) < 1e-12 ? pot : `${cTxt(a)} ${pot}`;
      ts.push({ neg: c < 0, cuerpo });
    }
    if (!ts.length) return '0';
    return ts.map((t, i) => (i ? `${t.neg ? ' − ' : ' + '}${t.cuerpo}` : `${t.neg ? '−' : ''}${t.cuerpo}`)).join('');
  }
  const normaliza = (r) => { const d = limpia(r.d), k = d[d.length - 1]; return R(pEsc(r.n, 1 / k), pEsc(d, 1 / k)); };
  const rTxt = (r) => { const q = normaliza(r); return grado(q.d) === 0 ? pTxt(pEsc(q.n, 1 / q.d[0])) : `{${pTxt(q.n)}}/{${pTxt(q.d)}}`; };

  function racional(n) {
    switch (n.t) {
      case 'n': return R([n.v]);
      case 'c': return R([E.valor(n, 0, {})]);
      case 'x': if (n.n === 's') return R([0, 1]); throw new Error('F(s) darf nur die Variable s enthalten');
      case 'neg': { const a = racional(n.a); return R(pEsc(a.n, -1), a.d); }
      case '+': return rSuma(racional(n.a), racional(n.b));
      case '-': { const b = racional(n.b); return rSuma(racional(n.a), R(pEsc(b.n, -1), b.d)); }
      case '*': return rMul(racional(n.a), racional(n.b));
      case '/': return rDiv(racional(n.a), racional(n.b));
      case '^': {
        if (E.tieneX(n.b, 's')) throw new Error('F(s) darf s nicht im Exponenten enthalten: Es muss ein Bruch aus Polynomen sein');
        const k = E.valor(n.b, 0, {});
        if (!Number.isInteger(k) || Math.abs(k) > 20) throw new Error('Die Exponenten von F(s) müssen ganze Zahlen sein');
        return rPot(racional(n.a), k);
      }
      case 'fn': if (!E.tieneX(n, 's')) return R([E.valor(n, 0, {})]); throw new Error(`F(s) muss ein Bruch aus Polynomen in s sein (${n.f}(s) ist nicht zulässig)`);
    }
    throw new Error('Ich verstehe F(s) nicht');
  }

  const C = (re, im = 0) => ({ re, im });
  const cAdd = (a, b) => C(a.re + b.re, a.im + b.im), cSub = (a, b) => C(a.re - b.re, a.im - b.im);
  const cMul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cDiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const cAbs = (a) => Math.hypot(a.re, a.im);
  const cVal = (p, z) => p.reduceRight((s, c) => cAdd(cMul(s, z), typeof c === 'number' ? C(c) : c), C(0));
  function raices(p) {
    const q = limpia(p), n = q.length - 1;
    if (n < 1) return [];
    const m = pEsc(q, 1 / q[n]), cota = 2 * Math.max(...m.slice(0, n).map((c, i) => Math.abs(c) ** (1 / (n - i)))) || 1;
    let z = Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n + 0.4; return C(cota * 0.9 * Math.cos(a), cota * 0.9 * Math.sin(a)); });
    for (let it = 0; it < 2000; it++) {
      let mx = 0;
      z = z.map((zi, i) => { let den = C(1); z.forEach((zj, j) => { if (j !== i) den = cMul(den, cSub(zi, zj)); }); const dz = cDiv(cVal(m, zi), den); mx = Math.max(mx, cAbs(dz)); return cSub(zi, dz); });
      if (mx < 1e-15 * cota) break;
    }
    const snap = (x, tol) => { if (Math.abs(x) < tol) return 0; for (let q = 1; q <= 24; q++) { const k = Math.round(x * q); if (Math.abs(k / q - x) < tol * Math.max(1, Math.abs(x))) return k / q; } return x; };
    let out = null;
    for (const radio of [1e-1, 2e-2, 2e-3, 2e-4, 0]) {
      const grupos = [];
      for (const r of z) { const g = grupos.find((x) => cAbs(cSub(x.c, r)) <= radio * Math.max(1, cAbs(r))); if (g) { g.v.push(r); g.c = C(g.v.reduce((s, x) => s + x.re, 0) / g.v.length, g.v.reduce((s, x) => s + x.im, 0) / g.v.length); } else grupos.push({ c: r, v: [r] }); }
      for (const g of grupos) if (g.v.length > 1) {
        let d = m; for (let k = 1; k < g.v.length; k++) d = pDer(d);
        const d1 = pDer(d);
        for (let it = 0; it < 40; it++) { const v = cVal(d1, g.c); if (cAbs(v) < 1e-300) break; const dz = cDiv(cVal(d, g.c), v); g.c = cSub(g.c, dz); if (cAbs(dz) < 1e-15 * cota) break; }
      }
      const cand = grupos.map((g) => ({ p: C(snap(g.c.re, 1e-7), snap(g.c.im, 1e-7)), m: g.v.length }));
      let prod = [C(1)];
      for (const r of cand) for (let k = 0; k < r.m; k++) { const nx = new Array(prod.length + 1).fill(null).map(() => C(0)); prod.forEach((c, i) => { nx[i + 1] = cAdd(nx[i + 1], c); nx[i] = cSub(nx[i], cMul(c, r.p)); }); prod = nx; }
      const err = Math.max(...prod.map((c, i) => Math.abs(c.re - m[i]) + Math.abs(c.im))) / Math.max(1, ...m.map(Math.abs));
      if (err < 1e-8) { out = cand; break; }
    }
    if (!out) throw new Error('Den Nenner konnte ich nicht genau faktorisieren');
    return out.sort((a, b) => a.p.re - b.p.re || Math.abs(a.p.im) - Math.abs(b.p.im) || a.p.im - b.p.im);
  }
  function taylorP(p, z0) {
    let a = p.map((c) => (typeof c === 'number' ? C(c) : c));
    const out = [];
    while (a.length) { const q = new Array(a.length - 1).fill(null).map(() => C(0)); let acc = C(0); for (let i = a.length - 1; i >= 0; i--) { acc = cAdd(cMul(acc, z0), a[i]); if (i > 0) q[i - 1] = acc; } out.push(acc); a = q; }
    return out;
  }
  function residuos(r) {
    const N = limpia(r.n), D = limpia(r.d), lead = D[D.length - 1], polos = raices(D);
    return polos.map(({ p, m }) => {
      let Qp = [C(1)];
      for (const o of polos) if (o.p !== p) for (let k = 0; k < o.m; k++) { const nx = new Array(Qp.length + 1).fill(null).map(() => C(0)); Qp.forEach((c, i) => { nx[i + 1] = cAdd(nx[i + 1], c); nx[i] = cSub(nx[i], cMul(c, o.p)); }); Qp = nx; }
      const nT = taylorP(N, p).map((c) => cDiv(c, C(lead))), dT = taylorP(Qp, p);
      const g = [];
      for (let k = 0; k < m; k++) { let s = nT[k] || C(0); for (let j = 1; j <= k; j++) s = cSub(s, cMul(dT[j] || C(0), g[k - j])); g.push(cDiv(s, dT[0])); }
      return { p, m, A: Array.from({ length: m }, (_, j) => g[m - 1 - j]) };
    });
  }

  function desde(rs, lead) {
    let p = [C(lead)];
    for (const r of rs) for (let k = 0; k < r.m; k++) { const nx = new Array(p.length + 1).fill(null).map(() => C(0)); p.forEach((c, i) => { nx[i + 1] = cAdd(nx[i + 1], c); nx[i] = cSub(nx[i], cMul(c, r.p)); }); p = nx; }
    return p.map((c) => (Math.abs(c.re) < 1e-12 ? 0 : c.re));
  }
  function simplifica(r) {
    const q = normaliza(r);
    if (grado(q.n) < 1 || limpia(q.n).every((c) => c === 0)) return q;
    let pn, pd;
    try { pn = raices(q.n); pd = raices(q.d); } catch (e) { return q; }
    let quita = false;
    for (const z of pn) for (const o of pd) if (z.m && o.m && cAbs(cSub(z.p, o.p)) < 1e-6) { const k = Math.min(z.m, o.m); z.m -= k; o.m -= k; quita = true; }
    if (!quita) return q;
    const ln = limpia(q.n);
    return R(desde(pn.filter((x) => x.m), ln[ln.length - 1]), desde(pd.filter((x) => x.m), 1));
  }

  function factTxt(r) {
    const q = normaliza(r);
    let rs; try { rs = raices(q.d); } catch (e) { return rTxt(q); }
    const fs = [];
    for (const { p, m } of rs.slice().sort((x, y) => cAbs(x.p) - cAbs(y.p) || y.p.re - x.p.re)) {
      if (p.im < -1e-12) continue;
      let b;
      if (Math.abs(p.im) < 1e-12) b = sMenos(p.re);
      else b = pTxt([p.re * p.re + p.im * p.im, -2 * p.re, 1]);
      const sola = b === 's';
      fs.push(m > 1 ? `${sola ? 's' : `(${b})`}^{${m}}` : sola || rs.length === 1 ? b : `(${b})`);
    }
    if (fs.length === 1 && /^\(.*\)$/.test(fs[0])) fs[0] = fs[0].slice(1, -1);
    const n = limpia(q.n);
    return grado(q.d) === 0 ? rTxt(q) : `{${pTxt(n)}}/{${fs.join(' ')}}`;
  }

  const sinParen = (d) => /^s(\^\{\d+\})?$|^\([^()]*\)\^\{\d+\}$/.test(d);
  function frNum(c, num, den) {
    const v = Math.abs(c) * num, e = E.fraccion(v, 200);
    if (!e || Math.abs(e[0] / e[1] - v) > 1e-9 * Math.max(1, v)) return { c, s: `{${cTxt(num)}}/{${den}}` };
    return { c: Math.sign(c), s: e[1] === 1 ? `{${e[0]}}/{${den}}` : `{${e[0]}}/{${e[1]} ${sinParen(den) ? den : `(${den})`}}` };
  }
  const sMenos = (p) => (Math.abs(p) < 1e-12 ? 's' : p > 0 ? `s − ${cTxt(p)}` : `s + ${cTxt(-p)}`);
  const linT = (r, v = 't') => { const a = Math.abs(r), sg = r < 0 ? '−' : ''; if (Math.abs(a - 1) < 1e-12) return `${sg}${v}`; const e = E.exacto(a, 12); if (e && !e.s && e.q !== 1) return `${sg}{${e.p === 1 ? '' : e.p + ' '}${v}}/{${e.q}}`; return `${sg}${cTxt(a)} ${v}`; };
  const expT = (r, v = 't') => (Math.abs(r) < 1e-12 ? '' : `e^{${linT(r, v)}}`);
  const trigT = (p, w, v = 't') => { if (!w) return ''; const a = linT(w, v); return `${p} ${a === v ? v : /[ {]/.test(a) ? `(${a})` : a}`; };
  const potT = (k, v = 't') => (k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`);
  function suma(ts) {
    const vivos = ts.filter((t) => Math.abs(t.c) > 1e-10);
    if (!vivos.length) return '0';
    return vivos.map((t, i) => {
      const a = Math.abs(t.c), neg = t.c < 0;
      const cuerpo = !t.s ? cTxt(a) : Math.abs(a - 1) < 1e-12 ? t.s : `${cTxt(a)} ${t.s}`;
      return i ? `${neg ? ' − ' : ' + '}${cuerpo}` : `${neg ? '−' : ''}${cuerpo}`;
    }).join('');
  }

  function lineal(u) {
    const u0 = E.valor(u, 0, { t: 0 }), r = E.valor(u, 0, { t: 1 }) - u0;
    if (!isFinite(u0) || !isFinite(r) || Math.abs(E.valor(u, 0, { t: 2.5 }) - (u0 + 2.5 * r)) > 1e-9 * Math.max(1, Math.abs(r))) return null;
    return { u0, r };
  }
  let linealiza = false;
  function terminos(ast) {
    const ts = [];
    const nT = (q) => !E.tieneX(q, 't');
    function enSuma(m, s) {
      if (m.t === '+') { enSuma(m.a, s); enSuma(m.b, s); return; }
      if (m.t === '-') { enSuma(m.a, s); enSuma(m.b, -s); return; }
      if (m.t === 'neg') { enSuma(m.a, -s); return; }
      const t = producto(m);
      if (!t) throw 0;
      for (const q of t) ts.push({ ...q, c: q.c * s });
    }
    function producto(m) {
      let base = [{ c: 1, k: 0, r: 0, w: 0, p: null }];
      const mult = (otros) => {
        const nb = [];
        for (const a of base) for (const b of otros) {
          const q = { c: a.c * b.c, k: a.k + b.k, r: a.r + b.r, h: a.h || b.h };
          if (!(a.p && b.p)) { nb.push({ ...q, w: a.w + b.w, p: a.p || b.p }); continue; }
          linealiza = true;
          const d = a.w - b.w, s1 = a.w + b.w, mas = (p, w, c) => { if (Math.abs(w) < 1e-14) { if (p === 'cos') nb.push({ ...q, c: q.c * c, w: 0, p: null }); return; } nb.push({ ...q, c: q.c * c * (p === 'sin' && w < 0 ? -1 : 1), w: Math.abs(w), p }); };
          if (a.p === 'cos' && b.p === 'cos') { mas('cos', d, 0.5); mas('cos', s1, 0.5); }
          else if (a.p === 'sin' && b.p === 'sin') { mas('cos', d, 0.5); mas('cos', s1, -0.5); }
          else if (a.p === 'sin') { mas('sin', s1, 0.5); mas('sin', d, 0.5); }
          else { mas('sin', s1, 0.5); mas('sin', -d, 0.5); }
        }
        base = nb; return true;
      };
      function fac(q) {
        if (q.t === '*') return fac(q.a) && fac(q.b);
        if (q.t === '/' && nT(q.b)) { const d = E.valor(q.b, 0, {}); return fac(q.a) && mult([{ c: 1 / d, k: 0, r: 0, w: 0, p: null }]); }
        if (q.t === 'neg') return fac(q.a) && mult([{ c: -1, k: 0, r: 0, w: 0, p: null }]);
        if (q.t === '+' || q.t === '-') { const sub = terminos(q); return !!sub && mult(sub); }
        if (nT(q)) { const v = E.valor(q, 0, {}); return isFinite(v) && mult([{ c: v, k: 0, r: 0, w: 0, p: null }]); }
        if (q.t === '^' && nT(q.b) && E.tieneX(q.a, 't')) { const n = E.valor(q.b, 0, {}); if (!Number.isInteger(n) || n < 0 || n > 12 || (q.a.t === 'x')) { if (q.a.t !== 'x') return false; } else { for (let i = 0; i < n; i++) if (!fac(q.a)) return false; return true; } }
        if (q.t === 'x' && q.n === 't') return mult([{ c: 1, k: 1, r: 0, w: 0, p: null }]);
        if (q.t === '^' && q.a.t === 'x' && q.a.n === 't' && q.b.t === 'n' && Number.isInteger(q.b.v) && q.b.v >= 0 && q.b.v <= 12) return mult([{ c: 1, k: q.b.v, r: 0, w: 0, p: null }]);
        if ((q.t === '^' && q.a.t === 'c' && q.a.v === 'e') || (q.t === 'fn' && q.f === 'exp')) { const l = lineal(q.t === '^' ? q.b : q.a); return !!l && mult([{ c: Math.exp(l.u0), k: 0, r: l.r, w: 0, p: null }]); }
        if (q.t === 'fn' && (q.f === 'sin' || q.f === 'cos')) {
          const l = lineal(q.a); if (!l || Math.abs(l.r) < 1e-14) return false;
          const w = Math.abs(l.r), sg = Math.sign(l.r), c0 = Math.cos(l.u0), s0 = Math.sin(l.u0);
          return mult(q.f === 'sin' ? [{ c: sg * c0, k: 0, r: 0, w, p: 'sin' }, { c: s0, k: 0, r: 0, w, p: 'cos' }] : [{ c: c0, k: 0, r: 0, w, p: 'cos' }, { c: -sg * s0, k: 0, r: 0, w, p: 'sin' }]);
        }
        if (q.t === 'fn' && (q.f === 'sinh' || q.f === 'cosh')) { const l = lineal(q.a); if (!l) return false; const a = Math.exp(l.u0) / 2, b = Math.exp(-l.u0) / 2; return mult([{ c: a, k: 0, r: l.r, w: 0, p: null, h: q.f }, { c: q.f === 'sinh' ? -b : b, k: 0, r: -l.r, w: 0, p: null, h: q.f }]); }
        return false;
      }
      if (!fac(m)) return null;
      return base.map((b) => (b.w ? b : { ...b, p: null }));
    }
    try { enSuma(E.simp(ast), 1); } catch (e) { if (e === 0) return null; throw e; }
    const out = [];
    for (const t of ts) { const o = out.find((q) => q.k === t.k && Math.abs(q.r - t.r) < 1e-12 && Math.abs(q.w - t.w) < 1e-12 && q.p === t.p); if (o) { o.c += t.c; if (o.h !== t.h) o.h = undefined; } else out.push({ ...t }); }
    return out.filter((t) => Math.abs(t.c) > 1e-14);
  }
  function transTermino({ k, r, w, p }) {
    let base = !p ? R([1], [-r, 1]) : p === 'sin' ? R([w], [r * r + w * w, -2 * r, 1]) : R([-r, 1], [r * r + w * w, -2 * r, 1]);
    for (let i = 0; i < k; i++) base = simplifica(rDer(base));
    if (k % 2) base = R(pEsc(base.n, -1), base.d);
    return base;
  }
  function formaTabla({ c, k, r, w, p }) {
    const a = sMenos(r), q2 = w ? `${r === 0 ? 's^{2}' : `(${a})^{2}`} + ${cTxt(w * w)}` : '';
    let num = null, den = null, txt;
    if (!p) { num = FACT[k]; den = k === 0 ? a : r === 0 ? `s^{${k + 1}}` : `(${a})^{${k + 1}}`; }
    else if (k === 0 && p === 'sin') { num = w; den = q2; }
    else if (k === 0) txt = `{${a}}/{${q2}}`;
    else txt = factTxt(transTermino({ k, r, w, p }));
    if (num !== null) txt = `{${cTxt(num)}}/{${den}}`;
    return { c, txt, conC: num !== null ? frNum(c, num, den) : { c, s: txt } };
  }
  const fTermTxt = (t, v = 't') => [potT(t.k, v), expT(t.r, v), trigT(t.p, t.w, v)].filter(Boolean).join(' ');

  function gamma(x) {
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
    x -= 1;
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * a;
  }
  const expTxtS = (q) => (Math.abs(q - Math.round(q)) < 1e-12 ? String(Math.round(q)) : Math.abs(2 * q - Math.round(2 * q)) < 1e-12 ? `{${Math.round(2 * q)}}/{2}` : f(q, 6));
  function potencia(n) {
    const nT = (q) => !E.tieneX(q, 't');
    if (nT(n)) { const v = E.valor(n, 0, {}); return isFinite(v) ? { c: v, p: 0, r: 0 } : null; }
    if (n.t === 'x' && n.n === 't') return { c: 1, p: 1, r: 0 };
    if (n.t === 'neg') { const a = potencia(n.a); return a && { ...a, c: -a.c }; }
    if (n.t === '*' || n.t === '/') {
      const a = potencia(n.a), b = potencia(n.b); if (!a || !b) return null;
      return n.t === '*' ? { c: a.c * b.c, p: a.p + b.p, r: a.r + b.r } : b.c === 0 ? null : { c: a.c / b.c, p: a.p - b.p, r: a.r - b.r };
    }
    if (n.t === '^' && n.a.t === 'x' && n.a.n === 't' && nT(n.b)) { const v = E.valor(n.b, 0, {}); return isFinite(v) ? { c: 1, p: v, r: 0 } : null; }
    if ((n.t === '^' && n.a.t === 'c' && n.a.v === 'e') || (n.t === 'fn' && n.f === 'exp')) { const l = lineal(n.t === '^' ? n.b : n.a); return l && { c: Math.exp(l.u0), p: 0, r: l.r }; }
    if (n.t === 'fn' && (n.f === 'sqrt' || n.f === 'cbrt')) { const a = potencia(n.a), k = n.f === 'sqrt' ? 2 : 3; return a && a.r === 0 && a.c > 0 ? { c: a.c ** (1 / k), p: a.p / k, r: 0 } : null; }
    return null;
  }
  function especial(ast) {
    const nT = (q) => !E.tieneX(q, 't');
    const fAst = (tt) => E.valor(ast, 0, { t: Math.max(tt, 1e-9) });
    const pw = potencia(ast);
    if (pw && E.tieneX(ast, 't')) {
      const { c, p, r } = pw, q = p + 1;
      if (Math.abs(p - Math.round(p)) < 1e-12 && p >= 0) return null;
      if (q <= 1e-12) throw new Error(`ℒ{t^${f(p, 4).replace('−', '-')}} existiert nicht: das Integral ∫₀^∞ tᵖ e^{−st} dt divergiert bei t = 0 für p ≤ −1`);
      const semi = Math.abs(2 * q - Math.round(2 * q)) < 1e-12 && Math.abs(q - Math.round(q)) > 0.25, m = semi ? Math.round(q - 0.5) : 0;
      const coefG = semi ? FACT[2 * m] / (4 ** m * FACT[m]) : null, G = gamma(q);
      const den = `${r === 0 ? 's' : `(${sMenos(r)})`}^{${expTxtS(q)}}`;
      const numTxt = semi ? `${cTxt(c * coefG)} √π`.replace(/^1 √π$/, '√π') : `${cTxt(c)} Γ(${f(q, 6)})`.replace(/^1 Γ/, 'Γ');
      const Ftxt = `{${numTxt}}/{${den}}`, gc = coefG === 1 ? '' : `${cTxt(coefG)} `;
      const textoSemi = `$Γ(${expTxtS(q)}) = ${gc}√π ≈ ${f(G, 6)}$ (man verwendet, dass $Γ({1}/{2}) = √π$ und dass $Γ(x + 1) = x Γ(x)$).`;
      const textoNum = `$Γ(${f(q, 6)}) ≈ ${f(G, 6)}$ (er lässt sich nicht einfach darstellen: er wird numerisch berechnet).`;
      const pasos = [
        { t: 'Nicht ganze Potenz', html: `Für jedes $p > −1$ (ganz oder nicht), $ℒ\\{t^{p}\\} = ∫_0^∞ t^{p} e^{−st} dt = {Γ(p + 1)}/{s^{p+1}}$, wobei $Γ(x) = ∫_0^∞ u^{x−1} e^{−u} du$ die Gammafunktion ist ($Γ(n + 1) = n!$ y $Γ(x + 1) = x Γ(x)$).${r ? '<br>Mit $e^{at}$ davor wird $s$ durch $s − a$ ersetzt (Verschiebung in $s$).' : ''}` },
        { t: 'Diese Funktion', html: `$f(t) = ${E.texto(E.simp(ast))}$ ist $${c === 1 ? '' : `${cTxt(c)} `}t^{${expTxtS(p)}}${r ? ` e^{${linT(r)}}` : ''}$, mit $p = ${expTxtS(p)}$ und $p + 1 = ${expTxtS(q)}$.` },
        { t: 'Wert von Γ', html: semi ? textoSemi : textoNum },
        { t: 'Ergebnis', html: `$F(s) = ${Ftxt}$<br>Sie existiert für $s > ${cTxt(r)}$.` },
      ];
      return { modo: 'directa', saltos: true, especial: true, ts: [{ c, k: 0, r, w: 0, p: null }], conv: r, Ftxt, Ffact: Ftxt, Fcomun: Ftxt, Fval: (s) => (c * G) / (s - r) ** q, f: fAst, ftxt: E.texto(E.simp(ast)), polos: [], ceros: [], pasos };
    }
    if (ast.t === '/' && ast.b.t === 'x' && ast.b.n === 't') {
      const ts = terminos(ast.a);
      if (!ts || !ts.length) return null;
      const cero = ts.filter((t) => t.k === 0), pos = ts.filter((t) => t.k > 0);
      const f0 = cero.filter((t) => t.p !== 'sin').reduce((a, t) => a + t.c, 0);
      if (Math.abs(f0) > 1e-9) throw new Error(`ℒ{f(t)/t} existiert nicht: der Zähler ist ${f(f0, 4)} ≠ 0 bei t = 0 und f(t)/t wächst wie 1/t, dessen Integral divergiert`);
      const piezas = [], valores = [];
      const log = (c, s0) => { piezas.push({ c, s: s0 }); };
      const lineas = [];
      for (const t of cero) {
        const a = sMenos(t.r), q2 = `${t.r === 0 ? 's^{2}' : `(${a})^{2}`} + ${cTxt(t.w * t.w)}`;
        const u = t.r === 0 ? 'u' : t.r > 0 ? `u − ${cTxt(t.r)}` : `u + ${cTxt(-t.r)}`;
        if (!t.p) { log(-t.c, `ln(${t.r === 0 ? 's' : a})`); valores.push((s) => -t.c * Math.log(s - t.r)); lineas.push(`$ℒ\{${fTermTxt(t)}\} = {${cTxt(t.c)}}/{${t.r === 0 ? 's' : a}}$ &ensp;⇒&ensp; $∫_s^∞ {${cTxt(t.c)}}/{${u}} du$ ergibt $${t.c > 0 ? '−' : ''}${Math.abs(t.c) === 1 ? '' : cTxt(Math.abs(t.c)) + ' '}ln(${t.r === 0 ? 's' : a})$ plus eine unendliche Konstante, die sich mit den anderen Termen aufhebt (die Summe dieser Koeffizienten ist 0)`); }
        else if (t.p === 'cos') { log(-t.c / 2, `ln(${q2})`); valores.push((s) => (-t.c / 2) * Math.log((s - t.r) ** 2 + t.w * t.w)); lineas.push(`$ℒ\{${fTermTxt(t)}\} = ${cTxt(t.c)} {${a}}/{${q2}}$ &ensp;⇒&ensp; $∫_s^∞ ${cTxt(t.c)} {${u}}/{(${u})^{2} + ${cTxt(t.w * t.w)}} du$ ergibt $−{${cTxt(t.c)}}/{2} ln(${q2})$ plus eine unendliche Konstante, die sich mit den anderen Termen aufhebt`); }
        else { log(t.c, `arctg({${cTxt(t.w)}}/{${a}})`); valores.push((s) => t.c * Math.atan(t.w / (s - t.r))); lineas.push(`$ℒ\{${fTermTxt(t)}\} = {${cTxt(t.c * t.w)}}/{${q2}}$ &ensp;⇒&ensp; $∫_s^∞ {${cTxt(t.c * t.w)}}/{(${u})^{2} + ${cTxt(t.w * t.w)}} du = ${t.c === 1 ? '' : cTxt(t.c) + ' '}[{π}/{2} − arctg({${a}}/{${cTxt(t.w)}})] = ${t.c === 1 ? '' : cTxt(t.c) + ' '}arctg({${cTxt(t.w)}}/{${a}})$`); }
      }
      for (const t of pos) {
        const t2 = { ...t, k: t.k - 1 }, F2 = formaTabla(t2), b = transTermino(t2);
        piezas.push(F2.conC); valores.push((s) => t.c * pVal(b.n, s) / pVal(b.d, s));
        lineas.push(`$${fTermTxt(t)} / t = ${fTermTxt(t2) || '1'}$ enthält keine Division mehr: $ℒ\\{${fTermTxt(t2) || '1'}\\} = ${F2.txt}$`);
      }
      const conv = Math.max(...ts.map((t) => t.r));
      const Ftxt = suma(piezas);
      const G = ts.length > 1 ? `${suma(ts.map((t) => ({ c: t.c, s: fTermTxt(t) })))}` : fTermTxt(ts[0]);
      const pasos = [
        { t: 'Division durch t', html: `Wenn $lim_{t→0} {f(t)}/{t}$, dann $ℒ\\{{f(t)}/{t}\\} = ∫_s^∞ F(u) du$ (die Transformierte von $s$ bis $∞$ integrieren).` },
        { t: 'Zähler', html: `$f(t) ⋅ t = ${G}$; bei $t = 0$ ist es $${f(f0, 4)}$, also hat $f(t)/t$ bei 0 einen endlichen Grenzwert und die Regel ist anwendbar.` },
        { t: 'F(u) von s bis ∞ integrieren', html: lineas.join('<br>') },
        { t: 'Ergebnis', html: `$F(s) = ${Ftxt}$<br>Existiert für $s > ${cTxt(conv)}$.` },
      ];
      return { modo: 'directa', saltos: true, especial: true, ts, conv, Ftxt, Ffact: Ftxt, Fcomun: Ftxt, Fval: (s) => valores.reduce((a, g) => a + g(s), 0), f: fAst, ftxt: E.texto(E.simp(ast)), polos: [], ceros: [], pasos };
    }
    return null;
  }

  function periodica(sc) {
    if (vacio(sc.f)) throw new Error('f(t) fehlt für eine Periode');
    const T = num(sc.T, 'el periodo T');
    if (!(T > 0)) throw new Error('Die Periode T muss positiv sein');
    const ast = leeT(sc.f, 'f(t)');
    if (E.tieneX(ast, 's')) throw new Error('f(t) darf s nicht enthalten');
    const ps = piezasT(ast, 'f(t)');
    if (!ps.length) throw new Error('f(t) ist 0');
    if (ps.some((p) => Math.abs(p.d) > 1e-14)) throw new Error('Mit Deltas innerhalb der Periode kann ich sie nicht berechnen: verwende Sprünge, Rampen und stückweise Funktionen');
    const piezas = ps.map((p) => ({ a: p.a, terms: p.ts, d: p.d })), uno = evalPiezas(piezas);
    for (const tt of [T * 1.0001 + 1e-6, T * 1.3 + 0.17, T * 2.9 + 0.31]) if (Math.abs(uno(tt)) > 1e-9 * Math.max(1, Math.abs(uno(T / 2)))) throw new Error(`Schreibe nur eine Periode: f(t) muss für t ≥ ${cTxt(T)} (stückweise: „… wenn 0 ≤ t < ${cTxt(T)}“)`);
    const gs = ps.map((p) => { let Rg = R([0]); for (const t of p.ts) { const b = transTermino(t); Rg = rSuma(Rg, R(pEsc(b.n, t.c), b.d)); } return { a: p.a, R: simplifica(Rg) }; });
    const inner = directaSaltos(ast, sc), G = sgTxt(inner.gs ? inner.gs : gs);
    const den = `1 − ${eS(T)}`, Ftxt = `{${G}}/{${den}}`;
    const per = (tt) => uno(((tt % T) + T) % T);
    const pasos = [
      { t: 'Periodische Funktion', html: `Si $f(t + T) = f(t)$, $ℒ\\{f\\} = {1}/{1 − e^{−sT}} ∫_0^T f(t) e^{−st} dt$: es wird nur die erste Periode transformiert und durch $1 − e^{−sT}$ (die geometrische Reihe $1 + e^{−sT} + e^{−2sT} + …$ der folgenden Perioden). Hier $T = ${cTxt(T)}$.` },
      ...inner.pasos.filter((q) => q.t !== 'Ergebnis').map((q) => ({ ...q, t: q.t })),
      { t: 'Transformierte einer Periode', html: `$G(s) = ∫_0^{${cTxt(T)}} f(t) e^{−st} dt = ${G}$` },
      { t: 'Ergebnis', html: `$F(s) = {G(s)}/{${den}} = ${Ftxt}$<br>Sie existiert für $s > 0$. Sie hat unendlich viele Pole bei $s = {2πik}/{${cTxt(T)}}$ (die von $1 − e^{−sT}$, die $G$ nicht aufhebt).` },
    ];
    return { modo: 'directa', saltos: true, periodica: true, periodo: T, piezas, ts: ps.flatMap((p) => p.ts), conv: 0, Ftxt, Ffact: Ftxt, Fcomun: Ftxt, Fval: (s) => sgVal(gs, s) / (1 - Math.exp(-s * T)), f: per, ftxt: `f(t) mit Periode ${cTxt(T)}`, polos: [], ceros: [], pasos, G: (s) => sgVal(gs, s) };
  }

  function directa(sc) {
    if (vacio(sc.f)) throw new Error('f(t) fehlt');
    const ast = leeT(sc.f, 'f(t)');
    if (E.tieneX(ast, 's')) throw new Error('f(t) darf s nicht enthalten');
    if (tieneSalto(ast)) return directaSaltos(ast, sc);
    linealiza = false;
    const ts = terminos(ast);
    if (!ts) { const es = especial(ast); if (es) return es; throw new Error('Ich kann nur Summen von Termen c·tⁿ·e^{at}·sin(bt) oder cos(bt) (auch sinh und cosh), t hoch beliebiger Zahl (√t, t^1,5…) und Quotienten f(t)/t wie sin(t)/t transformieren'); }
    if (!ts.length) throw new Error('f(t) ist 0');
    const pasos = [];
    if (ts.length > 1) pasos.push({ t: 'Linearität', html: `$ℒ\\{a f + b g\\} = a F(s) + b G(s)$: Jeder Term wird einzeln transformiert.<br>$f(t) = ${suma(ts.map((t) => ({ c: t.c, s: fTermTxt(t) })))}$` });
    const usa = new Set();
    const lineas = ts.map((t) => {
      const ft = fTermTxt(t), F = formaTabla(t);
      if (!t.p && t.k === 0 && t.r === 0) usa.add('$ℒ\\{1\\} = {1}/{s}$');
      if (!t.p && t.k > 0) usa.add('$ℒ\\{t^{n}\\} = {n!}/{s^{n+1}}$');
      if (t.p === 'sin') usa.add('$ℒ\\{sen(bt)\\} = {b}/{s^{2} + b^{2}}$');
      if (t.p === 'cos') usa.add('$ℒ\\{cos(bt)\\} = {s}/{s^{2} + b^{2}}$');
      if (t.r) usa.add('$ℒ\\{e^{at} f(t)\\} = F(s − a)$ (Verschiebung in s)');
      if (t.k && t.p) usa.add('$ℒ\\{t^{n} f(t)\\} = (−1)^{n} {d^{n}F}/{ds^{n}}$');
      if (t.k && t.p) { const b = formaTabla({ ...t, k: 0 }), d = t.k === 1 ? '−{d}/{ds}' : `${t.k % 2 ? '−' : ''}{d^{${t.k}}}/{ds^{${t.k}}}`; return `$ℒ\\{${fTermTxt({ ...t, k: 0 })}\\} = ${b.txt}$ &ensp;⇒&ensp; $ℒ\\{${ft}\\} = ${d} (${b.txt}) = ${F.txt}$`; }
      return `$ℒ\\{${ft || '1'}\\} = ${F.txt}$`;
    });
    if (linealiza) pasos.unshift({ t: 'Linearisieren', html: 'Produkte von Sinus und Kosinus werden in Summen umgewandelt: $sin A cos B = {1}/{2} [sin(A + B) + sin(A − B)]$, $cos A cos B = {1}/{2} [cos(A − B) + cos(A + B)]$, $sin A sin B = {1}/{2} [cos(A − B) − cos(A + B)]$. Zum Beispiel $sin^{2} t = {1}/{2} − {1}/{2} cos (2 t)$.' });
    pasos.push({ t: 'Tabelle und Eigenschaften', html: `${[...usa].join('<br>')}` });
    pasos.push({ t: 'Jeder Term', html: lineas.join('<br>') });
    let Fs = R([0]);
    for (const t of ts) { const b = transTermino(t); Fs = simplifica(rSuma(Fs, R(pEsc(b.n, t.c), b.d))); }
    const hechos = new Set(), sumaTxt = [];
    ts.forEach((t, i) => {
      if (hechos.has(i)) return;
      const j = t.h && t.k === 0 ? ts.findIndex((o, jj) => jj > i && !hechos.has(jj) && o.h === t.h && o.k === 0 && !o.p && !t.p && Math.abs(Math.abs(o.c) - Math.abs(t.c)) < 1e-12) : -1;
      if (j < 0) { sumaTxt.push(formaTabla(t).conC); return; }
      hechos.add(j);
      const al = (t.r + ts[j].r) / 2, a = Math.abs(t.r - ts[j].r) / 2, d = `${Math.abs(al) < 1e-12 ? 's^{2}' : `(${sMenos(al)})^{2}`} − ${cTxt(a * a)}`, cosh = Math.abs(t.c - ts[j].c) < 1e-12;
      const c = 2 * (cosh ? t.c : (t.r > ts[j].r ? t.c : ts[j].c));
      sumaTxt.push(cosh ? { c, s: `{${sMenos(al)}}/{${d}}` } : frNum(c, a, d));
      usa.add(cosh ? '$ℒ\\{cosh(at)\\} = {s}/{s^{2} − a^{2}}$' : '$ℒ\\{senh(at)\\} = {a}/{s^{2} − a^{2}}$');
    });
    const conv = Math.max(...ts.map((t) => t.r));
    pasos.push({ t: 'Ergebnis', html: `$F(s) = ${suma(sumaTxt)}$${ts.length > 1 ? `<br>Mit gemeinsamem Nenner: $F(s) = ${factTxt(Fs)}$` : ''}<br>Existiert für $s > ${cTxt(conv)}$.` });
    const fn = (tt) => ts.reduce((s, q) => s + q.c * tt ** q.k * Math.exp(q.r * tt) * (q.p === 'sin' ? Math.sin(q.w * tt) : q.p === 'cos' ? Math.cos(q.w * tt) : 1), 0);
    return { modo: 'directa', ts, conv, F: Fs, Ftxt: suma(sumaTxt), Fcomun: rTxt(Fs), Ffact: factTxt(Fs), f: fn, ftxt: suma(ts.map((t) => ({ c: t.c, s: fTermTxt(t) }))), polos: raicesSeguras(Fs.d), ceros: raicesSeguras(Fs.n), pasos };
  }
  function raicesSeguras(p) { try { return raices(p); } catch (e) { return []; } }

  function invierte(F, pasos, nombre = 'F') {
    const q = simplifica(F);
    if (grado(q.d) < 1) throw new Error(`${nombre}(s) hat keinen Nenner mit s: Die Rücktransformierte wäre eine Dirac-Delta`);
    if (grado(q.n) >= grado(q.d)) throw new Error(`${nombre}(s) muss echt gebrochen sein (Zählergrad kleiner als Nennergrad); sonst enthält die Rücktransformierte Dirac-Deltas`);
    const rs = residuos(q);
    const polosTxt = rs.filter(({ p }) => p.im > -1e-12).map(({ p, m }) => { const par = p.im > 1e-12, b = Math.abs(p.im), bt = Math.abs(b - 1) < 1e-12 ? '' : cTxt(b) + ' '; return `$s = ${!par ? cTxt(p.re) : `${Math.abs(p.re) < 1e-12 ? '±' : cTxt(p.re) + ' ±'} ${bt}i`}$${m > 1 ? ` (${m === 2 ? 'doble' : m === 3 ? 'triple' : `multiplicidad ${m}`}${par ? 's' : ''})` : ''}`; });
    pasos.push({ t: 'Pole', html: `Die Nullstellen des Nenners $${factTxt(R([1], q.d)).replace(/^\{1\}\/\{(.*)\}$/, '$1')} = 0$ sind ${polosTxt.join(', ')}.` });
    const frac = [], terms = [];
    for (const { p, m, A } of rs) {
      if (Math.abs(p.im) < 1e-12) {
        A.forEach((a, j) => { frac.push(frNum(a.re, 1, j ? (Math.abs(p.re) < 1e-12 ? `s^{${j + 1}}` : `(${sMenos(p.re)})^{${j + 1}}`) : sMenos(p.re))); terms.push({ c: a.re / FACT[j], k: j, r: p.re, w: 0, p: null }); });
      } else if (p.im > 0) {
        const al = p.re, be = p.im, Q = [al * al + be * be, -2 * al, 1], Qtxt = `${Math.abs(al) < 1e-12 ? 's^{2}' : `(${sMenos(al)})^{2}`} + ${cTxt(be * be)}`;
        A.forEach((a, j) => { terms.push({ c: (2 * a.re) / FACT[j], k: j, r: al, w: be, p: 'cos' }, { c: (-2 * a.im) / FACT[j], k: j, r: al, w: be, p: 'sin' }); });
        const cp = (z) => [C(-z.re, -z.im), C(1)], cpMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(null).map(() => C(0)); a.forEach((x, i) => b.forEach((y, k) => { r[i + k] = cAdd(r[i + k], cMul(x, y)); })); return r; };
        let Nre = [0];
        A.forEach((a, j) => { let t = [a]; for (let i = 0; i < m - 1 - j; i++) t = cpMul(t, cp(p)); for (let i = 0; i < m; i++) t = cpMul(t, cp(C(p.re, -p.im))); Nre = pSuma(Nre, t.map((z) => 2 * z.re)); });
        const restos = [];
        for (let i = 0; i < m; i++) { const r = Nre.slice(), qq = new Array(Math.max(1, r.length - 2)).fill(0); for (let d = r.length - 1; d >= 2; d--) { const k = r[d]; qq[d - 2] = k; r[d] -= k; r[d - 1] -= k * Q[1]; r[d - 2] -= k * Q[0]; } restos.push([r[0] || 0, r[1] || 0]); Nre = qq; }
        restos.forEach((r, i) => {
          const jj = m - i, den = jj > 1 ? `(${Qtxt})^{${jj}}` : Qtxt;
          const ent = (x) => Math.abs(x - Math.round(x)) < 1e-9, mcd = (x, y) => (y ? mcd(y, x % y) : x);
          if (Math.abs(r[1]) > 1e-10) {
            let c = 1;
            if (ent(r[0]) && ent(r[1])) c = Math.sign(r[1]) * mcd(Math.abs(Math.round(r[1])), Math.abs(Math.round(r[0])));
            else if (ent(r[0] / r[1])) c = r[1];
            frac.push({ c, s: `{${pTxt([r[0] / c, r[1] / c])}}/{${den}}` });
          }
          else if (Math.abs(r[0]) > 1e-10) frac.push(frNum(r[0], 1, den));
        });
      }
    }
    const fracTxt = suma(frac);
    const reales = rs.filter((x) => Math.abs(x.p.im) < 1e-12), compl = rs.filter((x) => x.p.im > 1e-12);
    let h = `$${nombre}(s) = ${fracTxt}$`;
    if (reales.some((x) => x.m === 1)) {
      h += `<br>Jeder Koeffizient eines einfachen Pols ergibt sich durch Abdecken seines Faktors: $A = [(s − p) ${nombre}(s)]_{s = p}$`;
      h += reales.filter((x) => x.m === 1).map(({ p, A }) => `<br>$[(${sMenos(p.re)}) ${nombre}(s)]_{s = ${cTxt(p.re)}} = ${cTxt(A[0].re)}$`).join('');
    }
    if (reales.some((x) => x.m > 1)) h += '<br>Bei einem Pol der Vielfachheit m gilt $A_{m−j} = {1}/{j!} [{d^{j}}/{ds^{j}} ((s − p)^{m} F(s))]_{s = p}$.';
    if (compl.length) h += '<br>Jedes Paar komplexer Pole $α ± βi$ ergibt einen Term $(Bs + C)/((s − α)^{2} + β^{2})$, der sich aufspaltet in $B (s − α)/(…) + (C + Bα)/β · β/(…)$.';
    if (compl.some((x) => x.m > 1)) h += '<br>Bei doppelten komplexen Polen rechnet man mit dem komplexen $p = α + βi$: $ℒ^{−1}\\{{A}/{(s − p)^{2}} + {Ā}/{(s − p̄)^{2}}\\} = 2 t e^{αt} ("Re" A cos βt − "Im" A sin βt)$.';
    pasos.push({ t: 'Partialbrüche', html: h });
    const ft = terms.filter((t) => Math.abs(t.c) > 1e-10);
    const tab = [];
    if (reales.length) tab.push('$ℒ^{−1}\\{{1}/{s − a}\\} = e^{at}$');
    if (reales.some((x) => x.m > 1)) tab.push('$ℒ^{−1}\\{{1}/{(s − a)^{n+1}}\\} = {t^{n}}/{n!} e^{at}$');
    if (compl.length) tab.push('$ℒ^{−1}\\{{s − α}/{(s − α)^{2} + β^{2}}\\} = e^{αt} cos(βt)$, $ℒ^{−1}\\{{β}/{(s − α)^{2} + β^{2}}\\} = e^{αt} sen(βt)$');
    pasos.push({ t: 'Rücktransformation Term für Term', html: `${tab.join('<br>')}<br>$f(t) = ${suma(ft.map((t) => ({ c: t.c, s: fTermTxt(t) })))}$ &ensp; für $t ≥ 0$` });
    return { rs, terms: ft, frac: fracTxt, txt: suma(ft.map((t) => ({ c: t.c, s: fTermTxt(t) }))) };
  }
  const evalTerms = (ts) => (tt) => ts.reduce((s, q) => s + q.c * tt ** q.k * Math.exp(q.r * tt) * (q.p === 'sin' ? Math.sin(q.w * tt) : q.p === 'cos' ? Math.cos(q.w * tt) : 1), 0);
  function limites(F, rs, pasos, F0 = F) {
    const q = normaliza(F), sF = simplifica(R(pMul(q.n, [0, 1]), q.d)), q0 = normaliza(F0), sF0 = esCero(F0) ? R([0]) : simplifica(R(pMul(q0.n, [0, 1]), q0.d));
    const gn = grado(sF0.n), gd = grado(sF0.d), ini = esCero(F0) ? 0 : gn < gd ? 0 : gn === gd ? limpia(sF0.n)[gn] / limpia(sF0.d)[gd] : Infinity;
    const estable = rs.every(({ p }) => p.re < -1e-12 || (Math.abs(p.re) < 1e-12 && Math.abs(p.im) < 1e-12 && rs.find((x) => x.p === p).m === 1));
    const fin = estable ? pVal(sF.n, 0) / pVal(sF.d, 0) : null;
    pasos.push({ t: 'Anfangs- und Endwert', html: `Anfangswert: $f(0^{+}) = lim_{s→∞} s F(s) = ${isFinite(ini) ? cTxt(ini) : '∞'}$<br>${estable ? `Endwert: $lim_{t→∞} f(t) = lim_{s→0} s F(s) = ${cTxt(fin)}$` : 'Endwert: existiert nicht, weil es Pole mit positivem Realteil oder auf der imaginären Achse gibt (außer einem einfachen Pol bei 0), und f(t) unbegrenzt wächst oder oszilliert.'}` });
    return { ini, fin };
  }
  function inversa(sc) {
    if (vacio(sc.F)) throw new Error('F(s) fehlt');
    const ast = E.lee(sc.F, 'F(s)', ['s']);
    if (E.tieneX(ast, 't')) throw new Error('F(s) darf t nicht enthalten');
    const igualG = () => { try { const r = simplifica(racional(ast)); return grado(r.d) >= 1 && grado(r.n) === grado(r.d); } catch (e) { return false; } };
    if (tieneExpS(ast) || igualG()) {
      const gs = gruposS(ast, 'F(s)'), pasos = [];
      if (!gs.length) throw new Error('F(s) ist 0');
      const inv = invierteSG(gs, pasos), tot = gs.reduce((x, g) => rSuma(x, g.R), R([0])), g0 = gs.find((g) => !g.a);
      const prop = (r) => { const q = normaliza(r), gn = grado(q.n); return gn === grado(q.d) && gn ? simplifica(rSuma(q, R([-limpia(q.n)[gn]]))) : gn ? q : R([0]); };
      const lim = limites(prop(tot), inv.rs, pasos, g0 ? prop(g0.R) : R([0]));
      return { modo: 'inversa', saltos: true, gs, Fcomun: sgTxt(gs), Ffact: sgTxt(gs), Fval: (s) => sgVal(gs, s), ...inv, lim, polos: inv.rs, ceros: [], pasos };
    }
    const F = simplifica(racional(ast)), pasos = [];
    pasos.push({ t: 'Rationale Funktion', html: `$F(s) = ${rTxt(F)}${factTxt(F) !== rTxt(F) ? ` = ${factTxt(F)}` : ''}$` });
    const inv = invierte(F, pasos), lim = limites(F, inv.rs, pasos);
    return { modo: 'inversa', F, Fcomun: rTxt(F), Ffact: factTxt(F), ...inv, f: evalTerms(inv.terms), lim, polos: inv.rs, ceros: raicesSeguras(normaliza(F).n), pasos };
  }

  function edo(sc) {
    const orden = sc.orden === '1' ? 1 : 2, a = orden === 2 ? num(sc.a, 'der Koeffizient von y″') : 0, b = num(sc.b, `der Koeffizient von y′`), c = num(sc.c, 'der Koeffizient von y');
    if (orden === 2 && a === 0) throw new Error('Der Koeffizient von y″ darf nicht 0 sein (sonst wäre es erster Ordnung)');
    if (orden === 1 && b === 0) throw new Error('Der Koeffizient von y′ darf nicht 0 sein');
    const y0 = num(sc.y0, 'y(0)'), v0 = orden === 2 ? num(sc.v0, 'y′(0)') : 0, pasos = [];
    let G = R([0]), g = () => 0, gts = [], GS = null, gtxt = '0';
    if (!vacio(sc.g) && String(sc.g).trim() !== '0') {
      const ast = leeT(sc.g, 'g(t)');
      if (tieneSalto(ast)) { const T = transformaT(ast, 'g(t)'); GS = T.gs; g = T.f; gtxt = T.txt; }
      else {
        gts = terminos(ast);
        if (!gts) throw new Error('g(t) muss eine Summe von Termen der Form c·tⁿ·e^{at}·sin(bt) oder cos(bt) sein, mit Sprüngen u(t − a) oder Deltas δ(t − a)');
        for (const t of gts) { const q = transTermino(t); G = rSuma(G, R(pEsc(q.n, t.c), q.d)); }
        g = evalTerms(gts); gtxt = suma(gts.map((t) => ({ c: t.c, s: fTermTxt(t) })));
      }
    }
    const ec = `${orden === 2 ? `${a === 1 ? '' : cTxt(a) + ' '}y″ ` : ''}${suma([...(orden === 2 ? [] : []), { c: b, s: 'y′' }, { c, s: 'y' }]).replace(/^(?!−)/, orden === 2 ? '+ ' : '').replace(/^\+ −/, '− ')} = ${gtxt}`;
    pasos.push({ t: 'Gleichung', html: `$${ec}$, mit $y(0) = ${cTxt(y0)}$${orden === 2 ? ` und $y′(0) = ${cTxt(v0)}$` : ''}` });
    const dentro = (ts) => suma(ts) === '0' ? '0' : suma(ts);
    const lado = [orden === 2 ? { c: a, s: y0 || v0 ? `(${dentro([{ c: 1, s: 's^{2}Y' }, { c: -y0, s: 's' }, { c: -v0, s: '' }])})` : 's^{2}Y' } : null, { c: b, s: y0 ? `(sY − ${cTxt(y0)})`.replace('− −', '+ ') : 'sY' }, { c, s: 'Y' }].filter(Boolean);
    pasos.push({ t: 'Transformation', html: `Mit $ℒ\\{y′\\} = sY − y(0)$${orden === 2 ? ' und $ℒ\\{y″\\} = s^{2}Y − s y(0) − y′(0)$' : ''}:<br>$${suma(lado)} = ${GS ? sgTxt(GS) : gts.length ? factTxt(G) : '0'}$` });
    const car = orden === 2 ? [c, b, a] : [c, b], ini = orden === 2 ? [a * v0 + b * y0, a * y0] : [b * y0];
    const hayIni = limpia(ini).some((x) => Math.abs(x) > 1e-12);
    let out;
    if (!GS) {
      const Y = simplifica(rDiv(rSuma(G, R(ini)), R(car)));
      pasos.push({ t: 'Auflösen nach Y(s)', html: `$(${pTxt(car)}) Y(s) = ${gts.length ? `${factTxt(G)}${hayIni ? ` + ${pTxt(ini)}`.replace('+ −', '− ') : ''}` : pTxt(ini)}$<br>$Y(s) = ${factTxt(Y)}$` });
      const inv = invierte(Y, pasos, 'Y');
      pasos[pasos.length - 1].t = 'Lösung';
      pasos[pasos.length - 1].html = pasos[pasos.length - 1].html.replace('f(t) =', 'y(t) =');
      out = { G, Y, Fcomun: rTxt(Y), Ffact: factTxt(Y), ...inv, f: evalTerms(inv.terms), polos: inv.rs, ceros: raicesSeguras(normaliza(Y).n) };
    } else {
      const YS = sgSuma(sgMulR(GS, R([1], car)), hayIni ? [{ a: 0, R: R(ini, car) }] : []).filter((q) => !esCero(q.R));
      pasos.push({ t: 'Auflösen nach Y(s)', html: `$(${pTxt(car)}) Y(s) = ${sgTxt(GS)}${hayIni ? ` + ${pTxt(ini)}`.replace('+ −', '− ') : ''}$<br>$Y(s) = ${sgTxt(YS)}$` });
      const inv = invierteSG(YS, pasos, 'Y');
      pasos[pasos.length - 1].t = 'Lösung';
      out = { G: GS, Y: YS, Fcomun: sgTxt(YS), Ffact: sgTxt(YS), ...inv, polos: inv.rs, ceros: [] };
    }
    const H = R([1], car), hI = invierte(H, []), hE = invierte(R([1], pMul(car, [0, 1])), []);
    pasos.push({ t: 'Übertragungsfunktion', html: `Bei verschwindenden Anfangsbedingungen gilt $Y(s) = H(s) G(s)$ mit $H(s) = ${factTxt(H)}$.<br>Impulsantwort (mit $g = δ(t)$): $h(t) = ℒ^{−1}\\{H(s)\\} = ${hI.txt}$<br>Sprungantwort (mit $g = u(t)$): $ℒ^{−1}\\{{H(s)}/{s}\\} = ${hE.txt}$<br>Und allgemein ist der erzwungene Anteil die Faltung $(h * g)(t)$.` });
    return { modo: 'edo', orden, a, b, c, y0, v0, g, ...out, H, htxt: hI.txt, Htxt: factTxt(H), escTxt: hE.txt, ec, pasos };
  }

  const T_ = { t: 'x', n: 't' }, uno = E.N(1), menos = E.N(-1);
  const opN = (o, a, b) => ({ t: o, a, b });
  const tieneSalto = (n) => !!n && ((n.t === 'fn' && (n.f === 'u' || n.f === 'δ')) || tieneSalto(n.a) || tieneSalto(n.b));
  const esExpS = (n) => n.t === '^' && n.a.t === 'c' && n.a.v === 'e' && E.tieneX(n.b, 's');
  const tieneExpS = (n) => !!n && (esExpS(n) || tieneExpS(n.a) || tieneExpS(n.b));
  const corre = (n, a) => (n.t === 'x' && n.n === 't' ? opN('+', T_, E.N(a)) : n.a ? { ...n, a: corre(n.a, a), ...(n.b ? { b: corre(n.b, a) } : {}) } : n);
  function sumandos(n, hay) {
    if (!hay(n)) return [[n]];
    if (n.t === '+') return [...sumandos(n.a, hay), ...sumandos(n.b, hay)];
    if (n.t === '-') return [...sumandos(n.a, hay), ...sumandos(n.b, hay).map((fs) => [menos, ...fs])];
    if (n.t === 'neg') return sumandos(n.a, hay).map((fs) => [menos, ...fs]);
    if (n.t === '*') { const A = sumandos(n.a, hay), B = sumandos(n.b, hay); return A.flatMap((x) => B.map((y) => [...x, ...y])); }
    if (n.t === '/' && !hay(n.b)) return sumandos(n.a, hay).map((fs) => [...fs, opN('/', uno, n.b)]);
    if (n.t === '^' && n.a.t === 'fn' && n.a.f === 'u' && n.b.t === 'n' && Number.isInteger(n.b.v) && n.b.v > 0) return [[n.a]];
    return [[n]];
  }
  const prodF = (fs) => (fs.length ? fs.reduce((x, y) => opN('*', x, y)) : uno);
  const minus = (n) => n[0].toLowerCase() + n.slice(1);
  const tA = (a) => (Math.abs(a) < 1e-12 ? 't' : `t − ${cTxt(a)}`);
  const eS = (a) => `e^{−${linT(a, 's')}}`;

  function trozos(src, nom) {
    const ps = String(src).split(';').map((x) => x.trim()).filter(Boolean), out = [];
    for (const p of ps) {
      const m = p.match(/^(.*?)\s+(?:si|if)\s+(.+)$/i);
      if (!m) throw new Error(`${nom}: Jedes Teilstück muss die Form «Ausdruck falls a ≤ t < b» haben, getrennt durch «;»`);
      const c = m[2].replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/\s+/g, '');
      let a = 0, b = Infinity, q;
      if ((q = c.match(/^(.+?)<=?t<=?(.+)$/))) { a = num(q[1], 'der Anfang des Teilstücks'); b = num(q[2], 'das Ende des Teilstücks'); }
      else if ((q = c.match(/^t>=?(.+)$/))) a = num(q[1], 'der Anfang des Teilstücks');
      else if ((q = c.match(/^t<=?(.+)$/))) b = num(q[1], 'das Ende des Teilstücks');
      else throw new Error(`${nom}: Ich verstehe die Bedingung «${m[2]}» nicht; schreibe a ≤ t < b, t ≥ a oder t < b`);
      if (!(b > a)) throw new Error(`${nom}: Im Teilstück «${p}» muss das Ende größer als der Anfang sein`);
      if (a < 0) a = 0;
      out.push({ g: E.lee(m[1], nom, ['t']), a, b });
    }
    if (!out.length) throw new Error(`Es fehlt ${nom}`);
    return out;
  }
  function leeT(src, nom) {
    const pre = String(src).replace(/(^|[^a-zA-Záéíóúñ])[uH]\s*\(/g, '$1escalon(').replace(/δ\s*\(/g, 'delta(');
    if (!/\bsi\b/i.test(pre)) return E.lee(pre, nom, ['t']);
    const ts = trozos(pre, nom), U = (a) => ({ t: 'fn', f: 'u', a: opN('-', T_, E.N(a)) });
    const ast = ts.map(({ g, a, b }) => opN('*', g, isFinite(b) ? opN('-', U(a), U(b)) : U(a))).reduce((x, y) => opN('+', x, y));
    ast.trozos = ts;
    return ast;
  }
  const trozosTxt = (ts) => ts.map(({ g, a, b }) => `$${E.texto(g)}$ &ensp; falls &ensp; $${isFinite(b) ? `${cTxt(a)} ≤ t < ${cTxt(b)}` : `t ≥ ${cTxt(a)}`}$`).join('<br>');
  const trozosU = (ts) => suma(ts.filter(({ g }) => !(g.t === 'n' && g.v === 0)).map(({ g, a, b }) => { const x = E.texto(g), u1 = a ? `u(${tA(a)})` : '1'; return { c: 1, s: `${/[ ]/.test(x) ? `(${x})` : x === '1' ? '' : x} [${isFinite(b) ? `${u1} − u(${tA(b)})` : u1}]`.trim() }; }));

  const linealT = (arg, que) => { const l = lineal(arg); if (!l || Math.abs(l.r) < 1e-14) throw new Error(`Innerhalb von ${que}( ) muss t − a stehen`); return { r: l.r, a: -l.u0 / l.r }; };
  function piezasT(ast, nom) {
    const G = new Map(), grupo = (a) => { const k = Math.round(a * 1e9) / 1e9; if (!G.has(k)) G.set(k, { a, g: [], d: 0 }); return G.get(k); };
    for (const fs of sumandos(ast, tieneSalto)) {
      let a = 0, d = null, k = 1;
      const resto = [];
      for (const q of fs) {
        if (q.t === 'fn' && q.f === 'u') { const l = linealT(q.a, 'u'); if (l.r < 0) throw new Error(`${nom}: Ich kenne nur den Sprung u(t − a), der bei t = a einschaltet (nicht u(a − t))`); a = Math.max(a, l.a); }
        else if (q.t === 'fn' && q.f === 'δ') { if (d !== null) throw new Error(`${nom}: Ich kann zwei Deltas nicht multiplizieren`); const l = linealT(q.a, 'δ'); d = l.a; k /= Math.abs(l.r); }
        else if (tieneSalto(q)) throw new Error(`${nom}: u und δ müssen als Faktoren auftreten, nicht innerhalb einer anderen Funktion`);
        else resto.push(q);
      }
      const g = prodF(resto);
      if (d !== null) {
        if (d < -1e-12 || d < a - 1e-12) continue;
        const v = k * E.valor(g, 0, { t: d });
        if (!isFinite(v)) throw new Error(`${nom}: Der Faktor der Delta hat bei t = ${cTxt(d)} keinen Wert`);
        grupo(Math.max(0, d)).d += v;
      } else grupo(a).g.push(g);
    }
    const out = [];
    for (const q of [...G.values()].sort((x, y) => x.a - y.a)) {
      let ts = [], gts = [];
      if (q.g.length) {
        const gA = q.g.reduce((x, y) => opN('+', x, y));
        ts = terminos(q.a ? corre(gA, q.a) : gA);
        if (!ts) throw new Error(`${nom}: Der Faktor jedes Sprungs muss eine Summe von Termen der Form c·tⁿ·e^{at}·sin(bt) oder cos(bt) sein`);
        gts = q.a ? terminos(gA) || [] : ts;
      }
      let R = R_([0]);
      for (const t of ts) { const b = transTermino(t); R = rSuma(R, R_(pEsc(b.n, t.c), b.d)); }
      if (Math.abs(q.d) > 1e-14) R = rSuma(R, R_([q.d]));
      out.push({ a: q.a, ts, gts, d: q.d, R: simplifica(R) });
    }
    return out.filter((q) => q.ts.length || Math.abs(q.d) > 1e-14);
  }
  const R_ = (n, d) => R(n, d);
  const esCero = (r) => limpia(r.n).every((c) => Math.abs(c) < 1e-14);
  function pieza(r, a) {
    const q = normaliza(r), N = limpia(q.n), ex = a ? eS(a) : '';
    if (grado(q.d) === 0) {
      const p = pEsc(N, 1 / q.d[0]);
      return grado(p) === 0 ? [{ c: p[0], s: ex }] : [{ c: 1, s: `${ex ? ex + ' ' : ''}(${pTxt(p)})` }];
    }
    const den = factTxt(R([1], q.d)).replace(/^\{1\}\/\{(.*)\}$/, '$1');
    if (grado(N) === 0) {
      if (!ex) return [frNum(N[0], 1, den)];
      const k = E.exacto(N[0], 200) ? 0 : [-1, -2, -3, -4, -5, -6, 1, 2, 3, 4, 5, 6].find((j) => { const x = E.exacto(N[0] / Math.exp(j), 50); return x && !x.s; });
      return [k ? { c: N[0] / Math.exp(k), s: `e^{${k < 0 ? '−' : ''}${Math.abs(k)}} {${ex}}/{${den}}` } : { c: N[0], s: `{${ex}}/{${den}}` }];
    }
    return [{ c: 1, s: `${ex ? ex + ' ' : ''}{${pTxt(N)}}/{${den}}` }];
  }
  const sgTxt = (gs) => suma(gs.flatMap((g) => (esCero(g.R) ? [] : pieza(g.R, g.a))));
  const sgVal = (gs, s) => gs.reduce((v, g) => v + Math.exp(-g.a * s) * pVal(g.R.n, s) / pVal(g.R.d, s), 0);
  const sgMulR = (gs, r) => gs.map((g) => ({ a: g.a, R: simplifica(rMul(g.R, r)) }));
  function sgSuma(...ls) { const m = new Map(); for (const g of ls.flat()) { const k = Math.round(g.a * 1e9) / 1e9; m.set(k, m.has(k) ? { a: m.get(k).a, R: rSuma(m.get(k).R, g.R) } : { a: g.a, R: g.R }); } return [...m.values()].sort((x, y) => x.a - y.a).map(({ a, R: r }) => ({ a, R: simplifica(r) })); }
  function sgMul(A, B) { return sgSuma(A.flatMap((x) => B.map((y) => ({ a: x.a + y.a, R: rMul(x.R, y.R) })))); }
  const polosSG = (gs) => { const out = []; for (const g of gs) for (const z of raicesSeguras(normaliza(g.R).d)) if (!out.some((o) => cAbs(cSub(o.p, z.p)) < 1e-9)) out.push(z); return out; };

  function gruposS(ast, nom) {
    const G = new Map();
    for (const fs of sumandos(ast, tieneExpS)) {
      let a = 0; const resto = [];
      for (const q of fs) {
        if (esExpS(q)) {
          const u0 = E.valor(q.b, 0, { s: 0 }), r = E.valor(q.b, 0, { s: 1 }) - u0;
          if (!isFinite(u0) || Math.abs(E.valor(q.b, 0, { s: 2.5 }) - (u0 + 2.5 * r)) > 1e-9 * Math.max(1, Math.abs(r))) throw new Error(`${nom}: Der Exponent von e muss −a s sein`);
          if (r > 1e-12) throw new Error(`${nom}: e^{as} mit a > 0 würde das Signal zeitlich vorziehen; ich kann nur e^{−as} zurücktransformieren`);
          a += -r; resto.push(E.N(Math.exp(u0)));
        } else if (tieneExpS(q)) throw new Error(`${nom}: Die Exponentialfunktionen e^{−as} müssen als Faktoren auftreten`);
        else resto.push(q);
      }
      const k = Math.round(a * 1e9) / 1e9, r = racional(prodF(resto));
      G.set(k, G.has(k) ? { a: G.get(k).a, R: rSuma(G.get(k).R, r) } : { a, R: r });
    }
    return [...G.values()].sort((x, y) => x.a - y.a).map(({ a, R: r }) => ({ a, R: simplifica(r) })).filter((g) => !esCero(g.R));
  }

  function transformaT(ast, nom) {
    if (tieneSalto(ast)) { const ps = piezasT(ast, nom); return { gs: ps.map(({ a, R: r }) => ({ a, R: r })), ps, f: evalPiezas(ps.map((p) => ({ a: p.a, terms: p.ts }))), txt: enT(ps) }; }
    const ts = terminos(ast);
    if (!ts) throw new Error(`${nom} muss eine Summe von Termen der Form c·tⁿ·e^{at}·sin(bt) oder cos(bt) sein, mit Sprüngen u(t − a) oder Deltas δ(t − a)`);
    let r = R([0]); for (const t of ts) { const b = transTermino(t); r = rSuma(r, R(pEsc(b.n, t.c), b.d)); }
    return { gs: [{ a: 0, R: simplifica(r) }], ts, f: evalTerms(ts), txt: suma(ts.map((t) => ({ c: t.c, s: fTermTxt(t) }))) };
  }
  const enT = (ps) => piezasTxt(ps.map((p) => { const t = p.gts.length && p.gts.length <= p.ts.length; return { a: p.a, terms: t ? p.gts : p.ts, d: p.d, crudo: p.a > 0 && t }; }));
  const evalPiezas = (ps) => (tt) => ps.reduce((v, p) => (tt >= p.a - 1e-12 ? v + evalTerms(p.terms)(tt - p.a) : v), 0);
  function piezasTxt(ps) {
    const out = [];
    for (const p of ps) {
      const v = p.a ? `(${tA(p.a)})` : 't', vivos = p.terms.filter((t) => Math.abs(t.c) > 1e-10);
      if (vivos.length && !p.a) out.push(...vivos.map((t) => ({ c: t.c, s: fTermTxt(t) })));
      else if (vivos.length === 1) out.push({ c: vivos[0].c, s: [fTermTxt(vivos[0], p.crudo ? 't' : v), `u(${tA(p.a)})`].filter(Boolean).join(' ') });
      else if (vivos.length) out.push({ c: 1, s: `[${suma(vivos.map((t) => ({ c: t.c, s: fTermTxt(t, p.crudo ? 't' : v) })))}] u(${tA(p.a)})` });
      if (Math.abs(p.d || 0) > 1e-10) out.push({ c: p.d, s: `δ(${tA(p.a)})` });
    }
    return suma(out);
  }

  function directaSaltos(ast, sc) {
    linealiza = false;
    const ps = piezasT(ast, 'f(t)');
    if (!ps.length) throw new Error('f(t) ist 0');
    const pasos = [];
    if (ast.trozos) pasos.push({ t: 'Stückweise Funktion', html: `$f(t) =$<br>${trozosTxt(ast.trozos)}<br>Mit Sprüngen: $f(t) = ${trozosU(ast.trozos)}$` });
    if (linealiza) pasos.push({ t: 'Linearisieren', html: 'Produkte von Sinus und Kosinus werden in Summen umgewandelt, zum Beispiel $sin^{2} t = {1}/{2} − {1}/{2} cos (2 t)$ und $sin A cos B = {1}/{2} [sin(A + B) + sin(A − B)]$.' });
    const usa = [];
    if (ps.some((p) => p.a && p.ts.length)) usa.push('$ℒ\\{u(t − a) g(t)\\} = e^{−as} ℒ\\{g(t + a)\\}$ (zweiter Verschiebungssatz)');
    if (ps.some((p) => Math.abs(p.d) > 1e-14)) usa.push('$ℒ\\{δ(t − a)\\} = e^{−as}$');
    pasos.push({ t: 'Sprünge und Deltas', html: `${usa.join('<br>')}<br>Die Terme werden nach dem Zeitpunkt $a$ gruppiert, an dem sie einschalten.` });
    const lineas = ps.map((p) => {
      const out = [];
      if (p.ts.length) {
        const sinD = { a: p.a, R: p.R };
        let Rg = R([0]); for (const t of p.ts) { const b = transTermino(t); Rg = rSuma(Rg, R(pEsc(b.n, t.c), b.d)); }
        sinD.R = simplifica(Rg);
        const gTxt = suma((p.gts.length ? p.gts : p.ts).map((t) => ({ c: t.c, s: fTermTxt(t) })));
        if (!p.a) out.push(`$ℒ\\{${gTxt}\\} = ${sgTxt([sinD])}$`);
        else out.push(`Ab $t = ${cTxt(p.a)}$: $g(t) = ${p.gts.length ? gTxt : '…'}$, &ensp; $g(t + ${cTxt(p.a)}) = ${suma(p.ts.map((t) => ({ c: t.c, s: fTermTxt(t) })))}$ &ensp;⇒&ensp; $ℒ\\{g(t) u(${tA(p.a)})\\} = ${sgTxt([sinD])}$`);
      }
      if (Math.abs(p.d) > 1e-14) out.push(`$ℒ\\{${suma([{ c: p.d, s: `δ(${tA(p.a)})` }])}\\} = ${suma([{ c: p.d, s: p.a ? eS(p.a) : '' }])}$`);
      return out.join('<br>');
    });
    pasos.push({ t: 'Jeder Term', html: lineas.join('<br>') });
    const gs = ps.map(({ a, R: r }) => ({ a, R: r })), Ftxt = sgTxt(gs);
    const rs = ps.flatMap((p) => p.ts.map((t) => t.r)), conv = rs.length ? Math.max(...rs) : -Infinity;
    pasos.push({ t: 'Ergebnis', html: `$F(s) = ${Ftxt}$<br>${isFinite(conv) ? `Existiert für $s > ${cTxt(conv)}$.` : 'Existiert für alle $s$.'}` });
    const piezas = ps.map((p) => ({ a: p.a, terms: p.ts, d: p.d }));
    const ftxt = enT(ps);
    return { modo: 'directa', saltos: true, gs, piezas, ts: ps.flatMap((p) => p.ts), conv, Ftxt, Ffact: Ftxt, Fcomun: Ftxt, Fval: (s) => sgVal(gs, s), f: evalPiezas(piezas), deltas: deltasDe(piezas), ftxt, polos: polosSG(gs), ceros: [], pasos };
  }
  const deltasDe = (ps) => ps.filter((p) => Math.abs(p.d || 0) > 1e-10).map((p) => ({ a: p.a, c: p.d }));

  function invierteSG(gs, pasos, nombre = 'F') {
    if (gs.length === 1 && !gs[0].a && grado(simplifica(gs[0].R).n) < grado(simplifica(gs[0].R).d)) {
      const inv = invierte(gs[0].R, pasos, nombre), ult = pasos[pasos.length - 1];
      ult.html = ult.html.replace('f(t) =', `${minus(nombre)}(t) =`);
      return { ...inv, piezas: [{ a: 0, terms: inv.terms, d: 0 }], deltas: [], f: evalTerms(inv.terms) };
    }
    const varios = gs.length > 1;
    const nom = (i) => (varios ? `${nombre}_{${i + 1}}` : nombre), nomT = (i) => (varios ? `${nombre}${'₀₁₂₃₄₅₆₇₈₉'[i + 1] || `_${i + 1}`}` : nombre);
    if (varios || gs[0].a) pasos.push({ t: 'Exponentialfunktionen abspalten', html: `$${nombre}(s) = ${suma(gs.map((g, i) => ({ c: 1, s: `${g.a ? eS(g.a) + ' ' : ''}${nom(i)}(s)` })))}$${gs.map((g, i) => `<br>$${nom(i)}(s) = ${factTxt(g.R)}$`).join('')}<br>Verschiebung in t: $ℒ^{−1}\\{e^{−as} F(s)\\} = u(t − a) f(t − a)$` });
    const piezas = [], rs = [], fr = [];
    gs.forEach((g, i) => {
      const q = simplifica(g.R), gn = grado(q.n), gd = grado(q.d);
      if (gn > gd) throw new Error(`${nom(i)}(s) hat einen Zähler von höherem Grad als der Nenner: Die Rücktransformierte enthält Ableitungen der Delta`);
      let d = 0, resto = q;
      if (gn === gd) {
        const n = normaliza(q); d = limpia(n.n)[gn]; resto = gd ? simplifica(rSuma(n, R([-d]))) : R([0]);
        pasos.push({ t: `Konstanter Anteil von ${nomT(i)}(s)`, html: `$${nom(i)}(s) = ${esCero(resto) ? cTxt(d) : suma([{ c: d, s: '' }, ...pieza(resto, 0)])}$${esCero(resto) ? ' ist eine Konstante' : ''}, und da $ℒ^{−1}\\{1\\} = δ(t)$ gilt, ergibt sich $${suma([{ c: d, s: `δ(${tA(g.a)})` }])}$.` });
      }
      let terms = [];
      if (!esCero(resto)) {
        const sub = [], inv = invierte(resto, sub, nom(i));
        for (const p of sub) pasos.push({ ...p, t: varios ? `${p.t} de ${nomT(i)}` : p.t, html: p.html.replace('f(t) =', `${minus(nom(i))}(t) =`) });
        terms = inv.terms; rs.push(...inv.rs); fr.push(...pieza(resto, 0));
        if (g.a) pasos[pasos.length - 1].html += `<br>Mit der Verzögerung: $${piezasTxt([{ a: g.a, terms, d: 0 }])}$`;
      }
      piezas.push({ a: g.a, terms, d });
    });
    const txt = piezasTxt(piezas);
    pasos.push({ t: 'Ergebnis', html: `$${nombre === 'F' ? 'f' : nombre.toLowerCase()}(t) = ${txt}$ &ensp; für $t ≥ 0$` });
    return { rs: polosSG(gs), terms: piezas.flatMap((p) => p.terms), piezas, deltas: deltasDe(piezas), frac: sgTxt(gs), txt, f: evalPiezas(piezas) };
  }

  function convolucion(sc) {
    if (vacio(sc.f)) throw new Error('f(t) fehlt');
    if (vacio(sc.g)) throw new Error('g(t) fehlt');
    linealiza = false;
    const af = leeT(sc.f, 'f(t)'), ag = leeT(sc.g, 'g(t)');
    if (E.tieneX(af, 's') || E.tieneX(ag, 's')) throw new Error('f(t) und g(t) dürfen s nicht enthalten');
    const F = transformaT(af, 'f(t)'), G = transformaT(ag, 'g(t)'), H = sgMul(F.gs, G.gs), pasos = [];
    if (!H.length) throw new Error('Das Produkt F(s) G(s) ist 0');
    pasos.push({ t: 'Faltungssatz', html: '$(f * g)(t) = ∫_{0}^{t} f(τ) g(t − τ) dτ$ &ensp; und &ensp; $ℒ\\{f * g\\} = F(s) G(s)$: Statt das Integral zu berechnen, multipliziert man die Transformierten und transformiert das Produkt zurück.' });
    pasos.push({ t: 'Transformierte', html: `$f(t) = ${F.txt}$ &ensp;⇒&ensp; $F(s) = ${sgTxt(F.gs)}$<br>$g(t) = ${G.txt}$ &ensp;⇒&ensp; $G(s) = ${sgTxt(G.gs)}$` });
    pasos.push({ t: 'Produkt', html: `$F(s) G(s) = ${sgTxt(H)}$` });
    const inv = invierteSG(H, pasos, 'H');
    const ult = pasos[pasos.length - 1];
    if (ult.t === 'Ergebnis') ult.html = ult.html.replace('h(t) =', '(f * g)(t) =');
    else pasos.push({ t: 'Ergebnis', html: `$(f * g)(t) = ${inv.txt}$ &ensp; für $t ≥ 0$` });
    return { modo: 'convolucion', gs: H, F: F.gs, G: G.gs, Ftxt: sgTxt(F.gs), Gtxt: sgTxt(G.gs), Ffact: sgTxt(H), Fcomun: sgTxt(H), ...inv, f1: F.f, g1: G.f, polos: inv.rs, ceros: [], pasos };
  }

  function sistema(sc) {
    const a = num(sc.a11, 'a₁₁'), b = num(sc.a12, 'a₁₂'), c = num(sc.a21, 'a₂₁'), d = num(sc.a22, 'a₂₂'), x0 = num(sc.x0, 'x(0)'), y0 = num(sc.y0, 'y(0)');
    linealiza = false;
    const fu = (src, nom) => (vacio(src) || String(src).trim() === '0' ? { gs: [], txt: '0', f: () => 0 } : transformaT(leeT(src, nom), nom));
    const F = fu(sc.f, 'f(t)'), G = fu(sc.g, 'g(t)'), pasos = [];
    const lado = (p, q, f) => `${suma([{ c: p, s: 'x' }, { c: q, s: 'y' }])}${f === '0' ? '' : ` + ${f}`.replace('+ −', '− ')}`;
    pasos.push({ t: 'System', html: `$x′ = ${lado(a, b, F.txt)}$<br>$y′ = ${lado(c, d, G.txt)}$<br>mit $x(0) = ${cTxt(x0)}$ und $y(0) = ${cTxt(y0)}$` });
    const fs = (x0, gs) => (!gs.length ? cTxt(x0) : !x0 ? sgTxt(gs) : `${cTxt(x0)} + ${sgTxt(gs)}`.replace('+ −', '− '));
    pasos.push({ t: 'Transformation', html: `Mit $ℒ\\{x′\\} = sX − x(0)$ und $ℒ\\{y′\\} = sY − y(0)$ erhält man ein lineares System in $X(s)$ und $Y(s)$:<br>$(${pTxt([-a, 1])}) X ${suma([{ c: -b, s: 'Y' }]).replace(/^(?!−)/, '+ ').replace(/^−/, '− ')} = ${fs(x0, F.gs)}$<br>$${suma([{ c: -c, s: 'X' }])} + (${pTxt([-d, 1])}) Y = ${fs(y0, G.gs)}$`.replace(/\+ − /g, '− ').replace(/\$0 X \+ /g, '$') });
    const D = [a * d - b * c, -(a + d), 1], P = sgSuma([{ a: 0, R: R([x0]) }], F.gs), Q = sgSuma([{ a: 0, R: R([y0]) }], G.gs);
    const X = sgSuma(sgMulR(P, R([-d, 1], D)), sgMulR(Q, R([b], D))).filter((g) => !esCero(g.R));
    const Y = sgSuma(sgMulR(P, R([c], D)), sgMulR(Q, R([-a, 1], D))).filter((g) => !esCero(g.R));
    pasos.push({ t: 'Cramersche Regel', html: `$Δ(s) = (${pTxt([-a, 1])}) (${pTxt([-d, 1])}) − (${cTxt(b)}) (${cTxt(c)}) = ${pTxt(D)}$<br>$X(s) = {(x(0) + F) (${pTxt([-d, 1])}) + ${cTxt(b)} (y(0) + G)}/{Δ} = ${X.length ? sgTxt(X) : '0'}$<br>$Y(s) = {${cTxt(c)} (x(0) + F) + (${pTxt([-a, 1])}) (y(0) + G)}/{Δ} = ${Y.length ? sgTxt(Y) : '0'}$`.replace(/\(− /g, '(−') });
    const parte = (gs, n) => { if (!gs.length) return { txt: '0', f: () => 0, rs: [], terms: [], piezas: [] }; const sub = [], inv = invierteSG(gs, sub, n); for (const p of sub) pasos.push({ ...p, t: `${n}(s): ${p.t.toLowerCase()}` }); return inv; };
    const ix = parte(X, 'X'), iy = parte(Y, 'Y');
    pasos.push({ t: 'Lösung', html: `$x(t) = ${ix.txt}$<br>$y(t) = ${iy.txt}$ &ensp; für $t ≥ 0$` });
    return { modo: 'sistema', a, b, c, d, x0, y0, fx: F.f, gy: G.f, X, Y, Xtxt: X.length ? sgTxt(X) : '0', Ytxt: Y.length ? sgTxt(Y) : '0', txt: ix.txt, txt2: iy.txt, f: ix.f, f2: iy.f, terms: [...ix.terms, ...iy.terms], piezas: [...(ix.piezas || []), ...(iy.piezas || [])], deltas: [], polos: raicesSeguras(D), ceros: [], pasos };
  }

  const MODOS = { directa, inversa, edo, convolucion, sistema, periodica };
  function resolver(sc) { return MODOS[sc.modo] ? MODOS[sc.modo](sc) : directa(sc); }

  const ejemplos = [
    { clave: 'basica', nombre: 'Polynom und Exponentialfunktion', sc: { modo: 'directa', f: '3t^2 + 2e^(-4t) - 5' } },
    { clave: 'trig', nombre: 'Sinus und Kosinus', sc: { modo: 'directa', f: '4sin(3t) - 2cos(3t)' } },
    { clave: 'amortiguada', nombre: 'Gedämpfte Schwingung', sc: { modo: 'directa', f: 'e^(-2t) cos(5t)' } },
    { clave: 'tsen', nombre: 't·sin(t) (F ableiten)', sc: { modo: 'directa', f: 't sin(t)' } },
    { clave: 'hiper', nombre: 'Kosinus hyperbolicus mal t', sc: { modo: 'directa', f: 't^2 e^(3t) + cosh(2t)' } },
    { clave: 'simples', nombre: 'Einfache Pole', sc: { modo: 'inversa', F: '(3s + 7)/((s + 1)(s + 3))' } },
    { clave: 'doble', nombre: 'Doppelter Pol', sc: { modo: 'inversa', F: '(s + 5)/(s (s + 1)^2)' } },
    { clave: 'complejos', nombre: 'Komplexe Pole', sc: { modo: 'inversa', F: '(2s + 3)/(s^2 + 4s + 13)' } },
    { clave: 'mixta', nombre: 'Reeller Pol und komplexes Paar', sc: { modo: 'inversa', F: '10/((s + 1)(s^2 + 2s + 5))' } },
    { clave: 'escalon', nombre: 'Sprungantwort', sc: { modo: 'inversa', F: '4/(s (s^2 + 4))' } },
    { clave: 'retardo', nombre: 'Mit Verzögerung e^(−2s)', sc: { modo: 'inversa', F: 'e^(-2s)/(s (s + 1))' } },
    { clave: 'pulso', nombre: 'Rampe, die endet: (1 − e^(−s))/s²', sc: { modo: 'inversa', F: '(1 - e^(-s))/s^2' } },
    { clave: 'con-delta', nombre: 'Gleicher Grad: Es entsteht eine Delta', sc: { modo: 'inversa', F: '(s + 3)/(s + 1)' } },
    { clave: 'sen2', nombre: 'sin² t (linearisieren)', sc: { modo: 'directa', f: 'sin^2(t) + sin(3t) cos(t)' } },
    { clave: 'retrasada', nombre: 'Verzögerte Rampe und Sprung', sc: { modo: 'directa', f: '(t - 1) u(t - 1) + 2 u(t - 3)' } },
    { clave: 'trozos', nombre: 'Stückweise Funktion (Dreieck)', sc: { modo: 'directa', f: 't falls 0 ≤ t < 2; 4 - t falls 2 ≤ t < 4; 0 falls t ≥ 4' } },
    { clave: 'delta', nombre: 'Dirac-Delta', sc: { modo: 'directa', f: '3δ(t - 1) + e^(-t) u(t - 2)' } },
    { clave: 'raiz-t', nombre: 'Nicht ganze Potenz: √t', sc: { modo: 'directa', f: 'sqrt(t)' } },
    { clave: 'potencia-exp', nombre: 'Nicht ganze Potenz: t^1,5 e^(−2t)', sc: { modo: 'directa', f: 't^1.5 e^(-2t)' } },
    { clave: 'seno-entre-t', nombre: 'Division durch t: sin(t)/t', sc: { modo: 'directa', f: 'sen(t)/t' } },
    { clave: 'coseno-entre-t', nombre: 'Division durch t: (1 − cos 2t)/t', sc: { modo: 'directa', f: '(1 - cos(2t))/t' } },
    { clave: 'exp-entre-t', nombre: 'Division durch t: (e^(−t) − e^(−3t))/t', sc: { modo: 'directa', f: '(e^(-t) - e^(-3t))/t' } },
    { clave: 'per-cuadrada', nombre: 'Periodisch: Rechteckwelle mit Periode 2', sc: { modo: 'periodica', f: '1 wenn 0 ≤ t < 1; -1 wenn 1 ≤ t < 2', T: '2' } },
    { clave: 'per-sierra', nombre: 'Periodisch: Sägezahn f = t, Periode 1', sc: { modo: 'periodica', f: 't wenn 0 ≤ t < 1', T: '1' } },
    { clave: 'per-seno', nombre: 'Periodisch: |sin t| (Vollweggleichrichtung)', sc: { modo: 'periodica', f: 'sin(t) wenn 0 ≤ t < π', T: 'π' } },
    { clave: 'edo-sub', nombre: 'Gedämpfter Oszillator', sc: { modo: 'edo', orden: '2', a: '1', b: '2', c: '5', g: '0', y0: '1', v0: '0' } },
    { clave: 'edo-forzada', nombre: 'y″ + 3y′ + 2y = e^(−3t)', sc: { modo: 'edo', orden: '2', a: '1', b: '3', c: '2', g: 'e^(-3t)', y0: '0', v0: '1' } },
    { clave: 'edo-resonancia', nombre: 'Resonanz: y″ + y = sin t', sc: { modo: 'edo', orden: '2', a: '1', b: '0', c: '1', g: 'sen(t)', y0: '0', v0: '0' } },
    { clave: 'edo-1', nombre: 'Erste Ordnung: y′ + 2y = 4t', sc: { modo: 'edo', orden: '1', a: '', b: '1', c: '2', g: '4t', y0: '1', v0: '' } },
    { clave: 'edo-impulso', nombre: 'Impuls: y″ + y = δ(t − π)', sc: { modo: 'edo', orden: '2', a: '1', b: '0', c: '1', g: 'δ(t - π)', y0: '1', v0: '0' } },
    { clave: 'edo-pulso', nombre: 'Puls: y′ + y = u(t − 1) − u(t − 2)', sc: { modo: 'edo', orden: '1', a: '', b: '1', c: '1', g: 'u(t - 1) - u(t - 2)', y0: '0', v0: '' } },
    { clave: 'conv', nombre: 't * e^(−t)', sc: { modo: 'convolucion', f: 't', g: 'e^(-t)' } },
    { clave: 'conv-sen', nombre: 'sin t * cos t', sc: { modo: 'convolucion', f: 'sen(t)', g: 'cos(t)' } },
    { clave: 'conv-escalon', nombre: 'e^(−2t) * verzögerter Sprung', sc: { modo: 'convolucion', f: 'e^(-2t)', g: 'u(t - 1)' } },
    { clave: 'sis-acoplado', nombre: 'Zwei Behälter: x′ = −2x + y, y′ = x − 2y', sc: { modo: 'sistema', a11: '-2', a12: '1', a21: '1', a22: '-2', f: '0', g: '0', x0: '1', y0: '0' } },
    { clave: 'sis-oscila', nombre: 'Oszillator: x′ = y, y′ = −x', sc: { modo: 'sistema', a11: '0', a12: '1', a21: '-1', a22: '0', f: '0', g: '0', x0: '1', y0: '0' } },
    { clave: 'sis-forzado', nombre: 'Erzwungen: x′ = x + 2y + e^t, y′ = 2x + y', sc: { modo: 'sistema', a11: '1', a12: '2', a21: '2', a22: '1', f: 'e^(t)', g: '0', x0: '0', y0: '1' } },
  ];
  function estabilidad(polos) {
    const tol = 1e-9, eje = polos.filter(({ p }) => Math.abs(p.re) <= tol), dere = polos.filter(({ p }) => p.re > tol);
    if (dere.length) return { estado: 'inestable', txt: 'instabil: hat Pole mit positivem Realteil, und seine Antwort wächst' };
    if (eje.some(({ m }) => m > 1)) return { estado: 'inestable', txt: 'instabil: hat einen mehrfachen Pol auf der imaginären Achse, und seine Antwort wächst' };
    if (eje.length) return { estado: 'marginal', txt: 'grenzstabil: hat einfache Pole auf der imaginären Achse, und seine Antwort schwingt oder bleibt ohne Dämpfung erhalten' };
    return { estado: 'estable', txt: 'stabil: alle Pole haben negativen Realteil, und seine Antwort wird gedämpft' };
  }
  function paraControl(F) {
    if (!F || !F.n || !F.d || F.d.length < 2 || F.n.length > F.d.length) return null;
    const t = (c) => [...c].reverse().map((x) => String(+Number(x).toFixed(12))).join(' ');
    return [...F.n, ...F.d].every(isFinite) ? { num: t(F.n), den: t(F.d) } : null;
  }
  return { estabilidad, paraControl, resolver, directa, inversa, edo, convolucion, sistema, raices, residuos, racional, terminos, ejemplos, f, R, rTxt, factTxt, simplifica, pVal };
})();

