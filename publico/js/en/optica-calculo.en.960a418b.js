const Optica = (() => {
  const TIPOS = [
    { clave: 'convergente', nombre: 'Converging lens', lente: true, signo: 1 },
    { clave: 'divergente', nombre: 'Diverging lens', lente: true, signo: -1 },
    { clave: 'concavo', nombre: 'Concave mirror', lente: false, signo: 1 },
    { clave: 'convexo', nombre: 'Convex mirror', lente: false, signo: -1 },
  ];
  const f = (x, d = 4) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e6 || a < 1e-3 ? x.toExponential(d - 1).replace(/\.?0+e/, 'e').replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d));
    return s.replace('.', '.').replace('-', '−');
  };
  const leeNum = (s) => +String(s ?? '').trim().replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-').replace(/[·x×*]10\^?([+\-]?\d+)/i, 'e$1');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  function lee(sc, k, nom) {
    if (vacio(sc[k])) throw new Error(`Missing ${nom}`);
    const v = leeNum(sc[k]);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} must be a number`);
    if (v <= 0) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} must be greater than 0`);
    return v;
  }

  function leeElementos(texto) {
    const lineas = String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new Error('Enter at least one lens: one line per lens, for example «converging 10» and «diverging 15 8»');
    if (lineas.length > 6) throw new Error('At most 6 lenses');
    return lineas.map((l, i) => {
      const tk = l.split(/[\s;]+/).filter(Boolean), nombre = `lens ${i + 1}`;
      let signo = 0;
      if (/^[a-zñ]/i.test(tk[0])) {
        const t = tk.shift().toLowerCase();
        if (/^(conv|c$)/.test(t)) signo = 1; else if (/^(div|d$)/.test(t)) signo = -1; else throw new Error(`In ${nombre} write «converging» or «diverging» (or just the number, with sign)`);
      }
      const fv = leeNum(tk[0]);
      if (tk[0] === undefined || !isFinite(fv)) throw new Error(`The focal length of ${nombre} is missing`);
      if (fv === 0) throw new Error(`The focal length of ${nombre} cannot be 0`);
      const fs = signo ? signo * Math.abs(fv) : fv;
      let d = 0;
      if (i > 0) {
        if (tk[1] === undefined) throw new Error(`The separation between lens ${i} and lens ${i + 1} is missing (third number on line ${i + 1})`);
        d = leeNum(tk[1]);
        if (!isFinite(d) || d < 0) throw new Error(`The separation of ${nombre} must be a number greater than or equal to 0`);
      }
      return { fs, d };
    });
  }

  function sistema(sc) {
    const s0 = lee(sc, 's', 'the object distance'), h = lee(sc, 'h', 'the object height'), E = leeElementos(sc.datos);
    const filas = [], pasos = [], fmt = (v) => (isFinite(v) ? f(v) : '∞'), mul = (P, Q) => [P[0] * Q[0] + P[1] * Q[2], P[0] * Q[1] + P[1] * Q[3], P[2] * Q[0] + P[3] * Q[2], P[2] * Q[1] + P[3] * Q[3]];
    let x = 0, M = [1, 0, 0, 1]; // matriz de rayos (A, B, C, D) de la primera a la última lente
    pasos.push({ t: 'Convention', html: `Each lens forms an image and that image is the object for the next. $s_i$ is the distance from the object to lens $i$ (positive if real, negative if virtual) and $s′_i$ that of its image (positive to the right). For each lens $1/s_i + 1/s′_i = 1/f_i$ holds, and the separation turns the previous image into an object: $s_i = d_i − s′_{i−1}$.` });
    pasos.push({ t: 'Data', html: `Object at $s_1 = ${f(s0)} "cm"$ from the first lens, with $h = ${f(h)} "cm"$. ${E.map((e, i) => `Lens ${i + 1}: $f_${i + 1} = ${f(e.fs)} "cm"$${i ? `, at $d_${i + 1} = ${f(e.d)} "cm"$ from the previous one` : ''}`).join('; ')}.` });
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
      const nat = !isFinite(sp) ? 'the rays leave parallel: the image is at infinity' : sp > 0 ? 'real image' : 'virtual image';
      let html;
      if (!isFinite(s)) html = `The rays arrive parallel (the previous image was at infinity): $1/s_${i + 1} = 0$ and $s′_${i + 1} = f_${i + 1} = ${f(fs)} "cm"$ (the image forms at the focal plane).`;
      else html = `${i ? `$s_${i + 1} = d_${i + 1} − s′_${i} = ${f(e.d)} − (${fmt(prev.sp)}) = ${f(s)} "cm"$${s < 0 ? ' (virtual object: the rays arrive converging towards a point behind the lens)' : ''}.<br>` : ''}$1/s′_${i + 1} = 1/f_${i + 1} − 1/s_${i + 1} = 1/(${f(fs)}) − 1/(${f(s)})$ ⇒ $s′_${i + 1} = ${fmt(sp)} "cm"$ (${nat})${isFinite(m) ? `, $m_${i + 1} = −s′_${i + 1}/s_${i + 1} = ${f(m)}$` : ''}.`;
      pasos.push({ t: `Lens ${i + 1}`, html });
    });
    const n = filas.length, U = filas[n - 1], spF = U.sp, xImg = isFinite(spF) ? U.x + spF : Infinity;
    const traza = (y0, th0) => { let y = y0, th = th0, xa = -s0; const pts = [[xa, y]]; for (const r of filas) { y += th * (r.x - xa); xa = r.x; pts.push([xa, y]); th -= y / r.fs; } return { pts, y, th, xa }; };
    const A = traza(h, 0), B = traza(h, -h / s0);
    const hp = isFinite(spF) ? B.y + B.th * spF : NaN, mTot = isFinite(hp) ? hp / h : NaN;
    const feq = Math.abs(M[2]) > 1e-12 ? -1 / M[2] : Infinity;
    const real = isFinite(spF) && spF > 0, derecha = isFinite(mTot) && mTot > 0, tam = !isFinite(mTot) ? '' : Math.abs(Math.abs(mTot) - 1) < 1e-9 ? 'equal' : Math.abs(mTot) > 1 ? 'larger' : 'smaller';
    pasos.push({ t: 'Total magnification', html: isFinite(mTot) ? `$m = ${filas.map((r) => `m_${r.i}`).join(' · ')} = ${filas.map((r) => `(${fmt(r.m)})`).join(' · ')} = ${f(mTot)}$, which agrees with $h′/h$ following the ray that passes through the centre of the first lens. The final image is at $${f(spF)} "cm"$ from the last lens: ${real ? 'real' : 'virtual'}, ${derecha ? 'upright' : 'inverted'} and of ${tam === 'equal' ? 'equal' : tam} size. $h′ = m·h = ${f(hp)} "cm"$.` : 'The final image is at infinity: for that object the system is afocal and no lateral magnification can be given (angular magnification is used).' });
    if (n > 1) pasos.push({ t: 'Equivalent lens', html: isFinite(feq) ? `With the ray matrices of the $${n}$ lenses, the system is equivalent to a lens of $f = −1/C = ${f(feq)} "cm"$ (power $${f(100 / feq)} "D"$)${n === 2 ? `. For two thin lenses, $1/f = 1/f_1 + 1/f_2 − d/(f_1 f_2) = ${f(1 / feq)} "cm"^{−1}$` : ''}.` : 'The ray matrix has $C = 0$: the system is afocal (a parallel beam leaves parallel, like a telescope).' });
    return { modo: 'sistema', s: s0, h, filas, n, sp: spF, m: mTot, hp, real, derecha, tam, enfoque: !isFinite(spF), feq, potencia: isFinite(feq) ? 100 / feq : 0, xImg, rayoA: A, rayoB: B, pasos, lente: true };
  }

  const RAD = Math.PI / 180, gr = (x) => x / RAD;
  function num(sc, k, nom, { pos = false, min, max } = {}) {
    if (vacio(sc[k])) throw new Error(`Missing ${nom}`);
    const v = leeNum(sc[k]), Nom = nom[0].toUpperCase() + nom.slice(1);
    if (!isFinite(v)) throw new Error(`${Nom} must be a number`);
    if (pos && v <= 0) throw new Error(`${Nom} must be greater than 0`);
    if (min !== undefined && v < min) throw new Error(`${Nom} cannot be less than ${min}`);
    if (max !== undefined && v > max) throw new Error(`${Nom} cannot be greater than ${max}`);
    return v;
  }
  function refraccion(sc) {
    return sc.sub === 'prisma' ? prisma(sc) : snell(sc);
  }
  function snell(sc) {
    const n1 = num(sc, 'n1', 'the index of the first medium', { pos: true }), n2 = num(sc, 'n2', 'the index of the second medium', { pos: true }), t1 = num(sc, 't1', 'the angle of incidence', { min: 0, max: 90 });
    const sen2 = (n1 * Math.sin(t1 * RAD)) / n2, tir = sen2 > 1 + 1e-12, t2 = tir ? NaN : gr(Math.asin(Math.min(1, sen2)));
    const crit = n1 > n2 ? gr(Math.asin(n2 / n1)) : NaN, brew = gr(Math.atan(n2 / n1)), R0 = ((n1 - n2) / (n1 + n2)) ** 2;
    const pasos = [{ t: 'Data', html: `$n_1 = ${f(n1)}$, $n_2 = ${f(n2)}$, angle of incidence $θ_1 = ${f(t1)}°$ (measured from the normal)` }];
    pasos.push({ t: 'Snell\'s law', html: `$n_1 sin θ_1 = n_2 sin θ_2$, so $sin θ_2 = ${f(n1)}·sin ${f(t1)}°/${f(n2)} = ${f(sen2)}$` });
    pasos.push(tir
      ? { t: 'Total internal reflection', html: `$sin θ_2 > 1$: there is no refracted ray and all the light is reflected with $θ_r = θ_1 = ${f(t1)}°$` }
      : { t: 'Refracted angle', html: `$θ_2 = arcsin(${f(sen2)}) = ${f(t2)}°$ ${n1 > n2 ? '(it bends away from the normal: the second medium is optically less dense)' : n1 < n2 ? '(it bends towards the normal)' : '(no deviation)'}; the ray is deviated $|θ_1 − θ_2| = ${f(Math.abs(t1 - t2))}°$` });
    pasos.push(n1 > n2
      ? { t: 'Critical angle', html: `$θ_c = arcsin(n_2/n_1) = arcsin(${f(n2 / n1)}) = ${f(crit)}°$: with $θ_1 > θ_c$ there is total internal reflection` }
      : { t: 'Critical angle', html: `There is none: $n_1 ≤ n_2$, light is always refracted when passing into a denser medium` });
    pasos.push({ t: 'Brewster and reflection at normal incidence', html: `$θ_B = arctan(n_2/n_1) = ${f(brew)}°$ (at that angle the component parallel to the plane of incidence is not reflected); at normal incidence $R = ((n_1 − n_2)/(n_1 + n_2))^2 = ${f(R0 * 100)} %$ is reflected` });
    return { modo: 'refraccion', sub: 'snell', n1, n2, t1, t2, tir, crit, brew, R0, desv: tir ? NaN : Math.abs(t1 - t2), pasos };
  }
  function prisma(sc) {
    const A = num(sc, 'A', 'the angle of the prism', { pos: true, max: 150 }), n = num(sc, 'n', 'the index of the prism', { pos: true }), n0 = num(sc, 'n0', 'the index of the medium', { pos: true }), t1 = num(sc, 't1', 'the angle of incidence', { min: -90, max: 90 });
    const nr = n / n0, crit = nr > 1 ? gr(Math.asin(1 / nr)) : NaN;
    const pasos = [{ t: 'Data', html: `Prism of apex angle $A = ${f(A)}°$ and index $n = ${f(n)}$ in a medium of index $${f(n0)}$ (relative index $${f(nr)}$); incidence $θ_1 = ${f(t1)}°$ on the first face` }];
    if (nr <= 1) throw new Error('The prism has to be optically denser than the surrounding medium (n greater than that of the medium)');
    const sr1 = Math.sin(t1 * RAD) / nr, r1 = gr(Math.asin(sr1)), r2 = A - r1, sr2 = nr * Math.sin(r2 * RAD);
    pasos.push({ t: 'First face', html: `$sin r_1 = sin θ_1/n = ${f(sr1)}$, so $r_1 = ${f(r1)}°$` });
    pasos.push({ t: 'Inside the prism', html: `In the triangle formed by the ray, $r_1 + r_2 = A$, so $r_2 = ${f(A)}° − ${f(r1)}° = ${f(r2)}°$` });
    const tir = sr2 > 1 + 1e-12 || r2 < -90 || r2 > 90, A2 = A;
    const th1lim = A2 > 2 * crit ? NaN : gr(Math.asin(Math.min(1, nr * Math.sin((A2 - crit) * RAD)))), simetrico = nr * Math.sin((A2 / 2) * RAD) <= 1;
    const t1min = simetrico ? gr(Math.asin(nr * Math.sin((A2 / 2) * RAD))) : NaN, dmin = simetrico ? 2 * t1min - A2 : NaN;
    let t4 = NaN, desv = NaN;
    if (tir) pasos.push({ t: 'Second face', html: `$sin θ_4 = n sin r_2 = ${f(sr2)} > 1$: total internal reflection, no light comes out of the second face` + (isFinite(th1lim) ? `; $θ_1 ≥ ${f(th1lim)}°$ is needed for light to come out` : '; with this apex angle no light comes out at any incidence') });
    else {
      t4 = gr(Math.asin(sr2)); desv = t1 + t4 - A;
      pasos.push({ t: 'Second face', html: `$sin θ_4 = n sin r_2 = ${f(nr)}·sin ${f(r2)}° = ${f(sr2)}$, so $θ_4 = ${f(t4)}°$` });
      pasos.push({ t: 'Deviation', html: `$δ = θ_1 + θ_4 − A = ${f(t1)}° + ${f(t4)}° − ${f(A)}° = ${f(desv)}°$` });
    }
    pasos.push(simetrico
      ? { t: 'Minimum deviation', html: `It occurs with the symmetric ray ($θ_4 = θ_1$): $θ_1 = arcsin(n sin(A/2)) = ${f(t1min)}°$ and $δ_{mín} = 2 θ_1 − A = ${f(dmin)}°$` }
      : { t: 'Minimum deviation', html: `The symmetric ray does not emerge ($n sin(A/2) > 1$): with this apex angle there is no minimum deviation` });
    return { modo: 'refraccion', sub: 'prisma', A, n, n0, nr, t1, r1, r2, t4, tir, desv, dmin, t1min, th1lim, crit, pasos };
  }

  function instrumento(sc) {
    return sc.sub === 'telescopio' ? telescopio(sc) : lupa(sc);
  }
  function lupa(sc) {
    const fm = num(sc, 'f', 'the focal length', { pos: true }), D = num(sc, 'D', 'the distance of the near point', { pos: true }), enInf = sc.imagen === 'infinito';
    const s = enInf ? fm : (fm * D) / (fm + D), M = enInf ? D / fm : 1 + D / fm, P = 100 / fm;
    const pasos = [{ t: 'Data', html: `Magnifying glass of $f = ${f(fm)} "cm"$ (power $P = 1/f = ${f(P)} "D"$) and an eye with near point $D = ${f(D)} "cm"$` }];
    pasos.push({ t: 'Angular magnification', html: `It is the ratio between the angle with the magnifying glass and the angle with the naked eye at distance $D$: $M = θ′/θ$` });
    pasos.push(enInf
      ? { t: 'Image at infinity (relaxed eye)', html: `The object goes at the focal point: $s = f = ${f(s)} "cm"$ and $M = D/f = ${f(D)}/${f(fm)} = ${f(M)}$` }
      : { t: 'Image at the near point (maximum magnification)', html: `$1/s = 1/f + 1/D$, so $s = ${f(s)} "cm"$ (inside the focal point); the virtual image is at $${f(D)} "cm"$ and $M = 1 + D/f = 1 + ${f(D)}/${f(fm)} = ${f(M)}$` });
    return { modo: 'instrumento', sub: 'lupa', f: fm, D, enInf, s, M, P, pasos };
  }
  function telescopio(sc) {
    const fo = num(sc, 'fo', 'the focal length of the objective', { pos: true }), fe = num(sc, 'fe', 'the focal length of the eyepiece', { pos: true }), Do = num(sc, 'Do', 'the diameter of the objective', { pos: true }), gal = sc.tipo === 'galileo', lam = num(sc, 'lam', 'the wavelength', { pos: true });
    const M = fo / fe, L = gal ? fo - fe : fo + fe;
    if (gal && fe >= fo) throw new Error('In the Galilean telescope the eyepiece has to be shorter than the objective');
    const pupila = Do / M, res = 1.22 * (lam * 1e-9) / (Do / 100), mmin = Do * 10 / 7, mmax = Do * 10 * 2;
    const pasos = [{ t: 'Data', html: `Objective $f_o = ${f(fo)} "cm"$ of diameter $D_o = ${f(Do)} "cm"$; ${gal ? 'diverging' : 'converging'} eyepiece of $|f_e| = ${f(fe)} "cm"$` }];
    pasos.push({ t: 'Angular magnification', html: `$M = −f_o/f_e = ${gal ? '' : '−'}${f(fo)}/${f(fe)} = ${f(gal ? M : -M)}$ (${gal ? 'imagen derecha' : 'imagen invertida'})` });
    pasos.push({ t: 'Tube length', html: gal ? `The diverging eyepiece sits before the focal point of the objective: $L = f_o − |f_e| = ${f(L)} "cm"$` : `The focal points coincide: $L = f_o + f_e = ${f(L)} "cm"$` });
    pasos.push({ t: 'Exit pupil', html: `$D_s = D_o/M = ${f(Do)}/${f(M)} = ${f(pupila * 10)} "mm"$ (if it is larger than the pupil of the eye, about 7 mm at night, light is lost)` });
    pasos.push({ t: 'Resolving power', html: `Rayleigh criterion with $λ = ${f(lam)} "nm"$: $θ_{mín} = 1,22 λ/D_o = ${f(res)} "rad" = ${f(res * 206264.806)}″$` });
    pasos.push({ t: 'Useful magnifications', html: `Minimum (7 mm exit pupil) $≈ D_o/7 "mm" = ${f(mmin)}$; maximum useful $≈ 2 D_o("mm") = ${f(mmax)}$` + (M < mmin ? ': with this magnification the exit pupil is larger than that of the eye' : M > mmax ? ': at this magnification the image is blurred and no more detail is seen' : '') });
    return { modo: 'instrumento', sub: 'telescopio', tipo: gal ? 'galileo' : 'kepler', fo, fe, Do, lam, M, L, pupila, res, mmin, mmax, pasos };
  }

  function resolver(sc) {
    if (sc.modo === 'sistema') return sistema(sc);
    if (sc.modo === 'refraccion') return refraccion(sc);
    if (sc.modo === 'instrumento') return instrumento(sc);
    const T = TIPOS.find((x) => x.clave === sc.tipo);
    if (!T) throw new Error('Choose the type of lens or mirror');
    const fm = lee(sc, 'f', 'the focal length'), s = lee(sc, 's', 'the object distance'), h = lee(sc, 'h', 'the object height');
    const fs = T.signo * fm, enfoque = Math.abs(s - fs) < 1e-9 * Math.max(s, fm);
    const sp = enfoque ? Infinity : 1 / (1 / fs - 1 / s), m = enfoque ? Infinity : -sp / s, hp = m * h;
    const real = !enfoque && sp > 0, derecha = !enfoque && m > 0;
    const tam = enfoque ? '' : Math.abs(Math.abs(m) - 1) < 1e-9 ? 'equal' : Math.abs(m) > 1 ? 'larger' : 'smaller';
    const potencia = 100 / fs, radio = 2 * fs; // dioptrías (f en cm) y radio de curvatura del espejo
    const pasos = [
      { t: 'Convention', html: `The "real is positive" convention is used: $f > 0$ for ${T.lente ? 'the converging lens' : 'the concave mirror'} and $f < 0$ for ${T.lente ? 'the diverging one' : 'the convex one'}. Here $f = ${f(fs)} "cm"$.` },
      { t: 'Data', html: `$f = ${f(fs)} "cm"$, $s = ${f(s)} "cm"$, $h = ${f(h)} "cm"$` },
    ];
    if (enfoque) {
      pasos.push({ t: 'Image position', html: `$1/s′ = 1/f − 1/s = 0$: the object is at the focus, the rays leave parallel and the image forms at infinity.` });
    } else {
      pasos.push(
        { t: 'Image position', html: `$1/s′ = 1/f − 1/s = 1/(${f(fs)}) − 1/${f(s)} = ${f(1 / sp)} "cm"^{−1}$` },
        { t: 'Image distance', html: `$s′ = ${f(sp)} "cm"$ ⇒ ${real ? `real image, ${T.lente ? 'on the other side of the lens' : 'in front of the mirror'}` : `virtual image, ${T.lente ? 'on the same side as the object' : 'behind the mirror'}`}` },
        { t: 'Lateral magnification', html: `$m = −s′/s = −(${f(sp)})/${f(s)} = ${f(m)}$ ⇒ ${derecha ? 'upright' : 'inverted'} image of ${tam === 'equal' ? 'equal' : tam} size` },
        { t: 'Image height', html: `$h′ = m·h = ${f(m)}·${f(h)} = ${f(hp)} "cm"$` },
      );
    }
    pasos.push(T.lente
      ? { t: 'Power', html: `$P = 1/f = 1/(${f(fs / 100)} "m") = ${f(potencia)} "D"$` }
      : { t: 'Radius of curvature', html: `$R = 2f = ${f(radio)} "cm"$ (the centre of curvature is ${f(Math.abs(radio))} cm from the mirror, ${fs > 0 ? 'in front' : 'behind'})` });
    return { tipo: T.clave, lente: T.lente, fs, s, h, sp, m, hp, real, derecha, tam, enfoque, potencia, radio, pasos };
  }

  const ejemplos = [
    { clave: 'lupa', nombre: 'Magnifying glass: object inside the focus', sc: { tipo: 'convergente', f: '10', s: '6', h: '2' } },
    { clave: 'proyector', nombre: 'Converging lens: real inverted image', sc: { tipo: 'convergente', f: '10', s: '30', h: '2' } },
    { clave: 'mirilla', nombre: 'Diverging lens (door viewer)', sc: { tipo: 'divergente', f: '15', s: '40', h: '4' } },
    { clave: 'afeitado', nombre: 'Shaving mirror (concave)', sc: { tipo: 'concavo', f: '40', s: '15', h: '3' } },
    { clave: 'maquillaje', nombre: 'Concave mirror: real image', sc: { tipo: 'concavo', f: '20', s: '50', h: '5' } },
    { clave: 'sis-dos', nombre: 'Two converging lenses in a row', sc: { modo: 'sistema', s: '30', h: '2', datos: 'converging 10\nconverging 5 25' } },
    { clave: 'sis-conv-div', nombre: 'System with a virtual object: converging + diverging', sc: { modo: 'sistema', s: '60', h: '4', datos: 'converging 20\ndiverging 10 10' } },
    { clave: 'sis-contacto', nombre: 'Two lenses in contact (equivalent f)', sc: { modo: 'sistema', s: '60', h: '2', datos: 'converging 20\nconverging 30 0' } },
    { clave: 'sis-microscopio', nombre: 'Compound microscope (objective and eyepiece)', sc: { modo: 'sistema', s: '1.2', h: '0.1', datos: 'converging 1\nconverging 5 9' } },
    { clave: 'sis-afocal', nombre: 'Final image at infinity', sc: { modo: 'sistema', s: '30', h: '2', datos: 'converging 10\nconverging 5 20' } },
    { clave: 'snell-agua', nombre: 'Snell: from air to water at 40°', sc: { modo: 'refraccion', sub: 'snell', n1: '1', n2: '1,33', t1: '40' } },
    { clave: 'snell-total', nombre: 'Total internal reflection: from glass to air at 50°', sc: { modo: 'refraccion', sub: 'snell', n1: '1,5', n2: '1', t1: '50' } },
    { clave: 'prisma-60', nombre: 'Equilateral glass prism (n = 1.5) with 40° incidence', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '40' } },
    { clave: 'prisma-no-sale', nombre: '60° prism where the light does not come out (small incidence)', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '10' } },
    { clave: 'lupa-aumento', nombre: 'Magnifying glass of 8 cm focal length with a relaxed eye', sc: { modo: 'instrumento', sub: 'lupa', f: '8', D: '25', imagen: 'infinito' } },
    { clave: 'lupa-cercano', nombre: 'Magnifying glass of 5 cm with the image at the near point', sc: { modo: 'instrumento', sub: 'lupa', f: '5', D: '25', imagen: 'cercano' } },
    { clave: 'kepler', nombre: 'Keplerian telescope: 100 cm objective and 2.5 cm eyepiece', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'kepler', fo: '100', fe: '2,5', Do: '10', lam: '550' } },
    { clave: 'galileo', nombre: 'Galilean telescope: 30 cm objective and 6 cm diverging eyepiece', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'galileo', fo: '30', fe: '6', Do: '3', lam: '550' } },
    { clave: 'retrovisor', nombre: 'Rear-view mirror (convex)', sc: { tipo: 'convexo', f: '30', s: '200', h: '150' } },
  ];

  return { resolver, ejemplos, f, TIPOS };
})();

