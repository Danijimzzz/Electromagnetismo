const Series = (() => {
  const E = typeof Expresion !== 'undefined' ? Expresion : require('../matematicas/expresion.js');
  const DV = typeof Derivadas !== 'undefined' ? Derivadas : require('../derivadas/calculo.js');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const f = (x, d = 6) => {
    if (x === Infinity) return '∞';
    if (x === -Infinity) return '−∞';
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e6 || a < 1e-4 ? x.toExponential(d - 1).replace(/\.?0+e/, 'e').replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `{${sg === '-' ? '−' : ''}${+e}}`) : String(+x.toPrecision(d));
    return s.replace('.', '.').replace('-', '−');
  };
  const fh = (x, d) => f(x, d).replace(/·10\^\{(−?\d+)\}/, '·10<sup>$1</sup>');

  const LISTAS = [[1e3, 1e4, 1e5, 1e6], [20, 40, 80, 120], [10, 15, 20, 30, 40, 60], [5, 8, 12, 16, 20, 25]];

  const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  const cTxt = (x) => String(+x.toFixed(12));
  function resolver(sc) {
    if (sc.modo === 'potencias') return potencias(sc);
    if (vacio(sc.an)) throw new Error('The general term aₙ is missing');
    const n0 = vacio(sc.n0) ? 1 : +String(sc.n0).trim().replace(',', '.');
    if (!Number.isInteger(n0) || n0 < 0 || n0 > 1000) throw new Error('The first value of n has to be an integer between 0 and 1000');
    const ast = E.lee(sc.an, 'The general term aₙ', ['n']);
    const a = (n) => E.valor(ast, 0, { n });
    const A0 = a(n0);
    if (!isFinite(A0)) throw new Error(`aₙ is not defined for n = ${n0} (it gives ${Number.isNaN(A0) ? 'a non-real value or 0/0' : 'infinity'}): start at a larger n`);
    const T = E.texto(ast);
    for (let n = n0; n < n0 + 60; n++) if (!isFinite(a(n))) throw new Error(`aₙ is not defined for n = ${n}: the series makes no sense from n = ${n0}`);
    const ns = LISTAS.find((L) => L.every((n) => isFinite(a(n)) && a(n) !== 0 && isFinite(a(n + 1)) && a(n + 1) !== 0));
    const pasos = [{ t: 'Series', html: `$∑_{n=${n0}}^{∞} a_n = ∑_{n=${n0}}^{∞} ${T}$` }];
    const out = { an: sc.an, n0, T, pasos, pruebas: [] };
    {
      const vs = []; for (let n = n0; n < n0 + 9; n++) vs.push(a(n));
      const cerca = (u, v) => Math.abs(u - v) <= 1e-9 * Math.max(Math.abs(u), Math.abs(v), 1e-300);
      const C = vs[0], fx = (c, t) => (cTxt(c) === '1' ? t : `${cTxt(c)}${t.startsWith('1/') ? t.slice(1) : ` ${t}`}`);
      const r = vs[1] / vs[0];
      if (C !== 0 && isFinite(r) && r !== 0 && vs.every((v, i) => cerca(v, C * r ** i))) out.desarrollo = { f: C === 1 ? '1/(1-x)' : `${cTxt(C)}/(1-x)`, x0: cTxt(r), n: 8, tipo: 'geometric' };
      else if (n0 === 0 && C !== 0 && isFinite(r) && r !== 0 && vs.every((v, i) => cerca(v, C * r ** i / FACT[i]))) out.desarrollo = { f: C === 1 ? 'e^x' : `${cTxt(C)} e^x`, x0: cTxt(r), n: 8, tipo: 'exponencial' };
    }
    const nums = Array.from({ length: 8 }, (_, i) => a(n0 + i));
    pasos.push({ t: 'First terms', html: `$${nums.map((v) => f(v, 5)).join(' ; ')} ; …$` });
    if (!ns) {
      out.veredicto = 'indeterminado';
      out.texto = 'I cannot evaluate aₙ for large n (it vanishes or overflows), so I cannot apply the tests.';
      pasos.push({ t: 'Conclusion', html: out.texto });
      out.parciales = parciales(a, n0, 40);
      return out;
    }
    const grandes = ns[0] >= 1000;

    const vals = ns.map((n) => a(n)), L = vals[vals.length - 1];
    const U = vals[vals.length - 1], P = vals[vals.length - 2];
    const env = ns.map((N) => { let m = 0; for (let k = 0; k < 100; k++) m = Math.max(m, Math.abs(a(N + k))); return m; });
    const bajaEnv = env.length > 2 && env.every((e, i) => i === 0 || e < 0.95 * env[i - 1]) && env[env.length - 1] < 1e-2;
    const tiendeA0 = Math.abs(U) < 1e-8 || Math.abs(U) < 0.95 * Math.abs(P) || bajaEnv;
    const crece = Math.abs(U) > 1e12 && Math.abs(U) >= Math.abs(P);
    const lim = crece ? (U > 0 ? Infinity : -Infinity) : tiendeA0 ? 0 : U;
    const limTxt = crece ? (U > 0 ? '∞' : '−∞') : tiendeA0 ? '0' : f(U, 5);
    const osc = !tiendeA0 && !crece && Math.abs(U - P) > 0.5 * Math.abs(U);
    const noCero = !tiendeA0 || osc;
    pasos.push({ t: 'Necessary condition', html: noCero ? `$lim_{n→∞} a_n ${osc && !isFinite(lim) ? 'does not exist' : `= ${limTxt} ≠ 0`}$: since the terms do not tend to 0, <b>the series diverges</b>.` : `$lim_{n→∞} a_n = ${limTxt} = 0$: the necessary condition holds, but it is not enough; a test has to be applied.` });
    out.limite = lim;
    out.pruebas.push({ nombre: 'Necessary condition', veredicto: noCero ? 'diverge' : 'no concluye' });
    if (noCero) {
      out.veredicto = 'diverge'; out.absoluta = false;
      out.texto = `Diverges: aₙ does not tend to 0 (limit ${limTxt}).`;
      pasos.push({ t: 'Conclusion', html: out.texto });
      out.parciales = parciales(a, n0, 40);
      return out;
    }

    const raz = [0, 1, 2, 3].map((k) => a(n0 + k + 1) / a(n0 + k));
    const geo = raz.every((r) => Math.abs(r - raz[0]) < 1e-9 * Math.max(1, Math.abs(raz[0])));
    const r = raz[0];
    let geoV = null;
    if (geo) {
      const q = Math.abs(r) < 1 ? 'converge' : 'diverge';
      geoV = q;
      const S = A0 / (1 - r);
      out.pruebas.push({ nombre: 'Geometric series', veredicto: q });
      pasos.push({ t: 'Geometric series', html: q === 'converge' ? `Each term is $r = ${f(r, 8)}$ times the previous one and $|r| < 1$: it <b>converges</b> and its sum is $S = {a_{${n0}}}/{1 − r} = {${f(A0, 8)}}/{1 − ${f(r, 8).replace('−', '(−') + (r < 0 ? ')' : '')}} = ${f(S, 8)}$.` : `Each term is $r = ${f(r, 8)}$ times the previous one and $|r| ≥ 1$: it <b>diverges</b>.` });
      if (q === 'converge') out.sumaExacta = S;
    }

    const rr = ns.map((n) => Math.abs(a(n + 1) / a(n)));
    const nA = ns[ns.length - 1], nB = ns[ns.length - 2];
    const Lc = Math.max(0, (nA * rr[rr.length - 1] - nB * rr[rr.length - 2]) / (nA - nB));
    const estable = (v) => Math.abs(v[v.length - 1] - v[v.length - 2]) < 0.05 * Math.max(1, v[v.length - 1]);
    const vc = !estable(rr) ? 'no concluye' : Lc < 0.97 ? 'converge' : Lc > 1.03 ? 'diverge' : 'no concluye';
    out.pruebas.push({ nombre: 'Ratio test', veredicto: vc, valor: Lc });
    pasos.push({ t: 'Ratio test (d’Alembert)', html: `$L = lim_{n→∞} |{a_{n+1}}/{a_n}| ≈ ${f(Lc, 4)}$ (with $n$ = ${nA}${nB !== nA ? ` and ${nB}` : ''} and extrapolating). ${vc === 'converge' ? 'Since $L < 1$, it <b>converges absolutely</b>.' : vc === 'diverge' ? 'Since $L > 1$, it <b>diverges</b>.' : estable(rr) ? '$L ≈ 1$: the test is <b>inconclusive</b>.' : 'The ratio does not settle (aₙ oscillates or vanishes): the test is <b>inconclusive</b>.'}` });

    let vrb = 'no aplica';
    if (vc === 'no concluye' && Lc > 0.97 && Lc < 1.03 && ns.every((q) => a(q) !== 0 && a(q + 1) / a(q) > 0)) {
      const Rn = (q) => q * (1 - Math.abs(a(q + 1) / a(q))), RA = Rn(nA), RB = Rn(nB), est = Math.abs(RA - RB) < 0.05 * Math.max(1, Math.abs(RA));
      vrb = !est ? 'no concluye' : RA > 1.03 ? 'converge' : RA < 0.97 ? 'diverge' : 'no concluye';
      out.pruebas.push({ nombre: 'Raabe’s test', veredicto: vrb, valor: RA });
      pasos.push({ t: 'Raabe’s test', html: `Since the ratio gives $L = 1$, it is refined with $R = lím_{n→∞} n (1 − |{a_{n+1}}/{a_n}|) ≈ ${f(RA, 4)}$. ${vrb === 'converge' ? 'Since $R > 1$, it <b>converges absolutely</b>.' : vrb === 'diverge' ? 'Since $R < 1$, it <b>diverges</b>.' : '$R$ is close to 1 (or does not settle): the test <b>does not decide</b>.'}` });
    }

    const rt = ns.map((n) => Math.abs(a(n)) ** (1 / n));
    const Lr = rt[rt.length - 1];
    const vr = !estable(rt) ? 'no concluye' : Lr < 0.95 ? 'converge' : Lr > 1.05 ? 'diverge' : 'no concluye';
    out.pruebas.push({ nombre: 'Root test', veredicto: vr, valor: Lr });
    pasos.push({ t: 'Root test (Cauchy)', html: `$L = lim_{n→∞} |a_n|^{1/n} ≈ ${f(Lr, 4)}$ ${vr === 'converge' ? '$< 1$: <b>converges absolutely</b>.' : vr === 'diverge' ? '$> 1$: <b>diverges</b>.' : '(close to 1): the test is <b>inconclusive</b>.'}` });

    let pot = null;
    if (grandes) {
      const pp = (n) => -Math.log(Math.abs(a(2 * n) / a(n))) / Math.LN2;
      const p1 = pp(1e3), p2 = pp(1e5), p3 = pp(1e6);
      if (isFinite(p1) && isFinite(p2) && Math.abs(p1 - p2) < 0.02 && Math.abs(p2) < 50) {
        const q3 = isFinite(p3) ? p3 : p2;
        const pura = isFinite(p3) && Math.abs(p1 - p2) < 1e-7 && Math.abs(p2 - p3) < 1e-7;
        const pr = Math.round(q3 * 2) / 2;
        const exacto = !pura && Math.abs(q3 - pr) < 1e-4 && Math.abs(p1 - pr) < 0.02;
        const pu = pura ? +q3.toFixed(6) : exacto ? pr : q3;
        const C = Math.abs(a(1e5)) * 1e5 ** pu;
        const cerca1 = !pura && !exacto && Math.abs(pu - 1) < 0.03;
        const v = cerca1 ? 'no concluye' : pu > 1 ? 'converge' : 'diverge';
        pot = { p: pu, C, pura, v }; out.pot = pot;
        out.pruebas.push({ nombre: 'Comparison with 1/nᵖ', veredicto: v, valor: pu });
        pasos.push({ t: 'Comparison with the p-series', html: `For large $n$, $|a_n| ≈ ${f(C, 4)} · {1}/{n^{${f(pu, 6)}}}$, of the form $C/n^p$ with $p = ${f(pu, 6)}$${pura ? ' (exact exponent: aₙ is a power of n)' : ''}. ${cerca1 ? 'Since $p$ is so close to 1 and is only an estimate (aₙ is not exactly a power of $n$), the comparison is <b>inconclusive</b>: try the integral test or an inequality.' : pu > 1 ? 'Since $p > 1$, the series $∑ 1/n^p$ converges and (by the limit comparison test) it <b>converges absolutely</b>.' : 'Since $p ≤ 1$, the series $∑ 1/n^p$ diverges and <b>$∑ |a_n|$ diverges</b>.'}` });
      } else {
        out.pruebas.push({ nombre: 'Comparison with 1/nᵖ', veredicto: 'no aplica' });
      }
    }

    const sg = Array.from({ length: 12 }, (_, i) => Math.sign(a(n0 + i)));
    const alterna = sg.every((s, i) => i === 0 || s * sg[i - 1] < 0);
    const positiva = sg.every((s) => s > 0) || sg.every((s) => s < 0);
    let leib = null;
    if (alterna) {
      const mono = Array.from({ length: 200 }, (_, i) => Math.abs(a(n0 + i + 1)) <= Math.abs(a(n0 + i)) * (1 + 1e-12)).every(Boolean);
      const monoG = ns.every((n) => Math.abs(a(n + 1)) <= Math.abs(a(n)) * (1 + 1e-12));
      leib = mono && monoG;
      out.pruebas.push({ nombre: 'Leibniz test', veredicto: leib ? 'converge' : 'no concluye' });
      pasos.push({ t: 'Alternating series: Leibniz test', html: `The signs alternate, $|a_n|$ ${leib ? 'is decreasing' : 'does not seem to be decreasing'} and $a_n → 0$. ${leib ? 'By Leibniz the series <b>converges</b>.' : 'I cannot be sure that $|a_n|$ decreases, so the test is <b>inconclusive</b>.'}` });
    } else if (!positiva) {
      pasos.push({ t: 'Signs', html: 'The terms change sign without alternating: the tests above apply to $|a_n|$ (absolute convergence); if the absolute one fails, the series could converge conditionally and this is not decided here.' });
    }

    let integ = null;
    const sgn = Math.sign(a(ns[0])), mismoSigno = sgn !== 0 && sg.every((q) => q === 0 || q === sgn);
    if (mismoSigno && !alterna && !geo) {
      try { integ = criterioIntegral(ast, a, n0, ns, sgn); } catch (e) { integ = null; }
      if (integ) { out.pruebas.push({ nombre: 'Integral test', veredicto: integ.v, ...(integ.I !== undefined ? { valor: integ.I } : {}) }); pasos.push({ t: 'Integral test', html: integ.html }); out.integral = { v: integ.v, I: integ.I, exacta: integ.exacta, m: integ.m }; }
    }

    const decideInt = integ && integ.v !== 'no concluye' && vc === 'no concluye' && vr === 'no concluye' && (integ.exacta || !pot || pot.v === 'no concluye');
    const abs0 = decideInt ? integ.v : geo ? (geoV === 'converge' ? 'converge' : 'diverge') : (vc !== 'no concluye' ? vc : vr !== 'no concluye' ? vr : pot ? out.pruebas.find((p) => p.nombre.startsWith('Comparison')).veredicto : 'no concluye');
    let abs = abs0 === 'no concluye' && vrb !== 'no aplica' && vrb !== 'no concluye' ? vrb : abs0;
    let cota = null;
    if (abs === 'no concluye' && !alterna) {
      try { cota = pruebaCota(ast, n0); } catch (e) { cota = null; }
      if (cota) { out.pruebas.push({ nombre: 'Comparison with a bound', veredicto: cota.v }); pasos.push({ t: 'Comparison with a known bound', html: cota.html }); if (cota.v === 'converge') abs = 'converge'; }
    }
    let veredicto, texto;
    const divAbsSolo = (vc === 'diverge' || vr === 'diverge') ? 'serie' : 'abs';
    if (abs === 'converge') { veredicto = 'converge'; out.absoluta = true; texto = 'It converges absolutely (and therefore converges).'; }
    else if (abs === 'diverge' && divAbsSolo === 'serie' && !geo) { veredicto = 'diverge'; out.absoluta = false; texto = 'It diverges.'; }
    else if (abs === 'diverge' && geo) { veredicto = 'diverge'; out.absoluta = false; texto = 'It diverges.'; }
    else if (abs === 'diverge') {
      if (leib) { veredicto = 'converge'; out.absoluta = false; texto = 'It converges conditionally: Σ|aₙ| diverges but Σaₙ converges by Leibniz.'; }
      else if (positiva || mismoSigno) { veredicto = 'diverge'; out.absoluta = false; texto = 'It diverges.'; }
      else { veredicto = 'indeterminado'; texto = 'Σ|aₙ| diverges and I cannot decide whether Σaₙ converges conditionally.'; }
    } else if (leib) { veredicto = 'converge'; out.absoluta = null; texto = 'It converges by Leibniz (I could not decide whether it also converges absolutely).'; }
    else { veredicto = 'indeterminado'; texto = 'None of the implemented tests decides: try comparing with another series.'; }
    out.veredicto = veredicto; out.texto = texto;
    pasos.push({ t: 'Conclusion', html: `<b>${texto}</b>` });

    out.parciales = parciales(a, n0, 40);
    if (veredicto === 'converge') {
      const S = estimaSuma(a, n0, { geo, S: out.sumaExacta, alterna, pot, cota, L: Lc, cola: decideInt && integ.cola && !(pot && pot.pura) ? integ.cola : null, sg: sgn });
      out.suma = S.v; out.sumaError = S.err;
      pasos.push({ t: 'Sum', html: geo ? `$S = ${f(S.v, 8)}$ (exact, from the geometric formula).` : `$S ≈ ${f(S.v, 6)}$ ${S.nota}` });
    }
    return out;
  }

  const racional = (x) => { for (let q = 1; q <= 12; q++) { const p = Math.round(x * q); if (p > 0 && Math.abs(x - p / q) < 2e-4 * Math.max(1, x)) return { p, q }; } return null; };
  const etqExtremo = (r) => (r.veredicto === 'converge' ? (r.absoluta === true ? 'converge absolutamente' : r.absoluta === false ? 'converge condicionalmente' : 'converge') : r.veredicto === 'diverge' ? 'diverge' : 'no se decide');
  function potencias(sc) {
    if (vacio(sc.an)) throw new Error('The coefficient cₙ is missing');
    const n0 = vacio(sc.n0) ? 0 : +String(sc.n0).trim().replace(',', '.');
    if (!Number.isInteger(n0) || n0 < 0 || n0 > 1000) throw new Error('The first value of n has to be an integer between 0 and 1000');
    const ctxt = vacio(sc.centro) ? '0' : String(sc.centro), cc = E.valor(E.lee(ctxt, 'El centro a', []), 0);
    if (!isFinite(cc)) throw new Error('The centre a has to be a number');
    const ast = E.lee(sc.an, 'The coefficient cₙ', ['n']), c = (n) => E.valor(ast, 0, { n }), T = E.texto(ast);
    if (!isFinite(c(n0))) throw new Error(`cₙ is not defined for n = ${n0}: start at a larger n`);
    for (let n = n0; n < n0 + 60; n++) if (!isFinite(c(n))) throw new Error(`cₙ is not defined for n = ${n}`);
    const x = cc === 0 ? 'x' : `(x ${cc < 0 ? '+' : '−'} ${f(Math.abs(cc), 8)})`;
    const pasos = [{ t: 'Power series', html: `$∑_{n=${n0}}^{∞} c_n ${x}^n$, with $c_n = ${T}$ and centre $a = ${f(cc, 8)}$` }];
    const out = { modo: 'potencias', an: sc.an, n0, T, centro: cc, pasos, pruebas: [] };
    const ns = LISTAS.find((L) => L.every((n) => isFinite(c(n)) && c(n) !== 0 && isFinite(c(n + 1)) && c(n + 1) !== 0));
    if (!ns) { out.veredicto = 'indeterminado'; out.texto = 'I cannot evaluate cₙ for large n (it vanishes or overflows), so I cannot estimate the radius.'; pasos.push({ t: 'Conclusion', html: out.texto }); return out; }
    const rr = ns.map((n) => Math.abs(c(n + 1) / c(n))), nA = ns[ns.length - 1], nB = ns[ns.length - 2];
    const estable = (v) => Math.abs(v[v.length - 1] - v[v.length - 2]) < 0.05 * Math.max(1, v[v.length - 1]);
    let L, via = 'cociente';
    const baja = rr[rr.length - 1] < 0.05 && rr[rr.length - 1] < 0.8 * rr[rr.length - 2], sube = rr[rr.length - 1] > 20 && rr[rr.length - 1] > 1.2 * rr[rr.length - 2];
    if (baja) L = 0; else if (sube) L = Infinity;
    else if (estable(rr)) {
      const k = rr.length, [n1, n2, n3] = [ns[k - 3], ns[k - 2], ns[k - 1]], [y1, y2, y3] = [rr[k - 3], rr[k - 2], rr[k - 1]];
      const u = [1 / n1, 1 / n2, 1 / n3], y = [y1, y2, y3];
      L = k >= 3 ? y.reduce((t, yi, i) => t + yi * u.reduce((q, uj, j) => (j === i ? q : q * (0 - uj) / (u[i] - uj)), 1), 0) : (nA * y3 - nB * y2) / (nA - nB);
      if (!isFinite(L) || Math.abs(L - y3) > 0.5 * Math.max(y3, 1e-300) + 1e-12) L = (nA * rr[k - 1] - nB * rr[k - 2]) / (nA - nB);
      L = Math.max(0, L);
    }
    else { const rt = ns.map((n) => Math.abs(c(n)) ** (1 / n)); via = 'raíz'; L = estable(rt) ? rt[rt.length - 1] : NaN; }
    if (!isFinite(L) && L !== Infinity) { out.veredicto = 'indeterminado'; out.texto = 'The ratio and the root do not settle (cₙ vanishes at times or oscillates): I cannot estimate the radius.'; pasos.push({ t: 'Conclusion', html: out.texto }); return out; }
    const qLim = via === 'cociente' ? '$L = lím_{n→∞} |{c_{n+1}}/{c_n}|$' : '$L = lím_{n→∞} |c_n|^{1/n}$';
    let R, Rtxt = null, exacto = true;
    if (L === 0) R = Infinity; else if (L === Infinity) R = 0;
    else { R = 1 / L; const rq = racional(R); exacto = rq !== null; if (exacto) { R = rq.p / rq.q; Rtxt = rq.q === 1 ? `${rq.p}` : `${rq.p}/${rq.q}`; } else Rtxt = cTxt(R); }
    out.R = R; out.exacto = exacto;
    pasos.push({ t: via === 'cociente' ? 'Radius of convergence (ratio test)' : 'Radius of convergence (root test)', html: `${qLim} ${L === 0 ? '= 0 (the ratio becomes so small that it tends to 0)' : L === Infinity ? '= ∞' : `≈ ${f(L, 6)}`}, and the radius is $R = 1/L = ${R === Infinity ? '∞' : R === 0 ? '0' : f(R, 6)}$${exacto || !isFinite(R) || R === 0 ? '' : ' (not a simple rational: it is an estimate)'}.` });
    const a = cc, fa = (v) => f(v, 6);
    if (R === Infinity) {
      out.intervalo = '(−∞, ∞)'; out.extremos = [];
      pasos.push({ t: 'Interval of convergence', html: 'Since $R = ∞$, the series <b>converges absolutely for every $x$</b>: $(−∞, ∞)$.' });
      out.pruebas.push({ nombre: 'Radius of convergence', veredicto: 'converge', valor: Infinity }); out.veredicto = 'converge';
      return out;
    }
    if (R === 0) {
      out.intervalo = `{${fa(a)}}`; out.extremos = [];
      pasos.push({ t: 'Interval of convergence', html: `Since $R = 0$, the series only converges at the centre: $x = ${fa(a)}$.` });
      out.pruebas.push({ nombre: 'Radius of convergence', veredicto: 'diverge', valor: 0 }); out.veredicto = 'diverge';
      return out;
    }
    out.pruebas.push({ nombre: 'Radius of convergence', veredicto: 'converge', valor: R });
    out.extremos = [];
    pasos.push({ t: 'Inside the interval', html: `For $|x − ${fa(a)}| < ${fa(R)}$ the series <b>converges absolutely</b>: $(${fa(a - R)}${(fa(a - R) + fa(a + R)).includes(',') ? '; ' : ', '}${fa(a + R)})$. The endpoints have to be studied one by one.` });
    for (const sg of [-1, 1]) {
      const xe = a + sg * R, tr = `(${sg < 0 ? '-' : ''}(${Rtxt}))^n`, an = `(${sc.an})*${tr}`;
      let r; try { r = resolver({ an, n0: String(n0) }); } catch (e) { r = { veredicto: 'indeterminado', texto: e.message, pruebas: [], pasos: [] }; }
      const decisivos = (r.pruebas || []).filter((p) => p.veredicto !== 'no concluye' && p.veredicto !== 'no aplica' && p.nombre !== 'Necessary condition').map((p) => `${p.nombre} (${p.veredicto === 'converge' ? 'converge' : 'diverge'})`);
      out.extremos.push({ x: xe, veredicto: r.veredicto, absoluta: r.absoluta });
      out.pruebas.push({ nombre: `Endpoint x = ${fa(xe)}`, veredicto: r.veredicto === 'indeterminado' ? 'no concluye' : r.veredicto });
      pasos.push({ t: `Endpoint $x = ${fa(xe)}$`, html: `$∑ ${r.T || an}$ ${etqExtremo(r) === 'no se decide' ? '<b>is undecided</b> with the available tests' : `<b>${etqExtremo(r)}</b>`}${r.texto && r.veredicto === 'diverge' && /no tiende a 0/.test(r.texto) ? ' (the terms do not tend to 0)' : decisivos.length ? ` (por ${decisivos.join(', ')})` : ''}.${exacto ? '' : ' The radius is approximate: this endpoint is only indicative.'}` });
    }
    const [e1, e2] = out.extremos, ok = (e) => e.veredicto === 'converge', und = (e) => e.veredicto === 'indeterminado';
    const sep = (fa(a - R) + fa(a + R)).includes(',') ? '; ' : ', ';
    out.intervalo = `${ok(e1) ? '[' : '('}${fa(a - R)}${sep}${fa(a + R)}${ok(e2) ? ']' : ')'}`;
    out.veredicto = 'converge';
    pasos.push({ t: 'Interval of convergence', html: `$${out.intervalo}$${und(e1) || und(e2) ? ' (I could not decide one of the endpoints: check it by hand)' : ''}. ${ok(e1) && ok(e2) ? 'It converges at both endpoints.' : !ok(e1) && !ok(e2) ? 'It diverges at both endpoints.' : `It converges at $x = ${fa(ok(e1) ? a - R : a + R)}$ and diverges at the other endpoint.`}` });
    return out;
  }

  function factores(n, num, den, inv) {
    if (n.t === '*') { factores(n.a, num, den, inv); factores(n.b, num, den, inv); }
    else if (n.t === '/') { factores(n.a, num, den, inv); factores(n.b, num, den, !inv); }
    else if (n.t === 'neg') factores(n.a, num, den, inv);
    else (inv ? den : num).push(n);
  }
  const sinN = (n, nodo) => (n === nodo ? { t: 'n', v: 1 } : !n || typeof n !== 'object' ? n : Object.fromEntries(Object.entries(n).map(([k, v]) => [k, sinN(v, nodo)])));
  const esN = (n) => n && n.t === 'x' && n.n === 'n';
  function cotaDe(n) {
    const fa = (g) => (g && g.t === 'fn' ? g : null);
    if (fa(n) && (n.f === 'sin' || n.f === 'cos')) return { B: 1, t: `|${E.texto(n)}| ≤ 1` };
    if (fa(n) && n.f === 'arctan') return { B: Math.PI / 2, t: `|${E.texto(n)}| ≤ π/2` };
    if (n.t === '^' && fa(n.a) && (n.a.f === 'sin' || n.a.f === 'cos') && n.b.t === 'n' && n.b.v > 0) return { B: 1, t: `|${E.texto(n.a)}|^{${n.b.v}} ≤ 1` };
    if (fa(n) && n.f === 'ln' && esN(n.a)) return { ln: true };
    return null;
  }
  function pruebaCota(ast, n0) {
    const num = [], den = []; factores(ast, num, den, false);
    for (const fac of num) {
      const c = cotaDe(fac); if (!c) continue;
      const resto = E.texto(E.simp(sinN(ast, fac)));
      const R = resolver({ an: resto, n0: String(n0) });
      if (c.ln) {
        const q = R.pot && R.pot.v === 'converge' ? R.pot : null;
        if (!q || q.p <= 1) return { v: 'no concluye', html: `There is a factor $ln n$, which grows more slowly than any power $n^{ε}$, but what is left, $${resto}$, is not a power $1/n^p$ with $p > 1$ that leaves room to absorb it: the comparison <b>does not decide</b>.` };
        const eps = (q.p - 1) / 2;
        return { v: 'converge', html: `Without $ln n$ what is left is $|{a_n}/{ln n}| ≈ ${f(q.C, 4)}/n^{${f(q.p, 6)}}$ with $p > 1$. Since $ln n ≤ n^{ε}$ for large $n$, with $ε = ${f(eps, 4)}$ (any $ε < p − 1$ works), we get $|a_n| ≲ ${f(q.C, 4)}/n^{${f(q.p - eps, 6)}}$ with exponent $> 1$: by the comparison test it <b>converges absolutely</b>.` };
      }
      const okR = R.veredicto === 'converge' && R.absoluta === true;
      const pot = okR && R.pot && R.pot.v === 'converge' && R.pot.pura ? R.pot : null;
      const head = `The factor $${E.texto(fac)}$ is bounded: $${c.t}$, so $|a_n| ≤ ${c.B === 1 ? '' : `${f(c.B, 5)} · `}|${resto}|$.`;
      if (!okR) return { v: 'no concluye', html: `${head} But $∑ ${resto}$ ${R.veredicto === 'diverge' ? 'diverges' : 'does not converge absolutely (or it is unknown)'}, so the bound is of no use: the comparison <b>does not decide</b> (try Dirichlet’s test).` };
      return { v: 'converge', B: c.B, pot, html: `${head} The majorant series $∑ ${resto}$ <b>converges absolutely</b>, and by the comparison test <b>$∑ |a_n|$ converges</b>: the series <b>converges absolutely</b>.` };
    }
    return null;
  }

  const enX = (n) => (!n || typeof n !== 'object' ? n : n.t === 'x' ? { t: 'x' } : n.t === 'fn' && n.f === 'fact' ? null : Object.fromEntries(Object.entries(n).map(([k, v]) => [k, enX(v)])));
  const entera = (n) => !n || typeof n !== 'object' || Object.values(n).every((v) => v !== null && entera(v));
  function limInf(n) {
    const a = n.a ? limInf(n.a) : null, b = n.b ? limInf(n.b) : null;
    switch (n.t) {
      case 'n': return n.v;
      case 'c': return E.valor(n, 0);
      case 'x': return n.n ? null : Infinity;
      case 'neg': return a === null ? null : -a;
      case '+': case '-': { if (a === null || b === null) return null; const c = n.t === '-' ? -b : b; return !isFinite(a) && !isFinite(c) && a !== c ? null : a + c; }
      case '*': return a === null || b === null || (a === 0 && !isFinite(b)) || (b === 0 && !isFinite(a)) ? null : a * b;
      case '/': return a === null || b === null || b === 0 || (!isFinite(a) && !isFinite(b)) ? null : a / b;
      case '^': return a === null || b === null || a < 0 || (a === 1 && !isFinite(b)) || (a === 0 && b <= 0) || (!isFinite(a) && b === 0) ? null : a ** b;
      case 'fn': {
        if (a === null) return null;
        if (n.f === 'abs') return Math.abs(a);
        if (n.f === 'ln' || n.f === 'log') return a === Infinity ? Infinity : a > 0 ? E.valor({ ...n, a: { t: 'n', v: a } }, 0) : null;
        if (n.f === 'sqrt' || n.f === 'cbrt') return a === Infinity ? Infinity : a >= 0 ? E.valor({ ...n, a: { t: 'n', v: a } }, 0) : null;
        if (n.f === 'arctan') return a === Infinity ? Math.PI / 2 : a === -Infinity ? -Math.PI / 2 : Math.atan(a);
        if (!isFinite(a)) return null;
        const v = E.valor({ ...n, a: { t: 'n', v: a } }, 0); return isFinite(v) ? v : null;
      }
    }
    return null;
  }
  function limEscalera(g) {
    const todos = [5, 10, 20, 40, 80, 160].map((k) => g(10 ** k)), corte = todos.findIndex((y) => !isFinite(y)), v = corte < 0 ? todos : todos.slice(0, corte);
    if (v.length < 4) return null;
    const d = v.slice(1).map((y, i) => y - v[i]), u = v[v.length - 1], esc = Math.max(1, Math.abs(u)), n = d.length;
    if (d.slice(-2).every((q) => Math.abs(q) < 1e-10 * esc)) return { L: u };
    const r1 = Math.abs(d[n - 1] / d[n - 2]), r2 = Math.abs(d[n - 2] / d[n - 3]);
    if (r1 <= 0.6 && r2 <= 0.6) return { L: u + (d[n - 1] * r1) / (1 - r1) };
    if (r1 >= 1 && r2 >= 1 && d.every((q) => Math.sign(q) === Math.sign(d[0]))) return { L: Math.sign(d[0]) * Infinity };
    return null;
  }
  function simpsonLog(g, p, q, m = 4000) {
    const a = Math.log(p), b = Math.log(q), h = (b - a) / m, G = (u) => { const x = Math.exp(u); return g(x) * x; };
    let t = G(a) + G(b); for (let i = 1; i < m; i++) t += (i % 2 ? 4 : 2) * G(a + i * h);
    return (t * h) / 3;
  }
  function criterioIntegral(ast, a, n0, ns, sg) {
    const fx = enX(ast);
    if (!entera(fx) || !DV) return null;
    const g = (x) => sg * E.valor(fx, x);
    let m = n0;
    for (let k = n0; k < n0 + 300; k += 0.5) { if (g(k) === 0 && k > m + 2) break; if (!(g(k) > 0) || !(g(k + 0.5) <= g(k) * (1 + 1e-12))) m = Math.floor(k) + 1; }
    if (m > n0 + 100 || !ns.every((n) => g(n) >= 0 && g(n + 0.5) <= g(n) && g(n + 1) <= g(n + 0.5))) return null;
    const Tf = DV.T(fx), base = `$f(x) = ${Tf}$ is positive and decreasing for $x ≥ ${m}$, so the series and the integral $∫_{${m}}^{∞} f(x) dx$ either both converge or both diverge.`;
    let F = null; try { const r = DV.prim(E.simp(fx), []); F = r && E.simp(r.F); if (F && !DV.igualNum(E.deriva(F), fx, 1e-6)) F = null; } catch (e) { F = null; }
    const Ff = F && ((x) => sg * E.valor(F, x));
    if (F && isFinite(Ff(m))) {
      const est = limInf(F), lim = est !== null ? { L: sg * est } : limEscalera(Ff), segura = est !== null, pr = `<br>Antiderivative: $F(x) = ∫ f(x) dx = ${sg < 0 ? '−(' : ''}${DV.T(F)}${sg < 0 ? ')' : ''}$.`;
      if (!lim) return { v: 'no concluye', html: `${base}${pr}<br>I cannot decide with certainty whether $F(b)$ has a finite limit as $b → ∞$ (it grows or settles very slowly): check it by hand.` };
      if (!isFinite(lim.L)) return { v: 'diverge', exacta: segura, html: `${base}${pr}<br>$∫_{${m}}^{∞} f(x) dx = lim_{b→∞} F(b) − F(${m}) = ∞$: the integral diverges and, by the integral test, <b>the series diverges</b>.` };
      const I = lim.L - Ff(m), cola = (N) => lim.L - Ff(N);
      return { v: 'converge', exacta: segura, I, m, cola, html: `${base}${pr}<br>$∫_{${m}}^{∞} f(x) dx = lim_{b→∞} F(b) − F(${m}) = ${f(lim.L, 6)} − ${f(Ff(m), 6).replace(/^−(.*)$/, '(−$1)')} = ${f(I, 6)}$: the integral converges and, by the integral test, <b>the series converges</b>.` };
    }
    const cotas = [5, 10, 20, 40, 80, 160]; let acc = 0, ant = m; const tabla = cotas.map((k) => { acc += simpsonLog(g, ant, 10 ** k); ant = 10 ** k; return acc; });
    const lim = tabla.every(isFinite) ? limEscalera((x) => tabla[cotas.indexOf(Math.round(Math.log10(x)))]) : null, aviso = `<br>I cannot find an antiderivative of $f$ with elementary functions, so the integral is <b>estimated numerically</b> (up to $x = 10^{5}$, $10^{10}$, $10^{20}$… with Simpson's rule): it is an estimate, not a proof.`;
    if (!lim) return { v: 'no concluye', html: `${base}${aviso}<br>The estimate does not make it clear whether the integral converges.` };
    if (!isFinite(lim.L)) return { v: 'diverge', exacta: false, html: `${base}${aviso}<br>The integral grows without bound ($≈ ${tabla.slice(0, 4).map((v) => f(v, 4)).join(' ; ')}$…): <b>the series diverges</b>.` };
    return { v: 'converge', exacta: false, I: lim.L, m, html: `${base}${aviso}<br>$∫_{${m}}^{∞} f(x) dx ≈ ${f(lim.L, 5)}$ (it settles): <b>the series converges</b>.` };
  }

  function parciales(a, n0, k) { const s = []; let acc = 0; for (let i = 0; i < k; i++) { acc += a(n0 + i); s.push(acc); } return s; }

  function estimaSuma(a, n0, { geo, S, alterna, pot, cota, L, cola, sg }) {
    if (geo && S !== undefined) return { v: S, err: 0, nota: '' };
    const suma = (N) => { let s = 0; for (let n = n0; n <= N; n++) s += a(n); return s; };
    if (cota && cota.pot) { const N = 20000, err = cota.B * cota.pot.C * N ** (1 - cota.pot.p) / (cota.pot.p - 1); return { v: suma(N), err, nota: `(partial sum up to n = 20 000; by the bound, the remainder is less than $${f(err, 2)}$)` }; }
    if (cola) { const N = 20000, c1 = cola(N + 1), c2 = cola(N); if (isFinite(c1) && isFinite(c2)) return { v: suma(N) + (sg * (c1 + c2)) / 2, err: Math.abs(c2 - c1) / 2 + 1e-12, nota: '(partial sum up to n = 20,000 plus the remainder, which the integral test bounds between $∫_{N+1}^{∞} f$ and $∫_{N}^{∞} f$)' }; }
    if (alterna) {
      const N = 4000, s1 = suma(N), s2 = s1 + a(N + 1);
      return { v: (s1 + s2) / 2, err: Math.abs(a(N + 1)) / 2, nota: '(partial sum up to n = 4000 averaged with the next one; the error is less than |aₙ₊₁|)' };
    }
    if (pot && pot.pura && pot.p > 1) {
      const N = 20000, s1 = suma(N), tail = pot.C * (N ** (1 - pot.p) / (pot.p - 1) - N ** -pot.p / 2);
      return { v: s1 + tail, err: Math.abs(tail) * 1e-3 + 1e-6, nota: '(partial sum up to n = 20,000 plus the tail computed with the integral of C/nᵖ)' };
    }
    if (pot && pot.p > 1.02 && pot.v === 'converge') {
      const N = 20000, s1 = suma(N), s2 = suma(2 * N), q = 2 ** (pot.p - 1);
      return { v: s2 + (s2 - s1) / (q - 1), err: Math.abs(s2 - s1) / (q - 1) * 0.1, nota: '(partial sums up to n = 20,000 and 40,000 with Richardson extrapolation)' };
    }
    let s = 0, n = n0;
    for (; n < n0 + 5000; n++) { const t = a(n); s += t; if (n > n0 + 20 && Math.abs(t) < 1e-17 * Math.max(1, Math.abs(s))) break; }
    return { v: s, err: Math.abs(a(n)), nota: `(sum of the terms up to n = ${n}, when they no longer contribute anything)` };
  }

  const ejemplos = [
    { clave: 'geometrica', nombre: 'Geometric: Σ 1/2ⁿ', sc: { an: '1/2^n', n0: '1' } },
    { clave: 'armonica', nombre: 'Harmonic: Σ 1/n', sc: { an: '1/n', n0: '1' } },
    { clave: 'basilea', nombre: 'p-series: Σ 1/n²', sc: { an: '1/n^2', n0: '1' } },
    { clave: 'alterna', nombre: 'Alternating harmonic: Σ (−1)ⁿ/n', sc: { an: '(-1)^n/n', n0: '1' } },
    { clave: 'cociente', nombre: 'Ratio: Σ 2ⁿ/n!', sc: { an: '2^n/n!', n0: '0' } },
    { clave: 'necesaria', nombre: 'Does not satisfy lim aₙ = 0: Σ n/(2n + 1)', sc: { an: 'n/(2n+1)', n0: '1' } },
    { clave: 'factorial-potencia', nombre: 'Σ n!/nⁿ', sc: { an: 'n!/n^n', n0: '1' } },
    { clave: 'alterna-abs', nombre: 'Absolutely convergent: Σ (−1)ⁿ/n²', sc: { an: '(-1)^n/n^2', n0: '1' } },
    { clave: 'integral-diverge', nombre: 'Integral test: Σ 1/(n ln n) diverges', sc: { an: '1/(n ln(n))', n0: '2' } },
    { clave: 'integral-converge', nombre: 'Integral test: Σ 1/(n ln² n) converges', sc: { an: '1/(n ln(n)^2)', n0: '2' } },
    { clave: 'potencias-cociente', nombre: 'Power series: Σ xⁿ/(n 2ⁿ)', sc: { modo: 'potencias', an: '1/(n 2^n)', n0: '1', centro: '0' } },
    { clave: 'potencias-centro', nombre: 'Power series: Σ (x − 1)ⁿ/(n² 3ⁿ)', sc: { modo: 'potencias', an: '1/(n^2 3^n)', n0: '1', centro: '1' } },
    { clave: 'potencias-todo-R', nombre: 'Power series: Σ xⁿ/n! (R = ∞)', sc: { modo: 'potencias', an: '1/n!', n0: '0', centro: '0' } },
    { clave: 'integral-exp', nombre: 'Integral test: Σ n·e^(−n²)', sc: { an: 'n e^(-n^2)', n0: '1' } },
  ];

  return { resolver, ejemplos, f, fh };
})();

