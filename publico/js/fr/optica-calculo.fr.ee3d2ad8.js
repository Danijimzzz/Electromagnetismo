const Optica = (() => {
  const TIPOS = [
    { clave: 'convergente', nombre: 'Lentille convergente', lente: true, signo: 1 },
    { clave: 'divergente', nombre: 'Lentille divergente', lente: true, signo: -1 },
    { clave: 'concavo', nombre: 'Miroir concave', lente: false, signo: 1 },
    { clave: 'convexo', nombre: 'Miroir convexe', lente: false, signo: -1 },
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
    if (vacio(sc[k])) throw new Error(`Il manque ${nom}`);
    const v = leeNum(sc[k]);
    if (!isFinite(v)) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} doit être un nombre`);
    if (v <= 0) throw new Error(`${nom[0].toUpperCase() + nom.slice(1)} doit être supérieur à 0`);
    return v;
  }

  function leeElementos(texto) {
    const lineas = String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new Error('Saisis au moins une lentille : une ligne par lentille, par exemple « convergente 10 » et « divergente 15 8 »');
    if (lineas.length > 6) throw new Error('Six lentilles au maximum');
    return lineas.map((l, i) => {
      const tk = l.split(/[\s;]+/).filter(Boolean), nombre = `la lentille ${i + 1}`;
      let signo = 0;
      if (/^[a-zñ]/i.test(tk[0])) {
        const t = tk.shift().toLowerCase();
        if (/^(conv|c$)/.test(t)) signo = 1; else if (/^(div|d$)/.test(t)) signo = -1; else throw new Error(`Dans ${nombre}, écris « convergente » ou « divergente » (ou seulement le nombre, avec son signe)`);
      }
      const fv = leeNum(tk[0]);
      if (tk[0] === undefined || !isFinite(fv)) throw new Error(`Il manque la distance focale de ${nombre}`);
      if (fv === 0) throw new Error(`La distance focale de ${nombre} ne peut pas être 0`);
      const fs = signo ? signo * Math.abs(fv) : fv;
      let d = 0;
      if (i > 0) {
        if (tk[1] === undefined) throw new Error(`Il manque la séparation entre la lentille ${i} et la lentille ${i + 1} (troisième nombre de la ligne ${i + 1})`);
        d = leeNum(tk[1]);
        if (!isFinite(d) || d < 0) throw new Error(`La séparation de ${nombre} doit être un nombre supérieur ou égal à 0`);
      }
      return { fs, d };
    });
  }

  function sistema(sc) {
    const s0 = lee(sc, 's', 'la distance de l’objet'), h = lee(sc, 'h', 'la hauteur de l’objet'), E = leeElementos(sc.datos);
    const filas = [], pasos = [], fmt = (v) => (isFinite(v) ? f(v) : '∞'), mul = (P, Q) => [P[0] * Q[0] + P[1] * Q[2], P[0] * Q[1] + P[1] * Q[3], P[2] * Q[0] + P[3] * Q[2], P[2] * Q[1] + P[3] * Q[3]];
    let x = 0, M = [1, 0, 0, 1]; // matriz de rayos (A, B, C, D) de la primera a la última lente
    pasos.push({ t: 'Convention', html: `Chaque lentille forme une image et cette image est l’objet de la suivante. $s_i$ est la distance de l’objet à la lentille $i$ (positive si elle est réelle, négative si elle est virtuelle) et $s′_i$ celle de son image (positive vers la droite). Pour chaque lentille, on a $1/s_i + 1/s′_i = 1/f_i$, et la séparation transforme l’image précédente en objet : $s_i = d_i − s′_{i−1}$.` });
    pasos.push({ t: 'Données', html: `Objet à $s_1 = ${f(s0)} "cm"$ de la première lentille, de hauteur $h = ${f(h)} "cm"$. ${E.map((e, i) => `Lentille ${i + 1} : $f_${i + 1} = ${f(e.fs)} "cm"$${i ? `, à $d_${i + 1} = ${f(e.d)} "cm"$ de la précédente` : ''}`).join(' ; ')}.` });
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
      const nat = !isFinite(sp) ? 'les rayons ressortent parallèles : l’image est à l’infini' : sp > 0 ? 'image réelle' : 'image virtuelle';
      let html;
      if (!isFinite(s)) html = `Les rayons arrivent parallèles (l’image précédente était à l’infini) : $1/s_${i + 1} = 0$ et $s′_${i + 1} = f_${i + 1} = ${f(fs)} "cm"$ (l’image se forme dans le plan focal).`;
      else html = `${i ? `$s_${i + 1} = d_${i + 1} − s′_${i} = ${f(e.d)} − (${fmt(prev.sp)}) = ${f(s)} "cm"$${s < 0 ? ' (objet virtuel : les rayons arrivent en convergeant vers un point situé derrière la lentille)' : ''}.<br>` : ''}$1/s′_${i + 1} = 1/f_${i + 1} − 1/s_${i + 1} = 1/(${f(fs)}) − 1/(${f(s)})$ ⇒ $s′_${i + 1} = ${fmt(sp)} "cm"$ (${nat})${isFinite(m) ? `, $m_${i + 1} = −s′_${i + 1}/s_${i + 1} = ${f(m)}$` : ''}.`;
      pasos.push({ t: `Lentille ${i + 1}`, html });
    });
    const n = filas.length, U = filas[n - 1], spF = U.sp, xImg = isFinite(spF) ? U.x + spF : Infinity;
    const traza = (y0, th0) => { let y = y0, th = th0, xa = -s0; const pts = [[xa, y]]; for (const r of filas) { y += th * (r.x - xa); xa = r.x; pts.push([xa, y]); th -= y / r.fs; } return { pts, y, th, xa }; };
    const A = traza(h, 0), B = traza(h, -h / s0);
    const hp = isFinite(spF) ? B.y + B.th * spF : NaN, mTot = isFinite(hp) ? hp / h : NaN;
    const feq = Math.abs(M[2]) > 1e-12 ? -1 / M[2] : Infinity;
    const real = isFinite(spF) && spF > 0, derecha = isFinite(mTot) && mTot > 0, tam = !isFinite(mTot) ? '' : Math.abs(Math.abs(mTot) - 1) < 1e-9 ? 'égale' : Math.abs(mTot) > 1 ? 'plus grande' : 'plus petite';
    pasos.push({ t: 'Grandissement total', html: isFinite(mTot) ? `$m = ${filas.map((r) => `m_${r.i}`).join(' · ')} = ${filas.map((r) => `(${fmt(r.m)})`).join(' · ')} = ${f(mTot)}$, ce qui coïncide avec $h′/h$ en suivant le rayon qui passe par le centre de la première lentille. L’image finale est à $${f(spF)} "cm"$ de la dernière lentille : ${real ? 'réelle' : 'virtuelle'}, ${derecha ? 'droite' : 'renversée'} et de taille ${tam === 'égale' ? 'égale' : tam}. $h′ = m·h = ${f(hp)} "cm"$.` : 'L’image finale est à l’infini : pour cet objet, le système est afocal et on ne peut pas donner de grandissement transversal (on utilise le grossissement angulaire).' });
    if (n > 1) pasos.push({ t: 'Lentille équivalente', html: isFinite(feq) ? `Avec les matrices de rayons des $${n}$ lentilles, le système équivaut à une lentille de $f = −1/C = ${f(feq)} "cm"$ (vergence $${f(100 / feq)} "D"$)${n === 2 ? `. Pour deux lentilles minces, $1/f = 1/f_1 + 1/f_2 − d/(f_1 f_2) = ${f(1 / feq)} "cm"^{−1}$` : ''}.` : 'La matrice de rayons a $C = 0$ : le système est afocal (un faisceau parallèle ressort parallèle, comme dans une lunette astronomique).' });
    return { modo: 'sistema', s: s0, h, filas, n, sp: spF, m: mTot, hp, real, derecha, tam, enfoque: !isFinite(spF), feq, potencia: isFinite(feq) ? 100 / feq : 0, xImg, rayoA: A, rayoB: B, pasos, lente: true };
  }

  const RAD = Math.PI / 180, gr = (x) => x / RAD;
  function num(sc, k, nom, { pos = false, min, max } = {}) {
    if (vacio(sc[k])) throw new Error(`Il manque ${nom}`);
    const v = leeNum(sc[k]), Nom = nom[0].toUpperCase() + nom.slice(1);
    if (!isFinite(v)) throw new Error(`${Nom} doit être un nombre`);
    if (pos && v <= 0) throw new Error(`${Nom} doit être supérieur à 0`);
    if (min !== undefined && v < min) throw new Error(`${Nom} ne peut pas être inférieur à ${min}`);
    if (max !== undefined && v > max) throw new Error(`${Nom} ne peut pas être supérieur à ${max}`);
    return v;
  }
  function refraccion(sc) {
    return sc.sub === 'prisma' ? prisma(sc) : snell(sc);
  }
  function snell(sc) {
    const n1 = num(sc, 'n1', 'l\'indice du premier milieu', { pos: true }), n2 = num(sc, 'n2', 'l\'indice du deuxième milieu', { pos: true }), t1 = num(sc, 't1', 'l\'angle d\'incidence', { min: 0, max: 90 });
    const sen2 = (n1 * Math.sin(t1 * RAD)) / n2, tir = sen2 > 1 + 1e-12, t2 = tir ? NaN : gr(Math.asin(Math.min(1, sen2)));
    const crit = n1 > n2 ? gr(Math.asin(n2 / n1)) : NaN, brew = gr(Math.atan(n2 / n1)), R0 = ((n1 - n2) / (n1 + n2)) ** 2;
    const pasos = [{ t: 'Données', html: `$n_1 = ${f(n1)}$, $n_2 = ${f(n2)}$, angle d'incidence $θ_1 = ${f(t1)}°$ (mesuré depuis la normale)` }];
    pasos.push({ t: 'Loi de Snell', html: `$n_1 sin θ_1 = n_2 sin θ_2$, donc $sin θ_2 = ${f(n1)}·sin ${f(t1)}°/${f(n2)} = ${f(sen2)}$` });
    pasos.push(tir
      ? { t: 'Réflexion totale interne', html: `$sin θ_2 > 1$ : il n'y a pas de rayon réfracté et toute la lumière est réfléchie avec $θ_r = θ_1 = ${f(t1)}°$` }
      : { t: 'Angle réfracté', html: `$θ_2 = arcsin(${f(sen2)}) = ${f(t2)}°$ ${n1 > n2 ? '(il s\'éloigne de la normale : le deuxième milieu est optiquement moins dense)' : n1 < n2 ? '(il se rapproche de la normale)' : '(pas de déviation)'} ; le rayon est dévié de $|θ_1 − θ_2| = ${f(Math.abs(t1 - t2))}°$` });
    pasos.push(n1 > n2
      ? { t: 'Angle critique', html: `$θ_c = arcsin(n_2/n_1) = arcsin(${f(n2 / n1)}) = ${f(crit)}°$ : avec $θ_1 > θ_c$ il y a réflexion totale` }
      : { t: 'Angle critique', html: `Il n'y en a pas : $n_1 ≤ n_2$, la lumière est toujours réfractée en passant dans un milieu plus dense` });
    pasos.push({ t: 'Brewster et réflexion à incidence normale', html: `$θ_B = arctan(n_2/n_1) = ${f(brew)}°$ (sous cet angle la composante parallèle au plan d'incidence n'est pas réfléchie) ; à incidence normale on réfléchit $R = ((n_1 − n_2)/(n_1 + n_2))^2 = ${f(R0 * 100)} %$` });
    return { modo: 'refraccion', sub: 'snell', n1, n2, t1, t2, tir, crit, brew, R0, desv: tir ? NaN : Math.abs(t1 - t2), pasos };
  }
  function prisma(sc) {
    const A = num(sc, 'A', 'l\'angle du prisme', { pos: true, max: 150 }), n = num(sc, 'n', 'l\'indice du prisme', { pos: true }), n0 = num(sc, 'n0', 'l\'indice du milieu', { pos: true }), t1 = num(sc, 't1', 'l\'angle d\'incidence', { min: -90, max: 90 });
    const nr = n / n0, crit = nr > 1 ? gr(Math.asin(1 / nr)) : NaN;
    const pasos = [{ t: 'Données', html: `Prisme d'angle au sommet $A = ${f(A)}°$ et d'indice $n = ${f(n)}$ dans un milieu d'indice $${f(n0)}$ (indice relatif $${f(nr)}$) ; incidence $θ_1 = ${f(t1)}°$ sur la première face` }];
    if (nr <= 1) throw new Error('Le prisme doit être optiquement plus dense que le milieu qui l\'entoure (n supérieur à celui du milieu)');
    const sr1 = Math.sin(t1 * RAD) / nr, r1 = gr(Math.asin(sr1)), r2 = A - r1, sr2 = nr * Math.sin(r2 * RAD);
    pasos.push({ t: 'Première face', html: `$sin r_1 = sin θ_1/n = ${f(sr1)}$, donc $r_1 = ${f(r1)}°$` });
    pasos.push({ t: 'À l\'intérieur du prisme', html: `Dans le triangle formé par le rayon, $r_1 + r_2 = A$, donc $r_2 = ${f(A)}° − ${f(r1)}° = ${f(r2)}°$` });
    const tir = sr2 > 1 + 1e-12 || r2 < -90 || r2 > 90, A2 = A;
    const th1lim = A2 > 2 * crit ? NaN : gr(Math.asin(Math.min(1, nr * Math.sin((A2 - crit) * RAD)))), simetrico = nr * Math.sin((A2 / 2) * RAD) <= 1;
    const t1min = simetrico ? gr(Math.asin(nr * Math.sin((A2 / 2) * RAD))) : NaN, dmin = simetrico ? 2 * t1min - A2 : NaN;
    let t4 = NaN, desv = NaN;
    if (tir) pasos.push({ t: 'Deuxième face', html: `$sin θ_4 = n sin r_2 = ${f(sr2)} > 1$ : réflexion totale interne, aucune lumière ne sort par la deuxième face` + (isFinite(th1lim) ? `; il faut $θ_1 ≥ ${f(th1lim)}°$ pour que la lumière sorte` : '; avec cet angle au sommet, aucune lumière ne sort, quelle que soit l\'incidence') });
    else {
      t4 = gr(Math.asin(sr2)); desv = t1 + t4 - A;
      pasos.push({ t: 'Deuxième face', html: `$sin θ_4 = n sin r_2 = ${f(nr)}·sin ${f(r2)}° = ${f(sr2)}$, donc $θ_4 = ${f(t4)}°$` });
      pasos.push({ t: 'Déviation', html: `$δ = θ_1 + θ_4 − A = ${f(t1)}° + ${f(t4)}° − ${f(A)}° = ${f(desv)}°$` });
    }
    pasos.push(simetrico
      ? { t: 'Déviation minimale', html: `Elle se produit avec le rayon symétrique ($θ_4 = θ_1$) : $θ_1 = arcsin(n sin(A/2)) = ${f(t1min)}°$ et $δ_{mín} = 2 θ_1 − A = ${f(dmin)}°$` }
      : { t: 'Déviation minimale', html: `Le rayon symétrique ne sort pas ($n sin(A/2) > 1$) : avec cet angle au sommet il n'y a pas de déviation minimale` });
    return { modo: 'refraccion', sub: 'prisma', A, n, n0, nr, t1, r1, r2, t4, tir, desv, dmin, t1min, th1lim, crit, pasos };
  }

  function instrumento(sc) {
    return sc.sub === 'telescopio' ? telescopio(sc) : lupa(sc);
  }
  function lupa(sc) {
    const fm = num(sc, 'f', 'la distance focale', { pos: true }), D = num(sc, 'D', 'la distance du punctum proximum', { pos: true }), enInf = sc.imagen === 'infinito';
    const s = enInf ? fm : (fm * D) / (fm + D), M = enInf ? D / fm : 1 + D / fm, P = 100 / fm;
    const pasos = [{ t: 'Données', html: `Loupe de $f = ${f(fm)} "cm"$ (puissance $P = 1/f = ${f(P)} "D"$) et œil de punctum proximum $D = ${f(D)} "cm"$` }];
    pasos.push({ t: 'Grossissement angulaire', html: `C'est le rapport entre l'angle avec la loupe et l'angle à l'œil nu à la distance $D$ : $M = θ′/θ$` });
    pasos.push(enInf
      ? { t: 'Image à l\'infini (œil au repos)', html: `L'objet se place au foyer : $s = f = ${f(s)} "cm"$ et $M = D/f = ${f(D)}/${f(fm)} = ${f(M)}$` }
      : { t: 'Image au punctum proximum (grossissement maximal)', html: `$1/s = 1/f + 1/D$, donc $s = ${f(s)} "cm"$ (à l'intérieur du foyer) ; l'image virtuelle est à $${f(D)} "cm"$ et $M = 1 + D/f = 1 + ${f(D)}/${f(fm)} = ${f(M)}$` });
    return { modo: 'instrumento', sub: 'lupa', f: fm, D, enInf, s, M, P, pasos };
  }
  function telescopio(sc) {
    const fo = num(sc, 'fo', 'la focale de l\'objectif', { pos: true }), fe = num(sc, 'fe', 'la focale de l\'oculaire', { pos: true }), Do = num(sc, 'Do', 'le diamètre de l\'objectif', { pos: true }), gal = sc.tipo === 'galileo', lam = num(sc, 'lam', 'la longueur d\'onde', { pos: true });
    const M = fo / fe, L = gal ? fo - fe : fo + fe;
    if (gal && fe >= fo) throw new Error('Dans la lunette de Galilée, l\'oculaire doit être plus court que l\'objectif');
    const pupila = Do / M, res = 1.22 * (lam * 1e-9) / (Do / 100), mmin = Do * 10 / 7, mmax = Do * 10 * 2;
    const pasos = [{ t: 'Données', html: `Objectif $f_o = ${f(fo)} "cm"$ de diamètre $D_o = ${f(Do)} "cm"$ ; oculaire ${gal ? 'divergent' : 'convergent'} de $|f_e| = ${f(fe)} "cm"$` }];
    pasos.push({ t: 'Grossissement angulaire', html: `$M = −f_o/f_e = ${gal ? '' : '−'}${f(fo)}/${f(fe)} = ${f(gal ? M : -M)}$ (${gal ? 'imagen derecha' : 'imagen invertida'})` });
    pasos.push({ t: 'Longueur du tube', html: gal ? `L'oculaire divergent est placé avant le foyer de l'objectif : $L = f_o − |f_e| = ${f(L)} "cm"$` : `Les foyers coïncident : $L = f_o + f_e = ${f(L)} "cm"$` });
    pasos.push({ t: 'Pupille de sortie', html: `$D_s = D_o/M = ${f(Do)}/${f(M)} = ${f(pupila * 10)} "mm"$ (si elle est plus grande que la pupille de l'œil, environ 7 mm la nuit, de la lumière est perdue)` });
    pasos.push({ t: 'Pouvoir de résolution', html: `Critère de Rayleigh avec $λ = ${f(lam)} "nm"$ : $θ_{mín} = 1,22 λ/D_o = ${f(res)} "rad" = ${f(res * 206264.806)}″$` });
    pasos.push({ t: 'Grossissements utiles', html: `Minimum (pupille de sortie de 7 mm) $≈ D_o/7 "mm" = ${f(mmin)}$ ; maximum utile $≈ 2 D_o("mm") = ${f(mmax)}$` + (M < mmin ? ' : avec ce grossissement la pupille de sortie est plus grande que celle de l\'œil' : M > mmax ? ' : à ce grossissement l\'image est floue et on ne voit pas plus de détails' : '') });
    return { modo: 'instrumento', sub: 'telescopio', tipo: gal ? 'galileo' : 'kepler', fo, fe, Do, lam, M, L, pupila, res, mmin, mmax, pasos };
  }

  function resolver(sc) {
    if (sc.modo === 'sistema') return sistema(sc);
    if (sc.modo === 'refraccion') return refraccion(sc);
    if (sc.modo === 'instrumento') return instrumento(sc);
    const T = TIPOS.find((x) => x.clave === sc.tipo);
    if (!T) throw new Error('Choisis le type de lentille ou de miroir');
    const fm = lee(sc, 'f', 'la distance focale'), s = lee(sc, 's', 'la distance de l’objet'), h = lee(sc, 'h', 'la hauteur de l’objet');
    const fs = T.signo * fm, enfoque = Math.abs(s - fs) < 1e-9 * Math.max(s, fm);
    const sp = enfoque ? Infinity : 1 / (1 / fs - 1 / s), m = enfoque ? Infinity : -sp / s, hp = m * h;
    const real = !enfoque && sp > 0, derecha = !enfoque && m > 0;
    const tam = enfoque ? '' : Math.abs(Math.abs(m) - 1) < 1e-9 ? 'égale' : Math.abs(m) > 1 ? 'plus grande' : 'plus petite';
    const potencia = 100 / fs, radio = 2 * fs; // dioptrías (f en cm) y radio de curvatura del espejo
    const pasos = [
      { t: 'Convention', html: `On utilise « le réel est positif » : $f > 0$ pour ${T.lente ? 'la lentille convergente' : 'le miroir concave'} et $f < 0$ pour ${T.lente ? 'la divergente' : 'le convexe'}. Ici, $f = ${f(fs)} "cm"$.` },
      { t: 'Données', html: `$f = ${f(fs)} "cm"$, $s = ${f(s)} "cm"$, $h = ${f(h)} "cm"$` },
    ];
    if (enfoque) {
      pasos.push({ t: 'Position de l’image', html: `$1/s′ = 1/f − 1/s = 0$ : l’objet est au foyer, les rayons ressortent parallèles et l’image se forme à l’infini.` });
    } else {
      pasos.push(
        { t: 'Position de l’image', html: `$1/s′ = 1/f − 1/s = 1/(${f(fs)}) − 1/${f(s)} = ${f(1 / sp)} "cm"^{−1}$` },
        { t: 'Distance de l’image', html: `$s′ = ${f(sp)} "cm"$ ⇒ ${real ? `image réelle, ${T.lente ? 'de l’autre côté de la lentille' : 'devant le miroir'}` : `image virtuelle, ${T.lente ? 'du même côté que l’objet' : 'derrière le miroir'}`}` },
        { t: 'Grandissement transversal', html: `$m = −s′/s = −(${f(sp)})/${f(s)} = ${f(m)}$ ⇒ image ${derecha ? 'droite' : 'renversée'} et de taille ${tam === 'égale' ? 'égale' : tam}` },
        { t: 'Hauteur de l’image', html: `$h′ = m·h = ${f(m)}·${f(h)} = ${f(hp)} "cm"$` },
      );
    }
    pasos.push(T.lente
      ? { t: 'Vergence', html: `$P = 1/f = 1/(${f(fs / 100)} "m") = ${f(potencia)} "D"$` }
      : { t: 'Rayon de courbure', html: `$R = 2f = ${f(radio)} "cm"$ (le centre de courbure est à ${f(Math.abs(radio))} cm du miroir, ${fs > 0 ? 'devant' : 'derrière'})` });
    return { tipo: T.clave, lente: T.lente, fs, s, h, sp, m, hp, real, derecha, tam, enfoque, potencia, radio, pasos };
  }

  const ejemplos = [
    { clave: 'lupa', nombre: 'Loupe : objet à l’intérieur du foyer', sc: { tipo: 'convergente', f: '10', s: '6', h: '2' } },
    { clave: 'proyector', nombre: 'Lentille convergente : image réelle renversée', sc: { tipo: 'convergente', f: '10', s: '30', h: '2' } },
    { clave: 'mirilla', nombre: 'Lentille divergente (judas de porte)', sc: { tipo: 'divergente', f: '15', s: '40', h: '4' } },
    { clave: 'afeitado', nombre: 'Miroir à raser (concave)', sc: { tipo: 'concavo', f: '40', s: '15', h: '3' } },
    { clave: 'maquillaje', nombre: 'Miroir concave : image réelle', sc: { tipo: 'concavo', f: '20', s: '50', h: '5' } },
    { clave: 'sis-dos', nombre: 'Deux lentilles convergentes à la suite', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergente 10\nconvergente 5 25' } },
    { clave: 'sis-conv-div', nombre: 'Système avec objet virtuel : convergente + divergente', sc: { modo: 'sistema', s: '60', h: '4', datos: 'convergente 20\ndivergente 10 10' } },
    { clave: 'sis-contacto', nombre: 'Deux lentilles accolées (f équivalente)', sc: { modo: 'sistema', s: '60', h: '2', datos: 'convergente 20\nconvergente 30 0' } },
    { clave: 'sis-microscopio', nombre: 'Microscope composé (objectif et oculaire)', sc: { modo: 'sistema', s: '1.2', h: '0.1', datos: 'convergente 1\nconvergente 5 9' } },
    { clave: 'sis-afocal', nombre: 'Image finale à l’infini', sc: { modo: 'sistema', s: '30', h: '2', datos: 'convergente 10\nconvergente 5 20' } },
    { clave: 'snell-agua', nombre: 'Snell : de l\'air à l\'eau avec 40°', sc: { modo: 'refraccion', sub: 'snell', n1: '1', n2: '1,33', t1: '40' } },
    { clave: 'snell-total', nombre: 'Réflexion totale : du verre à l\'air avec 50°', sc: { modo: 'refraccion', sub: 'snell', n1: '1,5', n2: '1', t1: '50' } },
    { clave: 'prisma-60', nombre: 'Prisme équilatéral en verre (n = 1,5) avec 40° d\'incidence', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '40' } },
    { clave: 'prisma-no-sale', nombre: 'Prisme de 60° où la lumière ne sort pas (faible incidence)', sc: { modo: 'refraccion', sub: 'prisma', A: '60', n: '1,5', n0: '1', t1: '10' } },
    { clave: 'lupa-aumento', nombre: 'Loupe de 8 cm de focale avec l\'œil au repos', sc: { modo: 'instrumento', sub: 'lupa', f: '8', D: '25', imagen: 'infinito' } },
    { clave: 'lupa-cercano', nombre: 'Loupe de 5 cm avec l\'image au punctum proximum', sc: { modo: 'instrumento', sub: 'lupa', f: '5', D: '25', imagen: 'cercano' } },
    { clave: 'kepler', nombre: 'Lunette de Kepler : objectif de 100 cm et oculaire de 2,5 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'kepler', fo: '100', fe: '2,5', Do: '10', lam: '550' } },
    { clave: 'galileo', nombre: 'Lunette de Galilée : objectif de 30 cm et oculaire divergent de 6 cm', sc: { modo: 'instrumento', sub: 'telescopio', tipo: 'galileo', fo: '30', fe: '6', Do: '3', lam: '550' } },
    { clave: 'retrovisor', nombre: 'Rétroviseur (miroir convexe)', sc: { tipo: 'convexo', f: '30', s: '200', h: '150' } },
  ];

  return { resolver, ejemplos, f, TIPOS };
})();

