/* =====================================================================
   Óptica geométrica de lentes delgadas y espejos esféricos (sin DOM), en aproximación
   paraxial y con la convención «real es positivo»: 1/s + 1/s′ = 1/f, m = −s′/s.
   f > 0 en la lente convergente y el espejo cóncavo, f < 0 en la divergente y el convexo;
   s > 0 es un objeto real (delante del elemento) y s′ > 0 una imagen real (detrás de la
   lente o delante del espejo). La interfaz está en app.js y la prueba en
   pruebas/herramientas/optica.js.
     resolver(sc)  { tipo, f, s, h } (texto) → { fs, sp, m, hp, real, derecha, tam, pasos, … }
     resolver(sc) con sc.modo = 'sistema': varias lentes seguidas (sc.datos: una línea por lente,
                   «tipo f separación»); la imagen de cada una es el objeto de la siguiente y se
                   comprueba con las matrices de rayos (ABCD).
     resolver(sc) con sc.modo = 'refraccion': ley de Snell con ángulo crítico y ángulo de Brewster
                   (sc.sub = 'snell': n1, n2, θ1) o prisma (sc.sub = 'prisma': ápice A, índice n, θ1)
                   con la desviación, la mínima y el ángulo de incidencia por debajo del cual no sale luz.
     resolver(sc) con sc.modo = 'instrumento': lupa (aumento angular según dónde se forme la imagen)
                   y telescopio de Kepler o de Galileo (aumento, longitud del tubo, pupila de salida,
                   resolución y aumentos útiles).
     ejemplos      [{ clave, nombre, sc }] para el desplegable y Mis ejercicios
     TIPOS         los cuatro elementos: clave, nombre, lente o espejo y signo de f
   ===================================================================== */
const Optica = (() => {
  const TIPOS = [
    { clave: 'convergente', nombre: 'Lente convergente', lente: true, signo: 1 },
    { clave: 'divergente', nombre: 'Lente divergente', lente: true, signo: -1 },
    { clave: 'concavo', nombre: 'Espejo cóncavo', lente: false, signo: 1 },
    { clave: 'convexo', nombre: 'Espejo convexo', lente: false, signo: -1 },
  ];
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
  function lee(sc, k, nom) {
    if (vacio(sc[k])) throw new Error(`Falta ${nom}`);
    const v = leeNum(sc[k]);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} debe ser un número`);
    if (v <= 0) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} debe ser mayor que 0`);
    return v;
  }

  /* ---------- Sistema de varias lentes ---------- */
  // una línea por lente: [convergente|divergente] f [separación con la lente anterior]
  function leeElementos(texto) {
    const lineas = String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new Error('Escribe al menos una lente: una línea por lente, por ejemplo «convergente 10» y «divergente 15 8»');
    if (lineas.length > 6) throw new Error('Como mucho 6 lentes');
    return lineas.map((l, i) => {
      const tk = l.split(/[\s;]+/).filter(Boolean), nombre = `la lente ${i + 1}`;
      let signo = 0;
      if (/^[a-zñ]/i.test(tk[0])) {
        const t = tk.shift().toLowerCase();
        if (/^(conv|c$)/.test(t)) signo = 1; else if (/^(div|d$)/.test(t)) signo = -1; else throw new Error(`En ${nombre} escribe «convergente» o «divergente» (o solo el número, con signo)`);
      }
      const fv = leeNum(tk[0]);
      if (tk[0] === undefined || !isFinite(fv)) throw new Error(`Falta la distancia focal de ${nombre}`);
      if (fv === 0) throw new Error(`La distancia focal de ${nombre} no puede ser 0`);
      const fs = signo ? signo * Math.abs(fv) : fv;
      let d = 0;
      if (i > 0) {
        if (tk[1] === undefined) throw new Error(`Falta la separación entre la lente ${i} y la ${i + 1} (tercer número de la línea ${i + 1})`);
        d = leeNum(tk[1]);
        if (!isFinite(d) || d < 0) throw new Error(`La separación de ${nombre} debe ser un número mayor o igual que 0`);
      }
      return { fs, d };
    });
  }

  function sistema(sc) {
    const s0 = lee(sc, 's', 'la distancia del objeto'), h = lee(sc, 'h', 'la altura del objeto'), E = leeElementos(sc.datos);
    const filas = [], pasos = [], fmt = (v) => (isFinite(v) ? f(v) : '∞'), mul = (P, Q) => [P[0] * Q[0] + P[1] * Q[2], P[0] * Q[1] + P[1] * Q[3], P[2] * Q[0] + P[3] * Q[2], P[2] * Q[1] + P[3] * Q[3]];
    let x = 0, M = [1, 0, 0, 1]; // matriz de rayos (A, B, C, D) de la primera a la última lente
    pasos.push({ t: 'Convención', html: `Cada lente forma una imagen y esa imagen es el objeto de la siguiente. $s_i$ es la distancia del objeto a la lente $i$ (positiva si es real, negativa si es virtual) y $s′_i$ la de su imagen (positiva a la derecha). En cada lente se cumple $1/s_i + 1/s′_i = 1/f_i$, y la separación pasa la imagen anterior a objeto: $s_i = d_i − s′_{i−1}$.` });
    pasos.push({ t: 'Datos', html: `Objeto a $s_1 = ${f(s0)} "cm"$ de la primera lente, con $h = ${f(h)} "cm"$. ${E.map((e, i) => `Lente ${i + 1}: $f_${i + 1} = ${f(e.fs)} "cm"$${i ? `, a $d_${i + 1} = ${f(e.d)} "cm"$ de la anterior` : ''}`).join('; ')}.` });
    E.forEach((e, i) => {
      x = i ? x + e.d : 0;
      const prev = i ? filas[i - 1] : null, s = i ? e.d - prev.sp : s0, fs = e.fs;
      let sp, m;
      if (s === 0) { sp = 0; m = 1; } // la imagen anterior cae justo en la lente: pasa sin cambio
      else {
        const u = isFinite(s) ? 1 / s : 0, v = 1 / fs - u;
        sp = Math.abs(v) < 1e-12 / Math.abs(fs) ? Infinity : 1 / v;
        m = !isFinite(sp) ? NaN : u === 0 ? 0 : -u / v;
      }
      filas.push({ i: i + 1, fs, d: e.d, x, s, sp, m, real: isFinite(sp) && sp > 0, enInfinito: !isFinite(sp), objetoVirtual: s < 0 });
      M = mul([1, 0, -1 / fs, 1], mul(i ? [1, e.d, 0, 1] : [1, 0, 0, 1], M));
      const nat = !isFinite(sp) ? 'los rayos salen paralelos: la imagen está en el infinito' : sp > 0 ? 'imagen real' : 'imagen virtual';
      let html;
      if (!isFinite(s)) html = `Los rayos llegan paralelos (la imagen anterior estaba en el infinito): $1/s_${i + 1} = 0$ y $s′_${i + 1} = f_${i + 1} = ${f(fs)} "cm"$ (la imagen se forma en el plano focal).`;
      else html = `${i ? `$s_${i + 1} = d_${i + 1} − s′_${i} = ${f(e.d)} − (${fmt(prev.sp)}) = ${f(s)} "cm"$${s < 0 ? ' (objeto virtual: los rayos llegan convergiendo hacia un punto situado detrás de la lente)' : ''}.<br>` : ''}$1/s′_${i + 1} = 1/f_${i + 1} − 1/s_${i + 1} = 1/(${f(fs)}) − 1/(${f(s)})$ ⇒ $s′_${i + 1} = ${fmt(sp)} "cm"$ (${nat})${isFinite(m) ? `, $m_${i + 1} = −s′_${i + 1}/s_${i + 1} = ${f(m)}$` : ''}.`;
      pasos.push({ t: `Lente ${i + 1}`, html });
    });
    const n = filas.length, U = filas[n - 1], spF = U.sp, xImg = isFinite(spF) ? U.x + spF : Infinity;
    // rayos desde la punta del objeto: paralelo al eje y por el centro de la primera lente
    const traza = (y0, th0) => { let y = y0, th = th0, xa = -s0; const pts = [[xa, y]]; for (const r of filas) { y += th * (r.x - xa); xa = r.x; pts.push([xa, y]); th -= y / r.fs; } return { pts, y, th, xa }; };
    const A = traza(h, 0), B = traza(h, -h / s0);
    const hp = isFinite(spF) ? B.y + B.th * spF : NaN, mTot = isFinite(hp) ? hp / h : NaN;
    const feq = Math.abs(M[2]) > 1e-12 ? -1 / M[2] : Infinity;
    const real = isFinite(spF) && spF > 0, derecha = isFinite(mTot) && mTot > 0, tam = !isFinite(mTot) ? '' : Math.abs(Math.abs(mTot) - 1) < 1e-9 ? 'igual' : Math.abs(mTot) > 1 ? 'mayor' : 'menor';
    pasos.push({ t: 'Aumento total', html: isFinite(mTot) ? `$m = ${filas.map((r) => `m_${r.i}`).join(' · ')} = ${filas.map((r) => `(${fmt(r.m)})`).join(' · ')} = ${f(mTot)}$, que coincide con $h′/h$ siguiendo el rayo que pasa por el centro de la primera lente. La imagen final está a $${f(spF)} "cm"$ de la última lente: ${real ? 'real' : 'virtual'}, ${derecha ? 'derecha' : 'invertida'} y de tamaño ${tam === 'igual' ? 'igual' : tam}. $h′ = m·h = ${f(hp)} "cm"$.` : 'La imagen final está en el infinito: para ese objeto el sistema es afocal y no se puede dar un aumento lateral (se usa el aumento angular).' });
    if (n > 1) pasos.push({ t: 'Lente equivalente', html: isFinite(feq) ? `Con las matrices de rayos de las $${n}$ lentes, el sistema equivale a una lente de $f = −1/C = ${f(feq)} "cm"$ (potencia $${f(100 / feq)} "D"$)${n === 2 ? `. Para dos lentes delgadas, $1/f = 1/f_1 + 1/f_2 − d/(f_1 f_2) = ${f(1 / feq)} "cm"^{−1}$` : ''}.` : 'La matriz de rayos tiene $C = 0$: el sistema es afocal (un haz paralelo sale paralelo, como un telescopio).' });
    return { modo: 'sistema', s: s0, h, filas, n, sp: spF, m: mTot, hp, real, derecha, tam, enfoque: !isFinite(spF), feq, potencia: isFinite(feq) ? 100 / feq : 0, xImg, rayoA: A, rayoB: B, pasos, lente: true };
  }

  /* ---------- Refracción: Snell y prisma ---------- */
  const RAD = Math.PI / 180, gr = (x) => x / RAD;
  function num(sc, k, nom, { pos = false, min, max } = {}) {
    if (vacio(sc[k])) throw new Error(`Falta ${nom}`);
    const v = leeNum(sc[k]), Nom = nom[0].toUpperCase() + nom.slice(1);
    if (!isFinite(v)) throw new Error(`${Nom} debe ser un número`);
    if (pos && v <= 0) throw new Error(`${Nom} debe ser mayor que 0`);
    if (min !== undefined && v < min) throw new Error(`${Nom} no puede ser menor que ${min}`);
    if (max !== undefined && v > max) throw new Error(`${Nom} no puede ser mayor que ${max}`);
    return v;
  }
  function refraccion(sc) {
    return sc.sub === 'prisma' ? prisma(sc) : snell(sc);
  }
  function snell(sc) {
    const n1 = num(sc, 'n1', 'el índice del primer medio', { pos: true }), n2 = num(sc, 'n2', 'el índice del segundo medio', { pos: true }), t1 = num(sc, 't1', 'el ángulo de incidencia', { min: 0, max: 90 });
    const sen2 = (n1 * Math.sin(t1 * RAD)) / n2, tir = sen2 > 1 + 1e-12, t2 = tir ? NaN : gr(Math.asin(Math.min(1, sen2)));
    const crit = n1 > n2 ? gr(Math.asin(n2 / n1)) : NaN, brew = gr(Math.atan(n2 / n1)), R0 = ((n1 - n2) / (n1 + n2)) ** 2;
    const pasos = [{ t: 'Datos', html: `$n_1 = ${f(n1)}$, $n_2 = ${f(n2)}$, ángulo de incidencia $θ_1 = ${f(t1)}°$ (medido desde la normal)` }];
    pasos.push({ t: 'Ley de Snell', html: `$n_1 sin θ_1 = n_2 sin θ_2$, luego $sin θ_2 = ${f(n1)}·sin ${f(t1)}°/${f(n2)} = ${f(sen2)}$` });
    pasos.push(tir
      ? { t: 'Reflexión total interna', html: `$sin θ_2 > 1$: no hay rayo refractado y toda la luz se refleja con $θ_r = θ_1 = ${f(t1)}°$` }
      : { t: 'Ángulo refractado', html: `$θ_2 = arcsin(${f(sen2)}) = ${f(t2)}°$ ${n1 > n2 ? '(se aleja de la normal: el segundo medio es menos denso ópticamente)' : n1 < n2 ? '(se acerca a la normal)' : '(no se desvía)'}; el rayo se desvía $|θ_1 − θ_2| = ${f(Math.abs(t1 - t2))}°$` });
    pasos.push(n1 > n2
      ? { t: 'Ángulo crítico', html: `$θ_c = arcsin(n_2/n_1) = arcsin(${f(n2 / n1)}) = ${f(crit)}°$: con $θ_1 > θ_c$ hay reflexión total` }
      : { t: 'Ángulo crítico', html: `No hay: $n_1 ≤ n_2$, la luz siempre se refracta al pasar a un medio más denso` });
    pasos.push({ t: 'Brewster y reflexión a incidencia normal', html: `$θ_B = arctan(n_2/n_1) = ${f(brew)}°$ (con ese ángulo la componente paralela al plano de incidencia no se refleja); a incidencia normal se refleja $R = ((n_1 − n_2)/(n_1 + n_2))^2 = ${f(R0 * 100)} %$` });
    return { modo: 'refraccion', sub: 'snell', n1, n2, t1, t2, tir, crit, brew, R0, desv: tir ? NaN : Math.abs(t1 - t2), pasos };
  }
  function prisma(sc) {
    const A = num(sc, 'A', 'el ángulo del prisma', { pos: true, max: 150 }), n = num(sc, 'n', 'el índice del prisma', { pos: true }), n0 = num(sc, 'n0', 'el índice del medio', { pos: true }), t1 = num(sc, 't1', 'el ángulo de incidencia', { min: -90, max: 90 });
    const nr = n / n0, crit = nr > 1 ? gr(Math.asin(1 / nr)) : NaN;
    const pasos = [{ t: 'Datos', html: `Prisma de ápice $A = ${f(A)}°$ e índice $n = ${f(n)}$ en un medio de índice $${f(n0)}$ (índice relativo $${f(nr)}$); incidencia $θ_1 = ${f(t1)}°$ en la primera cara` }];
    if (nr <= 1) throw new Error('El prisma tiene que ser ópticamente más denso que el medio que lo rodea (n mayor que el del medio)');
    const sr1 = Math.sin(t1 * RAD) / nr, r1 = gr(Math.asin(sr1)), r2 = A - r1, sr2 = nr * Math.sin(r2 * RAD);
    pasos.push({ t: 'Primera cara', html: `$sin r_1 = sin θ_1/n = ${f(sr1)}$, luego $r_1 = ${f(r1)}°$` });
    pasos.push({ t: 'Dentro del prisma', html: `En el triángulo del rayo, $r_1 + r_2 = A$, luego $r_2 = ${f(A)}° − ${f(r1)}° = ${f(r2)}°$` });
    const tir = sr2 > 1 + 1e-12 || r2 < -90 || r2 > 90, A2 = A;
    // incidencia mínima con la que todavía sale luz (r₂ = θc) y desviación mínima
    const th1lim = A2 > 2 * crit ? NaN : gr(Math.asin(Math.min(1, nr * Math.sin((A2 - crit) * RAD)))), simetrico = nr * Math.sin((A2 / 2) * RAD) <= 1;
    const t1min = simetrico ? gr(Math.asin(nr * Math.sin((A2 / 2) * RAD))) : NaN, dmin = simetrico ? 2 * t1min - A2 : NaN;
    let t4 = NaN, desv = NaN;
    if (tir) pasos.push({ t: 'Segunda cara', html: `$sin θ_4 = n sin r_2 = ${f(sr2)} > 1$: reflexión total interna, no sale luz por la segunda cara` + (isFinite(th1lim) ? `; hace falta $θ_1 ≥ ${f(th1lim)}°$ para que salga` : '; con este ápice no sale luz con ninguna incidencia') });
    else {
      t4 = gr(Math.asin(sr2)); desv = t1 + t4 - A;
      pasos.push({ t: 'Segunda cara', html: `$sin θ_4 = n sin r_2 = ${f(nr)}·sin ${f(r2)}° = ${f(sr2)}$, luego $θ_4 = ${f(t4)}°$` });
      pasos.push({ t: 'Desviación', html: `$δ = θ_1 + θ_4 − A = ${f(t1)}° + ${f(t4)}° − ${f(A)}° = ${f(desv)}°$` });
    }
    pasos.push(simetrico
      ? { t: 'Desviación mínima', html: `Ocurre con el rayo simétrico ($θ_4 = θ_1$): $θ_1 = arcsin(n sin(A/2)) = ${f(t1min)}°$ y $δ_{mín} = 2 θ_1 − A = ${f(dmin)}°$` }
      : { t: 'Desviación mínima', html: `El rayo simétrico no llega a salir ($n sin(A/2) > 1$): con este ápice no hay desviación mínima` });
    return { modo: 'refraccion', sub: 'prisma', A, n, n0, nr, t1, r1, r2, t4, tir, desv, dmin, t1min, th1lim, crit, pasos };
  }

  /* ---------- Instrumentos: lupa y telescopio ---------- */
  function instrumento(sc) {
    return sc.sub === 'telescopio' ? telescopio(sc) : lupa(sc);
  }
  function lupa(sc) {
    const fm = num(sc, 'f', 'la distancia focal', { pos: true }), D = num(sc, 'D', 'la distancia del punto próximo', { pos: true }), enInf = sc.imagen === 'infinito';
    const s = enInf ? fm : (fm * D) / (fm + D), M = enInf ? D / fm : 1 + D / fm, P = 100 / fm;
    const pasos = [{ t: 'Datos', html: `Lupa de $f = ${f(fm)} "cm"$ (potencia $P = 1/f = ${f(P)} "D"$) y ojo con punto próximo $D = ${f(D)} "cm"$` }];
    pasos.push({ t: 'Aumento angular', html: `Es el cociente entre el ángulo con la lupa y el ángulo a simple vista a la distancia $D$: $M = θ′/θ$` });
    pasos.push(enInf
      ? { t: 'Imagen en el infinito (ojo relajado)', html: `El objeto va en el foco: $s = f = ${f(s)} "cm"$ y $M = D/f = ${f(D)}/${f(fm)} = ${f(M)}$` }
      : { t: 'Imagen en el punto próximo (máximo aumento)', html: `$1/s = 1/f + 1/D$, luego $s = ${f(s)} "cm"$ (dentro del foco); la imagen virtual queda a $${f(D)} "cm"$ y $M = 1 + D/f = 1 + ${f(D)}/${f(fm)} = ${f(M)}$` });
    return { modo: 'instrumento', sub: 'lupa', f: fm, D, enInf, s, M, P, pasos };
  }
  function telescopio(sc) {
    const fo = num(sc, 'fo', 'la focal del objetivo', { pos: true }), fe = num(sc, 'fe', 'la focal del ocular', { pos: true }), Do = num(sc, 'Do', 'el diámetro del objetivo', { pos: true }), gal = sc.tipo === 'galileo', lam = num(sc, 'lam', 'la longitud de onda', { pos: true });
    const M = fo / fe, L = gal ? fo - fe : fo + fe;
    if (gal && fe >= fo) throw new Error('En el telescopio de Galileo el ocular tiene que ser más corto que el objetivo');
    const pupila = Do / M, res = 1.22 * (lam * 1e-9) / (Do / 100), mmin = Do * 10 / 7, mmax = Do * 10 * 2;
    const pasos = [{ t: 'Datos', html: `Objetivo $f_o = ${f(fo)} "cm"$ de diámetro $D_o = ${f(Do)} "cm"$; ocular ${gal ? 'divergente' : 'convergente'} de $|f_e| = ${f(fe)} "cm"$` }];
    pasos.push({ t: 'Aumento angular', html: `$M = −f_o/f_e = ${gal ? '' : '−'}${f(fo)}/${f(fe)} = ${f(gal ? M : -M)}$ (${gal ? 'imagen derecha' : 'imagen invertida'})` });
    pasos.push({ t: 'Longitud del tubo', html: gal ? `El ocular divergente está antes del foco del objetivo: $L = f_o − |f_e| = ${f(L)} "cm"$` : `Los focos coinciden: $L = f_o + f_e = ${f(L)} "cm"$` });
    pasos.push({ t: 'Pupila de salida', html: `$D_s = D_o/M = ${f(Do)}/${f(M)} = ${f(pupila * 10)} "mm"$ (si es mayor que la pupila del ojo, unos 7 mm de noche, se pierde luz)` });
    pasos.push({ t: 'Poder de resolución', html: `Criterio de Rayleigh con $λ = ${f(lam)} "nm"$: $θ_{mín} = 1,22 λ/D_o = ${f(res)} "rad" = ${f(res * 206264.806)}″$` });
    pasos.push({ t: 'Aumentos útiles', html: `Mínimo (pupila de salida de 7 mm) $≈ D_o/7 "mm" = ${f(mmin)}$; máximo útil $≈ 2 D_o("mm") = ${f(mmax)}$` + (M < mmin ? ': con este aumento la pupila de salida es mayor que la del ojo' : M > mmax ? ': con este aumento la imagen sale borrosa, no se ve más detalle' : '') });
    return { modo: 'instrumento', sub: 'telescopio', tipo: gal ? 'galileo' : 'kepler', fo, fe, Do, lam, M, L, pupila, res, mmin, mmax, pasos };
  }

  function resolver(sc) {
    if (sc.modo === 'sistema') return sistema(sc);
    if (sc.modo === 'refraccion') return refraccion(sc);
    if (sc.modo === 'instrumento') return instrumento(sc);
    const T = TIPOS.find((x) => x.clave === sc.tipo);
    if (!T) throw new Error('Elige el tipo de lente o de espejo');
    const fm = lee(sc, 'f', 'la distancia focal'), s = lee(sc, 's', 'la distancia del objeto'), h = lee(sc, 'h', 'la altura del objeto');
    const fs = T.signo * fm, enfoque = Math.abs(s - fs) < 1e-9 * Math.max(s, fm);
    const sp = enfoque ? Infinity : 1 / (1 / fs - 1 / s), m = enfoque ? Infinity : -sp / s, hp = m * h;
    const real = !enfoque && sp > 0, derecha = !enfoque && m > 0;
    const tam = enfoque ? '' : Math.abs(Math.abs(m) - 1) < 1e-9 ? 'igual' : Math.abs(m) > 1 ? 'mayor' : 'menor';
    const potencia = 100 / fs, radio = 2 * fs; // dioptrías (f en cm) y radio de curvatura del espejo
    const pasos = [
      { t: 'Convención', html: `Se usa «real es positivo»: $f > 0$ en ${T.lente ? 'la lente convergente' : 'el espejo cóncavo'} y $f < 0$ en ${T.lente ? 'la divergente' : 'el convexo'}. Aquí $f = ${f(fs)} "cm"$.` },
      { t: 'Datos', html: `$f = ${f(fs)} "cm"$, $s = ${f(s)} "cm"$, $h = ${f(h)} "cm"$` },
    ];
    if (enfoque) {
      pasos.push({ t: 'Posición de la imagen', html: `$1/s′ = 1/f − 1/s = 0$: el objeto está en el foco, los rayos salen paralelos y la imagen se forma en el infinito.` });
    } else {
      pasos.push(
        { t: 'Posición de la imagen', html: `$1/s′ = 1/f − 1/s = 1/(${f(fs)}) − 1/${f(s)} = ${f(1 / sp)} "cm"^{−1}$` },
        { t: 'Distancia de la imagen', html: `$s′ = ${f(sp)} "cm"$ ⇒ ${real ? `imagen real, ${T.lente ? 'al otro lado de la lente' : 'delante del espejo'}` : `imagen virtual, ${T.lente ? 'al mismo lado que el objeto' : 'detrás del espejo'}`}` },
        { t: 'Aumento lateral', html: `$m = −s′/s = −(${f(sp)})/${f(s)} = ${f(m)}$ ⇒ imagen ${derecha ? 'derecha' : 'invertida'} y de tamaño ${tam === 'igual' ? 'igual' : tam}` },
        { t: 'Altura de la imagen', html: `$h′ = m·h = ${f(m)}·${f(h)} = ${f(hp)} "cm"$` },
      );
    }
    pasos.push(T.lente
      ? { t: 'Potencia', html: `$P = 1/f = 1/(${f(fs / 100)} "m") = ${f(potencia)} "D"$` }
      : { t: 'Radio de curvatura', html: `$R = 2f = ${f(radio)} "cm"$ (el centro de curvatura está a ${f(Math.abs(radio))} cm del espejo, ${fs > 0 ? 'delante' : 'detrás'})` });
    return { tipo: T.clave, lente: T.lente, fs, s, h, sp, m, hp, real, derecha, tam, enfoque, potencia, radio, pasos };
  }

  const ejemplos = [
    { clave: 'lupa', nombre: 'Lupa: objeto dentro del foco', sc: { tipo: 'convergente', f: '10', s: '6', h: '2' } },
    { clave: 'proyector', nombre: 'Lente convergente: imagen real invertida', sc: { tipo: 'convergente', f: '10', s: '30', h: '2' } },
    { clave: 'mirilla', nombre: 'Lente divergente (mirilla)', sc: { tipo: 'divergente', f: '15', s: '40', h: '4' } },
    { clave: 'afeitado', nombre: 'Espejo de afeitar (cóncavo)', sc: { tipo: 'concavo', f: '40', s: '15', h: '3' } },
    { clave: 'maquillaje', nombre: 'Espejo cóncavo: imagen real', sc: { tipo: 'concavo', f: '20', s: '50', h: '5' } },
    { clave: 'sis-dos', nombre: 'Dos lentes convergentes seguidas', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergente 10\nconvergente 5 25' } },
    { clave: 'sis-conv-div', nombre: 'Sistema con objeto virtual: convergente + divergente', sc: { modo: 'sistema', s: '60', h: '4', datos: 'convergente 20\ndivergente 10 10' } },
    { clave: 'sis-contacto', nombre: 'Dos lentes en contacto (f equivalente)', sc: { modo: 'sistema', s: '60', h: '2', datos: 'convergente 20\nconvergente 30 0' } },
    { clave: 'sis-microscopio', nombre: 'Microscopio compuesto (objetivo y ocular)', sc: { modo: 'sistema', s: '1.2', h: '0.1', datos: 'convergente 1\nconvergente 5 9' } },
    { clave: 'sis-afocal', nombre: 'Imagen final en el infinito', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergente 10\nconvergente 5 20' } },
    { clave: 'snell-agua', nombre: 'Snell: del aire al agua con 40°', sc: { modo: 'refraccion', sub: 'snell', n1: '1', n2: '1,33', t1: '40' } },
    { clave: 'snell-total', nombre: 'Reflexión total: del vidrio al aire con 50°', sc: { modo: 'refraccion', sub: 'snell', n1: '1,5', n2: '1', t1: '50' } },
    { clave: 'prisma-60', nombre: 'Prisma equilátero de vidrio (n = 1,5) con 40° de incidencia', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '40' } },
    { clave: 'prisma-no-sale', nombre: 'Prisma de 60° donde no sale la luz (incidencia pequeña)', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '10' } },
    { clave: 'lupa-aumento', nombre: 'Lupa de 8 cm de focal con el ojo relajado', sc: { modo: 'instrumento', sub: 'lupa', f: '8', D: '25', imagen: 'infinito' } },
    { clave: 'lupa-cercano', nombre: 'Lupa de 5 cm con la imagen en el punto próximo', sc: { modo: 'instrumento', sub: 'lupa', f: '5', D: '25', imagen: 'cercano' } },
    { clave: 'kepler', nombre: 'Telescopio de Kepler: objetivo de 100 cm y ocular de 2,5 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'kepler', fo: '100', fe: '2,5', Do: '10', lam: '550' } },
    { clave: 'galileo', nombre: 'Anteojo de Galileo: objetivo de 30 cm y ocular divergente de 6 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'galileo', fo: '30', fe: '6', Do: '3', lam: '550' } },
    { clave: 'retrovisor', nombre: 'Retrovisor (espejo convexo)', sc: { tipo: 'convexo', f: '30', s: '200', h: '150' } },
  ];

  return { resolver, ejemplos, f, TIPOS };
})();
if (typeof module !== 'undefined') module.exports = Optica;
