/* =====================================================================
   Interfaz de Óptica geométrica: tipo de lente o espejo, distancia focal, objeto,
   resultados, desarrollo y el diagrama de rayos en <canvas>. El cálculo está en
   optica/calculo.js (Optica) y los ayudantes comunes en herramienta.js.
   Guarda el estado (sc) en localStorage['optica-v1']; expone window.OpticaApp para
   el modo práctica y las pruebas.
   ===================================================================== */
(() => {
  const { $, esc, copia, txt, lienzo } = Herramienta;
  const P = Optica, f = P.f, CLAVE = 'optica-v1';

  let sc = copia(P.ejemplos[0].sc);
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && typeof g === 'object') sc = g; } catch (e) { /* sin almacenamiento */ }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(sc)); } catch (e) { /* sin almacenamiento */ } };
  let sol = null, col = {};

  /* ---------- Formulario ---------- */
  const fila = (k, nom, un) => `<label for="f-${k}">${nom}${un ? ` <small>(${un})</small>` : ''}</label><input id="f-${k}" class="in" data-k="${k}" value="${esc(sc[k] ?? '')}" inputmode="decimal" autocomplete="off">`;
  const MODOS = [['uno', 'Un elemento: lente o espejo'], ['sistema', 'Sistema de varias lentes'], ['refraccion', 'Refracción: Snell y prisma'], ['instrumento', 'Instrumentos: lupa y telescopio']];
  const lista = (k, nom, ops, cur) => `<label for="f-${k}">${nom}</label><select id="f-${k}" class="in" data-k="${k}">${ops.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const modo = () => (['sistema', 'refraccion', 'instrumento'].includes(sc.modo) ? sc.modo : 'uno');
  function formulario() {
    const cab = lista('modo', 'Qué estudias', MODOS, modo());
    if (modo() === 'refraccion') {
      const pr = sc.sub === 'prisma';
      $('#campos').innerHTML = cab + lista('sub', 'Caso', [['snell', 'Ley de Snell en una superficie'], ['prisma', 'Prisma']], pr ? 'prisma' : 'snell')
        + (pr ? '<div class="sep">Prisma</div>' + fila('A', 'Ángulo del ápice A', '°') + fila('n', 'Índice de refracción del prisma n', '') + fila('n0', 'Índice del medio que lo rodea', '') + '<div class="sep">Rayo</div>' + fila('t1', 'Ángulo de incidencia en la primera cara', '°')
          : '<div class="sep">Medios</div>' + fila('n1', 'Índice del primer medio n₁ (de donde viene la luz)', '') + fila('n2', 'Índice del segundo medio n₂', '') + '<div class="sep">Rayo</div>' + fila('t1', 'Ángulo de incidencia θ₁ (desde la normal)', '°'));
      $('#nota').textContent = pr ? 'Los ángulos se miden desde la normal a cada cara. Un incidente negativo llega por el otro lado de la normal. Índices típicos: aire 1,000, agua 1,33, vidrio 1,5, diamante 2,42. Se admite coma decimal.' : 'Los ángulos se miden desde la normal a la superficie. Índices típicos: aire 1,000, agua 1,33, vidrio 1,5, diamante 2,42. Se admite coma decimal.';
      return;
    }
    if (modo() === 'instrumento') {
      const tl = sc.sub === 'telescopio';
      $('#campos').innerHTML = cab + lista('sub', 'Instrumento', [['lupa', 'Lupa'], ['telescopio', 'Telescopio']], tl ? 'telescopio' : 'lupa')
        + (tl ? lista('tipo', 'Tipo', [['kepler', 'Kepler (ocular convergente)'], ['galileo', 'Galileo (ocular divergente)']], sc.tipo === 'galileo' ? 'galileo' : 'kepler') + '<div class="sep">Lentes</div>' + fila('fo', 'Focal del objetivo fₒ', 'cm') + fila('fe', 'Focal del ocular fₑ (valor absoluto)', 'cm') + fila('Do', 'Diámetro del objetivo Dₒ', 'cm') + fila('lam', 'Longitud de onda para la resolución', 'nm')
          : fila('f', 'Distancia focal f', 'cm') + fila('D', 'Punto próximo del ojo D', 'cm') + lista('imagen', 'Dónde se forma la imagen', [['infinito', 'En el infinito (ojo relajado)'], ['cercano', 'En el punto próximo (máximo aumento)']], sc.imagen === 'cercano' ? 'cercano' : 'infinito'));
      $('#nota').textContent = tl ? 'Telescopio afocal: el foco del objetivo coincide con el del ocular, por eso la imagen final sale en el infinito. Se admite coma decimal.' : 'El punto próximo del ojo es la distancia mínima a la que se ve nítido, unos 25 cm. Se admite coma decimal.';
      return;
    }
    if (modo() === 'sistema') {
      $('#campos').innerHTML = cab + `<label for="f-datos">Lentes, de izquierda a derecha <small>(una línea por lente)</small></label><textarea id="f-datos" class="in" data-k="datos" rows="5" autocomplete="off" spellcheck="false">${esc(sc.datos ?? '')}</textarea>`
        + '<div class="sep">Objeto</div>' + fila('s', 'Distancia a la primera lente', 'cm') + fila('h', 'Altura', 'cm');
      $('#nota').textContent = 'Cada línea es «convergente f» o «divergente f» (f en valor absoluto), o solo f con signo, y a partir de la segunda lente un tercer número: la separación con la lente anterior en cm. Ejemplo: «divergente 10 15». Hasta 6 lentes. Se admite coma decimal.';
      return;
    }
    $('#campos').innerHTML = cab + `<label for="f-tipo">Elemento</label><select id="f-tipo" class="in" data-k="tipo">${P.TIPOS.map((t) => `<option value="${t.clave}"${t.clave === sc.tipo ? ' selected' : ''}>${t.nombre}</option>`).join('')}</select>`
      + fila('f', 'Distancia focal (valor absoluto)', 'cm') + '<div class="sep">Objeto</div>' + fila('s', 'Distancia al elemento', 'cm') + fila('h', 'Altura', 'cm');
    $('#nota').textContent = 'El signo de f lo decide el elemento. Objeto real delante (distancia positiva). Se admite coma decimal y 3e8.';
  }
  // completa con los datos del ejemplo que corresponde al modo (y caso) elegidos lo que falte
  function completa(m, sub) {
    const b = P.ejemplos.find((x) => (x.sc.modo || 'uno') === m && (!sub || x.sc.sub === sub)) || P.ejemplos.find((x) => (x.sc.modo || 'uno') === m);
    for (const k of Object.keys(b.sc)) if (k !== 'modo' && (sc[k] === undefined || sc[k] === '' || (k === 'datos' && m === 'sistema'))) sc[k] = b.sc[k];
  }
  const cambia = (e) => {
    const t = e.target; if (!t.dataset.k) return; sc[t.dataset.k] = t.value; $('#ejemplos').value = '';
    if (t.dataset.k === 'modo') { sc.modo = t.value === 'uno' ? undefined : t.value; if (t.value === 'refraccion' || t.value === 'instrumento') sc.sub = undefined; completa(t.value, t.value === 'refraccion' ? 'snell' : t.value === 'instrumento' ? 'lupa' : null); sc.modo = t.value; formulario(); }
    else if (t.dataset.k === 'sub' || (t.dataset.k === 'tipo' && modo() === 'instrumento') || t.dataset.k === 'imagen') { if (t.dataset.k === 'sub') completa(sc.modo, t.value); formulario(); }
    calcula();
  };
  $('#campos').addEventListener('input', cambia);
  $('#campos').addEventListener('change', cambia);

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
  const dato = (t, v, c = '') => `<div${c ? ` class="${c}"` : ''}><span>${t}</span><b>${v}</b></div>`;
  function calcula() {
    const err = $('#error');
    try { sol = P.resolver(sc); } catch (e) {
      sol = null; err.textContent = e.message; err.hidden = false;
      $('#resumen').innerHTML = ''; $('#tabla').innerHTML = ''; $('#pasos').innerHTML = ''; $('#leyenda').textContent = ''; dibuja(); return;
    }
    err.hidden = true; guarda();
    if (sol.modo === 'sistema') return resultadoSistema();
    if (sol.modo === 'refraccion') return resultadoRefraccion();
    if (sol.modo === 'instrumento') return resultadoInstrumento();
    $('#tabla').innerHTML = '';
    const nat = sol.enfoque ? 'En el infinito (los rayos salen paralelos)'
      : `${sol.real ? 'Real' : 'Virtual'}, ${sol.derecha ? 'derecha' : 'invertida'}, ${sol.tam === 'igual' ? 'del mismo tamaño' : `${sol.tam} que el objeto`}`;
    $('#resumen').innerHTML = (sol.enfoque ? dato('Distancia de la imagen', 'No hay imagen (s′ → ∞)')
      : dato('Distancia de la imagen', `s′ = ${f(sol.sp)} cm`) + dato('Aumento', `m = ${f(sol.m)}`) + dato('Altura de la imagen', `h′ = ${f(sol.hp)} cm`))
      + dato('Naturaleza', nat, 'ancho')
      + (sol.lente ? dato('Potencia', `P = ${f(sol.potencia)} D`) : dato('Radio de curvatura', `R = ${f(sol.radio)} cm`));
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    $('#leyenda').innerHTML = 'Rayos: <b>paralelo al eje</b> (pasa por el foco), <b>por el centro</b>' + (sol.enfoque ? '' : ' y <b>por el foco</b>') + '. Línea discontinua: prolongación virtual. Las alturas no van a escala con las distancias.';
    dibuja();
  }

  const sinHtml = (x) => String(x).replace(/<[^>]+>/g, '');
  function resultadoRefraccion() {
    $('#tabla').innerHTML = '';
    if (sol.sub === 'prisma') {
      $('#resumen').innerHTML = dato('En la primera cara', `θ₁ = ${f(sol.t1)}° → r₁ = ${f(sol.r1)}°`) + dato('Dentro', `r₂ = A − r₁ = ${f(sol.r2)}°`)
        + (sol.tir ? dato('Segunda cara', 'Reflexión total interna: no sale luz', 'ancho') : dato('Sale con', `θ₄ = ${f(sol.t4)}°`) + dato('Desviación', `δ = ${f(sol.desv)}°`))
        + dato('Desviación mínima', isFinite(sol.dmin) ? `δ_mín = ${f(sol.dmin)}° (con θ₁ = ${f(sol.t1min)}°)` : 'No hay (el rayo simétrico no sale)')
        + dato('Incidencia mínima para que salga luz', isFinite(sol.th1lim) ? `θ₁ ≥ ${f(sol.th1lim)}°` : 'Ninguna: con este ápice nunca sale', 'ancho');
      $('#grafica').setAttribute('aria-label', `Rayo en un prisma de ${sinHtml(f(sol.A))} grados: ${sol.tir ? 'reflexión total en la segunda cara' : `sale con ${sinHtml(f(sol.t4))} grados y se desvía ${sinHtml(f(sol.desv))} grados`}`);
      $('#leyenda').innerHTML = 'Rayo incidente (rojo), dentro del prisma y emergente (azul); si hay reflexión total, el rayo reflejado dentro del prisma (verde). Línea de puntos: normales a las caras. Ángulos en grados.';
    } else {
      $('#resumen').innerHTML = (sol.tir ? dato('Rayo refractado', 'No hay: reflexión total interna', 'ancho') : dato('Ángulo refractado', `θ₂ = ${f(sol.t2)}°`) + dato('Desviación del rayo', `|θ₁ − θ₂| = ${f(sol.desv)}°`))
        + dato('Ángulo crítico', isFinite(sol.crit) ? `θ_c = ${f(sol.crit)}°` : 'No hay (n₁ ≤ n₂)') + dato('Ángulo de Brewster', `θ_B = ${f(sol.brew)}°`) + dato('Reflexión a incidencia normal', `R = ${f(sol.R0 * 100)} %`);
      $('#grafica').setAttribute('aria-label', `Rayo que pasa de un medio de índice ${sinHtml(f(sol.n1))} a otro de ${sinHtml(f(sol.n2))} con ${sinHtml(f(sol.t1))} grados: ${sol.tir ? 'reflexión total' : `se refracta a ${sinHtml(f(sol.t2))} grados`}`);
      $('#leyenda').innerHTML = 'Rayo incidente (rojo), refractado (azul) y reflejado (verde, más grueso si es reflexión total). Línea de puntos: la normal. La luz viene del medio de arriba.';
    }
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    dibuja();
  }
  function resultadoInstrumento() {
    $('#tabla').innerHTML = '';
    if (sol.sub === 'lupa') {
      $('#resumen').innerHTML = dato('Aumento angular', `M = ${f(sol.M)}×`) + dato('Dónde poner el objeto', `s = ${f(sol.s)} cm de la lupa`) + dato('Potencia', `P = ${f(sol.P)} D`)
        + dato('Imagen', sol.enInf ? 'Virtual, en el infinito (ojo relajado)' : `Virtual, a ${f(sol.D)} cm (punto próximo)`, 'ancho');
      $('#grafica').setAttribute('aria-label', `Lupa de ${sinHtml(f(sol.f))} cm: aumento ${sinHtml(f(sol.M))}`);
      $('#leyenda').innerHTML = 'Rayos: <b>paralelo al eje</b>, <b>por el centro</b> y <b>por el foco</b>. Línea discontinua: prolongación virtual. Las alturas no van a escala con las distancias.';
    } else {
      $('#resumen').innerHTML = dato('Aumento angular', `M = ${f(sol.tipo === 'galileo' ? sol.M : -sol.M)}× (${sol.tipo === 'galileo' ? 'imagen derecha' : 'imagen invertida'})`) + dato('Longitud del tubo', `L = ${f(sol.L)} cm`)
        + dato('Pupila de salida', `D_s = ${f(sol.pupila * 10)} mm`) + dato('Resolución (Rayleigh)', `θ = ${f(sol.res * 206264.806)}″`)
        + dato('Aumentos útiles', `de ${f(sol.mmin)}× a ${f(sol.mmax)}×`, 'ancho');
      $('#grafica').setAttribute('aria-label', `Telescopio de ${sol.tipo === 'galileo' ? 'Galileo' : 'Kepler'} con aumento ${sinHtml(f(sol.M))} y tubo de ${sinHtml(f(sol.L))} centímetros`);
      $('#leyenda').innerHTML = 'Rayos de una estrella fuera del eje: entran paralelos, el objetivo los acerca y el ocular los deja paralelos otra vez con más inclinación. Esquema con la escala vertical ampliada.';
    }
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    dibuja();
  }

  function resultadoSistema() {
    const nat = sol.enfoque ? 'En el infinito (los rayos salen paralelos)' : `${sol.real ? 'Real' : 'Virtual'}, ${sol.derecha ? 'derecha' : 'invertida'}, ${sol.tam === 'igual' ? 'del mismo tamaño' : `${sol.tam} que el objeto`}`;
    $('#resumen').innerHTML = (sol.enfoque ? dato('Imagen final', 'No hay imagen (s′ → ∞)') : dato('Distancia de la imagen final', `s′ = ${f(sol.sp)} cm`) + dato('Aumento total', `m = ${f(sol.m)}`) + dato('Altura de la imagen', `h′ = ${f(sol.hp)} cm`))
      + dato('Naturaleza', nat, 'ancho') + (sol.n > 1 ? dato('Lente equivalente', isFinite(sol.feq) ? `f = ${f(sol.feq)} cm` : 'Sistema afocal') : dato('Potencia', `P = ${f(sol.potencia)} D`));
    const fm = (v) => (isFinite(v) ? f(v) : '∞');
    $('#tabla').innerHTML = `<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla de cada lente"><table class="tabla-sis"><caption>Una fila por lente: la imagen de cada una es el objeto de la siguiente</caption><thead><tr><th scope="col">Lente</th><th scope="col">f (cm)</th><th scope="col">s (cm)</th><th scope="col">s′ (cm)</th><th scope="col">m</th><th scope="col">Imagen</th></tr></thead><tbody>${sol.filas.map((r) => `<tr><th scope="row">${r.i}</th><td>${f(r.fs)}</td><td>${f(r.s)}${r.objetoVirtual ? ' (virtual)' : ''}</td><td>${fm(r.sp)}</td><td>${fm(r.m)}</td><td>${r.enInfinito ? 'En el infinito' : r.real ? 'Real' : 'Virtual'}</td></tr>`).join('')}</tbody></table></div>`;
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    $('#leyenda').innerHTML = 'Rayos: el <b>paralelo al eje</b> y el que <b>pasa por el centro de la primera lente</b>, seguidos lente a lente con matrices de rayos. Líneas finas discontinuas: imágenes intermedias. Línea discontinua larga: prolongación virtual. Las alturas no van a escala con las distancias.';
    $('#grafica').setAttribute('aria-label', `Diagrama de rayos de ${sol.n} lentes: ${sol.enfoque ? 'la imagen final está en el infinito' : `imagen final ${sol.real ? 'real' : 'virtual'} a ${f(sol.sp).replace(/<[^>]+>/g, '')} cm de la última lente, con aumento ${f(sol.m).replace(/<[^>]+>/g, '')}`}`);
    dibuja();
  }
  function dibujaSistema() {
    const { g, w, h: H } = lienzo('#grafica');
    if (!sol || !w || !H) return;
    const F = sol.filas, xl = F[F.length - 1].x, ah = sol.h, xi = sol.xImg;
    let xmin = -sol.s * 1.1, xmax = xl + Math.max(xl * 0.25, sol.s * 0.4, 1);
    if (isFinite(xi)) { xmax = Math.max(xmax, xi + (xi - xmin) * 0.06); xmin = Math.min(xmin, xi - (xmax - xmin) * 0.06); }
    const alturas = [Math.abs(ah), ...sol.rayoB.pts.map((q) => Math.abs(q[1])), ...(isFinite(sol.hp) ? [Math.abs(sol.hp)] : [])];
    let hI = ah; const inter = F.map((r) => { hI = isFinite(r.m) ? hI * r.m : NaN; return { x: r.x + r.sp, hp: hI, r }; }).filter((q) => isFinite(q.x) && isFinite(q.hp));
    for (const q of inter) alturas.push(Math.abs(q.hp));
    const ymax = Math.max(...alturas.filter((v) => isFinite(v))) * 1.4 || 1;
    const ml = 14, mr = 14, mt = 14, mb = 22, X = (x) => ml + ((x - xmin) / (xmax - xmin)) * (w - ml - mr), Y = (y) => mt + (1 - (y + ymax) / (2 * ymax)) * (H - mt - mb), y0 = Y(0), hv = (H - mt - mb) / 2;
    g.font = '12px system-ui, sans-serif'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip();
    g.strokeStyle = col['--muted']; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(ml, y0); g.lineTo(w - mr, y0); g.stroke(); g.setLineDash([]);
    // lentes
    F.forEach((r) => {
      const xe = X(r.x), a = r.fs > 0 ? 1 : -1; g.strokeStyle = col['--accent']; g.fillStyle = col['--accent']; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(xe, y0 - hv); g.lineTo(xe, y0 + hv); g.stroke(); g.lineWidth = 2.2;
      for (const d of [1, -1]) { const yy = y0 - d * hv; g.beginPath(); g.moveTo(xe - 7, yy + d * 9 * a); g.lineTo(xe, yy); g.lineTo(xe + 7, yy + d * 9 * a); g.stroke(); }
      g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`L${r.i}`, xe, y0 + hv - 16);
    });
    // rayos
    const tramo = (xa, ya, xb, yb, c, disc) => { g.strokeStyle = c; g.setLineDash(disc ? [6, 5] : []); g.lineWidth = disc ? 1.5 : 2; g.beginPath(); g.moveTo(X(xa), Y(ya)); g.lineTo(X(xb), Y(yb)); g.stroke(); g.setLineDash([]); };
    const rayo = (R, c) => {
      const pts = R.pts; for (let i = 1; i < pts.length; i++) tramo(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, false);
      const xs = isFinite(xi) ? (xi > xl ? xi : xl + (xmax - xl) * 0.9) : xmax, yEnd = (x) => R.y + R.th * (x - R.xa);
      tramo(R.xa, R.y, Math.max(xs, xl), yEnd(Math.max(xs, xl)), c, false);
      if (isFinite(xi) && xi < xl) tramo(R.xa, R.y, xi, yEnd(xi), c, true);
    };
    rayo(sol.rayoA, col['--rayo-1']); rayo(sol.rayoB, col['--rayo-2']);
    const flecha = (x, y, c, disc) => { const px = X(x), py = Y(y), s2 = y > 0 ? 1 : -1; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = disc ? 1.4 : 2.6; g.setLineDash(disc ? [4, 4] : []); g.beginPath(); g.moveTo(px, y0); g.lineTo(px, py); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); };
    flecha(-sol.s, ah, col['--ink'], false); g.fillStyle = col['--ink']; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('Objeto', X(-sol.s), y0 + 6);
    inter.forEach((q, i) => { const ultima = i === inter.length - 1 && q.r.i === F.length; flecha(q.x, q.hp, ultima ? col['--imagen'] : col['--muted'], !ultima || !q.r.real); g.fillStyle = ultima ? col['--imagen'] : col['--muted']; g.textAlign = 'center'; g.textBaseline = q.hp > 0 ? 'bottom' : 'top'; g.fillText(ultima ? (q.r.real ? 'Imagen final real' : 'Imagen final virtual') : `I${q.r.i}`, X(q.x), Y(q.hp) + (q.hp > 0 ? -3 : 14)); });
    if (!isFinite(xi)) { g.fillStyle = col['--muted']; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('La imagen final está en el infinito', w - mr, mt); }
    g.restore();
  }

  /* ---------- Diagrama de rayos ---------- */
  function colores() { const cs = getComputedStyle(document.documentElement); for (const k of ['--ink', '--muted', '--line', '--accent', '--rayo-1', '--rayo-2', '--rayo-3', '--imagen']) col[k] = cs.getPropertyValue(k).trim(); }
  function dibujaSnell(g, w, H) {
    const cx = w / 2, cy = H / 2, R = Math.min(w, H) * 0.42, t1 = sol.t1 * Math.PI / 180, t2 = sol.tir ? 0 : sol.t2 * Math.PI / 180;
    g.font = '12px system-ui, sans-serif'; g.lineCap = 'round';
    g.globalAlpha = 0.1; g.fillStyle = col['--rayo-2']; g.fillRect(0, cy, w, H - cy); g.globalAlpha = 1;
    g.strokeStyle = col['--ink']; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, cy); g.lineTo(w, cy); g.stroke();
    g.strokeStyle = col['--muted']; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(cx, cy - R - 10); g.lineTo(cx, cy + R + 10); g.stroke(); g.setLineDash([]);
    const linea = (dx, dy, c, ancho) => { g.strokeStyle = c; g.lineWidth = ancho; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * R, cy + dy * R); g.stroke(); };
    linea(-Math.sin(t1), -Math.cos(t1), col['--rayo-1'], 2.6);
    linea(Math.sin(t1), -Math.cos(t1), col['--rayo-3'], sol.tir ? 2.6 : 1.4);
    if (!sol.tir) linea(Math.sin(t2), Math.cos(t2), col['--rayo-2'], 2.6);
    g.fillStyle = col['--ink']; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText(`n₁ = ${sinHtml(f(sol.n1))}`, 10, 8); g.textBaseline = 'bottom'; g.fillText(`n₂ = ${sinHtml(f(sol.n2))}`, 10, H - 8);
    g.fillStyle = col['--rayo-1']; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(`θ₁ = ${sinHtml(f(sol.t1))}°`, cx - 8, cy - R * 0.45 * Math.cos(t1) - 4);
    if (!sol.tir) { g.fillStyle = col['--rayo-2']; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`θ₂ = ${sinHtml(f(sol.t2))}°`, cx + 8, cy + R * 0.45 * Math.cos(t2) + 4); }
    else { g.fillStyle = col['--rayo-3']; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('Reflexión total', cx + R * 0.3, cy - 8); }
  }
  function dibujaPrisma(g, w, H) {
    const A = sol.A * Math.PI / 180, ht = H * 0.62, bx = ht * Math.tan(A / 2), esc_ = Math.min(1, (w * 0.28) / Math.max(bx, 1)), hh = ht * esc_, bb = bx * esc_;
    const ox = w / 2, oy = H * 0.14 + ht * esc_; // la base está en y = oy; el ápice arriba
    const Pt = (x, y) => [ox + x, oy - y];
    const ap = [0, hh], bl = [-bb, 0], br = [bb, 0];
    g.lineCap = 'round'; g.lineJoin = 'round'; g.font = '12px system-ui, sans-serif';
    const tri = () => { g.beginPath(); const p = [ap, bl, br].map((q) => Pt(...q)); g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.closePath(); };
    tri(); g.globalAlpha = 0.12; g.fillStyle = col['--accent']; g.fill(); g.globalAlpha = 1; g.strokeStyle = col['--accent']; g.lineWidth = 2.2; g.stroke();
    // punto de entrada: a media altura de la cara izquierda
    const u = 0.5, P1 = [ap[0] + u * (bl[0] - ap[0]), ap[1] + u * (bl[1] - ap[1])], ang = (t) => [Math.cos(t), Math.sin(t)];
    const inc = -A / 2 + sol.t1 * Math.PI / 180, dentro = -A / 2 + sol.r1 * Math.PI / 180, L0 = Math.min(w, H) * 0.5;
    const seg = (a, b, c, ancho) => { g.strokeStyle = c; g.lineWidth = ancho; g.beginPath(); g.moveTo(...Pt(...a)); g.lineTo(...Pt(...b)); g.stroke(); };
    const d1 = ang(inc); seg([P1[0] - d1[0] * L0, P1[1] - d1[1] * L0], P1, col['--rayo-1'], 2.6);
    // intersección del rayo interior con la cara derecha: ap + v(bb, −hh)
    const d2 = ang(dentro), den = d2[0] * (-hh) - d2[1] * bb;
    const t = ((ap[0] - P1[0]) * (-hh) - (ap[1] - P1[1]) * bb) / den, P2 = [P1[0] + d2[0] * t, P1[1] + d2[1] * t];
    seg(P1, P2, col['--rayo-2'], 2.6);
    const nrm = (sgn, A2) => [Math.cos(A2) * sgn, Math.sin(A2)];
    g.setLineDash([3, 4]); g.strokeStyle = col['--muted']; g.lineWidth = 1;
    const nL = nrm(-1, A / 2), nR = nrm(1, A / 2), nl = Math.min(w, H) * 0.12;
    seg([P1[0] - nL[0] * nl, P1[1] - nL[1] * nl], [P1[0] + nL[0] * nl, P1[1] + nL[1] * nl], col['--muted'], 1); seg([P2[0] - nR[0] * nl, P2[1] - nR[1] * nl], [P2[0] + nR[0] * nl, P2[1] + nR[1] * nl], col['--muted'], 1); g.setLineDash([]);
    if (!sol.tir) { const e = ang(A / 2 - sol.t4 * Math.PI / 180); seg(P2, [P2[0] + e[0] * L0, P2[1] + e[1] * L0], col['--rayo-1'], 2.6); }
    else { const dd = d2[0] * nR[0] + d2[1] * nR[1], rf = [d2[0] - 2 * dd * nR[0], d2[1] - 2 * dd * nR[1]]; g.save(); tri(); g.clip(); seg(P2, [P2[0] + rf[0] * L0, P2[1] + rf[1] * L0], col['--rayo-3'], 2.4); g.restore(); }
    g.fillStyle = col['--accent']; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`A = ${sinHtml(f(sol.A))}°`, ox, Pt(0, hh)[1] + 46);
    g.fillStyle = col['--rayo-1']; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(`θ₁ = ${sinHtml(f(sol.t1))}°`, Pt(...P1)[0] - L0 * 0.35, Pt(...P1)[1] - L0 * 0.35 * Math.sin(inc) - 6);
    if (!sol.tir) { g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`θ₄ = ${sinHtml(f(sol.t4))}°  ·  δ = ${sinHtml(f(sol.desv))}°`, 10, 8); }
  }
  function dibujaTelescopio(g, w, H) {
    const fe = sol.tipo === 'galileo' ? -sol.fe : sol.fe, xe = sol.tipo === 'galileo' ? sol.fo - sol.fe : sol.fo + sol.fe, tt = 0.02, a = sol.Do / 2, ae = Math.max(a / sol.M * 1.6, a * 0.08);
    const ruta = (y0) => { const m1 = -tt - y0 / sol.fo, yh = y0 + m1 * xe, m2 = m1 - yh / fe; return { m1, yh, m2 }; };
    const xmax = xe * 1.3, ml = 16, mr = 16, mt = 16, mb = 16, X = (x) => ml + ((x + xmax * 0.07) / (xmax * 1.07)) * (w - ml - mr);
    const ys = [-a, 0, a].flatMap((y0) => { const r = ruta(y0); return [y0, r.yh, r.yh + r.m2 * (xmax - xe)]; }), ymx = Math.max(...ys.map(Math.abs), a) * 1.1, Y = (y) => H / 2 - (y / ymx) * (H / 2 - mt);
    g.lineCap = 'round'; g.font = '12px system-ui, sans-serif';
    g.strokeStyle = col['--muted']; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(ml, Y(0)); g.lineTo(w - mr, Y(0)); g.stroke(); g.setLineDash([]);
    const lente = (x, semi, c, div) => { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X(x), Y(semi)); g.lineTo(X(x), Y(-semi)); g.stroke(); g.lineWidth = 2.2; for (const d of [1, -1]) { const yy = Y(d * semi), k = (div ? -1 : 1) * d; g.beginPath(); g.moveTo(X(x) - 6, yy + k * 8); g.lineTo(X(x), yy); g.lineTo(X(x) + 6, yy + k * 8); g.stroke(); } };
    lente(0, a, col['--accent'], false); lente(xe, Math.min(ae, ymx * 0.9), col['--accent'], sol.tipo === 'galileo');
    const cols = [col['--rayo-1'], col['--rayo-2'], col['--rayo-3']];
    [a * 0.9, 0, -a * 0.9].forEach((y0, i) => {
      const r = ruta(y0); g.strokeStyle = cols[i]; g.lineWidth = 2;
      g.beginPath(); g.moveTo(X(-xmax * 0.06), Y(y0 + tt * xmax * 0.06)); g.lineTo(X(0), Y(y0)); g.lineTo(X(xe), Y(r.yh)); g.lineTo(X(xmax), Y(r.yh + r.m2 * (xmax - xe))); g.stroke();
    });
    g.fillStyle = col['--muted']; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('Objetivo', X(0) + 28, 8); g.fillText('Ocular', X(xe), H - 22);
    g.textAlign = 'right'; g.fillText('Esquema, con la escala vertical ampliada', w - mr, 8);
  }
  function dibuja() {
    if (sol && sol.modo === 'sistema') return dibujaSistema();
    if (sol && sol.modo === 'refraccion') { const { g, w, h } = lienzo('#grafica'); if (!w || !h) return; return sol.sub === 'prisma' ? dibujaPrisma(g, w, h) : dibujaSnell(g, w, h); }
    if (sol && sol.modo === 'instrumento' && sol.sub === 'telescopio') { const { g, w, h } = lienzo('#grafica'); if (!w || !h) return; return dibujaTelescopio(g, w, h); }
    if (sol && sol.modo === 'instrumento') { const guardado = sol; try { sol = P.resolver({ tipo: 'convergente', f: String(guardado.f), s: String(guardado.s), h: '1' }); dibujaUno(); } finally { sol = guardado; } return; }
    dibujaUno();
  }
  function dibujaUno() {
    const { g, w, h: H } = lienzo('#grafica');
    if (!sol || !w || !H) return;
    const dir = sol.lente ? 1 : -1, fs = sol.fs, s = sol.s, ah = sol.h;
    const lejos = !sol.enfoque && Math.abs(sol.sp) > 4 * Math.max(s, Math.abs(fs));
    const xi = sol.enfoque || lejos ? null : dir * sol.sp;
    const dist = Math.max(s, Math.abs(fs));
    let xmin = -dist * 1.3, xmax = dist * 1.3;
    if (xi !== null) { xmin = Math.min(xmin, xi * 1.2); xmax = Math.max(xmax, xi * 1.2); }
    xmin = Math.min(xmin, -s * 1.15, -2 * Math.abs(fs) * (sol.lente ? 1 : 1.1)); xmax = Math.max(xmax, 0.35 * -xmin);
    const hi = xi === null ? 0 : Math.abs(sol.hp);
    const ymax = Math.max(Math.abs(ah), hi) * 1.45;
    const ml = 14, mr = 14, mt = 14, mb = 22;
    const X = (x) => ml + ((x - xmin) / (xmax - xmin)) * (w - ml - mr), Y = (y) => mt + (1 - (y + ymax) / (2 * ymax)) * (H - mt - mb);
    const y0 = Y(0), xe = X(0);
    g.font = '12px system-ui, sans-serif'; g.lineCap = 'round'; g.lineJoin = 'round';
    // eje óptico
    g.strokeStyle = col['--muted']; g.lineWidth = 1; g.setLineDash([2, 4]);
    g.beginPath(); g.moveTo(ml, y0); g.lineTo(w - mr, y0); g.stroke(); g.setLineDash([]);
    // lente o espejo
    const hv = (H - mt - mb) / 2;
    g.strokeStyle = col['--accent']; g.fillStyle = col['--accent']; g.lineWidth = 2.6;
    if (sol.lente) {
      g.beginPath(); g.moveTo(xe, y0 - hv); g.lineTo(xe, y0 + hv); g.stroke();
      const a = sol.fs > 0 ? 1 : -1, pt = (yy, d) => { g.beginPath(); g.moveTo(xe - 7, yy + d * 9 * a); g.lineTo(xe, yy); g.lineTo(xe + 7, yy + d * 9 * a); g.stroke(); };
      g.lineWidth = 2.2; pt(y0 - hv, 1); pt(y0 + hv, -1);
    } else {
      const bomba = (sol.fs > 0 ? -1 : 1) * 12; // el cóncavo se abre hacia el objeto (izquierda)
      g.beginPath(); g.moveTo(xe + bomba, y0 - hv); g.quadraticCurveTo(xe - bomba, y0, xe + bomba, y0 + hv); g.stroke();
      g.lineWidth = 1.2;
      for (let k = -8; k <= 8; k++) { const yy = y0 + (k / 8) * hv, u = (yy - y0) / hv, xx = xe + bomba * u * u; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 7, yy + 6); g.stroke(); }
    }
    // focos y centro
    g.fillStyle = col['--muted']; g.textAlign = 'center'; g.textBaseline = 'top';
    const marca = (x, t) => { if (x < xmin || x > xmax) return; g.beginPath(); g.arc(X(x), y0, 2.6, 0, 7); g.fill(); g.fillText(t, X(x), y0 + 6); };
    if (sol.lente) { marca(-fs, 'F'); marca(fs, "F′"); marca(-2 * fs, '2F'); marca(2 * fs, "2F′"); } else { marca(dir * fs, 'F'); marca(dir * 2 * fs, 'C'); }
    // rayos
    const lim = (x) => (dir > 0 ? xmax : xmin); // borde del dibujo hacia donde sale la luz
    const tramo = (xa, ya, xb, yb, c, disc) => { g.strokeStyle = c; g.setLineDash(disc ? [6, 5] : []); g.lineWidth = disc ? 1.5 : 2; g.beginPath(); g.moveTo(X(xa), Y(ya)); g.lineTo(X(xb), Y(yb)); g.stroke(); g.setLineDash([]); };
    const flecha = (x, y, c, up) => { const px = X(x), py = Y(y), s2 = up ? 1 : -1; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, Y(0)); g.lineTo(px, py); g.stroke(); g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); };
    // rayo: desde la punta del objeto hasta el elemento (en yEl) y luego con pendiente (dx, dy) hacia donde sale
    const rayo = (yEl, dx, dy, c) => {
      tramo(-s, ah, 0, yEl, c, false);
      const t = (lim(0) - 0) / dx, yf = yEl + dy * t;
      tramo(0, yEl, lim(0), yf, c, false);
      if (!sol.enfoque && !sol.real) { // prolongación hacia atrás hasta la imagen virtual
        const xv = -dir * Math.abs(sol.sp); tramo(0, yEl, xv < xmin ? xmin : xv, yEl + dy * ((xv < xmin ? xmin : xv) / dx), c, true);
      }
    };
    // 1: paralelo, sale pasando por (o viniendo de) el foco
    {
      const fo = dir * fs, sg = fs > 0 ? 1 : -1, dx = (fo - 0) * sg, dy = (0 - ah) * sg;
      rayo(ah, dx, dy, col['--rayo-1']);
    }
    // 2: por el centro del elemento
    rayo(0, dir * s, -ah, col['--rayo-2']);
    // 3: dirigido al foco del lado del objeto, sale paralelo
    if (!sol.enfoque) {
      const y3 = -ah * fs / (s - fs);
      if (Math.abs(y3) <= ymax * 0.98) {
        tramo(-s, ah, 0, y3, col['--rayo-3'], false); tramo(0, y3, lim(0), y3, col['--rayo-3'], false);
        if (!sol.real) { const xv = -dir * Math.abs(sol.sp); tramo(0, y3, Math.max(xv, xmin), y3, col['--rayo-3'], true); }
      }
    }
    // objeto e imagen
    flecha(-s, ah, col['--ink'], ah > 0);
    g.fillStyle = col['--ink']; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillText('Objeto', X(-s), y0 + 6);
    if (xi !== null) {
      const c = col['--imagen'];
      if (!sol.real) { g.save(); g.setLineDash([5, 4]); g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(xi), y0); g.lineTo(X(xi), Y(sol.hp)); g.stroke(); g.restore(); const px = X(xi), py = Y(sol.hp), s2 = sol.hp > 0 ? 1 : -1; g.fillStyle = c; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); }
      else flecha(xi, sol.hp, c, sol.hp > 0);
      g.fillStyle = c; g.textAlign = xi > xmin + (xmax - xmin) * 0.8 ? 'right' : 'left'; g.textBaseline = 'middle'; g.fillText(sol.real ? 'Imagen real' : 'Imagen virtual', X(xi) + (g.textAlign === 'left' ? 9 : -9), (y0 + Y(sol.hp)) / 2);
    } else if (!sol.enfoque) {
      g.fillStyle = col['--muted']; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('La imagen cae fuera del dibujo', w - mr, mt);
    }
  }
  window.addEventListener('resize', dibuja);
  // tema.js también avisa a este oyente al pulsar el botón claro/oscuro
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colores(); dibuja(); });

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('optica').current;
  colores(); formulario(); calcula();
  if (Herramienta.exportar) Herramienta.exportar('#grafica', { nombre: 'optica-rayos', titulo: 'Diagrama de rayos', datos: () => (sol && sol.modo === 'refraccion' ? { cab: ['Dato', 'Valor'], filas: sol.sub === 'prisma' ? [['A (°)', sol.A], ['θ₁ (°)', sol.t1], ['r₁ (°)', sol.r1], ['r₂ (°)', sol.r2], ['θ₄ (°)', sol.t4], ['δ (°)', sol.desv]] : [['n₁', sol.n1], ['n₂', sol.n2], ['θ₁ (°)', sol.t1], ['θ₂ (°)', sol.t2], ['θ crítico (°)', sol.crit]] } : sol && sol.modo === 'instrumento' ? { cab: ['Dato', 'Valor'], filas: sol.sub === 'lupa' ? [['f (cm)', sol.f], ['s (cm)', sol.s], ['M', sol.M]] : [['fo (cm)', sol.fo], ['fe (cm)', sol.fe], ['M', sol.M], ['L (cm)', sol.L]] } : sol && sol.modo === 'sistema' ? { cab: ['Lente', 'f (cm)', 's (cm)', "s′ (cm)", 'm'], filas: sol.filas.map((r) => [r.i, r.fs, r.s, r.sp, r.m]) } : { cab: ['f (cm)', 's (cm)', "s′ (cm)", 'm', 'h′ (cm)'], filas: sol ? [[sol.fs, sol.s, sol.sp, sol.m, sol.hp]] : [] }) });
  window.OpticaApp = { abrirEjemplo, resultado: () => sol && { sp: sol.sp, m: sol.m, hp: sol.hp }, estado: () => copia(sc) };
})();
