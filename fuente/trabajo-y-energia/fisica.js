/* =====================================================================
   Trabajo y energía (sin DOM). Cinco modos (sc.modo):
   - rampa: un bloque que baja por una rampa, recorre un tramo horizontal y
     comprime un muelle, con rozamiento en cada tramo, y los problemas al
     revés (altura mínima, μ para que se pare, k para una compresión dada).
   - rizo: bola o carrito que baja y entra en un rizo (loop) sin rozamiento.
   - pendulo: péndulo simple, velocidad y tensión en cada ángulo.
   - montana: montaña rusa sin rozamiento por varios puntos de altura dada.
   - fuerza: trabajo de una fuerza variable con la gráfica F(x) y potencia.
   - potencial: curva de energía potencial U(x) (muelle, doble pozo, Lennard-Jones), energía total,
     puntos de retorno, regiones permitidas, equilibrios y periodo.
   El rizo admite rozamiento μ en toda la pista (sc.mu: solución cerrada de v² en el rizo y «cuántas
   vueltas daría en un anillo cerrado») y el péndulo una fuerza de rozamiento constante F_r (sc.Fr: cuántas
   vueltas completas da). Sin ellos (vacíos o 0) todo sale como antes.
   Resultados analíticos con el desarrollo paso a paso y una simulación en el
   tiempo para la animación y las barras de energía. Unidades del SI.
   ===================================================================== */
const Energia = (() => {
  const rad = (g) => (g * Math.PI) / 180;
  const f = (x, d = 3) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e5 || a < 1e-3 ? x.toExponential(2).replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d + 1));
    return s.replace('.', ',').replace('-', '−');
  };

  // escena: { m, g, h, ang, mu1, d, mu2, k, v0 }
  function leer(sc) {
    const n = (k, nom, min = 0, estricto = false) => {
      const v = +String(sc[k]).replace(',', '.');
      if (!isFinite(v) || (estricto ? v <= min : v < min)) throw new Error(`${nom} debe ser ${estricto ? 'mayor que' : 'al menos'} ${min}`);
      return v;
    };
    const o = { m: n('m', 'La masa', 0, true), g: n('g', 'La gravedad', 0, true), h: n('h', 'La altura'), ang: n('ang', 'El ángulo', 0, true),
      mu1: n('mu1', 'El rozamiento de la rampa'), d: n('d', 'La longitud del tramo horizontal'), mu2: n('mu2', 'El rozamiento del tramo horizontal'), k: n('k', 'La constante del muelle'), v0: n('v0', 'La velocidad inicial') };
    if (o.ang >= 90) throw new Error('El ángulo debe ser menor que 90°');
    o.L = o.h / Math.sin(rad(o.ang));
    return o;
  }

  /* ---------- Solución analítica con el desarrollo ---------- */
  function rampaDirecta(sc) {
    const p = leer(sc), { m, g, h, ang, mu1, d, mu2, k, v0, L } = p;
    const pasos = [], res = {};
    const Ei = 0.5 * m * v0 * v0 + m * g * h;
    pasos.push({ t: 'Energía inicial', html: `$E_0 = 1/2 m v_0^2 + m g h = 1/2 · ${f(m)} · ${f(v0)}^2 + ${f(m)} · ${f(g)} · ${f(h)}$ = <b>${f(Ei)} J</b>` });
    // ¿arranca? En reposo en la rampa solo baja si tan θ > μ
    const tan = Math.tan(rad(ang));
    if (v0 === 0 && h > 0 && mu1 >= tan) {
      pasos.push({ t: 'Rampa', html: `En reposo el bloque no se mueve: $μ_1 = ${f(mu1)} ≥ tg θ = ${f(tan)}$ (el rozamiento estático puede sujetarlo).` });
      return { p, pasos, res: { quieto: true }, Ei };
    }
    // rampa: W_roz = −μ m g cos θ · L
    const Wr1 = -mu1 * m * g * Math.cos(rad(ang)) * L;
    let vb2 = v0 * v0 + 2 * g * h + (2 * Wr1) / m;
    if (h > 0) pasos.push({ t: 'Bajada por la rampa', html: `Longitud $L = h/{sen θ} = ${f(L)} "m"$. Trabajo del rozamiento $W_r1 = −μ_1 m g cos θ · L$ = <b>${f(Wr1)} J</b>.<br>$1/2 m v_B^2 = E_0 + W_r1 ⇒ v_B = √(v_0^2 + 2 g h − {2 μ_1 g h}/{tg θ})$ = <b>${vb2 > 0 ? f(Math.sqrt(vb2)) : '0'} m/s</b>` });
    if (vb2 <= 0) {
      // se para en la rampa (solo si sube con v0... aquí baja, así que v² < 0 significa que frena antes de llegar)
      const s = (v0 * v0) / (2 * g * (mu1 * Math.cos(rad(ang)) - Math.sin(rad(ang))));
      pasos.push({ t: 'Se para en la rampa', html: `El rozamiento frena el bloque tras recorrer $s = v_0^2/(2 g (μ_1 cos θ − sen θ))$ = <b>${f(s)} m</b>.` });
      res.paraRampa = s;
      return { p, pasos, res, Ei };
    }
    res.vB = Math.sqrt(vb2);
    // tramo horizontal
    const Wr2 = -mu2 * m * g * d;
    const vc2 = vb2 + (2 * Wr2) / m;
    if (vc2 <= 0) {
      const s = vb2 / (2 * mu2 * g);
      pasos.push({ t: 'Tramo horizontal', html: `El rozamiento lo frena antes del muelle: $1/2 m v_B^2 = μ_2 m g s ⇒ s = v_B^2/(2 μ_2 g)$ = <b>${f(s)} m</b> (de ${f(d)} m).` });
      res.paraLlano = s;
      res.calor = Ei;
      pasos.push({ t: 'Balance', html: `Toda la energía inicial se disipa por rozamiento: Q = ${f(Ei)} J.` });
      return { p, pasos, res, Ei };
    }
    res.vC = Math.sqrt(vc2);
    pasos.push({ t: 'Tramo horizontal', html: `$W_r2 = −μ_2 m g d$ = <b>${f(Wr2)} J</b> ⇒ $v_C = √(v_B^2 − 2 μ_2 g d)$ = <b>${f(res.vC)} m/s</b> al llegar al muelle.` });
    if (k > 0) {
      // compresión máxima con rozamiento μ₂ bajo el muelle: ½ k x² + μ₂ m g x = ½ m v_C²
      const a = 0.5 * k, b = mu2 * m * g, c = -0.5 * m * vc2;
      const x = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
      res.x = x;
      res.Fmax = k * x;
      pasos.push({ t: 'Compresión del muelle', html: `$1/2 k x^2 + μ_2 m g x = 1/2 m v_C^2 ⇒ ${f(a)} x^2 + ${f(b)} x − ${f(-c)} = 0$ ⇒ <b>x = ${f(x)} m</b>. Fuerza máxima del muelle $k x$ = <b>${f(res.Fmax)} N</b>, energía elástica $1/2 k x^2$ = <b>${f(0.5 * k * x * x)} J</b>.` });
      // ¿vuelve? el muelle lo empuja si k x > μ m g
      res.vuelve = k * x > mu2 * m * g;
      pasos.push({ t: 'Después', html: res.vuelve ? `Como $k x = ${f(k * x)} "N" > μ_2 m g = ${f(mu2 * m * g)} "N"$, el muelle lo devuelve hacia la rampa. La animación sigue el movimiento completo.` : `Como $k x ≤ μ_2 m g$, el rozamiento estático lo mantiene comprimido: se queda ahí.` });
    } else pasos.push({ t: 'Sin muelle', html: `Sigue con $v_C$ = ${f(res.vC)} m/s al final del tramo.` });
    return { p, pasos, res, Ei };
  }

  /* ---------- Simulación en el tiempo ---------- */
  // coordenada s a lo largo del recorrido: 0 en lo alto de la rampa, L al pie, L + d en el muelle.
  // RK4 con el sentido del rozamiento fijo en cada paso; los pasos se recortan para caer justo en
  // los cambios de tramo (pie de la rampa y muelle), así la energía se conserva salvo el calor.
  function simular(sc, tmax = 30, dt = 1 / 600) {
    const p = leer(sc), { m, g, ang, mu1, d, mu2, k, v0, L } = p;
    const th = rad(ang), sin = Math.sin(th), cos = Math.cos(th);
    const bordes = [L, L + d];
    const tramo = (s, sv) => s < L || (s === L && sv < 0); // en la rampa
    const Fap = (s, enRampa) => (enRampa ? m * g * sin : 0) - (s > L + d ? k * (s - L - d) : 0);
    const roz = (enRampa) => (enRampa ? mu1 * m * g * cos : mu2 * m * g);
    let s = 0, v = v0, Q = 0, t = 0;
    const out = [];
    const estado = () => {
      const x = Math.max(0, s - L - d), y = s < L ? (L - s) * sin : 0;
      return { t, s, v, K: 0.5 * m * v * v, Ug: m * g * y, Ue: 0.5 * k * x * x, Q, y, x };
    };
    // un paso RK4 de duración h con el rozamiento en sentido −dir y el tramo fijo
    const paso = (h, dir, enRampa) => {
      const fr = roz(enRampa) * dir;
      const a = (x) => (Fap(x, enRampa) - fr) / m;
      const k1v = a(s), k1s = v;
      const k2v = a(s + (h / 2) * k1s), k2s = v + (h / 2) * k1v;
      const k3v = a(s + (h / 2) * k2s), k3s = v + (h / 2) * k2v;
      const k4v = a(s + h * k3s), k4s = v + h * k3v;
      return { s: s + (h / 6) * (k1s + 2 * k2s + 2 * k3s + k4s), v: v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v) };
    };
    out.push(estado());
    let quieto = 0, siguiente = 1 / 60;
    while (t < tmax) {
      let dir = Math.sign(v);
      const enRampa = tramo(s, dir || Math.sign(Fap(s, s < L)));
      if (dir === 0) {
        // en reposo: el rozamiento estático lo sujeta si puede
        const F = Fap(s, enRampa);
        if (Math.abs(F) <= roz(enRampa) + 1e-9) { quieto += dt; t += dt; if (quieto > 0.5) break; if (t >= siguiente) { out.push(estado()); siguiente += 1 / 60; } continue; }
        dir = Math.sign(F);
      }
      quieto = 0;
      let h = dt, n = paso(h, dir, enRampa);
      // ¿se para dentro del paso? busca el instante con v = 0
      if (Math.sign(n.v) === -dir) {
        let lo = 0, hi = h;
        for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (Math.sign(paso(mid, dir, enRampa).v) === -dir) hi = mid; else lo = mid; }
        h = lo; n = paso(h, dir, enRampa); n.v = 0; n.para = true;
      }
      // ¿cruza un cambio de tramo? recorta el paso para caer justo en él
      for (const b of bordes) {
        if ((s - b) * (n.s - b) < 0) {
          let lo = 0, hi = h;
          for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if ((s - b) * (paso(mid, dir, enRampa).s - b) < 0) hi = mid; else lo = mid; }
          h = hi; n = paso(h, dir, enRampa); n.s = b;
          break;
        }
      }
      Q += roz(enRampa) * Math.abs(n.s - s);
      s = n.s; v = n.v; t += h;
      if (s < 0) { s = 0; v = 0; }
      if (t >= siguiente || n.para) { out.push(estado()); if (t >= siguiente) siguiente += 1 / 60; }
    }
    out.push(estado());
    return { p, puntos: out, E0: out[0].K + out[0].Ug };
  }

  /* ---------- Rampa: los problemas al revés ---------- */
  function rampa(sc) {
    const r = rampaDirecta(sc), { m, g, h, ang, mu1, d, mu2, k, v0 } = r.p, th = rad(ang);
    const num = (x) => +String(x ?? '').trim().replace(',', '.');
    // altura mínima para llegar al muelle: v0² + 2gh(1 − μ1/tg θ) − 2 μ2 g d = 0
    const fac = 1 - mu1 / Math.tan(th);
    if (fac > 1e-12) {
      const hmin = Math.max(0, (2 * mu2 * g * d - v0 * v0) / (2 * g * fac));
      r.res.hmin = hmin;
      r.pasos.push({ t: 'Al revés: altura mínima para llegar al muelle', html: `Llega justo con $v_C = 0$: $v_0^2 + 2 g h (1 − μ_1/{tg θ}) − 2 μ_2 g d = 0 ⇒ h_{mín} = {2 μ_2 g d − v_0^2}/{2 g (1 − μ_1/{tg θ})}$ = <b>${f(hmin)} m</b>` });
    }
    if (r.res.vB !== undefined && d > 0) {
      const mu = (r.res.vB * r.res.vB) / (2 * g * d);
      r.res.mu2Para = mu;
      r.pasos.push({ t: 'Al revés: rozamiento del llano para que se pare justo al llegar al muelle', html: `$1/2 m v_B^2 = μ_2 m g d ⇒ μ_2 = v_B^2/(2 g d) = ${f(r.res.vB)}^2/(2 · ${f(g)} · ${f(d)})$ = <b>${f(mu)}</b>` });
    }
    const xo = num(sc.xobj);
    if (isFinite(xo) && xo > 0 && r.res.vC !== undefined) {
      const kn = (m * r.res.vC * r.res.vC - 2 * mu2 * m * g * xo) / (xo * xo);
      r.res.kPara = kn;
      r.pasos.push({ t: `Al revés: muelle para que se comprima ${f(xo)} m`, html: kn > 0 ? `$1/2 k x^2 + μ_2 m g x = 1/2 m v_C^2 ⇒ k = {m v_C^2 − 2 μ_2 m g x}/{x^2}$ = <b>${f(kn)} N/m</b>` : `Con ese rozamiento el bloque se para antes de comprimirlo ${f(xo)} m, haga lo que haga el muelle.` });
    }
    return r;
  }

  /* ---------- Movimiento por un camino sin rozamiento (rizo, montaña rusa) ---------- */
  // camino: { S, at(s) → { x, y, ang } } con ang la pendiente (positiva subiendo); a lo largo, a = −g sen(ang).
  // La velocidad se corrige con la energía en cada paso; suelta(s, v) dice si se despega (rizo).
  function porCamino(camino, { m, g, v0, tmax = 20, suelta, mu = 0, curv = () => 0 }) {
    const E = 0.5 * m * v0 * v0 + m * g * camino.at(0).y, out = [];
    let s = 0, v = v0, t = 0, siguiente = 0, libre = null;
    const dt = 1 / 1200;
    // con rozamiento el calor es lo que falta de la energía inicial
    const pon = (x, y, vv) => out.push({ t, s, v: vv, x: 0, px: x, py: y, K: 0.5 * m * vv * vv, Ug: m * g * y, Ue: 0, Q: mu > 0 ? Math.max(0, E - 0.5 * m * vv * vv - m * g * y) : 0 });
    while (t < tmax) {
      if (libre) {
        // tiro parabólico después de despegarse
        libre.vy -= g * dt; libre.x += libre.vx * dt; libre.y += libre.vy * dt; t += dt;
        const vv = Math.hypot(libre.vx, libre.vy);
        if (t >= siguiente) { pon(libre.x, libre.y, vv); siguiente += 1 / 60; }
        if (libre.choca(libre)) { pon(libre.x, libre.y, vv); break; }
        continue;
      }
      if (mu > 0) {
        // con rozamiento: se integra la velocidad (N = m (v²/R + g cos α)) y no vale la conservación de la energía
        const an0 = camino.at(s).ang;
        let dir = v > 1e-9 ? 1 : v < -1e-9 ? -1 : 0;
        if (dir === 0) { if (Math.abs(Math.sin(an0)) <= mu * Math.cos(an0) + 1e-12) { pon(camino.at(s).x, camino.at(s).y, 0); break; } dir = -Math.sign(Math.sin(an0)); v = dir * 1e-9; }
        const acel = (q, vv) => { const an = camino.at(q).ang; return -g * Math.sin(an) - dir * mu * Math.max(0, vv * vv * curv(q) + g * Math.cos(an)); };
        const vm = v + 0.5 * dt * acel(s, v), sm = Math.min(Math.max(s + 0.5 * dt * v, 0), camino.S);
        let v1 = v + dt * acel(sm, vm); s = Math.min(Math.max(s + dt * vm, 0), camino.S); t += dt;
        if (v1 * dir < 0) v1 = 0;
        v = v1;
      } else {
        const a = (q) => -g * Math.sin(camino.at(q).ang);
        const v1 = v + a(s) * dt, s1 = s + 0.5 * (v + v1) * dt;
        s = Math.min(Math.max(s1, 0), camino.S);
        const y = camino.at(s).y, v2 = Math.sqrt(Math.max(0, (2 * (E - m * g * y)) / m));
        v = Math.sign(v1 || 1) * v2; t += dt;
      }
      const q = camino.at(s);
      if (t >= siguiente) { pon(q.x, q.y, Math.abs(v)); siguiente += 1 / 60; }
      if (s >= camino.S || (s <= 0 && v < 0)) { pon(q.x, q.y, Math.abs(v)); break; }
      if (suelta) { const o = suelta(s, v); if (o) { libre = { ...o }; } }
    }
    return { puntos: out, E0: E };
  }

  /* ---------- Rizo con rozamiento ---------- */
  // Pista con rozamiento μ en todo el recorrido (rampa de 40°, llano de 0,6 R y rizo). En el rizo, con φ medido desde
  // el fondo, N = m (v²/R + g cos φ) y d(v²)/dφ + 2 μ v² = −2 g R (sen φ + μ cos φ), de solución
  //   v² = (v_A² − B) e^(−2μφ) + A sen φ + B cos φ,  A = −6 μ g R/(1 + 4μ²),  B = 2 g R (1 − 2μ²)/(1 + 4μ²).
  const uRizo = (phi, uA, g, R, mu) => { const q = 1 + 4 * mu * mu, A = -6 * mu * g * R / q, B = 2 * g * R * (1 - 2 * mu * mu) / q; return (uA - B) * Math.exp(-2 * mu * phi) + A * Math.sin(phi) + B * Math.cos(phi); };
  // primer ángulo (desde el fondo) en que el carrito se despega (N < 0) o se para (v² ≤ 0), hasta phiMax; null si llega
  function falloRizo(uA, g, R, mu, phiMax) {
    const dp = 0.002, malo = (ph) => { const u = uRizo(ph, uA, g, R, mu); return u <= 0 ? 'para' : u / R + g * Math.cos(ph) < 0 ? 'despega' : null; };
    for (let ph = dp; ph <= phiMax; ph += dp) {
      const c = malo(ph); if (!c) continue;
      let lo = ph - dp, hi = ph; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (malo(mid)) hi = mid; else lo = mid; }
      return { phi: hi, motivo: c };
    }
    return null;
  }
  function rizoRoz(sc, { m, g, h, R, v0, mu }) {
    const th = rad(40), tg = Math.tan(th), a1 = 0.6 * R, pasos = [], res = { mu };
    const uDe = (hh) => v0 * v0 + 2 * g * hh * (1 - mu / tg) - 2 * mu * g * a1;
    pasos.push({ t: 'Energía inicial', html: `$E_0 = 1/2 m v_0^2 + m g h = ${f(0.5 * m * v0 * v0 + m * g * h)} "J"$ (el fondo del rizo es la altura cero); rozamiento $μ = ${f(mu)}$ en toda la pista` });
    if (v0 === 0 && h > 0 && mu >= tg) {
      pasos.push({ t: 'Rampa', html: `En reposo el carrito no arranca: $μ = ${f(mu)} ≥ tg 40° = ${f(tg)}$ (la rampa de entrada mide 40°).` });
      res.quieto = true; res.vAbajo = 0; res.hmin = v0 > 0 ? 0 : Infinity;
      return { p: { modo: 'rizo', m, g, h, R, v0, Lx: h / tg, xc: h / tg + a1, ang: 40 }, pasos, res, Ei: 0.5 * m * v0 * v0 + m * g * h, sim: { puntos: [{ t: 0, s: 0, v: 0, x: 0, px: 0, py: h, K: 0, Ug: m * g * h, Ue: 0, Q: 0 }, { t: 1, s: 0, v: 0, x: 0, px: 0, py: h, K: 0, Ug: m * g * h, Ue: 0, Q: 0 }], E0: m * g * h, p: { modo: 'rizo', m, g, h, R, v0, Lx: h / tg, xc: h / tg + a1, ang: 40 } } };
    }
    const uA = uDe(h);
    pasos.push({ t: 'Abajo, al entrar en el rizo', html: `El rozamiento gasta $μ m g cos θ · L = μ m g h/{tg θ}$ en la rampa (θ = 40°) y $μ m g · 0,6 R$ en el llano: $v_A^2 = v_0^2 + 2 g h (1 − μ/{tg θ}) − 2 μ g (0,6 R) = ${f(uA)} "m"^2"/s"^2$` + (uA > 0 ? `, es decir $v_A$ = <b>${f(Math.sqrt(uA))} m/s</b>` : '') });
    res.vAbajo = uA > 0 ? Math.sqrt(uA) : 0;
    pasos.push({ t: 'Ecuación del rizo con rozamiento', html: `Con φ desde el fondo, $N = m (v^2/R + g cos φ)$ y la fuerza de rozamiento $μ N$ frena el carrito: $d(v^2)/dφ + 2 μ v^2 = −2 g R (sen φ + μ cos φ)$. Su solución es $v^2 = (v_A^2 − B) e^{−2 μ φ} + A sen φ + B cos φ$ con $A = {−6 μ g R}/{1 + 4 μ^2} = ${f(-6 * mu * g * R / (1 + 4 * mu * mu))}$ y $B = {2 g R (1 − 2 μ^2)}/{1 + 4 μ^2} = ${f(2 * g * R * (1 - 2 * mu * mu) / (1 + 4 * mu * mu))}$ (con μ = 0 es la conservación de la energía)` });
    // altura mínima: se busca la h más pequeña con la que una pasada completa no falla (por bisección)
    const pasa = (hh) => { const u = uDe(hh); return u > 0 && !falloRizo(u, g, R, mu, 2 * Math.PI); };
    let hmin = Infinity;
    if (1 - mu / tg > 1e-9) { let lo = 0, hi = 4 * R; while (!pasa(hi) && hi < 1e6) hi *= 2; if (pasa(hi)) { for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (pasa(mid)) hi = mid; else lo = mid; } hmin = pasa(0) ? 0 : hi; } }
    res.hmin = hmin;
    pasos.push({ t: 'Altura mínima para dar la vuelta', html: isFinite(hmin) ? `Se busca la menor altura con la que $N ≥ 0$ en todo el rizo (el punto crítico se desplaza algo del punto más alto): <b>${f(hmin)} m</b>, frente a ${f(2.5 * R)} m sin rozamiento` : 'Con este rozamiento la rampa de entrada no deja arrancar al carrito: no hay altura que sirva.' });
    const fallo = uA > 0 ? falloRizo(uA, g, R, mu, 2 * Math.PI) : { phi: 0, motivo: 'para' };
    if (!fallo) {
      res.completa = true; const uT = uRizo(Math.PI, uA, g, R, mu); res.vArriba = Math.sqrt(uT); res.Narriba = m * (uT / R - g); res.Nabajo = m * (uA / R + g);
      pasos.push({ t: 'Arriba del todo', html: `$v_B^2 = ${f(uT)}$, $v_B$ = <b>${f(res.vArriba)} m/s</b>, &ensp; $N_B = m (v_B^2/R − g)$ = <b>${f(res.Narriba)} N</b>: <b>da la vuelta</b>.<br>Abajo, $N_A = m (v_A^2/R + g)$ = ${f(res.Nabajo)} N.` });
      res.vSale = Math.sqrt(Math.max(0, uRizo(2 * Math.PI, uA, g, R, mu)));
    } else if (fallo.motivo === 'despega') {
      res.completa = false; const y = R * (1 - Math.cos(fallo.phi)), vd = Math.sqrt(uRizo(fallo.phi, uA, g, R, mu));
      res.ydesp = y; res.vdesp = vd; res.angDesp = fallo.phi * 180 / Math.PI;
      pasos.push({ t: 'Se despega antes de llegar arriba', html: `La normal se anula en φ = ${f(res.angDesp)}° desde el fondo, a la altura $y = R (1 − cos φ)$ = <b>${f(y)} m</b>, con $v$ = ${f(vd)} m/s. Desde ahí cae como un proyectil.` });
    } else {
      res.completa = false; res.ymax = R * (1 - Math.cos(fallo.phi));
      pasos.push({ t: 'No pasa de la mitad', html: `Se para en φ = ${f(fallo.phi * 180 / Math.PI)}°, a <b>${f(res.ymax)} m</b> de altura; vuelve a bajar (si no se despega, siempre apoyado).` });
    }
    // ¿cuántas vueltas daría si el rizo fuera un anillo cerrado y el carrito entrara por abajo con v_A?
    if (uA > 0) {
      const f2 = falloRizo(uA, g, R, mu, 2 * Math.PI * 200);
      res.vueltas = f2 ? f2.phi / (2 * Math.PI) : Infinity; res.vueltasCompletas = f2 ? Math.floor(res.vueltas + 1e-9) : Infinity;
      pasos.push({ t: 'Cuántas vueltas daría en un anillo cerrado', html: f2 ? `Si siguiera dando vueltas en un anillo cerrado, perdería energía en cada una y llegaría a ${f(res.vueltas)} vueltas antes de ${f2.motivo === 'despega' ? 'despegarse' : 'pararse'}: <b>${res.vueltasCompletas} vuelta${res.vueltasCompletas === 1 ? '' : 's'} completa${res.vueltasCompletas === 1 ? '' : 's'}</b>.` : 'Daría más de 200 vueltas.' });
    }
    const Lr0 = Math.max(h, 0.05), Li = Lr0 / Math.sin(th), Lx = Lr0 / tg, Lr = 2 * Math.PI * R, xc = Lx + a1;
    const camino = { S: Li + a1 + Lr + 1.5 * R, at: (q) => {
      if (q < Li) return { x: q * Math.cos(th), y: Lr0 - q * Math.sin(th), ang: -th };
      if (q < Li + a1) return { x: Lx + (q - Li), y: 0, ang: 0 };
      if (q < Li + a1 + Lr) { const phi = (q - Li - a1) / R; return { x: xc + R * Math.sin(phi), y: R - R * Math.cos(phi), ang: phi, phi }; }
      return { x: xc + (q - Li - a1 - Lr), y: 0, ang: 0 };
    } };
    const suelta = (q, v) => {
      const pp = camino.at(q);
      if (pp.phi === undefined || pp.phi <= Math.PI / 2 || pp.phi >= 1.5 * Math.PI) return null;
      if (v * v / R + g * Math.cos(pp.phi) >= 0) return null;
      return { x: pp.x, y: pp.y, vx: v * Math.cos(pp.phi), vy: v * Math.sin(pp.phi), choca: (o) => Math.hypot(o.x - xc, o.y - R) >= R || o.y <= 0 };
    };
    const curv = (q) => (q >= Li + a1 && q < Li + a1 + Lr ? 1 / R : 0);
    const sim = porCamino(camino, { m, g, v0, tmax: 15, suelta, mu, curv });
    sim.p = { modo: 'rizo', m, g, h: Lr0, R, v0, Lx, xc, ang: 40 };
    return { p: sim.p, pasos, res, Ei: 0.5 * m * v0 * v0 + m * g * h, sim };
  }

  /* ---------- Rizo ---------- */
  // sc: { m, h (altura de salida sobre el fondo del rizo), R, v0, g }
  function rizo(sc) {
    const n = (k, nom, { min = 0, estricto = true } = {}) => { const v = +String(sc[k] ?? '').trim().replace(',', '.'); if (!isFinite(v) || (estricto ? v <= min : v < min)) throw new Error(`${nom} debe ser ${estricto ? 'mayor que' : 'al menos'} ${min}`); return v; };
    const m = n('m', 'La masa'), g = n('g', 'La gravedad'), h = n('h', 'La altura', { estricto: false }), R = n('R', 'El radio del rizo'), v0 = String(sc.v0 ?? '').trim() === '' ? 0 : n('v0', 'La velocidad inicial', { estricto: false });
    const mu = String(sc.mu ?? '').trim() === '' ? 0 : n('mu', 'El rozamiento', { estricto: false });
    if (mu > 0) return rizoRoz(sc, { m, g, h, R, v0, mu });
    const pasos = [], res = {};
    const E = 0.5 * v0 * v0 + g * h; // energía por unidad de masa, con el fondo del rizo como cero
    res.vAbajo = Math.sqrt(2 * E);
    pasos.push({ t: 'Abajo, al entrar en el rizo', html: `Sin rozamiento se conserva la energía: $1/2 m v_0^2 + m g h = 1/2 m v_A^2 ⇒ v_A = √(v_0^2 + 2 g h) = √(${f(v0)}^2 + 2 · ${f(g)} · ${f(h)})$ = <b>${f(res.vAbajo)} m/s</b>` });
    const hmin = Math.max(0, 2.5 * R - (v0 * v0) / (2 * g));
    res.hmin = hmin;
    pasos.push({ t: 'Altura mínima para dar la vuelta', html: `Arriba (altura 2R) la normal no puede ser negativa: $m g + N = m v^2/R$ con $N ≥ 0 ⇒ v_{arriba}^2 ≥ g R$. Con la energía: $v_0^2 + 2 g h − 4 g R ≥ g R ⇒ h ≥ 5R/2 − v_0^2/(2g)$ = <b>${f(hmin)} m</b>` });
    const vt2 = 2 * E - 4 * g * R;
    if (vt2 >= g * R - 1e-9) {
      res.completa = true; res.vArriba = Math.sqrt(vt2); res.Narriba = m * (vt2 / R - g); res.Nabajo = m * (2 * E / R + g);
      pasos.push({ t: 'Arriba del todo', html: `$v_B = √(v_A^2 − 4 g R)$ = <b>${f(res.vArriba)} m/s</b>, &ensp; $N_B = m (v_B^2/R − g)$ = <b>${f(res.Narriba)} N</b> (hacia abajo, hacia el centro): <b>da la vuelta</b>.<br>Abajo, $N_A = m (v_A^2/R + g)$ = ${f(res.Nabajo)} N: ${f(res.Nabajo / (m * g))} veces su peso.` });
    } else if (E <= g * R) {
      res.completa = false; res.ymax = E / g;
      pasos.push({ t: 'No pasa de la mitad', html: `Solo sube hasta $y = v_A^2/(2g)$ = <b>${f(res.ymax)} m</b> ≤ R: ahí se para, siempre apoyado (la normal no se anula por debajo del centro), y vuelve a bajar.` });
    } else {
      // se despega donde N = 0: cos φ = (2gR − v_A²)/(3gR), con φ desde el fondo
      const c = (2 * g * R - 2 * E) / (3 * g * R), y = R * (1 - c), vd = Math.sqrt(2 * E - 2 * g * y);
      res.completa = false; res.ydesp = y; res.vdesp = vd; res.angDesp = (Math.acos(c) * 180) / Math.PI;
      pasos.push({ t: 'Se despega antes de llegar arriba', html: `A un ángulo φ desde el fondo: $N = m v^2/R + m g cos φ$ con $v^2 = v_A^2 − 2 g R (1 − cos φ)$. Se anula cuando $cos φ = {2 g R − v_A^2}/{3 g R} = ${f(c)}$ ⇒ φ = ${f(res.angDesp)}°, a la altura $y = R (1 − cos φ)$ = <b>${f(y)} m</b>, con $v$ = ${f(vd)} m/s. Desde ahí cae como un proyectil.` });
    }
    // camino: rampa a 40° desde la altura h (o un poco si h es 0), llano corto, rizo y salida
    const th = rad(40), hh = Math.max(h, 0.05), Li = hh / Math.sin(th), Lx = hh / Math.tan(th), a1 = 0.6 * R, Lr = 2 * Math.PI * R, xc = Lx + a1;
    const camino = { S: Li + a1 + Lr + 1.5 * R, at: (q) => {
      if (q < Li) return { x: q * Math.cos(th), y: hh - q * Math.sin(th), ang: -th };
      if (q < Li + a1) return { x: Lx + (q - Li), y: 0, ang: 0 };
      if (q < Li + a1 + Lr) { const phi = (q - Li - a1) / R; return { x: xc + R * Math.sin(phi), y: R - R * Math.cos(phi), ang: phi, phi }; }
      return { x: xc + (q - Li - a1 - Lr), y: 0, ang: 0 };
    } };
    const suelta = (q, v) => {
      const p = camino.at(q);
      if (p.phi === undefined || p.phi <= Math.PI / 2 || p.phi >= 1.5 * Math.PI) return null;
      if (v * v / R + g * Math.cos(p.phi) >= 0) return null;
      // velocidad tangente al rizo en ese punto
      return { x: p.x, y: p.y, vx: v * Math.cos(p.phi), vy: v * Math.sin(p.phi), choca: (o) => Math.hypot(o.x - xc, o.y - R) >= R || o.y <= 0 };
    };
    const sim = porCamino(camino, { m, g, v0, tmax: 15, suelta });
    sim.p = { modo: 'rizo', m, g, h: hh, R, v0, Lx, xc, ang: 40 };
    pasos.unshift({ t: 'Energía inicial', html: `$E_0 = 1/2 m v_0^2 + m g h = ${f(0.5 * m * v0 * v0 + m * g * h)} "J"$ (el fondo del rizo es la altura cero)` });
    return { p: sim.p, pasos, res, Ei: 0.5 * m * v0 * v0 + m * g * h, sim };
  }

  /* ---------- Péndulo ---------- */
  // sc: { m, L, th0 (° de amplitud), th (° donde se pregunta, opcional), v0 (m/s en el punto más bajo, opcional), g }
  function pendulo(sc) {
    const vac = (k) => String(sc[k] ?? '').trim() === '';
    const n = (k, nom, { min = 0, estricto = true, max = Infinity } = {}) => { const v = +String(sc[k] ?? '').trim().replace(',', '.'); if (!isFinite(v) || (estricto ? v <= min : v < min) || v > max) throw new Error(`${nom} debe estar entre ${min} y ${max}`); return v; };
    const m = n('m', 'La masa'), g = n('g', 'La gravedad'), L = n('L', 'La longitud');
    const Fr = vac('Fr') ? 0 : n('Fr', 'La fuerza de rozamiento', { estricto: false });
    const pasos = [], res = {};
    let vb, th0;
    if (!vac('v0')) {
      vb = n('v0', 'La velocidad en el punto más bajo', { estricto: false });
      pasos.push({ t: 'Velocidad abajo', html: `Se lanza desde el punto más bajo con $v_A$ = ${f(vb)} m/s.` });
      const c = 1 - (vb * vb) / (2 * g * L);
      th0 = c >= -1 ? Math.acos(c) : null;
    } else {
      th0 = rad(n('th0', 'El ángulo inicial', { max: 180 }));
      vb = Math.sqrt(2 * g * L * (1 - Math.cos(th0)));
      if (Fr > 0) {
        // fuerza de rozamiento constante, opuesta al movimiento: pierde F_r · (arco L θ₀) bajando
        const v2 = vb * vb - (2 * Fr * L * th0) / m;
        if (v2 <= 0) throw new Error('El rozamiento es mayor que la componente del peso: el péndulo no se mueve al soltarlo (o se queda parado antes de llegar abajo)');
        vb = Math.sqrt(v2);
        pasos.push({ t: 'Velocidad en el punto más bajo (con rozamiento)', html: `Se suelta desde θ<sub>0</sub> = ${f(th0 * 180 / Math.PI)}°; el rozamiento constante $F_r = ${f(Fr)} "N"$ gasta $F_r · L θ_0$ = ${f(Fr * L * th0)} J en el arco $L θ_0$:<br>$m g L (1 − cos θ_0) − F_r L θ_0 = 1/2 m v_A^2 ⇒ v_A = √(2 g L (1 − cos θ_0) − 2 F_r L θ_0/m)$ = <b>${f(vb)} m/s</b>` });
      } else
      pasos.push({ t: 'Velocidad en el punto más bajo', html: `Se suelta desde θ<sub>0</sub> = ${f(th0 * 180 / Math.PI)}°, a una altura $h = L (1 − cos θ_0) = ${f(L * (1 - Math.cos(th0)))} "m"$ sobre el punto más bajo:<br>$m g L (1 − cos θ_0) = 1/2 m v_A^2 ⇒ v_A = √(2 g L (1 − cos θ_0))$ = <b>${f(vb)} m/s</b>` });
    }
    res.vAbajo = vb; res.Tabajo = m * (g + (vb * vb) / L);
    pasos.push({ t: 'Tensión en el punto más bajo', html: `$T − m g = m v_A^2/L ⇒ T_A = m (g + v_A^2/L)$ = <b>${f(res.Tabajo)} N</b>${th0 !== null && vac('v0') ? ` ($= m g (3 − 2 cos θ_0)$)` : ''}` });
    // con rozamiento: cada pasada por lo más alto cuesta F_r π L (y 2π L F_r cada vuelta); se cuentan las vueltas completas
    if (Fr > 0) {
      const margen = 0.5 * m * vb * vb - 2.5 * m * g * L, N = margen >= Fr * Math.PI * L ? Math.floor((margen / (Fr * Math.PI * L) + 1) / 2 + 1e-9) : 0;
      res.vueltas = N; res.Fr = Fr;
      pasos.push({ t: 'Cuántas vueltas completas da', html: `Para pasar por lo más alto con el hilo tenso hace falta $v^2 ≥ g L$ allí. En la pasada número $j$ el rozamiento ha gastado $F_r π L (2 j − 1)$, así que pasa mientras $1/2 m v_A^2 − 5/2 m g L ≥ F_r π L (2 j − 1)$, es decir $j ≤ {1/2}[({1/2 m v_A^2 − 5/2 m g L})/{F_r π L} + 1] = ${margen >= 0 ? f((margen / (Fr * Math.PI * L) + 1) / 2) : '< 0'}$. Cada vuelta pierde $2 π L F_r = ${f(2 * Math.PI * L * Fr)} "J"$. Da <b>${N} vuelta${N === 1 ? '' : 's'} completa${N === 1 ? '' : 's'}</b>.` });
      if (N === 0 && vb * vb > 2 * g * L) { const c = (2 * g * L - vb * vb) / (3 * g * L); res.angAfloja = (Math.acos(-c) * 180) / Math.PI; }
    } else
    // ¿da la vuelta? con hilo hace falta v_arriba² ≥ g L, es decir v_A² ≥ 5 g L
    if (vb * vb >= 5 * g * L - 1e-9) {
      res.vuelta = true; res.vArriba = Math.sqrt(vb * vb - 4 * g * L); res.Tarriba = m * ((res.vArriba ** 2) / L - g);
      pasos.push({ t: 'Da la vuelta completa', html: `$v_A^2 ≥ 5 g L$ = ${f(5 * g * L)}: arriba $v = √(v_A^2 − 4 g L)$ = <b>${f(res.vArriba)} m/s</b> y $T = m (v^2/L − g)$ = ${f(res.Tarriba)} N.` });
    } else if (vb * vb > 2 * g * L) {
      const c = (2 * g * L - vb * vb) / (3 * g * L);
      res.angAfloja = (Math.acos(-c) * 180) / Math.PI; res.vuelta = false;
      pasos.push({ t: 'El hilo se afloja', html: `Pasa de la horizontal pero no llega arriba con tensión: $T = m (v^2/L − g cos α)$ se anula a α = ${f(180 - res.angAfloja)}° de la vertical de arriba, es decir a ${f(res.angAfloja)}° desde abajo. Desde ahí cae como un proyectil.` });
    } else if (th0 !== null) res.amplitud = th0 * 180 / Math.PI;
    if (!vac('th')) {
      const a = rad(n('th', 'El ángulo pedido', { estricto: false, max: 180 }));
      // con rozamiento: lanzado, sube el arco L a; soltado, ha recorrido L (θ₀ − a) desde la suelta
      let v2 = vb * vb - 2 * g * L * (1 - Math.cos(a));
      if (Fr > 0) v2 = vac('v0') ? 2 * g * L * (Math.cos(a) - Math.cos(th0)) - (2 * Fr * L * (th0 - a)) / m : v2 - (2 * Fr * L * a) / m;
      if (v2 < 0) pasos.push({ t: `En θ = ${f(a * 180 / Math.PI)}°`, html: 'No llega a ese ángulo.' });
      else {
        res.vEn = Math.sqrt(v2); res.TEn = m * (v2 / L + g * Math.cos(a));
        pasos.push({ t: `En θ = ${f(a * 180 / Math.PI)}°`, html: `$v = √(v_A^2 − 2 g L (1 − cos θ))$ = <b>${f(res.vEn)} m/s</b>, &ensp; $T = m (v^2/L + g cos θ)$ = <b>${f(res.TEn)} N</b>` });
      }
    }
    if (th0 !== null && th0 < rad(20) && !res.vuelta) pasos.push({ t: 'Periodo (oscilaciones pequeñas)', html: `$T = 2 π √(L/g)$ = <b>${f(2 * Math.PI * Math.sqrt(L / g))} s</b>` });
    // simulación: θ'' = −(g/L) sen θ, mientras el hilo esté tenso
    const out = [], dt = 1 / 1200;
    let th = th0 !== null && vac('v0') ? th0 : 0, w = vac('v0') ? 0 : vb / L, t = 0, sig = 0, libre = null;
    const Einicial = vac('v0') ? m * g * L * (1 - Math.cos(th0)) : 0.5 * m * vb * vb, calor = (K, Ug) => (Fr > 0 ? Math.max(0, Einicial - K - Ug) : 0);
    if (Fr > 0) out.push({ t: 0, s: th, v: Math.abs(w) * L, x: 0, px: L * Math.sin(th), py: -L * Math.cos(th), K: 0.5 * m * w * w * L * L, Ug: m * g * L * (1 - Math.cos(th)), Ue: 0, Q: 0 });
    const tmax = Math.min(12, 2.5 * 2 * Math.PI * Math.sqrt(L / g) * (th0 !== null ? 1 + (th0 * th0) / 16 : 1.5));
    while (t < tmax) {
      if (libre) { libre.vy -= g * dt; libre.x += libre.vx * dt; libre.y += libre.vy * dt; t += dt; if (t >= sig) { const vv = Math.hypot(libre.vx, libre.vy); out.push({ t, s: 0, v: vv, x: 0, px: libre.x, py: libre.y, K: 0.5 * m * vv * vv, Ug: m * g * (libre.y + L), Ue: 0, Q: 0, libre: true }); sig += 1 / 60; } if (Math.hypot(libre.x, libre.y) >= L) break; continue; }
      let sg = Math.sign(w);
      if (Fr > 0 && Math.abs(w) < 1e-9) { if (m * g * Math.abs(Math.sin(th)) <= Fr) break; sg = -Math.sign(Math.sin(th)); }
      const f1 = (q) => -(g / L) * Math.sin(q) - (Fr > 0 ? (sg * Fr) / (m * L) : 0);
      const k1 = w, l1 = f1(th), k2 = w + 0.5 * dt * l1, l2 = f1(th + 0.5 * dt * k1), k3 = w + 0.5 * dt * l2, l3 = f1(th + 0.5 * dt * k2), k4 = w + dt * l3, l4 = f1(th + dt * k3);
      th += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4); w += (dt / 6) * (l1 + 2 * l2 + 2 * l3 + l4); t += dt;
      if (Fr > 0 && sg * w < 0) w = 0;
      const v = Math.abs(w) * L, y = L * (1 - Math.cos(th));
      if (t >= sig) { out.push({ t, s: th, v, x: 0, px: L * Math.sin(th), py: -L * Math.cos(th), K: 0.5 * m * v * v, Ug: m * g * y, Ue: 0, Q: calor(0.5 * m * v * v, m * g * y) }); sig += 1 / 60; }
      if (w * w * L + g * Math.cos(th) < 0) libre = { x: L * Math.sin(th), y: -L * Math.cos(th), vx: w * L * Math.cos(th), vy: w * L * Math.sin(th) };
    }
    if (!out.length) out.push({ t: 0, s: th, v: 0, x: 0, px: L * Math.sin(th), py: -L * Math.cos(th), K: 0, Ug: m * g * L * (1 - Math.cos(th)), Ue: 0, Q: 0 });
    const sim = { puntos: out, E0: Fr > 0 ? Einicial : 0.5 * m * vb * vb, p: { modo: 'pendulo', m, g, L } };
    return { p: sim.p, pasos, res, Ei: sim.E0, sim };
  }

  /* ---------- Montaña rusa ---------- */
  // sc: { m, alturas: '30, 10, 22, 5, 15', sep (m entre puntos), v0, g }
  function montana(sc) {
    const n = (k, nom, { min = 0, estricto = true } = {}) => { const v = +String(sc[k] ?? '').trim().replace(',', '.'); if (!isFinite(v) || (estricto ? v <= min : v < min)) throw new Error(`${nom} debe ser ${estricto ? 'mayor que' : 'al menos'} ${min}`); return v; };
    const m = n('m', 'La masa'), g = n('g', 'La gravedad'), sep = n('sep', 'La distancia entre puntos'), v0 = String(sc.v0 ?? '').trim() === '' ? 0 : n('v0', 'La velocidad inicial', { estricto: false });
    const hs = String(sc.alturas ?? '').split(/[;\s]+|,\s+/).map((x) => x.trim()).filter(Boolean).map((x) => +x.replace(',', '.'));
    if (hs.length < 2 || hs.some((x) => !isFinite(x) || x < 0)) throw new Error('Escribe al menos dos alturas, separadas por punto y coma o por espacios (por ejemplo 30; 10; 22)');
    if (hs.length > 12) throw new Error('Como mucho 12 puntos');
    const pasos = [], res = { v: [] }, h0 = hs[0], E = 0.5 * v0 * v0 + g * h0;
    pasos.push({ t: 'Conservación de la energía', html: `Sin rozamiento, en cada punto $1/2 v^2 + g h = 1/2 v_0^2 + g h_1$, así que $v = √(v_0^2 + 2 g (h_1 − h))$. Con $v_0$ = ${f(v0)} m/s y $h_1$ = ${f(h0)} m, puede subir como mucho hasta $h_{máx} = h_1 + v_0^2/(2g)$ = <b>${f(E / g)} m</b>.` });
    let llega = hs.length;
    for (let i = 1; i < hs.length; i++) {
      const v2 = 2 * (E - g * hs[i]);
      if (v2 < -1e-9) { llega = i; pasos.push({ t: `Punto ${i + 1} (h = ${f(hs[i])} m)`, html: `<b>No llega</b>: haría falta $h ≤ ${f(E / g)} "m"$. Se para antes y vuelve hacia atrás.` }); break; }
      res.v.push(Math.sqrt(Math.max(0, v2)));
      pasos.push({ t: `Punto ${i + 1} (h = ${f(hs[i])} m)`, html: `$v_${i + 1} = √(${f(v0)}^2 + 2 · ${f(g)} · (${f(h0)} − ${f(hs[i])}))$ = <b>${f(Math.sqrt(Math.max(0, v2)))} m/s</b> (${f(Math.sqrt(Math.max(0, v2)) * 3.6)} km/h)` });
    }
    res.llega = llega; res.vmax = Math.sqrt(2 * (E - g * Math.min(...hs.slice(0, llega))));
    // camino suave (Catmull-Rom en x) por los puntos, muestreado y con su longitud de arco
    const xs = hs.map((_, i) => i * sep), pt = [];
    const cr = (p0, p1, p2, p3, u) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
    for (let i = 0; i < hs.length - 1; i++) for (let j = 0; j < 40; j++) {
      const u = j / 40, H = (k) => hs[Math.max(0, Math.min(hs.length - 1, k))];
      pt.push({ x: xs[i] + u * sep, y: Math.max(0, cr(H(i - 1), H(i), H(i + 1), H(i + 2), u)) });
    }
    pt.push({ x: xs[xs.length - 1], y: hs[hs.length - 1] });
    const sAc = [0]; for (let i = 1; i < pt.length; i++) sAc.push(sAc[i - 1] + Math.hypot(pt[i].x - pt[i - 1].x, pt[i].y - pt[i - 1].y));
    const camino = { S: sAc[sAc.length - 1], pt, at: (q) => {
      let i = 1; while (i < sAc.length - 1 && sAc[i] < q) i++;
      const a = pt[i - 1], b = pt[i], u = (q - sAc[i - 1]) / Math.max(sAc[i] - sAc[i - 1], 1e-12);
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ang: Math.atan2(b.y - a.y, b.x - a.x) };
    } };
    const sim = porCamino(camino, { m, g, v0, tmax: 25 });
    sim.p = { modo: 'montana', m, g, hs, sep, pt };
    pasos.unshift({ t: 'Energía inicial', html: `$E_0 = 1/2 m v_0^2 + m g h_1 = ${f(0.5 * m * v0 * v0 + m * g * h0)} "J"$` });
    return { p: sim.p, pasos, res, Ei: 0.5 * m * v0 * v0 + m * g * h0, sim };
  }

  /* ---------- Fuerza variable: trabajo como área bajo F(x) ---------- */
  // sc: { puntos: '0, 0; 2, 10; 5, 10; 7, 0' (x en m, F en N), m (opcional), v0 (opcional), t (s, opcional) }
  function fuerza(sc) {
    const vac = (k) => String(sc[k] ?? '').trim() === '', num = (k) => +String(sc[k]).trim().replace(',', '.');
    const pares = String(sc.puntos ?? '').split(';').map((x) => x.trim()).filter(Boolean).map((q) => q.split(/\s+|,\s*(?=[−-]?\d)/).filter(Boolean).map((z) => +z.replace(',', '.').replace('−', '-')));
    if (pares.length < 2 || pares.some((q) => q.length !== 2 || !q.every(isFinite))) throw new Error('Escribe los puntos de la gráfica como «x F; x F; …» (por ejemplo 0 0; 2 10; 5 10; 7 0)');
    for (let i = 1; i < pares.length; i++) if (pares[i][0] <= pares[i - 1][0]) throw new Error('Las x de los puntos deben ir de menor a mayor');
    const pasos = [], res = {};
    let W = 0; const trozos = [];
    for (let i = 1; i < pares.length; i++) { const [x1, F1] = pares[i - 1], [x2, F2] = pares[i], a = 0.5 * (F1 + F2) * (x2 - x1); W += a; trozos.push(`½(${f(F1)} + ${f(F2)})·${f(x2 - x1)}`); }
    res.W = W;
    pasos.push({ t: 'Trabajo = área bajo la gráfica F(x)', html: `La fuerza cambia con la posición, así que $W = ∫ F dx$: el área entre la gráfica y el eje (negativa donde F < 0). Con tramos rectos, cada uno es un trapecio:<br>W = ${trozos.join(' + ')} = <b>${f(W)} J</b>` });
    if (!vac('m')) {
      const m = num('m'), v0 = vac('v0') ? 0 : num('v0');
      if (!(m > 0)) throw new Error('La masa debe ser mayor que 0');
      const v2 = v0 * v0 + (2 * W) / m;
      res.v = v2 >= 0 ? Math.sqrt(v2) : null;
      pasos.push({ t: 'Teorema de las fuerzas vivas', html: v2 >= 0 ? `Si es la única fuerza que trabaja: $W = 1/2 m v^2 − 1/2 m v_0^2 ⇒ v = √(v_0^2 + 2 W/m) = √(${f(v0)}^2 + 2 · ${f(W)}/${f(m)})$ = <b>${f(res.v)} m/s</b>` : 'El trabajo es negativo y mayor que la energía cinética inicial: el cuerpo se para antes del final.' });
      if (res.v !== null) { const Ff = pares[pares.length - 1][1]; res.Pfin = Ff * res.v; pasos.push({ t: 'Potencia instantánea al final', html: `$P = F v = ${f(Ff)} · ${f(res.v)}$ = <b>${f(res.Pfin)} W</b>` }); }
    }
    if (!vac('t')) { const tt = num('t'); if (!(tt > 0)) throw new Error('El tiempo debe ser mayor que 0'); res.Pmedia = W / tt; pasos.push({ t: 'Potencia media', html: `$P_m = W/t = ${f(W)}/${f(tt)}$ = <b>${f(res.Pmedia)} W</b> (${f(res.Pmedia / 735.5)} CV)` }); }
    return { p: { modo: 'fuerza', pares }, pasos, res, Ei: 0, sim: null };
  }

  /* ---------- Curva de energía potencial U(x) ---------- */
  // sc: { tipo: 'armonico' (U = ½ k x²) | 'doble' (U = a x⁴ − b x²) | 'lj' (Lennard-Jones, U = 4ε[(σ/r)¹² − (σ/r)⁶]),
  //       m (masa), E (energía total), x0 (posición, opcional), k | a, b | eps, sigma }
  // Los puntos de retorno salen de U(x) = E en forma cerrada; el periodo, de T = 2∫ dx/v con un cambio de variable
  // que quita la singularidad de los extremos.
  function potencial(sc) {
    const vac = (k) => String(sc[k] ?? '').trim() === '';
    const n = (k, nom, { estricto = true } = {}) => { const v = +String(sc[k] ?? '').trim().replace(',', '.').replace('−', '-'); if (vac(k) || !isFinite(v) || (estricto && v <= 0)) throw new Error(`${nom} debe ser ${estricto ? 'un número mayor que 0' : 'un número'}`); return v; };
    const tipo = ['doble', 'lj'].includes(sc.tipo) ? sc.tipo : 'armonico', m = n('m', 'La masa'), E = n('E', 'La energía total', { estricto: false });
    const pasos = [], res = { tipo, E };
    let U, dU, Emin, eq, tp, dom, nomX = 'x', P;
    if (tipo === 'armonico') {
      const k = n('k', 'La constante k'); P = { k }; U = (x) => 0.5 * k * x * x; dU = (x) => k * x; Emin = 0;
      if (E <= 0) throw new Error('La energía total debe ser mayor que 0 (el mínimo del potencial es 0)');
      const A = Math.sqrt(2 * E / k); tp = [[-A, A]]; eq = [{ x: 0, U: 0, estable: true }]; dom = [-1.5 * A, 1.5 * A];
      pasos.push({ t: 'Potencial', html: `$U(x) = 1/2 k x^2$ con $k = ${f(k)} "N/m"$: un solo mínimo en $x = 0$ ($U = 0$), equilibrio estable.` });
      pasos.push({ t: 'Puntos de retorno', html: `$K = E − U = 0$ ⇒ $1/2 k x^2 = E ⇒ x = ±√(2E/k) = ±${f(A)} "m"$ (la amplitud).` });
    } else if (tipo === 'doble') {
      const a = n('a', 'El coeficiente a'), b = n('b', 'El coeficiente b'); P = { a, b }; U = (x) => a * x ** 4 - b * x * x; dU = (x) => 4 * a * x ** 3 - 2 * b * x; Emin = -(b * b) / (4 * a);
      if (E < Emin - 1e-12) throw new Error(`La energía total no puede ser menor que el mínimo del potencial, ${f(Emin)} J`);
      const xm = Math.sqrt(b / (2 * a)); eq = [{ x: -xm, U: Emin, estable: true }, { x: 0, U: 0, estable: false }, { x: xm, U: Emin, estable: true }];
      pasos.push({ t: 'Potencial y equilibrios', html: `$U(x) = a x^4 − b x^2$ con $a = ${f(a)}$, $b = ${f(b)}$. $F = −dU/dx = −4 a x^3 + 2 b x = 0$ en $x = 0$ (<b>máximo</b>, $U = 0$: equilibrio inestable) y en $x = ±√(b/(2a)) = ±${f(xm)} "m"$ (<b>mínimos</b>, $U = −b^2/(4a) = ${f(Emin)} "J"$: equilibrio estable).` });
      const D = b * b + 4 * a * E, xp = Math.sqrt((b + Math.sqrt(Math.max(0, D))) / (2 * a)), xq = Math.sqrt(Math.max(0, (b - Math.sqrt(Math.max(0, D))) / (2 * a)));
      if (E < 0) { tp = [[-xp, -xq], [xq, xp]]; pasos.push({ t: 'Puntos de retorno', html: `$a x^4 − b x^2 = E ⇒ x^2 = {b ± √(b^2 + 4 a E)}/{2 a}$: $x^2 = ${f(xp * xp)}$ y $x^2 = ${f(xq * xq)}$ ⇒ $x = ±${f(xq)}$ y $x = ±${f(xp)} "m"$. Como $E < 0$ (por debajo de la barrera), hay <b>dos pozos separados</b>: el cuerpo no puede pasar de uno a otro.` }); }
      else { tp = [[-xp, xp]]; pasos.push({ t: 'Puntos de retorno', html: `$x^2 = {b + √(b^2 + 4 a E)}/{2 a} = ${f(xp * xp)}$ ⇒ $x = ±${f(xp)} "m"$. Como $E ≥ 0$ (por encima de la barrera), el cuerpo <b>atraviesa los dos pozos</b>.` }); }
      dom = [-1.3 * xp, 1.3 * xp];
    } else {
      const eps = n('eps', 'La profundidad ε'), sg = n('sigma', 'La distancia σ'); P = { eps, sigma: sg }; nomX = 'r'; U = (r) => 4 * eps * ((sg / r) ** 12 - (sg / r) ** 6); dU = (r) => 4 * eps * (-12 * sg ** 12 / r ** 13 + 6 * sg ** 6 / r ** 7); Emin = -eps;
      if (E < Emin - 1e-12 * eps) throw new Error(`La energía total no puede ser menor que el mínimo del potencial, ${f(Emin)} J`);
      const r0 = 2 ** (1 / 6) * sg; eq = [{ x: r0, U: -eps, estable: true }];
      pasos.push({ t: 'Potencial y equilibrio', html: `$U(r) = 4 ε [(σ/r)^12 − (σ/r)^6]$ con $ε = ${f(eps)} "J"$ y $σ = ${f(sg)} "m"$. $F = −dU/dr = 0$ en $r_0 = 2^{1/6} σ = ${f(r0)} "m"$: <b>mínimo</b> estable con $U = −ε = ${f(-eps)} "J"$. La parte repulsiva ($r^{−12}$) domina a corta distancia y la atractiva ($r^{−6}$) a larga.` });
      const raiz = Math.sqrt(Math.max(0, 1 + E / eps)), zp = (1 + raiz) / 2, zm = (1 - raiz) / 2, r1 = sg * zp ** (-1 / 6), r2 = zm > 1e-12 ? sg * zm ** (-1 / 6) : Infinity;
      tp = [[r1, r2]];
      pasos.push({ t: 'Puntos de retorno', html: `Con $z = (σ/r)^6$: $4 ε (z^2 − z) = E ⇒ z = {1 ± √(1 + E/ε)}/2$ = ${f(zp)} y ${f(zm)}. ` + (isFinite(r2) ? `Radios $r = σ z^{−1/6}$: $r_1 = ${f(r1)} "m"$ (pared repulsiva) y $r_2 = ${f(r2)} "m"$. Como $E < 0$, el movimiento está <b>ligado</b> entre $r_1$ y $r_2$.` : `Solo hay un punto de retorno, $r_1 = ${f(r1)} "m"$: con $E ≥ 0$ el movimiento <b>no está ligado</b>: se acerca hasta $r_1$ y se aleja para siempre.`) });
      dom = [r1 * 0.93, isFinite(r2) ? Math.max(r2 * 1.12, 2.2 * sg) : 3.2 * sg];
    }
    res.Emin = Emin; res.tp = tp; res.eq = eq; res.regiones = tp.map(([a, b]) => ({ a, b, ligada: isFinite(b) }));
    // en cada región ligada: velocidad máxima (en el mínimo de U que contiene) y periodo
    const regs = res.regiones;
    for (const r of regs) {
      if (!r.ligada) continue;
      const dentro = eq.filter((q) => q.estable && q.x >= r.a - 1e-12 && q.x <= r.b + 1e-12); r.vmax = dentro.length ? Math.sqrt(Math.max(0, 2 * (E - Math.min(...dentro.map((q) => q.U))) / m)) : 0;
      const N = 4000, c = (r.a + r.b) / 2, h = (r.b - r.a) / 2; let I = 0;
      for (let i = 0; i < N; i++) { const th = -Math.PI / 2 + ((i + 0.5) * Math.PI) / N, x = c + h * Math.sin(th), K = E - U(x); if (K > 0) I += (h * Math.cos(th)) / Math.sqrt((2 * K) / m); }
      r.T = (2 * I * Math.PI) / N;
    }
    const lig = regs.filter((q) => q.ligada);
    for (const [i, r] of lig.entries()) pasos.push({ t: lig.length > 1 ? `Región permitida ${i + 1}: ${f(r.a)} ≤ ${nomX} ≤ ${f(r.b)} m` : `Región permitida: ${f(r.a)} ≤ ${nomX} ≤ ${f(r.b)} m`, html: `Dentro $K = E − U ≥ 0$. La velocidad máxima está en el mínimo del potencial, $v_{máx} = √(2 (E − U_{mín})/m)$ = <b>${f(r.vmax)} m/s</b>. El periodo es $T = 2 ∫ dx/v = 2 ∫ dx/√(2 (E − U)/m)$ = <b>${f(r.T)} s</b>` + (tipo === 'armonico' ? `, que coincide con $2 π √(m/k) = ${f(2 * Math.PI * Math.sqrt(m / P.k))} "s"$` : ' (integral numérica; en una curva que no es parabólica depende de la energía)') + '.' });
    if (!lig.length) { res.ligada = false; pasos.push({ t: 'Movimiento no ligado', html: `Para $r > r_1$ siempre $E ≥ U$: el cuerpo llega desde el infinito, rebota en $r_1$ y se va. Lejos, toda la energía es cinética: $v_∞ = √(2E/m)$ = <b>${f(Math.sqrt(2 * E / m))} m/s</b>.` }); res.vInf = Math.sqrt(2 * E / m); } else res.ligada = true;
    if (!vac('x0')) {
      const x0 = n('x0', `La posición ${nomX}₀`, { estricto: tipo === 'lj' }), U0 = U(x0), K0 = E - U0;
      if (K0 < -1e-12 * (Math.abs(E) + 1)) throw new Error(`En ${nomX} = ${f(x0)} m el potencial (${f(U0)} J) supera la energía total: es una zona prohibida`);
      res.x0 = x0; res.U0 = U0; res.K0 = Math.max(0, K0); res.v0 = Math.sqrt(Math.max(0, 2 * K0 / m)); res.F0 = -dU(x0);
      pasos.push({ t: `En ${nomX}₀ = ${f(x0)} m`, html: `$U = ${f(U0)} "J"$, $K = E − U = ${f(K0)} "J"$ ⇒ $v = √(2K/m)$ = <b>${f(res.v0)} m/s</b>; la fuerza es $F = −dU/d${nomX} = ${f(res.F0)} "N"$ (${res.F0 > 1e-12 ? 'empuja hacia la derecha' : res.F0 < -1e-12 ? 'empuja hacia la izquierda' : 'cero: equilibrio'}).` });
    }
    // curva para dibujar
    const N = 400, xs = [], Us = []; let ymin = Infinity, ymax = -Infinity;
    for (let i = 0; i <= N; i++) { const x = dom[0] + ((dom[1] - dom[0]) * i) / N; xs.push(x); const u = U(x); Us.push(u); ymin = Math.min(ymin, u); }
    ymin = Math.min(ymin, E); ymax = Math.max(E + 0.45 * (E - Emin || 1), E + 1e-9); ymax = tipo === 'lj' ? E + 0.5 * eqRango(Emin, E) : ymax;
    res.curva = { xs, Us, ymin: Math.min(Emin, ymin), ymax, nomX };
    return { p: { modo: 'potencial', tipo }, pasos, res, Ei: 0, sim: null, U, dom };
  }
  const eqRango = (Emin, E) => Math.max(E - Emin, 1e-9);

  function resolver(sc) {
    const modo = sc.modo || 'rampa';
    if (modo === 'rizo') return rizo(sc);
    if (modo === 'pendulo') return pendulo(sc);
    if (modo === 'montana') return montana(sc);
    if (modo === 'fuerza') return fuerza(sc);
    if (modo === 'potencial') return potencial(sc);
    return rampa(sc);
  }

  const ejemplos = [
    { clave: 'rampa-muelle', nombre: 'Rampa, llano y muelle', sc: { m: 2, g: 9.8, h: 5, ang: 30, mu1: 0.1, d: 4, mu2: 0.2, k: 200, v0: 0 } },
    { clave: 'sin-rozamiento', nombre: 'Sin rozamiento: oscila para siempre', sc: { m: 1, g: 9.8, h: 2, ang: 45, mu1: 0, d: 3, mu2: 0, k: 100, v0: 0 } },
    { clave: 'para-llano', nombre: 'Se para antes del muelle', sc: { m: 2, g: 9.8, h: 5, ang: 30, mu1: 0.1, d: 10, mu2: 0.5, k: 200, v0: 0 } },
    { clave: 'no-arranca', nombre: 'El rozamiento lo sujeta en la rampa', sc: { m: 2, g: 9.8, h: 1, ang: 20, mu1: 0.5, d: 4, mu2: 0.2, k: 200, v0: 0 } },
    { clave: 'empujon', nombre: 'Con un empujón inicial', sc: { m: 2, g: 9.8, h: 1, ang: 20, mu1: 0.5, d: 4, mu2: 0.2, k: 200, v0: 3 } },
    { clave: 'muelle-duro', nombre: 'Muelle duro que lo devuelve a la rampa', sc: { m: 0.5, g: 9.8, h: 3, ang: 40, mu1: 0.05, d: 2, mu2: 0.05, k: 800, v0: 0 } },
    { clave: 'rizo-justo', nombre: 'Rizo: altura mínima para dar la vuelta', sc: { modo: 'rizo', m: '0,5', g: '9,8', h: '6', R: '2', v0: '' } },
    { clave: 'rizo-despega', nombre: 'Rizo: se despega antes de llegar arriba', sc: { modo: 'rizo', m: '0,5', g: '9,8', h: '4', R: '2', v0: '' } },
    { clave: 'pendulo', nombre: 'Péndulo soltado desde 60°', sc: { modo: 'pendulo', m: '0,2', g: '9,8', L: '1', th0: '60', th: '30', v0: '' } },
    { clave: 'pendulo-vuelta', nombre: 'Péndulo lanzado: ¿da la vuelta?', sc: { modo: 'pendulo', m: '0,2', g: '9,8', L: '0,8', th0: '', th: '', v0: '7' } },
    { clave: 'montana', nombre: 'Montaña rusa sin rozamiento', sc: { modo: 'montana', m: '400', g: '9,8', alturas: '30; 8; 22; 4; 25; 12', sep: '15', v0: '2' } },
    { clave: 'rizo-rozamiento', nombre: 'Rizo con rozamiento: ¿cuántas vueltas daría?', sc: { modo: 'rizo', m: '0,5', g: '9,8', h: '8', R: '2', v0: '', mu: '0,05' } },
    { clave: 'pendulo-rozamiento', nombre: 'Péndulo lanzado con rozamiento: ¿cuántas vueltas da?', sc: { modo: 'pendulo', m: '0,2', g: '9,8', L: '0,8', th0: '', th: '', v0: '8', Fr: '0,2' } },
    { clave: 'pozo-muelle', nombre: 'Potencial de un muelle: amplitud y periodo', sc: { modo: 'potencial', tipo: 'armonico', m: '0,5', k: '200', E: '4', x0: '0,1' } },
    { clave: 'pozo-doble', nombre: 'Doble pozo: por debajo de la barrera', sc: { modo: 'potencial', tipo: 'doble', m: '1', a: '1', b: '4', E: '-2', x0: '1,6' } },
    { clave: 'pozo-barrera', nombre: 'Doble pozo: por encima de la barrera', sc: { modo: 'potencial', tipo: 'doble', m: '1', a: '1', b: '4', E: '1', x0: '0' } },
    { clave: 'lennard-jones', nombre: 'Lennard-Jones ligado (E = −0,5 ε)', sc: { modo: 'potencial', tipo: 'lj', m: '1', eps: '1', sigma: '1', E: '-0,5', x0: '1,3' } },
    { clave: 'lennard-jones-libre', nombre: 'Lennard-Jones no ligado (E > 0)', sc: { modo: 'potencial', tipo: 'lj', m: '1', eps: '1', sigma: '1', E: '0,5', x0: '' } },
    { clave: 'fuerza-variable', nombre: 'Trabajo de una fuerza variable (gráfica F-x)', sc: { modo: 'fuerza', puntos: '0 0; 2 20; 6 20; 8 0; 10 −10', m: '4', v0: '0', t: '3' } },
  ];

  return { resolver, simular, leer, f, ejemplos };
})();
if (typeof module !== 'undefined') module.exports = Energia;
