const Optica = (() => {
  const TIPOS = [
    { clave: 'convergente', nombre: 'Sammellinse', lente: true, signo: 1 },
    { clave: 'divergente', nombre: 'Zerstreuungslinse', lente: true, signo: -1 },
    { clave: 'concavo', nombre: 'Hohlspiegel', lente: false, signo: 1 },
    { clave: 'convexo', nombre: 'Wölbspiegel', lente: false, signo: -1 },
  ];
  const f = (x, d = 4) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    const s = a >= 1e6 || a < 1e-3 ? x.toExponential(d - 1).replace(/\.?0+e/, 'e').replace('e', '·10^').replace(/\^([+-]?)(\d+)/, (_, sg, e) => `<sup>${sg === '-' ? '−' : ''}${+e}</sup>`) : String(+x.toPrecision(d));
    return s.replace('.', ',').replace('-', '−');
  };
  const leeNum = (s) => +String(s ?? '').trim().replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-').replace(/[·x×*]10\^?([+\-]?\d+)/i, 'e$1');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  function lee(sc, k, nom) {
    if (vacio(sc[k])) throw new Error(`Es fehlt ${nom}`);
    const v = leeNum(sc[k]);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} muss eine Zahl sein`);
    if (v <= 0) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} muss größer als 0 sein`);
    return v;
  }

  function leeElementos(texto) {
    const lineas = String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new Error('Schreibe mindestens eine Linse: eine Zeile pro Linse, zum Beispiel „convergent 10“ und „divergent 15 8“');
    if (lineas.length > 6) throw new Error('Höchstens 6 Linsen');
    return lineas.map((l, i) => {
      const tk = l.split(/[\s;]+/).filter(Boolean), nombre = `Linse ${i + 1}`;
      let signo = 0;
      if (/^[a-zñ]/i.test(tk[0])) {
        const t = tk.shift().toLowerCase();
        if (/^(conv|c$)/.test(t)) signo = 1; else if (/^(div|d$)/.test(t)) signo = -1; else throw new Error(`Schreibe bei ${nombre} „convergent“ oder „divergent“ (oder nur die Zahl, mit Vorzeichen)`);
      }
      const fv = leeNum(tk[0]);
      if (tk[0] === undefined || !isFinite(fv)) throw new Error(`Die Brennweite von ${nombre} fehlt`);
      if (fv === 0) throw new Error(`Die Brennweite von ${nombre} darf nicht 0 sein`);
      const fs = signo ? signo * Math.abs(fv) : fv;
      let d = 0;
      if (i > 0) {
        if (tk[1] === undefined) throw new Error(`Der Abstand zwischen Linse ${i} und Linse ${i + 1} fehlt (dritte Zahl in Zeile ${i + 1})`);
        d = leeNum(tk[1]);
        if (!isFinite(d) || d < 0) throw new Error(`Der Abstand von ${nombre} muss eine Zahl größer oder gleich 0 sein`);
      }
      return { fs, d };
    });
  }

  function sistema(sc) {
    const s0 = lee(sc, 's', 'die Gegenstandsweite'), h = lee(sc, 'h', 'die Gegenstandshöhe'), E = leeElementos(sc.datos);
    const filas = [], pasos = [], fmt = (v) => (isFinite(v) ? f(v) : '∞'), mul = (P, Q) => [P[0] * Q[0] + P[1] * Q[2], P[0] * Q[1] + P[1] * Q[3], P[2] * Q[0] + P[3] * Q[2], P[2] * Q[1] + P[3] * Q[3]];
    let x = 0, M = [1, 0, 0, 1]; // matriz de rayos (A, B, C, D) de la primera a la última lente
    pasos.push({ t: 'Konvention', html: `Jede Linse erzeugt ein Bild, und dieses Bild ist der Gegenstand der nächsten. $s_i$ ist die Gegenstandsweite zur Linse $i$ (positiv, wenn reell, negativ, wenn virtuell) und $s′_i$ die ihres Bildes (positiv nach rechts). Für jede Linse gilt $1/s_i + 1/s′_i = 1/f_i$, und der Abstand macht das vorherige Bild zum Gegenstand: $s_i = d_i − s′_{i−1}$.` });
    pasos.push({ t: 'Daten', html: `Gegenstand bei $s_1 = ${f(s0)} "cm"$ von der ersten Linse, mit $h = ${f(h)} "cm"$. ${E.map((e, i) => `Linse ${i + 1}: $f_${i + 1} = ${f(e.fs)} "cm"$${i ? `, im Abstand $d_${i + 1} = ${f(e.d)} "cm"$ von der vorherigen` : ''}`).join('; ')}.` });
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
      const nat = !isFinite(sp) ? 'die Strahlen treten parallel aus: Das Bild liegt im Unendlichen' : sp > 0 ? 'reelles Bild' : 'virtuelles Bild';
      let html;
      if (!isFinite(s)) html = `Die Strahlen treffen parallel ein (das vorherige Bild lag im Unendlichen): $1/s_${i + 1} = 0$ und $s′_${i + 1} = f_${i + 1} = ${f(fs)} "cm"$ (das Bild entsteht in der Brennebene).`;
      else html = `${i ? `$s_${i + 1} = d_${i + 1} − s′_${i} = ${f(e.d)} − (${fmt(prev.sp)}) = ${f(s)} "cm"$${s < 0 ? ' (virtueller Gegenstand: Die Strahlen treffen konvergierend auf einen Punkt hinter der Linse)' : ''}.<br>` : ''}$1/s′_${i + 1} = 1/f_${i + 1} − 1/s_${i + 1} = 1/(${f(fs)}) − 1/(${f(s)})$ ⇒ $s′_${i + 1} = ${fmt(sp)} "cm"$ (${nat})${isFinite(m) ? `, $m_${i + 1} = −s′_${i + 1}/s_${i + 1} = ${f(m)}$` : ''}.`;
      pasos.push({ t: `Linse ${i + 1}`, html });
    });
    const n = filas.length, U = filas[n - 1], spF = U.sp, xImg = isFinite(spF) ? U.x + spF : Infinity;
    const traza = (y0, th0) => { let y = y0, th = th0, xa = -s0; const pts = [[xa, y]]; for (const r of filas) { y += th * (r.x - xa); xa = r.x; pts.push([xa, y]); th -= y / r.fs; } return { pts, y, th, xa }; };
    const A = traza(h, 0), B = traza(h, -h / s0);
    const hp = isFinite(spF) ? B.y + B.th * spF : NaN, mTot = isFinite(hp) ? hp / h : NaN;
    const feq = Math.abs(M[2]) > 1e-12 ? -1 / M[2] : Infinity;
    const real = isFinite(spF) && spF > 0, derecha = isFinite(mTot) && mTot > 0, tam = !isFinite(mTot) ? '' : Math.abs(Math.abs(mTot) - 1) < 1e-9 ? 'gleicher' : Math.abs(mTot) > 1 ? 'größerer' : 'kleinerer';
    pasos.push({ t: 'Gesamtvergrößerung', html: isFinite(mTot) ? `$m = ${filas.map((r) => `m_${r.i}`).join(' · ')} = ${filas.map((r) => `(${fmt(r.m)})`).join(' · ')} = ${f(mTot)}$, was mit $h′/h$ übereinstimmt, wenn man dem Mittelpunktstrahl der ersten Linse folgt. Das Endbild liegt $${f(spF)} "cm"$ von der letzten Linse entfernt: ${real ? 'reell' : 'virtuell'}, ${derecha ? 'aufrecht' : 'umgekehrt'} und von ${tam === 'igual' ? 'gleicher' : tam} Größe. $h′ = m·h = ${f(hp)} "cm"$.` : 'Das Endbild liegt im Unendlichen: Für diesen Gegenstand ist das System afokal, und eine laterale Vergrößerung lässt sich nicht angeben (man verwendet die Winkelvergrößerung).' });
    if (n > 1) pasos.push({ t: 'Ersatzlinse', html: isFinite(feq) ? `Mit den Strahlmatrizen der $${n}$ Linsen entspricht das System einer Linse mit $f = −1/C = ${f(feq)} "cm"$ (Brechkraft $${f(100 / feq)} "D"$)${n === 2 ? `. Für zwei dünne Linsen gilt $1/f = 1/f_1 + 1/f_2 − d/(f_1 f_2) = ${f(1 / feq)} "cm"^{−1}$` : ''}.` : 'Die Strahlmatrix hat $C = 0$: Das System ist afokal (ein paralleles Bündel tritt parallel aus, wie bei einem Fernrohr).' });
    return { modo: 'sistema', s: s0, h, filas, n, sp: spF, m: mTot, hp, real, derecha, tam, enfoque: !isFinite(spF), feq, potencia: isFinite(feq) ? 100 / feq : 0, xImg, rayoA: A, rayoB: B, pasos, lente: true };
  }

  const RAD = Math.PI / 180, gr = (x) => x / RAD;
  function num(sc, k, nom, { pos = false, min, max } = {}) {
    if (vacio(sc[k])) throw new Error(`Es fehlt ${nom}`);
    const v = leeNum(sc[k]), Nom = nom[0].toUpperCase() + nom.slice(1);
    if (!isFinite(v)) throw new Error(`${Nom} muss eine Zahl sein`);
    if (pos && v <= 0) throw new Error(`${Nom} muss größer als 0 sein`);
    if (min !== undefined && v < min) throw new Error(`${Nom} darf nicht kleiner als ${min} sein`);
    if (max !== undefined && v > max) throw new Error(`${Nom} darf nicht größer als ${max} sein`);
    return v;
  }
  function refraccion(sc) {
    return sc.sub === 'prisma' ? prisma(sc) : snell(sc);
  }
  function snell(sc) {
    const n1 = num(sc, 'n1', 'die Brechzahl des ersten Mediums', { pos: true }), n2 = num(sc, 'n2', 'die Brechzahl des zweiten Mediums', { pos: true }), t1 = num(sc, 't1', 'der Einfallswinkel', { min: 0, max: 90 });
    const sen2 = (n1 * Math.sin(t1 * RAD)) / n2, tir = sen2 > 1 + 1e-12, t2 = tir ? NaN : gr(Math.asin(Math.min(1, sen2)));
    const crit = n1 > n2 ? gr(Math.asin(n2 / n1)) : NaN, brew = gr(Math.atan(n2 / n1)), R0 = ((n1 - n2) / (n1 + n2)) ** 2;
    const pasos = [{ t: 'Daten', html: `$n_1 = ${f(n1)}$, $n_2 = ${f(n2)}$, Einfallswinkel $θ_1 = ${f(t1)}°$ (von der Normalen aus gemessen)` }];
    pasos.push({ t: 'Snelliussches Gesetz', html: `$n_1 sin θ_1 = n_2 sin θ_2$, also $sin θ_2 = ${f(n1)}·sin ${f(t1)}°/${f(n2)} = ${f(sen2)}$` });
    pasos.push(tir
      ? { t: 'Totalreflexion', html: `$sin θ_2 > 1$: Es gibt keinen gebrochenen Strahl und das gesamte Licht wird mit $θ_r = θ_1 = ${f(t1)}°$ reflektiert` }
      : { t: 'Brechungswinkel', html: `$θ_2 = arcsin(${f(sen2)}) = ${f(t2)}°$ ${n1 > n2 ? '(er wird von der Normalen weg gebrochen: das zweite Medium ist optisch dünner)' : n1 < n2 ? '(er wird zur Normalen hin gebrochen)' : '(keine Ablenkung)'}; der Strahl wird um $|θ_1 − θ_2| = ${f(Math.abs(t1 - t2))}°$ abgelenkt` });
    pasos.push(n1 > n2
      ? { t: 'Kritischer Winkel', html: `$θ_c = arcsin(n_2/n_1) = arcsin(${f(n2 / n1)}) = ${f(crit)}°$: bei $θ_1 > θ_c$ tritt Totalreflexion auf` }
      : { t: 'Kritischer Winkel', html: `Es gibt keinen: $n_1 ≤ n_2$, beim Übergang in ein dichteres Medium wird das Licht immer gebrochen` });
    pasos.push({ t: 'Brewster und Reflexion bei senkrechtem Einfall', html: `$θ_B = arctan(n_2/n_1) = ${f(brew)}°$ (bei diesem Winkel wird die Komponente parallel zur Einfallsebene nicht reflektiert); bei senkrechtem Einfall werden $R = ((n_1 − n_2)/(n_1 + n_2))^2 = ${f(R0 * 100)} %$ reflektiert` });
    return { modo: 'refraccion', sub: 'snell', n1, n2, t1, t2, tir, crit, brew, R0, desv: tir ? NaN : Math.abs(t1 - t2), pasos };
  }
  function prisma(sc) {
    const A = num(sc, 'A', 'der Winkel des Prismas', { pos: true, max: 150 }), n = num(sc, 'n', 'die Brechzahl des Prismas', { pos: true }), n0 = num(sc, 'n0', 'die Brechzahl des Mediums', { pos: true }), t1 = num(sc, 't1', 'der Einfallswinkel', { min: -90, max: 90 });
    const nr = n / n0, crit = nr > 1 ? gr(Math.asin(1 / nr)) : NaN;
    const pasos = [{ t: 'Daten', html: `Prisma mit brechendem Winkel $A = ${f(A)}°$ und Brechzahl $n = ${f(n)}$ in einem Medium der Brechzahl $${f(n0)}$ (relative Brechzahl $${f(nr)}$); Einfall $θ_1 = ${f(t1)}°$ auf der ersten Fläche` }];
    if (nr <= 1) throw new Error('Das Prisma muss optisch dichter sein als das umgebende Medium (n größer als das des Mediums)');
    const sr1 = Math.sin(t1 * RAD) / nr, r1 = gr(Math.asin(sr1)), r2 = A - r1, sr2 = nr * Math.sin(r2 * RAD);
    pasos.push({ t: 'Erste Fläche', html: `$sin r_1 = sin θ_1/n = ${f(sr1)}$, also $r_1 = ${f(r1)}°$` });
    pasos.push({ t: 'Im Prisma', html: `Im Dreieck des Strahls gilt $r_1 + r_2 = A$, also $r_2 = ${f(A)}° − ${f(r1)}° = ${f(r2)}°$` });
    const tir = sr2 > 1 + 1e-12 || r2 < -90 || r2 > 90, A2 = A;
    const th1lim = A2 > 2 * crit ? NaN : gr(Math.asin(Math.min(1, nr * Math.sin((A2 - crit) * RAD)))), simetrico = nr * Math.sin((A2 / 2) * RAD) <= 1;
    const t1min = simetrico ? gr(Math.asin(nr * Math.sin((A2 / 2) * RAD))) : NaN, dmin = simetrico ? 2 * t1min - A2 : NaN;
    let t4 = NaN, desv = NaN;
    if (tir) pasos.push({ t: 'Zweite Fläche', html: `$sin θ_4 = n sin r_2 = ${f(sr2)} > 1$: Totalreflexion, an der zweiten Fläche tritt kein Licht aus` + (isFinite(th1lim) ? `; damit Licht austritt, braucht man $θ_1 ≥ ${f(th1lim)}°$` : '; bei diesem brechenden Winkel tritt bei keinem Einfallswinkel Licht aus') });
    else {
      t4 = gr(Math.asin(sr2)); desv = t1 + t4 - A;
      pasos.push({ t: 'Zweite Fläche', html: `$sin θ_4 = n sin r_2 = ${f(nr)}·sin ${f(r2)}° = ${f(sr2)}$, also $θ_4 = ${f(t4)}°$` });
      pasos.push({ t: 'Ablenkung', html: `$δ = θ_1 + θ_4 − A = ${f(t1)}° + ${f(t4)}° − ${f(A)}° = ${f(desv)}°$` });
    }
    pasos.push(simetrico
      ? { t: 'Minimale Ablenkung', html: `Sie tritt beim symmetrischen Strahl auf ($θ_4 = θ_1$): $θ_1 = arcsin(n sin(A/2)) = ${f(t1min)}°$ und $δ_{mín} = 2 θ_1 − A = ${f(dmin)}°$` }
      : { t: 'Minimale Ablenkung', html: `Der symmetrische Strahl tritt nicht aus ($n sin(A/2) > 1$): bei diesem brechenden Winkel gibt es keine minimale Ablenkung` });
    return { modo: 'refraccion', sub: 'prisma', A, n, n0, nr, t1, r1, r2, t4, tir, desv, dmin, t1min, th1lim, crit, pasos };
  }

  function instrumento(sc) {
    return sc.sub === 'telescopio' ? telescopio(sc) : lupa(sc);
  }
  function lupa(sc) {
    const fm = num(sc, 'f', 'die Brennweite', { pos: true }), D = num(sc, 'D', 'der Abstand des Nahpunkts', { pos: true }), enInf = sc.imagen === 'infinito';
    const s = enInf ? fm : (fm * D) / (fm + D), M = enInf ? D / fm : 1 + D / fm, P = 100 / fm;
    const pasos = [{ t: 'Daten', html: `Lupe mit $f = ${f(fm)} "cm"$ (Brechkraft $P = 1/f = ${f(P)} "D"$) und ein Auge mit Nahpunkt $D = ${f(D)} "cm"$` }];
    pasos.push({ t: 'Winkelvergrößerung', html: `Es ist das Verhältnis zwischen dem Winkel mit der Lupe und dem Winkel mit bloßem Auge in der Entfernung $D$: $M = θ′/θ$` });
    pasos.push(enInf
      ? { t: 'Bild im Unendlichen (entspanntes Auge)', html: `Der Gegenstand liegt im Brennpunkt: $s = f = ${f(s)} "cm"$ und $M = D/f = ${f(D)}/${f(fm)} = ${f(M)}$` }
      : { t: 'Bild im Nahpunkt (maximale Vergrößerung)', html: `$1/s = 1/f + 1/D$, also $s = ${f(s)} "cm"$ (innerhalb der Brennweite); das virtuelle Bild liegt bei $${f(D)} "cm"$ und $M = 1 + D/f = 1 + ${f(D)}/${f(fm)} = ${f(M)}$` });
    return { modo: 'instrumento', sub: 'lupa', f: fm, D, enInf, s, M, P, pasos };
  }
  function telescopio(sc) {
    const fo = num(sc, 'fo', 'die Brennweite des Objektivs', { pos: true }), fe = num(sc, 'fe', 'die Brennweite des Okulars', { pos: true }), Do = num(sc, 'Do', 'der Durchmesser des Objektivs', { pos: true }), gal = sc.tipo === 'galileo', lam = num(sc, 'lam', 'die Wellenlänge', { pos: true });
    const M = fo / fe, L = gal ? fo - fe : fo + fe;
    if (gal && fe >= fo) throw new Error('Beim Galilei-Fernrohr muss das Okular kürzer sein als das Objektiv');
    const pupila = Do / M, res = 1.22 * (lam * 1e-9) / (Do / 100), mmin = Do * 10 / 7, mmax = Do * 10 * 2;
    const pasos = [{ t: 'Daten', html: `Objektiv mit $f_o = ${f(fo)} "cm"$ und Durchmesser $D_o = ${f(Do)} "cm"$; ${gal ? 'zerstreuendes' : 'sammelndes'} Okular mit $|f_e| = ${f(fe)} "cm"$` }];
    pasos.push({ t: 'Winkelvergrößerung', html: `$M = −f_o/f_e = ${gal ? '' : '−'}${f(fo)}/${f(fe)} = ${f(gal ? M : -M)}$ (${gal ? 'imagen derecha' : 'imagen invertida'})` });
    pasos.push({ t: 'Rohrlänge', html: gal ? `Das zerstreuende Okular sitzt vor dem Brennpunkt des Objektivs: $L = f_o − |f_e| = ${f(L)} "cm"$` : `Die Brennpunkte fallen zusammen: $L = f_o + f_e = ${f(L)} "cm"$` });
    pasos.push({ t: 'Austrittspupille', html: `$D_s = D_o/M = ${f(Do)}/${f(M)} = ${f(pupila * 10)} "mm"$ (ist sie größer als die Pupille des Auges, nachts etwa 7 mm, geht Licht verloren)` });
    pasos.push({ t: 'Auflösungsvermögen', html: `Rayleigh-Kriterium mit $λ = ${f(lam)} "nm"$: $θ_{mín} = 1,22 λ/D_o = ${f(res)} "rad" = ${f(res * 206264.806)}″$` });
    pasos.push({ t: 'Nützliche Vergrößerungen', html: `Minimum (Austrittspupille von 7 mm) $≈ D_o/7 "mm" = ${f(mmin)}$; nützliches Maximum $≈ 2 D_o("mm") = ${f(mmax)}$` + (M < mmin ? ': bei dieser Vergrößerung ist die Austrittspupille größer als die des Auges' : M > mmax ? ': bei dieser Vergrößerung wird das Bild unscharf und man erkennt keine weiteren Details' : '') });
    return { modo: 'instrumento', sub: 'telescopio', tipo: gal ? 'galileo' : 'kepler', fo, fe, Do, lam, M, L, pupila, res, mmin, mmax, pasos };
  }

  function resolver(sc) {
    if (sc.modo === 'sistema') return sistema(sc);
    if (sc.modo === 'refraccion') return refraccion(sc);
    if (sc.modo === 'instrumento') return instrumento(sc);
    const T = TIPOS.find((x) => x.clave === sc.tipo);
    if (!T) throw new Error('Wähle die Art der Linse oder des Spiegels');
    const fm = lee(sc, 'f', 'die Brennweite'), s = lee(sc, 's', 'die Gegenstandsweite'), h = lee(sc, 'h', 'die Gegenstandshöhe');
    const fs = T.signo * fm, enfoque = Math.abs(s - fs) < 1e-9 * Math.max(s, fm);
    const sp = enfoque ? Infinity : 1 / (1 / fs - 1 / s), m = enfoque ? Infinity : -sp / s, hp = m * h;
    const real = !enfoque && sp > 0, derecha = !enfoque && m > 0;
    const tam = enfoque ? '' : Math.abs(Math.abs(m) - 1) < 1e-9 ? 'gleicher' : Math.abs(m) > 1 ? 'größerer' : 'kleinerer';
    const potencia = 100 / fs, radio = 2 * fs; // dioptrías (f en cm) y radio de curvatura del espejo
    const pasos = [
      { t: 'Konvention', html: `Es gilt „reell ist positiv“: $f > 0$ bei ${T.lente ? 'der Sammellinse' : 'dem Hohlspiegel'} und $f < 0$ bei ${T.lente ? 'der Zerstreuungslinse' : 'dem Wölbspiegel'}. Hier ist $f = ${f(fs)} "cm"$.` },
      { t: 'Daten', html: `$f = ${f(fs)} "cm"$, $s = ${f(s)} "cm"$, $h = ${f(h)} "cm"$` },
    ];
    if (enfoque) {
      pasos.push({ t: 'Lage des Bildes', html: `$1/s′ = 1/f − 1/s = 0$: Der Gegenstand steht im Brennpunkt, die Strahlen treten parallel aus, und das Bild entsteht im Unendlichen.` });
    } else {
      pasos.push(
        { t: 'Lage des Bildes', html: `$1/s′ = 1/f − 1/s = 1/(${f(fs)}) − 1/${f(s)} = ${f(1 / sp)} "cm"^{−1}$` },
        { t: 'Bildweite', html: `$s′ = ${f(sp)} "cm"$ ⇒ ${real ? `reelles Bild, ${T.lente ? 'auf der anderen Seite der Linse' : 'vor dem Spiegel'}` : `virtuelles Bild, ${T.lente ? 'auf derselben Seite wie der Gegenstand' : 'hinter dem Spiegel'}`}` },
        { t: 'Abbildungsmaßstab', html: `$m = −s′/s = −(${f(sp)})/${f(s)} = ${f(m)}$ ⇒ Bild ${derecha ? 'aufrecht' : 'umgekehrt'} und von ${tam === 'igual' ? 'gleicher' : tam} Größe` },
        { t: 'Höhe des Bildes', html: `$h′ = m·h = ${f(m)}·${f(h)} = ${f(hp)} "cm"$` },
      );
    }
    pasos.push(T.lente
      ? { t: 'Leistung', html: `$P = 1/f = 1/(${f(fs / 100)} "m") = ${f(potencia)} "D"$` }
      : { t: 'Krümmungsradius', html: `$R = 2f = ${f(radio)} "cm"$ (der Krümmungsmittelpunkt liegt ${f(Math.abs(radio))} cm ${fs > 0 ? 'vor' : 'hinter'} dem Spiegel)` });
    return { tipo: T.clave, lente: T.lente, fs, s, h, sp, m, hp, real, derecha, tam, enfoque, potencia, radio, pasos };
  }

  const ejemplos = [
    { clave: 'lupa', nombre: 'Lupe: Gegenstand innerhalb der Brennweite', sc: { tipo: 'convergente', f: '10', s: '6', h: '2' } },
    { clave: 'proyector', nombre: 'Sammellinse: reelles umgekehrtes Bild', sc: { tipo: 'convergente', f: '10', s: '30', h: '2' } },
    { clave: 'mirilla', nombre: 'Zerstreuungslinse (Türspion)', sc: { tipo: 'divergente', f: '15', s: '40', h: '4' } },
    { clave: 'afeitado', nombre: 'Rasierspiegel (Hohlspiegel)', sc: { tipo: 'concavo', f: '40', s: '15', h: '3' } },
    { clave: 'maquillaje', nombre: 'Hohlspiegel: reelles Bild', sc: { tipo: 'concavo', f: '20', s: '50', h: '5' } },
    { clave: 'sis-dos', nombre: 'Zwei Sammellinsen hintereinander', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergent 10\nconvergent 5 25' } },
    { clave: 'sis-conv-div', nombre: 'System mit virtuellem Gegenstand: Sammel- + Zerstreuungslinse', sc: { modo: 'sistema', s: '60', h: '4', datos: 'convergent 20\ndivergent 10 10' } },
    { clave: 'sis-contacto', nombre: 'Zwei Linsen in Kontakt (Ersatzbrennweite)', sc: { modo: 'sistema', s: '60', h: '2', datos: 'convergent 20\nconvergent 30 0' } },
    { clave: 'sis-microscopio', nombre: 'Zusammengesetztes Mikroskop (Objektiv und Okular)', sc: { modo: 'sistema', s: '1.2', h: '0.1', datos: 'convergent 1\nconvergent 5 9' } },
    { clave: 'sis-afocal', nombre: 'Endbild im Unendlichen', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergent 10\nconvergent 5 20' } },
    { clave: 'snell-agua', nombre: 'Snellius: von Luft in Wasser bei 40°', sc: { modo: 'refraccion', sub: 'snell', n1: '1', n2: '1,33', t1: '40' } },
    { clave: 'snell-total', nombre: 'Totalreflexion: von Glas in Luft bei 50°', sc: { modo: 'refraccion', sub: 'snell', n1: '1,5', n2: '1', t1: '50' } },
    { clave: 'prisma-60', nombre: 'Gleichseitiges Glasprisma (n = 1,5) bei 40° Einfall', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '40' } },
    { clave: 'prisma-no-sale', nombre: '60°-Prisma, bei dem kein Licht austritt (kleiner Einfallswinkel)', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '10' } },
    { clave: 'lupa-aumento', nombre: 'Lupe mit 8 cm Brennweite bei entspanntem Auge', sc: { modo: 'instrumento', sub: 'lupa', f: '8', D: '25', imagen: 'infinito' } },
    { clave: 'lupa-cercano', nombre: 'Lupe mit 5 cm bei Bild im Nahpunkt', sc: { modo: 'instrumento', sub: 'lupa', f: '5', D: '25', imagen: 'cercano' } },
    { clave: 'kepler', nombre: 'Kepler-Fernrohr: Objektiv 100 cm und Okular 2,5 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'kepler', fo: '100', fe: '2,5', Do: '10', lam: '550' } },
    { clave: 'galileo', nombre: 'Galilei-Fernrohr: Objektiv 30 cm und zerstreuendes Okular 6 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'galileo', fo: '30', fe: '6', Do: '3', lam: '550' } },
    { clave: 'retrovisor', nombre: 'Rückspiegel (Wölbspiegel)', sc: { tipo: 'convexo', f: '30', s: '200', h: '150' } },
  ];

  return { resolver, ejemplos, f, TIPOS };
})();

