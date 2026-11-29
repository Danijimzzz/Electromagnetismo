/* =====================================================================
   Interfaz de la Regresión lineal múltiple: la tabla de datos (una
   columna por variable y la Y al final), los niveles, una predicción, la
   tabla de coeficientes, la gráfica de valores observados frente a
   ajustados, el diagnóstico de los residuos (apalancamiento, residuo
   estudentizado y distancia de Cook, con su gráfica), los supuestos y el
   desarrollo. Se monta con Calculadora.monta
   (calculadora.js); el cálculo está en regresion-multiple/calculo.js.
   ===================================================================== */
(() => {
  const C = RegresionMultiple, { f } = Calculadora;
  const fila = (cs, td = 'td') => `<tr>${cs.map((c) => `<${td}>${c}</${td}>`).join('')}</tr>`;
  // un plano con ruido, para el modo práctica
  function azar() {
    const e = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), b0 = e(2, 10), b1 = e(2, 6), b2 = e(-4, -1);
    const datos = Array.from({ length: 8 }, (_, i) => { const x1 = i + 1 + e(0, 1), x2 = e(3, 12); return `${x1} ${x2} ${(b0 + b1 * x1 + b2 * x2 + (Math.random() - 0.5) * 3).toFixed(1).replace('.', ',')}`; }).join('\n');
    return { alfa: '0,05', nivel: '95', x0: '', datos: `x1 x2 y\n${datos}` };
  }
  Calculadora.monta({
    C, carpeta: 'regresion-multiple', app: 'RegresionMultipleApp', azar,
    campos: () => [
      { k: 'datos', nom: 'Datos', tipo: 'area', ayuda: 'una fila por observación: las variables X y la Y al final; una primera fila con los nombres es opcional', filas: 10 },
      { k: 'alfa', nom: 'Nivel de significación α', sep: 'Contrastes y predicción' },
      { k: 'nivel', nom: 'Nivel de confianza', un: '%' },
      { k: 'x0', nom: 'Predecir para X =', tipo: 'texto', ayuda: 'un valor por variable X, separados por espacios (opcional)' },
    ],
    enunciado: (sc, s) => s && `Con estos datos (una fila por observación, ${s.nv.slice(0, s.p).join(', ')} y ${s.nv[s.p]} al final, separadas por «;»): ${String(sc.datos).trim().split(/\r?\n/).map((l) => l.trim().replace(/\s+/g, ' ')).join('; ')}. Ajusta la regresión lineal múltiple de ${s.nv[s.p]} sobre ${s.nv.slice(0, s.p).join(', ')}: halla los coeficientes, R², R² ajustado y el contraste F global.`,
    nota: 'La coma es decimal. Hacen falta más observaciones que coeficientes (n > p + 1). Si dos variables explicativas están muy relacionadas (VIF alto), sus coeficientes son poco fiables.',
    resumen: (s) => [
      ['Plano ajustado', `Ŷ = ${f(s.b[0])}${s.b.slice(1).map((v, j) => ` ${v < 0 ? '−' : '+'} ${f(Math.abs(v))} X${j + 1}`).join('')}`, true],
      ['R²', s.R2.toFixed(4).replace('.', ',')],
      ['R² ajustado', s.R2aj.toFixed(4).replace('.', ',')],
      ['F global', `${f(s.Fg)} (p = ${Estadistica.prob(s.pF)})`],
      ['Error típico s', f(s.s)],
      ...(s.pred ? [['Predicción ŷ', `${f(s.pred.yh)} ± ${f(s.pred.eI)}`]] : []),
    ],
    tabla: (s) => {
      const cab = ['Variable', 'Coeficiente', 'Error típico', 't', 'p-valor', `IC ${f(s.nivel)} %`, 'VIF'];
      const cuerpo = s.coefs.map((q) => fila([q.nom, f(q.b), f(q.se), f(q.t), `${f(q.p)}${q.sig ? ' ✱' : ''}`, `(${f(q.lo)}; ${f(q.hi)})`, q.vif === null ? '' : f(q.vif, 3)])).join('');
      const ano = `<table class="tabla-eco" style="margin-top:14px"><thead>${fila(['Fuente', 'Suma de cuadrados', 'g. l.', 'Cuadrado medio', 'F', 'p-valor'], 'th')}</thead><tbody>${fila(['Regresión', f(s.SSR), String(s.p), f(s.SSR / s.p), f(s.Fg), f(s.pF)])}${fila(['Residuos', f(s.SSE), String(s.gl), f(s.s2), '', ''])}</tbody><tfoot>${fila(['Total', f(s.SST), String(s.n - 1), '', '', ''])}</tfoot></table>`;
      const dummies = s.ficticias.length ? `<p class="leyenda">Variables ficticias (columna → categoría de referencia): ${s.ficticias.map((q) => `${q.col} → ${q.ref}`).join('; ')}.</p>` : '';
      return `<table class="tabla-eco"><thead>${fila(cab, 'th')}</thead><tbody>${cuerpo}</tbody></table><p class="leyenda">✱ significativo con α = ${f(s.alfa)}. VIF = factor de inflación de la varianza: por encima de 5–10 hay multicolinealidad.</p>${dummies}${ano}`;
    },
    tabla2: (s) => {
      const q = s.sup, pr = (v) => (isFinite(v) ? Estadistica.prob(v) : '—'), si = (ok) => (ok === null ? 'No se puede comprobar' : ok ? 'Sí' : '<b>No</b>');
      const sup = `<table class="tabla-eco"><thead>${fila(['Supuesto', 'Contraste', 'Estadístico', 'p-valor', '¿Se cumple?'], 'th')}</thead><tbody>`
        + fila(['Normalidad de los residuos', 'Shapiro-Wilk', q.shapiro && isFinite(q.shapiro.W) ? `W = ${f(q.shapiro.W, 4)}` : '—', pr(q.shapiro && q.shapiro.p), si(q.normalidadOk)])
        + fila(['Normalidad de los residuos', 'Jarque-Bera', q.jarqueBera && isFinite(q.jarqueBera.JB) ? `JB = ${f(q.jarqueBera.JB)}` : '—', pr(q.jarqueBera && q.jarqueBera.p), q.jarqueBera && isFinite(q.jarqueBera.p) ? si(q.jarqueBera.p >= s.alfa) : '—'])
        + fila(['Varianza constante', 'Breusch-Pagan', isFinite(q.bp.LM) ? `LM = ${f(q.bp.LM)}` : '—', pr(q.bp.p), si(q.varianzasOk)])
        + fila(['Independencia (filas en orden)', 'Durbin-Watson', `d = ${f(q.dw, 4)}`, '—', q.dw > 1.5 && q.dw < 2.5 ? 'Sí (d cerca de 2)' : '<b>Revisar</b> (d lejos de 2)'])
        + '</tbody></table>';
      const marca = (t, c) => (c ? `<b>${t}</b>` : t), ord = s.n > 40 ? [...s.diag].sort((a, b) => (b.cook || 0) - (a.cook || 0)).slice(0, 40) : s.diag;
      const filas = ord.map((d) => fila([String(d.i), f(d.y), f(d.yh), f(d.e), marca(f(d.h, 3), d.palanca), marca(f(d.r, 3), Math.abs(d.r) > 2), marca(f(d.te, 3), Math.abs(d.te) > 2), marca(f(d.cook, 3), d.influye)])).join('');
      const obs = `<table class="tabla-eco" style="margin-top:14px"><thead>${fila(['Obs.', 'y', 'ŷ', 'Residuo e', 'Apalanc. h', 'Estud. interno r', 'Estud. externo t', 'Cook D'], 'th')}</thead><tbody>${filas}</tbody></table>`;
      const mas = s.n > 40 ? `Se muestran las 40 observaciones con mayor distancia de Cook de ${s.n}.` : '';
      return `${sup}<p class="leyenda">Con las filas en negrita se pasan los umbrales habituales: h &gt; 2(p+1)/n = ${f(s.umbral.h)}, |r| &gt; 2 y D &gt; 4/n = ${f(s.umbral.cook)}. ${mas}</p>${obs}`;
    },
    grafica2: (s) => {
      const ok = s.diag.filter((d) => isFinite(d.r)), ex = (d) => Math.abs(d.r) > 2, v = ok.map((d) => d.yh), lo = Math.min(...v), hi = Math.max(...v), aire = (hi - lo || 1) * 0.08, ym = Math.max(3, ...ok.map((d) => Math.abs(d.r))) * 1.1;
      return { x: [lo - aire, hi + aire], y: [-ym, ym], ejeX: 'Valor ajustado ŷ', ejeY: 'Residuo estudentizado r',
        series: [{ pts: [[lo - aire, 2], [hi + aire, 2]], color: '--serie-2', discontinua: true, grosor: 1.2 }, { pts: [[lo - aire, -2], [hi + aire, -2]], color: '--serie-2', discontinua: true, grosor: 1.2 }, { pts: [[lo - aire, 0], [hi + aire, 0]], color: '--muted', grosor: 1 },
          { tipo: 'puntos', pts: ok.filter((d) => !ex(d)).map((d) => [d.yh, d.r]), color: '--serie-1', radio: 4.5 }, { tipo: 'puntos', pts: ok.filter(ex).map((d) => [d.yh, d.r]), color: '--serie-2', radio: 5.5 }] };
    },
    leyenda2: (s) => {
      const k = s.diag.filter((d) => Math.abs(d.r) > 2).length, fin = k === 0 ? 'Ninguno pasa de 2.' : k === 1 ? 'El punto rojo pasa de 2.' : `Los ${k} puntos rojos pasan de 2.`;
      return `Cada punto es una observación: valor ajustado (horizontal) y residuo estudentizado (vertical). Si el modelo es adecuado, los puntos forman una nube sin forma dentro de las rayas |r| = 2; una curva indica una relación que no es lineal y un abanico, que la varianza cambia. ${fin}`;
    },
    grafica: (s) => {
      const v = [...s.y, ...s.ajust], lo = Math.min(...v), hi = Math.max(...v), aire = (hi - lo || 1) * 0.08;
      return { x: [lo - aire, hi + aire], y: [lo - aire, hi + aire], ejeX: 'Valor ajustado ŷ', ejeY: 'Valor observado y',
        series: [{ pts: [[lo - aire, lo - aire], [hi + aire, hi + aire]], color: '--serie-2', discontinua: true, grosor: 1.6 }, { tipo: 'puntos', pts: s.ajust.map((a, i) => [a, s.y[i]]), color: '--serie-1', radio: 4.5 }] };
    },
    leyenda: (s) => `Cada punto es una observación: valor ajustado por el modelo (eje horizontal) frente al observado (vertical). Sobre la recta discontinua y = ŷ el ajuste sería perfecto; cuanto más pegados, mayor es R² = ${s.R2.toFixed(4).replace('.', ',')}.`,
  });
})();
