(() => {
  const { $ } = Herramienta;
  const CLAVE = 'energia-v1';
  const MODOS = { rampa: 'Rampe et ressort', rizo: 'Boucle', pendulo: 'Pendule', montana: 'Montagnes russes', fuerza: 'Force variable', potencial: 'Courbe de potentiel' };
  const CAMPOS_DE = {
    rizo: [{ sep: 'Chariot' }, { k: 'm', nom: 'Masse', u: 'kg' }, { k: 'v0', nom: 'Vitesse initiale', u: 'm/s' }, { k: 'g', nom: 'Gravité', u: 'm/s²' }, { sep: 'Parcours' }, { k: 'h', nom: 'Hauteur de départ', u: 'm' }, { k: 'R', nom: 'Rayon de la boucle', u: 'm' }, { k: 'mu', nom: 'Frottement μ (0 = sans frottement)', u: '' }],
    pendulo: [{ k: 'm', nom: 'Masse', u: 'kg' }, { k: 'L', nom: 'Longueur du fil', u: 'm' }, { k: 'th0', nom: 'Angle initial θ₀', u: '°' }, { k: 'v0', nom: 'Ou vitesse en bas', u: 'm/s' }, { k: 'th', nom: 'Angle demandé θ', u: '°' }, { k: 'g', nom: 'Gravité', u: 'm/s²' }, { k: 'Fr', nom: 'Force de frottement constante F_r (0 = aucune)', u: 'N' }],
    montana: [{ k: 'm', nom: 'Masse', u: 'kg' }, { k: 'alturas', nom: 'Hauteurs des points', u: 'm', texto: true }, { k: 'sep', nom: 'Distance entre les points', u: 'm' }, { k: 'v0', nom: 'Vitesse au premier', u: 'm/s' }, { k: 'g', nom: 'Gravité', u: 'm/s²' }],
    fuerza: [{ k: 'puntos', nom: 'Points (x F ; x F…)', u: 'm, N', texto: true }, { k: 'm', nom: 'Masse', u: 'kg' }, { k: 'v0', nom: 'Vitesse initiale', u: 'm/s' }, { k: 't', nom: 'Temps nécessaire', u: 's' }],
  };
  const NOTAS = {
    rampa: 'À partir de la compression souhaitée, on calcule la constante du ressort qui la produit.',
    rizo: 'La hauteur se mesure depuis le bas de la boucle. Avec un frottement μ > 0 sur toute la piste, on calcule aussi combien de tours il ferait dans un anneau fermé.',
    pendulo: 'Donne l’angle de départ ou la vitesse au point le plus bas. Avec une force de frottement constante (air, axe), on compte les tours complets.',
    montana: 'Sans frottement. Écris les hauteurs séparées par des points-virgules : 30 ; 8 ; 22.',
    potencial: 'L’énergie totale E est une droite horizontale : le corps ne peut se trouver qu’où U(x) ≤ E. Avec la position x₀, on calcule sa vitesse et la force à cet endroit.',
    fuerza: 'Le graphique F(x) est formé de segments droits entre les points. La masse, la vitesse initiale et le temps sont facultatifs.',
  };
  const CAMPOS_RAMPA = [
    { sep: 'Bloc' },
    { k: 'm', nom: 'Masse', u: 'kg' },
    { k: 'v0', nom: 'Vitesse initiale', u: 'm/s' },
    { k: 'g', nom: 'Gravité', u: 'm/s²' },
    { sep: 'Rampe' },
    { k: 'h', nom: 'Hauteur', u: 'm' },
    { k: 'ang', nom: 'Angle', u: '°' },
    { k: 'mu1', nom: 'Frottement μ₁', u: '' },
    { sep: 'Tronçon horizontal et ressort' },
    { k: 'd', nom: 'Longueur du tronçon', u: 'm' },
    { k: 'mu2', nom: 'Frottement μ₂', u: '' },
    { k: 'k', nom: 'Constante du ressort', u: 'N/m' },
    { k: 'xobj', nom: 'Compression souhaitée', u: 'm' },
  ];
  const TIPOS_U = [['armonico', 'Ressort : U = ½ k x²'], ['doble', 'Double puits : U = a x⁴ − b x²'], ['lj', 'Lennard-Jones : U = 4ε[(σ/r)¹² − (σ/r)⁶]']];
  const CAMPOS_U = {
    armonico: [{ k: 'k', nom: 'Constante k', u: 'N/m' }],
    doble: [{ k: 'a', nom: 'Coefficient a', u: 'J/m⁴' }, { k: 'b', nom: 'Coefficient b', u: 'J/m²' }],
    lj: [{ k: 'eps', nom: 'Profondeur ε', u: 'J' }, { k: 'sigma', nom: 'Distance σ', u: 'm' }],
  };
  const camposDe = (m) => (m === 'potencial' ? [{ k: 'tipo', nom: 'Potentiel', sel: TIPOS_U }, { k: 'm', nom: 'Masse', u: 'kg' }, ...CAMPOS_U[esc.tipo] || CAMPOS_U.armonico, { k: 'E', nom: 'Énergie totale E', u: 'J' }, { k: 'x0', nom: esc.tipo === 'lj' ? 'Distance r₀ (facultatif)' : 'Position x₀ (facultatif)', u: 'm' }] : CAMPOS_DE[m] || CAMPOS_RAMPA);
  const modo = () => esc.modo || 'rampa';
  const ENERGIAS = [
    { k: 'K', nom: 'Cinétique', col: '--e-k' },
    { k: 'Ug', nom: 'Gravitationnelle', col: '--e-g' },
    { k: 'Ue', nom: 'Élastique', col: '--e-e' },
    { k: 'Q', nom: 'Chaleur', col: '--e-q' },
  ];

  let esc = { ...Energia.ejemplos[0].sc };
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && typeof g === 'object') esc = g.modo && g.modo !== 'rampa' ? g : { ...esc, ...g }; } catch (e) {}
  let sim = null, sol = null, t = 0, jugando = false, ultimo = 0;
  const fijo = (x, d, ancho = 0) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−').padStart(ancho, ' ');
  const lee = (el, texto) => { el.innerHTML = texto.split(' · ').map((x) => `<span>${x}</span>`).join(' · '); };
  const anchoDe = (vals, d) => Math.max(...vals.map((v) => fijo(v, d).length));
  let anchos = null; // anchos de la lectura para la simulación actual
  let col = {};

  const campos = $('#campos');
  function formulario() {
    campos.innerHTML = camposDe(modo()).map((c) => (c.sep ? `<div class="sep">${c.sep}</div>` : c.sel ? `<label for="c-${c.k}">${c.nom}</label><select id="c-${c.k}" class="in">${c.sel.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>` : `<label for="c-${c.k}">${c.nom}${c.u ? ` <small>(${c.u})</small>` : ''}</label><input id="c-${c.k}" class="in${c.texto ? ' ancho-texto' : ''}" ${c.texto ? '' : 'inputmode="decimal" '}autocomplete="off">`)).join('');
    for (const b of document.querySelectorAll('#modos button')) b.setAttribute('aria-selected', String(b.dataset.m === modo()));
    $('#nota').textContent = NOTAS[modo()];
    const fz = modo() === 'fuerza' || modo() === 'potencial';
    for (const q of ['.controles', '#barras', '#grafica']) $(q).hidden = fz;
  }
  const rellena = () => { formulario(); for (const c of camposDe(modo())) if (c.k) $('#c-' + c.k).value = String(esc[c.k] ?? '').replace(/(\d)\.(\d)/g, '$1,$2'); };
  $('#modos').innerHTML = Object.entries(MODOS).map(([k, t]) => `<button type="button" role="tab" data-m="${k}">${t}</button>`).join('');
  $('#modos').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.m === modo()) return;
    const ej = Energia.ejemplos.find((x) => (x.sc.modo || 'rampa') === b.dataset.m);
    esc = { ...ej.sc }; rellena(); $('#ejemplos').value = ''; calcula(true);
  });
  campos.addEventListener('input', (e) => {
    const k = e.target.id.slice(2);
    esc[k] = e.target.value;
    $('#ejemplos').value = '';
    if (modo() === 'potencial' && k === 'tipo') { esc = { ...Energia.ejemplos.find((x) => x.sc.modo === 'potencial' && x.sc.tipo === esc.tipo).sc }; rellena(); }
    calcula(true);
  });
  const sel = $('#ejemplos');
  sel.innerHTML = '<option value="">Exemples…</option>' + Object.entries(MODOS).map(([k, t]) => `<optgroup label="${t}">${Energia.ejemplos.filter((e) => (e.sc.modo || 'rampa') === k).map((e) => `<option value="${e.clave}">${e.nombre}</option>`).join('')}</optgroup>`).join('');
  sel.addEventListener('change', () => { if (sel.value) abrirEjemplo(sel.value); });
  function abrirEjemplo(clave) {
    const e = Energia.ejemplos.find((x) => x.clave === clave);
    if (!e) return;
    esc = { ...e.sc }; rellena(); sel.value = clave; calcula(true);
  }

  function calcula(guardar) {
    const err = $('#error');
    try {
      sol = Energia.resolver(esc);
      sim = sol.sim !== undefined ? sol.sim : Energia.simular(esc, 20);
    } catch (e) {
      err.textContent = e.message; err.hidden = false;
      $('#resumen').innerHTML = ''; $('#pasos').innerHTML = '';
      return;
    }
    err.hidden = true;
    if (guardar) try { localStorage.setItem(CLAVE, JSON.stringify(esc)); } catch (e) {}
    t = 0; para();
    pintaResultados();
    dibuja();
  }

  function pintaResultados() {
    const f = Energia.f, r = sol.res, filas = [];
    const mo = modo();
    if (mo !== 'fuerza' && mo !== 'potencial') filas.push(['E₀', f(sol.Ei) + ' J']);
    if (mo === 'rizo') {
      filas.push(['v en bas', f(r.vAbajo) + ' m/s'], ['Hauteur minimale', f(r.hmin) + ' m']);
      if (r.completa) filas.push(['v en haut', f(r.vArriba) + ' m/s'], ['Normale en haut', f(r.Narriba) + ' N']);
      else if (r.ydesp !== undefined) filas.push(['Décolle à', f(r.ydesp) + ' m de hauteur']);
      else filas.push(['Monte jusqu’à', f(r.ymax) + ' m et revient']);
      if (r.vueltas !== undefined) filas.push(['Tours dans un anneau fermé', r.vueltasCompletas === Infinity ? 'plus de 200' : `${f(r.vueltas)} (${r.vueltasCompletas} completa${r.vueltasCompletas === 1 ? '' : 's'})`]);
    } else if (mo === 'pendulo') {
      filas.push(['v en bas', f(r.vAbajo) + ' m/s'], ['Tension en bas', f(r.Tabajo) + ' N']);
      if (r.vEn !== undefined) filas.push(['v en θ', f(r.vEn) + ' m/s'], ['Tension en θ', f(r.TEn) + ' N']);
      if (r.vuelta) filas.push(['v en haut', f(r.vArriba) + ' m/s']);
      if (r.angAfloja !== undefined) filas.push(['Le fil se détend à', f(r.angAfloja) + '° depuis le bas']);
      if (r.vueltas !== undefined) filas.push(['Tours complets', String(r.vueltas)]);
    } else if (mo === 'montana') {
      r.v.forEach((v, i) => filas.push([`v au point ${i + 2}`, f(v) + ' m/s']));
      if (r.llega < sim.p.hs.length) filas.push(['N’atteint pas le point', String(r.llega + 1)]);
    } else if (mo === 'potencial') {
      filas.push(['Énergie totale', f(r.E) + ' J'], ['Minimum de U', f(r.Emin) + ' J']);
      const nx = r.curva.nomX;
      r.regiones.forEach((q, i) => { const et = r.regiones.length > 1 ? ` ${i + 1}` : ''; filas.push([`Points de rebroussement${et}`, isFinite(q.b) ? `${nx} = ${f(q.a)} y ${f(q.b)} m` : `${nx} = ${f(q.a)} m (il n’y en a pas d’autre)`]); if (q.ligada) filas.push([`Vitesse maximale${et}`, f(q.vmax) + ' m/s'], [`Période${et}`, f(q.T) + ' s']); });
      filas.push(['Mouvement', r.ligada ? 'ligado (oscila)' : 'no ligado (escapa)']);
      if (r.x0 !== undefined) filas.push([`Vitesse en ${nx}₀`, f(r.v0) + ' m/s'], [`Force en ${nx}₀`, f(r.F0) + ' N']);
    } else if (mo === 'fuerza') {
      filas.push(['Travail', f(r.W) + ' J']);
      if (r.v !== undefined) filas.push(['Vitesse finale', r.v === null ? 's’arrête avant' : f(r.v) + ' m/s']);
      if (r.Pmedia !== undefined) filas.push(['Puissance moyenne', f(r.Pmedia) + ' W']);
      if (r.Pfin !== undefined) filas.push(['Puissance à la fin', f(r.Pfin) + ' W']);
    }
    if (r.hmin !== undefined && mo === 'rampa') filas.push(['Hauteur minimale pour atteindre le ressort', f(r.hmin) + ' m']);
    if (r.kPara !== undefined && r.kPara > 0) filas.push(['k pour cette compression', f(r.kPara) + ' N/m']);
    if (r.quieto) filas.push(['Mouvement', 'ne démarre pas']);
    if (r.vB !== undefined) filas.push(['v au pied de la rampe', f(r.vB) + ' m/s']);
    if (r.paraRampa !== undefined) filas.push(['S’arrête sur la rampe après', f(r.paraRampa) + ' m']);
    if (r.paraLlano !== undefined) filas.push(['S’arrête sur le plat après', f(r.paraLlano) + ' m']);
    if (r.vC !== undefined) filas.push(['v en arrivant au ressort', f(r.vC) + ' m/s']);
    if (r.x !== undefined) filas.push(['Compression maximale', f(r.x) + ' m'], ['Force maximale du ressort', f(r.Fmax) + ' N']);
    $('#resumen').innerHTML = filas.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${Mates.html(p.t)}</strong>${Mates.html(p.html, true)}</li>`).join('');
  }

  function enT(tt) {
    const P = sim.puntos;
    if (tt <= P[0].t) return P[0];
    if (tt >= P[P.length - 1].t) return P[P.length - 1];
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].t <= tt) lo = mid; else hi = mid; }
    const a = P[lo], b = P[hi], u = b.t > a.t ? (tt - a.t) / (b.t - a.t) : 0;
    const o = { t: tt };
    for (const k of ['s', 'v', 'K', 'Ug', 'Ue', 'Q', 'x', 'px', 'py']) o[k] = a[k] + (b[k] - a[k]) * u;
    o.libre = b.libre;
    return o;
  }
  const tFin = () => (sim ? sim.puntos[sim.puntos.length - 1].t : 0);

  function colores() {
    const cs = getComputedStyle(document.documentElement);
    for (const k of ['--ink', '--muted', '--line', '--bg', '--panel', '--accent', '--suelo', '--bloque', '--e-k', '--e-g', '--e-e', '--e-q']) col[k] = cs.getPropertyValue(k).trim();
  }
  const lienzo = (c) => Herramienta.lienzo(c);

  function bola(g, x, y, r, dx, dy, v, vmax) {
    g.fillStyle = col['--bloque']; g.strokeStyle = col['--ink']; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); g.stroke();
    if (Math.abs(v) > 1e-3 && (dx || dy)) {
      const L = Math.hypot(dx, dy), lon = (Math.abs(v) / Math.max(vmax, 1e-9)) * 50 + 8, ux = dx / L, uy = dy / L;
      g.strokeStyle = col['--e-k']; g.fillStyle = col['--e-k']; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * lon, y + uy * lon); g.stroke();
      g.beginPath(); g.moveTo(x + ux * (lon + 8), y + uy * (lon + 8)); g.lineTo(x + ux * lon - uy * 5, y + uy * lon + ux * 5); g.lineTo(x + ux * lon + uy * 5, y + uy * lon - ux * 5); g.closePath(); g.fill();
    }
  }
  function rumbo(e) {
    const P = sim.puntos; let i = 0; while (i < P.length - 1 && P[i].t < e.t) i++;
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, Math.max(i, 1))];
    return [b.px - a.px, b.py - a.py];
  }
  function cotas(g, t, x, y, al = 'left') { g.fillStyle = col['--muted']; g.font = '12px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function dibujaRizo(e) {
    const { g, w, h: H } = lienzo($('#lienzo')), p = sim.p, pad = 20;
    const ancho = p.xc + p.R * 2.6, alto = Math.max(p.h, 2 * p.R) * 1.08, sx = Math.min((w - 2 * pad) / ancho, (H - 2 * pad) / alto);
    const X = (x) => pad + x * sx, Y = (y) => H - pad - y * sx;
    g.strokeStyle = col['--suelo']; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(X(0), Y(p.h)); g.lineTo(X(p.Lx), Y(0)); g.lineTo(X(ancho), Y(0)); g.stroke();
    g.beginPath(); g.arc(X(p.xc), Y(p.R), p.R * sx, 0, 2 * Math.PI); g.stroke();
    g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeStyle = col['--muted']; const hm = sol.res.hmin; if (isFinite(hm)) { g.beginPath(); g.moveTo(X(0) - 6, Y(hm)); g.lineTo(X(p.Lx * 0.9), Y(hm)); g.stroke(); } g.setLineDash([]);
    if (isFinite(hm)) cotas(g, `h min = ${Energia.f(hm)} m`, X(0) + 4, Y(hm) - 9); cotas(g, `R = ${Energia.f(p.R)} m`, X(p.xc), Y(p.R), 'center');
    const vmax = Math.max(...sim.puntos.map((q) => q.v)), [dx, dy] = rumbo(e);
    bola(g, X(e.px ?? 0), Y(e.py ?? p.h) - 9, 9, dx, -dy, e.v, vmax);
  }
  function dibujaPendulo(e) {
    const { g, w, h: H } = lienzo($('#lienzo')), p = sim.p, cx = w / 2, cy = H * 0.45, sx = Math.min(H * 0.42, w * 0.4) / p.L;
    g.strokeStyle = col['--suelo']; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 40, cy); g.lineTo(cx + 40, cy); g.stroke();
    g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeStyle = col['--line']; g.beginPath(); g.arc(cx, cy, p.L * sx, 0, 2 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + p.L * sx); g.stroke(); g.setLineDash([]);
    const bx = cx + (e.px ?? 0) * sx, by = cy - (e.py ?? -p.L) * sx;
    if (!e.libre) { g.strokeStyle = col['--ink']; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(bx, by); g.stroke(); }
    const vmax = Math.max(...sim.puntos.map((q) => q.v)), [dx, dy] = rumbo(e);
    bola(g, bx, by, 11, dx, -dy, e.v, vmax);
    cotas(g, `L = ${Energia.f(p.L)} m`, cx + 46, cy - 2);
  }
  function dibujaMontana(e) {
    const { g, w, h: H } = lienzo($('#lienzo')), p = sim.p, pad = 22;
    const xmax = p.pt[p.pt.length - 1].x, ymax = Math.max(...p.hs) * 1.1 + 1, sx = (w - 2 * pad) / xmax, sy = Math.min((H - 2 * pad) / ymax, sx * 1.5);
    const X = (x) => pad + x * sx, Y = (y) => H - pad - y * sy;
    g.fillStyle = col['--suelo']; g.beginPath(); g.moveTo(X(0), Y(0)); p.pt.forEach((q) => g.lineTo(X(q.x), Y(q.y))); g.lineTo(X(xmax), Y(0)); g.closePath(); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = col['--suelo']; g.lineWidth = 4; g.beginPath(); p.pt.forEach((q, i) => (i ? g.lineTo(X(q.x), Y(q.y)) : g.moveTo(X(q.x), Y(q.y)))); g.stroke();
    const hmax = sol.Ei / (p.m * p.g); g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeStyle = col['--e-g']; g.beginPath(); g.moveTo(X(0), Y(hmax)); g.lineTo(X(xmax), Y(hmax)); g.stroke(); g.setLineDash([]);
    cotas(g, `hauteur maximale possible ${Energia.f(hmax)} m`, X(xmax), Y(hmax) - 9, 'right');
    p.hs.forEach((hh, i) => cotas(g, String(i + 1), X(i * p.sep), Y(hh) - 14, 'center'));
    const vmax = Math.max(...sim.puntos.map((q) => q.v)), [dx, dy] = rumbo(e);
    bola(g, X(e.px ?? 0), Y(e.py ?? p.hs[0]) - 8, 8, dx * sx, -dy * sy, e.v, vmax);
  }
  function dibujaFuerza() {
    const { g, w, h: H } = lienzo($('#lienzo')), P = sol.p.pares, l = 48, r = 14, top = 14, b = 28;
    const x0 = Math.min(0, P[0][0]), x1 = P[P.length - 1][0], Fs = P.map((q) => q[1]), Fmin = Math.min(0, ...Fs), Fmax = Math.max(0, ...Fs), dF = Fmax - Fmin || 1;
    const X = (x) => l + ((x - x0) / (x1 - x0)) * (w - l - r), Y = (F) => H - b - ((F - Fmin) / dF) * (H - top - b);
    for (let i = 1; i < P.length; i++) {
      const [xa, Fa] = P[i - 1], [xb, Fb] = P[i];
      const corta = Fa * Fb < 0 ? xa + ((xb - xa) * Fa) / (Fa - Fb) : null;
      const trozos = corta === null ? [[xa, Fa, xb, Fb]] : [[xa, Fa, corta, 0], [corta, 0, xb, Fb]];
      for (const [u1, F1, u2, F2] of trozos) { g.fillStyle = F1 + F2 >= 0 ? col['--e-g'] : col['--e-e']; g.globalAlpha = 0.28; g.beginPath(); g.moveTo(X(u1), Y(0)); g.lineTo(X(u1), Y(F1)); g.lineTo(X(u2), Y(F2)); g.lineTo(X(u2), Y(0)); g.closePath(); g.fill(); g.globalAlpha = 1; }
    }
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = col['--muted'];
    for (const v of Herramienta.marcas(Fmin, Fmax, 5)) { g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(w - r, Y(v)); g.stroke(); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(Energia.f(v, 2), l - 4, Y(v)); }
    for (const v of Herramienta.marcas(x0, x1, 6)) { g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(Energia.f(v, 2), X(v), H - b + 6); }
    g.strokeStyle = col['--ink']; g.beginPath(); g.moveTo(l, Y(0)); g.lineTo(w - r, Y(0)); g.stroke();
    g.strokeStyle = col['--e-k']; g.lineWidth = 2.2; g.beginPath(); P.forEach(([x, F], i) => (i ? g.lineTo(X(x), Y(F)) : g.moveTo(X(x), Y(F)))); g.stroke();
    g.fillStyle = col['--e-k']; for (const [x, F] of P) { g.beginPath(); g.arc(X(x), Y(F), 3.5, 0, 2 * Math.PI); g.fill(); }
    cotas(g, 'F (N)', l + 4, top + 2); cotas(g, 'x (m)', w - r, Y(0) - 10, 'right');
    cotas(g, `W = aire = ${Herramienta.txt(Energia.f(sol.res.W))} J`, w - r, top + 2, 'right');
  }
  function dibujaPotencial() {
    const { g, w, h: H } = lienzo($('#lienzo')), c = sol.res.curva, l = 52, r = 14, top = 18, b = 30, x0 = c.xs[0], x1 = c.xs[c.xs.length - 1], dy = c.ymax - c.ymin || 1;
    const X = (x) => l + ((x - x0) / (x1 - x0)) * (w - l - r), Y = (u) => H - b - ((Math.max(c.ymin, Math.min(c.ymax, u)) - c.ymin) / dy) * (H - top - b);
    const E = sol.res.E;
    g.fillStyle = col['--e-g']; g.globalAlpha = 0.18;
    for (const q of sol.res.regiones) { const a = Math.max(q.a, x0), z = Math.min(isFinite(q.b) ? q.b : x1, x1); g.fillRect(X(a), top, X(z) - X(a), H - top - b); }
    g.globalAlpha = 1;
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = col['--muted'];
    for (const v of Herramienta.marcas(c.ymin, c.ymax, 5)) { g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(w - r, Y(v)); g.stroke(); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(Energia.f(v, 2), l - 4, Y(v)); }
    for (const v of Herramienta.marcas(x0, x1, 6)) { g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(Energia.f(v, 2), X(v), H - b + 6); }
    g.strokeStyle = col['--e-k']; g.lineWidth = 2.4; g.beginPath(); let abierto = false;
    c.xs.forEach((x, i) => { const u = c.Us[i]; if (u > c.ymax) { abierto = false; return; } if (abierto) g.lineTo(X(x), Y(u)); else { g.moveTo(X(x), Y(u)); abierto = true; } }); g.stroke();
    g.strokeStyle = col['--e-e']; g.lineWidth = 1.8; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(l, Y(E)); g.lineTo(w - r, Y(E)); g.stroke(); g.setLineDash([]);
    g.fillStyle = col['--e-e']; for (const q of sol.res.regiones) for (const x of [q.a, q.b]) if (isFinite(x) && x >= x0 && x <= x1) { g.beginPath(); g.arc(X(x), Y(E), 5, 0, 2 * Math.PI); g.fill(); }
    g.fillStyle = col['--e-g']; for (const q of sol.res.eq) if (q.x >= x0 && q.x <= x1) { g.beginPath(); g.arc(X(q.x), Y(q.U), 4, 0, 2 * Math.PI); g.fill(); }
    if (sol.res.x0 !== undefined && sol.res.x0 >= x0 && sol.res.x0 <= x1) { const xx = sol.res.x0; g.fillStyle = col['--bloque']; g.strokeStyle = col['--ink']; g.lineWidth = 1.2; g.beginPath(); g.arc(X(xx), Y(sol.res.U0), 7, 0, 2 * Math.PI); g.fill(); g.stroke(); g.strokeStyle = col['--ink']; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(X(xx), Y(sol.res.U0)); g.lineTo(X(xx), Y(E)); g.stroke(); g.setLineDash([]); }
    cotas(g, 'U (J)', l + 4, top - 6); cotas(g, `${c.nomX} (m)`, w - r, Y(c.ymin) - 10, 'right'); cotas(g, `E = ${Herramienta.txt(Energia.f(E))} J`, w - r, Y(E) - 9, 'right');
  }
  function dibujaEscena(e) {
    if (modo() === 'rizo') return dibujaRizo(e);
    if (modo() === 'pendulo') return dibujaPendulo(e);
    if (modo() === 'montana') return dibujaMontana(e);
    const { g, w, h: H } = lienzo($('#lienzo'));
    const p = sim.p, th = (p.ang * Math.PI) / 180;
    const Lx = p.h / Math.tan(th);
    const xm = sol.res.x || 0;
    const l0 = Math.max(0.6, 1.8 * xm, 0.12 * (Lx + p.d));
    const muro = Lx + p.d + l0;
    const ancho = muro * 1.04 + 0.2;
    const bs = Math.min(0.06 * ancho, Math.max(p.h, 0.3) * 0.35);
    const alto = p.h + bs * 1.6;
    const pad = 18, izq = p.h > 0 ? 62 : pad, sx = Math.min((w - izq - pad) / (ancho + bs), (H - 2 * pad) / alto);
    const ox = izq + bs * sx + ((w - izq - pad) - (ancho + bs) * sx) / 2, oy = H - pad - ((H - 2 * pad) - alto * sx) / 2 - 0.1 * bs * sx;
    const X = (x) => ox + x * sx, Y = (y) => oy - y * sx;
    g.fillStyle = col['--suelo'];
    g.beginPath(); g.moveTo(X(-bs), Y(0)); g.lineTo(X(-bs), Y(p.h)); g.lineTo(X(0), Y(p.h)); g.lineTo(X(Lx), Y(0)); g.lineTo(X(muro), Y(0)); g.lineTo(X(muro), Y(bs * 1.4)); g.lineTo(X(muro + 0.15 + bs * 0.3), Y(bs * 1.4)); g.lineTo(X(muro + 0.15 + bs * 0.3), Y(-bs * 0.5)); g.lineTo(X(-bs), Y(-bs * 0.5)); g.closePath(); g.fill();
    g.lineWidth = 3; g.lineCap = 'round';
    if (p.mu1 > 0 && p.h > 0) { g.strokeStyle = col['--e-q']; g.beginPath(); g.moveTo(X(0), Y(p.h)); g.lineTo(X(Lx), Y(0)); g.stroke(); }
    if (p.mu2 > 0) { g.strokeStyle = col['--e-q']; g.beginPath(); g.moveTo(X(Lx), Y(0)); g.lineTo(X(muro), Y(0)); g.stroke(); }
    g.fillStyle = col['--muted']; g.font = '12px "IBM Plex Sans", system-ui, sans-serif'; g.textBaseline = 'middle';
    if (p.h > 0) { g.textAlign = 'right'; g.fillText(`h = ${Energia.f(p.h)} m`, X(-bs) - 4, Y(p.h / 2)); }
    g.textAlign = 'center'; g.fillText(`d = ${Energia.f(p.d)} m`, X(Lx + p.d / 2), Y(-bs * 0.25) + 0);
    if (p.h > 0) {
      g.strokeStyle = col['--muted']; g.lineWidth = 1; g.beginPath(); g.arc(X(Lx), Y(0), 26, Math.PI, Math.PI + th); g.stroke();
      g.textAlign = 'right'; g.fillText(`${Energia.f(p.ang)}°`, X(Lx) - 30, Y(0) - 9);
    }
    const comp = Math.min(e.x || 0, l0 * 0.92);
    const xa = Lx + p.d + comp, xb = muro, yb = bs * 0.5, vueltas = 10, amp = bs * 0.28;
    g.strokeStyle = p.k > 0 ? col['--e-e'] : col['--line']; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(X(xa), Y(yb));
    for (let i = 1; i < 2 * vueltas; i++) g.lineTo(X(xa + ((xb - xa) * i) / (2 * vueltas)), Y(yb + (i % 2 ? amp : -amp)));
    g.lineTo(X(xb), Y(yb)); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(X(xa), Y(yb - amp * 1.3)); g.lineTo(X(xa), Y(yb + amp * 1.3)); g.stroke();
    const s = Math.max(0, e.s);
    let px, py, giro;
    if (s < sim.p.L) { px = s * Math.cos(th); py = p.h - s * Math.sin(th); giro = th; } else { px = Lx + (s - sim.p.L); py = 0; giro = 0; }
    g.save(); g.translate(X(px), Y(py)); g.rotate(giro);
    g.fillStyle = col['--bloque']; g.strokeStyle = col['--ink']; g.lineWidth = 1.2;
    g.beginPath(); g.rect(-bs * sx, -bs * sx, bs * sx, bs * sx); g.fill(); g.stroke();
    g.fillStyle = col['--ink']; g.textAlign = 'center'; g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('m', -bs * sx / 2, -bs * sx / 2);
    if (Math.abs(e.v) > 1e-3) {
      const vmax = Math.max(...sim.puntos.map((q) => Math.abs(q.v)), 1e-9), lon = (Math.abs(e.v) / vmax) * Math.max(40, bs * sx * 1.6), dir = Math.sign(e.v);
      const y0 = -bs * sx - 10, x0 = -bs * sx / 2;
      g.strokeStyle = col['--e-k']; g.fillStyle = col['--e-k']; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dir * lon, y0); g.stroke();
      g.beginPath(); g.moveTo(x0 + dir * (lon + 8), y0); g.lineTo(x0 + dir * lon, y0 - 5); g.lineTo(x0 + dir * lon, y0 + 5); g.closePath(); g.fill();
    }
    g.restore();
  }

  function dibujaBarras(e) {
    const tot = e.K + e.Ug + e.Ue + e.Q, tope = Math.max(sim.E0, 1e-9);
    const filas = [...ENERGIAS.map((q) => ({ ...q, v: e[q.k] })), { k: 'T', nom: 'Total', col: '--ink', v: tot }];
    const cont = $('#barras');
    if (cont.children.length !== filas.length) cont.innerHTML = filas.map((q) => `<div class="barra" data-e="${q.k}"><b></b><div class="tubo"><i style="background:var(${q.col})"></i></div><span>${q.nom}</span></div>`).join('');
    filas.forEach((q, i) => {
      const n = cont.children[i];
      n.querySelector('b').textContent = Herramienta.txt(Energia.f(q.v > 1e-6 * tope ? q.v : 0)) + ' J';
      n.querySelector('i').style.height = `${Math.min(100, (Math.max(0, q.v) / tope) * 100)}%`;
    });
  }

  function dibujaGrafica(e) {
    const { g, w, h } = lienzo($('#grafica'));
    const P = sim.puntos, T = Math.max(tFin(), 1e-9), tope = Math.max(sim.E0, 1e-9);
    const l = 44, r = 10, top = 10, b = 24;
    const X = (tt) => l + (tt / T) * (w - l - r), Y = (v) => h - b - (v / tope) * (h - top - b);
    g.strokeStyle = col['--line']; g.lineWidth = 1; g.fillStyle = col['--muted']; g.font = '11px "IBM Plex Mono", monospace';
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const u of [0, 0.5, 1]) { g.beginPath(); g.moveTo(l, Y(u * tope)); g.lineTo(w - r, Y(u * tope)); g.stroke(); g.fillText(Herramienta.txt(Energia.f(u * tope, 2)), l - 4, Y(u * tope)); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (let i = 0; i <= 4; i++) g.fillText(Herramienta.txt(Energia.f((T * i) / 4, 2)) + ' s', X((T * i) / 4), h - b + 6);
    g.lineWidth = 1.8;
    for (const q of ENERGIAS) {
      g.strokeStyle = col[q.col]; g.beginPath();
      P.forEach((p, i) => (i ? g.lineTo(X(p.t), Y(p[q.k])) : g.moveTo(X(p.t), Y(p[q.k]))));
      g.stroke();
    }
    g.strokeStyle = col['--ink']; g.lineWidth = 1; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(X(e.t), top); g.lineTo(X(e.t), h - b); g.stroke(); g.setLineDash([]);
  }

  function dibuja() {
    if (modo() === 'fuerza') { if (sol) dibujaFuerza(); return; }
    if (modo() === 'potencial') { if (sol) dibujaPotencial(); return; }
    if (!sim) return;
    const e = enT(t);
    dibujaEscena(e); dibujaBarras(e); dibujaGrafica(e);
    const p = sim.p;
    if (modo() !== 'rampa') { lee($('#lectura'), `t = ${fijo(e.t, 2, 5)} s · v = ${fijo(Math.abs(e.v), 2, 5)} m/s · hauteur = ${fijo((e.Ug || 0) / (p.m * p.g), 2, 5)} m`); $('#tiempo').value = String(Math.round((t / Math.max(tFin(), 1e-9)) * 1000)); return; }
    if (!anchos || anchos.sim !== sim) { const m = sim.puntos; anchos = { sim, t: anchoDe([tFin()], 2), v: anchoDe(m.map((q) => Math.abs(q.v)), 2), x: anchoDe(m.map((q) => q.x || 0), 3) }; }
    const donde = e.s < p.L ? 'sur la rampe' : e.s <= p.L + p.d ? 'sur le plat' : `sur le ressort, x = ${fijo(e.x, 3, anchos.x)} m`;
    lee($('#lectura'), `t = ${fijo(e.t, 2, anchos.t)} s · v = ${fijo(Math.abs(e.v), 2, anchos.v)} m/s · ${donde}`);
    $('#tiempo').value = String(Math.round((t / Math.max(tFin(), 1e-9)) * 1000));
  }

  function para() { jugando = false; $('#play').textContent = '▶ Lancer'; }
  function bucle(ahora) {
    if (!jugando) return;
    const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    t += dt * +$('#ritmo').value;
    if (t >= tFin()) { t = tFin(); dibuja(); para(); return; }
    dibuja();
    requestAnimationFrame(bucle);
  }
  $('#play').addEventListener('click', () => {
    if (jugando) { para(); return; }
    if (t >= tFin()) t = 0;
    jugando = true; $('#play').textContent = '❚❚ Pause'; ultimo = performance.now(); requestAnimationFrame(bucle);
  });
  $('#reinicio').addEventListener('click', () => { para(); t = 0; dibuja(); });
  $('#tiempo').addEventListener('input', (e) => { para(); t = (+e.target.value / 1000) * tFin(); dibuja(); });
  addEventListener('resize', dibuja);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colores(); dibuja(); });

  function azar() {
    const ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), de = (l) => l[ent(0, l.length - 1)], c = (x) => String(x).replace('.', ',');
    const tipos = [
      () => ({ m: ent(1, 5), g: 9.8, h: ent(2, 8), ang: de([20, 30, 37, 45]), mu1: de([0, 0.1, 0.15, 0.2]), d: ent(2, 6), mu2: de([0.1, 0.2, 0.3]), k: de([100, 200, 300, 500]), v0: 0 }),
      () => ({ modo: 'rizo', m: c(de([0.2, 0.5, 1])), g: '9,8', h: String(ent(3, 12)), R: c(de([1, 1.5, 2])), v0: '' }),
      () => ({ modo: 'pendulo', m: c(de([0.1, 0.2, 0.5])), g: '9,8', L: c(de([0.5, 1, 1.5, 2])), th0: String(de([30, 45, 60, 90])), th: String(de([0, 15, 20, 30])), v0: '' }),
      () => ({ modo: 'montana', m: String(de([300, 400, 500])), g: '9,8', alturas: [ent(25, 35), ent(2, 10), ent(12, 24), ent(0, 8), ent(10, 20)].join('; '), sep: '15', v0: String(ent(0, 4)) }),
      () => ({ modo: 'potencial', tipo: 'armonico', m: c(de([0.2, 0.5, 1])), k: String(de([50, 100, 200])), E: String(de([2, 4, 8])), x0: c(de([0.05, 0.1, 0.15])) }),
      () => ({ modo: 'potencial', tipo: 'doble', m: '1', a: '1', b: String(de([2, 4, 6])), E: c(de([-1, 0.5, 2])), x0: '' }),
      () => ({ modo: 'rizo', m: c(de([0.2, 0.5, 1])), g: '9,8', h: String(ent(8, 14)), R: c(de([1, 1.5, 2])), v0: '', mu: c(de([0.05, 0.1])) }),
      () => ({ modo: 'fuerza', puntos: `0 0; ${ent(1, 3)} ${de([10, 20, 30])}; ${ent(4, 6)} ${de([10, 20, 30])}; ${ent(7, 9)} 0`, m: String(ent(2, 10)), v0: '0', t: String(ent(2, 6)) }),
    ];
    esc = de(tipos)(); rellena(); sel.value = ''; calcula(true);
  }
  const enunciado = () => {
    const e = Herramienta.esc, mo = modo(), g = `(g = ${e(esc.g)} m/s²)`;
    if (mo === 'rizo') return `Un chariot de ${e(esc.m)} kg part du repos à ${e(esc.h)} m de hauteur et descend ${+String(esc.mu ?? '').replace(',', '.') > 0 ? `avec frottement (μ = ${e(esc.mu)}) ` : 'sans frottement '}jusqu’à une boucle de ${e(esc.R)} m de rayon ${g}. Calcule la vitesse en bas, la hauteur minimale pour faire le tour et, s’il le fait, la vitesse et la normale en haut${+String(esc.mu ?? '').replace(',', '.') > 0 ? ', et combien de tours il ferait si la boucle était un anneau fermé' : ''}.`;
    if (mo === 'pendulo') return `Un pendule de ${e(esc.L)} m avec une masse de ${e(esc.m)} kg est lâché depuis ${e(esc.th0)}° ${g}. ${+String(esc.Fr ?? '').replace(',', '.') > 0 ? `Une force de frottement constante de ${e(esc.Fr)} N agit. ` : ''}Calcule la vitesse et la tension au point le plus bas${+String(esc.Fr ?? '').replace(',', '.') > 0 && !esc.th0 ? ' et combien de tours complets il fait' : ''}${esc.th && +esc.th ? ` et lorsqu’il forme ${e(esc.th)}° avec la verticale` : ''}.`;
    if (mo === 'montana') return `Un wagon de ${e(esc.m)} kg parcourt sans frottement des montagnes russes qui passent par des points situés à ${e(esc.alturas).replace(/;/g, ',')} m de hauteur ; au premier, il roule à ${e(esc.v0)} m/s ${g}. Calcule la vitesse en chaque point.`;
    if (mo === 'potencial') return `Une particule de ${e(esc.m)} kg se déplace dans l’énergie potentielle ${esc.tipo === 'doble' ? `U = ${e(esc.a)}·x⁴ − ${e(esc.b)}·x² (J, avec x en m)` : esc.tipo === 'lj' ? `de Lennard-Jones avec ε = ${e(esc.eps)} J et σ = ${e(esc.sigma)} m` : `d’un ressort de ${e(esc.k)} N/m, U = ½ k x²`} avec une énergie totale E = ${e(esc.E)} J. Calcule les points de rebroussement, les équilibres, la vitesse maximale et, s’il oscille, la période.`;
    if (mo === 'fuerza') return `Sur un corps de ${e(esc.m)} kg au repos agit une force qui dépend de la position selon le graphique de points (x en m, F en N) ${e(esc.puntos)}, et dure ${e(esc.t)} s. Calcule le travail, la vitesse finale et la puissance moyenne.`;
    return `Un bloc de ${e(esc.m)} kg descend depuis ${e(esc.h)} m le long d’une rampe de ${e(esc.ang)}° (μ = ${e(String(esc.mu1).replace('.', ','))}), parcourt ${e(esc.d)} m de plat (μ = ${e(String(esc.mu2).replace('.', ','))}) et heurte un ressort de ${e(esc.k)} N/m ${g}. Calcule la vitesse au pied de la rampe, en arrivant au ressort et la compression maximale.`;
  };

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('trabajo-y-energia').current;
  colores(); rellena(); calcula(true);
  Constantes.monta(document.querySelector('.layout .card'));
  window.EnergiaApp = { escena: () => ({ ...esc }), abrirEjemplo, azar, enunciado, ir: (tt) => { para(); t = Math.max(0, Math.min(tFin(), tt)); dibuja(); }, estado: () => (sim ? enT(t) : null), fin: tFin };
})();

