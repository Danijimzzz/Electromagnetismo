/* Comprobación de choques: cálculos en Node y la página en Chromium. node fuente/nueva.js
   la copia a pruebas/herramientas/<clave>.js; la carga pruebas/comprobar.js
   (node pruebas/comprobar.js --solo choques ejecuta solo esta).
   Cambia los valores de abajo por los de tus ejemplos, calculados a mano. */
module.exports = ({ fs, path, fuente, publico, args, mal: avisa, pagina }) => {
  let fallos = 0;
  const mal = (m) => { fallos++; avisa(m); };

  const C = require(path.join(fuente, 'choques', 'calculo.js'));
  {
    const antes = fallos, cerca = (a, b, tol, q) => { if (!(Math.abs(a - b) <= tol)) mal(`Choques · ${q}: ${a} en vez de ${b}`); };
    const r0 = (c) => C.ejemplos.find((e) => e.clave === c).sc;
    const r = (c) => C.resolver(C.ejemplos.find((e) => e.clave === c).sc);
    // valores calculados a mano
    const ve = (x, y, t, q) => { cerca(x[0], y[0], 1e-9, q + ' x'); cerca(x[1], y[1], 1e-9, q + ' y'); };
    ve(r('elastico-1d').w1, [1, 0], 0, 'elástico 1D, cuerpo 1'); ve(r('elastico-1d').w2, [4, 0], 0, 'elástico 1D, cuerpo 2');
    cerca(r('elastico-1d').perdida, 0, 1e-9, 'elástico: energía perdida');
    ve(r('coches').w1, [8, 0], 0, 'coches pegados'); cerca(r('coches').perdida, 120000, 1e-6, 'coches: energía perdida');
    ve(r('inelastico-1d').w1, [-0.5, 0], 0, 'inelástico e=0,5, cuerpo 1'); ve(r('inelastico-1d').w2, [2.5, 0], 0, 'inelástico e=0,5, cuerpo 2');
    cerca(r('inelastico-1d').perdida, 6.75, 1e-9, 'inelástico: energía perdida');
    ve(r('billar').w1, [0.5, -Math.sqrt(3) / 2], 0, 'billar, cuerpo 1'); ve(r('billar').w2, [1.5, Math.sqrt(3) / 2], 0, 'billar, cuerpo 2');
    cerca(r('billar').w1[0] * r('billar').w2[0] + r('billar').w1[1] * r('billar').w2[1], 0, 1e-9, 'billar: salen perpendiculares');
    // con radios: bolas iguales de 3 cm y b = 3 cm → sen α = 0,5, α = 30° (θ = 30°): sale lo mismo que «billar»
    const br = r('billar-radios'); cerca(br.th, 30, 1e-9, 'billar con radios: θ = 30°'); ve(br.w1, r('billar').w1, 0, 'billar con radios = billar, cuerpo 1'); ve(br.w2, r('billar').w2, 0, 'billar con radios = billar, cuerpo 2');
    // r₁ = 4 cm, r₂ = 2 cm, b = −3 cm: sen α = −0,5 → θ = −30°; inelástico e = 0,8: normal (cos30, −sen30)
    const bd = r('billar-radios-desiguales'); cerca(bd.th, -30, 1e-9, 'radios desiguales: θ = −30°');
    { const n = [Math.cos(Math.PI / 6), -0.5], u1n = 3 * n[0], w1n = (0.3 * u1n - 0.1 * 0.8 * u1n) / 0.4, w2n = (0.3 * u1n + 0.3 * 0.8 * u1n) / 0.4; ve(bd.w1, [w1n * n[0] + (3 - u1n * n[0]), w1n * n[1] - u1n * n[1]], 0, 'radios desiguales: w1'); cerca(bd.w2[0] * n[0] + bd.w2[1] * n[1], w2n, 1e-9, 'radios desiguales: w2 según la normal'); }
    // péndulo balístico: V = m·v/(m+M) = 4/2,01; h = V²/2g; cos θ = 1 − h/L; y al revés
    const b = r('balistico'); cerca(b.V, 4 / 2.01, 1e-9, 'balístico V'); cerca(b.h, (4 / 2.01) ** 2 / 19.6, 1e-9, 'balístico h'); cerca(b.th, Math.acos(1 - b.h / 1.5) * 180 / Math.PI, 1e-9, 'balístico θ'); cerca(b.th, 30.0835, 1e-3, 'balístico θ (a mano)');
    cerca(b.perdida / b.k0, 2 / 2.01, 1e-9, 'balístico: fracción perdida M/(m+M)');
    const bm = r('balistico-medida'); cerca(bm.v, 1.508 / 0.008 * Math.sqrt(2 * 9.8 * 0.2), 1e-6, 'balístico inverso v'); cerca(bm.th, Math.acos(0.8) * 180 / Math.PI, 1e-9, 'balístico inverso θ');
    const bt = C.resolver({ ...C.ejemplos.find((e) => e.clave === 'balistico-medida').sc, medida: 'th', th: String(bm.th) }); cerca(bt.v, bm.v, 1e-6, 'balístico: del ángulo da la misma v que de la altura');
    // explosión: 6 kg en reposo → 2 y 4 kg, w1 = 12 → w2 = −6 y E = 216 J; con energía: p = √(2μE) = 30
    const x1 = r('explosion-vel'); ve(x1.w2, [-6, 0], 0, 'explosión w2'); cerca(x1.liberada, 216, 1e-9, 'explosión E');
    const x2 = r('explosion-energia'); ve(x2.w1, [5, 30], 0, 'explosión con energía, w1'); ve(x2.w2, [5, -10], 0, 'explosión con energía, w2'); cerca(x2.liberada, 600, 1e-6, 'explosión con energía: E devuelta');
    for (const e of C.ejemplos.filter((q) => q.sc.modo === 'explosion')) { const q = r(e.clave); cerca(q.m1 * q.w1[0] + q.m2 * q.w2[0], q.M * q.v[0], 1e-9, 'explosión: momento x'); cerca(q.m1 * q.w1[1] + q.m2 * q.w2[1], q.M * q.v[1], 1e-9, 'explosión: momento y'); }
    for (const [sc, q] of [[{ ...C.ejemplos[0].sc, m1: '' }, 'falta la masa'], [{ ...C.ejemplos[0].sc, v1x: '-3' }, 'no se acercan'], [{ ...C.ejemplos[2].sc, e: '2' }, 'e fuera de rango'], [{ ...r0('balistico'), v: '1e6' }, 'bala que da la vuelta'], [{ ...r0('billar-radios'), b: '0,07' }, 'parámetro de impacto mayor que r1 + r2'], [{ ...r0('billar-radios'), r1: '0' }, 'radio cero'], [{ ...r0('billar-radios'), v1x: '0' }, 'sin velocidad relativa'], [{ ...r0('explosion-vel'), w1x: '0' , vx: '0' , m1: '0' }, 'masa cero']]) {
      let ok = false; try { C.resolver(sc); } catch (e) { ok = true; }
      if (!ok) mal(`Choques: ${q} no da error`);
    }
    if (fallos === antes) console.log(`  ✓ Choques: ${C.ejemplos.length} ejemplos y errores`);
  }

  return async (browser) => {
    const { page, consola } = await pagina(browser, 1200, 900);
    await page.goto('file://' + path.join(publico, 'fisica', 'choques', 'index.html'));
    await page.waitForFunction(() => window.ChoquesApp);
    const antes = fallos;
    const ver = (await page.locator('#ver').textContent()).trim();
    if (ver !== Version.de('choques').current) mal(`Choques: la página muestra la versión «${ver}», se esperaba ${Version.de('choques').current}`);
    for (const e of C.ejemplos) {
      await page.evaluate((c) => ChoquesApp.abrirEjemplo(c), e.clave);
      const r = await page.evaluate(() => ({ err: !document.querySelector('#error').hidden, pasos: document.querySelectorAll('#pasos li').length, mathml: document.querySelectorAll('#pasos math').length, dolar: /\$/.test(document.querySelector('#pasos').textContent), res: document.querySelectorAll('#resumen > div').length }));
      if (r.err || !r.pasos || !r.res) mal(`Choques · ${e.clave}: falta el resultado o el desarrollo`);
      if (!r.mathml || r.dolar) mal(`Choques · ${e.clave}: el desarrollo no sale en MathML`);
    }
    await page.fill('#f-m1', '0');
    if (await page.locator('#error').isHidden()) mal('Choques: una masa cero no muestra el error');
    await page.close();
    if (consola.length) mal('Choques: consola del navegador:\n      ' + consola.join('\n      '));
    if (fallos === antes) console.log(`  ✓ Choques: ${C.ejemplos.length} ejemplos en la página con MathML y errores, sin errores de consola`);
  };
};
