/* =====================================================================
   Matrices con dos letras (sin DOM): polinomios en dos variables X, Y con
   coeficientes de Algebra (p[i][j] = coeficiente de X^i·Y^j), lectura de
   «a·b − 1», «2a + b^2», determinante, división exacta y factorización
   sencilla: factores solo en X, solo en Y, lineales X = αY + β y el resto.
   Lo usan Sistemas (discusión con dos parámetros) y Matrices (valores propios
   con un parámetro: X = λ, Y = k). Los polinomios de una letra son los de
   Parametro (coeficientes de menor a mayor grado).
   ===================================================================== */
const Parametro2 = (() => {
  const A = Algebra, { c0, c1, suma, resta, mul, div, neg, esCero, esUno } = A;
  const P1 = typeof Parametro !== 'undefined' ? Parametro : typeof require !== 'undefined' ? require('./parametro.js') : null;

  /* ---------- Polinomios en dos letras ---------- */
  const ancho = (f) => { let k = f.length; while (k > 1 && esCero(f[k - 1])) k--; return k; };
  function norm(p) {
    let n = p.length;
    while (n > 1 && p[n - 1].every(esCero)) n--;
    const q = p.slice(0, n), m = Math.max(1, ...q.map(ancho));
    return q.map((f) => Array.from({ length: m }, (_, j) => f[j] || c0));
  }
  const cte = (c) => [[c]];
  const nulo = (p) => p.every((f) => f.every(esCero));
  const gradoX = (p) => (nulo(p) ? -Infinity : norm(p).length - 1);
  const gradoY = (p) => (nulo(p) ? -Infinity : norm(p)[0].length - 1);
  const constante = (p) => gradoX(p) <= 0 && gradoY(p) <= 0;
  const psuma = (p, q) => norm(Array.from({ length: Math.max(p.length, q.length) }, (_, i) => Array.from({ length: Math.max(p[0].length, q[0].length) }, (_, j) => suma((p[i] || [])[j] || c0, (q[i] || [])[j] || c0))));
  const pneg = (p) => p.map((f) => f.map(neg));
  const presta = (p, q) => psuma(p, pneg(q));
  function pmul(p, q) {
    const r = Array.from({ length: p.length + q.length - 1 }, () => Array(p[0].length + q[0].length - 1).fill(c0));
    p.forEach((f, i) => f.forEach((a, j) => { if (!esCero(a)) q.forEach((g, k) => g.forEach((b, l) => { r[i + k][j + l] = suma(r[i + k][j + l], mul(a, b)); })); }));
    return norm(r);
  }
  const ppot = (p, n) => { let r = cte(c1); for (let i = 0; i < n; i++) r = pmul(r, p); return r; };
  const traspone = (p) => norm(p[0].map((_, j) => p.map((f) => f[j])));
  const X = [[c0], [c1]], Y = [[c0, c1]];
  // de un polinomio en una letra (Parametro) a uno en X (variable 1) o en Y
  const deX = (u) => norm(u.map((a) => [a]));
  const deY = (u) => norm([u]);
  const filaY = (p, i) => P1.limpia(p[i] || [c0]);
  const colX = (p, j) => P1.limpia(p.map((f) => f[j] || c0));

  // sustituye X por un polinomio en Y (resultado: polinomio en Y) o Y por uno en X (resultado: polinomio en X)
  function sustX(p, q) {
    let s = P1.cte(c0), pot = P1.cte(c1);
    for (let i = 0; i < p.length; i++) { s = P1.psuma(s, P1.pmul(filaY(p, i), pot)); pot = P1.pmul(pot, q); }
    return P1.limpia(s);
  }
  const sustY = (p, q) => sustX(traspone(p), q);

  /* ---------- Lectura ---------- */
  function lee(texto, lx, ly) {
    const orig = String(texto ?? '').trim();
    const s = orig.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[·×]/g, '*');
    if (!s) throw new Error('casilla vacía: escribe un número o una expresión con las letras');
    let p = 0;
    const mal = () => new Error(`«${orig}» no se entiende: escribe por ejemplo 3, −1/2, 2${lx} − ${ly}, ${lx}${ly} o ${lx}^2`);
    const ve = () => s[p];
    const empieza = (c) => c !== undefined && (/[\d.,(i]/.test(c) || c === lx || c === ly);
    function expr() { let v = term(); while (ve() === '+' || ve() === '-') { const o = s[p++], t = term(); v = o === '+' ? psuma(v, t) : presta(v, t); } return v; }
    function term() {
      let v = un();
      for (;;) {
        const c = ve();
        if (c === '*') { p++; v = pmul(v, un()); }
        else if (c === '/') { p++; const t = un(); if (!constante(t) || nulo(t)) throw mal(); v = v.map((f) => f.map((a) => div(a, t[0][0]))); }
        else if (empieza(c)) v = pmul(v, pot());
        else return v;
      }
    }
    function un() { if (ve() === '-') { p++; return pneg(un()); } if (ve() === '+') { p++; return un(); } return pot(); }
    function pot() {
      const b = at();
      if (ve() !== '^') return b;
      p++;
      const m = /^\(?(\d+)\)?/.exec(s.slice(p));
      if (!m || +m[1] > 12) throw mal();
      p += m[0].length;
      return ppot(b, +m[1]);
    }
    function at() {
      const c = ve();
      if (c === '(') { p++; const v = expr(); if (s[p++] !== ')') throw mal(); return v; }
      if (c === lx) { p++; return X; }
      if (c === ly) { p++; return Y; }
      if (c === 'i' || c === 'j') { p++; return cte(A.cI); }
      const m = /^(\d+(?:[.,]\d*)?|[.,]\d+)/.exec(s.slice(p));
      if (!m) throw mal();
      p += m[0].length;
      return cte(A.leer(m[0]));
    }
    let v;
    try { v = expr(); } catch (e) { throw mal(); }
    if (p < s.length) throw mal();
    return v;
  }
  const leeMatriz = (filas, lx, ly) => filas.map((f, i) => f.map((v, j) => { try { return lee(v, lx, ly); } catch (e) { throw new Error(`Fila ${i + 1}, columna ${j + 1}: ${e.message}`); } }));

  // las letras (como mucho dos) que aparecen en las casillas
  function letrasDe(celdas) {
    const vistas = [];
    for (const c of celdas) for (const ch of String(c ?? '').replace(/sqrt|√/g, '')) if (/[a-dfghk-zα-ωA-HJ-Z]/.test(ch) && !vistas.includes(ch)) vistas.push(ch);
    if (vistas.length > 2) throw new Error(`Como mucho puede haber dos parámetros, y aparecen ${vistas.join(', ')}`);
    return vistas;
  }

  /* ---------- Determinante y menores ---------- */
  function det(M) {
    const n = M.length, memo = new Map();
    const d = (fila, usadas) => {
      if (fila === n) return cte(c1);
      const k = fila * 64 + usadas;
      if (memo.has(k)) return memo.get(k);
      let s = cte(c0), signo = 1;
      for (let j = 0; j < n; j++) {
        if (usadas & (1 << j)) continue;
        if (!nulo(M[fila][j])) { const t = pmul(M[fila][j], d(fila + 1, usadas | (1 << j))); s = signo > 0 ? psuma(s, t) : presta(s, t); }
        signo = -signo;
      }
      memo.set(k, s);
      return s;
    };
    return d(0, 0);
  }
  // la matriz con la columna j cambiada por la columna c
  const cambiaColumna = (M, j, c) => M.map((f, i) => f.map((x, k) => (k === j ? c[i] : x)));
  // la matriz de polinomios en una letra al fijar la otra: letra 'X' → valor (polinomio en Y), o 'Y' → valor (polinomio en X)
  const fijaX = (M, q) => M.map((f) => f.map((p) => sustX(p, q)));
  const fijaY = (M, q) => M.map((f) => f.map((p) => sustY(p, q)));

  /* ---------- División exacta ---------- */
  // p entre un divisor mónico en X (divisor[i][j], con coeficiente principal en X constante 1): [cociente, resto]
  function divX(p, d) {
    d = norm(d);
    const dg = d.length - 1;
    if (dg < 1 || !constante([d[dg]]) || !esUno(d[dg][0])) return null;
    let r = norm(p);
    if (r.length - 1 < dg) return [cte(c0), r];
    const q = Array.from({ length: r.length - dg }, () => [c0]);
    for (let g = r.length - 1; g >= dg; g--) {
      const lc = P1.limpia(r[g] || [c0]);
      if (P1.nulo(lc)) continue;
      q[g - dg] = lc;
      // r −= lc · X^(g−dg) · d
      for (let i = 0; i <= dg; i++) {
        const t = P1.pmul(lc, P1.limpia(d[i]));
        r[g - dg + i] = P1.presta(P1.limpia(r[g - dg + i] || [c0]), t);
      }
    }
    return [norm(q), norm(r.map((f) => f.map((a) => a)))];
  }
  // p entre un divisor mónico en Y
  const divY = (p, d) => { const r = divX(traspone(p), traspone(d)); return r && [traspone(r[0]), traspone(r[1])]; };
  // ¿es divisible? devuelve el cociente o null
  const entre = (p, f) => {
    const r = f.eje === 'x' ? divX(p, f.p) : f.eje === 'y' ? divY(p, f.p) : divX(p, f.p);
    return r && nulo(r[1]) ? r[0] : null;
  };

  /* ---------- Factorización sencilla ---------- */
  // factores: { eje: 'x'|'y'|'lin'|'resto', p: polinomio de dos letras (mónico en su variable) }
  //   'x': h(X) (los dos extremos de la letra X); 'y': g(Y); 'lin': X − (αY + β); 'resto': lo que no se ha podido partir
  function factoriza(p0) {
    let p = norm(p0), k = c1;
    const fs = [];
    if (nulo(p)) return { k: c0, fs };
    // contenido: el mcd de los coeficientes de cada potencia de X (polinomios en Y), y viceversa
    const mcdDe = (polis) => polis.reduce((g, q) => (g ? P1.mcd(g, q) : P1.monico(q)), null);
    for (const eje of ['y', 'x']) {
      const polis = eje === 'y' ? p.map((_, i) => filaY(p, i)) : p[0].map((_, j) => colX(p, j));
      const g = mcdDe(polis.filter((q) => !P1.nulo(q)));
      if (g && P1.grado(g) >= 1) {
        const dg = eje === 'y' ? deY(g) : deX(g), r = eje === 'y' ? divY(p, dg) : divX(p, dg);
        if (r && nulo(r[1])) { fs.push({ eje, p: dg, u: g }); p = r[0]; }
      }
    }
    // factores X − (αY + β): se buscan las raíces racionales en X para Y = 0 y Y = 1
    for (let vuelta = 0; vuelta < 6 && gradoX(p) >= 1; vuelta++) {
      const raiz = (t) => { const q = sustY(p, P1.cte(A.ent(t))); return P1.nulo(q) ? [] : A.raices(q.slice().reverse()).exactas.filter((r) => A.esReal(r.valor)).map((r) => r.valor); };
      const R0 = raiz(0), R1 = raiz(1);
      let hallado = false;
      for (const r0 of R0) for (const r1 of R1) {
        // divisor X − (αY + β), con β = r0 y α = r1 − r0: fila 0 = −β − αY, fila 1 = 1
        const al = resta(r1, r0), d = norm([[neg(r0), neg(al)], [c1, c0]]), r = divX(p, d);
        if (r && nulo(r[1])) { fs.push({ eje: 'lin', p: d, al, be: r0 }); p = r[0]; hallado = true; break; }
      }
      if (!hallado) break;
    }
    if (!constante(p)) fs.push({ eje: 'resto', p });
    else k = p[0][0];
    return { k, fs };
  }

  /* ---------- Escritura ---------- */
  const mono = (i, j, lx, ly) => (i ? lx + (i > 1 ? `<sup>${i}</sup>` : '') : '') + (j ? ly + (j > 1 ? `<sup>${j}</sup>` : '') : '');
  function html(p, lx, ly) {
    p = norm(p);
    let s = '';
    for (let tot = p.length + p[0].length; tot >= 0; tot--) for (let i = p.length - 1; i >= 0; i--) {
      const j = tot - i;
      if (j < 0 || j >= p[0].length) continue;
      const c = p[i][j];
      if (esCero(c)) continue;
      const m = mono(i, j, lx, ly), [sg, v] = A.signo(c);
      const cuerpo = m ? (esUno(c) || esUno(neg(c)) ? m : `${v}${m}`) : v;
      s += s ? ` ${sg} ${cuerpo}` : `${sg === '−' ? '−' : ''}${cuerpo}`;
    }
    return s || '0';
  }
  const htmlP = (p, lx, ly) => { const t = norm(p).flat().filter((a) => !esCero(a)).length; return t > 1 ? `(${html(p, lx, ly)})` : html(p, lx, ly); };
  // un factor como texto: (a − 1), (b + 2), (a − b − 1), (a² − b)
  function factorHtml(f, lx, ly) {
    if (f.eje === 'x') return P1.factorHtml(f.u, lx);
    if (f.eje === 'y') return P1.factorHtml(f.u, ly);
    return `(${html(f.p, lx, ly)})`;
  }
  // producto de factores con exponentes: [{ f, e }] → «(a − 1)²(b + 2)»
  const productoHtml = (lista, lx, ly) => lista.filter((t) => t.e > 0).map((t) => {
    const h = factorHtml(t.f, lx, ly), cuerpo = /^\(/.test(h) || /^[a-zα-ω]$/i.test(h) ? h : `(${h})`;
    return cuerpo + (t.e > 1 ? `<sup>${t.e}</sup>` : '');
  }).join('') || '1';

  // factores iguales juntos: [{ f, h, e }] con su exponente
  function agrupa(fs, lx, ly) {
    const gs = [];
    for (const f of fs) { const h = factorHtml(f, lx, ly), g = gs.find((t) => t.h === h); if (g) g.e++; else gs.push({ f, h, e: 1 }); }
    return gs;
  }
  function matHtml(M, lx, ly, { barra = null, det: esDet = false } = {}) {
    return `<span class="mat${esDet ? ' det' : ''}"><table>${M.map((f) => `<tr>${f.map((p, j) => `<td${j === barra ? ' class="barra"' : ''}>${html(p, lx, ly)}</td>`).join('')}</tr>`).join('')}</table></span>`;
  }

  return {
    matHtml, agrupa, X, Y, norm, cte, nulo, gradoX, gradoY, constante, psuma, presta, pneg, pmul, ppot, traspone, deX, deY, sustX, sustY, fijaX, fijaY,
    lee, leeMatriz, letrasDe, det, cambiaColumna, divX, divY, entre, factoriza, html, htmlP, factorHtml, productoHtml,
  };
})();
if (typeof module !== 'undefined') module.exports = Parametro2;
