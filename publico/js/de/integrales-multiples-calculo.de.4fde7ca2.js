const IntegralesMultiples = (() => {
  const E = typeof Expresion !== 'undefined' ? Expresion : require('../matematicas/expresion.js');
  const C = typeof Campos !== 'undefined' ? Campos : require('../campos/calculo.js');
  const { sust, primEn } = C;
  const N = E.N, X = E.X;
  const op = (t, a, b) => ({ t, a, b }), neg = (a) => ({ t: 'neg', a }), fn = (f, a) => ({ t: 'fn', f, a });
  const nodo = (k) => (k === 'x' ? X : { t: 'x', n: k });
  const T = (n) => E.texto(E.simp(n));
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const valorEn = (n, env) => E.valor(n, env.x, env);
  const f = C.f, ex = C.ex;
  const M = (s) => `$${s}$`;

  const GX = [-0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498, 0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
  const GW = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362, 0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
  function gl(h, a, b, m = 8) {
    if (a === b) return 0;
    let s = 0;
    for (let k = 0; k < m; k++) for (let i = 0; i < 8; i++) {
      const u = (k + (GX[i] + 1) / 2) / m;
      s += GW[i] * h(a + (b - a) * u * u * (3 - 2 * u)) * 6 * u * (1 - u);
    }
    return (s * (b - a)) / (2 * m);
  }
  function itera(niv, g, env, j = 0, m = 8) {
    if (j === niv.length) return valorEn(g, env);
    const L = niv[j], a = valorEn(L.lo, env), b = valorEn(L.hi, env);
    if (!isFinite(a) || !isFinite(b)) return NaN;
    return gl((t) => { env[L.k] = t; return itera(niv, g, env, j + 1, m); }, a, b, m);
  }

  const GR = (s) => String(s ?? '').replace(/θ/g, 't').replace(/φ/g, 'f').replace(/ρ/g, 'r');
  const lee = (s, nom, vars) => { if (vacio(s)) throw new Error(`${nom[0].toLowerCase() + nom.slice(1)} fehlt`); return E.lee(GR(s), nom, vars); };
  const interno = (n, niv, j) => sust(n, Object.fromEntries(niv.slice(0, j).map((L) => [L.u, nodo(L.k)])));

  function terminos(n, s = 1, out = []) {
    if (n.t === '+') { terminos(n.a, s, out); terminos(n.b, s, out); } else if (n.t === '-') { terminos(n.a, s, out); terminos(n.b, -s, out); } else if (n.t === 'neg') terminos(n.a, -s, out); else out.push({ s, n });
    return out;
  }
  const cuad = (n) => {
    if (n.t === '^' && n.a.t === 'x' && n.b.t === 'n' && n.b.v === 2) return { v: n.a.n || 'x', c: 1 };
    if (n.t === '*' && n.a.t === 'n') { const q = cuad(n.b); return q && { v: q.v, c: q.c * n.a.v }; }
    if (n.t === '*' && n.b.t === 'n') { const q = cuad(n.a); return q && { v: q.v, c: q.c * n.b.v }; }
    if (n.t === 'neg') { const q = cuad(n.a); return q && { v: q.v, c: -q.c }; }
    return null;
  };
  function agrupa(n, vs, por) {
    if (n.a || n.b) n = { ...n, ...(n.a ? { a: agrupa(n.a, vs, por) } : {}), ...(n.b ? { b: agrupa(n.b, vs, por) } : {}) };
    if (n.t !== '+' && n.t !== '-') return n;
    let ts = terminos(n).map((q) => ({ ...q, q: cuad(q.n) }));
    const ps = vs.map((v) => ts.find((q) => q.q && q.q.v === v));
    if (ps.some((p) => !p)) return n;
    const c = ps[0].s * ps[0].q.c;
    if (!ps.every((p) => Math.abs(p.s * p.q.c - c) < 1e-12)) return n;
    const resto = ts.filter((q) => !ps.includes(q));
    const nuevo = { s: 1, n: op('*', N(c), por) };
    const todos = [nuevo, ...resto];
    let r = null;
    for (const q of todos) r = r ? op(q.s > 0 ? '+' : '-', r, q.n) : q.s > 0 ? q.n : neg(q.n);
    return r;
  }

  const pot = (a, k) => op('^', a, N(k)), mul = (...xs) => xs.reduce((a, b) => op('*', a, b));
  const sen = (a) => fn('sin', a), cos = (a) => fn('cos', a);
  const TH = nodo('θ'), R = nodo('r'), PH = nodo('φ'), RO = nodo('ρ'), Z = nodo('z');
  const MODOS = {
    cart2: { dim: 2, nombre: 'Doppelintegral in kartesischen Koordinaten', vars: ['x', 'y'] },
    polar: { dim: 2, nombre: 'Doppelintegral in Polarkoordinaten', vars: ['x', 'y'] },
    cart3: { dim: 3, nombre: 'Dreifachintegral in kartesischen Koordinaten', vars: ['x', 'y', 'z'] },
    cil: { dim: 3, nombre: 'Dreifachintegral in Zylinderkoordinaten', vars: ['x', 'y', 'z'] },
    esf: { dim: 3, nombre: 'Dreifachintegral in Kugelkoordinaten', vars: ['x', 'y', 'z'] },
  };
  function niveles(sc) {
    switch (sc.modo) {
      case 'cart2': { const xy = sc.orden === 'xy', [o, i] = xy ? ['y', 'x'] : ['x', 'y']; return [{ k: o, u: o, ra: sc.a, rb: sc.b }, { k: i, u: i, ra: sc.g1, rb: sc.g2 }]; }
      case 'polar': return [{ k: 'θ', u: 't', ra: sc.a, rb: sc.b }, { k: 'r', u: 'r', ra: sc.g1, rb: sc.g2 }];
      case 'cart3': return [{ k: 'x', u: 'x', ra: sc.a, rb: sc.b }, { k: 'y', u: 'y', ra: sc.g1, rb: sc.g2 }, { k: 'z', u: 'z', ra: sc.h1, rb: sc.h2 }];
      case 'cil': return [{ k: 'θ', u: 't', ra: sc.a, rb: sc.b }, { k: 'r', u: 'r', ra: sc.g1, rb: sc.g2 }, { k: 'z', u: 'z', ra: sc.h1, rb: sc.h2 }];
      case 'esf': return [{ k: 'θ', u: 't', ra: sc.a, rb: sc.b }, { k: 'φ', u: 'f', ra: sc.g1, rb: sc.g2 }, { k: 'ρ', u: 'r', ra: sc.h1, rb: sc.h2 }];
    }
    throw new Error('Wähle, welches Integral berechnet werden soll');
  }
  const NOM_LIM = { x: 'x', y: 'y', z: 'z', 'θ': 'θ', r: 'r', 'φ': 'φ', 'ρ': 'ρ' };
  const NOM_INT = { cart2: 'der Integrand', polar: 'der Integrand', cart3: 'der Integrand', cil: 'der Integrand', esf: 'der Integrand' };
  function punto(modo, e) {
    switch (modo) {
      case 'cart2': case 'cart3': return [e.x, e.y ?? 0, e.z ?? 0];
      case 'polar': return [e.r * Math.cos(e['θ']), e.r * Math.sin(e['θ']), 0];
      case 'cil': return [e.r * Math.cos(e['θ']), e.r * Math.sin(e['θ']), e.z];
      case 'esf': return [e['ρ'] * Math.sin(e['φ']) * Math.cos(e['θ']), e['ρ'] * Math.sin(e['φ']) * Math.sin(e['θ']), e['ρ'] * Math.cos(e['φ'])];
    }
  }

  function define(sc) {
    const modo = sc.modo, M0 = MODOS[modo];
    if (!M0) throw new Error('Wähle, welches Integral berechnet werden soll');
    const niv = niveles(sc);
    niv.forEach((L, j) => {
      const nl = NOM_LIM[L.k], vs = niv.slice(0, j).map((q) => q.u);
      const alt = vs.length ? ` (kann von ${vs.join(' und ')} abhängen)` : '';
      L.lo = interno(lee(L.ra, `Die untere Grenze von ${nl}`, vs), niv, j);
      L.hi = interno(lee(L.rb, `Die obere Grenze von ${nl}`, vs), niv, j);
      L.alt = alt;
    });
    let fx = lee(sc.f, 'Der Integrand f', M0.vars);
    const usa = (v) => E.tieneX(fx, v);
    let g, J;
    if (modo === 'cart2' || modo === 'cart3') { g = fx; J = N(1); }
    else {
      if (modo === 'polar') { J = R; g = sust(agrupa(fx, ['x', 'y'], pot(R, 2)), { x: mul(R, cos(TH)), y: mul(R, sen(TH)) }); }
      else if (modo === 'cil') { J = R; g = sust(agrupa(fx, ['x', 'y'], pot(R, 2)), { x: mul(R, cos(TH)), y: mul(R, sen(TH)), z: Z }); }
      else {
        J = mul(pot(RO, 2), sen(PH));
        const a3 = agrupa(fx, ['x', 'y', 'z'], pot(RO, 2));
        g = sust(agrupa(a3, ['x', 'y'], mul(pot(RO, 2), pot(sen(PH), 2))), { x: mul(RO, sen(PH), cos(TH)), y: mul(RO, sen(PH), sen(TH)), z: mul(RO, cos(PH)) });
      }
      g = E.simp(op('*', g, J));
    }
    if (M0.dim === 2 && usa('z')) throw new Error('Bei einem Doppelintegral gibt es nur x und y');
    return { modo, M0, niv, fx, g, J };
  }

  function revisa(niv) {
    const env = {};
    const rec = (j) => {
      if (j === niv.length) return;
      const L = niv[j], a = valorEn(L.lo, env), b = valorEn(L.hi, env), nl = NOM_LIM[L.k];
      const donde = Object.keys(env).length ? ' en ' + Object.entries(env).map(([k, v]) => `${k === 'θ' ? 'θ' : k} = ${f(v)}`).join(', ') : '';
      if (!isFinite(a) || !isFinite(b)) throw new Error(`Die Grenzen von ${nl} sind${donde} nicht definiert: Prüfe das Gebiet`);
      if (a > b + 1e-9) throw new Error(`Die untere Grenze von ${nl} (${f(a)}) liegt${donde} über der oberen (${f(b)}): Vertausche sie oder prüfe das Gebiet`);
      for (const q of [0, 0.25, 0.5, 0.75, 1]) { env[L.k] = a + (b - a) * q; rec(j + 1); if (a === b) break; }
      delete env[L.k];
    };
    rec(0);
  }

  const VARS = ['x', 'y', 'z', 'θ', 'r', 'φ', 'ρ'];
  const constante = (n) => !VARS.some((v) => E.tieneX(n, v));
  function plega(n) {
    if (!n.a && !n.b) return n;
    const m = { ...n, ...(n.a ? { a: plega(n.a) } : {}), ...(n.b ? { b: plega(n.b) } : {}) };
    if (m.t === 'fn' && constante(m)) { const v = E.valor(m, 0), q = isFinite(v) && E.fraccion(v, 12); if (q && Math.abs(q[0] / q[1] - v) < 1e-12) return N(q[0] / q[1]); }
    return m;
  }
  const sumaT = (ts) => { let r = null; for (const q of ts) r = r ? op(q.s > 0 ? '+' : '-', r, q.n) : q.s > 0 ? q.n : neg(q.n); return r || N(0); };
  function expande(n) {
    if (!n.a && !n.b) return n;
    const a = n.a && expande(n.a), b = n.b && expande(n.b);
    if (n.t === '*') {
      const ta = terminos(a), tb = terminos(b);
      if (ta.length > 1 || tb.length > 1) return expande(sumaT(ta.flatMap((p) => tb.map((q) => ({ s: p.s * q.s, n: op('*', p.n, q.n) })))));
    }
    if (n.t === '^' && b.t === 'n' && Number.isInteger(b.v) && b.v >= 2 && b.v <= 6 && terminos(a).length > 1) return expande(op('*', a, op('^', a, N(b.v - 1))));
    if (n.t === '/' && constante(b) && terminos(a).length > 1) return sumaT(terminos(a).map((p) => ({ s: p.s, n: op('/', p.n, b) })));
    return { ...n, ...(a ? { a } : {}), ...(b ? { b } : {}) };
  }
  function baja(n) {
    if (!n.a && !n.b) return n;
    const m = { ...n, ...(n.a ? { a: baja(n.a) } : {}), ...(n.b ? { b: baja(n.b) } : {}) };
    if (m.t === '^' && m.a.t === 'fn' && (m.a.f === 'cos' || m.a.f === 'sin') && m.b.t === 'n' && m.b.v >= 2 && m.b.v % 2 === 0) {
      const mitad = op('/', op(m.a.f === 'cos' ? '+' : '-', N(1), fn('cos', op('*', N(2), m.a.a))), N(2));
      return m.b.v === 2 ? mitad : op('^', mitad, N(m.b.v / 2));
    }
    return m;
  }
  const prepara = (n) => { let r = E.simp(n); for (let i = 0; i < 4; i++) r = E.simp(expande(baja(E.simp(expande(r))))); return r; };
  function primitiva(cur, k) {
    let F = null;
    try { F = primEn(cur, k); } catch (e) { F = null; }
    if (F) return { F, nota: false };
    try { const p = prepara(cur); F = primEn(p, k); } catch (e) { F = null; }
    return F ? { F, nota: true } : null;
  }
  function simbolico(niv, g) {
    const out = [];
    let cur = g;
    for (let j = niv.length - 1; j >= 0; j--) {
      const L = niv[j];
      let F = null, res = null, nota = false;
      const pr = primitiva(cur, L.k);
      if (pr) {
        ({ F, nota } = pr);
        try { res = E.simp(plega(E.simp(op('-', sust(F, { [L.k]: L.hi }), sust(F, { [L.k]: L.lo }))))); } catch (e) { res = null; }
      }
      if (res) {
        const env = {};
        let bien = true;
        for (let i = 0; i < j; i++) { const a = valorEn(niv[i].lo, env), b = valorEn(niv[i].hi, env); env[niv[i].k] = a + (b - a) * 0.4; }
        const a = valorEn(L.lo, env), b = valorEn(L.hi, env), v1 = valorEn(res, env), v2 = gl((t) => { env[L.k] = t; return valorEn(cur, env); }, a, b);
        bien = isFinite(v1) && Math.abs(v1 - v2) <= 1e-7 * Math.max(1, Math.abs(v2));
        if (!bien) res = null;
      }
      if (!F || !res) break;
      out.push({ L, F, res, nota });
      cur = res;
    }
    return out;
  }


  function rac(x) {
    if (!isFinite(x)) return null;
    const fr = (y) => { if (Math.abs(y - Math.round(y)) < 1e-9) return String(Math.round(y)); for (let q = 2; q <= 60; q++) { const n = Math.round(y * q); if (Math.abs(n / q - y) < 1e-9) return `${n}/${q}`; } return null; };
    const r = fr(x);
    if (r !== null) return r;
    const p = fr(x / Math.PI);
    return p === null ? null : p === '1' ? 'π' : p === '-1' ? '-π' : p.includes('/') ? `${p.split('/')[0]}π/${p.split('/')[1]}` : `${p}π`;
  }
  const negS = (t) => t[0] === '-';
  const afin = (v, m, c) => { if (m === '-1') return c === '0' ? `-${v}` : negS(c) ? `-${c.slice(1)} - ${v}` : `${c} - ${v}`; const num = c === '0' ? v : negS(c) ? `${v} + ${c.slice(1)}` : `${v} - ${c}`; return m === '1' ? num : `(${num})/${negS(m) || m.includes('/') ? `(${m})` : m}`; };
  function inversa(g, A, B, v) {
    const us = [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => A + (B - A) * t), ys = us.map(g);
    if (!ys.every(isFinite)) return null;
    const cerca = (a, b) => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
    const m = (ys[4] - ys[0]) / (us[4] - us[0]), c = ys[0] - m * us[0];
    if (us.every((u, i) => cerca(m * u + c, ys[i]))) { const ms = rac(m), cs = rac(c); return Math.abs(m) > 1e-12 && ms && cs ? afin(v, ms, cs) : null; }
    if (A >= 0) {
      const [u1, u2, u3] = [us[0], us[2], us[4]], r = (ys[2] - ys[0]) / (ys[4] - ys[0]), h = (p) => (u2 ** p - u1 ** p) / (u3 ** p - u1 ** p) - r;
      let a = -4, ha = h(a), p = null;
      for (let q = -4 + 0.05; q <= 6.0001 && p === null; q += 0.05) { if (Math.abs(q) < 1e-9) continue; const hq = h(q); if (isFinite(ha) && isFinite(hq) && ha * hq < 0) { let lo = a, hi = q; for (let k = 0; k < 80; k++) { const md = (lo + hi) / 2; if (h(lo) * h(md) <= 0) hi = md; else lo = md; } p = (lo + hi) / 2; } a = q; ha = hq; }
      if (p !== null) {
        const ps = rac(p);
        if (ps && !/π/.test(ps)) {
          const pn = ps.includes('/') ? +ps.split('/')[0] / +ps.split('/')[1] : +ps, k = (ys[4] - ys[0]) / (u3 ** pn - u1 ** pn), d = ys[0] - k * u1 ** pn;
          if (us.every((u, i) => cerca(k * u ** pn + d, ys[i]))) { const ks = rac(k), ds = rac(d), pi = rac(1 / pn); if (ks && ds && pi) return `(${afin(v, ks, ds)})^(${pi})`; }
        }
      }
      if (A > 0) {
        const k = (ys[4] - ys[0]) / (Math.log(us[4]) - Math.log(us[0])), d = ys[0] - k * Math.log(us[0]);
        if (us.every((u, i) => cerca(k * Math.log(u) + d, ys[i]))) { const ks = rac(k), ds = rac(d); if (ks && ds && Math.abs(k) > 1e-12) return `e^(${afin(v, ks, ds)})`; }
      }
    }
    const q = (ys[3] - ys[2]) / (ys[2] - ys[1]);
    if (q > 0 && Math.abs(q - 1) > 1e-9) {
      const cc = Math.log(q) / (us[3] - us[2]) * 1, k = (ys[2] - ys[1]) / (Math.exp(cc * us[2]) - Math.exp(cc * us[1])), d = ys[1] - k * Math.exp(cc * us[1]);
      if (us.every((u, i) => cerca(k * Math.exp(cc * u) + d, ys[i]))) { const cs = rac(cc), ks = rac(k), ds = rac(d); if (cs && ks && ds) return `ln(${afin(v, ks, ds)})/(${cs})`; }
    }
    return null;
  }
  function otroOrden(sc, niv, I, completo) {
    const [Lo, Li] = niv, o = Lo.k, i = Li.k, A = valorEn(Lo.lo, {}), B = valorEn(Lo.hi, {});
    const g1 = (u) => valorEn(Li.lo, { [o]: u }), g2 = (u) => valorEn(Li.hi, { [o]: u }), N0 = 600;
    const us = Array.from({ length: N0 + 1 }, (_, k) => A + ((B - A) * k) / N0), l = us.map(g1), h = us.map(g2);
    if (![...l, ...h].every(isFinite)) return null;
    const vmin = Math.min(...l), vmax = Math.max(...h), niveles = [vmin, vmax, l[0], l[N0], h[0], h[N0]];
    for (const q of [l, h]) for (let k = 1; k < N0; k++) if ((q[k] - q[k - 1]) * (q[k + 1] - q[k]) < 0) niveles.push(q[k]);
    const vs = [...new Set(niveles.filter((v) => v >= vmin - 1e-9 && v <= vmax + 1e-9).map((v) => +v.toFixed(8)))].sort((a, b) => a - b);
    const alt = sc.orden === 'xy' ? 'yx' : 'xy', inv = {};
    const borde = (curva) => { if (!(curva in inv)) inv[curva] = inversa(curva === 'l' ? g1 : g2, A, B, i); return inv[curva]; };
    const bandas = [];
    for (let b = 0; b + 1 < vs.length; b++) {
      const v0 = vs[b], v1 = vs[b + 1];
      if (v1 - v0 < 1e-9) continue;
      const v = (v0 + v1) / 2, dentro = us.map((_, k) => l[k] <= v && v <= h[k]), first = dentro.indexOf(true), last = dentro.lastIndexOf(true);
      if (first < 0 || dentro.slice(first, last + 1).some((x) => !x)) return null;
      const lado = (k, cerca, otro) => { if (k === cerca) return rac(cerca === 0 ? A : B); const c = v < l[otro] ? 'l' : 'h', t = borde(c); return t; };
      const izq = lado(first, 0, first - 1), der = lado(last, N0, last + 1);
      if (!izq || !der) return null;
      const a0 = rac(v0) ?? String(+v0.toPrecision(12)), a1 = rac(v1) ?? String(+v1.toPrecision(12));
      const bsc = { modo: 'cart2', orden: alt, f: sc.f, a: a0, b: a1, g1: izq, g2: der };
      const r = resolver(bsc, true);
      bandas.push({ sc: bsc, r });
    }
    if (!bandas.length) return null;
    const total = bandas.reduce((t, q) => t + q.r.I, 0);
    if (!(Math.abs(total - I) <= 1e-5 * Math.max(1, Math.abs(I)))) return null;
    const completoAlt = bandas.every((q) => q.r.completo), unica = bandas.length === 1;
    const lineas = bandas.map((q) => M(`${q.r.itLinea}${q.r.completo ? ` = ${q.r.exacto}` : ''}`)).join('<br>');
    const dif = `d${o} d${i}`, difActual = `d${i} d${o}`;
    let t, html;
    if (!completo && completoAlt) {
      t = 'Die Reihenfolge zu wechseln lohnt sich';
      html = `Mit ${M(difActual)} hat das innere Integral mit den Regeln des Werkzeugs keine Stammfunktion. In der anderen Reihenfolge (${M(dif)}) ${unica ? 'wird das Gebiet mit einem einzigen Grenzenpaar beschrieben' : `wird das Gebiet in ${bandas.length} Stücke zerlegt`} und das innere Integral hat sehr wohl eine Stammfunktion:<br>${lineas}${unica ? '' : `<br>Die Summe der Stücke ist ${M(ex(total, 5))}.`}<br>Um sie zu verwenden, wähle die Reihenfolge „${alt === 'xy' ? 'dx dy' : 'dy dx'}“ und schreibe diese Grenzen.`;
    } else if (completo && !completoAlt) {
      t = 'Die gewählte Reihenfolge ist die richtige';
      html = `Mit ${M(difActual)} hat jedes Integral eine Stammfunktion. Mit der anderen Reihenfolge (${M(dif)}) sieht das Gebiet so aus:<br>${lineas}<br>und ein Integral lässt sich mit den Regeln des Werkzeugs nicht von Hand lösen (es bleibt numerisch).`;
    } else if (completo) {
      t = 'Beide Reihenfolgen haben eine Stammfunktion';
      html = `Mit ${M(difActual)} und mit ${M(dif)} lassen sich alle Integrale von Hand lösen. Mit der anderen Reihenfolge sieht das Gebiet so aus:<br>${lineas}`;
    } else {
      t = 'Keine Reihenfolge geht von Hand';
      html = `Weder mit ${M(difActual)} noch mit ${M(dif)} (Grenzen: ${lineas.replace(/<br>/g, '; ')}) findet man mit den Regeln des Werkzeugs eine Stammfunktion: Der Wert ist numerisch, mit einem Fehler weit unter der letzten Stelle.`;
    }
    return { sc: unica ? bandas[0].sc : null, mejor: !completo && completoAlt, bandas: bandas.map((q) => q.sc), completoAlt, total, paso: { t, html } };
  }

  const difs = (niv) => niv.slice().reverse().map((L) => `d${L.k}`).join(' ');
  const ETQ = { cart2: 'dA = dx dy', polar: 'dA = r dr dθ', cart3: 'dV = dx dy dz', cil: 'dV = r dr dθ dz', esf: 'dV = ρ^{2} sin φ dρ dφ dθ' };
  const sub = (a) => `_{${a}}`;
  function resolver(sc, sinOtro = false) {
    const d = define(sc), { modo, M0, niv, fx, g, J } = d;
    revisa(niv);
    const I = itera(niv, g, {}), medida = itera(niv, J, {});
    if (!isFinite(I)) throw new Error('Der Integrand ist an einem Punkt des Gebiets nicht definiert (eine Division durch 0 oder ein Logarithmus einer negativen Zahl?)');
    const I2 = itera(niv, g, {}, 0, M0.dim === 2 ? 16 : 4);
    if (!(Math.abs(I - I2) <= 2e-4 * Math.max(1, Math.abs(I)))) throw new Error('Das Integral scheint uneigentlich zu sein: Der Integrand wird an einer Stelle des Gebiets unendlich (wie 1/x bei x = 0) oder ändert sich zu schnell. Versuche ein anderes Gebiet.');
    const media = medida > 1e-12 ? I / medida : NaN, doble = M0.dim === 2, unidad = doble ? 'Fläche' : 'Volumen';
    const nombreMedida = doble ? 'Fläche des Gebiets' : 'Volumen des Gebiets', simb = simbolico(niv, g);
    const pasos = [];
    const lim = (L) => `${T(L.lo)} ≤ ${L.k} ≤ ${T(L.hi)}`;
    const rangos = niv.map((L) => M(lim(L))).join(',&ensp; ');
    pasos.push({ t: 'Integrationsgebiet', html: `Die Grenzen werden von außen nach innen geschrieben, und die jeder Variablen können von den äußeren abhängen: ${rangos}. ${modo === 'cart2' ? `Man integriert zuerst nach ${niv[1].k} (mit festem ${niv[0].k}) und dann nach ${niv[0].k}.` : ''}` });
    if (modo === 'polar') pasos.push({ t: 'Wechsel zu Polarkoordinaten', html: `Mit $x = r cos θ$, $y = r sin θ$ ist das Flächenelement $dA = r dr dθ$: Der Faktor $r$ (die Jacobi-Determinante) ist die Länge des Bogens $r dθ$ eines Ringstückchens der Breite $dr$. Außerdem ist $x^{2} + y^{2} = r^{2}$.` });
    if (modo === 'cil') pasos.push({ t: 'Wechsel zu Zylinderkoordinaten', html: `Mit $x = r cos θ$, $y = r sin θ$, $z = z$ ist das Volumenelement $dV = r dr dθ dz$ (Jacobi-Determinante $r$, wie in Polarkoordinaten) und $x^{2} + y^{2} = r^{2}$.` });
    if (modo === 'esf') pasos.push({ t: 'Wechsel zu Kugelkoordinaten', html: `Mit $x = ρ sin φ cos θ$, $y = ρ sin φ sin θ$, $z = ρ cos φ$ (φ wird von der z-Achse aus gemessen) ist das Volumenelement $dV = ρ^{2} sin φ dρ dφ dθ$ (Jacobi-Determinante $ρ^{2} sin φ$) und $x^{2} + y^{2} + z^{2} = ρ^{2}$.` });
    if (modo !== 'cart2' && modo !== 'cart3') pasos.push({ t: 'Der Integrand', html: `$f = ${T(fx)}$ wird zu $f · ${T(J)} = ${T(g)}$.` });
    const caja = (niv0, cuerpo) => niv0.reduce((s, L) => `∫${sub(T(L.lo))}^{${T(L.hi)}} ${s}`, cuerpo);
    const orden = niv.map((L) => L.k);
    const itLinea = `∫${sub(T(niv[0].lo))}^{${T(niv[0].hi)}} ` + niv.slice(1).map((L) => `∫${sub(T(L.lo))}^{${T(L.hi)}} `).join('') + `(${T(g)}) ${difs(niv)}`;
    pasos.push({ t: 'Iteriertes Integral', html: `${M(`${doble ? '∬' : '∭'}${sub('D')} f ${doble ? 'dA' : 'dV'} = ${itLinea}`)}. Man rechnet von innen nach außen: zuerst ${orden[orden.length - 1]}, danach ${orden.slice(0, -1).reverse().join(' und ') || ''}${niv.length > 1 ? '' : ''}.` });
    simb.forEach(({ L, F, res, nota }, i) => {
      const resto = niv.slice(0, niv.indexOf(L));
      pasos.push({ t: `Integral nach ${L.k}${resto.length ? ` (mit ${resto.map((q) => q.k).join(', ')} als ${resto.length > 1 ? 'Konstanten' : 'Konstante'})` : ''}`, html: `${M(`∫ ${i === 0 ? `(${T(g)})` : `(${T(simb[i - 1].res)})`} d${L.k} = ${T(F)}`)}. Zwischen ${M(T(L.lo))} und ${M(T(L.hi))}: ${M(`[${T(F)}]${sub(T(L.lo))}^{${T(L.hi)}} = ${T(res)}`)}.${nota ? ' Vorher wird der Integrand ausmultipliziert und die Potenz mit $cos^{2} u = {1 + cos 2u}/{2}$ (und $sin^{2} u = {1 − cos 2u}/{2}$) gesenkt.' : ''}` });
    });
    const completo = simb.length === niv.length;
    if (!completo) {
      const hecho = simb.length, quedan = niv.slice(0, niv.length - hecho).map((L) => L.k);
      pasos.push({ t: 'Der Rest, numerisch', html: hecho
        ? `Das Ergebnis dieses Integrals (${M(T(simb[hecho - 1].res))}) lässt sich mit den Regeln des Werkzeugs nicht mehr nach ${niv[niv.length - hecho - 1].k} integrieren. Was noch fehlt (${quedan.join(' und ')}), wird mit einer numerischen Gauß-Legendre-Quadratur berechnet, mit einem Fehler weit unter der letzten Stelle.`
        : `Das erste Integral (nach ${niv[niv.length - 1].k}) ergibt sich mit den Regeln des Werkzeugs nicht. Es wird mit einer verschachtelten numerischen Gauß-Legendre-Quadratur berechnet, mit einem Fehler weit unter der letzten Stelle.` });
    }
    const exI = ex(I, 5), dec = exI === f(I, 5), simbFinal = completo && dec ? T(simb[simb.length - 1].res) : null;
    pasos.push({ t: 'Ergebnis', html: `${M(`${doble ? '∬' : '∭'}${sub('D')} f ${doble ? 'dA' : 'dV'} = ${simbFinal ? `${simbFinal} ≈ ${f(I, 5)}` : `${exI}${dec ? '' : ` ≈ ${f(I, 5)}`}`}`)}.` });
    if (medida > 1e-12) pasos.push({ t: `${nombreMedida} und Mittelwert`, html: `Mit $f = 1$ ergibt sich als Maß des Gebiets (${unidad}): ${M(`${ex(medida, 5)}${ex(medida, 5) === f(medida, 5) ? '' : ` ≈ ${f(medida, 5)}`}`)}. Der Mittelwert von f ist ${M(`{${doble ? '∬' : '∭'} f}/{${unidad === 'Fläche' ? 'A' : 'V'}} = ${f(media, 5)}`)}.` });
    let alternativa = null;
    if (!sinOtro && modo === 'cart2') { try { alternativa = otroOrden(sc, niv, I, completo); } catch (e) { alternativa = null; } if (alternativa) pasos.push(alternativa.paso); }
    return { alternativa, modo, nombre: M0.nombre, doble, niveles: niv, I, exacto: exI, medida, media, nombreMedida, unidad, simb: simb.map((s) => T(s.res)), completo, pasos, fTxt: T(fx), gTxt: T(g), difs: difs(niv), itLinea, malla: (n = 16) => malla(modo, niv, n) };
  }

  function malla(modo, niv, n) {
    const env = {}, dim = niv.length;
    const filas = [];
    const [L0, L1, L2] = niv;
    const a0 = valorEn(L0.lo, env), b0 = valorEn(L0.hi, env);
    for (let i = 0; i <= n; i++) {
      env[L0.k] = a0 + ((b0 - a0) * i) / n;
      const lo1 = valorEn(L1.lo, env), hi1 = valorEn(L1.hi, env);
      if (dim === 2) { env[L1.k] = lo1; const p = punto(modo, env); env[L1.k] = hi1; filas.push({ lo: p, hi: punto(modo, env), medio: [] }); continue; }
      const fila = [];
      for (let j = 0; j <= n; j++) {
        env[L1.k] = lo1 + ((hi1 - lo1) * j) / n;
        const lo2 = valorEn(L2.lo, env), hi2 = valorEn(L2.hi, env);
        env[L2.k] = lo2; const p = punto(modo, env); env[L2.k] = hi2; fila.push({ lo: p, hi: punto(modo, env) });
      }
      filas.push(fila);
    }
    return filas;
  }

  const ejemplos = [
    { clave: 'rectangulo', nombre: 'Doppelt: ∬ (x + y) in einem Rechteck', sc: { modo: 'cart2', orden: 'yx', f: 'x + y', a: '0', b: '2', g1: '0', g2: '1' } },
    { clave: 'parabola', nombre: 'Doppelt: ∬ x y zwischen y = x² und y = x', sc: { modo: 'cart2', orden: 'yx', f: 'x y', a: '0', b: '1', g1: 'x^2', g2: 'x' } },
    { clave: 'cambio-orden', nombre: 'Doppelt: e^(y²) mit vertauschter Reihenfolge (dx dy)', sc: { modo: 'cart2', orden: 'xy', f: 'e^(y^2)', a: '0', b: '1', g1: '0', g2: 'y' } },
    { clave: 'mejor-orden', nombre: 'Doppelt: e^(y²) in dy dx (Reihenfolge wechseln lohnt sich)', sc: { modo: 'cart2', orden: 'yx', f: 'e^(y^2)', a: '0', b: '1', g1: 'x', g2: '1' } },
    { clave: 'dos-trozos', nombre: 'Doppelt: ∬ x zwischen y = x² und y = 2 − x (zwei Stücke beim Wechsel der Reihenfolge)', sc: { modo: 'cart2', orden: 'yx', f: 'x', a: '0', b: '1', g1: 'x^2', g2: '2 - x' } },
    { clave: 'disco', nombre: 'Polar: ∬ (x² + y²) in einem Kreis', sc: { modo: 'polar', f: 'x^2 + y^2', a: '0', b: '2π', g1: '0', g2: '2' } },
    { clave: 'corona', nombre: 'Polar: ∬ y in einem halben Kreisring', sc: { modo: 'polar', f: 'y', a: '0', b: 'π', g1: '1', g2: '2' } },
    { clave: 'gauss', nombre: 'Polar: ∬ e^(−x²−y²) im Einheitskreis', sc: { modo: 'polar', f: 'e^(-x^2-y^2)', a: '0', b: '2π', g1: '0', g2: '1' } },
    { clave: 'cardioide', nombre: 'Polar: Fläche der Kardioide r = 1 + cos θ', sc: { modo: 'polar', f: '1', a: '0', b: '2π', g1: '0', g2: '1 + cos t' } },
    { clave: 'caja', nombre: 'Dreifach: ∭ x y z im Einheitswürfel', sc: { modo: 'cart3', f: 'x y z', a: '0', b: '1', g1: '0', g2: '1', h1: '0', h2: '1' } },
    { clave: 'tetraedro', nombre: 'Dreifach: ∭ z in einem Tetraeder', sc: { modo: 'cart3', f: 'z', a: '0', b: '1', g1: '0', g2: '1 - x', h1: '0', h2: '1 - x - y' } },
    { clave: 'cilindro', nombre: 'Zylinder: ∭ (x² + y²) in einem Zylinder', sc: { modo: 'cil', f: 'x^2 + y^2', a: '0', b: '2π', g1: '0', g2: '1', h1: '0', h2: '2' } },
    { clave: 'cono', nombre: 'Zylinder: Volumen eines Kegels', sc: { modo: 'cil', f: '1', a: '0', b: '2π', g1: '0', g2: '1', h1: 'r', h2: '1' } },
    { clave: 'esfera', nombre: 'Kugel: ∭ (x² + y² + z²) in der Einheitskugel', sc: { modo: 'esf', f: 'x^2 + y^2 + z^2', a: '0', b: '2π', g1: '0', g2: 'π', h1: '0', h2: '1' } },
    { clave: 'hemisferio', nombre: 'Kugel: ∭ z in der oberen Halbkugel', sc: { modo: 'esf', f: 'z', a: '0', b: '2π', g1: '0', g2: 'π/2', h1: '0', h2: '1' } },
  ];

  return { resolver, ejemplos, f, ex, MODOS };
})();

