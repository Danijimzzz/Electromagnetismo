/* =====================================================================
   Modo examen (F17.1): la página /examen/. Lo lee portal.js (cuerpo, CSS y SCRIPT) y la escribe en publico/examen/.
   Un examen es una lista de ejercicios inventados de las herramientas que elige el alumno: cada uno sale de una
   semilla y un nivel (el mismo código «M-4F7K2» del modo práctica), con tiempo, sin ver la solución y con nota al
   entregar. Todo en el navegador (sin cuentas ni envíos).
   Cómo saca los ejercicios: no repite ninguna física. Abre cada herramienta en un marco oculto (name «simu-examen»,
   el mismo origen) y le pide a su modo práctica (`PracticaApp.exporta(código)`, en practica.js) el enunciado y los
   huecos con su valor y su tolerancia. Mientras dura la preparación guarda una copia de localStorage y la restaura
   al acabar, para que los datos guardados del alumno no cambien (las herramientas escriben su estado al inventar).
   Se corrige aquí con la misma lectura de números y la misma tolerancia que el modo práctica. El repaso enlaza a la
   herramienta con «#practica=<código>», que abre ese mismo ejercicio con su desarrollo.
   Guarda: simu-examen (el examen en curso o el último), simu-examen-historial (las últimas notas) y, solo mientras
   se prepara, sessionStorage['simu-examen-copia'] (para recuperar los datos si se cierra a medias).
   Pruebas: pruebas/examen.js (necesita http: el marco no puede leer páginas file://).
   ===================================================================== */
const Catalogo = require('./catalogo.js');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// las herramientas que pueden entrar en un examen: las que tienen modo práctica (todas menos la Tabla periódica y Electrostática)
const SIN_EXAMEN = ['quimica/tabla-periodica', 'electromagnetismo/electrostatica'];
const asignaturas = () => Catalogo.asignaturas.map((a) => ({ a, hs: a.herramientas.filter((h) => h.disponible && !SIN_EXAMEN.includes(`${a.clave}/${h.clave}`)) })).filter((x) => x.hs.length);

const CSS = `
.ex-card { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:18px clamp(14px,2.4vw,22px); margin:0 0 18px }
.ex-card h2 { margin:0 0 12px; font:600 19px var(--f-ui) }
.ex-card h3 { margin:16px 0 8px; font:600 12px var(--f-ui); letter-spacing:.06em; text-transform:uppercase; color:var(--muted) }
fieldset.ex-set { border:0; padding:0; margin:0 0 12px; min-width:0 } fieldset.ex-set legend { padding:0; margin:0 0 8px; font:600 13px var(--f-ui); color:var(--muted) }
.ex-asig { display:flex; flex-wrap:wrap; gap:8px }
.ex-chip { font:500 14px var(--f-ui); color:var(--ink); background:var(--bg); border:1px solid var(--line); border-radius:99px; padding:6px 14px; cursor:pointer }
.ex-chip:hover { border-color:var(--c) } .ex-chip[aria-pressed=true] { background:color-mix(in srgb,var(--c) 16%,var(--panel)); border-color:var(--c); font-weight:600 }
.ex-chip:focus-visible, .ex-btn:focus-visible, .ex-sel:focus-visible, .ex-in:focus-visible { outline:2px solid var(--accent); outline-offset:1px }
.ex-herr { margin:0 0 14px } .ex-herr summary { cursor:pointer; font:600 14px var(--f-ui); color:var(--accent) }
.ex-grupo { margin:12px 0 0; padding:0 0 0 10px; border-left:3px solid var(--c) } .ex-grupo h3 { margin:0 0 6px }
.ex-grupo div { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr)); gap:4px 14px } .ex-grupo label { font-size:13.5px; display:flex; gap:6px; align-items:center }
.ex-fila { display:flex; flex-wrap:wrap; gap:12px 22px; margin:0 0 16px } .ex-fila label { display:flex; flex-direction:column; gap:4px; font:600 13px var(--f-ui); color:var(--muted) }
.ex-sel { font:14px var(--f-ui); color:var(--ink); background:var(--bg); border:1px solid var(--line); border-radius:8px; padding:7px 10px; min-width:11em }
.ex-btn { font:600 14px var(--f-ui); color:var(--ink); background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:8px 16px; cursor:pointer } .ex-btn:hover { border-color:var(--accent); color:var(--accent) }
.ex-btn.ex-pri { background:var(--accent); border-color:var(--accent); color:var(--panel) } .ex-btn.ex-pri:hover { filter:brightness(1.08); color:var(--panel) } .ex-btn[disabled] { opacity:.5; cursor:default }
.ex-aviso { margin:10px 0 0; min-height:1.4em; font-weight:600; color:#b3261e } .ex-aviso:empty { display:none }
:root[data-theme="dark"] .ex-aviso { color:#ef6a5a } @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ex-aviso { color:#ef6a5a } }
.ex-hist { list-style:none; margin:0; padding:0; display:grid; gap:6px } .ex-hist li { display:flex; flex-wrap:wrap; gap:4px 14px; align-items:baseline; font-size:14px; padding:6px 0; border-top:1px dashed var(--line) } .ex-hist li:first-child { border-top:0 }
.ex-hist b { font-variant-numeric:tabular-nums; min-width:5.5em } .ex-hist small { color:var(--muted); font-size:12.5px }
.ex-prep { text-align:center; padding:30px 16px } .ex-prep progress { width:min(360px,100%); height:10px; accent-color:var(--accent) }
.ex-barra { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; align-items:center; gap:8px 22px; background:var(--panel); border:1px solid var(--accent); border-radius:12px; padding:10px 16px; margin:0 0 16px; box-shadow:0 4px 14px rgba(0,0,0,.08) }
.ex-barra .ex-reloj { font:600 22px var(--f-ui); font-variant-numeric:tabular-nums } .ex-barra .ex-reloj.poco { color:#b3261e }
:root[data-theme="dark"] .ex-barra .ex-reloj.poco { color:#ef6a5a } @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ex-barra .ex-reloj.poco { color:#ef6a5a } }
.ex-barra small { color:var(--muted); font-size:13px } .ex-barra .ex-btn { margin-left:auto }
.ex-q { background:var(--panel); border:1px solid var(--line); border-left:4px solid var(--c); border-radius:4px 12px 12px 4px; padding:14px clamp(12px,2vw,20px); margin:0 0 14px }
.ex-q h2 { display:flex; align-items:center; flex-wrap:wrap; gap:4px 10px; margin:0 0 8px; font:600 16px var(--f-ui) } .ex-q h2 .n { display:grid; place-items:center; width:28px; height:28px; border-radius:50%; background:var(--c); color:var(--panel); font-size:14px }
.ex-q h2 small { color:var(--muted); font-weight:500; font-size:13px }
.ex-enun { margin:0 0 10px; line-height:1.55 } .ex-enun .ex-datos { margin:6px 0 0; padding-left:20px; font-size:14px; columns:2 260px } .ex-enun pre { margin:2px 0; font:13px var(--f-mono,ui-monospace,monospace); white-space:pre-wrap }
.ex-p { display:grid; gap:8px; margin:0 } .ex-p > div { display:grid; grid-template-columns:minmax(120px,max-content) minmax(0,1fr); gap:4px 12px; align-items:baseline } .ex-p .et { color:var(--muted); font-size:13px } .ex-p .val { line-height:2.1 }
@media (max-width:560px) { .ex-p > div { grid-template-columns:minmax(0,1fr) } }
.ex-in { font:13.5px var(--f-mono,ui-monospace,monospace); color:var(--ink); background:var(--bg); border:1px solid var(--line); border-radius:6px; padding:3px 6px; width:7.5em; margin:0 2px } .ex-in.ancha { width:min(100%,22em) }
.ex-in.bien { border-color:#1d8a5b; box-shadow:0 0 0 1px #1d8a5b } .ex-in.mal { border-color:#c0392b; box-shadow:0 0 0 1px #c0392b }
.ex-nota { display:flex; flex-wrap:wrap; align-items:center; gap:8px 28px } .ex-nota .num { font:700 clamp(40px,8vw,56px)/1 var(--f-ui); font-variant-numeric:tabular-nums; color:var(--accent) } .ex-nota .num small { font-size:.4em; color:var(--muted); font-weight:600 }
.ex-nota .ex-ap { font:700 15px var(--f-ui); padding:4px 14px; border-radius:99px; background:#d9f2e6; color:#0f6a43 } .ex-nota .ex-ap.no { background:#fbe0dc; color:#9b2418 }
:root[data-theme="dark"] .ex-nota .ex-ap { background:#16372b; color:#6fd9a8 } :root[data-theme="dark"] .ex-nota .ex-ap.no { background:#3d1a16; color:#ff9a8b }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ex-nota .ex-ap { background:#16372b; color:#6fd9a8 } :root:not([data-theme="light"]) .ex-nota .ex-ap.no { background:#3d1a16; color:#ff9a8b } }
.ex-nota p { margin:0; color:var(--muted) }
.ex-por { display:grid; gap:8px; margin:0; padding:0; list-style:none } .ex-por li { display:grid; grid-template-columns:minmax(120px,200px) minmax(0,1fr) 4em; gap:10px; align-items:center; font-size:14px } .ex-por progress { width:100%; height:10px; accent-color:var(--c) } .ex-por b { font-variant-numeric:tabular-nums; text-align:right }
.ex-q .ex-est { margin-left:auto; font:700 13px var(--f-ui); padding:2px 10px; border-radius:99px; background:#d9f2e6; color:#0f6a43 } .ex-q .ex-est.mal { background:#fbe0dc; color:#9b2418 } .ex-q .ex-est.med { background:#fdf0cc; color:#7a5400 }
:root[data-theme="dark"] .ex-q .ex-est { background:#16372b; color:#6fd9a8 } :root[data-theme="dark"] .ex-q .ex-est.mal { background:#3d1a16; color:#ff9a8b } :root[data-theme="dark"] .ex-q .ex-est.med { background:#3a2f10; color:#f3cc6a }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ex-q .ex-est { background:#16372b; color:#6fd9a8 } :root:not([data-theme="light"]) .ex-q .ex-est.mal { background:#3d1a16; color:#ff9a8b } :root:not([data-theme="light"]) .ex-q .ex-est.med { background:#3a2f10; color:#f3cc6a } }
.ex-rev { width:100%; border-collapse:collapse; margin:4px 0 10px; font-size:14px } .ex-rev th, .ex-rev td { text-align:left; padding:5px 10px 5px 0; border-top:1px dashed var(--line); vertical-align:baseline } .ex-rev th { font-weight:600; color:var(--muted); border-top:0; font-size:12.5px }
.ex-rev td.bien { color:#11693f; font-weight:600 } .ex-rev td.mal { color:#c0392b }
:root[data-theme="dark"] .ex-rev td.bien { color:#4cc48e } :root[data-theme="dark"] .ex-rev td.mal { color:#ef6a5a } @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ex-rev td.bien { color:#4cc48e } :root:not([data-theme="light"]) .ex-rev td.mal { color:#ef6a5a } }
.ex-acc { display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 0 } .ex-q a.ex-ver { font-weight:600; color:var(--accent); text-decoration:underline }
.ex-como { color:var(--muted); max-width:760px } .ex-como h2 { color:var(--ink); font:600 17px var(--f-ui); margin:0 0 8px } .ex-como ol { margin:0; padding-left:20px } .ex-como li { margin:4px 0 }
.ex-marco { position:fixed; left:-9999px; top:0; width:1200px; height:900px; border:0 }
@media print { .ex-barra, .ex-acc, #ex-conf, #ex-hist, .ex-como { display:none !important } }
`;

const cuerpo = () => {
  const chips = asignaturas().map(({ a }) => `<button type="button" class="ex-chip" data-a="${esc(a.clave)}" aria-pressed="true" style="--cl:${a.color};--co:${a.colorOscuro}">${esc(a.nombre)}</button>`).join('\n');
  const grupos = asignaturas().map(({ a, hs }) => `<div class="ex-grupo" data-a="${esc(a.clave)}" style="--cl:${a.color};--co:${a.colorOscuro}"><h3>${esc(a.nombre)}</h3><div>${hs.map((h) => `<label><input type="checkbox" data-r="${esc(a.clave)}/${esc(h.clave)}" data-n="${esc(h.nombre)}" data-asig="${esc(a.nombre)}" data-cl="${esc(a.color)}" data-co="${esc(a.colorOscuro)}" checked> ${esc(h.nombre)}</label>`).join('')}</div></div>`).join('\n');
  return `<main style="--cl:#0d6b66;--co:#4dbcb0">
<div class="crumb"><a href="../">Inicio</a> / Modo examen</div>
<h1>Modo examen</h1>
<p class="sub">Un examen con ejercicios inventados de las herramientas que elijas: con tiempo, sin ver la solución y con nota al entregar. Todo se queda en tu navegador, sin cuentas.</p>
<section class="ex-card" id="ex-conf" aria-labelledby="ex-t-conf">
<h2 id="ex-t-conf">Prepara tu examen</h2>
<fieldset class="ex-set"><legend>Asignaturas</legend><div class="ex-asig">
${chips}
</div></fieldset>
<details class="ex-herr"><summary>Elegir herramientas concretas</summary>
${grupos}
</details>
<div class="ex-fila">
<label>Número de ejercicios<select class="ex-sel" id="ex-n"><option value="3">3</option><option value="5" selected>5</option><option value="8">8</option><option value="10">10</option><option value="15">15</option></select></label>
<label>Nivel<select class="ex-sel" id="ex-nivel"><option value="facil">Fácil</option><option value="medio" selected>Medio</option><option value="dificil">Difícil</option><option value="mezcla">Mezclado</option></select></label>
<label>Tiempo<select class="ex-sel" id="ex-tiempo"><option value="auto" selected>Recomendado (6 minutos por ejercicio)</option><option value="0">Sin límite</option><option value="15">15 minutos</option><option value="30">30 minutos</option><option value="60">60 minutos</option><option value="90">90 minutos</option><option value="120">120 minutos</option></select></label>
</div>
<button type="button" class="ex-btn ex-pri" id="ex-ini">Empezar el examen</button>
<p class="ex-aviso" id="ex-aviso" role="alert"></p>
</section>
<section class="ex-card" id="ex-hist" aria-labelledby="ex-t-hist" hidden>
<h2 id="ex-t-hist">Tus últimos exámenes</h2>
<ul class="ex-hist" id="ex-lista"></ul>
<p><button type="button" class="ex-btn" id="ex-borra">Borrar el historial</button></p>
</section>
<section class="ex-card ex-prep" id="ex-prep" hidden aria-live="polite"><p id="ex-prep-t"></p><progress id="ex-prog" max="1" value="0" aria-label="Progreso"></progress></section>
<section id="ex-curso" hidden aria-label="Examen"></section>
<section id="ex-res" hidden aria-label="Resultado"></section>
<section class="ex-como ex-card" aria-labelledby="ex-t-como">
<h2 id="ex-t-como">Cómo funciona</h2>
<ol>
<li>Elige las asignaturas (o las herramientas) y cuántos ejercicios, de qué nivel y con cuánto tiempo.</li>
<li>La web inventa los ejercicios con las mismas herramientas de siempre: cada uno tiene su código, así que puedes repetirlo luego en el modo práctica.</li>
<li>Resuelve con calma y escribe los resultados en las unidades que pide cada uno. Si se acaba el tiempo, el examen se entrega solo.</li>
<li>Al entregar ves tu nota, el repaso de cada ejercicio con la solución y un enlace al desarrollo paso a paso en la herramienta.</li>
</ol>
</section>
</main>`;
};

const SCRIPT = `(() => {
  const K = 'simu-examen', KH = 'simu-examen-historial', KC = 'simu-examen-copia', MAXH = 12;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const lang = document.documentElement.lang || 'es', punto = /^(en|zh|ja)/.test(lang);
  const num = (x, d = 1) => { const t = x.toFixed(d); return punto ? t : t.replace('.', ','); };
  const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  const url = (r) => ((window.__TRAD && !window.__TRAD.has(r)) ? '../' : '') + '../' + r + '/';
  // lectura de lo que escribe el alumno y tolerancia: las de practica.js (12,5 · 1.2e-3 · 1,2·10^-3 · −3/4)
  const leeAlumno = (s) => {
    let t = String(s).trim().replace(/\\s+/g, '').replace(/[−–]/g, '-').replace(/,/g, '.');
    if (!t) return null;
    t = t.replace(/(?:·|\\*|x|×)10\\^?\\(?(-?\\d+)\\)?$/i, 'e$1');
    if (/^-?\\d*\\.?\\d+(e-?\\d+)?\\/-?\\d*\\.?\\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return b ? a / b : null; }
    return /^-?(\\d+\\.?\\d*|\\.\\d+)(e[+-]?\\d+)?$/i.test(t) ? Number(t) : null;
  };
  const norma = (s) => String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/\\^/g, '').replace(/\\s+/g, '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
  const NIVELES = { facil: 'F', medio: 'M', dificil: 'D' };
  const mm = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

  // ---------- configuración ----------
  const herr = () => $$('#ex-conf input[data-r]');
  const chips = () => $$('#ex-conf .ex-chip');
  const sincChips = () => { for (const c of chips()) { const hs = herr().filter((h) => h.dataset.r.startsWith(c.dataset.a + '/')); c.setAttribute('aria-pressed', String(hs.some((h) => h.checked))); } };
  for (const c of chips()) c.addEventListener('click', () => { const on = c.getAttribute('aria-pressed') !== 'true'; for (const h of herr()) if (h.dataset.r.startsWith(c.dataset.a + '/')) h.checked = on; sincChips(); });
  for (const h of herr()) h.addEventListener('change', sincChips);
  // «#a=fisica» (o varias, separadas por comas) deja solo esas asignaturas
  { const m = /[#&]a=([^&]+)/.exec(location.hash); if (m) { const k = decodeURIComponent(m[1]).split(','); for (const h of herr()) h.checked = k.includes(h.dataset.r.split('/')[0]); sincChips(); } }
  const aviso = (t) => { $('#ex-aviso').textContent = t || ''; };

  // ---------- preparar los ejercicios (marcos ocultos) ----------
  const copia = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('simu-examen')) o[k] = localStorage.getItem(k); } } catch (e) { /* sin almacenamiento */ } return o; };
  const restaura = (o) => { try { for (const k of Object.keys(localStorage)) if (!k.startsWith('simu-examen') && !(k in o)) localStorage.removeItem(k); for (const k in o) if (localStorage.getItem(k) !== o[k]) localStorage.setItem(k, o[k]); } catch (e) { /* sin almacenamiento */ } };
  // si se cerró la página a medias, los datos de antes vuelven
  try { const c = sessionStorage.getItem(KC); if (c) { restaura(JSON.parse(c)); sessionStorage.removeItem(KC); } } catch (e) { /* sin almacenamiento */ }
  const marco = (r, codigo) => new Promise((ok) => {
    const f = document.createElement('iframe'); f.name = 'simu-examen'; f.className = 'ex-marco'; f.tabIndex = -1; f.title = r; f.setAttribute('aria-hidden', 'true');
    let fin = false; const sale = (v) => { if (fin) return; fin = true; clearTimeout(tm); f.remove(); ok(v); };
    const tm = setTimeout(() => sale(null), 20000);
    f.addEventListener('load', () => {
      let n = 0;
      const pide = () => {
        try { const w = f.contentWindow; if (w.PracticaApp && w.PracticaApp.exporta) { const e = w.PracticaApp.exporta(codigo); sale(e && e.preguntas.length ? JSON.parse(JSON.stringify(e)) : null); } else if (++n < 40) setTimeout(pide, 100); else sale(null); } catch (e) { sale(null); }
      };
      pide();
    });
    f.src = url(r); document.body.append(f);
  });
  const semilla = () => Math.floor(Math.random() * 36 ** 5) + 1;
  const codigoDe = (nivel, sem) => nivel[0].toUpperCase() + '-' + sem.toString(36).toUpperCase();
  const baraja = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const info = (r) => { const h = herr().find((x) => x.dataset.r === r); return { r, n: h.dataset.n, a: h.dataset.asig, cl: h.dataset.cl, co: h.dataset.co }; };

  // genera n ejercicios de la lista de herramientas (reparte primero una de cada); las que no dan ejercicio se cambian por otras
  async function genera(pool, n, nivelCfg, alAvanzar) {
    const orden = [], mezcla = baraja(pool);
    while (orden.length < n) orden.push(...mezcla.slice(0, n - orden.length));
    const malas = new Set(), res = new Array(n).fill(null); let hechos = 0, sig = 0;
    const nivelDe = () => (nivelCfg === 'mezcla' ? ['facil', 'medio', 'medio', 'dificil'][Math.floor(Math.random() * 4)] : nivelCfg);
    async function hueco(i) {
      let r = orden[i];
      for (let intento = 0; intento < 6; intento++) {
        const nivel = nivelDe(), codigo = codigoDe(nivel, semilla()), e = await marco(r, codigo);
        if (e) { res[i] = { ...info(r), nivel, codigo: e.codigo, enunciado: e.enunciado, ps: e.preguntas, resp: {} }; break; }
        malas.add(r); const otras = pool.filter((x) => !malas.has(x)); if (!otras.length) break; r = otras[Math.floor(Math.random() * otras.length)];
      }
      alAvanzar(++hechos);
    }
    await Promise.all([0, 1, 2].map(async () => { while (sig < n) await hueco(sig++); }));
    return res.filter(Boolean);
  }

  // ---------- el examen en curso ----------
  let E = null, tic = null, confirma = false;
  const huecos = (q) => q.ps.reduce((s, p) => s + (p.tipo === 'texto' ? 1 : p.vals.length), 0);
  const rellenos = (q) => Object.values(q.resp).filter((v) => String(v).trim()).length;
  function corrige(q) {
    let ok = 0, tot = 0; const filas = [];
    q.ps.forEach((p, pi) => {
      if (p.tipo === 'texto') { const d = q.resp[pi + '.t'] || '', b = d.trim() && p.sol.some((x) => norma(x) === norma(d)); tot++; if (b) ok++; filas.push({ et: p.et, dado: d, sol: p.sol[0], bien: !!b }); return; }
      p.vals.forEach((x, k) => { const d = q.resp[pi + '.' + k] || '', a = leeAlumno(d), b = a !== null && Math.abs(a - x.v) <= x.tol; tot++; if (b) ok++; filas.push({ et: p.et, dado: d, sol: x.t, bien: b }); });
    });
    return { ok, tot, filas };
  }
  function pintaPregunta(q, qi, n) {
    const filas = q.ps.map((p, pi) => {
      if (p.tipo === 'texto') return '<div><span class="et">' + esc(p.et) + '</span><span class="val"><input class="ex-in ancha" data-q="' + qi + '" data-k="' + pi + '.t" aria-label="' + esc(p.et) + '" autocomplete="off" spellcheck="false" placeholder="' + esc(p.ph) + '" value="' + esc(q.resp[pi + '.t'] || '') + '"></span></div>';
      const tpl = p.plantilla ? p.plantilla.replace(/<span data-hueco="(\\d+)"><\\/span>/g, (_, k) => '<input class="ex-in" data-q="' + qi + '" data-k="' + pi + '.' + k + '" inputmode="decimal" autocomplete="off" aria-label="' + esc(p.et || 'Resultado') + ' (' + (+k + 1) + ')" value="' + esc(q.resp[pi + '.' + k] || '') + '">')
        : '<input class="ex-in" data-q="' + qi + '" data-k="' + pi + '.0" inputmode="decimal" autocomplete="off" aria-label="' + esc(p.et || 'Resultado') + '" value="' + esc(q.resp[pi + '.0'] || '') + '">';
      return '<div><span class="et">' + esc(p.et || (q.ps.length > 1 ? 'Pregunta ' + (pi + 1) : 'Resultado')) + '</span><span class="val">' + tpl + '</span></div>';
    }).join('');
    return '<section class="ex-q" style="--cl:' + q.cl + ';--co:' + q.co + '" aria-labelledby="ex-q' + qi + '"><h2 id="ex-q' + qi + '"><span class="n">' + (qi + 1) + '</span>' + esc(q.n) + ' <small>' + esc(q.a) + '</small></h2><p class="ex-enun">' + q.enunciado + '</p><div class="ex-p">' + filas + '</div></section>';
  }
  const restante = () => (E.limite ? E.limite - (Date.now() - E.inicio) / 1000 : null);
  function pintaCurso() {
    $('#ex-conf').hidden = true; $('#ex-hist').hidden = true; $('#ex-prep').hidden = true; $('#ex-res').hidden = true;
    const c = $('#ex-curso'); c.hidden = false;
    c.innerHTML = '<div class="ex-barra" role="group" aria-label="Estado del examen"><span class="ex-reloj" id="ex-reloj"></span><small id="ex-cont"></small><button type="button" class="ex-btn ex-pri" id="ex-entrega">Entregar el examen</button></div>' + E.preguntas.map((q, i) => pintaPregunta(q, i)).join('');
    c.oninput = (ev) => { const i = ev.target.closest('.ex-in'); if (!i) return; E.preguntas[+i.dataset.q].resp[i.dataset.k] = i.value; confirma = false; aviso(''); guarda(K, E); cuenta(); };
    $('#ex-entrega').addEventListener('click', () => { const vacios = E.preguntas.reduce((s, q) => s + huecos(q) - rellenos(q), 0); if (vacios && !confirma) { confirma = true; $('#ex-cont').textContent = 'Te quedan ' + vacios + ' huecos sin contestar. Pulsa otra vez para entregar.'; return; } entrega(false); });
    cuenta(); reloj(); clearInterval(tic); tic = setInterval(reloj, 1000);
    window.scrollTo(0, 0);
  }
  const cuenta = () => { const t = E.preguntas.reduce((s, q) => s + huecos(q), 0), r = E.preguntas.reduce((s, q) => s + rellenos(q), 0); const el = $('#ex-cont'); if (el && !confirma) el.textContent = 'Contestados ' + r + ' de ' + t; };
  function reloj() {
    const el = $('#ex-reloj'); if (!el || !E || E.fin) return;
    const r = restante();
    if (r === null) { el.textContent = mm((Date.now() - E.inicio) / 1000); el.title = 'Sin límite de tiempo'; return; }
    if (r <= 0) { entrega(true); return; }
    el.textContent = mm(r); el.title = 'Tiempo restante'; el.classList.toggle('poco', r < 60 || r < E.limite * 0.1);
  }

  // ---------- entregar y resultado ----------
  function entrega(porTiempo) {
    if (!E || E.fin) return;
    clearInterval(tic); E.fin = Date.now(); E.porTiempo = !!porTiempo;
    const rs = E.preguntas.map(corrige), medias = rs.map((r) => (r.tot ? r.ok / r.tot : 0));
    E.nota = Math.round((10 * medias.reduce((a, b) => a + b, 0) / Math.max(1, medias.length)) * 10) / 10;
    guarda(K, E);
    const h = lee(KH) || []; h.unshift({ t: E.fin, nota: E.nota, n: E.preguntas.length, min: Math.max(1, Math.round((E.fin - E.inicio) / 60000)), a: [...new Set(E.preguntas.map((q) => q.a))].join(', ') });
    guarda(KH, h.slice(0, MAXH));
    pintaRes();
  }
  function pintaRes() {
    $('#ex-conf').hidden = true; $('#ex-prep').hidden = true; $('#ex-curso').hidden = true; $('#ex-hist').hidden = true; confirma = false;
    const rs = E.preguntas.map(corrige), medias = rs.map((r) => (r.tot ? r.ok / r.tot : 0));
    const asig = {}; E.preguntas.forEach((q, i) => { (asig[q.a] = asig[q.a] || { cl: q.cl, co: q.co, s: 0, n: 0 }); asig[q.a].s += medias[i]; asig[q.a].n++; });
    const fallados = medias.filter((m) => m < 1).length;
    let h = '<div class="ex-card"><h2>Resultado del examen</h2><div class="ex-nota"><span class="num">' + num(E.nota) + '<small> / 10</small></span><span class="ex-ap' + (E.nota >= 5 ? '' : ' no') + '">' + (E.nota >= 5 ? 'Aprobado' : 'Suspenso') + '</span><p>Tiempo empleado: ' + mm(Math.min((E.fin - E.inicio) / 1000, E.limite || Infinity)) + (E.limite ? ' de ' + mm(E.limite) : '') + (E.porTiempo ? ' ' + 'Se acabó el tiempo: el examen se ha entregado solo.' : '') + '</p></div>';
    if (Object.keys(asig).length > 1) h += '<h3>Por asignatura</h3><ul class="ex-por">' + Object.entries(asig).map(([a, x]) => '<li style="--cl:' + x.cl + ';--co:' + x.co + '"><span>' + esc(a) + '</span><progress max="1" value="' + (x.s / x.n) + '" aria-label="' + esc(a) + '"></progress><b>' + num(100 * x.s / x.n, 0) + ' %</b></li>').join('') + '</ul>';
    h += '<div class="ex-acc"><button type="button" class="ex-btn ex-pri" id="ex-otra">Nuevo examen</button><button type="button" class="ex-btn" id="ex-rep">Repetir este examen</button><button type="button" class="ex-btn" id="ex-fal"' + (fallados ? '' : ' disabled') + '>Repetir solo los fallados</button></div></div>';
    h += E.preguntas.map((q, i) => {
      const r = rs[i], est = r.ok === r.tot ? ['', 'Bien'] : r.ok ? ['med', 'Parcial'] : ['mal', 'Mal'];
      return '<section class="ex-q" style="--cl:' + q.cl + ';--co:' + q.co + '" aria-labelledby="ex-q' + i + '"><h2 id="ex-q' + i + '"><span class="n">' + (i + 1) + '</span>' + esc(q.n) + ' <small>' + esc(q.a) + '</small><span class="ex-est ' + est[0] + '">' + est[1] + ' · ' + r.ok + '/' + r.tot + '</span></h2><p class="ex-enun">' + q.enunciado + '</p>'
        + '<table class="ex-rev"><thead><tr><th>Pregunta</th><th>Tu respuesta</th><th>Solución</th></tr></thead><tbody>' + r.filas.map((f) => '<tr><td>' + esc(f.et) + '</td><td class="' + (f.bien ? 'bien' : 'mal') + '">' + (f.dado.trim() ? esc(f.dado) : '—') + '</td><td>' + esc(f.sol) + '</td></tr>').join('') + '</tbody></table>'
        + '<a class="ex-ver" href=\\'' + url(q.r) + '#practica=' + encodeURIComponent(q.codigo) + '\\' target="_blank" rel="noopener">Ver el desarrollo en la herramienta</a> <small>(' + esc(q.codigo) + ')</small></section>';
    }).join('');
    const c = $('#ex-res'); c.innerHTML = h; c.hidden = false;
    $('#ex-otra').addEventListener('click', () => { E = null; try { localStorage.removeItem(K); } catch (e) { /* sin almacenamiento */ } c.hidden = true; inicio(); });
    $('#ex-rep').addEventListener('click', () => reintenta(E.preguntas));
    $('#ex-fal').addEventListener('click', () => reintenta(E.preguntas.filter((q, i) => medias[i] < 1)));
    window.scrollTo(0, 0);
  }
  function reintenta(qs) {
    E = { v: 1, inicio: Date.now(), limite: E.limite ? qs.length * 6 * 60 : 0, preguntas: qs.map((q) => ({ ...q, resp: {} })) };
    guarda(K, E); $('#ex-res').hidden = true; pintaCurso();
  }

  // ---------- empezar ----------
  async function empieza() {
    const pool = herr().filter((h) => h.checked).map((h) => h.dataset.r);
    if (!pool.length) { aviso('Elige al menos una herramienta.'); return; }
    aviso(''); const n = +$('#ex-n').value, nivel = $('#ex-nivel').value, t = $('#ex-tiempo').value;
    $('#ex-conf').hidden = true; $('#ex-hist').hidden = true; $('#ex-prep').hidden = false;
    const prog = $('#ex-prog'), txt = $('#ex-prep-t'); prog.value = 0; txt.textContent = 'Preparando los ejercicios…';
    const antes = copia(); try { sessionStorage.setItem(KC, JSON.stringify(antes)); } catch (e) { /* sin almacenamiento */ }
    let qs = [];
    try { qs = await genera(pool, n, nivel, (k) => { prog.value = k / n; txt.textContent = 'Preparando los ejercicios: ' + k + ' de ' + n; }); }
    finally { restaura(antes); try { sessionStorage.removeItem(KC); } catch (e) { /* sin almacenamiento */ } }
    if (!qs.length) { $('#ex-prep').hidden = true; inicio(); aviso('No se han podido preparar los ejercicios. Comprueba la conexión e inténtalo otra vez.'); return; }
    E = { v: 1, inicio: Date.now(), limite: t === 'auto' ? qs.length * 6 * 60 : +t * 60, preguntas: qs };
    guarda(K, E); pintaCurso();
  }
  function historial() {
    const h = lee(KH) || [], s = $('#ex-hist'); if (!h.length) { s.hidden = true; return; }
    $('#ex-lista').innerHTML = h.map((x) => '<li><b>' + num(x.nota) + ' / 10</b><span>' + esc(new Date(x.t).toLocaleDateString(lang)) + '</span><small>' + esc(x.a) + ' · ' + x.n + ' ' + 'ejercicios' + ' · ' + x.min + ' ' + 'min' + '</small></li>').join('');
    s.hidden = false;
  }
  function inicio() { $('#ex-conf').hidden = false; $('#ex-curso').hidden = true; $('#ex-res').hidden = true; $('#ex-prep').hidden = true; historial(); }
  $('#ex-ini').addEventListener('click', empieza);
  $('#ex-borra').addEventListener('click', () => { try { localStorage.removeItem(KH); } catch (e) { /* sin almacenamiento */ } historial(); });
  // un examen que quedó abierto: sigue donde estaba (si el tiempo ya acabó, se entrega)
  const previo = lee(K);
  if (previo && previo.v === 1 && Array.isArray(previo.preguntas) && previo.preguntas.length) { E = previo; if (E.fin) pintaRes(); else if (restante() !== null && restante() <= 0) { pintaCurso(); entrega(true); } else pintaCurso(); }
  else inicio();
  window.ExamenApp = { empieza, entrega: () => entrega(false), get examen() { return E; }, corrige };
})();`;

module.exports = { CSS, cuerpo, SCRIPT, asignaturas, SIN_EXAMEN };
