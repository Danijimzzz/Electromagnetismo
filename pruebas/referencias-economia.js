/* ===== Referencias de Economía (Fase 16, ECO.EC-6) =====
   Contrasta las herramientas de Economía sin solucionario con valores calculados a parte por
   pruebas/referencias/economia.py (Python estándar, otro algoritmo: bisección, fórmulas cerradas de
   numpy-financial, math.erf, sumas término a término). Lee economia.json y no necesita Python.
   Se llama desde referencias.js. Tolerancia relativa del caso (1e-9 por defecto). */
module.exports = ({ fs, path, raiz, mal }) => {
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'referencias', 'economia.json'), 'utf8')), cache = {};
  const carga = (t) => (cache[t] ||= require(path.join(raiz, 'fuente', t, 'calculo.js')));
  // de dónde sale cada magnitud en la solución de la herramienta
  const lee = {
    prestamos: { primera_cuota: (s) => s.filas[0].cuota },
    'amortizacion-inmovilizado': { cuotas: (s) => s.filas.map((r) => r.c) },
  };
  let n = 0;
  for (const c of R.casos) {
    let s; const et = `${c.tool} ${JSON.stringify(c.sc).slice(0, 90)}`;
    try { s = carga(c.tool).resolver(c.sc); } catch (e) { mal(`Economía (referencia) · ${et}: ${e.message}`); continue; }
    for (const [k, ref] of Object.entries(c.esperado)) {
      const nuestro = lee[c.tool]?.[k] ? lee[c.tool][k](s) : s[k];
      const cmp = (a, b, q) => { n++; if (!(a !== null && b !== null && Math.abs(a - b) <= c.tol * Math.max(Math.abs(b), 1e-12) + 1e-12)) mal(`Economía (referencia) · ${et}: ${q} = ${a}, referencia ${b}`); };
      if (Array.isArray(ref)) { if (!nuestro || nuestro.length !== ref.length) mal(`Economía (referencia) · ${et}: ${k} tiene ${nuestro && nuestro.length} valores y la referencia ${ref.length}`); else ref.forEach((v, i) => cmp(nuestro[i], v, `${k}[${i}]`)); }
      else cmp(nuestro, ref, k);
    }
  }
  console.log(`Referencias de Economía: ${R.casos.length} casos (${n} valores) de ${[...new Set(R.casos.map((c) => c.tool))].length} herramientas contrastados con Python estándar (${R.versiones.python})`);
};
