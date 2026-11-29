/* =====================================================================
   Choques de la interfaz de una herramienta: datos, ejemplos, resultados,
   desarrollo y gráfica. node fuente/nueva.js la copia a fuente/<clave>/app.js;
   el cálculo está en <clave>/calculo.js (Choques) y los ayudantes comunes
   ($, esc, copia, txt, marcas, lienzo) en herramienta.js.
   Guarda el estado entero (sc) en localStorage[CLAVE] en cada cambio: es lo
   que copia Mis ejercicios (biblioteca.js). Expone window.ChoquesApp para
   el modo práctica y las pruebas.
   ===================================================================== */
(() => {
  const { $, esc, copia, txt, marcas, lienzo } = Herramienta;
  const P = Choques, f = P.f, CLAVE = 'choques-v1';

  let sc = copia(P.ejemplos[0].sc);
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && typeof g === 'object') sc = g; } catch (e) { /* sin almacenamiento */ }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(sc)); } catch (e) { /* sin almacenamiento */ } };
  let sol = null, col = {};

  /* ---------- Formulario ---------- */
  const fila = (k, nom, un) => `<label for="f-${k}">${nom}${un ? ` <small>(${un})</small>` : ''}</label><input id="f-${k}" class="in" data-k="${k}" value="${esc(sc[k] ?? '')}" inputmode="decimal" autocomplete="off">`;
  const TIPOS = [['elastico', 'Elástico'], ['inelastico', 'Inelástico (con e)'], ['pegados', 'Pegados (inelástico total)']];
  const MODOS = [['choque', 'Choque de dos cuerpos'], ['balistico', 'Péndulo balístico'], ['explosion', 'Explosión en dos fragmentos']];
  const modo = () => (sc.modo === 'balistico' || sc.modo === 'explosion' ? sc.modo : 'choque');
  const lista = (k, nom, ops, cur = sc[k]) => `<label for="f-${k}">${nom}</label><select id="f-${k}" class="in" data-k="${k}">${ops.map(([v, n]) => `<option value="${v}"${cur === v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  function formulario() {
    const cab = lista('modo', 'Qué estudias', MODOS, modo());
    if (modo() === 'balistico') {
      const h = sc.inc !== 'v';
      $('#campos').innerHTML = cab + lista('inc', 'Qué calculas', [['h', 'Hasta dónde sube (conozco la velocidad de la bala)'], ['v', 'Velocidad de la bala (conozco lo que sube)']], h ? 'h' : 'v')
        + '<div class="sep">Bala y bloque</div>' + fila('m', 'Masa de la bala m', 'kg') + fila('M', 'Masa del bloque M', 'kg') + fila('L', 'Longitud del péndulo L', 'm') + fila('g', 'Gravedad g', 'm/s²')
        + '<div class="sep">' + (h ? 'Bala' : 'Lo que se mide') + '</div>'
        + (h ? fila('v', 'Velocidad de la bala v', 'm/s') : lista('medida', 'Medida', [['h', 'Altura que sube'], ['th', 'Ángulo que se separa']], sc.medida === 'th' ? 'th' : 'h') + (sc.medida === 'th' ? fila('th', 'Ángulo θ', '°') : fila('h', 'Altura h', 'm')));
      $('#nota').textContent = 'La bala se queda dentro del bloque (choque perfectamente inelástico) y después el conjunto sube sin pérdidas. Se admite coma decimal, 3e8 y 3·10^8.';
      return;
    }
    if (modo() === 'explosion') {
      const w = sc.dato !== 'E';
      $('#campos').innerHTML = cab + '<div class="sep">Fragmentos</div>' + fila('m1', 'Masa del fragmento 1', 'kg') + fila('m2', 'Masa del fragmento 2', 'kg')
        + '<div class="sep">Cuerpo antes de romperse</div>' + fila('vx', 'Velocidad vₓ', 'm/s') + fila('vy', 'Velocidad vᵧ', 'm/s')
        + '<div class="sep">Cómo sale</div>' + lista('dato', 'Dato', [['w', 'Velocidad del fragmento 1'], ['E', 'Energía liberada']], w ? 'w' : 'E')
        + (w ? fila('w1x', 'Velocidad w₁ₓ', 'm/s') + fila('w1y', 'Velocidad w₁ᵧ', 'm/s') : fila('E', 'Energía liberada', 'J') + fila('ang', 'Dirección del fragmento 1 (respecto a su centro de masas)', '°'));
      $('#nota').textContent = 'Fuerzas internas: el momento total se conserva. Con la energía liberada y una dirección, los fragmentos salen en sentidos opuestos respecto al centro de masas. Se admite coma decimal.';
      return;
    }
    $('#campos').innerHTML = cab + `<label for="f-tipo">Tipo de choque</label><select id="f-tipo" class="in" data-k="tipo">${TIPOS.map(([k, n]) => `<option value="${k}"${sc.tipo === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`
      + '<div class="sep">Cuerpo 1</div>' + fila('m1', 'Masa m₁', 'kg') + fila('v1x', 'Velocidad v₁ₓ', 'm/s') + fila('v1y', 'Velocidad v₁ᵧ', 'm/s')
      + '<div class="sep">Cuerpo 2</div>' + fila('m2', 'Masa m₂', 'kg') + fila('v2x', 'Velocidad v₂ₓ', 'm/s') + fila('v2y', 'Velocidad v₂ᵧ', 'm/s')
      + '<div class="sep">Choque</div>' + lista('normal', 'La normal se da…', [['ang', 'Con su ángulo'], ['radios', 'Con los radios y el parámetro de impacto']], sc.normal === 'radios' ? 'radios' : 'ang')
      + (sc.normal === 'radios' ? fila('r1', 'Radio r₁', 'm') + fila('r2', 'Radio r₂', 'm') + fila('b', 'Parámetro de impacto b', 'm') : fila('th', 'Ángulo de la normal', '°')) + (sc.tipo === 'inelastico' ? fila('e', 'Coeficiente e (0 a 1)', '') : '');
    $('#nota').textContent = sc.normal === 'radios' ? 'El parámetro de impacto b es la distancia entre la trayectoria del centro 1 (vista desde el cuerpo 2) y el centro 2; positivo si el centro 2 queda a la izquierda. La herramienta calcula el ángulo de la normal. Se admite coma decimal, 3e8 y 3·10^8.'
      : 'Ángulo 0° y velocidades en x: choque en una dimensión. La normal es la recta que une los centros al chocar. Se admite coma decimal, 3e8 y 3·10^8.';
  }
  $('#campos').addEventListener('input', (e) => {
    const t = e.target; if (!t.dataset.k) return; sc[t.dataset.k] = t.value; $('#ejemplos').value = '';
    if (t.dataset.k === 'modo') { const b = P.ejemplos.find((x) => (x.sc.modo || 'choque') === t.value).sc; for (const k of Object.keys(b)) if (sc[k] === undefined || sc[k] === '') sc[k] = b[k]; sc.modo = t.value; }
    if (t.dataset.k === 'normal' && t.value === 'radios') { sc.r1 = sc.r1 || '0,03'; sc.r2 = sc.r2 || '0,03'; sc.b = sc.b || '0,03'; }
    if (['tipo', 'modo', 'inc', 'medida', 'dato', 'normal'].includes(t.dataset.k)) formulario();
    calcula();
  });

  /* ---------- Ejemplos ---------- */
  const sel = $('#ejemplos');
  sel.innerHTML = '<option value="">Ejemplos…</option>' + P.ejemplos.map((e) => `<option value="${e.clave}">${e.nombre}</option>`).join('');
  sel.addEventListener('change', () => { if (sel.value) abrirEjemplo(sel.value); });
  function abrirEjemplo(clave) {
    const e = P.ejemplos.find((x) => x.clave === clave);
    if (!e) return;
    sc = copia(e.sc); formulario(); calcula(); sel.value = clave;
  }

  /* ---------- Cálculo ---------- */
  const dato = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
  const vec = (x, y, u) => `(${f(x)}, ${f(y)}) ${u}`;
  function calcula() {
    const err = $('#error');
    try { sol = P.resolver(sc); } catch (e) {
      sol = null; err.textContent = e.message; err.hidden = false;
      $('#resumen').innerHTML = ''; $('#pasos').innerHTML = ''; $('#leyenda').textContent = ''; dibuja(); return;
    }
    err.hidden = true; guarda();
    if (sol.modo === 'balistico') return resultadoBalistico();
    if (sol.modo === 'explosion') return resultadoExplosion();
    $('#grafica').setAttribute('aria-label', 'Los dos cuerpos antes y después del choque');
    const m = (v) => Math.hypot(v[0], v[1]), g = (v) => Math.atan2(v[1], v[0]) * 180 / Math.PI;
    const dir = (v) => (sol.dim2 && m(v) > 1e-12 ? `, ${f(g(v))}°` : '');
    $('#resumen').innerHTML = dato('Velocidad final 1', `${sol.dim2 ? `w₁ = ${vec(...sol.w1, 'm/s')}` : `w₁ = ${f(sol.w1[0])} m/s`} <small>(|w₁| = ${f(m(sol.w1))} m/s${dir(sol.w1)})</small>`)
      + dato('Velocidad final 2', `${sol.dim2 ? `w₂ = ${vec(...sol.w2, 'm/s')}` : `w₂ = ${f(sol.w2[0])} m/s`} <small>(|w₂| = ${f(m(sol.w2))} m/s${dir(sol.w2)})</small>`)
      + dato('Momento lineal total', `${sol.dim2 ? `p = ${vec(...sol.p1, 'kg·m/s')}` : `p = ${f(sol.p1[0])} kg·m/s`} (igual antes y después)`)
      + dato('Energía cinética', `K antes = ${f(sol.k0)} J; después = ${f(sol.k1)} J`)
      + dato('Energía perdida', `ΔK = ${f(sol.perdida)} J (${f(sol.k0 > 0 ? sol.perdida / sol.k0 * 100 : 0)} %)`)
      + (sol.radios ? dato('Ángulo de la normal', `θ = ${f(sol.th)}° <small>(α = ${f(sol.alfa)}° respecto a la velocidad relativa)</small>`) : '');
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    $('#leyenda').textContent = 'Izquierda: antes del choque. Derecha: después. Las flechas son las velocidades (misma escala); la línea de puntos, la normal.';
    dibuja();
  }

  const pasosYLeyenda = (ley) => { $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join(''); $('#leyenda').textContent = ley; dibuja(); };
  function resultadoBalistico() {
    $('#resumen').innerHTML = dato('Velocidad de la bala', `v = ${f(sol.v)} m/s`) + dato('Velocidad justo después del choque', `V = ${f(sol.V)} m/s`)
      + dato('Altura que sube', `h = ${f(sol.h)} m`) + dato('Ángulo del péndulo', `θ = ${f(sol.th)}°`)
      + dato('Energía perdida al incrustarse', `ΔK = ${f(sol.perdida)} J (${f(sol.k0 > 0 ? sol.perdida / sol.k0 * 100 : 0)} %)`);
    $('#grafica').setAttribute('aria-label', `Péndulo balístico: el bloque se separa ${f(sol.th).replace(/<[^>]+>/g, '')} grados y sube ${f(sol.h).replace(/<[^>]+>/g, '')} metros`);
    pasosYLeyenda('El péndulo en reposo (línea de puntos) y en lo más alto de su subida. La altura h y el ángulo θ salen de la energía; la velocidad de la bala, del momento.');
  }
  function resultadoExplosion() {
    const m = (v) => Math.hypot(v[0], v[1]);
    $('#resumen').innerHTML = dato('Fragmento 1', `w₁ = ${vec(...sol.w1, 'm/s')} <small>(|w₁| = ${f(m(sol.w1))} m/s)</small>`) + dato('Fragmento 2', `w₂ = ${vec(...sol.w2, 'm/s')} <small>(|w₂| = ${f(m(sol.w2))} m/s)</small>`)
      + dato('Momento lineal total', `p = ${vec(...sol.p, 'kg·m/s')} (igual antes y después)`) + dato('Energía liberada', `E = ${f(sol.liberada)} J`);
    $('#grafica').setAttribute('aria-label', 'Un cuerpo antes de romperse y sus dos fragmentos después, con las velocidades');
    pasosYLeyenda('Izquierda: el cuerpo entero. Derecha: los dos fragmentos. Las flechas son las velocidades (misma escala).');
  }

  /* ---------- Dibujo: antes y después ---------- */
  function colores() { const cs = getComputedStyle(document.documentElement); for (const k of ['--ink', '--muted', '--line', '--accent', '--serie-1', '--serie-2']) col[k] = cs.getPropertyValue(k).trim(); }
  function flecha(g, x, y, dx, dy, color) {
    const L = Math.hypot(dx, dy); if (L < 3) return;
    const ux = dx / L, uy = dy / L; g.strokeStyle = g.fillStyle = color; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
    g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - 9 * ux + 5 * uy, y + dy - 9 * uy - 5 * ux); g.lineTo(x + dx - 9 * ux - 5 * uy, y + dy - 9 * uy + 5 * ux); g.closePath(); g.fill();
  }
  function dibujaBalistico(g, w, h) {
    const L = sol.L, ang = sol.th * Math.PI / 180, px = w / 2, py = 18, largo = Math.min(h - 56, w * 0.45), r = Math.max(10, largo * 0.07);
    const bx = (a) => px + largo * Math.sin(a), by = (a) => py + largo * Math.cos(a);
    g.font = '13px system-ui, sans-serif'; g.textAlign = 'center';
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(px, py); g.lineTo(bx(0), by(0)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = col['--muted']; g.lineWidth = 2; g.beginPath(); g.moveTo(px - 30, py); g.lineTo(px + 30, py); g.stroke();
    g.strokeStyle = col['--ink']; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(bx(ang), by(ang)); g.stroke();
    g.globalAlpha = 0.35; g.fillStyle = col['--serie-2']; g.beginPath(); g.arc(bx(0), by(0), r, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = col['--serie-1']; g.beginPath(); g.arc(bx(ang), by(ang), r, 0, 7); g.fill();
    g.strokeStyle = col['--accent']; g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, largo * 0.3, Math.PI / 2 - ang, Math.PI / 2); g.stroke();
    g.fillStyle = col['--accent']; g.textBaseline = 'middle'; g.fillText(`θ = ${f(sol.th).replace(/<[^>]+>/g, '')}°`, px + (ang > 0 ? 1 : -1) * largo * 0.18 * 0 + 0, py + largo * 0.42);
    const yh = by(ang); g.strokeStyle = col['--muted']; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(px - largo * 0.55, by(0)); g.lineTo(px + largo * 0.55, by(0)); g.moveTo(px - largo * 0.55, yh); g.lineTo(px + largo * 0.55, yh); g.stroke(); g.setLineDash([]);
    g.fillStyle = col['--muted']; g.textAlign = 'left'; g.fillText(`h = ${f(sol.h).replace(/<[^>]+>/g, '')} m`, px + largo * 0.58, (yh + by(0)) / 2); g.textAlign = 'center'; g.fillText(`L = ${f(L).replace(/<[^>]+>/g, '')} m`, px - largo * 0.45, py + largo * 0.5);
  }
  function dibujaExplosion(g, w, h) {
    const vmax = Math.max(1e-9, ...[sol.v, sol.w1, sol.w2].map((v) => Math.hypot(v[0], v[1]))), R = Math.min(20, w / 16), esc_ = Math.min(w / 2 - 2 * R - 24, h / 2 - R - 8) / vmax;
    g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, h - 8); g.stroke();
    const cy = h / 2 + 8, cuerpo = (x, y, r, c, n, v) => { g.fillStyle = c; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(n, x, y); g.textBaseline = 'top'; flecha(g, x, y, v[0] * esc_, -v[1] * esc_, c); };
    g.fillStyle = col['--muted']; g.fillText('Antes', w / 4, 6); g.fillText('Después', 3 * w / 4, 6);
    cuerpo(w / 4, cy, R * 1.3, col['--ink'], 'm', sol.v);
    cuerpo(3 * w / 4 - R * 1.3, cy, R * Math.cbrt(sol.m1 / sol.M) * 1.3, col['--serie-1'], '1', sol.w1); cuerpo(3 * w / 4 + R * 1.3, cy, R * Math.cbrt(sol.m2 / sol.M) * 1.3, col['--serie-2'], '2', sol.w2);
  }
  function dibuja() {
    const { g, w, h } = lienzo('#grafica');
    if (!sol || !w || !h) return;
    if (sol.modo === 'balistico') return dibujaBalistico(g, w, h);
    if (sol.modo === 'explosion') return dibujaExplosion(g, w, h);
    const vmax = Math.max(1e-9, ...[sol.v1, sol.v2, sol.w1, sol.w2].map((v) => Math.hypot(v[0], v[1])));
    const R = Math.min(22, w / 14), esc_ = Math.min(w / 2 - 2 * R - 24, h / 2 - R - 8) / vmax, th = sol.th * Math.PI / 180;
    g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, h - 8); g.stroke();
    const panel = (cx, tit, a, b, aa, bb) => {
      g.fillStyle = col['--muted']; g.fillText(tit, cx, 6);
      const cy = h / 2 + 8, nx = Math.cos(th), ny = -Math.sin(th), rm = Math.max(sol.r1, sol.r2), q1 = sol.radios ? Math.max(8, R * sol.r1 / rm) : R, q2 = sol.radios ? Math.max(8, R * sol.r2 / rm) : R;
      g.setLineDash([3, 4]); g.strokeStyle = col['--line']; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - nx * (q1 + 1.4 * R), cy - ny * (q1 + 1.4 * R)); g.lineTo(cx + nx * (q2 + 1.4 * R), cy + ny * (q2 + 1.4 * R)); g.stroke(); g.setLineDash([]);
      for (const [dx, v, c, n, q] of [[-1, a, col['--serie-1'], '1', q1], [1, b, col['--serie-2'], '2', q2]]) {
        const x = cx + dx * (dx < 0 ? q1 : q2) * nx, y = cy + dx * (dx < 0 ? q1 : q2) * ny;
        g.fillStyle = c; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.globalAlpha = 1;
        g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(n, x, y); g.textBaseline = 'top';
        flecha(g, x, y, v[0] * esc_, -v[1] * esc_, c);
      }
    };
    panel(w / 4, 'Antes', sol.v1, sol.v2); panel(3 * w / 4, 'Después', sol.w1, sol.w2);
  }
  window.addEventListener('resize', dibuja);
  // tema.js también avisa a este oyente al pulsar el botón claro/oscuro
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colores(); dibuja(); });

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('choques').current;
  colores(); formulario(); calcula();
  /* ---------- Modo práctica ---------- */
  function azar() {
    const ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), de = (l) => l[ent(0, l.length - 1)], c = (x) => String(x).replace('.', ',');
    const r = Math.random(), tipo = de(['elastico', 'inelastico', 'pegados']), dosD = Math.random() < 0.35;
    if (r < 0.15) sc = { modo: 'balistico', inc: 'h', m: c(de([0.01, 0.02, 0.05])), M: String(ent(1, 4)), L: c(de([1, 1.5, 2])), g: '9,8', v: String(ent(2, 6) * 100) };
    else if (r < 0.3) sc = { modo: 'explosion', dato: 'w', m1: String(ent(1, 4)), m2: String(ent(2, 6)), vx: String(de([0, 0, 2, 3])), vy: '0', w1x: String(ent(2, 10) * de([1, -1])), w1y: '0' };
    else {
      sc = { tipo, m1: String(ent(1, 6)), m2: String(ent(1, 6)), v1x: String(ent(2, 9)), v1y: '0', v2x: String(de([0, 0, -1, -2, -3])), v2y: '0', th: '0', e: c(de([0.3, 0.5, 0.8])) };
      if (dosD && tipo !== 'pegados') { sc.v2x = '0'; sc.th = String(de([20, 30, 40, 60])); }
    }
    sel.value = ''; formulario(); calcula();
  }
  const enunciado = () => {
    const e = Herramienta.esc, t = sc.tipo, v = (x, y) => (+String(y).replace(',', '.') ? `(${e(x)}; ${e(y)})` : e(x));
    if (modo() === 'balistico') return sc.inc === 'v' ? `Una bala de ${e(sc.m)} kg se incrusta en un bloque de ${e(sc.M)} kg colgado de un péndulo de ${e(sc.L)} m y el conjunto ${sc.medida === 'th' ? `se separa ${e(sc.th)}° de la vertical` : `sube ${e(sc.h)} m`}. Calcula la velocidad de la bala.`
      : `Una bala de ${e(sc.m)} kg a ${e(sc.v)} m/s se incrusta en un bloque de ${e(sc.M)} kg colgado de un péndulo de ${e(sc.L)} m. Calcula la velocidad justo después del choque, hasta dónde sube el conjunto, el ángulo que se separa y la energía que se pierde.`;
    if (modo() === 'explosion') return `Un cuerpo de ${e(String(+String(sc.m1).replace(',', '.') + +String(sc.m2).replace(',', '.')))} kg a ${v(sc.vx, sc.vy)} m/s se rompe en dos fragmentos de ${e(sc.m1)} kg y ${e(sc.m2)} kg. ${sc.dato === 'E' ? `La explosión libera ${e(sc.E)} J y el fragmento 1 sale a ${e(sc.ang || 0)}° del centro de masas` : `El fragmento 1 sale a ${v(sc.w1x, sc.w1y)} m/s`}. Calcula la velocidad del otro fragmento y la energía liberada.`;
    const radios = sc.normal === 'radios' ? ` (radios de ${e(sc.r1)} m y ${e(sc.r2)} m, parámetro de impacto b = ${e(sc.b)} m)` : '';
    const tipo = t === 'pegados' ? 'quedan pegados tras el choque' : t === 'elastico' ? 'chocan de forma elástica' : `chocan con coeficiente de restitución e = ${e(sc.e)}`;
    return `Un cuerpo de ${e(sc.m1)} kg con velocidad ${v(sc.v1x, sc.v1y)} m/s choca con otro de ${e(sc.m2)} kg con velocidad ${v(sc.v2x, sc.v2y)} m/s${sc.normal === 'radios' ? radios : +String(sc.th).replace(',', '.') ? ` (normal a ${e(sc.th)}° del eje x)` : ''}; ${tipo}. Calcula las velocidades finales, el momento lineal y la energía perdida.`;
  };

  window.ChoquesApp = { abrirEjemplo, azar, enunciado, resultado: () => sol && (sol.modo === 'balistico' ? { v: sol.v, V: sol.V, h: sol.h, th: sol.th } : sol.modo === 'explosion' ? { w1: sol.w1, w2: sol.w2, liberada: sol.liberada } : { w1: sol.w1, w2: sol.w2, perdida: sol.perdida }), estado: () => copia(sc) };
})();
