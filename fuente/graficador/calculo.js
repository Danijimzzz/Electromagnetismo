/* =====================================================================
   Graficador de funciones (sin DOM): hasta tres funciones f, g y h de x
   en una ventana [x mín, x máx] × [y mín, y máx] (la de y, automática si
   no se da), con el estudio de f (dominio, simetría, cortes, asíntotas,
   extremos e inflexión, de Derivadas.estudio), los cortes entre las curvas
   en la ventana y una tabla de valores. Lee las expresiones con Expresion
   (matematicas/expresion.js); formato y lectura de campos en
   calculadora.js; interfaz en graficador/app.js.
   Funciones a trozos: si(x<0, 0, x), también anidado si(x<0, -1, si(x<2, x, 2)),
   con condiciones x < a, x <= a, a < x < b o x = a unidas con «y»; cada tramo
   sale con su color, los extremos abiertos o cerrados y el estudio de los
   puntos de cambio (continua, evitable, salto finito o infinito).
   ===================================================================== */
const Graficador = (() => {
  const E = typeof Expresion !== 'undefined' ? Expresion : require('../matematicas/expresion.js');
  const DV = typeof Derivadas !== 'undefined' ? Derivadas : require('../derivadas/calculo.js');
  const K = typeof Calculadora !== 'undefined' ? Calculadora : require('../calculadora.js');
  const { f, vacio } = K, nt = E.numTxt;
  // límites de la ventana: números o expresiones sin x (2pi, -pi/2, e)
  const lee = (sc, k, nom, def) => {
    if (vacio(sc[k])) { if (def !== undefined) return def; throw new Error(`Falta ${nom}`); }
    const v = E.valor(E.lee(sc[k], nom, []), 0);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} tiene que ser un número`);
    return v;
  };
  const NOMBRES = ['f', 'g', 'h'];
  // el estudio de f no depende de la ventana: se guarda el último para no rehacerlo al mover la gráfica
  let ultimo = { f: null, est: null };
  const estudio = (src) => { if (ultimo.f !== src) ultimo = { f: src, est: DV.estudio({ f: src }) }; return ultimo.est; };

  // y automática: entre los percentiles 3 y 97 de los valores, para que una asíntota no lo aplaste todo
  function rangoY(fun, x0, x1) {
    const ys = [];
    for (const q of fun) for (let i = 0; i <= 400; i++) { const y = q.ev(x0 + ((x1 - x0) * i) / 400); if (isFinite(y)) ys.push(y); }
    if (!ys.length) return [-10, 10];
    ys.sort((a, b) => a - b);
    let a = ys[Math.floor(0.03 * (ys.length - 1))], b = ys[Math.ceil(0.97 * (ys.length - 1))];
    if (b - a < 1e-9) { a -= 1; b += 1; }
    const m = 0.12 * (b - a);
    a -= m; b += m;
    // el eje x a la vista si queda cerca
    if (a > 0 && a < 0.3 * (b - a)) a = -0.05 * (b - a);
    if (b < 0 && -b < 0.3 * (b - a)) b = 0.05 * (b - a);
    return [a, b];
  }


  /* ---------- Funciones a trozos (GR-2) ---------- */
  const COLORES = ['--serie-1', '--serie-2', '--serie-3', '--accent'];
  const INF = Infinity, TODO = () => ({ lo: -INF, loI: false, hi: INF, hiI: false });
  // partes de si(cond, a, b): la coma separa si hay dos (o con «;»); en otro caso, las que no están entre dos cifras (0,5)
  function argumentos(s) {
    const cs = []; let d = 0;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if ((c === ',' || c === ';') && d === 0) cs.push(i); }
    let sep = cs;
    if (cs.some((i) => s[i] === ';')) sep = cs.filter((i) => s[i] === ';');
    else if (cs.length !== 2) sep = cs.filter((i) => !(/\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '')));
    const out = []; let ini = 0;
    for (const i of sep) { out.push(s.slice(ini, i)); ini = i + 1; }
    out.push(s.slice(ini));
    return out;
  }
  const cierre = (s, ab) => { let d = 0; for (let i = ab; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return i; } return -1; };
  // un solo intervalo por cláusula: x < 3, 0 <= x < 2, x = 1
  function clausula(c) {
    const m = /^(.*?)(<=|>=|<|>|==|=)(.*?)(?:(<=|>=|<|>)(.*))?$/.exec(c.replace(/≤/g, '<=').replace(/≥/g, '>=').trim());
    if (!m || !m[1].trim() || !m[3].trim()) throw new Error(`La condición «${c.trim()}» no se entiende: escribe por ejemplo x < 0, x >= 2 o 0 < x < 1`);
    const num = (t) => { try { const v = E.valor(E.lee(t, 'La condición', []), 0); if (!isFinite(v)) throw 0; return v; } catch (e) { throw new Error(`La condición «${c.trim()}» tiene que comparar x con un número (en «${t.trim()}» hay otra cosa)`); } };
    const esX = (t) => /^x$/i.test(t.trim());
    const I = TODO();
    const lado = (a, op, b) => {
      // a op b con x en uno de los lados
      if (esX(a)) { const v = num(b); if (op === '<' || op === '<=') { I.hi = Math.min(I.hi, v); I.hiI = op === '<='; } else if (op === '>' || op === '>=') { I.lo = Math.max(I.lo, v); I.loI = op === '>='; } else { I.lo = v; I.hi = v; I.loI = I.hiI = true; } }
      else if (esX(b)) lado(b, { '<': '>', '<=': '>=', '>': '<', '>=': '<=', '=': '=', '==': '==' }[op], a);
      else throw new Error(`La condición «${c.trim()}» tiene que llevar la x sola a un lado`);
    };
    if (m[4]) { lado(m[1], m[2], m[3]); lado(m[3], m[4], m[5]); } else lado(m[1], m[2], m[3]);
    return I;
  }
  const inter = (a, b) => {
    const lo = a.lo > b.lo || (a.lo === b.lo && !a.loI) ? a : b, hi = a.hi < b.hi || (a.hi === b.hi && !a.hiI) ? a : b;
    const r = { lo: lo.lo, loI: lo.lo === a.lo && lo.lo === b.lo ? a.loI && b.loI : lo.loI, hi: hi.hi, hiI: hi.hi === a.hi && hi.hi === b.hi ? a.hiI && b.hiI : hi.hiI };
    return r.lo < r.hi || (r.lo === r.hi && r.loI && r.hiI) ? r : null;
  };
  // una lista de intervalos sin el intervalo I
  const resta = (L, I) => L.flatMap((a) => {
    if (!inter(a, I)) return [a];
    const out = [];
    if (I.lo > a.lo || (I.lo === a.lo && !I.loI && a.loI)) out.push({ lo: a.lo, loI: a.loI, hi: I.lo, hiI: !I.loI });
    if (I.hi < a.hi || (I.hi === a.hi && !I.hiI && a.hiI)) out.push({ lo: I.hi, loI: !I.hiI, hi: a.hi, hiI: a.hiI });
    return out.filter((q) => q.lo < q.hi || (q.lo === q.hi && q.loI && q.hiI));
  });
  const dentroDe = (I, x) => (x > I.lo || (x === I.lo && I.loI)) && (x < I.hi || (x === I.hi && I.hiI));
  const condTxt = (L) => L.map((I) => (I.lo === I.hi ? `x = ${f(I.lo)}` : I.lo === -INF && I.hi === INF ? 'para todo x' : I.lo === -INF ? `x ${I.hiI ? '≤' : '<'} ${f(I.hi)}` : I.hi === INF ? `x ${I.loI ? '≥' : '>'} ${f(I.lo)}` : `${f(I.lo)} ${I.loI ? '≤' : '<'} x ${I.hiI ? '≤' : '<'} ${f(I.hi)}`)).join(' o ');
  // si el texto es toda la función si(...): la lista de tramos; si no, null
  function trozosDe(src) {
    const t = String(src ?? '').trim();
    if (!/^(si|if)\s*\(/i.test(t)) { if (/(^|[^a-zA-Z])(si|if)\s*\(/i.test(t)) throw new Error('Una función a trozos tiene que ser toda la función: escribe si(x<0, a, b) con las expresiones dentro, sin nada más fuera'); return null; }
    const tramos = []; let resto = t, rem = [TODO()];
    for (let guarda = 0; guarda < 12; guarda++) {
      const ab = resto.indexOf('('), ce = cierre(resto, ab);
      if (ce !== resto.length - 1) throw new Error('Una función a trozos tiene que ser toda la función: escribe si(x<0, a, b) con las expresiones dentro, sin nada más fuera');
      const ps = argumentos(resto.slice(ab + 1, ce));
      if (ps.length !== 3) throw new Error('si(condición, a, b) lleva tres partes: la condición, la expresión si se cumple y la expresión si no (si usas coma decimal, separa las partes con «;»)');
      if (/\b(o|or)\b|\|\|/.test(ps[0])) throw new Error('La condición con «o» no está: escribe dos tramos con si(…, …, si(…, …, …))');
      const cl = ps[0].split(/\s+(?:y|and)\s+|&&/i).map(clausula);
      const I = cl.reduce((a, b) => (a && inter(a, b)) || null);
      if (!I) throw new Error(`La condición «${ps[0].trim()}» no se cumple nunca`);
      tramos.push({ src: ps[1].trim(), cond: I, ef: rem.map((a) => inter(a, I)).filter(Boolean) });
      rem = resta(rem, I);
      resto = ps[2].trim();
      if (!/^(si|if)\s*\(/i.test(resto)) { tramos.push({ src: resto, cond: null, ef: rem }); break; }
    }
    for (const q of tramos) { q.ast = E.simp(E.lee(q.src, 'Un tramo', ['x'])); q.ev = (x) => E.valor(q.ast, x); q.txt = E.texto(q.ast); q.condTxt = condTxt(q.ef); }
    const buscar = (x) => tramos.find((q) => q.ef.some((I) => dentroDe(I, x)));
    const ev = (x) => { const q = buscar(x); return q ? q.ev(x) : NaN; };
    // los puntos donde cambia de tramo, y qué pasa en cada uno
    const bps = [...new Set(tramos.flatMap((q) => q.ef.flatMap((I) => [I.lo, I.hi]).filter(isFinite)))].sort((a, b) => a - b);
    const cont = bps.map((c) => {
      const h = 1e-7 * Math.max(1, Math.abs(c)), lim = (v) => { const r = Math.round(v * 1e4) / 1e4; return Math.abs(v - r) < 1e-5 ? r : v; }, L = lim(ev(c - h)), R = lim(ev(c + h)), V = ev(c), cerca = (a, b) => Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b));
      let tipo, txt;
      if (isFinite(L) && isFinite(R) && cerca(L, R)) {
        if (isFinite(V) && cerca(V, L)) { tipo = 'continua'; txt = `continua: los dos lados y el valor valen ${f(L)}`; }
        else { tipo = 'evitable'; txt = `discontinuidad evitable: el límite es ${f(L)} pero ${isFinite(V) ? `f vale ${f(V)}` : 'f no está definida'}`; }
      } else if (isFinite(L) && isFinite(R)) { tipo = 'salto'; txt = `salto finito: por la izquierda tiende a ${f(L)} y por la derecha a ${f(R)} (salto ${f(R - L)})${isFinite(V) ? `; f(${f(c)}) = ${f(V)}` : ''}`; }
      else { tipo = 'infinito'; txt = `discontinuidad no finita: ${isFinite(L) ? '' : 'por la izquierda no existe o crece sin límite'}${!isFinite(L) && !isFinite(R) ? ' y ' : ''}${isFinite(R) ? '' : 'por la derecha no existe o crece sin límite'}`; }
      return { x: c, L, R, V, tipo, txt };
    });
    return { tramos, ev, bps, cont };
  }
  // estudio numérico de una función a trozos dentro de la ventana: cortes con los ejes y extremos de cada tramo
  function estudioTrozos(tr, x0, x1) {
    const cortesX = [], extremos = [], ceros = [];
    for (const q of tr.tramos) for (const I of q.ef) {
      const a = Math.max(I.lo, x0), b = Math.min(I.hi, x1);
      if (!(b > a)) continue;
      const e = 1e-9 * (b - a);
      // un tramo que vale 0 en todo el intervalo no tiene «raíces»: se anota el intervalo
      if (Array.from({ length: 21 }, (_, i) => q.ev(a + ((b - a) * i) / 20)).every((v) => Math.abs(v) < 1e-12)) { ceros.push(`${f(a)} ≤ x ≤ ${f(b)}`); continue; }
      for (const x of DV.raicesNum(q.ev, a + e, b - e, 2000)) if (!cortesX.some((c) => Math.abs(c - x) < 1e-6)) cortesX.push(x);
      for (const bp of [I.lo, I.hi]) if (isFinite(bp) && bp >= x0 && bp <= x1 && Math.abs(tr.ev(bp)) < 1e-12 && !cortesX.some((c) => Math.abs(c - bp) < 1e-6)) cortesX.push(bp);
      const N = 800, xs = Array.from({ length: N + 1 }, (_, i) => a + ((b - a) * i) / N), ys = xs.map(q.ev);
      for (let i = 1; i < N; i++) {
        if (!isFinite(ys[i - 1]) || !isFinite(ys[i]) || !isFinite(ys[i + 1])) continue;
        const mx = ys[i] > ys[i - 1] && ys[i] >= ys[i + 1], mn = ys[i] < ys[i - 1] && ys[i] <= ys[i + 1];
        if (!mx && !mn) continue;
        // se afina con una búsqueda ternaria en el hueco
        let lo = xs[i - 1], hi = xs[i + 1];
        for (let k = 0; k < 60; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if ((q.ev(m1) < q.ev(m2)) === mx) lo = m1; else hi = m2; }
        const x = (lo + hi) / 2;
        if (!extremos.some((o) => Math.abs(o.x - x) < 1e-6)) extremos.push({ x, y: q.ev(x), tipo: mx ? 'máximo' : 'mínimo' });
      }
    }
    cortesX.sort((a, b) => a - b); extremos.sort((a, b) => a.x - b.x);
    const y0 = tr.ev(0), grid = Array.from({ length: 401 }, (_, i) => tr.ev(x0 + ((x1 - x0) * i) / 400));
    const dom = grid.every(isFinite) ? 'ℝ' : 'ℝ salvo donde algún tramo no existe';
    const lista = tr.tramos.map((q) => `$f(x) = ${q.txt}$ &nbsp;si $${q.condTxt}$`).join('<br>');
    const pasos = [
      { t: 'Función a trozos', html: `${lista}<br>Se evalúa el primer tramo cuya condición se cumple. En la gráfica cada tramo lleva su color, con el punto lleno donde el tramo incluye el extremo y vacío donde no.` },
      { t: 'Puntos de cambio de f', html: tr.cont.length ? tr.cont.map((c) => `$x = ${f(c.x)}$: ${c.txt}`).join('<br>') : 'No hay ningún punto de cambio: la condición abarca todo el eje.' },
      { t: 'Cortes y extremos de f', html: `Se buscan numéricamente dentro de la ventana, tramo a tramo${ceros.length ? `; f vale 0 en todo ${ceros.join(' y en todo ')}` : ''}. Las asíntotas y la inflexión no se estudian en una función a trozos.` },
    ];
    return { modo: 'trozos', trozos: true, dom, cortesX, y0: isFinite(y0) ? y0 : null, asV: [], asH: [], asO: [], asTxt: [], extremos, infl: [], ceros, pasos: [{ t: 'Función' }, ...pasos], txt: dom };
  }

  function resolver(sc) {
    const fun = [];
    for (const k of NOMBRES) if (!vacio(sc[k])) {
      const tr = trozosDe(sc[k]);
      if (tr) { tr.tramos.forEach((q, i) => { q.color = COLORES[(i + NOMBRES.indexOf(k)) % COLORES.length]; }); fun.push({ k, trozos: tr, ev: tr.ev, txt: tr.tramos.map((q) => `${q.txt} si ${q.condTxt}`).join('; ') }); continue; }
      const ast = E.simp(E.lee(sc[k], `${k}(x)`, ['x'])); fun.push({ k, ast, ev: (x) => E.valor(ast, x), txt: E.texto(ast) });
    }
    if (!fun.length || fun[0].k !== 'f') throw new Error('Escribe al menos f(x)');
    const x0 = lee(sc, 'xmin', 'x mínimo', -10), x1 = lee(sc, 'xmax', 'x máximo', 10);
    if (!(x1 > x0)) throw new Error('El x máximo tiene que ser mayor que el x mínimo');
    const conY = !vacio(sc.ymin) || !vacio(sc.ymax);
    let y = null;
    if (conY) {
      if (vacio(sc.ymin) || vacio(sc.ymax)) throw new Error('Escribe los dos límites de y, o deja los dos vacíos para que se ajusten solos');
      y = [lee(sc, 'ymin', 'y mínimo'), lee(sc, 'ymax', 'y máximo')];
      if (!(y[1] > y[0])) throw new Error('El y máximo tiene que ser mayor que el y mínimo');
    } else y = rangoY(fun, x0, x1);
    const est = fun[0].trozos ? estudioTrozos(fun[0].trozos, x0, x1) : estudio(sc.f);
    const pasos = [];
    pasos.push({ t: 'Funciones', html: fun.map((q) => (q.trozos ? `$${q.k}(x)$ a trozos (ver más abajo)` : `$${q.k}(x) = ${q.txt}$`)).join('<br>') + `<br>Ventana: $x ∈ [${f(x0)}, ${f(x1)}]$, $y ∈ [${f(y[0])}, ${f(y[1])}]$${conY ? '' : ' (automática)'}.` });
    // el estudio de f, con su título
    // (el estudio busca entre −10 y 10; el resumen solo enseña lo que cae en la ventana)
    for (const p of est.pasos.slice(1)) pasos.push({ t: est.trozos ? p.t : `${p.t} de f`, html: p.html });
    // g y h a trozos: sus puntos de cambio
    for (const q of fun.slice(1)) if (q.trozos) pasos.push({ t: `Puntos de cambio de ${q.k}`, html: `${q.trozos.tramos.map((t) => `$${q.k}(x) = ${t.txt}$ &nbsp;si $${t.condTxt}$`).join('<br>')}<br>${q.trozos.cont.map((c) => `$x = ${f(c.x)}$: ${c.txt}`).join('<br>') || 'Sin puntos de cambio.'}` });
    // cortes entre cada par de curvas dentro de la ventana
    const cortes = [];
    for (let i = 0; i < fun.length; i++) for (let j = i + 1; j < fun.length; j++) {
      const a = fun[i], b = fun[j], xs = DV.raicesNum((x) => a.ev(x) - b.ev(x), x0, x1, 3000);
      for (const x of xs) cortes.push({ a: a.k, b: b.k, x, y: a.ev(x) });
    }
    if (fun.length > 1) {
      const pares = [];
      for (let i = 0; i < fun.length; i++) for (let j = i + 1; j < fun.length; j++) {
        const a = fun[i].k, b = fun[j].k, cs = cortes.filter((q) => q.a === a && q.b === b);
        pares.push(`$${a}(x) = ${b}(x)$: ${cs.length ? cs.map((q) => `$(${nt(q.x)}, ${nt(q.y)})$`).join(', ') : 'no se cortan en la ventana'}`);
      }
      pasos.push({ t: 'Cortes entre las curvas', html: `Se resuelve $${fun[0].k}(x) − ${fun[1].k}(x) = 0$ (y lo mismo con cada par) buscando cambios de signo entre $x = ${f(x0)}$ y $x = ${f(x1)}$:<br>${pares.join('<br>')}` });
    }
    // tabla de valores: 11 puntos repartidos en la ventana
    const tabla = Array.from({ length: 11 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 10; return { x, v: fun.map((q) => q.ev(x)) }; });
    return { fun, est, cortes, x: [x0, x1], y, autoY: !conY, tabla, pasos };
  }

  const ejemplos = [
    { clave: 'a-trozos', nombre: 'A trozos: x² si x < 1 y 3 − x si no', sc: { f: 'si(x<1, x^2, 3-x)', g: '', h: '', xmin: '-3', xmax: '4', ymin: '', ymax: '' } },
    { clave: 'escalonada', nombre: 'Con saltos: −1, x y 2 en tres tramos', sc: { f: 'si(x<0, -1, si(x<=2, x, 2))', g: 'abs(x)', h: '', xmin: '-3', xmax: '4', ymin: '', ymax: '' } },
    { clave: 'racional', nombre: 'Racional con asíntota oblicua', sc: { f: '(x^2 + 1)/(x - 1)', g: '', h: '', xmin: '-6', xmax: '8', ymin: '', ymax: '' } },
    { clave: 'parabola-recta', nombre: 'Parábola y recta: dónde se cortan', sc: { f: 'x^2 - 4', g: '2x - 1', h: '', xmin: '-5', xmax: '5', ymin: '', ymax: '' } },
    { clave: 'cubica', nombre: 'Cúbica x³ − 3x', sc: { f: 'x^3 - 3x', g: '', h: '', xmin: '-3', xmax: '3', ymin: '', ymax: '' } },
    { clave: 'campana', nombre: 'Campana de Gauss e^(−x²)', sc: { f: 'e^(-x^2)', g: '', h: '', xmin: '-4', xmax: '4', ymin: '-0.2', ymax: '1.2' } },
    { clave: 'trig', nombre: 'sen x, cos x y sen x + cos x', sc: { f: 'sen(x)', g: 'cos(x)', h: 'sen(x) + cos(x)', xmin: '-pi', xmax: '2pi', ymin: '-2', ymax: '2' } },
    { clave: 'logaritmo', nombre: 'ln x / x', sc: { f: 'ln(x)/x', g: '', h: '', xmin: '0', xmax: '10', ymin: '-2', ymax: '1' } },
    { clave: 'exp-ln', nombre: 'eˣ, ln x y la recta y = x', sc: { f: 'e^x', g: 'ln(x)', h: 'x', xmin: '-4', xmax: '5', ymin: '-4', ymax: '5' } },
  ];

  return { resolver, ejemplos, NOMBRES, trozosDe };
})();
if (typeof module !== 'undefined') module.exports = Graficador;
