#!/usr/bin/env node
/* ===== Modo examen (F17.1) =====
   Sirve publico/ en http (el marco oculto no puede leer páginas file://) y comprueba /examen/ y /en/examen/:
   sin errores de consola; prepara un examen con ejercicios de varias herramientas sin tocar los datos guardados del
   alumno (ni «recientes» ni el estado de las herramientas); con las soluciones sale un 10 y con respuestas
   equivocadas un 0; el repaso enlaza con «#practica=<código>» y esa herramienta abre el mismo ejercicio (mismos
   resultados); «Repetir solo los fallados»; el examen sigue tras recargar; si se acaba el tiempo se entrega solo;
   el historial se guarda y se borra, y «Olvidar mis datos» de la portada borra examen e historial.
   Uso: node pruebas/examen.js   (comprobar.js lo llama con su navegador; necesita publico/ compilado) */
const fs = require('fs'), path = require('path'), http = require('http');
const publico = path.join(__dirname, '..', 'publico');
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', css: 'text/css', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
// herramientas con ejercicio determinista por código (las demás cambian con el estado de la página: ver SIN_SEMILLA en comprobar.js)
const POOL = ['fisica/gases', 'fisica/dinamica', 'economia/interes', 'quimica/ph', 'estadistica/intervalos', 'matematicas/derivadas'];

const servidor = () => new Promise((ok) => {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(publico, p);
    if (!f.startsWith(publico) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no existe'); }
    res.writeHead(200, { 'Content-Type': TIPOS[f.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(fs.readFileSync(f));
  }).listen(0, '127.0.0.1', () => ok(s));
});

async function examen(browser, { mal } = {}) {
  mal = mal || ((m) => { console.log('  ✗ ' + m); process.exitCode = 1; });
  const antes = process.exitCode, srv = await servidor(), base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), consola = [];
  const nueva = async (ruta) => {
    const pg = await ctx.newPage();
    pg.on('console', (m) => { if (m.type() === 'error') consola.push(`${ruta}: ${m.text()}`); });
    pg.on('pageerror', (e) => consola.push(`${ruta}: excepción: ${e.message}`));
    await pg.goto(base + ruta); return pg;
  };
  // deja solo estas herramientas marcadas y las asignaturas que correspondan
  const elige = (pg, rutas) => pg.evaluate((rs) => { for (const h of document.querySelectorAll('#ex-conf input[data-r]')) { h.checked = rs.includes(h.dataset.r); h.dispatchEvent(new Event('change', { bubbles: true })); } }, rutas);
  const empieza = async (pg, { n = 3, nivel = 'medio', tiempo = 'auto', rutas = POOL } = {}) => {
    await elige(pg, rutas); await pg.selectOption('#ex-n', String(n)); await pg.selectOption('#ex-nivel', nivel); await pg.selectOption('#ex-tiempo', tiempo);
    await pg.click('#ex-ini'); await pg.waitForSelector('#ex-curso:not([hidden]) .ex-q', { timeout: 60000 });
  };
  const rellena = (pg, modo) => pg.evaluate((m) => {
    const E = window.ExamenApp.examen;
    for (const inp of document.querySelectorAll('#ex-curso .ex-in')) {
      const q = E.preguntas[+inp.dataset.q], [pi, k] = inp.dataset.k.split('.'), p = q.ps[+pi];
      inp.value = m === 'bien' ? (p.tipo === 'texto' ? p.sol[0] : p.vals[+k].t.replace('·10^', 'e')) : m === 'mal' ? '123456789' : '';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, modo);
  const claves = (pg) => pg.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => !k.startsWith('simu-examen')).map((k) => [k, localStorage.getItem(k)])));
  // axe-core en las pantallas que se crean al vuelo (la página inicial ya la mira pruebas/accesibilidad.js)
  const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
  const accesible = async (pg, donde) => {
    if (!fs.existsSync(AXE)) return;
    for (const esquema of ['light', 'dark']) {
      await pg.emulateMedia({ colorScheme: esquema }); await pg.addScriptTag({ path: AXE });
      const r = await pg.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] }, rules: { region: { enabled: false } } })).violations.map((v) => v.id + ': ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')));
      if (r.length) mal(`Modo examen: accesibilidad (${donde}, ${esquema}): ${r.join('; ')}`);
    }
    await pg.emulateMedia({ colorScheme: 'light' });
  };
  try {
    // 1) la página, sus controles y que los datos del alumno no cambian al preparar el examen
    let pg = await nueva('/examen/');
    const n0 = await pg.evaluate(() => ({ chips: document.querySelectorAll('.ex-chip').length, herr: document.querySelectorAll('#ex-conf input[data-r]').length, h1: document.querySelector('h1').textContent }));
    if (n0.chips !== 7 || n0.herr < 100 || n0.h1 !== 'Modo examen') mal(`Modo examen: la configuración no sale entera (${JSON.stringify(n0)})`);
    await pg.evaluate(() => { localStorage.setItem('gases-v1', '{"centinela":1}'); localStorage.setItem('simu-recientes', '[{"r":"fisica/ondas","t":1}]'); localStorage.setItem('interes-v1', '{"otro":2}'); });
    const antesDatos = await claves(pg);
    await empieza(pg, { n: 5 });
    const despues = await claves(pg);
    if (JSON.stringify(antesDatos) !== JSON.stringify(despues)) mal(`Modo examen: al preparar el examen cambian los datos guardados del alumno:\n      antes ${JSON.stringify(antesDatos)}\n      después ${JSON.stringify(despues)}`);
    const q = await pg.evaluate(() => window.ExamenApp.examen.preguntas.map((x) => ({ r: x.r, c: x.codigo, e: x.enunciado.length, h: x.ps.length })));
    if (q.length !== 5 || q.some((x) => !x.e || !x.h)) mal(`Modo examen: ejercicios sin enunciado o sin huecos: ${JSON.stringify(q)}`);
    if (new Set(q.map((x) => x.r)).size !== 5) mal(`Modo examen: con cinco ejercicios de seis herramientas se repite alguna: ${q.map((x) => x.r)}`);
    if (!(await pg.$('#ex-reloj')) || !/^\d+:\d\d$/.test(await pg.textContent('#ex-reloj'))) mal('Modo examen: no sale el reloj');
    await accesible(pg, 'examen en curso');
    // 2) recargar sigue el examen y guarda lo escrito
    await pg.fill('#ex-curso .ex-in >> nth=0', '42');
    await pg.reload(); await pg.waitForSelector('#ex-curso:not([hidden]) .ex-q');
    if ((await pg.inputValue('#ex-curso .ex-in >> nth=0')) !== '42') mal('Modo examen: al recargar se pierde lo escrito');
    // 3) con las soluciones, un 10; el repaso enlaza al mismo ejercicio
    await rellena(pg, 'bien'); await pg.click('#ex-entrega'); await pg.waitForSelector('#ex-res:not([hidden]) .ex-nota');
    let res = await pg.evaluate(() => ({ nota: window.ExamenApp.examen.nota, texto: document.querySelector('.ex-ap').textContent, malas: document.querySelectorAll('#ex-res .ex-est.mal, #ex-res .ex-est.med').length }));
    if (res.nota !== 10 || res.texto !== 'Aprobado' || res.malas) mal(`Modo examen: con las soluciones no sale un 10 (${JSON.stringify(res)})`);
    await accesible(pg, 'resultado');
    const enlace = await pg.getAttribute('#ex-res .ex-ver >> nth=0', 'href'), cod = await pg.evaluate(() => window.ExamenApp.examen.preguntas[0].codigo), sol = await pg.evaluate(() => window.ExamenApp.examen.preguntas[0].ps.flatMap((p) => (p.vals ? p.vals.map((v) => v.t) : p.sol)));
    if (!enlace.endsWith('#practica=' + cod)) mal(`Modo examen: el repaso no enlaza con #practica=${cod}: ${enlace}`);
    const prac = await ctx.newPage(); prac.on('pageerror', (e) => consola.push(`práctica: ${e.message}`)); await prac.goto(new URL(enlace, base + '/examen/').href);
    await prac.waitForSelector('.prac', { timeout: 15000 });
    const igual = await prac.evaluate(() => ({ cod: window.PracticaApp.codigo, resp: window.PracticaApp.respuestas() }));
    if (igual.cod !== cod || igual.resp.join('|') !== sol.join('|')) mal(`Modo examen: el enlace de repaso no abre el mismo ejercicio (${cod}: ${sol.join('|')} ≠ ${igual.cod}: ${igual.resp.join('|')})`);
    await prac.close();
    // 4) respuestas equivocadas: 0; «Repetir solo los fallados» y «Repetir este examen»
    await pg.click('#ex-otra'); await empieza(pg, { n: 3 });
    await rellena(pg, 'mal'); await pg.evaluate(() => { const i = document.querySelector('#ex-curso .ex-in'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await pg.click('#ex-entrega'); const aviso = await pg.textContent('#ex-cont'); await pg.click('#ex-entrega'); await pg.waitForSelector('#ex-res:not([hidden]) .ex-nota');
    if (!/1 huecos sin contestar/.test(aviso)) mal(`Modo examen: no avisa de los huecos en blanco antes de entregar («${aviso}»)`);
    res = await pg.evaluate(() => ({ nota: window.ExamenApp.examen.nota, texto: document.querySelector('.ex-ap').textContent, fal: !document.querySelector('#ex-fal').disabled }));
    if (res.nota !== 0 || res.texto !== 'Suspenso' || !res.fal) mal(`Modo examen: con respuestas equivocadas no sale un 0 (${JSON.stringify(res)})`);
    await pg.click('#ex-fal'); await pg.waitForSelector('#ex-curso:not([hidden]) .ex-q');
    if ((await pg.$$('#ex-curso .ex-q')).length !== 3 || (await pg.$$eval('#ex-curso .ex-in', (xs) => xs.filter((x) => x.value).length)) !== 0) mal('Modo examen: «Repetir solo los fallados» no vuelve a plantear los ejercicios en blanco');
    // 5) se acaba el tiempo: se entrega solo (con la nota de lo contestado)
    await rellena(pg, 'bien'); await pg.evaluate(() => { window.ExamenApp.examen.inicio -= 1e7; });
    await pg.waitForSelector('#ex-res:not([hidden]) .ex-nota', { timeout: 5000 });
    res = await pg.evaluate(() => ({ nota: window.ExamenApp.examen.nota, porTiempo: window.ExamenApp.examen.porTiempo, texto: document.querySelector('.ex-nota p').textContent }));
    if (res.nota !== 10 || !res.porTiempo || !/Se acabó el tiempo/.test(res.texto)) mal(`Modo examen: al acabarse el tiempo no se entrega solo (${JSON.stringify(res)})`);
    // 6) historial y borrado
    await pg.reload(); await pg.waitForSelector('#ex-res:not([hidden]) .ex-nota');
    await pg.click('#ex-otra'); await pg.waitForSelector('#ex-conf:not([hidden])');
    if ((await pg.$$('#ex-lista li')).length !== 3) mal('Modo examen: el historial no recoge los tres exámenes entregados');
    await pg.click('#ex-borra'); if (!(await pg.$eval('#ex-hist', (e) => e.hidden))) mal('Modo examen: «Borrar el historial» no lo borra');
    // 7) sin ninguna herramienta
    await elige(pg, []); await pg.click('#ex-ini'); if (!(await pg.textContent('#ex-aviso')).includes('al menos una')) mal('Modo examen: no avisa de que no hay herramientas elegidas');
    // 8) por asignatura (#a=) y chips
    const pg2 = await nueva('/examen/#a=economia'); const marcadas = await pg2.evaluate(() => [...new Set([...document.querySelectorAll('#ex-conf input[data-r]:checked')].map((h) => h.dataset.r.split('/')[0]))]);
    if (marcadas.join() !== 'economia') mal(`Modo examen: #a=economia deja marcadas ${marcadas}`);
    await pg2.close();
    // 9) «Olvidar mis datos» de la portada borra el examen
    const pp = await nueva('/'); await pp.evaluate(() => { localStorage.setItem('simu-examen', '{}'); localStorage.setItem('simu-examen-historial', '[]'); localStorage.setItem('simu-recientes', '[{"r":"fisica/gases","t":' + Date.now() + '}]'); });
    await pp.reload(); await pp.click('#tu-espacio .olvida');
    if (await pp.evaluate(() => localStorage.getItem('simu-examen') || localStorage.getItem('simu-examen-historial'))) mal('Modo examen: «Olvidar mis datos» no borra el examen ni su historial');
    await pp.close(); await pg.close();
    // 10) en otros idiomas: la página existe, los ejercicios salen en ese idioma y se corrigen igual
    for (const [l, titulo, ok] of [['en', 'Exam mode', 'Passed'], ['fr', 'Mode examen', 'Réussi'], ['de', 'Prüfungsmodus', 'Bestanden']]) {
      const pl = await nueva(`/${l}/examen/`);
      if ((await pl.textContent('h1')) !== titulo) mal(`Modo examen (${l}): el título es «${await pl.textContent('h1')}»`);
      await empieza(pl, { n: 3, rutas: ['fisica/gases', 'economia/interes', 'estadistica/intervalos'] }); await rellena(pl, 'bien');
      await pl.click('#ex-entrega'); await pl.waitForSelector('#ex-res:not([hidden]) .ex-nota');
      const r = await pl.evaluate(() => ({ nota: window.ExamenApp.examen.nota, ap: document.querySelector('.ex-ap').textContent, enun: window.ExamenApp.examen.preguntas.map((q) => q.enunciado).join(' '), hrefs: [...document.querySelectorAll('.ex-ver')].map((a) => a.getAttribute('href')) }));
      if (r.nota !== 10 || r.ap !== ok) mal(`Modo examen (${l}): no sale un 10 con «${ok}» (${r.nota}, ${r.ap})`);
      if (/¿|\bmoles\b|préstamo|intervalo de confianza|\bcalcula\b/i.test(r.enun) && l !== 'es') mal(`Modo examen (${l}): los enunciados salen en español: ${r.enun.slice(0, 160)}`);
      if (r.hrefs.some((h) => !h.startsWith('../') || h.startsWith('../../'))) mal(`Modo examen (${l}): el repaso enlaza fuera del idioma: ${r.hrefs}`);
      await pl.evaluate(() => localStorage.removeItem('simu-examen')); await pl.close();
    }
  } catch (e) { mal('Modo examen: ' + e.message.split('\n')[0]); }
  if (consola.length) mal('Modo examen: consola del navegador:\n      ' + consola.join('\n      '));
  await ctx.close(); srv.close();
  return process.exitCode === antes;
}
module.exports = examen;
if (require.main === module) {
  const { chromium } = require('playwright');
  (async () => { const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) }); const ok = await examen(b); await b.close(); if (ok) console.log('  ✓ Modo examen: preparar, contestar, corregir, repasar, tiempo, historial e idiomas'); })();
}
