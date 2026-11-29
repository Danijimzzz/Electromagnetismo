(() => {
  const { $, esc, copia } = Herramienta;
  const S = Solido, f = S.f, CLAVE = 'solido-rigido-v1';
  const txt = (h) => String(h).replace(/<[^>]+>/g, '');
  const MODOS = [['inercia', 'Trägheitsmoment (Steiner)'], ['compuesto', 'Trägheitsmoment eines zusammengesetzten Körpers'], ['ejes', 'Trägheitsmoment bezüglich einer gedrehten Achse'], ['rodadura', 'Rollen auf einer schiefen Ebene'], ['polea', 'Rolle mit Masse'], ['momento', 'Drehimpulserhaltung'], ['choque', 'Stoß, der eine Drehung auslöst'], ['pendulo', 'Physikalisches Pendel und fallender Stab'], ['equilibrio', 'Statisches Gleichgewicht (Leiter, Balken)']];

  let sc = copia(S.ejemplos[0].sc);
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && MODOS.some(([k]) => k === g.modo)) sc = g; } catch (e) {}
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(sc)); } catch (e) {} };
  let sol = null, col = {};

  const fila = (k, nom, un) => `<label for="f-${k}">${nom}${un ? ` <small>${un}</small>` : ''}</label><input id="f-${k}" class="in" data-k="${k}" value="${esc(sc[k] ?? '')}" inputmode="decimal" autocomplete="off">`;
  const area = (k, nom) => `<label for="f-${k}" class="ancho">${nom}</label><textarea id="f-${k}" class="in ancho" data-k="${k}" rows="4" spellcheck="false">${esc(sc[k] ?? '')}</textarea>`;
  const lista = (k, nom, ops) => `<label for="f-${k}">${nom}</label><select id="f-${k}" class="in" data-k="${k}">${opciones(k, ops)}</select>`;
  const opciones = (k, lista) => lista.map(([v, t]) => `<option value="${v}"${sc[k] === v ? ' selected' : ''}>${t}</option>`).join('');
  function formulario() {
    let h = `<label for="f-modo">Was berechnen</label><select id="f-modo" class="in" data-k="modo">${opciones('modo', MODOS)}</select>`;
    const cuerpos = Object.entries(S.CUERPOS).filter(([, c]) => sc.modo === 'inercia' || (sc.modo === 'pendulo' && !c.soloInercia) || c.rueda).map(([k, c]) => [k, c.nombre]);
    if (['inercia', 'rodadura', 'polea', 'pendulo'].includes(sc.modo) && !cuerpos.some(([k]) => k === sc.cuerpo)) sc.cuerpo = cuerpos[0][0];
    if (sc.modo === 'ejes' && !S.EJES[sc.cuerpo]) sc.cuerpo = 'placa';
    const C = S.CUERPOS[sc.cuerpo];
    if (sc.modo === 'inercia') {
      h += `<label for="f-cuerpo">Körper</label><select id="f-cuerpo" class="in" data-k="cuerpo">${opciones('cuerpo', cuerpos)}</select>`;
      h += fila('M', 'Masse M', 'kg') + fila('L', C.medNom, 'm') + (C.placa ? fila('b', C.bNom || 'Seite b', 'm') : '') + (C.agujero ? fila('r', 'Lochradius r', 'm') + fila('e', 'Abstand des Lochs zur Mitte e', 'm') : '') + fila('d', 'Abstand der Achse zum Mittelpunkt d', 'm');
      $('#nota').textContent = C.agujero ? 'Die Masse M ist die der ganzen Platte, ohne Loch. Das Loch wird abgezogen; die Achse steht senkrecht auf der Platte. Lass d leer für die Achse durch den Massenmittelpunkt.' : 'Lass d leer (oder 0) für die Achse durch den Schwerpunkt. Für einen Stab um ein Ende gilt d = L/2.';
    } else if (sc.modo === 'ejes') {
      const E = S.EJES[sc.cuerpo] || S.EJES.placa;
      h += `<label for="f-cuerpo">Körper</label><select id="f-cuerpo" class="in" data-k="cuerpo">${opciones('cuerpo', Object.entries(S.EJES).map(([k, q]) => [k, q.nombre]))}</select>` + fila('M', 'Masse M', 'kg');
      E.dims.forEach((nom, i) => { h += fila(['L', 'b', 'c'][i], nom, 'm'); });
      h += fila('th', 'Winkel der Achse mit z (θ)', '°') + fila('ph', 'Winkel ihrer Projektion mit x (φ)', '°') + fila('d', 'Abstand paralleler Achsen d (optional)', 'm');
      $('#nota').textContent = 'Die Achse verläuft durch den Massenmittelpunkt, mit den Hauptachsen x, y, z des Körpers. θ = 0° ist die z-Achse; θ = 90° und φ = 0° ist die x-Achse. Mit d wird die Achse verschoben (Steiner).';
    } else if (sc.modo === 'rodadura') {
      h += `<label for="f-cuerpo">Rollender Körper</label><select id="f-cuerpo" class="in" data-k="cuerpo">${opciones('cuerpo', cuerpos)}</select>`;
      h += fila('M', 'Masse M', 'kg') + fila('L', 'Radius R', 'm') + fila('theta', 'Winkel der Ebene θ', '°') + fila('d', 'Zurückgelegte Strecke', 'm') + fila('mu', 'Haftreibung μ<sub>e</sub>', '') + fila('g', 'Erdbeschleunigung g', 'm/s²');
      $('#nota').textContent = 'Startet aus der Ruhe. Lass μ leer, wenn du nur den Fall des Rollens ohne Gleiten willst.';
    } else if (sc.modo === 'polea') {
      h += `<label for="f-cuerpo">Rolle</label><select id="f-cuerpo" class="in" data-k="cuerpo">${opciones('cuerpo', cuerpos.filter(([k]) => k === 'cilindro' || k === 'aro'))}</select>`;
      h += fila('M', 'Masse der Rolle M', 'kg') + fila('L', 'Radius R', 'm') + fila('m', 'Hängende Masse m', 'kg') + fila('d', 'Absinkhöhe', 'm') + fila('g', 'Erdbeschleunigung g', 'm/s²');
      $('#nota').textContent = 'Das Seil ist auf der Rolle aufgewickelt, die sich reibungsfrei auf ihrer Achse dreht. Startet aus der Ruhe.';
    } else if (sc.modo === 'compuesto') {
      h += area('piezas', 'Teile, eines pro Zeile: <small>Typ Masse Maß Abstand</small>');
      $('#nota').innerHTML = `Typen: ${Object.keys(S.CUERPOS).filter((k) => !S.CUERPOS[k].agujero).map((k) => `<code>${k}</code>`).join(', ')} und <code>punto</code> (Punktmasse: „punto Masse Abstand“). Das Maß ist der Radius oder die Länge, der Abstand geht von der Achse zum Mittelpunkt des Teils, und die Platte trägt die Seite b am Ende. Achsen parallel zu der des Teils.`;
    } else if (sc.modo === 'choque') {
      h += lista('tipo', 'Situation', [['bala', 'Kugel, die in einem Stab stecken bleibt'], ['plataforma', 'Person, die auf eine Plattform springt']]);
      if (sc.tipo === 'plataforma') {
        h += fila('M', 'Masse der Plattform M', 'kg') + fila('L', 'Radius R', 'm') + fila('w1', 'Anfangsdrehung ω<sub>1</sub>', 'rpm') + fila('m', 'Masse der Person m', 'kg') + fila('v', 'Tangentialgeschwindigkeit der Person', 'm/s') + fila('r', 'Abstand zur Achse, wo sie landet', 'm');
        $('#nota').textContent = 'Die Plattform ist eine Scheibe, die sich reibungsfrei dreht. Positive Geschwindigkeit: in Drehrichtung; 0, wenn sie ohne Seitwärtsbewegung landet.';
      } else {
        h += fila('M', 'Masse des Stabs M', 'kg') + fila('L', 'Länge L', 'm') + fila('m', 'Masse der Kugel m', 'kg') + fila('v', 'Geschwindigkeit der Kugel v', 'm/s') + fila('r', 'Abstand des Drehpunkts zum Treffpunkt r', 'm') + fila('g', 'Erdbeschleunigung g', 'm/s²');
        $('#nota').textContent = 'Der Stab hängt in Ruhe an einem Drehpunkt an seinem oberen Ende, und die Kugel kommt horizontal und bleibt stecken.';
      }
    } else if (sc.modo === 'pendulo') {
      h += lista('tipo', 'Situation', [['oscila', 'Schwingt an einem Drehpunkt aufgehängt'], ['cae', 'Fällt von oben und dreht sich um den Drehpunkt']]);
      h += lista('cuerpo', 'Körper', cuerpos) + fila('M', 'Masse M', 'kg') + fila('L', C.medNom, 'm') + (C.placa ? fila('b', 'Seite b', 'm') : '') + fila('d', 'Abstand des Drehpunkts zum Schwerpunkt d', 'm');
      h += sc.tipo === 'cae' ? fila('th0', 'Anfangswinkel zur Senkrechten θ<sub>0</sub>', '°') + fila('th', 'Winkel, nach dem gefragt wird θ', '°') : fila('th0', 'Amplitude θ<sub>0</sub>', '°');
      h += fila('g', 'Erdbeschleunigung g', 'm/s²');
      $('#nota').textContent = sc.tipo === 'cae' ? 'Winkel von der Senkrechten oberhalb des Drehpunkts: 0° ist aufrecht und 90° liegend. Für einen Stab, der sich um seinen Fuß dreht, gilt d = L/2.' : 'Für einen an einem Ende aufgehängten Stab gilt d = L/2; für einen an einem Nagel hängenden Reifen d = R.';
    } else if (sc.modo === 'equilibrio') {
      h += lista('tipo', 'Situation', [['escalera', 'An eine glatte Wand gelehnte Leiter'], ['viga', 'Balken auf zwei Auflagern']]);
      if (sc.tipo === 'viga') {
        h += fila('M', 'Masse des Balkens M', 'kg') + fila('L', 'Länge L', 'm') + fila('xA', 'Auflager A bei x', 'm') + fila('xB', 'Auflager B bei x', 'm') + fila('g', 'Erdbeschleunigung g', 'm/s²') + area('cargas', 'Lasten: <small>Position Masse; Position Masse</small>');
        $('#nota').textContent = 'Die Positionen werden vom linken Ende gemessen. Der Balken ist homogen (seine Gewichtskraft greift in der Mitte an).';
      } else {
        h += fila('M', 'Masse der Leiter M', 'kg') + fila('L', 'Länge L', 'm') + fila('theta', 'Winkel zum Boden θ', '°') + fila('m', 'Masse der Person m', 'kg') + fila('s', 'Hinaufgestiegene Strecke s', 'm') + fila('mu', 'Reibung am Boden μ', '') + fila('g', 'Erdbeschleunigung g', 'm/s²');
        $('#nota').textContent = 'Die Wand hat keine Reibung; der Boden schon. s wird entlang der Leiter vom Fußpunkt aus gemessen.';
      }
    } else {
      h += fila('I1', 'Anfängliches Trägheitsmoment I<sub>1</sub>', 'kg·m²') + fila('w1', 'Anfangswinkelgeschwindigkeit ω<sub>1</sub>', '') + `<label for="f-unidad">Einheiten von ω</label><select id="f-unidad" class="in" data-k="unidad">${opciones('unidad', [['rpm', 'rpm'], ['rad', 'rad/s']])}</select>` + fila('I2', 'Endgültiges Trägheitsmoment I<sub>2</sub>', 'kg·m²');
      $('#nota').textContent = 'Gilt für eine Eisläuferin, einen Drehhocker oder zwei Scheiben, die gekoppelt werden (I₂ = Summe beider, wobei die zweite anfangs ruht).';
    }
    $('#campos').innerHTML = h;
  }
  $('#campos').addEventListener('input', (e) => { const t = e.target; if (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA') return; sc[t.dataset.k] = t.value; $('#ejemplos').value = ''; calcula(); });
  $('#campos').addEventListener('change', (e) => {
    const t = e.target;
    if (t.tagName !== 'SELECT') return;
    sc[t.dataset.k] = t.value;
    if (t.dataset.k === 'cuerpo') { const D = { 'placa-agujero': { b: '0,4', r: '0,1', e: '0,15' }, elipsoide: { b: '0,2' }, placa: { b: '0,3', L: '0,4', c: '' }, paralelepipedo: { L: '0,4', b: '0,3', c: '0,2' }, cilindro: { L: '0,1', b: '0,5' }, varilla: { L: '1' }, cono: { L: '0,3', b: '0,5' } }[t.value]; if (D) for (const k of Object.keys(D)) if (sc.modo === 'ejes' ? true : !String(sc[k] ?? '').trim()) sc[k] = D[k]; }
    if (t.dataset.k === 'modo' || t.dataset.k === 'tipo') { const ej = S.ejemplos.find((x) => x.sc.modo === sc.modo && (t.dataset.k === 'modo' || x.sc.tipo === t.value)); if (ej) sc = copia(ej.sc); }
    $('#ejemplos').value = ''; formulario(); calcula();
  });

  const sel = $('#ejemplos');
  sel.innerHTML = '<option value="">Beispiele…</option>' + S.ejemplos.map((e) => `<option value="${e.clave}">${e.nombre}</option>`).join('');
  sel.addEventListener('change', () => { if (sel.value) abrirEjemplo(sel.value); });
  function abrirEjemplo(clave) {
    const e = S.ejemplos.find((x) => x.clave === clave);
    if (!e) return;
    sc = copia(e.sc);
    formulario(); calcula(); sel.value = clave; t0 = null;
  }

  const dato = (t, v) => `<div><span>${t}</span>${v}</div>`;
  function calcula() {
    const err = $('#error');
    try { sol = S.resolver(sc); } catch (e) { sol = null; err.textContent = e.message; err.hidden = false; $('#res').innerHTML = ''; $('#pasos').innerHTML = ''; $('#leyenda').textContent = ''; $('#play').hidden = true; dibuja(); return; }
    err.hidden = true; guarda();
    let h = '', ley = '';
    if (sol.modo === 'inercia') {
      h = dato('Trägheitsmoment', `I = <b>${f(sol.I)} kg·m<sup>2</sup></b>`) + (sol.d ? dato('Bezüglich des Schwerpunkts', `I<sub>S</sub> = ${f(sol.Icm)} kg·m<sup>2</sup>`) : '')
        + (sol.agujero ? dato('Verbleibende Masse', `M = ${f(sol.M)} kg (das Loch entfernt ${f(sol.agujero.mh)} kg)`) + dato('Massenmittelpunkt', `${f(Math.abs(sol.agujero.xcm))} m auf der dem Loch gegenüberliegenden Seite`) : '');
      ley = sol.agujero ? 'Die Platte mit dem Loch; das Kreuz ist der geometrische Mittelpunkt und der Punkt der Massenmittelpunkt, zur dem Loch gegenüberliegenden Seite verschoben.' : 'Die Drehachse ist die gestrichelte Linie; der Punkt ist der Schwerpunkt.';
    } else if (sol.modo === 'ejes') {
      h = dato('Bezüglich der verlangten Achse', `I = <b>${f(sol.I)} kg·m<sup>2</sup></b>`) + dato('Hauptmomente', `I<sub>x</sub> = ${f(sol.Ix)}, I<sub>y</sub> = ${f(sol.Iy)}, I<sub>z</sub> = ${f(sol.Iz)} kg·m<sup>2</sup>`) + dato('Richtungskosinus', `l = ${f(sol.l, 3)}, m = ${f(sol.m, 3)}, n = ${f(sol.n, 3)}`) + dato('Winkel zwischen L und ω', `${f(sol.gam)}°`);
      ley = 'Das Trägheitsmoment in Abhängigkeit von der Neigung θ der Achse (mit dem gewählten φ): Es ist I_z bei θ = 0° und erreicht bei 90° I_x oder I_y. Der Punkt ist die verlangte Achse.';
    } else if (sol.modo === 'rodadura') {
      const r = sol.desliza;
      h = dato(r ? 'Rollt und gleitet' : 'Rollt ohne Gleiten', `a = <b>${f(r ? r.a : sol.a)} m/s<sup>2</sup></b>`) + dato('Am Ende der Ebene', `v = <b>${f(r ? r.v : sol.v)} m/s</b>, t = ${f(r ? r.t : sol.t)} s`) + dato('Reibung', r ? `μN = ${f(sol.mu * sol.N)} N (Gleitreibung)` : `F<sub>r</sub> = ${f(sol.Fr)} N; nötig ist μ<sub>e</sub> ≥ ${f(sol.muMin)}`);
      ley = 'Rechts die Zeit, die jeder Körper braucht, um die Ebene rollend ohne Gleiten zu durchlaufen: Es gewinnt der mit dem kleinsten I/(MR²).';
    } else if (sol.modo === 'polea') {
      h = dato('Beschleunigung', `a = <b>${f(sol.a)} m/s<sup>2</sup></b>, α = ${f(sol.al)} rad/s<sup>2</sup>`) + dato('Seilkraft', `T = <b>${f(sol.T)} N</b>`) + dato(`Nach ${f(sol.d)} m Absinken`, `v = ${f(sol.v)} m/s, ω = ${f(sol.w)} rad/s`);
      ley = 'Kräfte auf den hängenden Körper und die Seilkraft, die die Rolle dreht.';
    } else if (sol.modo === 'compuesto') {
      h = dato('Gesamtes Trägheitsmoment', `I = <b>${f(sol.I)} kg·m<sup>2</sup></b>`) + dato('Gesamtmasse', `M = ${f(sol.M)} kg`) + dato('Trägheitsradius', `k = ${f(Math.sqrt(sol.I / sol.M))} m`);
      ley = 'Jedes Teil in seinem Abstand von der Achse (der Punkt mit dem Kreuz); die im selben Abstand werden links und rechts gezeichnet.';
    } else if (sol.modo === 'choque' && sol.tipo === 'bala') {
      h = dato('Winkelgeschwindigkeit nach dem Stoß', `ω = <b>${f(sol.W)} rad/s</b>`) + dato('Verlorene Energie', `${f(100 * (1 - sol.K1 / sol.K0), 3)} %`) + dato('Steigt bis', sol.vuelta ? '<b>überschlägt sich vollständig</b>' : `θ = <b>${f(sol.sube)}°</b>`);
      ley = 'Der Stab mit der Kugel darin, und gestrichelt, wie hoch er steigt.';
    } else if (sol.modo === 'choque') {
      h = dato('Enddrehung', `ω<sub>2</sub> = <b>${f(sol.w2)} U/min</b> = ${f(sol.W2)} rad/s`) + dato('Drehimpuls', `L = ${f(sol.L1)} kg·m<sup>2</sup>/s`) + dato('Verlorene Energie', `${f(sol.K1 - sol.K2)} J`);
      ley = 'Ansicht von oben: die Plattform und die Person mit ihrer Tangentialgeschwindigkeit.';
    } else if (sol.modo === 'pendulo' && sol.tipo === 'cae') {
      h = dato(`Bei ${f(sol.th)}° zur Senkrechten`, `ω = <b>${f(sol.w)} rad/s</b>`) + dato('Winkelbeschleunigung', `α = <b>${f(sol.al)} rad/s<sup>2</sup></b>`) + (sc.cuerpo === 'varilla' ? dato('Spitze des Stabs', `v = ${f(sol.w * sol.punta)} m/s, a<sub>t</sub> = ${f(sol.al * sol.punta)} m/s<sup>2</sup>`) : '') + dato('Trägheitsmoment', `I = ${f(sol.I)} kg·m<sup>2</sup>`);
      ley = 'Fällt und dreht sich um den Drehpunkt (das Kreuz); wiederholt sich in einer Schleife.';
    } else if (sol.modo === 'pendulo') {
      h = dato('Periode (kleine Schwingungen)', `T = <b>${f(sol.periodo)} s</b>`) + dato('Äquivalente Länge', `L<sub>eq</sub> = <b>${f(sol.Leq)} m</b>`) + dato('ω beim Durchgang unten', `${f(sol.wmax)} rad/s`) + dato('Trägheitsmoment', `I = ${f(sol.I)} kg·m<sup>2</sup>`);
      ley = 'Schwingt um den Drehpunkt (das Kreuz); gestrichelt das äquivalente mathematische Pendel.';
    } else if (sol.modo === 'equilibrio' && sol.tipo === 'viga') {
      h = dato('Reaktion in A', `R<sub>A</sub> = <b>${f(sol.RA)} N</b>`) + dato('Reaktion in B', `R<sub>B</sub> = <b>${f(sol.RB)} N</b>`) + (sol.vuelca ? dato('Gleichgewicht', '<b>kippt</b>') : '');
      ley = 'Gewichtskräfte nach unten und Reaktionen der Auflager nach oben, wobei die Länge jedes Pfeils proportional zur Kraft ist.';
    } else if (sol.modo === 'equilibrio') {
      h = dato('Normalkraft des Bodens', `N<sub>1</sub> = <b>${f(sol.N1)} N</b>`) + dato('Wand und Reibung', `N<sub>2</sub> = F<sub>r</sub> = <b>${f(sol.N2)} N</b>`) + dato('Mindestreibung', `μ ≥ <b>${f(sol.muMin)}</b>${sol.mu !== null ? (sol.resbala ? ' (rutscht)' : ' (rutscht nicht)') : ''}`) + (sol.sMax !== null ? dato('Kann hinaufsteigen', sol.sMax >= sol.L ? 'bis ganz oben' : sol.sMax <= 0 ? 'nada' : `${f(sol.sMax)} m`) : '');
      ley = 'Kräfte auf die Leiter: Gewichtskräfte, Normalkräfte und Reibung des Bodens.';
    } else {
      h = dato('Endwinkelgeschwindigkeit', `ω<sub>2</sub> = <b>${f(sol.w2)} ${sol.rpm ? 'rpm' : 'rad/s'}</b>`) + dato('Drehimpuls', `L = ${f(sol.L)} kg·m<sup>2</sup>/s`) + dato('Kinetische Energie', `${f(sol.K1)} J → ${f(sol.K2)} J`);
      ley = 'Die Größe jeder Scheibe entspricht ihrem Trägheitsmoment; die Pfeile der Drehgeschwindigkeit.';
    }
    $('#res').innerHTML = h; $('#leyenda').textContent = ley;
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${p.t}</strong>${Mates.html(p.html, true)}</li>`).join('');
    $('#play').hidden = !sol.mov;
    dibuja();
  }

  function colores() { const cs = getComputedStyle(document.documentElement); for (const k of ['--ink', '--muted', '--line', '--accent', '--bg', '--peso', '--normal', '--roz', '--fuerza', '--tension', '--cuerpo', '--suelo']) col[k] = cs.getPropertyValue(k).trim(); }
  function flecha(g, x0, y0, x1, y1, color, ancho = 2.2) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 2) return;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = ancho;
    const a = Math.atan2(y1 - y0, x1 - x0), p = Math.min(10, L * 0.45);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - p * 0.6 * Math.cos(a), y1 - p * 0.6 * Math.sin(a)); g.stroke();
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - p * Math.cos(a - 0.4), y1 - p * Math.sin(a - 0.4)); g.lineTo(x1 - p * Math.cos(a + 0.4), y1 - p * Math.sin(a + 0.4)); g.closePath(); g.fill();
  }
  function texto(g, x, y, t, color = col['--ink'], al = 'center', peso = '') { g.font = `${peso}12px "IBM Plex Sans", system-ui, sans-serif`; g.fillStyle = color; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function giro(g, x, y, r, color, a0 = -2.4, a1 = -0.5, antihorario = false) {
    g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, a0, a1, antihorario); g.stroke();
    const ex = x + r * Math.cos(a1), ey = y + r * Math.sin(a1), t = a1 + (antihorario ? -1 : 1) * Math.PI / 2;
    g.fillStyle = color; g.beginPath(); g.moveTo(ex + 6 * Math.cos(t), ey + 6 * Math.sin(t)); g.lineTo(ex + 5 * Math.cos(t - 2.2), ey + 5 * Math.sin(t - 2.2)); g.lineTo(ex + 5 * Math.cos(t + 2.2), ey + 5 * Math.sin(t + 2.2)); g.closePath(); g.fill();
  }
  function rueda(g, x, y, r, clave, phi) {
    g.fillStyle = col['--cuerpo']; g.strokeStyle = col['--muted']; g.lineWidth = 1.4;
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI);
    if (clave === 'aro') { g.lineWidth = Math.max(3, r * 0.18); g.strokeStyle = col['--cuerpo']; g.stroke(); g.lineWidth = 1; g.strokeStyle = col['--muted']; g.beginPath(); g.arc(x, y, r + Math.max(3, r * 0.18) / 2, 0, 2 * Math.PI); g.stroke(); }
    else { g.fill(); g.stroke(); if (clave === 'esfera-hueca') { g.fillStyle = col['--bg']; g.beginPath(); g.arc(x, y, r * 0.8, 0, 2 * Math.PI); g.fill(); g.stroke(); } }
    g.fillStyle = col['--ink']; g.beginPath(); g.arc(x, y, 2.5, 0, 2 * Math.PI); g.fill();
    if (phi !== undefined) { g.strokeStyle = col['--accent']; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 0.85 * Math.cos(phi), y + r * 0.85 * Math.sin(phi)); g.stroke(); }
  }

  function dibujaInercia(g, w, h) {
    const C = sol.C, cx = w / 2, cy = h / 2, esc = Math.min(w * 0.6, h * 0.7);
    const med = C.placa ? Math.max(sol.L, +String(sc.b).replace(',', '.') || 0) : sc.cuerpo === 'varilla' ? sol.L : 2 * sol.L;
    const k = esc / Math.max(med, 2 * sol.d, 1e-9) * 0.8;
    g.fillStyle = col['--cuerpo']; g.strokeStyle = col['--muted']; g.lineWidth = 1.4;
    if (sc.cuerpo === 'varilla') { g.fillRect(cx - (sol.L * k) / 2, cy - 5, sol.L * k, 10); g.strokeRect(cx - (sol.L * k) / 2, cy - 5, sol.L * k, 10); }
    else if (sc.cuerpo === 'elipsoide') { g.beginPath(); g.ellipse(cx, cy, sol.L * k, (+String(sc.b).replace(',', '.') || 0) * k, 0, 0, 2 * Math.PI); g.fill(); g.stroke(); }
    else if (sc.cuerpo === 'cono') { g.beginPath(); g.moveTo(cx, cy - sol.L * k * 1.6); g.lineTo(cx + sol.L * k, cy + sol.L * k * 0.8); g.lineTo(cx - sol.L * k, cy + sol.L * k * 0.8); g.closePath(); g.fill(); g.stroke(); }
    else if (C.placa) { const b = (+String(sc.b).replace(',', '.') || 0) * k; g.fillRect(cx - (sol.L * k) / 2, cy - b / 2, sol.L * k, b); g.strokeRect(cx - (sol.L * k) / 2, cy - b / 2, sol.L * k, b); }
    else if (sc.cuerpo === 'disco-diametro') { g.beginPath(); g.ellipse(cx, cy, sol.L * k, sol.L * k * 0.35, 0, 0, 2 * Math.PI); g.fill(); g.stroke(); }
    else rueda(g, cx, cy, sol.L * k, sc.cuerpo);
    if (sol.agujero) { const q = sol.agujero; g.fillStyle = col['--bg']; g.beginPath(); g.arc(cx + q.e * k, cy, q.r * k, 0, 2 * Math.PI); g.fill(); g.stroke(); g.strokeStyle = col['--muted']; g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx + 5, cy); g.moveTo(cx, cy - 5); g.lineTo(cx, cy + 5); g.stroke(); }
    g.fillStyle = col['--ink']; g.beginPath(); g.arc(sol.agujero ? cx - sol.agujero.xcm * k : cx, cy, 3, 0, 2 * Math.PI); g.fill();
    texto(g, (sol.agujero ? cx - sol.agujero.xcm * k : cx) + 8, cy + 14, 'cm', col['--muted'], 'left');
    const ex = (sol.agujero ? cx - sol.agujero.xcm * k : cx) + sol.d * k, enPlano = C.eje === 'ein Durchmesser';
    g.strokeStyle = col['--accent']; g.lineWidth = 1.6; g.setLineDash([6, 4]);
    if (enPlano) { g.beginPath(); g.moveTo(ex, 10); g.lineTo(ex, h - 10); g.stroke(); }
    g.setLineDash([]);
    if (!enPlano) { g.beginPath(); g.arc(ex, cy, 7, 0, 2 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(ex - 5, cy - 5); g.lineTo(ex + 5, cy + 5); g.moveTo(ex + 5, cy - 5); g.lineTo(ex - 5, cy + 5); g.stroke(); }
    giro(g, ex, enPlano ? 28 : cy, enPlano ? 16 : 22, col['--accent']);
    if (sol.d) { g.strokeStyle = col['--muted']; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy + 30); g.lineTo(ex, cy + 30); g.stroke(); texto(g, (cx + ex) / 2, cy + 42, `d = ${txt(f(sol.d))} m`, col['--muted']); }
    texto(g, 12, 16, `I = ${txt(f(sol.I))} kg·m²`, col['--accent'], 'left', '600 ');
  }

  function dibujaEjes(g, w, h) {
    const l = 56, r = 16, top = 24, b = 34, Imax = Math.max(sol.Ix, sol.Iy, sol.Iz, 1e-12) * 1.1, ph = sol.ph * Math.PI / 180;
    const Icurva = (thd) => { const t = thd * Math.PI / 180, ll = Math.sin(t) * Math.cos(ph), mm = Math.sin(t) * Math.sin(ph), nn = Math.cos(t); return sol.Ix * ll * ll + sol.Iy * mm * mm + sol.Iz * nn * nn; };
    const X = (t) => l + (t / 180) * (w - l - r), Y = (v) => h - b - (v / Imax) * (h - top - b);
    g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = col['--muted']; g.strokeStyle = col['--line']; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const v = (Imax * i) / 4; g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(w - r, Y(v)); g.stroke(); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(txt(f(v, 2)), l - 4, Y(v)); }
    for (const t of [0, 45, 90, 135, 180]) { g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`${t}°`, X(t), h - b + 6); }
    g.strokeStyle = col['--accent']; g.lineWidth = 2.4; g.beginPath(); for (let t = 0; t <= 180; t += 1) (t ? g.lineTo(X(t), Y(Icurva(t))) : g.moveTo(X(t), Y(Icurva(t)))); g.stroke();
    g.fillStyle = col['--ink']; g.beginPath(); g.arc(X(sol.th), Y(sol.Icm), 6, 0, 2 * Math.PI); g.fill();
    texto(g, X(sol.th), Y(sol.Icm) - 12, `I = ${txt(f(sol.Icm))} kg·m²`, col['--ink'], sol.th > 120 ? 'right' : 'left');
    texto(g, w / 2, 12, `Trägheitsmoment in Abhängigkeit vom Winkel θ der Achse mit z (φ = ${txt(f(sol.ph))}°)`, col['--muted']);
    texto(g, w - r, h - b - 10, 'θ', col['--muted'], 'right');
  }

  function dibujaRodadura(g, w, h) {
    const t = sol.th * Math.PI / 180, m = 16, Wp = w * 0.55, L = Math.min((Wp - m) / Math.cos(t), (h - 2 * m) / Math.sin(t)), x0 = m, y0 = h - m, xe = x0 + L * Math.cos(t), ye = y0 - L * Math.sin(t);
    g.fillStyle = col['--line']; g.strokeStyle = col['--suelo']; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(xe, ye); g.lineTo(xe, y0); g.closePath(); g.fill(); g.stroke();
    const r = Math.max(10, Math.min(26, L * 0.08)), mv = sol.mov(tAnim), s = L * 0.92 - (mv.s / sol.d) * (L * 0.92 - r * 2.5), bx = x0 + s * Math.cos(t) - r * Math.sin(t), by = y0 - s * Math.sin(t) - r * Math.cos(t);
    rueda(g, bx, by, r, sc.cuerpo, -mv.phi * (sol.R / ((sol.d / (L * 0.92 - r * 2.5)) * r)) - Math.PI / 2);
    giro(g, bx, by, r + 8, col['--accent'], -1.0, -2.6, true);
    flecha(g, bx, by, bx - 44 * Math.cos(t), by + 44 * Math.sin(t), col['--accent']);
    texto(g, bx - 54 * Math.cos(t), by + 54 * Math.sin(t) + 2, 'a', col['--accent'], 'center', '600 ');
    texto(g, x0 + 44, y0 - 10, `θ = ${txt(f(sol.th))}°`, col['--muted'], 'left');
    const xb = Wp + 30, ancho = w - xb - 16, filas = sol.carrera, tmax = Math.max(...filas.map((q) => q.t)), alto = Math.min(34, (h - 40) / filas.length);
    texto(g, xb, 14, 'Zeit bis zum Ende der Ebene', col['--muted'], 'left');
    filas.forEach((q, i) => {
      const y = 34 + i * alto, bw = (q.t / tmax) * (ancho - 50), yo = q.k === sc.cuerpo;
      g.fillStyle = yo ? col['--accent'] : col['--cuerpo']; g.fillRect(xb, y, bw, alto * 0.45);
      texto(g, xb, y + alto * 0.45 + 9, q.nombre.split(' (')[0], yo ? col['--ink'] : col['--muted'], 'left', yo ? '600 ' : '');
      texto(g, xb + bw + 6, y + alto * 0.22, `${txt(f(q.t, 3))} s`, col['--ink'], 'left');
    });
  }

  function dibujaPolea(g, w, h) {
    const cx = w / 2 - 30, cy = 70, R = Math.min(48, h * 0.16), s = 44, kF = Math.min(90, h * 0.3) / (sol.m * sol.g), recorre = Math.max(10, Math.min(h - s / 2 - 18 - kF * sol.m * sol.g, cy + R + 140) - (cy + R + 40)), mv = sol.mov(tAnim), yh = cy + R + 40 + (mv.y / sol.d) * recorre;
    g.strokeStyle = col['--suelo']; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 60, 8); g.lineTo(cx + 60, 8); g.moveTo(cx, 8); g.lineTo(cx, cy); g.stroke();
    rueda(g, cx, cy, R, sc.cuerpo, (mv.y / sol.d) * (recorre / R) - Math.PI / 2);
    g.strokeStyle = col['--ink']; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx + R, cy); g.lineTo(cx + R, yh - s / 2); g.stroke();
    g.fillStyle = col['--cuerpo']; g.strokeStyle = col['--muted']; g.fillRect(cx + R - s / 2, yh - s / 2, s, s); g.strokeRect(cx + R - s / 2, yh - s / 2, s, s); texto(g, cx + R, yh, 'm');
    const k = Math.min(90, h * 0.3) / (sol.m * sol.g);
    flecha(g, cx + R + s / 2 + 18, yh, cx + R + s / 2 + 18, yh + k * sol.m * sol.g, col['--peso']); texto(g, cx + R + s / 2 + 32, yh + k * sol.m * sol.g * 0.7, 'mg', col['--peso'], 'left', '600 ');
    flecha(g, cx + R + s / 2 + 18, yh - 4, cx + R + s / 2 + 18, yh - 4 - k * sol.T, col['--tension']); texto(g, cx + R + s / 2 + 32, yh - 4 - k * sol.T * 0.7, 'T', col['--tension'], 'left', '600 ');
    flecha(g, cx + R + 4, cy + R * 0.2, cx + R + 4, cy + R * 0.2 + k * sol.T, col['--tension']); texto(g, cx + R + 16, cy + R * 0.2 + k * sol.T * 0.6, 'T', col['--tension'], 'left', '600 ');
    giro(g, cx, cy, R + 10, col['--accent'], -2.2, -0.3); texto(g, cx - R - 18, cy - R + 4, 'α', col['--accent'], 'center', '600 ');
    flecha(g, cx + R - s / 2 - 20, yh - 20, cx + R - s / 2 - 20, yh + 20, col['--accent'], 1.6); texto(g, cx + R - s / 2 - 32, yh, 'a', col['--accent'], 'center', '600 ');
  }

  function dibujaMomento(g, w, h) {
    const rmax = Math.min(w / 5, h / 2 - 30), r1 = rmax * Math.sqrt(sol.I1 / Math.max(sol.I1, sol.I2)), r2 = rmax * Math.sqrt(sol.I2 / Math.max(sol.I1, sol.I2));
    const wmax = Math.max(sol.W1, sol.W2), cy = h / 2 + 6;
    [[w * 0.27, r1, sol.W1, 'Vorher', sol.I1, sol.w1], [w * 0.73, r2, sol.W2, 'Nachher', sol.I2, sol.w2]].forEach(([x, r, W, nom, I, ww]) => {
      rueda(g, x, cy, Math.max(r, 8), 'cilindro');
      const arco = 0.6 + 4.6 * (W / wmax);
      giro(g, x, cy, Math.max(r, 8) + 12, col['--accent'], -Math.PI / 2 - arco / 2, -Math.PI / 2 + arco / 2);
      texto(g, x, 16, nom, col['--ink'], 'center', '600 ');
      texto(g, x, h - 14, `I = ${txt(f(I))} kg·m², ω = ${txt(f(ww))} ${sol.rpm ? 'rpm' : 'rad/s'}`, col['--muted']);
    });
    flecha(g, w / 2 - 20, cy, w / 2 + 20, cy, col['--muted'], 1.6);
  }

  function eje(g, x, y) {
    g.strokeStyle = col['--accent']; g.lineWidth = 1.6;
    g.beginPath(); g.arc(x, y, 7, 0, 2 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke();
  }
  function pieza(g, clave, x, y, L, b, k, phi = 0) {
    g.save(); g.translate(x, y); g.rotate(phi);
    g.fillStyle = col['--cuerpo']; g.strokeStyle = col['--muted']; g.lineWidth = 1.4;
    if (clave === 'varilla') { g.fillRect((-L * k) / 2, -5, L * k, 10); g.strokeRect((-L * k) / 2, -5, L * k, 10); }
    else if (clave === 'placa') { g.fillRect((-L * k) / 2, (-b * k) / 2, L * k, b * k); g.strokeRect((-L * k) / 2, (-b * k) / 2, L * k, b * k); }
    else if (clave === 'punto') { g.fillStyle = col['--ink']; g.beginPath(); g.arc(0, 0, 6, 0, 2 * Math.PI); g.fill(); }
    else if (clave === 'disco-diametro') { g.beginPath(); g.ellipse(0, 0, L * k, L * k * 0.35, 0, 0, 2 * Math.PI); g.fill(); g.stroke(); }
    else rueda(g, 0, 0, Math.max(4, L * k), clave);
    g.restore();
  }

  function dibujaCompuesto(g, w, h) {
    const P = sol.piezas;
    const lin = String(sc.piezas).split(/\n|;/).map((x) => x.trim()).filter(Boolean).map((l) => l.split(/\s+/));
    const ext = Math.max(...P.map((p, i) => p.d + (lin[i][0] === 'punto' ? 0.02 : (lin[i][0] === 'varilla' || lin[i][0] === 'placa' ? 0.5 : 1) * +String(lin[i][2]).replace(',', '.'))), 1e-6);
    const ax = w / 2, cy = h / 2, k = (Math.min(w / 2 - 20, h / 2 - 20)) / ext;
    const usados = {};
    P.forEach((p, i) => {
      const clave = lin[i][0], L = clave === 'punto' ? 0 : +String(lin[i][2]).replace(',', '.'), b = +String(lin[i][4] || 0).replace(',', '.');
      const n = (usados[p.d] = (usados[p.d] || 0) + 1), lado = p.d === 0 ? 1 : n % 2 ? 1 : -1;
      pieza(g, clave, ax + lado * p.d * k, cy, L, b, k);
      texto(g, ax + lado * p.d * k, cy + Math.max(14, (clave === 'punto' ? 0 : clave === 'varilla' ? 0.05 : L) * k) + 12, `${i + 1}`, col['--muted']);
    });
    eje(g, ax, cy); giro(g, ax, cy, 20, col['--accent']);
    texto(g, 12, 16, `I = ${txt(f(sol.I))} kg·m²`, col['--accent'], 'left', '600 ');
  }

  function dibujaBala(g, w, h) {
    const px = w / 2, py = 24, k = (h - 60) / sol.L, Lp = sol.L * k;
    if (!sol.vuelta) { g.save(); g.globalAlpha = 0.35; g.setLineDash([5, 4]); g.translate(px, py); g.rotate(-sol.sube * Math.PI / 180); g.strokeStyle = col['--muted']; g.lineWidth = 1.4; g.strokeRect(-5, 0, 10, Lp); g.restore(); g.setLineDash([]); }
    pieza(g, 'varilla', px, py + Lp / 2, sol.L, 0, k, Math.PI / 2);
    eje(g, px, py);
    const yb = py + sol.r * k;
    g.fillStyle = col['--peso']; g.beginPath(); g.arc(px, yb, 4.5, 0, 2 * Math.PI); g.fill();
    flecha(g, px - 120, yb, px - 14, yb, col['--peso']); texto(g, px - 120, yb - 12, `v = ${txt(f(sol.v))} m/s`, col['--peso'], 'left');
    giro(g, px, py, 30, col['--accent'], 0.6, 2.4); texto(g, px + 40, py + 24, `ω = ${txt(f(sol.W))} rad/s`, col['--accent'], 'left', '600 ');
    texto(g, px + 14, yb, `r = ${txt(f(sol.r))} m`, col['--muted'], 'left');
    if (!sol.vuelta) texto(g, px + 46, py + 52, `steigt ${txt(f(sol.sube))}°`, col['--muted'], 'left');
  }

  function dibujaPlataforma(g, w, h) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 24, k = R / sol.L, rp = sol.r * k;
    rueda(g, cx, cy, R, 'cilindro');
    g.fillStyle = col['--peso']; g.beginPath(); g.arc(cx + rp, cy, 7, 0, 2 * Math.PI); g.fill();
    if (sol.v) flecha(g, cx + rp, cy, cx + rp, cy - Math.sign(sol.v) * Math.min(60, 12 * Math.abs(sol.v)), col['--peso']);
    giro(g, cx, cy, R + 12, col['--accent'], 0.4, -1.4, true);
    texto(g, 12, 16, `ω₁ = ${txt(f((sol.W1 * 60) / (2 * Math.PI)))} U/min → ω₂ = ${txt(f(sol.w2))} U/min`, col['--accent'], 'left', '600 ');
  }

  function dibujaPendulo(g, w, h) {
    const C = sol.C, cae = sol.tipo === 'cae', lc = sc.cuerpo === 'varilla' ? sol.d + sol.L / 2 : sc.cuerpo === 'placa' ? sol.d + Math.hypot(sol.L, sol.b) / 2 : sol.d + sol.L;
    const px = w / 2, py = cae ? h - 30 : 30, k = (h - 70) / Math.max(lc, sol.Leq || 0, 1e-6), th = sol.mov(tAnim).th;
    const ang = cae ? -Math.PI / 2 + th : Math.PI / 2 - th, cxm = px + sol.d * k * Math.cos(ang), cym = py + sol.d * k * Math.sin(ang);
    if (!cae) { const ex = px + sol.Leq * k * Math.cos(ang), ey = py + sol.Leq * k * Math.sin(ang); g.strokeStyle = col['--muted']; g.setLineDash([5, 4]); g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); g.fillStyle = col['--muted']; g.beginPath(); g.arc(ex, ey, 4, 0, 2 * Math.PI); g.fill(); }
    if (cae) { g.strokeStyle = col['--suelo']; g.lineWidth = 2; g.beginPath(); g.moveTo(20, py); g.lineTo(w - 20, py); g.stroke(); }
    pieza(g, sc.cuerpo, cxm, cym, sol.L, sol.b, k, sc.cuerpo === 'varilla' ? ang : 0);
    g.fillStyle = col['--ink']; g.beginPath(); g.arc(cxm, cym, 3, 0, 2 * Math.PI); g.fill();
    eje(g, px, py);
    texto(g, 12, 16, cae ? `θ = ${txt(f(th / (Math.PI / 180), 3))}°` : `T = ${txt(f(sol.periodo))} s`, col['--accent'], 'left', '600 ');
  }

  function dibujaEscalera(g, w, h) {
    const t = sol.th * Math.PI / 180, wx = w - 40, fy = h - 24, k = Math.min((wx - 40) / Math.cos(t), (fy - 20) / Math.sin(t)) / sol.L * 0.95;
    const bx = wx - sol.L * k * Math.cos(t), top = fy - sol.L * k * Math.sin(t);
    g.strokeStyle = col['--suelo']; g.lineWidth = 3; g.beginPath(); g.moveTo(10, fy); g.lineTo(wx, fy); g.lineTo(wx, 8); g.stroke();
    g.strokeStyle = col['--cuerpo']; g.lineWidth = 8; g.beginPath(); g.moveTo(bx, fy); g.lineTo(wx, top); g.stroke();
    const at = (s) => [bx + s * k * Math.cos(t), fy - s * k * Math.sin(t)], E = 70 / Math.max(sol.N1, 1e-9);
    const [mx, my] = at(sol.L / 2); flecha(g, mx, my, mx, my + sol.M * 9.8 * E, col['--peso']); texto(g, mx + 8, my + sol.M * 9.8 * E * 0.7, 'Mg', col['--peso'], 'left', '600 ');
    if (sol.m) { const [qx, qy] = at(sol.s); g.fillStyle = col['--fuerza']; g.beginPath(); g.arc(qx, qy - 8, 7, 0, 2 * Math.PI); g.fill(); flecha(g, qx, qy, qx, qy + sol.m * 9.8 * E, col['--peso']); texto(g, qx + 8, qy + sol.m * 9.8 * E * 0.7, 'mg', col['--peso'], 'left', '600 '); }
    flecha(g, bx, fy, bx, fy - sol.N1 * E, col['--normal']); texto(g, bx - 8, fy - sol.N1 * E * 0.8, 'N₁', col['--normal'], 'right', '600 ');
    flecha(g, bx, fy - 2, bx + sol.Fr * E, fy - 2, col['--roz']); texto(g, bx + sol.Fr * E / 2, fy + 12, 'Fr', col['--roz'], 'center', '600 ');
    flecha(g, wx, top, wx - sol.N2 * E, top, col['--tension']); texto(g, wx - sol.N2 * E - 6, top, 'N₂', col['--tension'], 'right', '600 ');
    texto(g, bx + 44, fy - 12, `θ = ${txt(f(sol.th))}°`, col['--muted'], 'left');
  }

  function dibujaViga(g, w, h) {
    const k = (w - 60) / sol.L, x = (u) => 30 + u * k, yb = h / 2, W = sol.todas.reduce((s_, c) => s_ + c.m * 9.8, 0), E = Math.min(70, h / 2 - 30) / Math.max(W, Math.abs(sol.RA), Math.abs(sol.RB), 1e-9);
    g.fillStyle = col['--cuerpo']; g.strokeStyle = col['--muted']; g.lineWidth = 1.4; g.fillRect(x(0), yb - 6, sol.L * k, 12); g.strokeRect(x(0), yb - 6, sol.L * k, 12);
    for (const [u, nom, R] of [[sol.xA, 'A', sol.RA], [sol.xB, 'B', sol.RB]]) {
      g.fillStyle = col['--suelo']; g.beginPath(); g.moveTo(x(u), yb + 6); g.lineTo(x(u) - 10, yb + 24); g.lineTo(x(u) + 10, yb + 24); g.closePath(); g.fill();
      flecha(g, x(u), yb + 6, x(u), yb + 6 - R * E, col['--normal']); texto(g, x(u) + 8, yb - 12 - Math.abs(R) * E * 0.5, `R${nom}`, col['--normal'], 'left', '600 ');
    }
    for (const c of sol.todas) { flecha(g, x(c.x), yb - 6 - c.m * 9.8 * E, x(c.x), yb - 6, col['--peso']); texto(g, x(c.x), yb - 14 - c.m * 9.8 * E, `${txt(f(c.m))} kg`, col['--peso']); }
    texto(g, x(0), yb + 40, '0', col['--muted']); texto(g, x(sol.L), yb + 40, `${txt(f(sol.L))} m`, col['--muted']);
  }

  let t0 = null, tAnim = 0, parado = false;
  function bucle(ts) {
    if (!parado && sol && sol.mov) {
      if (t0 === null) t0 = ts;
      const T = sol.T_ || sol.T, ciclo = T + 0.8;
      tAnim = Math.min(((ts - t0) / 1000) % ciclo, T);
      dibuja();
    }
    requestAnimationFrame(bucle);
  }
  $('#play').addEventListener('click', () => { parado = !parado; $('#play').textContent = parado ? '▶ Weiter' : '⏸ Pause'; });

  function dibuja() {
    const c = $('#escena'), dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    if (!sol) return;
    colores();
    const fn = sol.modo === 'choque' ? (sol.tipo === 'bala' ? dibujaBala : dibujaPlataforma) : sol.modo === 'equilibrio' ? (sol.tipo === 'viga' ? dibujaViga : dibujaEscalera)
      : { inercia: dibujaInercia, ejes: dibujaEjes, compuesto: dibujaCompuesto, rodadura: dibujaRodadura, polea: dibujaPolea, momento: dibujaMomento, pendulo: dibujaPendulo }[sol.modo];
    fn(g, w, h);
  }
  window.addEventListener('resize', dibuja);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', dibuja);

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('solido-rigido').current;
  function azar() {
    const ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), de = (l) => l[ent(0, l.length - 1)], c = (x) => String(x).replace('.', ',');
    const tipos = [
      () => ({ modo: 'inercia', cuerpo: de(['varilla', 'cilindro', 'esfera', 'aro']), M: String(ent(1, 10)), L: c(de([0.2, 0.3, 0.5, 1, 1.2])), d: c(de([0, 0.1, 0.2, 0.5])) }),
      () => ({ modo: 'inercia', cuerpo: de(['cono', 'elipsoide']), M: String(ent(1, 6)), L: c(de([0.2, 0.3, 0.4])), b: c(de([0.1, 0.2])), d: c(de([0, 0.1, 0.2])) }),
      () => ({ modo: 'inercia', cuerpo: 'placa-agujero', M: String(ent(2, 8)), L: c(de([0.5, 0.6, 0.8])), b: c(de([0.3, 0.4])), r: c(de([0.03, 0.04, 0.05])), e: c(de([0.04, 0.06, 0.08])), d: '' }),
      () => ({ modo: 'ejes', cuerpo: de(['placa', 'cilindro', 'varilla', 'paralelepipedo']), M: String(ent(1, 6)), L: c(de([0.2, 0.3, 0.4])), b: c(de([0.1, 0.2, 0.3])), c: c(de([0.05, 0.1])), th: String(de([30, 40, 45, 60])), ph: String(de([0, 30, 45])), d: '' }),
      () => ({ modo: 'rodadura', cuerpo: de(['esfera', 'cilindro', 'aro', 'esfera-hueca']), g: '9,8', M: String(ent(1, 5)), L: c(de([0.05, 0.1, 0.2])), theta: String(de([20, 25, 30, 37])), d: String(ent(2, 6)), mu: '' }),
      () => ({ modo: 'polea', cuerpo: de(['cilindro', 'aro']), g: '9,8', M: String(ent(1, 6)), L: c(de([0.1, 0.15, 0.2])), m: String(ent(1, 5)), d: String(ent(1, 3)) }),
      () => ({ modo: 'momento', I1: c(de([2, 3, 4.5, 6])), w1: String(de([30, 45, 60, 90])), I2: c(de([1, 1.5, 2])), unidad: 'rpm' }),
      () => ({ modo: 'choque', tipo: 'bala', g: '9,8', M: String(ent(1, 4)), L: '1', m: c(de([0.005, 0.01, 0.02])), v: String(de([200, 300, 400])), r: c(de([0.5, 0.8, 1])) }),
      () => ({ modo: 'pendulo', tipo: 'oscila', cuerpo: 'varilla', g: '9,8', M: String(ent(1, 3)), L: c(de([0.5, 1, 1.5])), d: '', th0: '10' }),
      () => ({ modo: 'equilibrio', tipo: 'escalera', g: '9,8', M: String(ent(8, 20)), L: String(ent(3, 6)), theta: String(de([53, 60, 65, 70])), m: String(ent(50, 90)), s: '2', mu: '' }),
    ];
    sc = de(tipos)();
    if (sc.modo === 'pendulo') sc.d = c(String(+sc.L.replace(',', '.') / 2));
    formulario(); sel.value = ''; calcula(); t0 = null;
  }
  const enunciado = () => {
    const e = (x) => esc(String(x ?? '').replace('.', ',')), C = S.CUERPOS[sc.cuerpo], g = `(g = ${e(sc.g)} m/s²)`;
    if (sc.modo === 'ejes') { const E = S.EJES[sc.cuerpo]; return `Ein Körper (${e(E.nombre.split(' (')[0].toLowerCase())}) von ${e(sc.M)} kg mit den Maßen ${E.dims.map((nom, i) => `${e(nom.split(' (')[0].toLowerCase())} = ${e(sc[['L', 'b', 'c'][i]])} m`).join(', ')} dreht sich um eine Achse durch seinen Massenmittelpunkt, die ${e(sc.th)}° mit der z-Achse bildet und deren Projektion ${e(sc.ph)}° mit x bildet. Berechne die Hauptträgheitsmomente, das Trägheitsmoment bezüglich dieser Achse und den Winkel zwischen Drehimpuls und Winkelgeschwindigkeit.`; }
    if (sc.modo === 'inercia' && C.agujero) return `In eine rechteckige Platte von ${e(sc.M)} kg (ohne Loch) mit ${e(sc.L)} m × ${e(sc.b)} m wird ein kreisförmiges Loch mit ${e(sc.r)} m Radius gebohrt, dessen Mittelpunkt ${e(sc.e)} m vom Plattenmittelpunkt entfernt ist. Berechne die verbleibende Masse, die Verschiebung des Massenmittelpunkts und das Trägheitsmoment bezüglich einer zur Platte senkrechten Achse durch den Massenmittelpunkt.`;
    if (sc.modo === 'inercia') return `Berechne das Trägheitsmoment von ${e(C.nombre.toLowerCase())} mit ${e(sc.M)} kg und ${C.med === 'L' ? 'der Länge' : C.med === 'a' ? 'dem Maß a =' : 'dem Radius'} ${e(sc.L)} m${C.placa ? ` und ${e((C.bNom || 'lado b').toLowerCase())} ${e(sc.b)} m` : ''} bezüglich einer Achse parallel zu der durch seinen Mittelpunkt${+String(sc.d).replace(',', '.') ? ` und ${e(sc.d)} m davon entfernt` : ' (durch den Mittelpunkt)'}.`;
    if (sc.modo === 'rodadura') return `Ein Körper (${e(C.nombre.split(' (')[0].toLowerCase())}) von ${e(sc.M)} kg und ${e(sc.L)} m Radius rollt ohne Gleiten aus der Ruhe eine Ebene mit ${e(sc.theta)}° hinab ${g}. Berechne seine Beschleunigung, die Reibungskraft, das minimale μ und die Geschwindigkeit nach ${e(sc.d)} m Weg.`;
    if (sc.modo === 'polea') return `An einer Rolle (${e(C.nombre.toLowerCase())}) von ${e(sc.M)} kg und ${e(sc.L)} m Radius hängt ein Körper von ${e(sc.m)} kg an dem aufgewickelten Seil ${g}. Berechne die Beschleunigung, die Seilkraft und die Geschwindigkeit nach ${e(sc.d)} m Absinken.`;
    if (sc.modo === 'momento') return `Eine Eisläuferin mit einem Trägheitsmoment von ${e(sc.I1)} kg·m² dreht sich mit ${e(sc.w1)} U/min und zieht die Arme an bis ${e(sc.I2)} kg·m². Berechne ihre neue Winkelgeschwindigkeit, den Drehimpuls und die kinetische Energie vorher und nachher.`;
    if (sc.modo === 'choque') return `Eine Kugel von ${e(sc.m)} kg mit ${e(sc.v)} m/s bleibt ${e(sc.r)} m vom Drehpunkt entfernt in einem Stab von ${e(sc.M)} kg und ${e(sc.L)} m stecken, der an einem Ende hängt ${g}. Berechne die Winkelgeschwindigkeit nach dem Stoß, die verlorene Energie und den Winkel, bis zu dem er steigt.`;
    if (sc.modo === 'pendulo') return `Ein Stab von ${e(sc.M)} kg und ${e(sc.L)} m schwingt an einem Ende aufgehängt ${g}. Berechne die Periode der kleinen Schwingungen, die Länge des äquivalenten mathematischen Pendels und die Winkelgeschwindigkeit beim Durchgang unten, wenn er aus ${e(sc.th0)}° losgelassen wird.`;
    return `Eine Leiter von ${e(sc.M)} kg und ${e(sc.L)} m lehnt an einer glatten Wand und bildet ${e(sc.theta)}° mit dem Boden. Eine Person von ${e(sc.m)} kg steigt ${e(sc.s)} m hinauf ${g}. Berechne die Normalkräfte von Boden und Wand, die Reibung und das minimale μ, damit sie nicht rutscht.`;
  };

  formulario(); calcula(); requestAnimationFrame(bucle);
  Constantes.monta(document.querySelector('.layout .card'));
  window.SolidoApp = { abrirEjemplo, azar, enunciado, resultado: () => sol && { modo: sol.modo, I: sol.I, a: sol.a, v: sol.v, T: sol.T, w2: sol.w2, rueda: sol.rueda }, estado: () => copia(sc) };
})();

