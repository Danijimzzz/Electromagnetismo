/* =====================================================================
   Física moderna (sin DOM): efecto fotoeléctrico (energía del fotón,
   trabajo de extracción, energía cinética máxima, potencial de frenado y
   frecuencia umbral), longitud de onda de De Broglie, y relatividad
   especial: factor de Lorentz, dilatación del tiempo, contracción de
   longitudes y energía relativista. Constantes del temario:
   h = 6,626·10⁻³⁴ J·s, c = 3·10⁸ m/s, e = 1,602·10⁻¹⁹ C. Formato y
   lectura de campos de calculadora.js; interfaz en fisica-moderna/app.js.
     resolver(sc)  { modo: 'fotoelectrico' | 'debroglie' | 'dilatacion' | 'contraccion' | 'energia', … } → { …, pasos }
   ===================================================================== */
const FisicaModerna = (() => {
  const K = typeof Calculadora !== 'undefined' ? Calculadora : require('../calculadora.js');
  const { lee } = K;
  // como Calculadora.f, pero con ·10ⁿ desde 10⁵ y sin redondear a 0 los números diminutos (10⁻³⁴ J·s)
  const f = (x, d = 4) => {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    const s = a >= 1e5 || a < 1e-3 ? x.toExponential(d - 1).replace(/\.?0+e/, 'e').replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d));
    return s.replace('.', ',').replace('-', '−');
  };
  const H = 6.626e-34, C = 3e8, E = 1.602e-19, MEV = 1.602e-13;
  const MODOS = { fotoelectrico: 'Efecto fotoeléctrico', debroglie: 'Longitud de onda de De Broglie', dilatacion: 'Dilatación del tiempo', contraccion: 'Contracción de longitudes', energia: 'Energía y momento relativistas', compton: 'Dispersión Compton', bohr: 'Átomo de Bohr: niveles y series', desintegracion: 'Desintegración radiactiva' };
  // trabajo de extracción en eV
  const METALES = { cesio: ['Cesio', 2.14], potasio: ['Potasio', 2.3], sodio: ['Sodio', 2.28], calcio: ['Calcio', 2.87], zinc: ['Zinc', 4.33], cobre: ['Cobre', 4.7], plata: ['Plata', 4.73], platino: ['Platino', 5.65], otro: ['Otro', null] };
  // masa en kg
  const PARTICULAS = { electron: ['Electrón', 9.109e-31], proton: ['Protón', 1.673e-27], neutron: ['Neutrón', 1.675e-27], otra: ['Otra', null] };
  const n = (x, d = 4) => f(x, d);
  // β = v/c, de una velocidad en fracción de c o en m/s
  function beta(sc) {
    const ms = sc.uv === 'ms', v = lee(sc, 'v', 'la velocidad', { min: 0, minEx: true });
    const b = ms ? v / C : v;
    if (b >= 1) throw new Error(ms ? 'La velocidad tiene que ser menor que la de la luz, 3·10^8 m/s' : 'v/c tiene que ser menor que 1');
    return { b, v: b * C, ms };
  }
  const lorentz = (b) => 1 / Math.sqrt(1 - b * b);
  // γ − 1 sin restar números casi iguales (para velocidades pequeñas)
  const gm1 = (b) => { const r = Math.sqrt(1 - b * b); return (b * b) / (r * (1 + r)); };
  const pasoGamma = (b, g, ms) => ({ t: 'Factor de Lorentz', html: `${ms ? `$β = v/c = {${n(b * C, 5)}}/{3·10^8} = ${n(b, 6)}$. ` : ''}$γ = 1/√(1 − β^2) = 1/√(1 − ${n(b, 6)}^2) = ${b < 0.01 ? `1 + ${n(gm1(b), 5)}` : n(g, 6)}$${b < 0.01 ? ' (apenas distinto de 1)' : ''}` });

  function fotoelectrico(sc) {
    const met = METALES[sc.metal] ? sc.metal : 'sodio', W = met === 'otro' ? lee(sc, 'W', 'el trabajo de extracción', { min: 0, minEx: true }) : METALES[met][1];
    const x = lee(sc, 'valor', sc.dato === 'f' ? 'la frecuencia' : sc.dato === 'E' ? 'la energía del fotón' : 'la longitud de onda', { min: 0, minEx: true });
    const fr = sc.dato === 'f' ? x : sc.dato === 'E' ? (x * E) / H : C / (x * 1e-9), lam = C / fr, Ef = H * fr, Ev = Ef / E, f0 = (W * E) / H, lam0 = C / f0, pasos = [];
    pasos.push({ t: 'Energía del fotón', html: sc.dato === 'f' ? `$E = h f = 6,626·10^{−34} · ${n(fr, 5)} = ${n(Ef, 5)} "J"$ = ${n(Ev, 5)} eV` : sc.dato === 'E' ? `$E = ${n(x, 5)} "eV"$ = ${n(Ef, 5)} J, con $f = E/h = ${n(fr, 5)} "Hz"$` : `$E = h c/λ = {6,626·10^{−34} · 3·10^8}/{${n(x, 5)}·10^{−9}} = ${n(Ef, 5)} "J"$ = ${n(Ev, 5)} eV` });
    pasos.push({ t: 'Umbral del metal', html: `${met === 'otro' ? 'El metal' : `El ${METALES[met][0].toLowerCase()}`} tiene $W_0 = ${n(W, 4)} "eV"$ = ${n(W * E, 4)} J. Frecuencia umbral: $f_0 = W_0/h = ${n(f0, 4)} "Hz"$; longitud de onda umbral: $λ_0 = c/f_0 = ${n(lam0 * 1e9, 4)} "nm"$.` });
    if (Ev < W) {
      pasos.push({ t: 'No hay efecto fotoeléctrico', html: `$E = ${n(Ev, 4)} "eV" < W_0 = ${n(W, 4)} "eV"$ ($f < f_0$): ningún fotón tiene energía para arrancar un electrón, por mucha intensidad que tenga la luz. Hace falta una longitud de onda menor que ${n(lam0 * 1e9, 4)} nm.` });
      return { modo: 'fotoelectrico', met, W, fr, lam, Ef, Ev, f0, lam0, emite: false, Ec: 0, pasos };
    }
    const Ec = Ev - W, EcJ = Ec * E, vmax = Math.sqrt((2 * EcJ) / PARTICULAS.electron[1]);
    pasos.push({ t: 'Energía cinética máxima', html: `Ecuación de Einstein: $E_{c,máx} = h f − W_0 = ${n(Ev, 5)} − ${n(W, 4)} = ${n(Ec, 4)} "eV"$ = ${n(EcJ, 4)} J` });
    pasos.push({ t: 'Velocidad máxima de los electrones', html: `$v_{máx} = √(2 E_{c,máx}/m_e) = √({2 · ${n(EcJ, 4)}}/{9,109·10^{−31}}) = ${n(vmax, 4)} "m/s"$` });
    pasos.push({ t: 'Potencial de frenado', html: `$e V_0 = E_{c,máx}$, así que $V_0 = ${n(Ec, 4)} "V"$: con esa tensión en contra, ni los electrones más rápidos llegan al otro electrodo.` });
    return { modo: 'fotoelectrico', met, W, fr, lam, Ef, Ev, f0, lam0, emite: true, Ec, EcJ, vmax, V0: Ec, pasos };
  }

  function debroglie(sc) {
    const pa = PARTICULAS[sc.particula] ? sc.particula : 'electron', m = pa === 'otra' ? lee(sc, 'm', 'la masa', { min: 0, minEx: true }) : PARTICULAS[pa][1], E0 = m * C * C, pasos = [];
    let p, Ec, b;
    if (sc.dato === 'v') {
      ({ b } = beta(sc)); const g = lorentz(b);
      p = g * m * b * C; Ec = gm1(b) * E0;
      pasos.push({ t: 'Momento lineal', html: b < 0.1 ? `$p = m v = ${n(m)} · ${n(b * C, 5)} = ${n(p, 5)} "kg·m/s"$` : `Con $v = ${n(b, 4)} c$ hay que usar la relatividad: $γ = ${n(g, 5)}$ y $p = γ m v = ${n(p, 5)} "kg·m/s"$` });
    } else {
      const ev = lee(sc, 'valor', sc.dato === 'V' ? 'la tensión' : 'la energía cinética', { min: 0, minEx: true });
      Ec = ev * E;
      if (pa === 'otra' && sc.dato === 'V') throw new Error('Para acelerar con una tensión hace falta la carga: elige electrón o protón');
      if (pa === 'neutron' && sc.dato === 'V') throw new Error('El neutrón no tiene carga: no se acelera con una tensión');
      p = Math.sqrt(Ec * Ec + 2 * Ec * E0) / C; b = (p * C) / (Ec + E0);
      const pc = Math.sqrt(2 * m * Ec);
      pasos.push({ t: sc.dato === 'V' ? 'Energía que gana al acelerarse' : 'Energía cinética', html: sc.dato === 'V' ? `$E_c = q V = ${n(ev, 5)} "eV"$ = ${n(Ec, 5)} J` : `$E_c = ${n(ev, 5)} "eV"$ = ${n(Ec, 5)} J` });
      pasos.push({ t: 'Momento lineal', html: Ec < 0.01 * E0 ? `$p = √(2 m E_c) = √(2 · ${n(m)} · ${n(Ec, 5)}) = ${n(p, 5)} "kg·m/s"$` : `La energía no es pequeña frente a $m c^2$ (${n(E0 / MEV, 4)} MeV): $p = √(E_c^2 + 2 E_c m c^2)/c = ${n(p, 5)} "kg·m/s"$ (sin relatividad saldría ${n(pc, 5)}).` });
    }
    const lam = H / p;
    pasos.push({ t: 'Longitud de onda de De Broglie', html: `$λ = h/p = {6,626·10^{−34}}/{${n(p, 5)}} = ${n(lam, 4)} "m"$${lam < 1e-6 && lam > 1e-12 ? ` = ${n(lam * 1e9, 4)} nm` : ''}` });
    pasos.push({ t: 'Qué significa', html: lam > 1e-11 && lam < 1e-8 ? 'Es del tamaño de la distancia entre los átomos de un cristal: estos electrones se difractan, como los rayos X. Así funciona el microscopio electrónico.' : lam < 1e-20 ? 'Es muchísimo más pequeña que un núcleo atómico: en un objeto así no se nota ningún efecto de onda.' : 'Comparada con el tamaño de lo que la rodea, decide si se notan efectos de onda (difracción) o no.' });
    return { modo: 'debroglie', pa, m, p, Ec, b, lam, pasos };
  }

  function dilatacion(sc) {
    const { b, ms } = beta(sc), g = lorentz(b), t0 = lee(sc, 't0', 'el tiempo propio', { min: 0, minEx: true }), t = g * t0, dif = gm1(b) * t0, pasos = [pasoGamma(b, g, ms)];
    pasos.push({ t: 'Tiempo dilatado', html: `$Δt = γ Δt_0 = ${n(g, 6)} · ${n(t0, 5)} = ${n(t, 5)} "s"$: lo que dura en el sistema que ve moverse el reloj es ${n(g, 4)} veces lo que marca el propio reloj.` });
    pasos.push({ t: 'Diferencia entre los dos relojes', html: `$Δt − Δt_0 = (γ − 1) Δt_0 = ${n(gm1(b), 5)} · ${n(t0, 5)} = ${n(dif, 5)} "s"$${b < 0.01 ? ': con velocidades pequeñas la diferencia es diminuta, pero un reloj atómico la nota' : ''}.` });
    const d0 = b * C * t0, d = b * C * t;
    pasos.push({ t: 'Distancia recorrida', html: `Sin relatividad recorrería $v Δt_0 = ${n(d0, 4)} "m"$; con la dilatación, $v Δt = ${n(b * C, 5)} · ${n(t, 5)} = ${n(d, 4)} "m"$.` });
    return { modo: 'dilatacion', b, g, t0, t, dif, d0, d, pasos };
  }

  function contraccion(sc) {
    const { b, ms } = beta(sc), g = lorentz(b), L0 = lee(sc, 'L0', 'la longitud propia', { min: 0, minEx: true }), L = L0 / g, pasos = [pasoGamma(b, g, ms)];
    pasos.push({ t: 'Longitud contraída', html: `$L = L_0/γ = L_0 √(1 − β^2) = ${n(L0, 5)}/${n(g, 6)} = ${n(L, 5)} "m"$: se acorta un ${n(100 * (1 - 1 / g), 4)} %, solo en la dirección del movimiento.` });
    return { modo: 'contraccion', b, g, L0, L, pasos };
  }

  function energia(sc) {
    const pa = PARTICULAS[sc.particula] ? sc.particula : 'electron', m = pa === 'otra' ? lee(sc, 'm', 'la masa', { min: 0, minEx: true }) : PARTICULAS[pa][1];
    const { b, ms } = beta(sc), g = lorentz(b), E0 = m * C * C, Et = g * E0, Ec = gm1(b) * E0, p = g * m * b * C, Ecl = 0.5 * m * (b * C) ** 2, pasos = [pasoGamma(b, g, ms)];
    pasos.push({ t: 'Energía en reposo', html: `$E_0 = m c^2 = ${n(m)} · (3·10^8)^2 = ${n(E0, 5)} "J"$ = ${n(E0 / MEV, 5)} MeV` });
    pasos.push({ t: 'Energía total y cinética', html: `$E = γ m c^2 = ${n(Et, 5)} "J"$ y $E_c = (γ − 1) m c^2 = ${n(Ec, 5)} "J"$ = ${n(Ec / MEV, 5)} MeV. Con la fórmula clásica, $m v^2/2$, saldría ${n(Ecl, 5)} J (${n(100 * (Ecl / Ec - 1), 3)} %).` });
    pasos.push({ t: 'Momento lineal', html: `$p = γ m v = ${n(p, 5)} "kg·m/s"$, y se cumple $E^2 = (p c)^2 + (m c^2)^2$.` });
    return { modo: 'energia', pa, m, b, g, E0, Et, Ec, p, Ecl, pasos };
  }

  // Compton: Δλ = (h/m_e c)(1 − cos θ); λ' = λ + Δλ; el electrón se lleva la energía que pierde el fotón
  const ME = 9.109e-31, LC = H / (ME * C);
  function compton(sc) {
    const lam = lee(sc, 'lambda', 'la longitud de onda', { min: 0, minEx: true }) * 1e-12, th = lee(sc, 'theta', 'el ángulo', { min: 0, max: 180 }), cs = Math.cos((th * Math.PI) / 180);
    const dl = LC * (1 - cs), lam2 = lam + dl, E1 = (H * C) / lam, E2 = (H * C) / lam2, Ee = E1 - E2, pasos = [];
    pasos.push({ t: 'Longitud de onda de Compton', html: `$λ_C = h/(m_e c) = {6,626·10^{−34}}/{9,109·10^{−31} · 3·10^8} = ${n(LC * 1e12, 5)} "pm"$` });
    pasos.push({ t: 'Aumento de la longitud de onda', html: `$Δλ = λ_C (1 − cos θ) = ${n(LC * 1e12, 5)} (1 − cos ${n(th, 4)}°) = ${n(dl * 1e12, 5)} "pm"$, y $λ' = λ + Δλ = ${n(lam * 1e12, 5)} + ${n(dl * 1e12, 5)} = ${n(lam2 * 1e12, 5)} "pm"$` });
    pasos.push({ t: 'Energía del fotón antes y después', html: `$E = h c/λ = ${n(E1 / E, 5)} "eV"$ y $E' = h c/λ' = ${n(E2 / E, 5)} "eV"$` });
    pasos.push({ t: 'Energía que se lleva el electrón', html: `$E_c = E − E' = ${n(Ee / E, 5)} "eV"$ = ${n(Ee, 5)} J (${n((100 * Ee) / E1, 4)} % de la energía del fotón). ${th === 0 ? 'Con θ = 0 el fotón sigue de largo y no cede nada.' : th === 180 ? 'Con θ = 180° el fotón rebota hacia atrás y cede lo máximo.' : 'Cuanto más se desvía el fotón, más energía cede.'}` });
    return { modo: 'compton', lam, th, dl, lam2, E1, E2, Ee, LC, pasos };
  }

  // Bohr: E_n = −13,6/n² eV; 1/λ = R (1/n₁² − 1/n₂²) con R = 1,097·10⁷ m⁻¹
  const RY = 13.6, RH = 1.097e7, SERIES = { 1: 'Lyman', 2: 'Balmer', 3: 'Paschen', 4: 'Brackett', 5: 'Pfund' };
  function bohr(sc) {
    const ni = lee(sc, 'ni', 'el nivel inicial', { min: 2, entero: true }), nf = lee(sc, 'nf', 'el nivel final', { min: 1, entero: true });
    if (nf >= ni) throw new Error('Para emitir un fotón el nivel final tiene que ser menor que el inicial');
    if (ni > 50) throw new Error('Usa niveles hasta n = 50');
    const Ei = -RY / (ni * ni), Ef = -RY / (nf * nf), dE = Ei - Ef, lam = (H * C) / (dE * E), f1 = (dE * E) / H, lam2 = 1 / (RH * (1 / (nf * nf) - 1 / (ni * ni))), r = (k) => 0.0529 * k * k, pasos = [];
    pasos.push({ t: 'Energía de cada nivel', html: `$E_n = −13,6/n^2$ eV: $E_{${ni}} = −13,6/${ni}^2 = ${n(Ei, 5)} "eV"$ y $E_{${nf}} = −13,6/${nf}^2 = ${n(Ef, 5)} "eV"$` });
    pasos.push({ t: 'Energía del fotón emitido', html: `$ΔE = E_{${ni}} − E_{${nf}} = ${n(dE, 5)} "eV"$ = ${n(dE * E, 5)} J` });
    pasos.push({ t: 'Longitud de onda y frecuencia', html: `$λ = h c/ΔE = ${n(lam * 1e9, 5)} "nm"$ (con Rydberg, $1/λ = R(1/${nf}^2 − 1/${ni}^2)$, sale ${n(lam2 * 1e9, 5)} nm) y $f = c/λ = ${n(f1, 4)} "Hz"$` });
    const serie = SERIES[nf] || `n = ${nf}`;
    pasos.push({ t: 'Serie espectral', html: `Un salto al nivel ${nf} es de la serie ${SERIES[nf] ? `de ${serie}` : serie}${nf === 1 ? ' (ultravioleta)' : nf === 2 ? ' (la única visible)' : nf >= 3 ? ' (infrarrojo)' : ''}. Radio de la órbita: $r_{${ni}} = 0,0529 · ${ni}^2 = ${n(r(ni), 4)} "nm"$ → $r_{${nf}} = ${n(r(nf), 4)} "nm"$.` });
    return { modo: 'bohr', ni, nf, Ei, Ef, dE, lam, f: f1, serie, pasos };
  }

  // Desintegración: N = N₀ e^{−λt}, λ = ln 2/T½
  const UT = { s: ['s', 1], min: ['min', 60], h: ['h', 3600], d: ['días', 86400], a: ['años', 3.156e7] };
  function desintegracion(sc) {
    const u = UT[sc.ut] ? sc.ut : 's', k = UT[u][1], T = lee(sc, 'T', 'el periodo de semidesintegración', { min: 0, minEx: true }) * k, N0 = lee(sc, 'N0', 'el número inicial de núcleos', { min: 0, minEx: true }), pasos = [];
    const la = Math.LN2 / T, tau = 1 / la; let t, N;
    if (sc.dato === 'N') { N = lee(sc, 'valor', 'el número de núcleos que quedan', { min: 0, minEx: true }); if (N > N0) throw new Error('No pueden quedar más núcleos que al principio'); t = Math.log(N0 / N) / la; }
    else { t = lee(sc, 'valor', 'el tiempo', { min: 0 }) * k; N = N0 * Math.exp(-la * t); }
    const A0 = la * N0, A = la * N, nT = t / T;
    pasos.push({ t: 'Constante de desintegración', html: `$λ = ln 2/T_{1/2} = 0,6931/${n(T, 5)} = ${n(la, 5)} "s"^{−1}$; vida media $τ = 1/λ = ${n(tau / k, 5)}$ ${UT[u][0]}` });
    pasos.push({ t: sc.dato === 'N' ? 'Tiempo hasta quedar esos núcleos' : 'Núcleos que quedan', html: sc.dato === 'N' ? `$t = (1/λ) ln(N_0/N) = ${n(tau, 5)} · ln(${n(N0, 4)}/${n(N, 4)}) = ${n(t, 5)} "s"$ = ${n(t / k, 5)} ${UT[u][0]} (${n(nT, 4)} periodos)` : `$N = N_0 e^{−λ t} = ${n(N0, 4)} · e^{−${n(la * t, 5)}} = ${n(N, 5)}$ (han pasado ${n(nT, 4)} periodos: $N = N_0/2^{${n(nT, 4)}}$)` });
    pasos.push({ t: 'Núcleos desintegrados y fracción', html: `Se han desintegrado $N_0 − N = ${n(N0 - N, 5)}$ núcleos, el ${n((100 * (N0 - N)) / N0, 5)} %; quedan el ${n((100 * N) / N0, 5)} %.` });
    pasos.push({ t: 'Actividad', html: `$A = λ N$: $A_0 = ${n(A0, 5)} "Bq"$ y $A = ${n(A, 5)} "Bq"$ (1 Bq = una desintegración por segundo; 1 Ci = 3,7·10^{10} Bq, así que $A_0$ = ${n(A0 / 3.7e10, 4)} Ci)` });
    return { modo: 'desintegracion', ut: u, k, T, la, tau, N0, N, t, nT, A0, A, pasos };
  }

  const R = { fotoelectrico, debroglie, dilatacion, contraccion, energia, compton, bohr, desintegracion };
  const resolver = (sc) => (R[sc.modo] || fotoelectrico)(sc);

  const ejemplos = [
    { clave: 'sodio', nombre: 'Luz violeta de 400 nm sobre sodio', sc: { modo: 'fotoelectrico', dato: 'lambda', valor: '400', metal: 'sodio' } },
    { clave: 'cobre', nombre: 'Luz roja sobre cobre: no arranca electrones', sc: { modo: 'fotoelectrico', dato: 'lambda', valor: '650', metal: 'cobre' } },
    { clave: 'electron', nombre: 'Electrón acelerado con 100 V', sc: { modo: 'debroglie', particula: 'electron', dato: 'V', valor: '100' } },
    { clave: 'pelota', nombre: 'Una pelota de tenis de 150 g a 40 m/s', sc: { modo: 'debroglie', particula: 'otra', m: '0,15', dato: 'v', uv: 'ms', v: '40' } },
    { clave: 'muon', nombre: 'Muones de los rayos cósmicos a 0,998c', sc: { modo: 'dilatacion', uv: 'c', v: '0,998', t0: '2,2e-6' } },
    { clave: 'nave', nombre: 'Una nave de 100 m a 0,8c', sc: { modo: 'contraccion', uv: 'c', v: '0,8', L0: '100' } },
    { clave: 'compton', nombre: 'Rayos X de 3 pm dispersados a 90°', sc: { modo: 'compton', lambda: '3', theta: '90' } },
    { clave: 'balmer', nombre: 'Línea H-alfa del hidrógeno (3 → 2)', sc: { modo: 'bohr', ni: '3', nf: '2' } },
    { clave: 'carbono', nombre: 'Carbono-14 (5730 años): ¿cuánto queda tras 10 000 años?', sc: { modo: 'desintegracion', ut: 'a', T: '5730', N0: '1e12', dato: 't', valor: '10000' } },
    { clave: 'proton', nombre: 'Protón a 0,9c', sc: { modo: 'energia', particula: 'proton', uv: 'c', v: '0,9' } },
  ];

  return { resolver, ejemplos, MODOS, UT, SERIES, METALES, PARTICULAS, H, C, E, lorentz, f };
})();
if (typeof module !== 'undefined') module.exports = FisicaModerna;
