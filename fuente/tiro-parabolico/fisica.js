/* =====================================================================
   Tiro parabólico y cinemática (sin DOM).
   tiro: proyectil lanzado desde (0, y0) con v0 y un ángulo sobre la horizontal,
   hasta que cae a la altura yf. Sin rozamiento y con rozamiento lineal
   (a = −b v) la solución es analítica; con rozamiento cuadrático
   (a = −c |v| v) se integra con RK4. Desarrollo paso a paso.
   También: ángulo de alcance máximo, v0 para acertar a un blanco con el
   ángulo dado y la familia de tiros con la parábola de seguridad.
   rectilineo: MRU y MRUA en una dimensión, con un segundo móvil y sus
   encuentros. circular: MCU y MCUA. plano (sc.caso): lanzamiento sobre un plano inclinado (alcance
   sobre el plano, tiempo de vuelo, altura sobre el plano y ángulo óptimo 45° + β/2) o rebotes con
   restitución e (alturas e^2k·h₁, tiempos y distancia total en forma cerrada). Unidades del SI.
   ===================================================================== */
const Cinematica = (() => {
  const rad = (g) => (g * Math.PI) / 180, gra = (r) => (r * 180) / Math.PI;
  const f = (x, d = 3) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e5 || a < 1e-3 ? x.toExponential(2).replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d + 1));
    return s.replace('.', ',').replace('-', '−');
  };
  // « + 2,5» o « − 2,5» para escribir sumas con su signo
  const mas = (x) => (x < 0 ? ` − ${f(-x)}` : ` + ${f(x)}`);
  const num = (v) => +String(v).trim().replace(',', '.');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const n = (sc, k, nom, { min = -Infinity, estricto = false, opcional = false } = {}) => {
    if (vacio(sc[k])) { if (opcional) return null; throw new Error(`Falta ${nom}`); }
    const v = num(sc[k]);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} debe ser un número`);
    if (estricto ? v <= min : v < min) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} debe ser ${estricto ? 'mayor que' : 'al menos'} ${f(min)}`);
    return v;
  };

  /* =================== Tiro parabólico =================== */
  // escena: { v0, ang, y0, yf, g, modelo: 'ninguno'|'lineal'|'cuadratico', b, c, tq, xb, yb }
  function leer(sc) {
    const p = {
      v0: n(sc, 'v0', 'la velocidad inicial', { min: 0 }), ang: n(sc, 'ang', 'el ángulo'), y0: n(sc, 'y0', 'la altura inicial'),
      yf: vacio(sc.yf) ? 0 : n(sc, 'yf', 'la altura del suelo'), g: n(sc, 'g', 'la gravedad', { min: 0, estricto: true }),
      modelo: ['lineal', 'cuadratico'].includes(sc.modelo) ? sc.modelo : 'ninguno', familia: sc.familia === 'si',
      tq: n(sc, 'tq', 'el instante', { min: 0, opcional: true }), xb: n(sc, 'xb', 'la x del blanco', { min: 0, estricto: true, opcional: true }), yb: null,
    };
    if (p.ang < -90 || p.ang > 90) throw new Error('El ángulo debe estar entre −90° y 90°');
    if (p.xb !== null) p.yb = vacio(sc.yb) ? 0 : n(sc, 'yb', 'la y del blanco');
    if (p.modelo === 'lineal') p.b = n(sc, 'b', 'el coeficiente b/m', { min: 0, estricto: true });
    if (p.modelo === 'cuadratico') p.c = n(sc, 'c', 'el coeficiente c/m', { min: 0, estricto: true });
    p.vx0 = p.v0 * Math.cos(rad(p.ang)); p.vy0 = p.v0 * Math.sin(rad(p.ang));
    if (Math.abs(p.vx0) < 1e-12) p.vx0 = 0;
    if (Math.abs(p.vy0) < 1e-12) p.vy0 = 0;
    return p;
  }

  // Movimiento: estado(t) → { t, x, y, vx, vy, ax, ay }, con la cima y el impacto
  function ideal(p) {
    const { vx0, vy0, y0, yf, g } = p;
    const estado = (t) => ({ t, x: vx0 * t, y: y0 + vy0 * t - 0.5 * g * t * t, vx: vx0, vy: vy0 - g * t, ax: 0, ay: -g });
    const tc = Math.max(0, vy0 / g);
    const D = vy0 * vy0 + 2 * g * (y0 - yf);
    if (D < 0) return { estado, tc, tv: null };
    return { estado, tc, tv: (vy0 + Math.sqrt(D)) / g };
  }
  function lineal(p) {
    const { vx0, vy0, y0, yf, g, b } = p, vt = g / b;
    const estado = (t) => {
      const e = Math.exp(-b * t), u = -Math.expm1(-b * t); // u = 1 − e sin perder cifras con b t pequeño
      const vx = vx0 * e, vy = (vy0 + vt) * e - vt;
      return { t, x: (vx0 / b) * u, y: y0 + ((vy0 + vt) / b) * u - vt * t, vx, vy, ax: -b * vx, ay: -g - b * vy };
    };
    const tc = vy0 > 0 ? Math.log(1 + vy0 / vt) / b : 0;
    if (estado(tc).y < yf) return { estado, tc, tv: null };
    // después de la cima y(t) solo baja: bisección
    let lo = tc, hi = tc + 1;
    while (estado(hi).y >= yf) { lo = hi; hi *= 2; if (hi > 1e9) return { estado, tc, tv: null }; }
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (estado(m).y >= yf) lo = m; else hi = m; }
    return { estado, tc, tv: (lo + hi) / 2 };
  }
  function cuadratico(p) {
    const { vx0, vy0, y0, yf, g, c } = p;
    const acel = (vx, vy) => { const v = Math.hypot(vx, vy); return [-c * v * vx, -g - c * v * vy]; };
    // paso de referencia a partir del tiempo de caída sin rozamiento
    const ref = ideal(p).tv || (2 * Math.max(Math.abs(vy0), Math.sqrt(g * Math.max(1, Math.abs(y0 - yf))))) / g;
    const dt = Math.max(1e-5, ref / 20000);
    const T = [{ t: 0, x: 0, y: y0, vx: vx0, vy: vy0 }];
    let s = T[0], tc = vy0 > 0 ? null : 0, tv = null;
    for (let i = 0; i < 2e6; i++) {
      const d = (st) => { const [ax, ay] = acel(st.vx, st.vy); return [st.vx, st.vy, ax, ay]; };
      const k1 = d(s);
      const k2 = d({ vx: s.vx + (dt / 2) * k1[2], vy: s.vy + (dt / 2) * k1[3] });
      const k3 = d({ vx: s.vx + (dt / 2) * k2[2], vy: s.vy + (dt / 2) * k2[3] });
      const k4 = d({ vx: s.vx + dt * k3[2], vy: s.vy + dt * k3[3] });
      const nx = { t: s.t + dt,
        x: s.x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y: s.y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        vx: s.vx + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]), vy: s.vy + (dt / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) };
      if (tc === null && nx.vy <= 0) tc = s.t + dt * (s.vy / (s.vy - nx.vy));
      T.push(nx);
      if (s.y >= yf && nx.y < yf && nx.vy < 0) { tv = s.t + dt * ((s.y - yf) / (s.y - nx.y)); break; }
      if (nx.vy < 0 && nx.y < yf && s.y < yf) break; // ya baja por debajo de yf sin haberla alcanzado
      s = nx;
    }
    if (tc === null) tc = 0;
    const estado = (t) => {
      const i = Math.min(T.length - 2, Math.max(0, Math.floor(t / dt)));
      const a = T[i], z = T[i + 1], u = (t - a.t) / dt, o = { t };
      for (const k of ['x', 'y', 'vx', 'vy']) o[k] = a[k] + (z[k] - a[k]) * u;
      [o.ax, o.ay] = acel(o.vx, o.vy);
      return o;
    };
    return { estado, tc, tv, dt };
  }
  const movimiento = (p) => (p.modelo === 'lineal' ? lineal(p) : p.modelo === 'cuadratico' ? cuadratico(p) : ideal(p));

  function resolver(sc) {
    const p = leer(sc), { v0, ang, y0, yf, g, vx0, vy0, modelo } = p;
    const mov = movimiento(p), pasos = [], res = {};
    if (mov.tv === null) throw new Error(yf > y0 ? `El proyectil no llega a la altura del suelo (${f(yf)} m): no sube tanto` : 'El proyectil no vuelve a la altura del suelo');
    if (mov.tv < 1e-9) throw new Error('Con esa altura y ese ángulo el proyectil cae en el mismo instante: no hay vuelo');
    const { estado, tc, tv } = mov;
    const cima = estado(tc), fin = estado(tv);
    Object.assign(res, { tv, alcance: fin.x, tc, hmax: Math.max(cima.y, y0), xc: cima.x, vf: Math.hypot(fin.vx, fin.vy), angf: gra(Math.atan2(fin.vy, fin.vx)), vxf: fin.vx, vyf: fin.vy });
    pasos.push({ t: 'Componentes de la velocidad inicial', html: `$v_0x = v_0 cos α = ${f(v0)} · cos ${f(ang)}°$ = <b>${f(vx0)} m/s</b> &nbsp; $v_0y = v_0 sen α = ${f(v0)} · sen ${f(ang)}°$ = <b>${f(vy0)} m/s</b>` });
    if (modelo === 'ninguno') {
      pasos.push({ t: 'Ecuaciones del movimiento', html: `Eje x (MRU): $x(t) = ${f(vx0)} t$ &nbsp; $v_x = ${f(vx0)} "m/s"$<br>Eje y (MRUA, a = −g): $y(t) = ${f(y0)}${mas(vy0)} t − ${f(g / 2)} t^2$ &nbsp; $v_y(t) = ${f(vy0)} − ${f(g)} t$` });
      if (vy0 > 0) pasos.push({ t: 'Altura máxima', html: `En la cima $v_y = 0 ⇒ t_s = v_0y/g$ = <b>${f(tc)} s</b>.<br>$y_máx = y_0 + v_0y^2/(2g) = ${f(y0)} + ${f(vy0)}^2/(2 · ${f(g)})$ = <b>${f(res.hmax)} m</b>, en x = ${f(res.xc)} m.` });
      else pasos.push({ t: 'Altura máxima', html: `Como $v_0y ≤ 0$ el proyectil no sube: la altura máxima es la inicial, <b>${f(y0)} m</b>.` });
      const ec = `$${f(y0)}${mas(vy0)} t − ${f(g / 2)} t^2 = ${f(yf)}$`;
      pasos.push({ t: 'Tiempo de vuelo', html: `Cae cuando y(t) = ${f(yf)} m: ${ec} ⇒ $t = {v_0y + √(v_0y^2 + 2g(y_0 − y_f))}/g$ = <b>${f(tv)} s</b>${y0 === yf && vy0 > 0 ? ' ($= 2t_s$, la trayectoria es simétrica)' : ''}.` });
      pasos.push({ t: 'Alcance', html: `$x = v_0x t_v = ${f(vx0)} · ${f(tv)}$ = <b>${f(res.alcance)} m</b>${y0 === yf ? `. Al mismo nivel también vale $R = {v_0^2 sen 2α}/g$ = ${f((v0 * v0 * Math.sin(rad(2 * ang))) / g)} m` : ''}.` });
      const op = optimo(p);
      if (op) {
        Object.assign(res, op);
        pasos.push({ t: 'Ángulo de alcance máximo', html: y0 === yf
          ? `Al mismo nivel $R = {v_0^2 sen 2α}/g$ es máximo con $sen 2α = 1 ⇒ α = 45°$: $R_máx = v_0^2/g$ = <b>${f(op.Rmax)} m</b>.`
          : `Con desnivel $h = y_0 − y_f = ${f(y0 - yf)} "m"$ el mejor ángulo ya no es 45°: $tg α = v_0/√(v_0^2 + 2g h)$ ⇒ <b>α = ${f(op.angOpt)}°</b> ⇒ $R_máx = {v_0 √(v_0^2 + 2g h)}/g$ = <b>${f(op.Rmax)} m</b>.` });
      }
      if (p.familia) pasos.push({ t: 'Parábola de seguridad', html: `Con $v_0 = ${f(v0)} "m/s"$ y cualquier ángulo, ningún tiro pasa por encima de $y = y_0 + v_0^2/(2g) − {g x^2}/{2 v_0^2} = ${f(y0 + (v0 * v0) / (2 * g))} − ${f(g / (2 * v0 * v0))} x^2$, la envolvente de todas las trayectorias (a trazos en el dibujo).` });
    } else if (modelo === 'lineal') {
      const { b } = p, vt = g / b;
      pasos.push({ t: 'Ecuaciones con rozamiento lineal', html: `$a = −g ĵ − (b/m) v$, con $b/m = ${f(b)} "s"^−1$. Velocidad límite $v_L = g/(b/m)$ = <b>${f(vt)} m/s</b>.<br>$v_x(t) = v_0x e^{−bt/m}$ &nbsp; $x(t) = {v_0x m}/b (1 − e^{−bt/m})$, que tiende a ${f(vx0 / b)} m<br>$v_y(t) = (v_0y + v_L) e^{−bt/m} − v_L$ &nbsp; $y(t) = y_0 + (v_0y + v_L) m/b (1 − e^{−bt/m}) − v_L t$` });
      pasos.push({ t: 'Altura máxima', html: vy0 > 0 ? `$v_y = 0 ⇒ t_s = m/b ln(1 + v_0y/v_L)$ = <b>${f(tc)} s</b> ⇒ $y_máx$ = <b>${f(res.hmax)} m</b>, en x = ${f(res.xc)} m.` : `Como $v_0y ≤ 0$ no sube: $y_máx$ = <b>${f(y0)} m</b>.` });
      pasos.push({ t: 'Tiempo de vuelo y alcance', html: `$y(t) = ${f(yf)} "m"$ no se puede despejar a mano: resolviendo numéricamente, $t_v$ = <b>${f(tv)} s</b> y el alcance es $x(t_v)$ = <b>${f(res.alcance)} m</b>.` });
    } else {
      const { c } = p;
      pasos.push({ t: 'Ecuaciones con rozamiento cuadrático', html: `$a = −g ĵ − (c/m) |v| v$, con $c/m = ${f(c)} "m"^−1$. Velocidad límite en caída $v_L = √(g/(c/m))$ = <b>${f(Math.sqrt(g / c))} m/s</b>.<br>Las componentes están acopladas y no hay solución cerrada: se integra numéricamente (Runge-Kutta de orden 4, $Δt = ${f(mov.dt)} "s"$).` });
      pasos.push({ t: 'Resultados de la integración', html: `${vy0 > 0 ? `Cima en $t_s$ = <b>${f(tc)} s</b>, $y_máx$ = <b>${f(res.hmax)} m</b> en x = ${f(res.xc)} m. ` : ''}Llega a y = ${f(yf)} m en $t_v$ = <b>${f(tv)} s</b>, con alcance <b>${f(res.alcance)} m</b>.` });
    }
    pasos.push({ t: 'Velocidad al caer', html: `$v_x = ${f(fin.vx)} "m/s"$, $v_y = ${f(fin.vy)} "m/s" ⇒ |v| = √(v_x^2 + v_y^2)$ = <b>${f(res.vf)} m/s</b>, a ${f(Math.abs(res.angf))}° ${res.angf <= 0 ? 'por debajo' : 'por encima'} de la horizontal.` });
    if (modelo !== 'ninguno') {
      const sin = ideal(p);
      if (sin.tv) {
        res.alcanceIdeal = sin.estado(sin.tv).x; res.hmaxIdeal = Math.max(sin.estado(sin.tc).y, y0);
        pasos.push({ t: 'Comparación sin rozamiento', html: `Sin rozamiento llegaría a ${f(res.alcanceIdeal)} m ($y_máx$ = ${f(res.hmaxIdeal)} m): el aire le quita un <b>${f(100 * (1 - res.alcance / res.alcanceIdeal), 2)} %</b> del alcance. Es la línea a trazos del dibujo.` });
      }
    }
    if (p.tq !== null) {
      if (p.tq > tv) pasos.push({ t: `En t = ${f(p.tq)} s`, html: `Para entonces ya ha caído ($t_v$ = ${f(tv)} s).` });
      else {
        const e = estado(p.tq);
        res.enT = e;
        pasos.push({ t: `En t = ${f(p.tq)} s`, html: `Posición (${f(e.x)}, ${f(e.y)}) m · velocidad (${f(e.vx)}, ${f(e.vy)}) m/s, |v| = <b>${f(Math.hypot(e.vx, e.vy))} m/s</b> · aceleración (${f(e.ax)}, ${f(e.ay)}) m/s²${modelo === 'ninguno' ? '' : `, |a| = ${f(Math.hypot(e.ax, e.ay))} m/s²`}.` });
      }
    }
    if (p.xb !== null) res.blanco = blanco(p, mov, pasos);
    return { p, pasos, res };
  }

  // ángulo de alcance máximo sin rozamiento desde y0 hasta yf: tg α = v0 / √(v0² + 2g h)
  function optimo({ v0, g, y0, yf }) {
    const D = v0 * v0 + 2 * g * (y0 - yf);
    if (!(v0 > 0) || D <= 0) return null;
    return { angOpt: gra(Math.atan(v0 / Math.sqrt(D))), Rmax: (v0 * Math.sqrt(D)) / g };
  }

  // ¿pasa por el blanco (xb, yb)? y, sin rozamiento, con qué ángulos se acierta y qué v0 hace falta con el ángulo dado
  function blanco(p, mov, pasos) {
    const { xb, yb, v0, g, y0, vx0, ang } = p, out = {};
    const fin = mov.estado(mov.tv);
    let texto;
    if (vx0 <= 0 || xb > fin.x) texto = `El proyectil cae antes de llegar a x = ${f(xb)} m.`;
    else {
      let t;
      if (p.modelo === 'ninguno') t = xb / vx0;
      else { let lo = 0, hi = mov.tv; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (mov.estado(m).x < xb) lo = m; else hi = m; } t = (lo + hi) / 2; }
      const y = mov.estado(t).y;
      out.y = y; out.t = t; out.dif = y - yb;
      const acierta = Math.abs(out.dif) < 0.005 * Math.max(1, Math.abs(yb), xb / 100);
      texto = `${p.modelo === 'ninguno' ? `$t = x/v_0x = ${f(t)} "s" ⇒ y = y_0 + v_0y t − 1/2 g t^2$` : `En t = ${f(t)} s`} = <b>${f(y)} m</b>: ${acierta ? '<b>da en el blanco</b>.' : `pasa <b>${f(Math.abs(out.dif))} m ${out.dif > 0 ? 'por encima' : 'por debajo'}</b> del blanco.`}`;
    }
    if (p.modelo === 'ninguno') {
      // y = y0 + x tg α − g x² (1 + tg² α) / (2 v0²) ⇒ cuadrática en tg α
      const Y = yb - y0, A = (g * xb * xb) / (2 * v0 * v0), D = xb * xb - 4 * A * (A + Y);
      if (v0 === 0 || D < 0) {
        const vmin = Math.sqrt(g * (Y + Math.hypot(xb, Y)));
        out.vmin = vmin;
        texto += `<br>Con $v_0 = ${f(v0)} "m/s"$ ningún ángulo llega: hace falta al menos $v_0 = √(g(Δy + √(x^2 + Δy^2)))$ = <b>${f(vmin)} m/s</b>.`;
      } else {
        const a1 = gra(Math.atan((xb - Math.sqrt(D)) / (2 * A))), a2 = gra(Math.atan((xb + Math.sqrt(D)) / (2 * A)));
        out.angulos = D === 0 ? [a1] : [a1, a2];
        texto += `<br>Para acertar con $v_0 = ${f(v0)} "m/s"$: $y_b − y_0 = x tg α − {g x^2 (1 + tg^2 α)}/{2 v_0^2} ⇒ ${f(A)} tg^2 α − ${f(xb)} tg α + ${f(A + Y)} = 0$ ⇒ <b>α = ${out.angulos.map((a) => f(a) + '°').join(' o α = ')}</b>${out.angulos.length > 1 ? ' (tiro tenso y tiro por elevación)' : ''}.`;
      }
      // con el ángulo fijo: y_b − y0 = x tg α − g x² / (2 v0² cos² α) ⇒ v0
      const ca = Math.cos(rad(ang)), den = xb * Math.tan(rad(ang)) - Y;
      if (ca > 1e-9 && den > 0) {
        out.v0nec = Math.sqrt((g * xb * xb) / (2 * ca * ca * den));
        texto += `<br>Para acertar con $α = ${f(ang)}°$: $v_0 = √({g x^2}/{2 cos^2 α (x tg α − Δy)})$ = <b>${f(out.v0nec)} m/s</b>.`;
      } else texto += `<br>Con $α = ${f(ang)}°$ no se acierta con ninguna velocidad: el blanco queda por encima de la recta de lanzamiento.`;
    }
    pasos.push({ t: `Blanco en (${f(xb)}, ${f(yb)}) m`, html: texto });
    return out;
  }

  // puntos de la trayectoria para dibujar y para las gráficas
  function trayectoria(sc, N = 400) {
    const p = leer(sc), mov = movimiento(p);
    const T = mov.tv || 0, puntos = [];
    for (let i = 0; i <= N; i++) puntos.push(mov.estado((T * i) / N));
    let ideal_ = null;
    if (p.modelo !== 'ninguno') {
      const s = ideal(p);
      if (s.tv) { ideal_ = []; for (let i = 0; i <= N; i++) ideal_.push(s.estado((s.tv * i) / N)); }
    }
    // familia de tiros con la misma v0 (sin rozamiento) y su envolvente, la parábola de seguridad
    let familia = null, envolvente = null;
    if (p.familia && p.v0 > 0) {
      const op = optimo(p), angs = [15, 30, 45, 60, 75];
      if (op && Math.abs(op.angOpt - 45) > 0.5) angs.push(op.angOpt);
      familia = [];
      for (const a of angs.sort((u, v) => u - v)) {
        const q = { ...p, ang: a, vx0: p.v0 * Math.cos(rad(a)), vy0: p.v0 * Math.sin(rad(a)) }, s = ideal(q);
        if (!s.tv) continue;
        const P = []; for (let i = 0; i <= 120; i++) P.push(s.estado((s.tv * i) / 120));
        familia.push({ ang: a, optimo: op && a === op.angOpt, puntos: P });
      }
      const k = p.g / (2 * p.v0 * p.v0), y = (x) => p.y0 + 1 / (4 * k) - k * x * x, xf = Math.sqrt(Math.max(0, (p.y0 + 1 / (4 * k) - p.yf) / k));
      envolvente = []; for (let i = 0; i <= 120; i++) { const x = (xf * i) / 120; envolvente.push({ x, y: y(x) }); }
    }
    return { p, puntos, ideal: ideal_, tv: T, tc: mov.tc, estado: mov.estado, familia, envolvente };
  }

  /* =================== Movimiento rectilíneo =================== */
  // escena: { x0, v0, a, tq, xq, x0b, v0b, ab } (los tres últimos, el segundo móvil B, opcionales)
  function rectilineo(sc) {
    const x0 = n(sc, 'x0', 'la posición inicial'), v0 = n(sc, 'v0', 'la velocidad inicial'), a = n(sc, 'a', 'la aceleración');
    const tq = n(sc, 'tq', 'el instante', { min: 0, opcional: true }), xq = n(sc, 'xq', 'la posición buscada', { opcional: true });
    const x = (t) => x0 + v0 * t + 0.5 * a * t * t, v = (t) => v0 + a * t;
    const pasos = [], res = { tipo: a === 0 ? 'MRU' : 'MRUA' };
    pasos.push({ t: a === 0 ? 'Movimiento rectilíneo uniforme' : 'Movimiento rectilíneo uniformemente acelerado', html: a === 0
      ? `$x(t) = x_0 + v t = ${f(x0)}${mas(v0)} t$ &nbsp; v = ${f(v0)} m/s constante`
      : `$x(t) = x_0 + v_0 t + 1/2 a t^2 = ${f(x0)}${mas(v0)} t${mas(a / 2)} t^2$<br>$v(t) = v_0 + a t = ${f(v0)}${mas(a)} t$ &nbsp; a = ${f(a)} m/s²` });
    // ¿se para y da la vuelta?
    if (a !== 0 && v0 * a < 0) {
      res.tParada = -v0 / a; res.xParada = x(res.tParada);
      pasos.push({ t: 'Se para', html: `$v(t) = 0 ⇒ t = −v_0/a$ = <b>${f(res.tParada)} s</b>, en x = <b>${f(res.xParada)} m</b> (recorre ${f(Math.abs(res.xParada - x0))} m frenando: $v_0^2 = 2|a| d$). Después vuelve hacia atrás.` });
    }
    if (tq !== null) {
      res.xEnT = x(tq); res.vEnT = v(tq);
      pasos.push({ t: `En t = ${f(tq)} s`, html: `$x = ${f(x0)}${mas(v0)} · ${f(tq)}${a ? `${mas(a / 2)} · ${f(tq)}^2` : ''}$ = <b>${f(res.xEnT)} m</b> &nbsp; v = <b>${f(res.vEnT)} m/s</b>` });
    }
    if (xq !== null) {
      let ts;
      if (a === 0) ts = v0 === 0 ? [] : [(xq - x0) / v0].filter((t) => t >= 0);
      else {
        const D = v0 * v0 - 2 * a * (x0 - xq);
        ts = D < 0 ? [] : [...new Set([(-v0 - Math.sqrt(D)) / a, (-v0 + Math.sqrt(D)) / a])].filter((t) => t >= -1e-12).map((t) => Math.max(0, t)).sort((p, q) => p - q);
      }
      res.tEnX = ts;
      const ec = a === 0 ? `$${f(x0)}${mas(v0)} t = ${f(xq)}$` : `$${f(a / 2)} t^2${mas(v0)} t${mas(x0 - xq)} = 0$`;
      pasos.push({ t: `¿Cuándo pasa por x = ${f(xq)} m?`, html: `${ec} ⇒ ${ts.length ? ts.map((t) => `<b>t = ${f(t)} s</b> (v = ${f(v(t))} m/s)`).join(' y ') : '<b>nunca</b> (con t ≥ 0)'}.` });
    }
    // segundo móvil B y sus encuentros con A: x_A(t) = x_B(t)
    let b = null, xB = null, vB = null;
    if (!vacio(sc.x0b) || !vacio(sc.v0b) || !vacio(sc.ab)) {
      b = { x0: vacio(sc.x0b) ? 0 : n(sc, 'x0b', 'la posición inicial de B'), v0: vacio(sc.v0b) ? 0 : n(sc, 'v0b', 'la velocidad de B'), a: vacio(sc.ab) ? 0 : n(sc, 'ab', 'la aceleración de B') };
      xB = (t) => b.x0 + b.v0 * t + 0.5 * b.a * t * t; vB = (t) => b.v0 + b.a * t;
      pasos.push({ t: 'Segundo móvil B', html: `$x_B(t) = ${f(b.x0)}${mas(b.v0)} t${b.a ? `${mas(b.a / 2)} t^2` : ''}$ &nbsp; $v_B(t) = ${f(b.v0)}${b.a ? `${mas(b.a)} t` : ''}$` });
      // (x0 − x0b) + (v0 − v0b) t + ½ (a − ab) t² = 0
      const c0 = x0 - b.x0, c1 = v0 - b.v0, c2 = (a - b.a) / 2;
      let ts;
      if (Math.abs(c2) < 1e-12) ts = Math.abs(c1) < 1e-12 ? [] : [-c0 / c1];
      else { const D = c1 * c1 - 4 * c2 * c0; ts = D < 0 ? [] : [...new Set([(-c1 - Math.sqrt(D)) / (2 * c2), (-c1 + Math.sqrt(D)) / (2 * c2)])]; }
      ts = ts.filter((t) => t > 1e-9).sort((u, w) => u - w);
      res.encuentros = ts.map((t) => ({ t, x: x(t) }));
      const ec = Math.abs(c2) < 1e-12 ? `$${f(c1)} t${mas(c0)} = 0$` : `$${f(c2)} t^2${mas(c1)} t${mas(c0)} = 0$`;
      pasos.push({ t: 'Encuentro', html: `Se encuentran cuando $x_A(t) = x_B(t)$: ${ec} ⇒ ${ts.length ? res.encuentros.map((e) => `<b>t = ${f(e.t)} s</b>, en <b>x = ${f(e.x)} m</b>`).join(' y ') : `<b>nunca</b> (con t > 0)${Math.abs(c0) < 1e-12 ? ', solo salen juntos' : ''}`}.` });
    }
    // duración de la gráfica
    const marcas = [tq, ...(res.tEnX || []), ...(res.encuentros || []).map((e) => e.t), res.tParada !== undefined ? 2 * res.tParada : null].filter((t) => t !== null && t > 0);
    const T = marcas.length ? Math.max(...marcas) * 1.15 : 10;
    return { p: { x0, v0, a, tq, xq }, b, pasos, res, x, v, xB, vB, T };
  }

  /* =================== Movimiento circular =================== */
  // escena: { R, dato: 'v'|'w'|'T'|'rpm', val, alfa, tq, nv }
  const DATOS_C = { v: 'la velocidad lineal', w: 'la velocidad angular', T: 'el periodo', rpm: 'las revoluciones por minuto' };
  function circular(sc) {
    const R = n(sc, 'R', 'el radio', { min: 0, estricto: true }), dato = DATOS_C[sc.dato] ? sc.dato : 'w';
    const val = n(sc, 'val', DATOS_C[dato], dato === 'T' ? { min: 0, estricto: true } : {});
    const al = vacio(sc.alfa) ? 0 : n(sc, 'alfa', 'la aceleración angular');
    const tq = n(sc, 'tq', 'el instante', { min: 0, opcional: true }), nv = n(sc, 'nv', 'el número de vueltas', { min: 0, estricto: true, opcional: true });
    const w0 = dato === 'v' ? val / R : dato === 'T' ? (2 * Math.PI) / val : dato === 'rpm' ? (2 * Math.PI * val) / 60 : val;
    if (w0 === 0 && al === 0) throw new Error('Con velocidad y aceleración angular nulas no se mueve');
    const w = (t) => w0 + al * t, th = (t) => w0 * t + 0.5 * al * t * t;
    const pasos = [], res = { tipo: al === 0 ? 'MCU' : 'MCUA', w0, v0: w0 * R };
    const deDato = { v: `$ω = v/R = ${f(val)}/${f(R)}$`, w: '$ω$', T: `$ω = 2π/T = 2π/${f(val)}$`, rpm: `$ω = 2π n/60 = 2π · ${f(val)}/60$` }[dato];
    pasos.push({ t: 'Velocidad angular', html: `${deDato} = <b>${f(w0)} rad/s</b> &nbsp; $v = ω R = ${f(w0)} · ${f(R)}$ = <b>${f(w0 * R)} m/s</b>` });
    if (al === 0) {
      Object.assign(res, { periodo: (2 * Math.PI) / Math.abs(w0), frec: Math.abs(w0) / (2 * Math.PI), ac: w0 * w0 * R });
      pasos.push({ t: 'Periodo y frecuencia', html: `$T = 2π/ω$ = <b>${f(res.periodo)} s</b> &nbsp; $f = 1/T$ = <b>${f(res.frec)} Hz</b> (${f(60 * res.frec)} rpm)` });
      pasos.push({ t: 'Aceleración centrípeta', html: `En el MCU solo hay aceleración normal, hacia el centro: $a_c = ω^2 R = v^2/R$ = <b>${f(res.ac)} m/s²</b>.` });
    } else {
      res.at = al * R; res.an0 = w0 * w0 * R;
      pasos.push({ t: 'Ecuaciones del MCUA', html: `$ω(t) = ω_0 + α t = ${f(w0)}${mas(al)} t$ &nbsp; $θ(t) = ω_0 t + 1/2 α t^2 = ${f(w0)} t${mas(al / 2)} t^2$<br>Aceleración tangencial constante $a_t = α R = ${f(al)} · ${f(R)}$ = <b>${f(res.at)} m/s²</b>; la normal $a_n = ω^2 R$ cambia (al principio ${f(res.an0)} m/s²).` });
      if (w0 * al < 0) {
        res.tParada = -w0 / al; res.thParada = Math.abs(th(res.tParada)); res.vueltasParada = res.thParada / (2 * Math.PI);
        pasos.push({ t: 'Se para', html: `$ω = 0 ⇒ t = −ω_0/α$ = <b>${f(res.tParada)} s</b>, tras girar $θ = ω_0^2/(2|α|)$ = ${f(res.thParada)} rad = <b>${f(res.vueltasParada)} vueltas</b>.` });
      }
    }
    if (nv !== null) {
      const ang = 2 * Math.PI * nv;
      let t = null;
      if (al === 0) t = ang / Math.abs(w0);
      else { const D = w0 * w0 + 2 * Math.sign(w0 || al) * al * ang; if (D >= 0) { const wf = Math.sqrt(D); t = (wf - Math.abs(w0)) / (Math.sign(w0 || al) * al); } }
      res.tVueltas = t !== null && t >= 0 ? t : null;
      pasos.push({ t: `¿Cuándo da ${f(nv)} vueltas?`, html: res.tVueltas === null ? `<b>Nunca</b>: se para antes (${f(res.vueltasParada)} vueltas).`
        : `$θ = 2π · ${f(nv)} = ${f(ang)} "rad"$ ⇒ ${al === 0 ? `$t = θ/ω$` : `$${f(Math.abs(al) / 2)} t^2${mas(Math.abs(w0) * Math.sign(al * (w0 || al)))} t − ${f(ang)} = 0$ ⇒`} <b>t = ${f(res.tVueltas)} s</b>${al ? `, con ω = ${f(w(res.tVueltas))} rad/s` : ''}.` });
    }
    if (tq !== null) {
      const wt = w(tq), an = wt * wt * R, at = al * R;
      Object.assign(res, { wEnT: wt, vEnT: wt * R, thEnT: th(tq), anEnT: an, aEnT: Math.hypot(an, at) });
      pasos.push({ t: `En t = ${f(tq)} s`, html: `$ω = ${f(wt)} "rad/s"$, $v = ${f(wt * R)} "m/s"$, $θ = ${f(res.thEnT)} "rad"$ (${f(Math.abs(res.thEnT) / (2 * Math.PI))} vueltas)<br>$a_n = ω^2 R = ${f(an)} "m/s²"$${al ? `, $a_t = ${f(at)} "m/s²" ⇒ |a| = √(a_n^2 + a_t^2)$` : ' ⇒ |a|'} = <b>${f(res.aEnT)} m/s²</b>` });
    }
    const marcas = [tq, res.tVueltas, res.tParada].filter((t) => t !== null && t !== undefined && t > 0);
    const T = marcas.length ? Math.max(...marcas) * (res.tParada && Math.max(...marcas) === res.tParada ? 1 : 1.1) : al === 0 ? 2 * res.periodo : 4;
    return { p: { R, w0, al, tq, nv }, pasos, res, w, th, T };
  }

  /* =================== Plano inclinado y rebotes =================== */
  // caso 'plano': sc { v0, ang (° sobre la horizontal), beta (° del plano: + sube, − baja), g }; se lanza desde el origen, que está en el plano.
  // caso 'rebote': sc { h (altura inicial), vy0 (vertical, + arriba), vx, e (0 ≤ e < 1), g, nb (rebote pedido, opcional) }; el suelo es liso (vx no cambia).
  function plano(sc) {
    const g = n(sc, 'g', 'la gravedad', { min: 0, estricto: true }), pasos = [], res = {};
    if (sc.caso === 'rebote') return rebotes(sc, g, pasos, res);
    const v0 = n(sc, 'v0', 'la velocidad inicial', { min: 0, estricto: true }), ang = n(sc, 'ang', 'el ángulo'), beta = n(sc, 'beta', 'la inclinación del plano');
    if (Math.abs(beta) >= 85) throw new Error('La inclinación del plano debe estar entre −85° y 85°');
    if (ang <= -90 || ang >= 90) throw new Error('El ángulo debe estar entre −90° y 90°');
    const th = ang - beta, B = rad(beta), T = rad(th);
    if (th <= 1e-9) throw new Error('El lanzamiento apunta hacia dentro del plano o a lo largo de él: el ángulo respecto al plano (α − β) debe ser mayor que 0°');
    const cb = Math.cos(B), sb = Math.sin(B), vxi = v0 * Math.cos(T), vzi = v0 * Math.sin(T);
    const tv = (2 * vzi) / (g * cb), R = vxi * tv - 0.5 * g * sb * tv * tv, hz = (vzi * vzi) / (2 * g * cb);
    const vx = v0 * Math.cos(rad(ang)), vy0 = v0 * Math.sin(rad(ang));
    const fin = { vx, vy: vy0 - g * tv }, vf = Math.hypot(fin.vx, fin.vy);
    const angOpt = 45 + beta / 2, Rmax = (v0 * v0) / (g * (1 + sb));
    Object.assign(res, { tv, R, hz, x: R * cb, y: R * sb, vf, angf: gra(Math.atan2(fin.vy, fin.vx)), angOpt, Rmax, th, vxi, vzi });
    pasos.push({ t: 'Ejes del plano', html: `Se toma ξ a lo largo del plano (inclinado ${f(beta)}°) y ζ perpendicular a él. El ángulo respecto al plano es $θ = α − β = ${f(ang)}° − ${f(beta)}° = ${f(th)}°$, y $v_ξ = v_0 cos θ = ${f(vxi)} "m/s"$, $v_ζ = v_0 sen θ = ${f(vzi)} "m/s"$.` });
    pasos.push({ t: 'Aceleraciones en esos ejes', html: `El peso se descompone en $a_ξ = −g sen β = ${f(-g * sb)} "m/s"^2$ (a lo largo del plano) y $a_ζ = −g cos β = ${f(-g * cb)} "m/s"^2$ (perpendicular).` });
    pasos.push({ t: 'Tiempo de vuelo', html: `Vuelve al plano cuando $ζ = 0$: $v_ζ t − 1/2 g cos β · t^2 = 0 ⇒ t_v = {2 v_ζ}/{g cos β}$ = <b>${f(tv)} s</b>.` });
    pasos.push({ t: 'Alcance sobre el plano', html: `$R = v_ξ t_v − 1/2 g sen β · t_v^2 = {2 v_0^2 sen(α − β) cos α}/{g cos^2 β}$ = <b>${f(R)} m</b> medidos a lo largo del plano; en coordenadas, $x = R cos β = ${f(res.x)} "m"$ e $y = R sen β = ${f(res.y)} "m"$.` });
    pasos.push({ t: 'Altura máxima sobre el plano', html: `Es la distancia perpendicular máxima: $ζ_máx = v_ζ^2/(2 g cos β)$ = <b>${f(hz)} m</b>.` });
    pasos.push({ t: 'Velocidad al caer', html: `En horizontal $v_x = v_0 cos α = ${f(fin.vx)} "m/s"$ y en vertical $v_y = v_0 sen α − g t_v = ${f(fin.vy)} "m/s"$: $|v|$ = <b>${f(vf)} m/s</b>.` });
    pasos.push({ t: 'Ángulo de alcance máximo sobre el plano', html: `Para $v_0$ dada, $R$ es máximo con $α = 45° + β/2$ = <b>${f(angOpt)}°</b>, y entonces $R_máx = v_0^2/{g (1 + sen β)}$ = <b>${f(Rmax)} m</b>.` });
    const estado = (t) => ({ t, x: vx * t, y: vy0 * t - 0.5 * g * t * t, vx, vy: vy0 - g * t });
    return { caso: 'plano', p: { v0, ang, beta, g }, pasos, res, T: tv, estado, plano: { beta } };
  }
  function rebotes(sc, g, pasos, res) {
    const h = n(sc, 'h', 'la altura inicial', { min: 0, estricto: true }), vy0 = n(sc, 'vy0', 'la velocidad vertical inicial'), vx = n(sc, 'vx', 'la velocidad horizontal'), e = n(sc, 'e', 'el coeficiente de restitución e', { min: 0 });
    if (e >= 1) throw new Error('El coeficiente de restitución debe ser menor que 1 (con e = 1 rebotaría para siempre)');
    const nbv = n(sc, 'nb', 'el número de rebote', { min: 1, opcional: true });
    if (nbv !== null && (nbv !== Math.floor(nbv) || nbv > 1000)) throw new Error('El número de rebote debe ser un entero entre 1 y 1000');
    const v1 = Math.sqrt(vy0 * vy0 + 2 * g * h), t0 = (vy0 + v1) / g;
    // tras el rebote k (k ≥ 1) sube con e^k v1: altura e^{2k} v1²/(2g) y vuelo de 2 e^k v1/g hasta el siguiente
    const hk = (k) => (e ** (2 * k) * v1 * v1) / (2 * g), tk = (k) => t0 + (2 * v1 * (e - e ** (k + 1))) / (g * (1 - e)) || t0;
    const tTotal = t0 + (2 * v1 * e) / (g * (1 - e)), xTotal = vx * tTotal, hmax0 = Math.max(h, h + (vy0 > 0 ? (vy0 * vy0) / (2 * g) : 0));
    Object.assign(res, { v1, t0, tTotal, xTotal, e, hmax0, perdida: 1 - e * e });
    pasos.push({ t: 'Primer impacto', html: `Llega al suelo con $v_1 = √(v_{0y}^2 + 2 g h) = √(${f(vy0)}^2 + 2 · ${f(g)} · ${f(h)})$ = <b>${f(v1)} m/s</b>, en $t_0 = (v_{0y} + v_1)/g$ = <b>${f(t0)} s</b>, a $x = ${f(vx * t0)} "m"$.` });
    pasos.push({ t: 'Cada rebote', html: `El suelo liso no cambia $v_x = ${f(vx)} "m/s"$ y multiplica la velocidad vertical por $e = ${f(e)}$: tras el rebote $k$ sale con $v_k = e^k v_1$. Cada rebote conserva la fracción $e^2 = ${f(e * e)}$ de la energía y se pierde el <b>${f((1 - e * e) * 100)} %</b>.` });
    const alt = []; for (let k = 1; k <= 5 && hk(k) > 1e-4; k++) alt.push(`$h_${k} = e^{${2 * k}} v_1^2/(2g) = ${f(hk(k))} "m"$`);
    res.alturas = alt.length;
    pasos.push({ t: 'Alturas que alcanza', html: alt.length ? alt.join(', ') + ' (cada una es $e^2$ veces la anterior).' : 'Tras el primer impacto el rebote es tan bajo que casi no se ve.' });
    if (nbv !== null) {
      const hn = hk(nbv), tn = tk(nbv - 1), xn = vx * tn; Object.assign(res, { nb: nbv, hn, tn, xn });
      pasos.push({ t: `Impacto y rebote número ${f(nbv)}`, html: `El impacto número $n = ${f(nbv)}$ (el primero es el de la caída) ocurre en $t = t_0 + {2 v_1 (e − e^n)}/{g (1 − e)}$ = <b>${f(tn)} s</b>, a $x = ${f(xn)} "m"$ del lanzamiento; el rebote que le sigue sube hasta $h_n = e^{2n} v_1^2/(2g)$ = <b>${f(hn)} m</b>.` });
    }
    pasos.push({ t: 'Tiempo y distancia hasta que se queda quieta', html: e > 0 ? `La suma de los vuelos es una serie geométrica: $t_{tot} = t_0 + {2 v_1 e}/{g (1 − e)}$ = <b>${f(tTotal)} s</b> (tiempo finito aunque haya infinitos rebotes) y recorre en horizontal $x = v_x t_{tot}$ = <b>${f(xTotal)} m</b>.` : `Con e = 0 no rebota: queda en el suelo tras $t_0$ = <b>${f(t0)} s</b>.` });
    const est = (t) => {
      if (t <= t0) return { t, x: vx * t, y: Math.max(0, h + vy0 * t - 0.5 * g * t * t), vx, vy: vy0 - g * t };
      if (t >= tTotal - 1e-12 || e === 0) return { t, x: vx * tTotal, y: 0, vx: 0, vy: 0 };
      // índice del rebote activo: t_k ≤ t < t_{k+1}
      // rebote activo k: el menor k ≥ 1 con t < t_k (t_k = tiempo del impacto k + 1); empieza en t_{k−1}
      const D = ((t - t0) * g * (1 - e)) / (2 * v1);
      let k = Math.max(1, Math.floor(Math.log(Math.max(1e-300, e - D)) / Math.log(e) - 1) + 1);
      while (k > 1 && tk(k - 1) > t) k--; while (tk(k) <= t && k < 5000) k++;
      const tau = t - tk(k - 1), vk = e ** k * v1;
      return { t, x: vx * t, y: Math.max(0, vk * tau - 0.5 * g * tau * tau), vx, vy: vk - g * tau };
    };
    return { caso: 'rebote', p: { h, vy0, vx, e, g }, pasos, res, T: tTotal, estado: est };
  }

  const ejemplos = [
    { clave: 'clasico', nombre: 'Tiro a 45° desde el suelo', sc: { v0: 20, ang: 45, y0: 0, yf: 0, g: 9.81, modelo: 'ninguno' } },
    { clave: 'horizontal', nombre: 'Lanzamiento horizontal desde un edificio', sc: { v0: 15, ang: 0, y0: 20, yf: 0, g: 9.81, modelo: 'ninguno' } },
    { clave: 'acantilado', nombre: 'Hacia arriba desde un acantilado', sc: { v0: 25, ang: 30, y0: 10, yf: 0, g: 9.81, modelo: 'ninguno', tq: 1.5 } },
    { clave: 'plataforma', nombre: 'Cae en una plataforma más alta', sc: { v0: 18, ang: 60, y0: 0, yf: 5, g: 9.81, modelo: 'ninguno' } },
    { clave: 'blanco', nombre: 'Blanco: ¿con qué ángulo se acierta?', sc: { v0: 30, ang: 40, y0: 0, yf: 0, g: 9.81, modelo: 'ninguno', xb: 60, yb: 5 } },
    { clave: 'caida-libre', nombre: 'Caída libre', sc: { v0: 0, ang: 0, y0: 45, yf: 0, g: 9.81, modelo: 'ninguno' } },
    { clave: 'lineal', nombre: 'Con rozamiento lineal', sc: { v0: 30, ang: 45, y0: 0, yf: 0, g: 9.81, modelo: 'lineal', b: 0.2 } },
    { clave: 'beisbol', nombre: 'Pelota de béisbol (rozamiento cuadrático)', sc: { v0: 40, ang: 35, y0: 1, yf: 0, g: 9.81, modelo: 'cuadratico', c: 0.0052 } },
  ];
  const ejemplosRecta = [
    { clave: 'frenada', nombre: 'Frenada hasta pararse', sc: { x0: 0, v0: 25, a: -5 } },
    { clave: 'arranque', nombre: 'Arranque: ¿cuándo llega a 100 m?', sc: { x0: 0, v0: 0, a: 2, xq: 100 } },
    { clave: 'mru', nombre: 'Velocidad constante', sc: { x0: 10, v0: 12, a: 0, tq: 5 } },
    { clave: 'vertical', nombre: 'Lanzamiento vertical hacia arriba', sc: { x0: 0, v0: 20, a: -9.81, xq: 0 } },
    { clave: 'persecucion', nombre: 'Persecución: arranca cuando pasa el otro', sc: { x0: 0, v0: 20, a: 0, x0b: 0, v0b: 0, ab: 3 } },
    { clave: 'cruce', nombre: 'Dos trenes de frente: ¿dónde se cruzan?', sc: { x0: 0, v0: 20, a: 0, x0b: 1000, v0b: -30, ab: 0 } },
  ];
  const ejemplosCirculo = [
    { clave: 'tiovivo', nombre: 'Tiovivo: una vuelta cada 8 s', sc: { R: 4, dato: 'T', val: 8 } },
    { clave: 'centrifugadora', nombre: 'Centrifugadora a 1200 rpm', sc: { R: 0.25, dato: 'rpm', val: 1200 } },
    { clave: 'curva', nombre: 'Coche en una curva a 72 km/h', sc: { R: 50, dato: 'v', val: 20, tq: 1 } },
    { clave: 'frena', nombre: 'Rueda que frena hasta pararse', sc: { R: 0.3, dato: 'w', val: 30, alfa: -2, tq: 5 } },
    { clave: 'arranca', nombre: 'Arranca desde el reposo: ¿cuándo da 10 vueltas?', sc: { R: 0.15, dato: 'w', val: 0, alfa: 4, nv: 10 } },
  ];

  const ejemplosPlano = [
    { clave: 'plano-sube', nombre: 'Lanzamiento sobre un plano que sube 20°', sc: { caso: 'plano', v0: 20, ang: 50, beta: 20, g: 9.81 } },
    { clave: 'plano-baja', nombre: 'Lanzamiento sobre un plano que baja 30°', sc: { caso: 'plano', v0: 15, ang: 10, beta: -30, g: 9.81 } },
    { clave: 'plano-optimo', nombre: 'Ángulo de máximo alcance sobre un plano de 30°', sc: { caso: 'plano', v0: 20, ang: 60, beta: 30, g: 9.81 } },
    { clave: 'rebote-pelota', nombre: 'Pelota que cae de 2 m con e = 0,8', sc: { caso: 'rebote', h: 2, vy0: 0, vx: 1.5, e: 0.8, g: 9.81, nb: 3 } },
    { clave: 'rebote-lanzada', nombre: 'Pelota lanzada hacia arriba desde 1 m con e = 0,6', sc: { caso: 'rebote', h: 1, vy0: 4, vx: 2, e: 0.6, g: 9.81, nb: 2 } },
  ];

  return { leer, resolver, trayectoria, rectilineo, circular, plano, ejemplosPlano, ejemplos, ejemplosRecta, ejemplosCirculo, f };
})();
if (typeof module !== 'undefined') module.exports = Cinematica;
