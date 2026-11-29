/* Comprobación de series: cálculos en Node y la página en Chromium. node fuente/nueva.js
   la copia a pruebas/herramientas/<clave>.js; la carga pruebas/comprobar.js
   (node pruebas/comprobar.js --solo series ejecuta solo esta).
   Cambia los valores de abajo por los de tus ejemplos, calculados a mano. */
module.exports = ({ fs, path, fuente, publico, args, mal: avisa, pagina }) => {
  let fallos = 0;
  const mal = (m) => { fallos++; avisa(m); };

  const C = require(path.join(fuente, 'series', 'calculo.js'));
  {
    const antes = fallos, cerca = (a, b, tol, q) => { if (!(Math.abs(a - b) <= tol)) mal(`Series · ${q}: ${a} en vez de ${b}`); };
    const r = (c) => C.resolver(C.ejemplos.find((e) => e.clave === c).sc);
    const ver = (c, v, ab, S, tol, q) => { const x = r(c); if (x.veredicto !== v) mal(`Series · ${q}: sale «${x.veredicto}» en vez de «${v}»`); if (ab !== undefined && x.absoluta !== ab) mal(`Series · ${q}: absoluta ${x.absoluta} en vez de ${ab}`); if (S !== undefined && !(Math.abs((x.suma ?? NaN) - S) <= tol)) mal(`Series · ${q}: suma ${x.suma} en vez de ${S}`); };
    // calculado a mano: Σ1/2ⁿ = 1; ζ(2) = π²/6; −ln 2; e² (desde n = 0); −π²/12
    ver('geometrica', 'converge', true, 1, 1e-12, 'geométrica');
    ver('armonica', 'diverge', false, undefined, 0, 'armónica');
    ver('basilea', 'converge', true, Math.PI ** 2 / 6, 1e-6, 'Σ1/n²');
    ver('alterna', 'converge', false, -Math.LN2, 1e-5, 'armónica alternada');
    ver('cociente', 'converge', true, Math.E ** 2, 1e-12, 'Σ2ⁿ/n!');
    ver('necesaria', 'diverge', false, undefined, 0, 'n/(2n+1)');
    ver('factorial-potencia', 'converge', true, 1.8798538621, 1e-9, 'Σn!/nⁿ');
    ver('alterna-abs', 'converge', true, -(Math.PI ** 2) / 12, 1e-6, 'Σ(−1)ⁿ/n²');
    for (const [an, v] of [['1/(n ln n)', 'diverge'], ['1/n^1,5', 'converge'], ['1/sqrt(n)', 'diverge'], ['n^2/2^n', 'converge'], ['(1+1/n)^n', 'diverge'], ['3^n/n!', 'converge']]) {
      const x = C.resolver({ an, n0: '2' });
      if (x.veredicto !== v) mal(`Series · ${an}: sale «${x.veredicto}» en vez de «${v}»`);
    }
    // SE-2: serie p con exponente muy cerca de 1 (potencia exacta) y casos que solo se estiman
    for (const [an, v] of [['1/n^1.0001', 'converge'], ['1/n^1.01', 'converge'], ['1/n^0.9999', 'diverge'], ['1/(n+1)', 'diverge'], ['1/(n^1.01+1)', 'indeterminado'], ['1/(n^2+n)', 'converge']]) {
      const x = C.resolver({ an, n0: '1' });
      if (x.veredicto !== v) mal(`Series · ${an}: sale «${x.veredicto}» en vez de «${v}»`);
    }
    // Raabe: cb = (2n)!/(4ⁿ(n!)²) ~ 1/√(πn). El cociente se queda en 1; Raabe da R → 1/2 para cb (diverge) y R → 3/2 para cb³ (converge)
    {
      const rb = (an) => C.resolver({ an, n0: '1' }), pr = (x) => x.pruebas.find((q) => q.nombre === 'Criterio de Raabe');
      const d = rb('(2*n)!/(4^n*(n!)^2)'), c = rb('((2*n)!/(4^n*(n!)^2))^3');
      if (!pr(d) || pr(d).veredicto !== 'diverge' || Math.abs(pr(d).valor - 0.5) > 0.03 || d.veredicto !== 'diverge') mal('Series · Raabe: Σ(2n)!/(4ⁿ(n!)²) debería divergir con R ≈ 0,5');
      if (!pr(c) || pr(c).veredicto !== 'converge' || Math.abs(pr(c).valor - 1.5) > 0.06) mal('Series · Raabe: Σ((2n)!/(4ⁿ(n!)²))³ debería converger con R ≈ 1,5');
      const p2 = pr(rb('1/n^2')); if (!p2 || Math.abs(p2.valor - 2) > 0.06) mal('Series · Raabe: Σ1/n² debería dar R ≈ 2');
      if (pr(rb('3^n/n!'))) mal('Series · Raabe no debería salir cuando el cociente ya decide');
    }
    // SE-3 · cota conocida: |sen n| ≤ 1, |cos n| ≤ 1, arctg n ≤ π/2 y ln n ≤ nᵋ. La suma se contrasta con una suma directa de un millón de términos
    {
      const cb = (an) => C.resolver({ an, n0: '1' }), pc = (x) => x.pruebas.find((q) => q.nombre === 'Comparación con una cota');
      for (const [an, g] of [['sen(n)/n^2', (n) => Math.sin(n) / n ** 2], ['cos(n)/n^3', (n) => Math.cos(n) / n ** 3], ['sen(n)^2/n^2', (n) => Math.sin(n) ** 2 / n ** 2], ['n*sen(n)/n^3', (n) => Math.sin(n) / n ** 2]]) {
        const x = cb(an); let t = 0; for (let n = 1; n <= 1e6; n++) t += g(n);
        if (x.veredicto !== 'converge' || x.absoluta !== true || !pc(x) || pc(x).veredicto !== 'converge') mal(`Series · ${an} debería converger absolutamente por la cota`);
        else if (Math.abs(x.suma - t) > Math.max(2 * x.sumaError, 2e-6)) mal(`Series · suma de ${an}: ${x.suma} (± ${x.sumaError}) y la directa da ${t}`);
      }
      if (cb('arctg(n)/n^2').veredicto !== 'converge' || cb('ln(n)/n^1.5').veredicto !== 'converge') mal('Series · arctg n / n² y ln n / n^1,5 deberían converger');
      // sen n / n: la cota solo da Σ1/n, que diverge, así que no decide (converge condicionalmente por Dirichlet) y NO se dice que diverge
      const sn = cb('sen(n)/n'); if (sn.veredicto !== 'indeterminado' || !pc(sn) || pc(sn).veredicto !== 'no concluye') mal(`Series · sen n / n debería quedar sin decidir (sale «${sn.veredicto}»)`);
      if (cb('sen(n)').veredicto !== 'diverge') mal('Series · Σ sen n debería divergir: aₙ no tiende a 0');
    }
    // SE-5 · series de potencias: radio, extremos e intervalo (a mano: R = 2 y [−2, 2); R = 3 y [−2, 4]; R = ∞; R = 0; R = 1 y (−1, 1]; R = 1/3 centrada en −1)
    {
      const sp = (an, n0, centro) => C.resolver({ modo: 'potencias', an, n0: String(n0), centro: String(centro) });
      for (const [an, n0, cen, R, iv] of [['1/(n 2^n)', 1, 0, 2, '[−2, 2)'], ['1/(n^2 3^n)', 1, 1, 3, '[−2, 4]'], ['1/n!', 0, 0, Infinity, '(−∞, ∞)'], ['n!', 0, 0, 0, '{0}'], ['(-1)^n/sqrt(n)', 1, 0, 1, '(−1, 1]'], ['1/n', 1, 0, 1, '[−1, 1)'], ['1', 0, 0, 1, '(−1, 1)'], ['2^n/n^2', 1, 0, 0.5, '[−0,5; 0,5]'], ['3^n/n', 1, -1, 1 / 3, '[−1,33333; −0,666667)']]) {
        const x = sp(an, n0, cen);
        if (Math.abs(x.R - R) > 1e-9 && !(x.R === R)) mal(`Series · radio de ${an}: ${x.R} en vez de ${R}`);
        if (x.intervalo !== iv) mal(`Series · intervalo de ${an}: ${x.intervalo} en vez de ${iv}`);
      }
      for (const m of ['Radio de convergencia', 'Intervalo de convergencia', 'Extremo']) if (!sp('1/(n 2^n)', 1, 0).pasos.some((ps) => ps.t.startsWith(m) || ps.t.includes(m))) mal(`Series · el desarrollo de la serie de potencias no tiene el paso «${m}»`);
      for (const [sc, q] of [[{ modo: 'potencias', an: '', n0: '0', centro: '0' }, 'falta cₙ'], [{ modo: 'potencias', an: '1/n', n0: '0', centro: '0' }, 'cₙ no definido en n = 0'], [{ modo: 'potencias', an: '1/n', n0: '1', centro: 'q' }, 'centro desconocido']]) {
        let ok = false; try { C.resolver(sc); } catch (e) { ok = true; } if (!ok) mal(`Series · potencias: ${q} no da error`);
      }
    }
    if (!(Math.abs(C.resolver({ an: '1/n^2', n0: '1' }).suma - Math.PI ** 2 / 6) < 1e-6)) mal('Series · Σ1/n² ya no suma π²/6');
    if (Math.abs(C.resolver({ an: 'n^2/2^n', n0: '2' }).suma - 5.5) > 1e-9) mal('Series · Σ n²/2ⁿ desde 2 debería sumar 5,5');
    for (const [sc, q] of [[{ an: '', n0: '1' }, 'falta aₙ'], [{ an: '1/(n-3)', n0: '1' }, 'aₙ no definido en n = 3'], [{ an: '1/n', n0: '1,5' }, 'n0 no entero'], [{ an: '1/z', n0: '1' }, 'variable desconocida']]) {
      let ok = false; try { C.resolver(sc); } catch (e) { ok = true; }
      if (!ok) mal(`Series: ${q} no da error`);
    }
    // SE-1 · criterio de la integral. A mano: ∫₂^∞ dx/(x ln x) = [ln ln x] = ∞; ∫₂^∞ dx/(x ln²x) = [−1/ln x] = 1/ln 2;
    // ∫₁^∞ x e^(−x²) dx = [−e^(−x²)/2] = 1/(2e); ∫₁^∞ dx/(x² + 1) = π/2 − π/4; ∫₃^∞ dx/(x ln x (ln ln x)²) = 1/ln ln 3
    const ig = (an, n0) => C.resolver({ an, n0: String(n0) });
    for (const [an, n0, v, I, S, tol] of [['1/(n ln(n))', 2, 'diverge'], ['1/(n ln(n)^2)', 2, 'converge', 1 / Math.LN2, 2.10974280123689, 1e-9], ['n e^(-n^2)', 1, 'converge', 1 / (2 * Math.E), 0.404881398571, 1e-10],
      ['1/(n^2+1)', 1, 'converge', Math.PI / 4, (Math.PI / Math.tanh(Math.PI) - 1) / 2, 1e-6], ['1/(n ln(n) ln(ln(n))^2)', 3, 'converge', 1 / Math.log(Math.log(3))], ['1/(n ln(n) ln(ln(n)))', 3, 'diverge'], ['1/(n sqrt(ln(n)))', 2, 'diverge'], ['-1/(n ln(n))', 2, 'diverge'], ['ln(n)/n', 1, 'diverge'], ['1/(n ln(n)^1.01)', 2, 'converge']]) {
      const x = ig(an, n0), q = x.integral;
      if (x.veredicto !== v || !q || q.v !== v || !q.exacta) mal(`Series · integral de ${an}: sale «${x.veredicto}» (${JSON.stringify(q)}) en vez de «${v}»`);
      if (I !== undefined) cerca(q.I, I, 1e-9, `integral de ${an}`);
      if (S !== undefined) cerca(x.suma, S, tol, `suma de ${an}`);
      if (!x.pasos.some((ps) => ps.t === 'Criterio de la integral' && ps.html.includes('Primitiva'))) mal(`Series · ${an}: falta el paso del criterio de la integral con la primitiva`);
    }
    // el resto queda entre las dos integrales: la suma de 1/(n ln² n) no se alcanza sumando términos (hasta 20 000 faltan 0,1)
    { let t = 0; for (let n = 2; n <= 20000; n++) t += 1 / (n * Math.log(n) ** 2); if (!(2.10974280123689 - t > 0.09)) mal('Series: la suma parcial de 1/(n ln² n) ya llega sola'); }
    // la integral no pisa a los criterios que ya decidían ni se aplica donde no toca; una cuenta que se desborda (ln x − ln(x² + 1)/2) no es un infinito
    cerca(ig('1/(n^3+n)', 1).suma, 0.671865985524, 1e-6, 'suma de 1/(n³ + n)');
    for (const [an, n0, v] of [['1/(n^3+n)', 1, 'converge'], ['ln(n)/n^2', 1, 'converge'], ['1/ln(n)', 2, 'diverge'], ['n^2 e^(-n)', 1, 'converge'], ['2^n/n!', 0, 'converge'], ['(-1)^n/n', 1, 'converge']]) { const x = ig(an, n0); if (x.veredicto !== v) mal(`Series · ${an}: sale «${x.veredicto}» en vez de «${v}»`); }
    if (ig('2^n/n!', 0).integral || ig('(-1)^n/n', 1).integral || ig('1/2^n', 1).integral) mal('Series: el criterio de la integral se aplica con factoriales, signos alternos o una geométrica');
    // sin primitiva elemental: estimación numérica con aviso, y no se presenta como exacta
    const ne = ig('sen(1/n)^2', 1);
    if (!ne.integral || ne.integral.exacta || !ne.pasos.some((ps) => ps.html.includes('estima numéricamente'))) mal('Series · sen²(1/n): la integral sin primitiva no avisa de que es una estimación');
    // MAT.MA-3 · series que son un desarrollo de Taylor conocido: Σ (1/2)ⁿ = 1/(1 − x) en x = 1/2; Σ 3·(−0,5)ⁿ desde 0; Σ 1/n! = eˣ en x = 1; Σ 2ⁿ/n! en x = 2
    for (const [an, n0, f, x0] of [['1/2^n', '0', '1/(1-x)', '0.5'], ['3(-0,5)^n', '0', '3/(1-x)', '-0.5'], ['1/n!', '0', 'e^x', '1'], ['2^n/n!', '0', 'e^x', '2'], ['1/2^n', '1', '0.5/(1-x)', '0.5']]) {
      const d = C.resolver({ an, n0 }).desarrollo; if (!d || d.f !== f || d.x0 !== x0) mal(`Series · desarrollo de ${an}: sale ${JSON.stringify(d)} y no ${f} en ${x0}`);
    }
    for (const [an, n0] of [['1/n', '1'], ['1/n^2', '1'], ['n/(n+1)', '1'], ['1/n!', '1']]) if (C.resolver({ an, n0 }).desarrollo) mal(`Series: ${an} desde ${n0} no es un desarrollo conocido`);
    if (fallos === antes) console.log(`  ✓ Series: ${C.ejemplos.length} ejemplos, criterio de la integral y errores`);
  }

  return async (browser) => {
    const { page, consola } = await pagina(browser, 1200, 900);
    await page.goto('file://' + path.join(publico, 'matematicas', 'series', 'index.html'));
    await page.waitForFunction(() => window.SeriesApp);
    await require('./comun/exportar.js')(page, mal, 'series', { lienzo: '#grafica', datos: true });
    const antes = fallos;
    const ver = (await page.locator('#ver').textContent()).trim();
    if (ver !== Version.de('series').current) mal(`Series: la página muestra la versión «${ver}», se esperaba ${Version.de('series').current}`);
    for (const e of C.ejemplos) {
      await page.evaluate((c) => SeriesApp.abrirEjemplo(c), e.clave);
      const r = await page.evaluate(() => ({ err: !document.querySelector('#error').hidden, pasos: document.querySelectorAll('#pasos li').length, mathml: document.querySelectorAll('#pasos math').length, dolar: /\$/.test(document.querySelector('#pasos').textContent), res: document.querySelectorAll('#resumen > div').length }));
      if (r.err || !r.pasos || !r.res) mal(`Series · ${e.clave}: falta el resultado o el desarrollo`);
      if (!r.mathml || r.dolar) mal(`Series · ${e.clave}: el desarrollo no sale en MathML`);
    }
    await page.fill('#f-an', '');
    if (await page.locator('#error').isHidden()) mal('Series: un término general vacío no muestra el error');
    await page.close();
    if (consola.length) mal('Series: consola del navegador:\n      ' + consola.join('\n      '));
    if (fallos === antes) console.log(`  ✓ Series: ${C.ejemplos.length} ejemplos en la página con MathML y errores, sin errores de consola`);
  };
};
