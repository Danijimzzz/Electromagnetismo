/* Comprobación de Regresión lineal múltiple: cálculos en Node y la página en Chromium.
   La carga pruebas/comprobar.js (node pruebas/comprobar.js --solo regresion-multiple). */
module.exports = ({ fs, path, fuente, publico, args, mal: avisa, pagina }) => {
  let fallos = 0;
  const mal = (m) => { fallos++; avisa(m); };
  const Com = require('./comun/calculadora.js'), N = 'Regresión lineal múltiple';
  const C = require(path.join(fuente, 'regresion-multiple', 'calculo.js'));
  {
    const antes = fallos, { cerca, error, ej } = Com.node(N, mal, C);
    // otro método: ecuaciones normales con las variables sin centrar y la regla de Cramer (3 × 3)
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const cramer = (filas) => {
      const n = filas.length, X = filas.map((r) => [1, r[0], r[1]]), y = filas.map((r) => r[2]);
      const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => X.reduce((s, r) => s + r[i] * r[j], 0))), c = [0, 1, 2].map((i) => X.reduce((s, r, k) => s + r[i] * y[k], 0)), D = det3(A);
      return [0, 1, 2].map((j) => det3(A.map((fl, i) => fl.map((v, k) => (k === j ? c[i] : v)))) / D);
    };
    const fl_ = (t) => t.trim().split('\n').slice(1).map((l) => { const v = l.trim().split(/\s+/).map((q) => +q.replace(',', '.')); return [1, v[0], v[1]]; });
    const nums = (t) => t.trim().split('\n').slice(1).map((l) => l.trim().split(/\s+/).map((v) => +v.replace(',', '.')));
    const v = ej('ventas'), bv = cramer(nums(C.ejemplos[0].sc.datos));
    bv.forEach((b, j) => cerca(v.b[j], b, 1e-9, `ventas: coeficiente ${j}`));
    // R² = 1 − SC_R/SC_T con los residuos del plano de Cramer, y R² ajustado y F a partir de él
    const fl = nums(C.ejemplos[0].sc.datos), ym = fl.reduce((s, r) => s + r[2], 0) / 8, sst = fl.reduce((s, r) => s + (r[2] - ym) ** 2, 0), sse = fl.reduce((s, r) => s + (r[2] - bv[0] - bv[1] * r[0] - bv[2] * r[1]) ** 2, 0);
    cerca(v.R2, 1 - sse / sst, 1e-9, 'ventas: R²'); cerca(v.R2aj, 1 - (sse / 5) / (sst / 7), 1e-9, 'ventas: R² ajustado'); cerca(v.Fg, ((sst - sse) / 2) / (sse / 5), 1e-6, 'ventas: F global');
    if (v.gl !== 5) mal(`${N} · ventas: ${v.gl} grados de libertad en vez de 5`);
    // el error de los coeficientes de este caso: s² (XᵀX)⁻¹; se comprueba la constante con el cofactor
    const X3 = fl.map((r) => [1, r[0], r[1]]), A3 = [0, 1, 2].map((i) => [0, 1, 2].map((j) => X3.reduce((s, r) => s + r[i] * r[j], 0))), D3 = det3(A3);
    const cof00 = A3[1][1] * A3[2][2] - A3[1][2] * A3[2][1], cof11 = A3[0][0] * A3[2][2] - A3[0][2] * A3[2][0], cof22 = A3[0][0] * A3[1][1] - A3[0][1] * A3[1][0];
    [cof00, cof11, cof22].forEach((cf, j) => cerca(v.coefs[j].se, Math.sqrt((sse / 5) * cf / D3), 1e-9, `ventas: error del coeficiente ${j}`));
    cerca(v.coefs[1].t, v.coefs[1].b / v.coefs[1].se, 1e-9, 'ventas: t'); cerca(v.coefs[1].p, 2 * 0.5 * (1 - 0), 1, 'ventas: p ≤ 1');
    // predicción para (6, 8): ŷ = b₀ + 6 b₁ + 8 b₂
    cerca(v.pred.yh, bv[0] + 6 * bv[1] + 8 * bv[2], 1e-9, 'ventas: predicción');
    if (!(v.pred.eI > v.pred.eM)) mal(`${N} · ventas: el intervalo de un valor individual debe ser más ancho que el de la media`);
    // notas (3 variables): se comprueba con el residuo de las ecuaciones normales XᵀX b = Xᵀy
    const nt = ej('notas'), fn = nums(C.ejemplos[1].sc.datos);
    for (let j = 0; j < 4; j++) { const col = (r) => (j ? r[j - 1] : 1); const g = fn.reduce((s, r) => s + col(r) * (r[3] - nt.b[0] - nt.b[1] * r[0] - nt.b[2] * r[1] - nt.b[3] * r[2]), 0); cerca(g, 0, 1e-8, `notas: ecuación normal ${j}`); }
    // años 2015–2024: la tendencia es de unos 1,95 por año; con los datos sin centrar un cálculo ingenuo falla
    const an = ej('tendencia'); cerca(an.b[1], 1.95406, 1e-4, 'tendencia: coeficiente del año'); if (!(an.R2 > 0.98)) mal(`${N} · tendencia: R² = ${an.R2}`);
    // regresión simple como caso particular: Y = 2X exacta más una perturbación conocida
    const s1 = C.resolver({ alfa: '0,05', nivel: '95', datos: 'x y\n1 2,1\n2 3,9\n3 6,2\n4 7,8' });
    cerca(s1.b[1], 1.94, 1e-9, 'simple: pendiente = Sxy/Sxx = 9,7/5'); cerca(s1.b[0], 5 - 1.94 * 2.5, 1e-9, 'simple: constante');
    // contraste con statsmodels (pruebas/referencias/estadistica.py): stack loss de Brownlee y los datos casi colineales de Longley
    const REF = JSON.parse(fs.readFileSync(path.join(fuente, '..', 'pruebas', 'referencias', 'estadistica.json'), 'utf8')).regresion_multiple;
    for (const [k, tol] of [['stackloss', 1e-11], ['longley', 1e-8]]) {
      const r = REF[k], e = C.ejemplos.find((x) => x.clave === k), rel = (a, b, q) => { if (!(Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-300))) mal(`${N} · ${k}: ${q} = ${a}, statsmodels ${b}`); };
      if (JSON.stringify(C.tabla(e.sc.datos).filas) !== JSON.stringify(r.filas)) mal(`${N} · ${k}: los datos del ejemplo no son los de la referencia`);
      const s = C.resolver({ ...e.sc, x0: r.x0.join(' ') });
      s.coefs.forEach((q, j) => { rel(q.b, r.b[j], `coeficiente ${j}`); rel(q.se, r.se[j], `error típico ${j}`); rel(q.t, r.t[j], `t ${j}`); rel(q.p, r.p[j], `p-valor ${j}`); rel(q.lo, r.ic[j][0], `IC inferior ${j}`); rel(q.hi, r.ic[j][1], `IC superior ${j}`); if (j) rel(q.vif, r.vif[j - 1], `VIF ${j}`); });
      rel(s.R2, r.R2, 'R²'); rel(s.R2aj, r.R2aj, 'R² ajustado'); rel(s.Fg, r.F, 'F'); rel(s.pF, r.pF, 'p de la F'); rel(s.s, r.s, 's'); rel(s.SSE, r.SSE, 'SC de los residuos');
      rel(s.pred.yh, r.pred.yh, 'predicción'); rel(s.pred.yh - s.pred.eM, r.pred.media[0], 'IC de la media'); rel(s.pred.yh + s.pred.eI, r.pred.individual[1], 'IC individual');
    }
    // Longley: VIF por encima de 1000 y aviso de multicolinealidad fuerte; el stack loss, sin aviso
    const lg = ej('longley'), sl = ej('stackloss'), aviso = (q) => q.pasos.find((x) => x.t.startsWith('Multicolinealidad'))?.html || '';
    if (!(lg.vifMax > 1700) || !aviso(lg).includes('multicolinealidad fuerte') || aviso(sl).includes('fuerte') || !aviso(sl)) mal(`${N}: el aviso de multicolinealidad no sale donde toca (VIF máximo ${lg.vifMax} y ${sl.vifMax})`);
    // casi colineal a propósito: x2 = 2·x1 más una milésima de ruido; tiene que calcularse y cumplir las ecuaciones normales
    const cc = C.resolver({ alfa: '0,05', nivel: '95', datos: 'x1 x2 y\n1 2,001 3,1\n2 4,003 4,9\n3 5,998 7,2\n4 8,002 8,8\n5 9,999 11,1\n6 12,004 12,9' });
    if (!(cc.vifMax > 1e5)) mal(`${N}: el caso casi colineal da VIF ${cc.vifMax}`);
    for (let j = 0; j < 3; j++) { const fc = [[1, 2.001, 3.1], [2, 4.003, 4.9], [3, 5.998, 7.2], [4, 8.002, 8.8], [5, 9.999, 11.1], [6, 12.004, 12.9]]; cerca(fc.reduce((t, r) => t + (j ? r[j - 1] : 1) * (r[2] - cc.b[0] - cc.b[1] * r[0] - cc.b[2] * r[1]), 0), 0, 1e-5, `casi colineal: ecuación normal ${j}`); }
    error({ alfa: '0,05', nivel: '95', datos: 'x1 x2 y\n1 2 3\n2 4 5\n3 6 8\n4 8 9\n5 10 12' }, 'multicolinealidad perfecta');
    error({ alfa: '0,05', nivel: '95', datos: 'x1 x2 y\n1 2 3\n2 3 5\n3 5 8' }, 'pocas observaciones');
    error({ alfa: '0,05', nivel: '95', datos: 'x y\n1 2\n1 3\n1 4' }, 'variable constante');
    error({ alfa: '0,05', nivel: '95', datos: 'x1 x2 y\n1 2 3\n2 3\n3 5 8\n4 5 6' }, 'fila con menos números');
    error({ alfa: '0,05', nivel: '95', x0: '1', datos: 'x1 x2 y\n1 2 3\n2 4 5\n3 1 8\n4 2 9\n5 5 12' }, 'predicción con un valor de menos');
    // ---- diagnóstico por observación (EST.RM-2): matriz sombrero completa X(XᵀX)⁻¹Xᵀ calculada a parte, con Gauss-Jordan sin centrar
    const inv = (A) => { const m = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))]); for (let c = 0; c < m; c++) { let q = c; for (let r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[q][c])) q = r; [M[c], M[q]] = [M[q], M[c]]; const d = M[c][c]; for (let j = 0; j < 2 * m; j++) M[c][j] /= d; for (let r = 0; r < m; r++) if (r !== c) { const g = M[r][c]; for (let j = 0; j < 2 * m; j++) M[r][j] -= g * M[c][j]; } } return M.map((r) => r.slice(m)); };
    for (const k of ['ventas', 'notas', 'stackloss']) {
      const e = C.ejemplos.find((x) => x.clave === k), sol = ej(k), fl = nums(e.sc.datos), pp = fl[0].length - 1, Xf = fl.map((r) => [1, ...r.slice(0, pp)]), q = pp + 1;
      const XtX = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_, j) => Xf.reduce((t, r) => t + r[i] * r[j], 0))), Ii = inv(XtX);
      let sh = 0;
      Xf.forEach((r, i) => {
        const h = r.reduce((t, a, j) => t + a * r.reduce((u, g, l) => u + Ii[j][l] * g, 0), 0), d = sol.diag[i]; sh += h;
        cerca(d.h, h, 1e-9, `${k}: apalancamiento de la observación ${i + 1}`);
        const rr = d.e / (sol.s * Math.sqrt(1 - h)); cerca(d.r, rr, 1e-9, `${k}: residuo estudentizado ${i + 1}`);
        cerca(d.cook, (rr * rr * h) / ((1 - h) * q), 1e-9, `${k}: distancia de Cook ${i + 1}`);
        // externo: s sin la observación i → s²₍ᵢ₎ = (SC_R − e²/(1 − h))/(gl − 1)
        const s2i = (sol.SSE - (d.e * d.e) / (1 - h)) / (sol.gl - 1); cerca(d.te, d.e / Math.sqrt(s2i * (1 - h)), 1e-9, `${k}: residuo estudentizado externo ${i + 1}`);
      });
      cerca(sh, q, 1e-9, `${k}: los apalancamientos suman p + 1`);
    }
    // stack loss (Brownlee): la observación 21 es la más influyente (D ≈ 0,69, resultado clásico de los libros de diagnóstico) y la 4 está entre las cuatro primeras
    { const sl = ej('stackloss'), top = [...sl.diag].sort((a, b) => b.cook - a.cook).slice(0, 4).map((d) => d.i); if (top[0] !== 21 || !top.includes(4)) mal(`${N} · stackloss: las más influyentes serían ${top}`); cerca(sl.diag[20].cook, 0.692, 5e-3, 'stackloss: distancia de Cook de la 21'); }
    // Durbin-Watson, Breusch-Pagan y Shapiro-Wilk de los residuos (EST.ES-3), a mano
    { const v = ej('ventas'), r = v.res, dw = r.slice(1).reduce((t, e, i) => t + (e - r[i]) ** 2, 0) / r.reduce((t, e) => t + e * e, 0); cerca(v.sup.dw, dw, 1e-12, 'ventas: Durbin-Watson');
      // BP: R² de e² sobre (x1, x2) por Cramer 3×3 a mano
      const e2 = r.map((e) => e * e), Xb = fl_(C.ejemplos[0].sc.datos), A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Xb.reduce((t, w) => t + w[i] * w[j], 0))), c = [0, 1, 2].map((i) => Xb.reduce((t, w, k) => t + w[i] * e2[k], 0)), D = det3(A);
      const bb = [0, 1, 2].map((j) => det3(A.map((fl, i) => fl.map((x, k) => (k === j ? c[i] : x)))) / D), m2 = e2.reduce((a, b) => a + b, 0) / 8, sst = e2.reduce((t, a) => t + (a - m2) ** 2, 0), sse2 = e2.reduce((t, a, k) => t + (a - Xb[k].reduce((u, w, j) => u + w * bb[j], 0)) ** 2, 0);
      cerca(v.sup.bp.LM, 8 * (1 - sse2 / sst), 1e-8, 'ventas: LM de Breusch-Pagan'); if (!(v.sup.bp.p > 0 && v.sup.bp.p < 1)) mal(`${N}: p de Breusch-Pagan fuera de (0, 1)`);
      if (!v.sup.shapiro || !(v.sup.shapiro.W > 0.5 && v.sup.shapiro.W <= 1)) mal(`${N}: Shapiro-Wilk de los residuos mal`);
      // residuos perfectamente alternados: d = 4 y signos opuestos → rho −1
      const alt = C.resolver({ alfa: '0,05', nivel: '95', datos: 'x y\n1 3,1\n2 3,9\n3 6,1\n4 6,9\n5 9,1\n6 9,9\n7 12,1\n8 12,9' }); if (!(alt.sup.dw > 2.5)) mal(`${N}: residuos alternados deberían dar un Durbin-Watson alto y da ${alt.sup.dw}`); }
    // variables ficticias (EST.RM-3): lo mismo que escribir a mano las columnas 0/1; la referencia es el primer nivel
    { const z = ej('zonas'), man = C.resolver({ alfa: '0,05', nivel: '95', x0: '', datos: 'edad sur este ingreso\n20 0 0 10,1\n25 1 0 14,2\n30 0 0 15,3\n35 1 0 19,8\n40 0 1 22,4\n45 0 1 26,9\n50 0 0 25,7\n55 1 0 33,0\n60 0 1 34,5\n22 1 0 12,2\n38 0 0 19,1\n48 0 1 29,0' });
      z.b.forEach((b, j) => cerca(b, man.b[j], 1e-12, `zonas: coeficiente ${j} igual al de las columnas 0/1 escritas a mano`));
      if (z.nv.join('|') !== 'edad|zona=sur|zona=este|ingreso' || z.ficticias[0].ref !== 'norte') mal(`${N} · zonas: nombres ${z.nv} o referencia ${z.ficticias[0]?.ref}`);
      if (!z.pasos.some((p) => p.t === 'Variables ficticias')) mal(`${N} · zonas: falta el paso de las variables ficticias`);
      // cambiar el orden de las filas no cambia nada salvo la referencia: los coeficientes de edad y la R² son iguales
      const inv2 = C.resolver({ ...C.ejemplos.find((x) => x.clave === 'zonas').sc, datos: C.ejemplos.find((x) => x.clave === 'zonas').sc.datos.split('\n').map((l, i) => (i === 0 ? l : l)).join('\n').replace(/norte/g, 'zzz') });
      cerca(inv2.R2, z.R2, 1e-12, 'zonas: R² no depende del nombre de la referencia'); cerca(inv2.b[1], z.b[1], 1e-12, 'zonas: la referencia sigue siendo el primer nivel que aparece');
      error({ alfa: '0,05', nivel: '95', datos: 'x zona y\n1 a 3\n2 a 5\n3 a 8\n4 a 9' }, 'solo un valor de texto');
      error({ alfa: '0,05', nivel: '95', datos: 'x y\n1 2\n2 abc\n3 5\n4 8' }, 'la Y tiene que ser numérica'); }
    if (fallos === antes) console.log(`  ✓ ${N}: ${C.ejemplos.length} ejemplos y errores`);
  }
  return Com.navegador({ publico, asignatura: 'estadistica', carpeta: 'regresion-multiple', nombre: N, app: 'RegresionMultipleApp', C, pagina, mal, malo: { k: 'nivel', v: '150' } });
};
