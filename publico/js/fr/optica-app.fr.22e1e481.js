(() => {
  const { $, esc, copia, txt, lienzo } = Herramienta;
  const P = Optica, f = P.f, CLAVE = 'optica-v1';

  let sc = copia(P.ejemplos[0].sc);
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && typeof g === 'object') sc = g; } catch (e) { /* sin almacenamiento */ }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(sc)); } catch (e) { /* sin almacenamiento */ } };
  let sol = null, col = {};

  const fila = (k, nom, un) => `<label for="f-${k}">${nom}${un ? ` <small>(${un})</small>` : ''}</label><input id="f-${k}" class="in" data-k="${k}" value="${esc(sc[k] ?? '')}" inputmode="decimal" autocomplete="off">`;
  const MODOS = [['uno', 'Un élément : lentille ou miroir'], ['sistema', 'Système de plusieurs lentilles'], ['refraccion', 'Réfraction : Snell et prisme'], ['instrumento', 'Instruments : loupe et télescope']];
  const lista = (k, nom, ops, cur) => `<label for="f-${k}">${nom}</label><select id="f-${k}" class="in" data-k="${k}">${ops.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const modo = () => (['sistema', 'refraccion', 'instrumento'].includes(sc.modo) ? sc.modo : 'uno');
  function formulario() {
    const cab = lista('modo', 'Ce que tu étudies', MODOS, modo());
    if (modo() === 'refraccion') {
      const pr = sc.sub === 'prisma';
      $('#campos').innerHTML = cab + lista('sub', 'Cas', [['snell', 'Loi de Snell sur une surface'], ['prisma', 'Prisme']], pr ? 'prisma' : 'snell')
        + (pr ? '<div class="sep">Prisme</div>' + fila('A', 'Angle au sommet A', '°') + fila('n', 'Indice de réfraction du prisme n', '') + fila('n0', 'Indice du milieu environnant', '') + '<div class="sep">Rayon</div>' + fila('t1', 'Angle d\'incidence sur la première face', '°')
          : '<div class="sep">Milieux</div>' + fila('n1', 'Indice du premier milieu n₁ (d\'où vient la lumière)', '') + fila('n2', 'Indice du deuxième milieu n₂', '') + '<div class="sep">Rayon</div>' + fila('t1', 'Angle d\'incidence θ₁ (depuis la normale)', '°'));
      $('#nota').textContent = pr ? 'Les angles sont mesurés depuis la normale à chaque face. Un angle d\'incidence négatif arrive de l\'autre côté de la normale. Indices typiques : air 1,000, eau 1,33, verre 1,5, diamant 2,42. La virgule décimale est acceptée.' : 'Les angles sont mesurés depuis la normale à la surface. Indices typiques : air 1,000, eau 1,33, verre 1,5, diamant 2,42. La virgule décimale est acceptée.';
      return;
    }
    if (modo() === 'instrumento') {
      const tl = sc.sub === 'telescopio';
      $('#campos').innerHTML = cab + lista('sub', 'Instrument', [['lupa', 'Loupe'], ['telescopio', 'Télescope']], tl ? 'telescopio' : 'lupa')
        + (tl ? lista('tipo', 'Type', [['kepler', 'Kepler (oculaire convergent)'], ['galileo', 'Galilée (oculaire divergent)']], sc.tipo === 'galileo' ? 'galileo' : 'kepler') + '<div class="sep">Lentilles</div>' + fila('fo', 'Focale de l\'objectif fₒ', 'cm') + fila('fe', 'Focale de l\'oculaire fₑ (valeur absolue)', 'cm') + fila('Do', 'Diamètre de l\'objectif Dₒ', 'cm') + fila('lam', 'Longueur d\'onde pour la résolution', 'nm')
          : fila('f', 'Distance focale f', 'cm') + fila('D', 'Punctum proximum de l\'œil D', 'cm') + lista('imagen', 'Où se forme l\'image', [['infinito', 'En el infinito (ojo relajado)'], ['cercano', 'Au punctum proximum (grossissement maximal)']], sc.imagen === 'cercano' ? 'cercano' : 'infinito'));
      $('#nota').textContent = tl ? 'Télescope afocal : le foyer de l\'objectif coïncide avec celui de l\'oculaire, donc l\'image finale se forme à l\'infini. La virgule décimale est acceptée.' : 'Le punctum proximum de l\'œil est la distance minimale à laquelle on voit net, environ 25 cm. La virgule décimale est acceptée.';
      return;
    }
    if (modo() === 'sistema') {
      $('#campos').innerHTML = cab + `<label for="f-datos">Lentilles, de gauche à droite <small>(une ligne par lentille)</small></label><textarea id="f-datos" class="in" data-k="datos" rows="5" autocomplete="off" spellcheck="false">${esc(sc.datos ?? '')}</textarea>`
        + '<div class="sep">Objet</div>' + fila('s', 'Distance à la première lentille', 'cm') + fila('h', 'Hauteur', 'cm');
      $('#nota').textContent = 'Chaque ligne est « convergente f » ou « divergente f » (f en valeur absolue), ou seulement f avec son signe, et, à partir de la deuxième lentille, un troisième nombre : la séparation avec la lentille précédente en cm. Exemple : « divergente 10 15 ». Jusqu’à 6 lentilles. La virgule décimale est acceptée.';
      return;
    }
    $('#campos').innerHTML = cab + `<label for="f-tipo">Élément</label><select id="f-tipo" class="in" data-k="tipo">${P.TIPOS.map((t) => `<option value="${t.clave}"${t.clave === sc.tipo ? ' selected' : ''}>${t.nombre}</option>`).join('')}</select>`
      + fila('f', 'Distance focale (valeur absolue)', 'cm') + '<div class="sep">Objet</div>' + fila('s', 'Distance à l’élément', 'cm') + fila('h', 'Hauteur', 'cm');
    $('#nota').textContent = 'Le signe de f dépend de l’élément. Objet réel placé devant (distance positive). La virgule décimale et 3e8 sont acceptés.';
  }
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

  const sel = $('#ejemplos');
  sel.innerHTML = '<option value="">Exemples…</option>' + P.ejemplos.map((e) => `<option value="${e.clave}">${e.nombre}</option>`).join('');
  sel.addEventListener('change', () => { if (sel.value) abrirEjemplo(sel.value); });
  function abrirEjemplo(clave) {
    const e = P.ejemplos.find((x) => x.clave === clave);
    if (!e) return;
    sc = copia(e.sc); formulario(); calcula(); sel.value = clave;
  }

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
    const nat = sol.enfoque ? 'À l’infini (les rayons ressortent parallèles)'
      : `${sol.real ? 'Réelle' : 'Virtuelle'}, ${sol.derecha ? 'droite' : 'renversée'}, ${sol.tam === 'égale' ? 'de même taille' : `${sol.tam} que l’objet`}`;
    $('#resumen').innerHTML = (sol.enfoque ? dato('Distance de l’image', 'Pas d’image (s′ → ∞)')
      : dato('Distance de l’image', `s′ = ${f(sol.sp)} cm`) + dato('Grandissement', `m = ${f(sol.m)}`) + dato('Hauteur de l’image', `h′ = ${f(sol.hp)} cm`))
      + dato('Nature', nat, 'ancho')
      + (sol.lente ? dato('Vergence', `P = ${f(sol.potencia)} D`) : dato('Rayon de courbure', `R = ${f(sol.radio)} cm`));
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    $('#leyenda').innerHTML = 'Rayons : <b>parallèle à l’axe</b> (passe par le foyer), <b>par le centre</b>' + (sol.enfoque ? '' : ' et <b>par le foyer</b>') + '. Ligne en pointillés : prolongement virtuel. Les hauteurs ne sont pas à l’échelle des distances.';
    dibuja();
  }

  const sinHtml = (x) => String(x).replace(/<[^>]+>/g, '');
  function resultadoRefraccion() {
    $('#tabla').innerHTML = '';
    if (sol.sub === 'prisma') {
      $('#resumen').innerHTML = dato('Sur la première face', `θ₁ = ${f(sol.t1)}° → r₁ = ${f(sol.r1)}°`) + dato('À l\'intérieur', `r₂ = A − r₁ = ${f(sol.r2)}°`)
        + (sol.tir ? dato('Deuxième face', 'Réflexion totale interne : aucune lumière ne sort', 'ancho') : dato('Sort avec', `θ₄ = ${f(sol.t4)}°`) + dato('Déviation', `δ = ${f(sol.desv)}°`))
        + dato('Déviation minimale', isFinite(sol.dmin) ? `δ_min = ${f(sol.dmin)}° (avec θ₁ = ${f(sol.t1min)}°)` : 'Il n\'y en a pas (le rayon symétrique ne sort pas)')
        + dato('Incidence minimale pour que la lumière sorte', isFinite(sol.th1lim) ? `θ₁ ≥ ${f(sol.th1lim)}°` : 'Aucune : avec cet angle au sommet la lumière ne sort jamais', 'ancho');
      $('#grafica').setAttribute('aria-label', `Rayon dans un prisme de ${sinHtml(f(sol.A))} degrés : ${sol.tir ? 'réflexion totale sur la deuxième face' : `il sort avec ${sinHtml(f(sol.t4))} degrés et est dévié de ${sinHtml(f(sol.desv))} degrés`}`);
      $('#leyenda').innerHTML = 'Rayon incident (rouge), à l\'intérieur du prisme et émergent (bleu) ; s\'il y a réflexion totale, le rayon réfléchi dans le prisme (vert). Ligne pointillée : normales aux faces. Angles en degrés.';
    } else {
      $('#resumen').innerHTML = (sol.tir ? dato('Rayon réfracté', 'Il n\'y en a pas : réflexion totale interne', 'ancho') : dato('Angle réfracté', `θ₂ = ${f(sol.t2)}°`) + dato('Déviation du rayon', `|θ₁ − θ₂| = ${f(sol.desv)}°`))
        + dato('Angle critique', isFinite(sol.crit) ? `θ_c = ${f(sol.crit)}°` : 'Il n\'y en a pas (n₁ ≤ n₂)') + dato('Angle de Brewster', `θ_B = ${f(sol.brew)}°`) + dato('Réflexion à incidence normale', `R = ${f(sol.R0 * 100)} %`);
      $('#grafica').setAttribute('aria-label', `Rayon passant d'un milieu d'indice ${sinHtml(f(sol.n1))} à un autre d'indice ${sinHtml(f(sol.n2))} avec ${sinHtml(f(sol.t1))} degrés : ${sol.tir ? 'réflexion totale' : `il est réfracté à ${sinHtml(f(sol.t2))} degrés`}`);
      $('#leyenda').innerHTML = 'Rayon incident (rouge), réfracté (bleu) et réfléchi (vert, plus épais s\'il y a réflexion totale). Ligne pointillée : la normale. La lumière vient du milieu du haut.';
    }
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    dibuja();
  }
  function resultadoInstrumento() {
    $('#tabla').innerHTML = '';
    if (sol.sub === 'lupa') {
      $('#resumen').innerHTML = dato('Grossissement angulaire', `M = ${f(sol.M)}×`) + dato('Où placer l\'objet', `s = ${f(sol.s)} cm de la lupa`) + dato('Vergence', `P = ${f(sol.P)} D`)
        + dato('Image', sol.enInf ? 'Virtuelle, à l\'infini (œil au repos)' : `Virtuelle, à ${f(sol.D)} cm (punctum proximum)`, 'ancho');
      $('#grafica').setAttribute('aria-label', `Loupe de ${sinHtml(f(sol.f))} cm : grossissement ${sinHtml(f(sol.M))}`);
      $('#leyenda').innerHTML = 'Rayons : <b>parallèle à l\'axe</b>, <b>par le centre</b> et <b>par le foyer</b>. Ligne discontinue : prolongement virtuel. Les hauteurs ne sont pas à l\'échelle des distances.';
    } else {
      $('#resumen').innerHTML = dato('Grossissement angulaire', `M = ${f(sol.tipo === 'galileo' ? sol.M : -sol.M)}× (${sol.tipo === 'galileo' ? 'imagen derecha' : 'imagen invertida'})`) + dato('Longueur du tube', `L = ${f(sol.L)} cm`)
        + dato('Pupille de sortie', `D_s = ${f(sol.pupila * 10)} mm`) + dato('Résolution (Rayleigh)', `θ = ${f(sol.res * 206264.806)}″`)
        + dato('Grossissements utiles', `de ${f(sol.mmin)}× a ${f(sol.mmax)}×`, 'ancho');
      $('#grafica').setAttribute('aria-label', `Lunette de ${sol.tipo === 'galileo' ? 'Galilée' : 'Kepler'} de grossissement ${sinHtml(f(sol.M))} et de tube de ${sinHtml(f(sol.L))} centimètres`);
      $('#leyenda').innerHTML = 'Rayons d\'une étoile hors de l\'axe : ils entrent parallèles, l\'objectif les rapproche et l\'oculaire les rend de nouveau parallèles avec plus d\'inclinaison. Schéma avec l\'échelle verticale agrandie.';
    }
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    dibuja();
  }

  function resultadoSistema() {
    const nat = sol.enfoque ? 'À l’infini (les rayons ressortent parallèles)' : `${sol.real ? 'Réelle' : 'Virtuelle'}, ${sol.derecha ? 'droite' : 'renversée'}, ${sol.tam === 'égale' ? 'de même taille' : `${sol.tam} que l’objet`}`;
    $('#resumen').innerHTML = (sol.enfoque ? dato('Image finale', 'Pas d’image (s′ → ∞)') : dato('Distance de l’image finale', `s′ = ${f(sol.sp)} cm`) + dato('Grandissement total', `m = ${f(sol.m)}`) + dato('Hauteur de l’image', `h′ = ${f(sol.hp)} cm`))
      + dato('Nature', nat, 'ancho') + (sol.n > 1 ? dato('Lentille équivalente', isFinite(sol.feq) ? `f = ${f(sol.feq)} cm` : 'Système afocal') : dato('Vergence', `P = ${f(sol.potencia)} D`));
    const fm = (v) => (isFinite(v) ? f(v) : '∞');
    $('#tabla').innerHTML = `<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tableau de chaque lentille"><table class="tabla-sis"><caption>Une ligne par lentille : l’image de chacune est l’objet de la suivante</caption><thead><tr><th scope="col">Lentille</th><th scope="col">f (cm)</th><th scope="col">s (cm)</th><th scope="col">s′ (cm)</th><th scope="col">m</th><th scope="col">Image</th></tr></thead><tbody>${sol.filas.map((r) => `<tr><th scope="row">${r.i}</th><td>${f(r.fs)}</td><td>${f(r.s)}${r.objetoVirtual ? ' (virtuel)' : ''}</td><td>${fm(r.sp)}</td><td>${fm(r.m)}</td><td>${r.enInfinito ? 'À l’infini' : r.real ? 'Réelle' : 'Virtuelle'}</td></tr>`).join('')}</tbody></table></div>`;
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html)}</li>`).join('');
    $('#leyenda').innerHTML = 'Rayons : le <b>parallèle à l’axe</b> et celui qui <b>passe par le centre de la première lentille</b>, suivis lentille après lentille avec des matrices de rayons. Fines lignes en pointillés : images intermédiaires. Longue ligne en pointillés : prolongement virtuel. Les hauteurs ne sont pas à l’échelle des distances.';
    $('#grafica').setAttribute('aria-label', `Diagramme de rayons de ${sol.n} lentilles : ${sol.enfoque ? 'l’image finale est à l’infini' : `image finale ${sol.real ? 'réelle' : 'virtuelle'} à ${f(sol.sp).replace(/<[^>]+>/g, '')} cm de la dernière lentille, avec un grandissement ${f(sol.m).replace(/<[^>]+>/g, '')}`}`);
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
    F.forEach((r) => {
      const xe = X(r.x), a = r.fs > 0 ? 1 : -1; g.strokeStyle = col['--accent']; g.fillStyle = col['--accent']; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(xe, y0 - hv); g.lineTo(xe, y0 + hv); g.stroke(); g.lineWidth = 2.2;
      for (const d of [1, -1]) { const yy = y0 - d * hv; g.beginPath(); g.moveTo(xe - 7, yy + d * 9 * a); g.lineTo(xe, yy); g.lineTo(xe + 7, yy + d * 9 * a); g.stroke(); }
      g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`L${r.i}`, xe, y0 + hv - 16);
    });
    const tramo = (xa, ya, xb, yb, c, disc) => { g.strokeStyle = c; g.setLineDash(disc ? [6, 5] : []); g.lineWidth = disc ? 1.5 : 2; g.beginPath(); g.moveTo(X(xa), Y(ya)); g.lineTo(X(xb), Y(yb)); g.stroke(); g.setLineDash([]); };
    const rayo = (R, c) => {
      const pts = R.pts; for (let i = 1; i < pts.length; i++) tramo(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, false);
      const xs = isFinite(xi) ? (xi > xl ? xi : xl + (xmax - xl) * 0.9) : xmax, yEnd = (x) => R.y + R.th * (x - R.xa);
      tramo(R.xa, R.y, Math.max(xs, xl), yEnd(Math.max(xs, xl)), c, false);
      if (isFinite(xi) && xi < xl) tramo(R.xa, R.y, xi, yEnd(xi), c, true);
    };
    rayo(sol.rayoA, col['--rayo-1']); rayo(sol.rayoB, col['--rayo-2']);
    const flecha = (x, y, c, disc) => { const px = X(x), py = Y(y), s2 = y > 0 ? 1 : -1; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = disc ? 1.4 : 2.6; g.setLineDash(disc ? [4, 4] : []); g.beginPath(); g.moveTo(px, y0); g.lineTo(px, py); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); };
    flecha(-sol.s, ah, col['--ink'], false); g.fillStyle = col['--ink']; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('Objet', X(-sol.s), y0 + 6);
    inter.forEach((q, i) => { const ultima = i === inter.length - 1 && q.r.i === F.length; flecha(q.x, q.hp, ultima ? col['--imagen'] : col['--muted'], !ultima || !q.r.real); g.fillStyle = ultima ? col['--imagen'] : col['--muted']; g.textAlign = 'center'; g.textBaseline = q.hp > 0 ? 'bottom' : 'top'; g.fillText(ultima ? (q.r.real ? 'Image finale réelle' : 'Image finale virtuelle') : `I${q.r.i}`, X(q.x), Y(q.hp) + (q.hp > 0 ? -3 : 14)); });
    if (!isFinite(xi)) { g.fillStyle = col['--muted']; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('L’image finale est à l’infini', w - mr, mt); }
    g.restore();
  }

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
    else { g.fillStyle = col['--rayo-3']; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('Réflexion totale', cx + R * 0.3, cy - 8); }
  }
  function dibujaPrisma(g, w, H) {
    const A = sol.A * Math.PI / 180, ht = H * 0.62, bx = ht * Math.tan(A / 2), esc_ = Math.min(1, (w * 0.28) / Math.max(bx, 1)), hh = ht * esc_, bb = bx * esc_;
    const ox = w / 2, oy = H * 0.14 + ht * esc_; // la base está en y = oy; el ápice arriba
    const Pt = (x, y) => [ox + x, oy - y];
    const ap = [0, hh], bl = [-bb, 0], br = [bb, 0];
    g.lineCap = 'round'; g.lineJoin = 'round'; g.font = '12px system-ui, sans-serif';
    const tri = () => { g.beginPath(); const p = [ap, bl, br].map((q) => Pt(...q)); g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.closePath(); };
    tri(); g.globalAlpha = 0.12; g.fillStyle = col['--accent']; g.fill(); g.globalAlpha = 1; g.strokeStyle = col['--accent']; g.lineWidth = 2.2; g.stroke();
    const u = 0.5, P1 = [ap[0] + u * (bl[0] - ap[0]), ap[1] + u * (bl[1] - ap[1])], ang = (t) => [Math.cos(t), Math.sin(t)];
    const inc = -A / 2 + sol.t1 * Math.PI / 180, dentro = -A / 2 + sol.r1 * Math.PI / 180, L0 = Math.min(w, H) * 0.5;
    const seg = (a, b, c, ancho) => { g.strokeStyle = c; g.lineWidth = ancho; g.beginPath(); g.moveTo(...Pt(...a)); g.lineTo(...Pt(...b)); g.stroke(); };
    const d1 = ang(inc); seg([P1[0] - d1[0] * L0, P1[1] - d1[1] * L0], P1, col['--rayo-1'], 2.6);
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
    g.fillStyle = col['--muted']; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('Objectif', X(0) + 28, 8); g.fillText('Oculaire', X(xe), H - 22);
    g.textAlign = 'right'; g.fillText('Schéma, avec l\'échelle verticale agrandie', w - mr, 8);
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
    g.strokeStyle = col['--muted']; g.lineWidth = 1; g.setLineDash([2, 4]);
    g.beginPath(); g.moveTo(ml, y0); g.lineTo(w - mr, y0); g.stroke(); g.setLineDash([]);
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
    g.fillStyle = col['--muted']; g.textAlign = 'center'; g.textBaseline = 'top';
    const marca = (x, t) => { if (x < xmin || x > xmax) return; g.beginPath(); g.arc(X(x), y0, 2.6, 0, 7); g.fill(); g.fillText(t, X(x), y0 + 6); };
    if (sol.lente) { marca(-fs, 'F'); marca(fs, "F′"); marca(-2 * fs, '2F'); marca(2 * fs, "2F′"); } else { marca(dir * fs, 'F'); marca(dir * 2 * fs, 'C'); }
    const lim = (x) => (dir > 0 ? xmax : xmin); // borde del dibujo hacia donde sale la luz
    const tramo = (xa, ya, xb, yb, c, disc) => { g.strokeStyle = c; g.setLineDash(disc ? [6, 5] : []); g.lineWidth = disc ? 1.5 : 2; g.beginPath(); g.moveTo(X(xa), Y(ya)); g.lineTo(X(xb), Y(yb)); g.stroke(); g.setLineDash([]); };
    const flecha = (x, y, c, up) => { const px = X(x), py = Y(y), s2 = up ? 1 : -1; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, Y(0)); g.lineTo(px, py); g.stroke(); g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); };
    const rayo = (yEl, dx, dy, c) => {
      tramo(-s, ah, 0, yEl, c, false);
      const t = (lim(0) - 0) / dx, yf = yEl + dy * t;
      tramo(0, yEl, lim(0), yf, c, false);
      if (!sol.enfoque && !sol.real) { // prolongación hacia atrás hasta la imagen virtual
        const xv = -dir * Math.abs(sol.sp); tramo(0, yEl, xv < xmin ? xmin : xv, yEl + dy * ((xv < xmin ? xmin : xv) / dx), c, true);
      }
    };
    {
      const fo = dir * fs, sg = fs > 0 ? 1 : -1, dx = (fo - 0) * sg, dy = (0 - ah) * sg;
      rayo(ah, dx, dy, col['--rayo-1']);
    }
    rayo(0, dir * s, -ah, col['--rayo-2']);
    if (!sol.enfoque) {
      const y3 = -ah * fs / (s - fs);
      if (Math.abs(y3) <= ymax * 0.98) {
        tramo(-s, ah, 0, y3, col['--rayo-3'], false); tramo(0, y3, lim(0), y3, col['--rayo-3'], false);
        if (!sol.real) { const xv = -dir * Math.abs(sol.sp); tramo(0, y3, Math.max(xv, xmin), y3, col['--rayo-3'], true); }
      }
    }
    flecha(-s, ah, col['--ink'], ah > 0);
    g.fillStyle = col['--ink']; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillText('Objet', X(-s), y0 + 6);
    if (xi !== null) {
      const c = col['--imagen'];
      if (!sol.real) { g.save(); g.setLineDash([5, 4]); g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(xi), y0); g.lineTo(X(xi), Y(sol.hp)); g.stroke(); g.restore(); const px = X(xi), py = Y(sol.hp), s2 = sol.hp > 0 ? 1 : -1; g.fillStyle = c; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py + 9 * s2); g.lineTo(px + 5, py + 9 * s2); g.closePath(); g.fill(); }
      else flecha(xi, sol.hp, c, sol.hp > 0);
      g.fillStyle = c; g.textAlign = xi > xmin + (xmax - xmin) * 0.8 ? 'right' : 'left'; g.textBaseline = 'middle'; g.fillText(sol.real ? 'Image réelle' : 'Image virtuelle', X(xi) + (g.textAlign === 'left' ? 9 : -9), (y0 + Y(sol.hp)) / 2);
    } else if (!sol.enfoque) {
      g.fillStyle = col['--muted']; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('L’image tombe en dehors du dessin', w - mr, mt);
    }
  }
  window.addEventListener('resize', dibuja);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colores(); dibuja(); });

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('optica').current;
  colores(); formulario(); calcula();
  if (Herramienta.exportar) Herramienta.exportar('#grafica', { nombre: 'optica-rayos', titulo: 'Diagramme de rayons', datos: () => (sol && sol.modo === 'refraccion' ? { cab: ['Donnée', 'Valeur'], filas: sol.sub === 'prisma' ? [['A (°)', sol.A], ['θ₁ (°)', sol.t1], ['r₁ (°)', sol.r1], ['r₂ (°)', sol.r2], ['θ₄ (°)', sol.t4], ['δ (°)', sol.desv]] : [['n₁', sol.n1], ['n₂', sol.n2], ['θ₁ (°)', sol.t1], ['θ₂ (°)', sol.t2], ['θ critique (°)', sol.crit]] } : sol && sol.modo === 'instrumento' ? { cab: ['Donnée', 'Valeur'], filas: sol.sub === 'lupa' ? [['f (cm)', sol.f], ['s (cm)', sol.s], ['M', sol.M]] : [['fo (cm)', sol.fo], ['fe (cm)', sol.fe], ['M', sol.M], ['L (cm)', sol.L]] } : sol && sol.modo === 'sistema' ? { cab: ['Lentille', 'f (cm)', 's (cm)', "s′ (cm)", 'm'], filas: sol.filas.map((r) => [r.i, r.fs, r.s, r.sp, r.m]) } : { cab: ['f (cm)', 's (cm)', "s′ (cm)", 'm', 'h′ (cm)'], filas: sol ? [[sol.fs, sol.s, sol.sp, sol.m, sol.hp]] : [] }) });
  window.OpticaApp = { abrirEjemplo, resultado: () => sol && { sp: sol.sp, m: sol.m, hp: sol.hp }, estado: () => copia(sc) };
})();

