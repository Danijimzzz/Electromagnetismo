/* =====================================================================
   Sistemas de ecuaciones lineales: interfaz (método, nombres de las
   incógnitas, coeficientes, resultado y desarrollo). El cálculo está en
   sistemas/calculo.js (Sistemas) y matematicas/algebra.js (Algebra).
   ===================================================================== */
(() => {
  const { $, esc, copia } = Herramienta;
  const X = Sistemas, CLAVE = 'sistemas-v1', MAX = 6;

  let sc = copia(X.ejemplos[0].sc);
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && Array.isArray(g.M) && g.M.length) sc = g; } catch (e) {}
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(sc)); } catch (e) {} };

  const selMet = $('#metodo');
  selMet.innerHTML = X.METODOS.map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
  selMet.addEventListener('change', () => { sc.metodo = selMet.value; $('#ejemplos').value = ''; calcula(); });
  $('#vars').addEventListener('input', () => { sc.vars = $('#vars').value; $('#ejemplos').value = ''; cabeceras(); calcula(); });

  /* ---------- Editor ---------- */
  const opciones = (v) => Array.from({ length: MAX }, (_, i) => `<option${i + 1 === v ? ' selected' : ''}>${i + 1}</option>`).join('');
  function nombres() { try { return X.nombres(sc.M[0].length - 1, sc.vars); } catch (e) { return X.nombres(sc.M[0].length - 1); } }
  function editor() {
    const m = sc.M.length, n = sc.M[0].length - 1;
    $('#ed').innerHTML = `<div class="editor-cab"><label>Ecuaciones <select data-d="m" class="in" aria-label="Número de ecuaciones">${opciones(m)}</select></label><label>Incógnitas <select data-d="n" class="in" aria-label="Número de incógnitas">${opciones(n)}</select></label><button class="btn" type="button" data-acc="ceros">Ceros</button></div>
      <div class="rejilla" style="grid-template-columns:repeat(${n}, minmax(44px, 64px)) minmax(50px, 72px)">
        <span class="cabeza" id="cab"></span>
        ${sc.M.map((f, i) => f.map((v, j) => `<input data-i="${i}" data-j="${j}" value="${esc(v)}"${j === n ? ' class="sep-b"' : ''} aria-label="Ecuación ${i + 1}, ${j === n ? 'término independiente' : `coeficiente ${j + 1}`}" autocomplete="off" spellcheck="false">`).join('')).join('')}
      </div>`;
    cabeceras();
  }
  // nombres de las columnas encima de la rejilla
  function cabeceras() {
    const c = $('#cab');
    if (!c) return;
    const v = nombres();
    c.outerHTML = `<span id="cab" style="display:contents">${v.map((x) => `<span class="cabeza">${x}</span>`).join('')}<span class="cabeza">= b</span></span>`;
  }
  const ed = $('#ed');
  ed.addEventListener('input', (e) => { const t = e.target; if (t.dataset.i === undefined) return; sc.M[+t.dataset.i][+t.dataset.j] = t.value; $('#ejemplos').value = ''; calcula(); });
  ed.addEventListener('change', (e) => {
    const t = e.target;
    if (t.tagName !== 'SELECT') return;
    const M = sc.M, m = t.dataset.d === 'm' ? +t.value : M.length, n = t.dataset.d === 'n' ? +t.value : M[0].length - 1, n0 = M[0].length - 1;
    sc.M = Array.from({ length: m }, (_, i) => [...Array.from({ length: n }, (_, j) => (M[i] && j < n0 ? M[i][j] : '0')), M[i] ? M[i][n0] : '0']);
    if (t.dataset.d === 'n') { sc.vars = ''; $('#vars').value = ''; }
    $('#ejemplos').value = ''; editor(); calcula();
  });
  ed.addEventListener('click', (e) => { if (e.target.dataset.acc !== 'ceros') return; sc.M = sc.M.map((f) => f.map(() => '0')); $('#ejemplos').value = ''; editor(); calcula(); });

  /* ---------- Ejemplos ---------- */
  const sel = $('#ejemplos');
  sel.innerHTML = '<option value="">Ejemplos…</option>' + X.ejemplos.map((e) => `<option value="${e.clave}">${e.nombre}</option>`).join('');
  sel.addEventListener('change', () => { if (sel.value) abrirEjemplo(sel.value); });
  function abrirEjemplo(clave) {
    const e = X.ejemplos.find((x) => x.clave === clave);
    if (!e) return;
    sc = { vars: '', ...copia(e.sc) };
    rellena(); calcula(); sel.value = clave;
  }
  function rellena() { selMet.value = sc.metodo || 'gauss'; $('#vars').value = sc.vars || ''; editor(); }

  /* ---------- Cálculo ---------- */
  let sol = null;
  function calcula() {
    const err = $('#error');
    try { sol = X.resolver(sc); } catch (e) { sol = null; err.textContent = e.message; err.hidden = false; $('#res').innerHTML = ''; $('#tipo').textContent = ''; $('#pasos').innerHTML = ''; dibuja(); return; }
    err.hidden = true; guarda();
    $('#res').innerHTML = sol.res;
    $('#tipo').textContent = `Sistema ${sol.descripcion}.`;
    $('#pasos').innerHTML = sol.pasos.map((p) => `<li><strong>${p.t}</strong>${p.html}</li>`).join('');
    dibuja();
  }

  /* ---------- Escribir las ecuaciones ---------- */
  $('#usar-texto').addEventListener('click', () => {
    const e = $('#texto-err');
    try { const r = X.leeTexto($('#texto').value); sc.M = r.M; sc.vars = r.vars; e.textContent = ''; $('#ejemplos').value = ''; rellena(); calcula(); }
    catch (x) { e.textContent = x.message; }
  });

  /* ---------- Las rectas (dos incógnitas) ---------- */
  const COL = ['--accent', '#2e86c1', '#d35400', '#27ae60', '#c0392b', '#7f8c8d'];
  function dibuja() {
    const card = $('#geo-card'), M = sol && sol.M;
    const ok = sol && sol.tipo !== 'PARAM' && (sol.n === 2 || sol.n === 3) && M && M.flat().every(Number.isFinite);
    card.hidden = !ok;
    if (!ok) return;
    $('#geo').setAttribute('aria-label', sol.n === 3 ? 'Los planos del sistema en el espacio' : 'Las rectas del sistema en el plano');
    if (sol.n === 3) return dibuja3();
    const cv = $('#geo'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
    g.fillStyle = v('--panel'); g.fillRect(0, 0, W, H);
    // ventana: alrededor de la solución, o de los cortes con los ejes
    const pts = [];
    if (sol.tipo === 'SCD') pts.push([+sol.sol[0].c.re.n.toString() / +sol.sol[0].c.re.d.toString(), +sol.sol[1].c.re.n.toString() / +sol.sol[1].c.re.d.toString()]);
    if (sol.mc) pts.push(sol.mc.x.map((q) => Number(q.re.n) / Number(q.re.d)));
    for (const [a, b, c] of M) { if (a) pts.push([c / a, 0]); if (b) pts.push([0, c / b]); }
    const xs = pts.map((p) => p[0]).filter(Number.isFinite), ys = pts.map((p) => p[1]).filter(Number.isFinite);
    let x1 = Math.min(0, ...xs), x2 = Math.max(0, ...xs), y1 = Math.min(0, ...ys), y2 = Math.max(0, ...ys);
    const span = Math.max(x2 - x1, y2 - y1, 2) * 0.65, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, asp = W / H;
    x1 = cx - span * asp; x2 = cx + span * asp; y1 = cy - span; y2 = cy + span;
    const X_ = (x) => ((x - x1) / (x2 - x1)) * W, Y_ = (y) => H - ((y - y1) / (y2 - y1)) * H;
    // cuadrícula y ejes
    const paso = Math.pow(10, Math.floor(Math.log10((x2 - x1) / 8))) * ([1, 2, 5].find((k) => ((x2 - x1) / 8) / Math.pow(10, Math.floor(Math.log10((x2 - x1) / 8))) <= k) || 10);
    g.strokeStyle = v('--line'); g.lineWidth = 1; g.font = '11px ' + v('--f-ui'); g.fillStyle = v('--muted');
    for (let x = Math.ceil(x1 / paso) * paso; x <= x2; x += paso) { g.beginPath(); g.moveTo(X_(x), 0); g.lineTo(X_(x), H); g.stroke(); if (Math.abs(x) > 1e-9) g.fillText(String(+x.toPrecision(4)).replace('.', ','), X_(x) + 2, Math.min(H - 4, Math.max(12, Y_(0) - 4))); }
    for (let y = Math.ceil(y1 / paso) * paso; y <= y2; y += paso) { g.beginPath(); g.moveTo(0, Y_(y)); g.lineTo(W, Y_(y)); g.stroke(); if (Math.abs(y) > 1e-9) g.fillText(String(+y.toPrecision(4)).replace('.', ','), Math.min(W - 30, Math.max(2, X_(0) + 3)), Y_(y) - 3); }
    g.strokeStyle = v('--muted'); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(0, Y_(0)); g.lineTo(W, Y_(0)); g.moveTo(X_(0), 0); g.lineTo(X_(0), H); g.stroke();
    // cada ecuación a x + b y = c
    M.forEach(([a, b, c], i) => {
      if (!a && !b) return;
      g.strokeStyle = COL[i % COL.length].startsWith('--') ? v(COL[i % COL.length]) : COL[i % COL.length]; g.lineWidth = 2.2;
      g.beginPath();
      if (Math.abs(b) > 1e-12) { g.moveTo(X_(x1), Y_((c - a * x1) / b)); g.lineTo(X_(x2), Y_((c - a * x2) / b)); }
      else { g.moveTo(X_(c / a), 0); g.lineTo(X_(c / a), H); }
      g.stroke();
    });
    const punto = (p, col) => { g.fillStyle = col; g.strokeStyle = v('--panel'); g.lineWidth = 2; g.beginPath(); g.arc(X_(p[0]), Y_(p[1]), 5, 0, 2 * Math.PI); g.fill(); g.stroke(); };
    if (sol.tipo === 'SCD') punto(pts[0], v('--ink'));
    if (sol.mc) punto(sol.mc.x.map((q) => Number(q.re.n) / Number(q.re.d)), v('--muted'));
    const geo = sol.pasos.find((p) => p.geo);
    $('#geo-nota').innerHTML = `${M.map((_, i) => `<span style="color:${COL[i % COL.length].startsWith('--') ? v(COL[i % COL.length]) : COL[i % COL.length]}">━ (${i + 1})</span>`).join(' &nbsp;')}${geo ? ' &nbsp;' + geo.html.replace(/^Cada ecuación[^.]*\. /, '') : ''}${sol.mc ? ' El punto gris es la solución por mínimos cuadrados.' : ''}`;
  }
  /* ---------- Los planos (tres incógnitas) ---------- */
  // cada ecuación a x + b y + c z = d es un plano, recortado por una caja alrededor de la solución; se gira arrastrando
  const giro = { az: 0.75, el: 0.5 };
  function dibuja3() {
    const M = sol.M, num = (q) => Number(q.re.n) / Number(q.re.d), cv = $('#geo'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim(), color = (i) => (COL[i % COL.length].startsWith('--') ? v(COL[i % COL.length]) : COL[i % COL.length]);
    g.fillStyle = v('--panel'); g.fillRect(0, 0, W, H);
    // centro: la solución (o un punto de ella); la caja llega hasta los planos que no pasan por ahí
    const c = sol.tipo === 'SCD' || sol.tipo === 'SCI' ? sol.sol.map((q) => num(q.c)) : sol.mc ? sol.mc.x.map(num) : [0, 0, 0];
    const dist = (f) => { const nn = Math.hypot(f[0], f[1], f[2]); return nn ? Math.abs(f[0] * c[0] + f[1] * c[1] + f[2] * c[2] - f[3]) / nn : 0; };
    const L = Math.max(2, Math.max(...c.map(Math.abs)) * 0.8, ...M.map((f) => dist(f) * 1.5));
    const sa = Math.sin(giro.az), ca = Math.cos(giro.az), se = Math.sin(giro.el), ce = Math.cos(giro.el), S = (Math.min(W, H) * 0.34) / L;
    // punto del espacio → [x pantalla, y pantalla, profundidad]
    const P = (p) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], X1 = x * ca - y * sa, Y1 = x * sa + y * ca; return [W / 2 + X1 * S, H / 2 - (z * ce + Y1 * se) * S, Y1 * ce - z * se]; };
    const cor = [];
    for (let i = 0; i < 8; i++) cor.push([c[0] + (i & 1 ? L : -L), c[1] + (i & 2 ? L : -L), c[2] + (i & 4 ? L : -L)]);
    const aristas = [];
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) aristas.push([cor[i], cor[i | b]]);
    // polígono de cada plano dentro de la caja
    const polis = [];
    M.forEach((f, i) => {
      const pts = [];
      for (const [p, q] of aristas) {
        const fp = f[0] * p[0] + f[1] * p[1] + f[2] * p[2] - f[3], fq = f[0] * q[0] + f[1] * q[1] + f[2] * q[2] - f[3];
        if (fp === fq || fp * fq > 0) continue;
        const t = fp / (fp - fq), r = [0, 1, 2].map((k) => p[k] + t * (q[k] - p[k]));
        if (!pts.some((o) => Math.hypot(o[0] - r[0], o[1] - r[1], o[2] - r[2]) < 1e-9 * L)) pts.push(r);
      }
      if (pts.length < 3) return;
      const m = [0, 1, 2].map((k) => pts.reduce((a, o) => a + o[k], 0) / pts.length), n = f.slice(0, 3), nn = Math.hypot(...n);
      const e = Math.abs(n[0]) < Math.abs(n[1]) && Math.abs(n[0]) < Math.abs(n[2]) ? [1, 0, 0] : Math.abs(n[1]) < Math.abs(n[2]) ? [0, 1, 0] : [0, 0, 1];
      const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u0 = cr(n, e), un = Math.hypot(...u0), u = u0.map((x) => x / un), w = cr(n, u).map((x) => x / nn);
      const ang = (o) => { const d = [0, 1, 2].map((k) => o[k] - m[k]); return Math.atan2(d[0] * w[0] + d[1] * w[1] + d[2] * w[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]); };
      pts.sort((a, b) => ang(a) - ang(b));
      const q = pts.map(P);
      polis.push({ i, q, prof: q.reduce((a, o) => a + o[2], 0) / q.length });
    });
    g.strokeStyle = v('--line'); g.lineWidth = 1;
    for (const [p, q] of aristas) { const a = P(p), b = P(q); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    polis.sort((a, b) => b.prof - a.prof);
    for (const { i, q } of polis) {
      g.beginPath(); q.forEach((o, k) => (k ? g.lineTo(o[0], o[1]) : g.moveTo(o[0], o[1]))); g.closePath();
      g.globalAlpha = 0.26; g.fillStyle = color(i); g.fill(); g.globalAlpha = 1; g.strokeStyle = color(i); g.lineWidth = 1.6; g.stroke();
    }
    // la solución: un punto, o la recta si hay un parámetro libre
    if (sol.tipo === 'SCI' && sol.param.length === 1) {
      const dir = sol.sol.map((q) => (q.t.length ? num(q.t[0][0]) : 0)), sm = Math.max(...dir.map(Math.abs)) || 1, a = c.map((x, k) => x - (dir[k] / sm) * L), b = c.map((x, k) => x + (dir[k] / sm) * L), pa = P(a), pb = P(b);
      g.strokeStyle = v('--ink'); g.lineWidth = 3; g.beginPath(); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); g.stroke();
    }
    const punto = (p, col) => { const o = P(p); g.fillStyle = col; g.strokeStyle = v('--panel'); g.lineWidth = 2; g.beginPath(); g.arc(o[0], o[1], 5.5, 0, 2 * Math.PI); g.fill(); g.stroke(); };
    if (sol.tipo === 'SCD') punto(c, v('--ink'));
    if (sol.mc) punto(sol.mc.x.map(num), v('--muted'));
    const geo = sol.pasos.find((p) => p.geo);
    $('#geo-nota').innerHTML = `${M.map((_, i) => `<span style="color:${color(i)}">▰ (${i + 1})</span>`).join(' &nbsp;')}${geo ? ' &nbsp;' + geo.html.replace(/^Cada ecuación[^.]*\. /, '') : ''}${sol.mc ? ' El punto gris es la solución por mínimos cuadrados.' : ''} Arrastra para girar el dibujo.`;
  }
  { let d = null; const cv = $('#geo');
    cv.addEventListener('pointerdown', (e) => { if (sol && sol.n === 3) { d = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', (e) => { if (!d) return; giro.az -= (e.clientX - d.x) * 0.01; giro.el = Math.max(-1.45, Math.min(1.45, giro.el + (e.clientY - d.y) * 0.01)); d = { x: e.clientX, y: e.clientY }; dibuja(); });
    cv.addEventListener('pointerup', () => { d = null; }); cv.addEventListener('pointercancel', () => { d = null; }); }
  window.addEventListener('resize', () => { if (sol) dibuja(); });
  new MutationObserver(() => { if (sol) dibuja(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const ver = $('#ver'); if (ver) ver.textContent = Version.de('sistemas').current;
  rellena(); calcula();
  window.SistemasApp = { abrirEjemplo, resultado: () => sol && { tipo: sol.tipo, res: sol.res }, estado: () => copia(sc) };
})();
