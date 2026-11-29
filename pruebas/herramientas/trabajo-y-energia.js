/* Comprobación de trabajo-y-energia: cálculos en Node y la página en Chromium. La carga pruebas/comprobar.js
   (node pruebas/comprobar.js --solo trabajo-y-energia ejecuta solo esta). */
module.exports = ({ fs, path, fuente, publico, args, mal: avisa, pagina }) => {
  let fallos = 0;
  const mal = (m) => { fallos++; avisa(m); };

  const Energia = require(path.join(fuente, 'trabajo-y-energia', 'fisica.js'));
  {
    // resultados comprobados a mano; la simulación debe conservar E = K + Ug + Ue + Q y llegar a la misma compresión
    const ESP = {
      'rampa-muelle': { vB: 9.0014, vC: 8.0837, x: 0.78901 },
      'sin-rozamiento': { vB: 6.2610, vC: 6.2610, x: 0.62610 },
      'para-llano': { vB: 9.0014, paraLlano: 8.2679 },
      'no-arranca': { quieto: true },
      'empujon': { vB: 1.2941, paraLlano: 0.42722 },
      'muelle-duro': { vB: 7.4361, vC: 7.3032, x: 0.18227 },
    };
    const antes = fallos;
    for (const e of Energia.ejemplos.filter((x) => !x.sc.modo)) {
      const r = Energia.resolver(e.sc).res, esp = ESP[e.clave];
      if (!esp) { mal(`Trabajo y energía: falta el resultado esperado de ${e.clave}`); continue; }
      for (const [k, v] of Object.entries(esp)) if (typeof v === 'number' ? !(Math.abs(r[k] - v) < 1e-4 * Math.max(1, Math.abs(v))) : r[k] !== v) mal(`Trabajo y energía · ${e.clave}: ${k} = ${r[k]}, se esperaba ${v}`);
      const sim = Energia.simular(e.sc, 20);
      const deriva = Math.max(...sim.puntos.map((q) => Math.abs(q.K + q.Ug + q.Ue + q.Q - sim.E0)));
      if (deriva > 1e-6 * Math.max(1, sim.E0)) mal(`Trabajo y energía · ${e.clave}: la simulación no conserva la energía (desvío ${deriva} J)`);
      if (esp.x !== undefined) { const xs = Math.max(...sim.puntos.map((q) => q.x)); if (Math.abs(xs - esp.x) > 1e-4) mal(`Trabajo y energía · ${e.clave}: compresión simulada ${xs}, analítica ${esp.x}`); }
    }
    // los otros modos, calculados a mano con g = 9,8
    const R = (c) => Energia.resolver(Energia.ejemplos.find((e) => e.clave === c).sc).res, cerca = (a, b, q) => { if (!(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)))) mal(`Trabajo y energía · ${q}: ${a} en vez de ${b}`); };
    const rm = R('rampa-muelle'); cerca(rm.hmin, (2 * 0.2 * 9.8 * 4) / (2 * 9.8 * (1 - 0.1 / Math.tan(Math.PI / 6))), 'altura mínima para llegar al muelle'); cerca(rm.mu2Para, rm.vB ** 2 / (2 * 9.8 * 4), 'μ₂ para pararse');
    const kx = Energia.resolver({ ...Energia.ejemplos[0].sc, xobj: '0,5' }).res; cerca(kx.kPara, (2 * rm.vC ** 2 - 2 * 0.2 * 2 * 9.8 * 0.5) / 0.25, 'k para comprimir 0,5 m');
    const rj = R('rizo-justo'); cerca(rj.hmin, 5, 'rizo h mínima = 5R/2'); cerca(rj.vArriba, Math.sqrt(2 * 9.8 * 6 - 4 * 9.8 * 2), 'rizo v arriba'); cerca(rj.Narriba, 0.5 * ((2 * 9.8 * 6 - 4 * 9.8 * 2) / 2 - 9.8), 'rizo N arriba');
    const rd = R('rizo-despega'); if (rd.completa) mal('Trabajo y energía: desde 4 m un rizo de 2 m no debería completarse'); cerca(rd.ydesp, (2 * 4 + 2) / 3, 'rizo altura de despegue (2h + R)/3');
    const pe = R('pendulo'); cerca(pe.vAbajo, Math.sqrt(9.8), 'péndulo v abajo'); cerca(pe.Tabajo, 0.2 * 9.8 * 2, 'péndulo T = mg(3 − 2cos θ₀)'); cerca(pe.vEn, Math.sqrt(9.8 - 2 * 9.8 * (1 - Math.cos(Math.PI / 6))), 'péndulo v a 30°');
    const pv = R('pendulo-vuelta'); if (!pv.vuelta) mal('Trabajo y energía: a 7 m/s el péndulo de 0,8 m debería dar la vuelta'); cerca(pv.vArriba, Math.sqrt(49 - 4 * 9.8 * 0.8), 'péndulo v arriba');
    const mo = R('montana'); cerca(mo.v[0], Math.sqrt(4 + 2 * 9.8 * 22), 'montaña rusa v en el punto 2'); if (mo.llega !== 6) mal('Trabajo y energía: la montaña rusa debería llegar al final');
    const fv = R('fuerza-variable'); cerca(fv.W, 110, 'trabajo = área'); cerca(fv.v, Math.sqrt(55), 'velocidad final'); cerca(fv.Pmedia, 110 / 3, 'potencia media');
    // TE-1: rizo con rozamiento (solución cerrada contrastada con la integración numérica en φ) y péndulo con F_r
    {
      const rr = Energia.resolver(Energia.ejemplos.find((e) => e.clave === 'rizo-rozamiento').sc), g = 9.8, Rr = 2, mu = 0.05, h = 8, a1 = 0.6 * Rr, tg = Math.tan(40 * Math.PI / 180);
      const uA = 2 * g * h * (1 - mu / tg) - 2 * mu * g * a1; cerca(rr.res.vAbajo, Math.sqrt(uA), 'rizo con rozamiento: v abajo');
      // integración independiente de d(v²)/dφ = −2μ v² − 2 g R (sen φ + μ cos φ) con RK4
      let u = uA, ph = 0; const dp = 1e-4, F = (p, w) => -2 * mu * w - 2 * g * Rr * (Math.sin(p) + mu * Math.cos(p)), N = (p, w) => w / Rr + g * Math.cos(p);
      let top = null, fallo = null; while (ph < 2 * Math.PI && !fallo) { const k1 = F(ph, u), k2 = F(ph + dp / 2, u + dp / 2 * k1), k3 = F(ph + dp / 2, u + dp / 2 * k2), k4 = F(ph + dp, u + dp * k3); u += dp / 6 * (k1 + 2 * k2 + 2 * k3 + k4); ph += dp; if (top === null && ph >= Math.PI) top = u; if (N(ph, u) < 0) fallo = ph; }
      if (!rr.res.completa || fallo) mal(`Trabajo y energía: el rizo con rozamiento de ejemplo debería completarse (despegue numérico ${fallo})`);
      cerca(rr.res.vArriba ** 2, top, 'rizo con rozamiento: v² arriba (cerrada = RK4)'); cerca(rr.res.Narriba, 0.5 * (top / Rr - g), 'rizo con rozamiento: N arriba');
      if (!(rr.res.vueltas > 1)) mal(`Trabajo y energía: con μ = 0,05 y h = 8 m debería dar más de una vuelta en el anillo (${rr.res.vueltas})`);
      // con rozamiento hace falta más altura que 5R/2, y justo en h mínima el rizo se completa; un poco por debajo, no
      const rm = Energia.resolver({ modo: 'rizo', m: '0,5', g: '9,8', h: '8', R: '2', v0: '', mu: '0,1' }).res; if (!(rm.hmin > 5)) mal(`Trabajo y energía: con rozamiento la altura mínima debe superar 5R/2 (${rm.hmin})`);
      for (const [dh, ok] of [[1.001, true], [0.99, false]]) { const q = Energia.resolver({ modo: 'rizo', m: '0,5', g: '9,8', h: String(rm.hmin * dh), R: '2', v0: '', mu: '0,1' }).res; if (!!q.completa !== ok) mal(`Trabajo y energía: con h = ${dh}·h_mín el rizo ${ok ? 'debería' : 'no debería'} completarse`); }
      // la simulación con rozamiento disipa: K + Ug + Q = E₀ (Q es lo que falta) y nunca sube de la energía inicial
      const sr = rr.sim, dq = Math.max(...sr.puntos.map((q) => Math.abs(q.K + q.Ug + q.Q - sr.E0))); if (dq > 1e-6 * sr.E0) mal(`Trabajo y energía: rizo con rozamiento, la energía no cuadra (${dq})`);
      const sinRoz = Energia.resolver({ ...Energia.ejemplos.find((e) => e.clave === 'rizo-rozamiento').sc, mu: '0' }).res; if (sinRoz.vueltas !== undefined) mal('Trabajo y energía: con μ = 0 no debe salir el recuento de vueltas');
      if (Energia.resolver({ modo: 'rizo', m: '1', g: '9,8', h: '3', R: '1', v0: '', mu: '1' }).res.quieto !== true) mal('Trabajo y energía: con μ = 1 el carrito no debe arrancar en la rampa de 40°');
      // péndulo lanzado: vueltas completas = pasadas por lo más alto que da la simulación
      for (const Fr of ['0,15', '0,2', '0,4']) { const pp = Energia.resolver({ modo: 'pendulo', m: '0,2', g: '9,8', L: '0,8', th0: '', th: '', v0: '8', Fr }), mx = Math.max(...pp.sim.puntos.map((q) => Math.abs(q.s))), tops = Math.floor((mx + Math.PI) / (2 * Math.PI) + 1e-9);
        if (pp.res.vueltas !== tops) mal(`Trabajo y energía: péndulo con F_r = ${Fr}: ${pp.res.vueltas} vueltas, la simulación pasa ${tops} veces por arriba`); }
      cerca(R('pendulo-rozamiento').vueltas, 2, 'péndulo con rozamiento: 2 vueltas (0,5·0,2·64 − 2,5·0,2·9,8·0,8 = 2,48 J; F_r π L = 0,5027 J)');
      // soltado con rozamiento: ½ m v² = m g L (1 − cos θ₀) − F_r L θ₀
      const ps = Energia.resolver({ modo: 'pendulo', m: '0,2', g: '9,8', L: '1', th0: '60', th: '', v0: '', Fr: '0,1' }).res; cerca(ps.vAbajo, Math.sqrt(2 * 9.8 * 0.5 - 2 * 0.1 * Math.PI / 3 / 0.2), 'péndulo soltado con rozamiento: v abajo');
      let ok = false; try { Energia.resolver({ modo: 'pendulo', m: '0,2', g: '9,8', L: '1', th0: '10', th: '', v0: '', Fr: '5' }); } catch (e) { ok = true; } if (!ok) mal('Trabajo y energía: un rozamiento enorme en un péndulo soltado debe dar error');
    }
    // TE-3: curva de potencial
    {
      const cercaT = (a, b, tol, q) => { if (!(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)))) mal(`Trabajo y energía · ${q}: ${a} en vez de ${b}`); };
      const pm = R('pozo-muelle'); cercaT(pm.regiones[0].b, Math.sqrt(2 * 4 / 200), 1e-12, 'muelle: amplitud √(2E/k)'); cercaT(pm.regiones[0].T, 2 * Math.PI * Math.sqrt(0.5 / 200), 1e-6, 'muelle: periodo 2π√(m/k)'); cercaT(pm.regiones[0].vmax, Math.sqrt(2 * 4 / 0.5), 1e-12, 'muelle: velocidad máxima'); cercaT(pm.F0, -200 * 0.1, 1e-12, 'muelle: F en x₀'); cercaT(pm.v0, Math.sqrt(2 * (4 - 0.5 * 200 * 0.01) / 0.5), 1e-12, 'muelle: v en x₀');
      const pd = R('pozo-doble'); if (pd.regiones.length !== 2) mal('Trabajo y energía: con E = −2 el doble pozo tiene dos regiones'); cercaT(pd.regiones[1].a ** 2, (4 - Math.sqrt(16 - 8)) / 2, 1e-12, 'doble pozo: x² del punto de retorno interior'); cercaT(pd.regiones[1].b ** 2, (4 + Math.sqrt(16 - 8)) / 2, 1e-12, 'doble pozo: x² del exterior'); cercaT(pd.Emin, -4, 1e-12, 'doble pozo: U mínima = −b²/4a'); cercaT(pd.F0, -(4 * 1.6 ** 3 - 8 * 1.6), 1e-12, 'doble pozo: F = −dU/dx');
      const pb = R('pozo-barrera'); if (pb.regiones.length !== 1) mal('Trabajo y energía: con E = 1 el doble pozo tiene una sola región'); cercaT(pb.regiones[0].b ** 2, (4 + Math.sqrt(16 + 4)) / 2, 1e-12, 'doble pozo por encima de la barrera'); cercaT(pb.v0, Math.sqrt(2 * 1), 1e-12, 'v en x₀ = 0 (K = E)');
      const lj = R('lennard-jones'); const z = (1 + Math.sqrt(0.5)) / 2, zm = (1 - Math.sqrt(0.5)) / 2; cercaT(lj.regiones[0].a, z ** (-1 / 6), 1e-12, 'LJ: r₁'); cercaT(lj.regiones[0].b, zm ** (-1 / 6), 1e-12, 'LJ: r₂'); cercaT(lj.regiones[0].vmax, Math.sqrt(2 * (-0.5 + 1)), 1e-12, 'LJ: velocidad máxima en el mínimo');
      const lu = (r) => 4 * ((1 / r) ** 12 - (1 / r) ** 6); cercaT(lu(lj.regiones[0].a), -0.5, 1e-9, 'LJ: U(r₁) = E'); cercaT(lu(lj.regiones[0].b), -0.5, 1e-9, 'LJ: U(r₂) = E');
      // el periodo de LJ contrastado con una integración numérica distinta (trapecio en la variable r con corte en los extremos)
      { const a = lj.regiones[0].a, b = lj.regiones[0].b, n = 400000; let I = 0; for (let i = 0; i < n; i++) { const r = a + (b - a) * (i + 0.5) / n, K = -0.5 - lu(r); if (K > 0) I += (b - a) / n / Math.sqrt(2 * K); } cercaT(lj.regiones[0].T, 2 * I, 5e-3, 'LJ: periodo (integral directa)'); }
      const ll = R('lennard-jones-libre'); if (ll.ligada || isFinite(ll.regiones[0].b)) mal('Trabajo y energía: LJ con E > 0 no está ligado'); cercaT(ll.vInf, 1, 1e-12, 'LJ: v en el infinito = √(2E/m)');
      for (const sc of [{ modo: 'potencial', tipo: 'armonico', m: '1', k: '10', E: '-1' }, { modo: 'potencial', tipo: 'doble', m: '1', a: '1', b: '4', E: '-5' }, { modo: 'potencial', tipo: 'lj', m: '1', eps: '1', sigma: '1', E: '-2' }, { modo: 'potencial', tipo: 'doble', m: '1', a: '1', b: '4', E: '-2', x0: '0' }, { modo: 'potencial', tipo: 'armonico', m: '0', k: '10', E: '1' }]) { let e2 = false; try { Energia.resolver(sc); } catch (e) { e2 = true; } if (!e2) mal(`Trabajo y energía: ${JSON.stringify(sc)} debería dar error`); }
    }
    for (const c of ['rizo-justo', 'pendulo', 'montana']) { const sm = Energia.resolver(Energia.ejemplos.find((e) => e.clave === c).sc).sim; const dv = Math.max(...sm.puntos.map((q) => Math.abs(q.K + q.Ug - sm.E0))); if (dv > 1e-6 * sm.E0) mal(`Trabajo y energía · ${c}: la animación no conserva la energía (${dv} J)`); }
    if (fallos === antes) console.log(`  ✓ Trabajo y energía: ${Energia.ejemplos.length} ejemplos con los resultados esperados (rampa, al revés, rizo, péndulo, montaña rusa y fuerza variable) y la energía conservada en la simulación`);
  }

  return async (browser) => {
    {
      const { page, consola } = await pagina(browser, 1200, 900);
      await page.goto('file://' + path.join(publico, 'fisica', 'trabajo-y-energia', 'index.html'));
      await page.waitForFunction(() => window.EnergiaApp);
      const antes = fallos;
      const verE = (await page.locator('#ver').textContent()).trim();
      if (verE !== Version.de('trabajo-y-energia').current) mal(`Trabajo y energía: la página muestra la versión «${verE}», se esperaba ${Version.de('trabajo-y-energia').current}`);
      for (const e of Energia.ejemplos) {
        await page.evaluate((c) => { EnergiaApp.abrirEjemplo(c); EnergiaApp.ir(EnergiaApp.fin() / 2); EnergiaApp.ir(EnergiaApp.fin()); }, e.clave);
        if ((await page.locator('#pasos li').count()) < 2) mal(`Trabajo y energía · ${e.clave}: no aparece el desarrollo`);
      }
      await page.evaluate(() => EnergiaApp.abrirEjemplo('rampa-muelle'));
      await page.click('#play'); await page.waitForTimeout(300); await page.click('#play');
      await page.fill('#c-m', 'x');
      if (await page.locator('#error').isHidden()) mal('Trabajo y energía: una masa no numérica no muestra el error');
      await page.close();
      if (consola.length) mal('Trabajo y energía: consola del navegador:\n      ' + consola.join('\n      '));
      if (fallos === antes) console.log(`  ✓ Trabajo y energía: ${Energia.ejemplos.length} ejemplos, animación y errores de datos sin errores de consola`);
    }
  };
};
