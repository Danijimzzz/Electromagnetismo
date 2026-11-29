/* =====================================================================
   Choques y momento lineal: cálculo (sin DOM). Dos cuerpos que chocan en 1D
   o en 2D (esferas lisas): velocidades finales, momento lineal y energía.
     resolver(sc)  datos del formulario (texto) → { v1, v2, u1, u2, p0, p1, k0, k1, … , pasos }
                   lanza un Error con un mensaje para el usuario si falta o falla algo
     ejemplos      [{ clave, nombre, sc }] para el desplegable y Mis ejercicios
     f(x)          número con coma decimal y ·10<sup>n</sup>
   Modelo: la normal (línea de choque) forma el ángulo «th» con el eje x. Por la
   normal vale la restitución (u2n' − u1n' = e·(u1n − u2n)) y se conserva el
   momento; por la tangente no hay fuerza y cada velocidad se queda como estaba.
   Con th = 0 es el choque en una dimensión. En vez del ángulo se pueden dar los radios y el parámetro
   de impacto b (sc.normal = 'radios'): sen α = b/(r₁ + r₂) y θ = (ángulo de v⃗₁ − v⃗₂) + α. «Pegados» (perfectamente inelástico):
   los dos cuerpos acaban con la misma velocidad V = (m₁v₁ + m₂v₂)/(m₁ + m₂).
   Otros dos modos (sc.modo): «balistico» (péndulo balístico: la bala se queda dentro del bloque,
   V = m·v/(m+M), y el conjunto sube h = V²/2g; también al revés, de la altura o el ángulo a la
   velocidad de la bala) y «explosion» (un cuerpo se rompe en dos: se conserva el momento
   m·v = m₁·w₁ + m₂·w₂ y sale energía; se da w₁ o la energía liberada).
   La interfaz está en app.js y la prueba en pruebas/herramientas/choques.js.
   ===================================================================== */
const Choques = (() => {
  const f = (x, d = 4) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e6 || a < 1e-3 ? x.toExponential(d - 1).replace(/\.?0+e/, 'e').replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d));
    return s.replace('.', ',').replace('-', '−');
  };
  // acepta coma decimal, 3e8 y 3·10^8
  const leeNum = (s) => +String(s ?? '').trim().replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-').replace(/[·x×*]10\^?([+\-]?\d+)/i, 'e$1');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const Mayus = (s) => s[0].toUpperCase() + s.slice(1);
  function lee(sc, k, nom, { pos = false, def } = {}) {
    if (vacio(sc[k])) { if (def !== undefined) return def; throw new Error(`Falta ${nom}`); }
    const v = leeNum(sc[k]);
    if (!isFinite(v)) throw new Error(`${Mayus(nom)} debe ser un número`);
    if (pos && v <= 0) throw new Error(`${Mayus(nom)} debe ser mayor que 0`);
    return v;
  }
  const mod = (x, y) => Math.hypot(x, y), ang = (x, y) => (mod(x, y) < 1e-12 ? 0 : (Math.atan2(y, x) * 180) / Math.PI);
  const vec = (x, y) => `(${f(x)}, ${f(y)})`;

  function choque(sc) {
    const tipo = ['elastico', 'inelastico', 'pegados'].includes(sc.tipo) ? sc.tipo : 'elastico';
    const m1 = lee(sc, 'm1', 'la masa 1', { pos: true }), m2 = lee(sc, 'm2', 'la masa 2', { pos: true });
    const v1x = lee(sc, 'v1x', 'la velocidad 1', { def: 0 }), v1y = lee(sc, 'v1y', 'la velocidad 1 en y', { def: 0 });
    const v2x = lee(sc, 'v2x', 'la velocidad 2', { def: 0 }), v2y = lee(sc, 'v2y', 'la velocidad 2 en y', { def: 0 });
    const radios = sc.normal === 'radios', r1 = radios ? lee(sc, 'r1', 'el radio 1', { pos: true }) : 0, r2 = radios ? lee(sc, 'r2', 'el radio 2', { pos: true }) : 0, b = radios ? lee(sc, 'b', 'el parámetro de impacto', { def: 0 }) : 0;
    let th = radios ? 0 : lee(sc, 'th', 'el ángulo de la normal', { def: 0 }), alfa = 0;
    if (radios) {
      // normal = dirección de la velocidad relativa girada α, con sen α = b/(r₁ + r₂); b > 0: el centro 2 pasa a la izquierda de la trayectoria del 1
      const rx = v1x - v2x, ry = v1y - v2y, R = r1 + r2;
      if (mod(rx, ry) < 1e-12) throw new Error('Con la misma velocidad los cuerpos no se acercan: no hay choque');
      if (Math.abs(b) >= R - 1e-12) throw new Error('Los cuerpos no llegan a tocarse: el parámetro de impacto debe ser menor que r₁ + r₂');
      alfa = (Math.asin(b / R) * 180) / Math.PI; th = ang(rx, ry) + alfa;
    }
    const e = tipo === 'elastico' ? 1 : tipo === 'pegados' ? 0 : lee(sc, 'e', 'el coeficiente de restitución');
    if (e < 0 || e > 1) throw new Error('El coeficiente de restitución e debe estar entre 0 y 1');
    const M = m1 + m2, nx = Math.cos((th * Math.PI) / 180), ny = Math.sin((th * Math.PI) / 180), tx = -ny, ty = nx;
    const u1n = v1x * nx + v1y * ny, u2n = v2x * nx + v2y * ny, u1t = v1x * tx + v1y * ty, u2t = v2x * tx + v2y * ty;
    const dim2 = Math.abs(v1y) > 1e-12 || Math.abs(v2y) > 1e-12 || Math.abs(Math.sin((th * Math.PI) / 180)) > 1e-12;
    const pasos = [];
    pasos.push({ t: 'Datos', html: `$m_1 = ${f(m1)} "kg"$, $m_2 = ${f(m2)} "kg"$; $v⃗_1 = ${vec(v1x, v1y)} "m/s"$, $v⃗_2 = ${vec(v2x, v2y)} "m/s"$` });
    if (radios) pasos.push({ t: 'Ángulo de la normal a partir de los radios', html: `Al chocar, los centros están a $r_1 + r_2 = ${f(r1)} + ${f(r2)} = ${f(r1 + r2)} "m"$; con el parámetro de impacto $b = ${f(b)} "m"$ (distancia entre la trayectoria del centro 1 y el centro 2, vistas desde el cuerpo 2): $sin α = b/(r_1 + r_2) = ${f(b / (r1 + r2))}$, luego $α = ${f(alfa)}°$. La velocidad relativa $v⃗_1 − v⃗_2$ apunta a ${f(ang(v1x - v2x, v1y - v2y))}°, así que la normal está a $θ = ${f(ang(v1x - v2x, v1y - v2y))}° + ${f(alfa)}° = ${f(th)}°$` });
    let w1x, w1y, w2x, w2y;
    if (tipo === 'pegados') {
      const Vx = (m1 * v1x + m2 * v2x) / M, Vy = (m1 * v1y + m2 * v2y) / M;
      w1x = w2x = Vx; w1y = w2y = Vy;
      pasos.push({ t: 'Conservación del momento lineal', html: `Quedan unidos, con una sola velocidad: $m_1 v⃗_1 + m_2 v⃗_2 = (m_1 + m_2) V⃗$` });
      pasos.push({ t: 'Velocidad común', html: `$V_x = (${f(m1)}·${f(v1x)} + ${f(m2)}·${f(v2x)})/${f(M)} = ${f(Vx)} "m/s"$` + (dim2 ? `, $V_y = (${f(m1)}·${f(v1y)} + ${f(m2)}·${f(v2y)})/${f(M)} = ${f(Vy)} "m/s"$` : '') });
    } else {
      if (u1n - u2n <= 1e-12) throw new Error('Los cuerpos no se acercan según la normal del choque: no hay choque (cambia las velocidades o el ángulo)');
      const pn = m1 * u1n + m2 * u2n, w1n = (pn - m2 * e * (u1n - u2n)) / M, w2n = (pn + m1 * e * (u1n - u2n)) / M;
      w1x = w1n * nx + u1t * tx; w1y = w1n * ny + u1t * ty; w2x = w2n * nx + u2t * tx; w2y = w2n * ny + u2t * ty;
      if (dim2) pasos.push({ t: 'Componentes según la normal y la tangente', html: `Normal $n = (cos ${f(th)}°, sin ${f(th)}°)$: $u_{1n} = ${f(u1n)}$, $u_{2n} = ${f(u2n)}$ "m/s"; tangente: $u_{1t} = ${f(u1t)}$, $u_{2t} = ${f(u2t)}$ "m/s" (no cambian)` });
      pasos.push({ t: 'Momento lineal y restitución', html: `$m_1 u_{1n} + m_2 u_{2n} = m_1 w_{1n} + m_2 w_{2n}$ y $w_{2n} − w_{1n} = e (u_{1n} − u_{2n})$ con $e = ${f(e)}$${tipo === 'elastico' ? ' (elástico)' : ''}` });
      pasos.push({ t: 'Velocidades finales según la normal', html: `$w_{1n} = (${f(pn)} − ${f(m2)}·${f(e)}·${f(u1n - u2n)})/${f(M)} = ${f(w1n)} "m/s"$, $w_{2n} = (${f(pn)} + ${f(m1)}·${f(e)}·${f(u1n - u2n)})/${f(M)} = ${f(w2n)} "m/s"$` });
    }
    const p0x = m1 * v1x + m2 * v2x, p0y = m1 * v1y + m2 * v2y, p1x = m1 * w1x + m2 * w2x, p1y = m1 * w1y + m2 * w2y;
    const k0 = 0.5 * m1 * (v1x * v1x + v1y * v1y) + 0.5 * m2 * (v2x * v2x + v2y * v2y), k1 = 0.5 * m1 * (w1x * w1x + w1y * w1y) + 0.5 * m2 * (w2x * w2x + w2y * w2y);
    pasos.push({ t: 'Velocidades finales', html: `$w⃗_1 = ${vec(w1x, w1y)} "m/s"$, $|w⃗_1| = ${f(mod(w1x, w1y))} "m/s"$; $w⃗_2 = ${vec(w2x, w2y)} "m/s"$, $|w⃗_2| = ${f(mod(w2x, w2y))} "m/s"$` });
    pasos.push({ t: 'Momento lineal total', html: `Antes $p⃗ = ${vec(p0x, p0y)} "kg·m/s"$; después $p⃗ = ${vec(p1x, p1y)} "kg·m/s"$ (se conserva)` });
    pasos.push({ t: 'Energía cinética', html: `Antes $K = ${f(k0)} "J"$; después $K = ${f(k1)} "J"$; se pierde $ΔK = ${f(k0 - k1)} "J"$ (${f(k0 > 0 ? ((k0 - k1) / k0) * 100 : 0)} %)` });
    return { tipo, dim2, radios, r1, r2, b, alfa, m1, m2, v1: [v1x, v1y], v2: [v2x, v2y], w1: [w1x, w1y], w2: [w2x, w2y], th, e, p0: [p0x, p0y], p1: [p1x, p1y], k0, k1, perdida: k0 - k1, pasos };
  }

  /* ---------- Péndulo balístico ---------- */
  function balistico(sc) {
    const m = lee(sc, 'm', 'la masa de la bala', { pos: true }), M = lee(sc, 'M', 'la masa del bloque', { pos: true }), L = lee(sc, 'L', 'la longitud del péndulo', { pos: true });
    const g = lee(sc, 'g', 'la gravedad', { pos: true, def: 9.8 }), inc = sc.inc === 'v' ? 'v' : 'h', mt = m + M;
    const pasos = [{ t: 'Datos', html: `Bala $m = ${f(m)} "kg"$, bloque $M = ${f(M)} "kg"$, longitud $L = ${f(L)} "m"$, $g = ${f(g)} "m/s"^2$` }];
    let v, V, h, th;
    if (inc === 'h') {
      v = lee(sc, 'v', 'la velocidad de la bala', { pos: true });
      V = (m * v) / mt; h = (V * V) / (2 * g);
      pasos.push({ t: 'Choque (la bala se incrusta)', html: `Se conserva el momento: $m v = (m + M) V$, luego $V = ${f(m)}·${f(v)}/${f(mt)} = ${f(V)} "m/s"$` });
      pasos.push({ t: 'Subida (se conserva la energía)', html: `$½ (m + M) V^2 = (m + M) g h$, luego $h = V^2/(2g) = ${f(V)}^2/(2·${f(g)}) = ${f(h)} "m"$` });
    } else {
      const dato = sc.medida === 'th' ? 'th' : 'h';
      if (dato === 'h') h = lee(sc, 'h', 'la altura alcanzada', { pos: true }); else { th = lee(sc, 'th', 'el ángulo alcanzado', { pos: true }); if (th > 180) throw new Error('El ángulo no puede pasar de 180°'); h = L * (1 - Math.cos((th * Math.PI) / 180)); }
      V = Math.sqrt(2 * g * h); v = (V * mt) / m;
      if (dato === 'th') pasos.push({ t: 'Altura que sube', html: `$h = L (1 − cos θ) = ${f(L)}·(1 − cos ${f(th)}°) = ${f(h)} "m"$` });
      pasos.push({ t: 'Velocidad justo después del choque', html: `$½ (m + M) V^2 = (m + M) g h$, luego $V = √(2 g h) = √(2·${f(g)}·${f(h)}) = ${f(V)} "m/s"$` });
      pasos.push({ t: 'Velocidad de la bala', html: `$m v = (m + M) V$, luego $v = (m + M) V/m = ${f(mt)}·${f(V)}/${f(m)} = ${f(v)} "m/s"$` });
    }
    if (h > 2 * L + 1e-9) throw new Error('El conjunto subiría más de 2L: daría la vuelta completa; reduce la velocidad o alarga el péndulo');
    const cos = 1 - h / L; th = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    if (inc === 'h') pasos.push({ t: 'Ángulo del péndulo', html: `$cos θ = 1 − h/L = 1 − ${f(h)}/${f(L)} = ${f(cos)}$, luego $θ = ${f(th)}°$` + (h > L ? ' (supera la horizontal: con una cuerda se aflojaría; con una varilla rígida no)' : '') });
    const k0 = 0.5 * m * v * v, k1 = 0.5 * mt * V * V;
    pasos.push({ t: 'Energía', html: `Antes $K = ½ m v^2 = ${f(k0)} "J"$; justo después del choque $K = ${f(k1)} "J"$: se pierde $ΔK = ${f(k0 - k1)} "J"$, la fracción $M/(m + M) = ${f(((k0 - k1) / k0) * 100)} %$ (deformación y calor al incrustarse)` });
    return { modo: 'balistico', inc, m, M, L, g, v, V, h, th, k0, k1, perdida: k0 - k1, pasos };
  }

  /* ---------- Explosión en dos fragmentos ---------- */
  function explosion(sc) {
    const m1 = lee(sc, 'm1', 'la masa del fragmento 1', { pos: true }), m2 = lee(sc, 'm2', 'la masa del fragmento 2', { pos: true });
    const vx = lee(sc, 'vx', 'la velocidad del cuerpo en x', { def: 0 }), vy = lee(sc, 'vy', 'la velocidad del cuerpo en y', { def: 0 }), M = m1 + m2, dato = sc.dato === 'E' ? 'E' : 'w';
    const pasos = [{ t: 'Datos', html: `Fragmentos $m_1 = ${f(m1)} "kg"$ y $m_2 = ${f(m2)} "kg"$ (el cuerpo entero, $m = ${f(M)} "kg"$, va a $v⃗ = ${vec(vx, vy)} "m/s"$)` }];
    let w1x, w1y, w2x, w2y, E;
    const k0 = 0.5 * M * (vx * vx + vy * vy);
    if (dato === 'w') {
      w1x = lee(sc, 'w1x', 'la velocidad del fragmento 1 en x', { def: 0 }); w1y = lee(sc, 'w1y', 'la velocidad del fragmento 1 en y', { def: 0 });
      w2x = (M * vx - m1 * w1x) / m2; w2y = (M * vy - m1 * w1y) / m2;
      pasos.push({ t: 'Conservación del momento', html: `$m v⃗ = m_1 w⃗_1 + m_2 w⃗_2$ con $w⃗_1 = ${vec(w1x, w1y)} "m/s"$` });
      pasos.push({ t: 'Velocidad del fragmento 2', html: `$w⃗_2 = (m v⃗ − m_1 w⃗_1)/m_2 = ${vec(w2x, w2y)} "m/s"$, $|w⃗_2| = ${f(mod(w2x, w2y))} "m/s"$` });
    } else {
      E = lee(sc, 'E', 'la energía liberada', { pos: true }); const a = lee(sc, 'ang', 'el ángulo del fragmento 1', { def: 0 }) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
      const mu = (m1 * m2) / M, p = Math.sqrt(2 * mu * E);
      w1x = vx + (p / m1) * ux; w1y = vy + (p / m1) * uy; w2x = vx - (p / m2) * ux; w2y = vy - (p / m2) * uy;
      pasos.push({ t: 'En el sistema del centro de masas', html: `Los dos fragmentos salen con momentos iguales y opuestos $p$, y $E = p^2/(2μ)$ con $μ = m_1 m_2/(m_1 + m_2) = ${f(mu)} "kg"$: $p = √(2 μ E) = ${f(p)} "kg·m/s"$` });
      pasos.push({ t: 'Velocidades finales', html: `$w⃗_1 = v⃗ + (p/m_1) û = ${vec(w1x, w1y)} "m/s"$ y $w⃗_2 = v⃗ − (p/m_2) û = ${vec(w2x, w2y)} "m/s"$ (con $û$ a ${f(sc.ang ? leeNum(sc.ang) : 0)}°)` });
    }
    const k1 = 0.5 * m1 * (w1x * w1x + w1y * w1y) + 0.5 * m2 * (w2x * w2x + w2y * w2y), liberada = Math.max(0, k1 - k0); // con el momento conservado nunca baja de 0
    pasos.push({ t: 'Energía liberada', html: `Antes $K = ${f(k0)} "J"$; después $K = ${f(k1)} "J"$: la explosión libera $E = ${f(liberada)} "J"$ (el momento total se conserva: $p⃗ = ${vec(M * vx, M * vy)} "kg·m/s"$)` });
    return { modo: 'explosion', dato, m1, m2, M, v: [vx, vy], w1: [w1x, w1y], w2: [w2x, w2y], k0, k1, liberada, p: [M * vx, M * vy], pasos };
  }

  const resolver = (sc) => (sc.modo === 'balistico' ? balistico(sc) : sc.modo === 'explosion' ? explosion(sc) : choque(sc));

  const ejemplos = [
    { clave: 'elastico-1d', nombre: 'Elástico en 1D: 2 kg a 3 m/s contra 1 kg en reposo', sc: { tipo: 'elastico', m1: '2', v1x: '3', v1y: '0', m2: '1', v2x: '0', v2y: '0', th: '0', e: '1' } },
    { clave: 'coches', nombre: 'Coches que quedan pegados (1000 kg a 20 m/s y 1500 kg parado)', sc: { tipo: 'pegados', m1: '1000', v1x: '20', v1y: '0', m2: '1500', v2x: '0', v2y: '0', th: '0', e: '0' } },
    { clave: 'inelastico-1d', nombre: 'Inelástico en 1D con e = 0,5 y sentidos opuestos', sc: { tipo: 'inelastico', m1: '1', v1x: '4', v1y: '0', m2: '1', v2x: '-2', v2y: '0', th: '0', e: '0,5' } },
    { clave: 'balistico', nombre: 'Péndulo balístico: bala de 10 g a 400 m/s en un bloque de 2 kg', sc: { modo: 'balistico', inc: 'h', m: '0,01', M: '2', L: '1,5', g: '9,8', v: '400' } },
    { clave: 'balistico-medida', nombre: 'Péndulo balístico al revés: el bloque sube 20 cm', sc: { modo: 'balistico', inc: 'v', medida: 'h', m: '0,008', M: '1,5', L: '1', g: '9,8', h: '0,2' } },
    { clave: 'explosion-vel', nombre: 'Explosión: 6 kg que se rompen en 2 kg y 4 kg (el pequeño sale a 12 m/s)', sc: { modo: 'explosion', dato: 'w', m1: '2', m2: '4', vx: '0', vy: '0', w1x: '12', w1y: '0' } },
    { clave: 'explosion-energia', nombre: 'Explosión que libera 600 J en un cuerpo en movimiento', sc: { modo: 'explosion', dato: 'E', m1: '1', m2: '3', vx: '5', vy: '0', E: '600', ang: '90' } },
    { clave: 'billar-radios', nombre: 'Billar con radios: dos bolas de 3 cm que chocan con parámetro de impacto 3 cm', sc: { tipo: 'elastico', normal: 'radios', m1: '0,17', v1x: '2', v1y: '0', m2: '0,17', v2x: '0', v2y: '0', r1: '0,03', r2: '0,03', b: '0,03', th: '0', e: '1' } },
    { clave: 'billar-radios-desiguales', nombre: 'Bola grande contra pequeña, rozando por el otro lado (b negativo)', sc: { tipo: 'inelastico', normal: 'radios', m1: '0,3', v1x: '3', v1y: '0', m2: '0,1', v2x: '0', v2y: '0', r1: '0,04', r2: '0,02', b: '-0,03', th: '0', e: '0,8' } },
    { clave: 'billar', nombre: 'Billar: bola contra otra parada, normal a 30°', sc: { tipo: 'elastico', m1: '0,17', v1x: '2', v1y: '0', m2: '0,17', v2x: '0', v2y: '0', th: '30', e: '1' } },
  ];

  return { resolver, ejemplos, f };
})();
if (typeof module !== 'undefined') module.exports = Choques;
