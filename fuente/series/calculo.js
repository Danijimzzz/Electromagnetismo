/* =====================================================================
   Convergencia de series numéricas Σ aₙ (sin DOM): condición necesaria,
   serie geométrica y serie p, criterio del cociente, de la raíz, de comparación
   en el límite con 1/nᵖ y de Leibniz, la conclusión (diverge, converge
   absoluta o condicionalmente) y una estimación de la suma con sus sumas
   parciales. Los límites se estiman numéricamente con valores grandes de n
   (y extrapolando), así que los veredictos son los del criterio que se
   aplica a esos valores. Lee aₙ con Expresion (matematicas/expresion.js),
   con n! incluido. La interfaz está en series/app.js.
     resolver(sc)  sc = { an, n0 } → { …, pasos }
     ejemplos      para el desplegable y Mis ejercicios
   ===================================================================== */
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
    return s.replace('.', ',').replace('-', '−');
  };
  const fh = (x, d) => f(x, d).replace(/·10\^\{(−?\d+)\}/, '·10<sup>$1</sup>');

  // listas de n grandes donde aₙ y aₙ₊₁ son números distintos de cero (si se desborda, se baja)
  const LISTAS = [[1e3, 1e4, 1e5, 1e6], [20, 40, 80, 120], [10, 15, 20, 30, 40, 60], [5, 8, 12, 16, 20, 25]];

  const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  const cTxt = (x) => String(+x.toFixed(12));
  function resolver(sc) {
    if (vacio(sc.an)) throw new Error('Falta el término general aₙ');
    const n0 = vacio(sc.n0) ? 1 : +String(sc.n0).trim().replace(',', '.');
    if (!Number.isInteger(n0) || n0 < 0 || n0 > 1000) throw new Error('El primer valor de n tiene que ser un entero entre 0 y 1000');
    const ast = E.lee(sc.an, 'El término general aₙ', ['n']);
    const a = (n) => E.valor(ast, 0, { n });
    const A0 = a(n0);
    if (!isFinite(A0)) throw new Error(`aₙ no está definido para n = ${n0} (sale ${Number.isNaN(A0) ? 'un valor no real o 0/0' : 'infinito'}): empieza en un n mayor`);
    const T = E.texto(ast);
    // no definido en algún n de los primeros 60
    for (let n = n0; n < n0 + 60; n++) if (!isFinite(a(n))) throw new Error(`aₙ no está definido para n = ${n}: la serie no tiene sentido desde n = ${n0}`);
    const ns = LISTAS.find((L) => L.every((n) => isFinite(a(n)) && a(n) !== 0 && isFinite(a(n + 1)) && a(n + 1) !== 0));
    const pasos = [{ t: 'Serie', html: `$∑_{n=${n0}}^{∞} a_n = ∑_{n=${n0}}^{∞} ${T}$` }];
    const out = { an: sc.an, n0, T, pasos, pruebas: [] };
    // «Usar en…»: si los términos son los de un desarrollo de Taylor conocido evaluado en un punto, el de la función (geométrica: C/(1 − x) en x = razón;
    // exponencial, desde n = 0: C·e^x en x = a₁/a₀), para ver la suma como límite de los polinomios
    {
      const vs = []; for (let n = n0; n < n0 + 9; n++) vs.push(a(n));
      const cerca = (u, v) => Math.abs(u - v) <= 1e-9 * Math.max(Math.abs(u), Math.abs(v), 1e-300);
      const C = vs[0], fx = (c, t) => (cTxt(c) === '1' ? t : `${cTxt(c)}${t.startsWith('1/') ? t.slice(1) : ` ${t}`}`);
      const r = vs[1] / vs[0];
      if (C !== 0 && isFinite(r) && r !== 0 && vs.every((v, i) => cerca(v, C * r ** i))) out.desarrollo = { f: C === 1 ? '1/(1-x)' : `${cTxt(C)}/(1-x)`, x0: cTxt(r), n: 8, tipo: 'geométrica' };
      else if (n0 === 0 && C !== 0 && isFinite(r) && r !== 0 && vs.every((v, i) => cerca(v, C * r ** i / FACT[i]))) out.desarrollo = { f: C === 1 ? 'e^x' : `${cTxt(C)} e^x`, x0: cTxt(r), n: 8, tipo: 'exponencial' };
    }
    const nums = Array.from({ length: 8 }, (_, i) => a(n0 + i));
    pasos.push({ t: 'Primeros términos', html: `$${nums.map((v) => f(v, 5)).join(' ; ')} ; …$` });
    if (!ns) {
      // términos nulos o que se desbordan: solo se pueden sumar los primeros
      out.veredicto = 'indeterminado';
      out.texto = 'No consigo evaluar aₙ para n grandes (se anula o se desborda), así que no puedo aplicar los criterios.';
      pasos.push({ t: 'Conclusión', html: out.texto });
      out.parciales = parciales(a, n0, 40);
      return out;
    }
    const grandes = ns[0] >= 1000;

    /* ---- Condición necesaria ---- */
    const vals = ns.map((n) => a(n)), L = vals[vals.length - 1];
    const U = vals[vals.length - 1], P = vals[vals.length - 2];
    // tiende a 0 si ya es minúsculo o sigue bajando a buen ritmo (1/√n, 1/ln n…); si no, se queda en un valor
    const tiendeA0 = Math.abs(U) < 1e-8 || Math.abs(U) < 0.95 * Math.abs(P);
    const crece = Math.abs(U) > 1e12 && Math.abs(U) >= Math.abs(P);
    const lim = crece ? (U > 0 ? Infinity : -Infinity) : tiendeA0 ? 0 : U;
    const limTxt = crece ? (U > 0 ? '∞' : '−∞') : tiendeA0 ? '0' : f(U, 5);
    // oscila sin límite: a_n y el anterior de signo distinto o muy distintos y no tiende a 0
    const osc = !tiendeA0 && !crece && Math.abs(U - P) > 0.5 * Math.abs(U);
    const noCero = !tiendeA0 || osc;
    pasos.push({ t: 'Condición necesaria', html: noCero ? `$lím_{n→∞} a_n ${osc && !isFinite(lim) ? 'no existe' : `= ${limTxt} ≠ 0`}$: como los términos no tienden a 0, <b>la serie diverge</b>.` : `$lím_{n→∞} a_n = ${limTxt} = 0$: la condición necesaria se cumple, pero no basta; hay que aplicar un criterio.` });
    out.limite = lim;
    out.pruebas.push({ nombre: 'Condición necesaria', veredicto: noCero ? 'diverge' : 'no concluye' });
    if (noCero) {
      out.veredicto = 'diverge'; out.absoluta = false;
      out.texto = `Diverge: aₙ no tiende a 0 (límite ${limTxt}).`;
      pasos.push({ t: 'Conclusión', html: out.texto });
      out.parciales = parciales(a, n0, 40);
      return out;
    }

    /* ---- Serie geométrica ---- */
    const raz = [0, 1, 2, 3].map((k) => a(n0 + k + 1) / a(n0 + k));
    const geo = raz.every((r) => Math.abs(r - raz[0]) < 1e-9 * Math.max(1, Math.abs(raz[0])));
    const r = raz[0];
    let geoV = null;
    if (geo) {
      const q = Math.abs(r) < 1 ? 'converge' : 'diverge';
      geoV = q;
      const S = A0 / (1 - r);
      out.pruebas.push({ nombre: 'Serie geométrica', veredicto: q });
      pasos.push({ t: 'Serie geométrica', html: q === 'converge' ? `Cada término es $r = ${f(r, 8)}$ veces el anterior y $|r| < 1$: <b>converge</b> y su suma es $S = {a_{${n0}}}/{1 − r} = {${f(A0, 8)}}/{1 − ${f(r, 8).replace('−', '(−') + (r < 0 ? ')' : '')}} = ${f(S, 8)}$.` : `Cada término es $r = ${f(r, 8)}$ veces el anterior y $|r| ≥ 1$: <b>diverge</b>.` });
      if (q === 'converge') out.sumaExacta = S;
    }

    /* ---- Cociente ---- */
    const rr = ns.map((n) => Math.abs(a(n + 1) / a(n)));
    const nA = ns[ns.length - 1], nB = ns[ns.length - 2];
    const Lc = Math.max(0, (nA * rr[rr.length - 1] - nB * rr[rr.length - 2]) / (nA - nB));
    const estable = (v) => Math.abs(v[v.length - 1] - v[v.length - 2]) < 0.05 * Math.max(1, v[v.length - 1]);
    const vc = !estable(rr) ? 'no concluye' : Lc < 0.97 ? 'converge' : Lc > 1.03 ? 'diverge' : 'no concluye';
    out.pruebas.push({ nombre: 'Criterio del cociente', veredicto: vc, valor: Lc });
    pasos.push({ t: 'Criterio del cociente (d’Alembert)', html: `$L = lím_{n→∞} |{a_{n+1}}/{a_n}| ≈ ${f(Lc, 4)}$ (con $n$ = ${nA}${nB !== nA ? ` y ${nB}` : ''} y extrapolando). ${vc === 'converge' ? 'Como $L < 1$, <b>converge absolutamente</b>.' : vc === 'diverge' ? 'Como $L > 1$, <b>diverge</b>.' : estable(rr) ? '$L ≈ 1$: el criterio <b>no decide</b>.' : 'El cociente no se estabiliza (aₙ oscila o se anula): el criterio <b>no decide</b>.'}` });

    /* ---- Raabe (solo cuando el cociente se queda en 1 y los términos no cambian de signo) ---- */
    let vrb = 'no aplica';
    if (vc === 'no concluye' && Lc > 0.97 && Lc < 1.03 && ns.every((q) => a(q) !== 0 && a(q + 1) / a(q) > 0)) {
      const Rn = (q) => q * (1 - Math.abs(a(q + 1) / a(q))), RA = Rn(nA), RB = Rn(nB), est = Math.abs(RA - RB) < 0.05 * Math.max(1, Math.abs(RA));
      vrb = !est ? 'no concluye' : RA > 1.03 ? 'converge' : RA < 0.97 ? 'diverge' : 'no concluye';
      out.pruebas.push({ nombre: 'Criterio de Raabe', veredicto: vrb, valor: RA });
      pasos.push({ t: 'Criterio de Raabe', html: `Como el cociente da $L = 1$, se afina con $R = lím_{n→∞} n (1 − |{a_{n+1}}/{a_n}|) ≈ ${f(RA, 4)}$. ${vrb === 'converge' ? 'Como $R > 1$, <b>converge absolutamente</b>.' : vrb === 'diverge' ? 'Como $R < 1$, <b>diverge</b>.' : '$R$ está cerca de 1 (o no se estabiliza): el criterio <b>no decide</b>.'}` });
    }

    /* ---- Raíz ---- */
    const rt = ns.map((n) => Math.abs(a(n)) ** (1 / n));
    const Lr = rt[rt.length - 1];
    const vr = !estable(rt) ? 'no concluye' : Lr < 0.95 ? 'converge' : Lr > 1.05 ? 'diverge' : 'no concluye';
    out.pruebas.push({ nombre: 'Criterio de la raíz', veredicto: vr, valor: Lr });
    pasos.push({ t: 'Criterio de la raíz (Cauchy)', html: `$L = lím_{n→∞} |a_n|^{1/n} ≈ ${f(Lr, 4)}$ ${vr === 'converge' ? '$< 1$: <b>converge absolutamente</b>.' : vr === 'diverge' ? '$> 1$: <b>diverge</b>.' : '(cerca de 1): el criterio <b>no decide</b>.'}` });

    /* ---- Comparación con 1/n^p ---- */
    let pot = null;
    if (grandes) {
      const pp = (n) => -Math.log(Math.abs(a(2 * n) / a(n))) / Math.LN2;
      const p1 = pp(1e3), p2 = pp(1e5), p3 = pp(1e6);
      if (isFinite(p1) && isFinite(p2) && Math.abs(p1 - p2) < 0.02 && Math.abs(p2) < 50) {
        const q3 = isFinite(p3) ? p3 : p2;
        // potencia pura C/nᵖ: el exponente medido coincide a 1e-7 en tres tamaños de n (con un logaritmo o un término sumado no)
        const pura = isFinite(p3) && Math.abs(p1 - p2) < 1e-7 && Math.abs(p2 - p3) < 1e-7;
        const pr = Math.round(q3 * 2) / 2;
        // exponente tipo n/(n+1): se acerca a un múltiplo de 1/2 al crecer n (no se queda en 0,01 de distancia)
        const exacto = !pura && Math.abs(q3 - pr) < 1e-4 && Math.abs(p1 - pr) < 0.02;
        const pu = pura ? +q3.toFixed(6) : exacto ? pr : q3;
        const C = Math.abs(a(1e5)) * 1e5 ** pu;
        // solo estimado y a menos de 0,03 de 1: una estimación no decide
        const cerca1 = !pura && !exacto && Math.abs(pu - 1) < 0.03;
        const v = cerca1 ? 'no concluye' : pu > 1 ? 'converge' : 'diverge';
        pot = { p: pu, C, pura, v };
        out.pruebas.push({ nombre: 'Comparación con 1/nᵖ', veredicto: v, valor: pu });
        pasos.push({ t: 'Comparación con la serie p', html: `Para $n$ grande $|a_n| ≈ ${f(C, 4)} · {1}/{n^{${f(pu, 6)}}}$, de la forma $C/n^p$ con $p = ${f(pu, 6)}$${pura ? ' (exponente exacto: aₙ es una potencia de n)' : ''}. ${cerca1 ? 'Como $p$ está tan cerca de 1 y es solo una estimación (aₙ no es exactamente una potencia de $n$), la comparación <b>no decide</b>: prueba el criterio de la integral o una desigualdad.' : pu > 1 ? 'Como $p > 1$, la serie $∑ 1/n^p$ converge y (por el criterio de comparación en el límite) <b>converge absolutamente</b>.' : 'Como $p ≤ 1$, la serie $∑ 1/n^p$ diverge y <b>$∑ |a_n|$ diverge</b>.'}` });
      } else {
        out.pruebas.push({ nombre: 'Comparación con 1/nᵖ', veredicto: 'no aplica' });
      }
    }

    /* ---- Signo y Leibniz ---- */
    const sg = Array.from({ length: 12 }, (_, i) => Math.sign(a(n0 + i)));
    const alterna = sg.every((s, i) => i === 0 || s * sg[i - 1] < 0);
    const positiva = sg.every((s) => s > 0) || sg.every((s) => s < 0);
    let leib = null;
    if (alterna) {
      const mono = Array.from({ length: 200 }, (_, i) => Math.abs(a(n0 + i + 1)) <= Math.abs(a(n0 + i)) * (1 + 1e-12)).every(Boolean);
      const monoG = ns.every((n) => Math.abs(a(n + 1)) <= Math.abs(a(n)) * (1 + 1e-12));
      leib = mono && monoG;
      out.pruebas.push({ nombre: 'Criterio de Leibniz', veredicto: leib ? 'converge' : 'no concluye' });
      pasos.push({ t: 'Serie alternada: criterio de Leibniz', html: `Los signos se alternan, $|a_n|$ ${leib ? 'es decreciente' : 'no parece decreciente'} y $a_n → 0$. ${leib ? 'Por Leibniz la serie <b>converge</b>.' : 'No puedo asegurar que $|a_n|$ decrezca, así que el criterio <b>no decide</b>.'}` });
    } else if (!positiva) {
      pasos.push({ t: 'Signos', html: 'Los términos cambian de signo sin alternarse: los criterios de arriba se aplican a $|a_n|$ (convergencia absoluta); si la absoluta falla, la serie podría converger condicionalmente y aquí no se decide.' });
    }

    /* ---- Criterio de la integral (términos del mismo signo) ---- */
    let integ = null;
    // (un primer término nulo, como ln 1, no cuenta)
    const sgn = Math.sign(a(ns[0])), mismoSigno = sgn !== 0 && sg.every((q) => q === 0 || q === sgn);
    if (mismoSigno && !alterna && !geo) {
      try { integ = criterioIntegral(ast, a, n0, ns, sgn); } catch (e) { integ = null; }
      if (integ) { out.pruebas.push({ nombre: 'Criterio de la integral', veredicto: integ.v, ...(integ.I !== undefined ? { valor: integ.I } : {}) }); pasos.push({ t: 'Criterio de la integral', html: integ.html }); out.integral = { v: integ.v, I: integ.I, exacta: integ.exacta, m: integ.m }; }
    }

    /* ---- Conclusión ---- */
    const decideInt = integ && integ.v !== 'no concluye' && vc === 'no concluye' && vr === 'no concluye' && (integ.exacta || !pot || pot.v === 'no concluye');
    const abs0 = decideInt ? integ.v : geo ? (geoV === 'converge' ? 'converge' : 'diverge') : (vc !== 'no concluye' ? vc : vr !== 'no concluye' ? vr : pot ? out.pruebas.find((p) => p.nombre.startsWith('Comparación')).veredicto : 'no concluye');
    // Raabe solo decide cuando los demás criterios no lo hacen (no cambia ningún resultado anterior)
    const abs = abs0 === 'no concluye' && vrb !== 'no aplica' && vrb !== 'no concluye' ? vrb : abs0;
    // geométrica y criterios aplicados a |aₙ|: «diverge» de cociente/raíz con L>1 hace diverger la serie (aₙ no →0), el de comparación solo |aₙ|
    let veredicto, texto;
    const divAbsSolo = (vc === 'diverge' || vr === 'diverge') ? 'serie' : 'abs';
    if (abs === 'converge') { veredicto = 'converge'; out.absoluta = true; texto = 'Converge absolutamente (y por tanto converge).'; }
    else if (abs === 'diverge' && divAbsSolo === 'serie' && !geo) { veredicto = 'diverge'; out.absoluta = false; texto = 'Diverge.'; }
    else if (abs === 'diverge' && geo) { veredicto = 'diverge'; out.absoluta = false; texto = 'Diverge.'; }
    else if (abs === 'diverge') {
      if (leib) { veredicto = 'converge'; out.absoluta = false; texto = 'Converge condicionalmente: Σ|aₙ| diverge pero Σaₙ converge por Leibniz.'; }
      else if (positiva || mismoSigno) { veredicto = 'diverge'; out.absoluta = false; texto = 'Diverge.'; }
      else { veredicto = 'indeterminado'; texto = 'Σ|aₙ| diverge y no puedo decidir si Σaₙ converge condicionalmente.'; }
    } else if (leib) { veredicto = 'converge'; out.absoluta = null; texto = 'Converge por Leibniz (no he podido decidir si también converge absolutamente).'; }
    else { veredicto = 'indeterminado'; texto = 'Ningún criterio de los implementados decide: prueba a comparar con otra serie.'; }
    out.veredicto = veredicto; out.texto = texto;
    pasos.push({ t: 'Conclusión', html: `<b>${texto}</b>` });

    /* ---- Suma ---- */
    out.parciales = parciales(a, n0, 40);
    if (veredicto === 'converge') {
      const S = estimaSuma(a, n0, { geo, S: out.sumaExacta, alterna, pot, L: Lc, cola: decideInt && integ.cola && !(pot && pot.pura) ? integ.cola : null, sg: sgn });
      out.suma = S.v; out.sumaError = S.err;
      pasos.push({ t: 'Suma', html: geo ? `$S = ${f(S.v, 8)}$ (exacta, de la fórmula geométrica).` : `$S ≈ ${f(S.v, 6)}$ ${S.nota}` });
    }
    return out;
  }

  /* ---------- Criterio de la integral ---------- */
  // aₙ con la n cambiada por x (para integrarla); null si lleva factoriales
  const enX = (n) => (!n || typeof n !== 'object' ? n : n.t === 'x' ? { t: 'x' } : n.t === 'fn' && n.f === 'fact' ? null : Object.fromEntries(Object.entries(n).map(([k, v]) => [k, enX(v)])));
  const entera = (n) => !n || typeof n !== 'object' || Object.values(n).every((v) => v !== null && entera(v));
  // límite en +∞ por la estructura de la expresión: número, ±Infinity o null si es una indeterminación (∞ − ∞, 0·∞, ∞/∞…)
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
        if (n.f === 'arctg') return a === Infinity ? Math.PI / 2 : a === -Infinity ? -Math.PI / 2 : Math.atan(a);
        if (!isFinite(a)) return null;
        const v = E.valor({ ...n, a: { t: 'n', v: a } }, 0); return isFinite(v) ? v : null;
      }
    }
    return null;
  }
  // límite de una función cuando x → ∞ mirando sus valores en 10⁵, 10¹⁰, 10²⁰… Solo decide si está muy claro:
  // { L } si se estabiliza (las diferencias se reducen a menos del 60 % cada vez), { L: ±Infinity } si crece cada vez más, null si no se sabe
  function limEscalera(g) {
    // un valor no finito es un desbordamiento de la cuenta (∞ − ∞), no un límite: se usan solo los anteriores
    const todos = [5, 10, 20, 40, 80, 160].map((k) => g(10 ** k)), corte = todos.findIndex((y) => !isFinite(y)), v = corte < 0 ? todos : todos.slice(0, corte);
    if (v.length < 4) return null;
    const d = v.slice(1).map((y, i) => y - v[i]), u = v[v.length - 1], esc = Math.max(1, Math.abs(u)), n = d.length;
    if (d.slice(-2).every((q) => Math.abs(q) < 1e-10 * esc)) return { L: u };
    const r1 = Math.abs(d[n - 1] / d[n - 2]), r2 = Math.abs(d[n - 2] / d[n - 3]);
    if (r1 <= 0.6 && r2 <= 0.6) return { L: u + (d[n - 1] * r1) / (1 - r1) };
    if (r1 >= 1 && r2 >= 1 && d.every((q) => Math.sign(q) === Math.sign(d[0]))) return { L: Math.sign(d[0]) * Infinity };
    return null;
  }
  // ∫ g de p a q por Simpson con el cambio x = eᵘ (para llegar a x enormes)
  function simpsonLog(g, p, q, m = 4000) {
    const a = Math.log(p), b = Math.log(q), h = (b - a) / m, G = (u) => { const x = Math.exp(u); return g(x) * x; };
    let t = G(a) + G(b); for (let i = 1; i < m; i++) t += (i % 2 ? 4 : 2) * G(a + i * h);
    return (t * h) / 3;
  }
  function criterioIntegral(ast, a, n0, ns, sg) {
    const fx = enX(ast);
    if (!entera(fx) || !DV) return null;
    const g = (x) => sg * E.valor(fx, x);
    // desde qué m es positiva y decreciente (también entre los enteros)
    let m = n0;
    for (let k = n0; k < n0 + 300; k += 0.5) { if (g(k) === 0 && k > m + 2) break; if (!(g(k) > 0) || !(g(k + 0.5) <= g(k) * (1 + 1e-12))) m = Math.floor(k) + 1; }
    if (m > n0 + 100 || !ns.every((n) => g(n) >= 0 && g(n + 0.5) <= g(n) && g(n + 1) <= g(n + 0.5))) return null;
    const Tf = DV.T(fx), base = `$f(x) = ${Tf}$ es positiva y decreciente para $x ≥ ${m}$, así que la serie y la integral $∫_{${m}}^{∞} f(x) dx$ convergen o divergen a la vez.`;
    let F = null; try { const r = DV.prim(E.simp(fx), []); F = r && E.simp(r.F); if (F && !DV.igualNum(E.deriva(F), fx, 1e-6)) F = null; } catch (e) { F = null; }
    const Ff = F && ((x) => sg * E.valor(F, x));
    if (F && isFinite(Ff(m))) {
      const est = limInf(F), lim = est !== null ? { L: sg * est } : limEscalera(Ff), segura = est !== null, pr = `<br>Primitiva: $F(x) = ∫ f(x) dx = ${sg < 0 ? '−(' : ''}${DV.T(F)}${sg < 0 ? ')' : ''}$.`;
      if (!lim) return { v: 'no concluye', html: `${base}${pr}<br>No consigo decidir con seguridad si $F(b)$ tiene límite finito cuando $b → ∞$ (crece o se estabiliza muy despacio): míralo a mano.` };
      if (!isFinite(lim.L)) return { v: 'diverge', exacta: segura, html: `${base}${pr}<br>$∫_{${m}}^{∞} f(x) dx = lím_{b→∞} F(b) − F(${m}) = ∞$: la integral diverge y, por el criterio de la integral, <b>la serie diverge</b>.` };
      const I = lim.L - Ff(m), cola = (N) => lim.L - Ff(N);
      return { v: 'converge', exacta: segura, I, m, cola, html: `${base}${pr}<br>$∫_{${m}}^{∞} f(x) dx = lím_{b→∞} F(b) − F(${m}) = ${f(lim.L, 6)} − ${f(Ff(m), 6).replace(/^−(.*)$/, '(−$1)')} = ${f(I, 6)}$: la integral converge y, por el criterio de la integral, <b>la serie converge</b>.` };
    }
    // sin primitiva elemental: la integral se estima numéricamente y se avisa
    const cotas = [5, 10, 20, 40, 80, 160]; let acc = 0, ant = m; const tabla = cotas.map((k) => { acc += simpsonLog(g, ant, 10 ** k); ant = 10 ** k; return acc; });
    const lim = tabla.every(isFinite) ? limEscalera((x) => tabla[cotas.indexOf(Math.round(Math.log10(x)))]) : null, aviso = `<br>No encuentro una primitiva de $f$ con funciones elementales, así que la integral se <b>estima numéricamente</b> (hasta $x = 10^{5}$, $10^{10}$, $10^{20}$… con la regla de Simpson): es una estimación, no una demostración.`;
    if (!lim) return { v: 'no concluye', html: `${base}${aviso}<br>La estimación no deja claro si la integral converge.` };
    if (!isFinite(lim.L)) return { v: 'diverge', exacta: false, html: `${base}${aviso}<br>La integral crece sin parar ($≈ ${tabla.slice(0, 4).map((v) => f(v, 4)).join(' ; ')}$…): <b>la serie diverge</b>.` };
    return { v: 'converge', exacta: false, I: lim.L, m, html: `${base}${aviso}<br>$∫_{${m}}^{∞} f(x) dx ≈ ${f(lim.L, 5)}$ (se estabiliza): <b>la serie converge</b>.` };
  }

  function parciales(a, n0, k) { const s = []; let acc = 0; for (let i = 0; i < k; i++) { acc += a(n0 + i); s.push(acc); } return s; }

  // suma estimada: geométrica exacta; alternada con el promedio de dos parciales seguidas (Euler);
  // de cola potencial C/n^p con Richardson; si no, hasta que los términos sean despreciables
  function estimaSuma(a, n0, { geo, S, alterna, pot, L, cola, sg }) {
    if (geo && S !== undefined) return { v: S, err: 0, nota: '' };
    const suma = (N) => { let s = 0; for (let n = n0; n <= N; n++) s += a(n); return s; };
    // con el criterio de la integral el resto queda entre dos integrales: ∫ de N + 1 a ∞ ≤ R_N ≤ ∫ de N a ∞
    if (cola) { const N = 20000, c1 = cola(N + 1), c2 = cola(N); if (isFinite(c1) && isFinite(c2)) return { v: suma(N) + (sg * (c1 + c2)) / 2, err: Math.abs(c2 - c1) / 2 + 1e-12, nota: '(suma parcial hasta n = 20 000 más el resto, que el criterio de la integral encierra entre $∫_{N+1}^{∞} f$ y $∫_{N}^{∞} f$)' }; }
    if (alterna) {
      const N = 4000, s1 = suma(N), s2 = s1 + a(N + 1);
      return { v: (s1 + s2) / 2, err: Math.abs(a(N + 1)) / 2, nota: '(suma parcial hasta n = 4000 promediada con la siguiente; el error es menor que |aₙ₊₁|)' };
    }
    if (pot && pot.pura && pot.p > 1) {
      const N = 20000, s1 = suma(N), tail = pot.C * (N ** (1 - pot.p) / (pot.p - 1) - N ** -pot.p / 2);
      return { v: s1 + tail, err: Math.abs(tail) * 1e-3 + 1e-6, nota: '(suma parcial hasta n = 20 000 más la cola calculada con la integral de C/nᵖ)' };
    }
    if (pot && pot.p > 1.02 && pot.v === 'converge') {
      const N = 20000, s1 = suma(N), s2 = suma(2 * N), q = 2 ** (pot.p - 1);
      return { v: s2 + (s2 - s1) / (q - 1), err: Math.abs(s2 - s1) / (q - 1) * 0.1, nota: '(sumas parciales hasta n = 20 000 y 40 000 con extrapolación de Richardson)' };
    }
    let s = 0, n = n0;
    for (; n < n0 + 5000; n++) { const t = a(n); s += t; if (n > n0 + 20 && Math.abs(t) < 1e-17 * Math.max(1, Math.abs(s))) break; }
    return { v: s, err: Math.abs(a(n)), nota: `(suma de los términos hasta n = ${n}, cuando ya no aportan nada)` };
  }

  const ejemplos = [
    { clave: 'geometrica', nombre: 'Geométrica: Σ 1/2ⁿ', sc: { an: '1/2^n', n0: '1' } },
    { clave: 'armonica', nombre: 'Armónica: Σ 1/n', sc: { an: '1/n', n0: '1' } },
    { clave: 'basilea', nombre: 'Serie p: Σ 1/n²', sc: { an: '1/n^2', n0: '1' } },
    { clave: 'alterna', nombre: 'Armónica alternada: Σ (−1)ⁿ/n', sc: { an: '(-1)^n/n', n0: '1' } },
    { clave: 'cociente', nombre: 'Cociente: Σ 2ⁿ/n!', sc: { an: '2^n/n!', n0: '0' } },
    { clave: 'necesaria', nombre: 'No cumple lím aₙ = 0: Σ n/(2n + 1)', sc: { an: 'n/(2n+1)', n0: '1' } },
    { clave: 'factorial-potencia', nombre: 'Σ n!/nⁿ', sc: { an: 'n!/n^n', n0: '1' } },
    { clave: 'alterna-abs', nombre: 'Absolutamente convergente: Σ (−1)ⁿ/n²', sc: { an: '(-1)^n/n^2', n0: '1' } },
    { clave: 'integral-diverge', nombre: 'Criterio de la integral: Σ 1/(n ln n) diverge', sc: { an: '1/(n ln(n))', n0: '2' } },
    { clave: 'integral-converge', nombre: 'Criterio de la integral: Σ 1/(n ln² n) converge', sc: { an: '1/(n ln(n)^2)', n0: '2' } },
    { clave: 'integral-exp', nombre: 'Criterio de la integral: Σ n·e^(−n²)', sc: { an: 'n e^(-n^2)', n0: '1' } },
  ];

  return { resolver, ejemplos, f, fh };
})();
if (typeof module !== 'undefined') module.exports = Series;
