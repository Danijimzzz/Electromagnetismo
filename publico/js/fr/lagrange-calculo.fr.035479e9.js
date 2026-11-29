const Lagrange = (() => {
  const E = typeof Expresion !== 'undefined' ? Expresion : require('../matematicas/expresion.js');
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const V3 = ['x', 'y', 'z'];
  const f = (x, d = 6) => {
    if (!isFinite(x)) return '—';
    if (Math.abs(x) < 1e-12) return '0';
    return String(+x.toPrecision(d)).replace('.', ',').replace('-', '−');
  };
  const N = (x) => E.numTxt(Math.abs(x) < 1e-10 ? 0 : x, 6);

  function gauss(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-13) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
    }
    const u = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * u[j]; u[i] = s / M[i][i]; }
    return u;
  }

  function resolver(sc) {
    if (sc.modo === 'dos') return dosRestricciones(sc);
    if (vacio(sc.f)) throw new Error('Il manque la fonction f à optimiser');
    if (vacio(sc.g)) throw new Error('Il manque la contrainte g');
    const fa = E.lee(sc.f, 'La fonction f', V3), ga = E.lee(sc.g, 'La contrainte g', V3);
    const c = vacio(sc.c) ? 0 : E.valor(E.lee(sc.c, 'La valeur de la contrainte', []), 0);
    if (!isFinite(c)) throw new Error('La valeur de la contrainte doit être un nombre');
    const dim = E.tieneX(fa, 'z') || E.tieneX(ga, 'z') ? 3 : 2;
    const V = V3.slice(0, dim);
    if (!V.some((v) => E.tieneX(ga, v))) throw new Error('La contrainte g doit dépendre de x ou de y');
    if (!V.some((v) => E.tieneX(fa, v))) throw new Error('La fonction f doit dépendre de x ou de y');
    if (dim === 3 && !E.tieneX(fa, 'y') && !E.tieneX(ga, 'y') && !E.tieneX(fa, 'x') && !E.tieneX(ga, 'x')) throw new Error('Utilise au moins x et y');
    const D = (n, v) => E.deriva(n, v), T = (n) => E.texto(n);
    const fg = V.map((v) => D(fa, v)), gg = V.map((v) => D(ga, v));
    const Hf = fg.map((p) => V.map((v) => D(p, v))), Hg = gg.map((p) => V.map((v) => D(p, v)));
    const ev = (n, p) => E.valor(n, p[0], { y: p[1], z: p[2] });
    const evN = (n, p) => { const v = ev(n, p); return isFinite(v) ? v : NaN; };

    const res = (u) => { const p = u.slice(0, dim), l = u[dim]; return [...V.map((_, i) => evN(fg[i], p) - l * evN(gg[i], p)), evN(ga, p) - c]; };
    const norma = (v) => Math.sqrt(v.reduce((s, a) => s + a * a, 0));
    function newton(u) {
      for (let it = 0; it < 80; it++) {
        const F = res(u), nF = norma(F);
        if (!isFinite(nF)) return null;
        if (nF < 1e-13) return u;
        const p = u.slice(0, dim), l = u[dim];
        const J = V.map((_, i) => [...V.map((__, j) => evN(Hf[i][j], p) - l * evN(Hg[i][j], p)), -evN(gg[i], p)]);
        J.push([...V.map((_, j) => evN(gg[j], p)), 0]);
        const d = gauss(J, F);
        if (!d || d.some((x) => !isFinite(x))) return null;
        let t = 1, nu;
        for (let k = 0; k < 30; k++) { nu = u.map((a, i) => a - t * d[i]); const nn = norma(res(nu)); if (isFinite(nn) && nn < nF) break; t /= 2; }
        u = nu;
        if (u.some((a) => Math.abs(a) > 1e6)) return null;
      }
      return norma(res(u)) < 1e-9 ? u : null;
    }
    const proyecta = (p0) => {
      let p = p0.slice();
      for (let it = 0; it < 80; it++) {
        const gv = evN(ga, p) - c, gr = V.map((_, i) => evN(gg[i], p)), n2 = gr.reduce((a, b) => a + b * b, 0);
        if (!isFinite(gv) || !(n2 > 1e-14)) return null;
        if (Math.abs(gv) < 1e-13) return p;
        p = p.map((a, i) => a - (gv * gr[i]) / n2);
        if (p.some((a) => !isFinite(a) || Math.abs(a) > 1e6)) return null;
      }
      return Math.abs(evN(ga, p) - c) < 1e-10 ? p : null;
    };
    const muestra = [];
    for (let k = 0; k < 60 && muestra.length < 24; k++) {
      const q = V.map((_, i) => 3 * Math.sin(1.7 * k + 2.3 * i + 0.4) * Math.cos(0.9 * k * (i + 1)) + 0.11 * i);
      const pr = proyecta(q);
      if (pr && isFinite(ev(fa, pr))) muestra.push(pr);
    }
    const fm = muestra.map((q) => ev(fa, q)), escala = Math.max(1, ...fm.map(Math.abs));
    const constante = muestra.length >= 6 && Math.max(...fm) - Math.min(...fm) < 1e-9 * escala ? fm[0] : null;

    const singulares = [];
    if (constante === null) {
      const newtonG = (u) => {
        for (let it = 0; it < 80; it++) {
          const F = V.map((_, i) => evN(gg[i], u)), nF = norma(F);
          if (!isFinite(nF)) return null;
          if (nF < 1e-13) return u;
          const J = V.map((_, i) => V.map((__, j) => evN(Hg[i][j], u))), d = gauss(J, F);
          if (!d || d.some((x) => !isFinite(x))) return null;
          u = u.map((a, i) => a - d[i]);
          if (u.some((a) => Math.abs(a) > 1e6)) return null;
        }
        return null;
      };
      const nsm = dim === 2 ? 9 : 4;
      for (let i = 0; i < nsm; i++) for (let j = 0; j < nsm; j++) for (let k = 0; k < (dim === 2 ? 1 : nsm); k++) {
        const s0 = [(i - (nsm - 1) / 2) * 1.3 + 0.071, (j - (nsm - 1) / 2) * 1.3 - 0.113, (k - (nsm - 1) / 2) * 1.3 + 0.047].slice(0, dim);
        const u = newtonG(s0);
        if (!u) continue;
        const q = u.map((a) => (Math.abs(a) < 1e-6 ? 0 : a));
        if (Math.abs(evN(ga, q) - c) > 1e-8 * Math.max(1, Math.abs(c))) continue;
        if (!singulares.some((w) => Math.hypot(...w.map((a, m) => a - q[m])) < 1e-4)) singulares.push(q);
      }
    }
    const entorno = (p) => {
      const hallados = [], dirs = [];
      if (dim === 2) for (let k = 0; k < 240; k++) dirs.push([Math.cos((k * Math.PI) / 120), Math.sin((k * Math.PI) / 120)]);
      else for (let a = 0; a < 36; a++) for (let b = 1; b < 18; b++) { const th = (b * Math.PI) / 18, ph = (a * 2 * Math.PI) / 36; dirs.push([Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]); }
      for (const R of [0.03, 0.1, 0.3]) for (const d of dirs) {
        const q = proyecta(p.map((a, i) => a + R * d[i])), dist = q ? Math.hypot(...q.map((a, i) => a - p[i])) : 0;
        if (q && dist > 2e-3 && dist < 0.6) hallados.push(q);
      }
      return hallados;
    };

    const sols = [];
    const paso = dim === 2 ? 1.1 : 1.7, n = dim === 2 ? 11 : 5;
    const semillas = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = (i - (n - 1) / 2) * paso + 0.137, b = (j - (n - 1) / 2) * paso - 0.211;
      if (dim === 2) semillas.push([a, b]); else for (let k = 0; k < n; k++) semillas.push([a, b, (k - (n - 1) / 2) * paso + 0.093]);
    }
    for (const s of semillas) {
      const g0 = V.map((_, i) => evN(gg[i], s)), f0 = V.map((_, i) => evN(fg[i], s));
      const gg2 = g0.reduce((a, b) => a + b * b, 0);
      for (const l0 of [gg2 > 1e-12 ? f0.reduce((a, b, i) => a + b * g0[i], 0) / gg2 : 0, 0]) {
        if (!isFinite(l0)) continue;
        const u = newton([...s, l0]);
        if (u && !sols.some((w) => Math.hypot(...w.slice(0, dim).map((a, i) => a - u[i])) < 1e-6)) sols.push(u);
      }
    }

    const puntos = sols.map((u) => {
      const p = u.slice(0, dim).map((a) => (Math.abs(a) < 1e-11 ? 0 : a)), l = Math.abs(u[dim]) < 1e-11 ? 0 : u[dim];
      const HL = V.map((_, i) => V.map((__, j) => evN(Hf[i][j], p) - l * evN(Hg[i][j], p)));
      const gr = V.map((_, i) => evN(gg[i], p));
      const pt = { p, lambda: l, valor: ev(fa, p), grad: gr };
      let e1, e2;
      if (dim === 2) {
        const t = [-gr[1], gr[0]];
        pt.q = t[0] * (HL[0][0] * t[0] + HL[0][1] * t[1]) + t[1] * (HL[1][0] * t[0] + HL[1][1] * t[1]);
        pt.orlado = -pt.q;
        const esc = Math.max(1, Math.abs(HL[0][0]), Math.abs(HL[1][1]), Math.abs(HL[0][1])) * (gr[0] ** 2 + gr[1] ** 2);
        pt.tipo = Math.abs(pt.q) < 1e-9 * esc ? 'no decide' : pt.q > 0 ? 'minimum' : 'maximum';
      } else {
        const nn = Math.hypot(...gr);
        if (nn < 1e-12) pt.tipo = 'no decide';
        else {
          const nv = gr.map((a) => a / nn), k = nv.map(Math.abs).indexOf(Math.min(...nv.map(Math.abs)));
          const e = [0, 0, 0]; e[k] = 1;
          const dot = e.reduce((a, b, i) => a + b * nv[i], 0);
          let b1 = e.map((a, i) => a - dot * nv[i]); const nb = Math.hypot(...b1); b1 = b1.map((a) => a / nb);
          const b2 = [nv[1] * b1[2] - nv[2] * b1[1], nv[2] * b1[0] - nv[0] * b1[2], nv[0] * b1[1] - nv[1] * b1[0]];
          const q = (a, b) => a.reduce((s, ai, i) => s + ai * b.reduce((t, bj, j) => t + HL[i][j] * bj, 0), 0);
          const A = q(b1, b1), B = q(b1, b2), Cc = q(b2, b2), tr = A + Cc, det = A * Cc - B * B, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
          e1 = tr / 2 - disc; e2 = tr / 2 + disc;
          pt.autovalores = [e1, e2];
          const tol = 1e-9 * Math.max(1, Math.abs(e1), Math.abs(e2));
          pt.tipo = e1 > tol ? 'minimum' : e2 < -tol ? 'maximum' : e1 < -tol && e2 > tol ? 'silla' : 'no decide';
        }
      }
      return pt;
    });
    if (constante !== null) puntos.length = 0;
    const muchos = singulares.length > 8;
    for (const p of singulares.slice(0, muchos ? 3 : 8)) {
      if (puntos.some((w) => Math.hypot(...w.p.map((a, i) => a - p[i])) < 1e-6)) continue;
      const f0 = ev(fa, p), cerca = entorno(p), df = cerca.map((q) => ev(fa, q) - f0), tol = 1e-9 * Math.max(1, Math.abs(f0));
      const tipo = muchos ? 'no decide' : !cerca.length ? 'aislado' : df.every((d) => d > -tol) ? 'minimum' : df.every((d) => d < tol) ? 'maximum' : 'sin extremo';
      puntos.push({ p, lambda: NaN, valor: f0, grad: V.map(() => 0), tipo, singular: true, vecinos: cerca.length });
    }
    puntos.sort((a, b) => a.valor - b.valor);
    const region = sc.modo === 'region';
    const interiores = [];
    let acotada = null;
    if (region) {
      const gI = (u) => V.map((_, i) => evN(fg[i], u));
      const newtonI = (u) => {
        for (let it = 0; it < 80; it++) {
          const F = gI(u), nF = norma(F);
          if (!isFinite(nF)) return null;
          if (nF < 1e-13) return u;
          const J = V.map((_, i) => V.map((__, j) => evN(Hf[i][j], u))), d = gauss(J, F);
          if (!d || d.some((x) => !isFinite(x))) return null;
          let t = 1, nu;
          for (let k = 0; k < 30; k++) { nu = u.map((a, i) => a - t * d[i]); const nn = norma(gI(nu)); if (isFinite(nn) && nn < nF) break; t /= 2; }
          u = nu;
          if (u.some((a) => Math.abs(a) > 1e6)) return null;
        }
        return norma(gI(u)) < 1e-9 ? u : null;
      };
      for (const s0 of semillas) {
        const u = newtonI(s0.slice());
        if (!u) continue;
        const q = u.map((a) => (Math.abs(a) < 1e-11 ? 0 : a));
        if (!(evN(ga, q) < c - 1e-9 * Math.max(1, Math.abs(c)))) continue;
        if (interiores.some((w) => Math.hypot(...w.p.map((a, i) => a - q[i])) < 1e-6)) continue;
        const H = V.map((_, i) => V.map((__, j) => evN(Hf[i][j], q)));
        const m1 = H[0][0], m2 = H[0][0] * H[1][1] - H[0][1] * H[1][0];
        const det = dim === 2 ? m2 : H[0][0] * (H[1][1] * H[2][2] - H[1][2] * H[2][1]) - H[0][1] * (H[1][0] * H[2][2] - H[1][2] * H[2][0]) + H[0][2] * (H[1][0] * H[2][1] - H[1][1] * H[2][0]);
        const esc = Math.max(1, ...H.flat().map(Math.abs)) ** dim * 1e-9;
        const tipo = Math.abs(det) < esc ? 'no decide' : dim === 2 ? (m2 < 0 ? 'silla' : m1 > 0 ? 'minimum' : 'maximum') : (m1 > 0 && m2 > 0 && det > 0 ? 'minimum' : m1 < 0 && m2 > 0 && det < 0 ? 'maximum' : 'silla');
        interiores.push({ p: q, lambda: NaN, valor: ev(fa, q), grad: V.map(() => 0), tipo, interior: true });
      }
      acotada = true;
      for (let k = 0; k < 400 && acotada; k++) {
        const d = dim === 2 ? [Math.cos(k * 0.0157), Math.sin(k * 0.0157)] : (() => { const z = 1 - 2 * ((k + 0.5) / 400), r = Math.sqrt(1 - z * z), a = k * 2.399963; return [r * Math.cos(a), r * Math.sin(a), z]; })();
        const gv = evN(ga, d.map((a) => a * 1e4));
        if (!(gv > c) && isFinite(gv)) acotada = false;
      }
    }
    const todos = region ? [...puntos.map((q) => ({ ...q, frontera: true })), ...interiores].sort((a, b) => a.valor - b.valor) : puntos;
    const cand = todos.map((q) => q.valor).concat(region && constante !== null ? [constante] : []);
    const vals = todos.map((q) => q.valor);
    const gMax = cand.length ? Math.max(...cand) : null, gMin = cand.length ? Math.min(...cand) : null;
    if (region) for (const q of todos) q.abs = Math.abs(q.valor - gMax) < 1e-9 * Math.max(1, Math.abs(gMax)) ? 'maximum' : Math.abs(q.valor - gMin) < 1e-9 * Math.max(1, Math.abs(gMin)) ? 'minimum' : null;

    const nom = V.join(', ');
    const pasos = [
      { t: 'Données', html: `Optimiser $f(${nom}) = ${T(E.simp(fa))}$ sous la contrainte $g(${nom}) = ${T(E.simp(ga))} = ${N(c)}$` },
      { t: 'Gradients', html: `$∇f = (${fg.map(T).join(' ; ')})$<br>$∇g = (${gg.map(T).join(' ; ')})$` },
      { t: 'Système de Lagrange', html: `En un extremum lié $∇f = λ ∇g$ et la contrainte est vérifiée :<br>${V.map((v, i) => `$${T(fg[i])} = λ (${T(gg[i])})$`).join('<br>')}<br>$${T(E.simp(ga))} = ${N(c)}$`
        + `<br>Ce sont ${dim + 1} équations à ${dim + 1} inconnues (${nom}, λ).` },
    ];
    const reg = puntos.filter((q) => !q.singular), sing = puntos.filter((q) => q.singular);
    if (constante !== null) {
      pasos.push({ t: 'f est constante sur la contrainte', html: `En tous les points de la contrainte $f$ vaut la même chose, $f = ${N(constante)}$ : $∇f$ est parallèle à $∇g$ en chacun (tous vérifient le système) et il n’y a ni maximum ni minimum à chercher. C’est pourquoi on ne donne aucune liste de points : la « solution » est toute la contrainte.` });
    } else if (!puntos.length) {
      pasos.push({ t: 'Points critiques', html: 'Je ne trouve aucune solution du système près de l’origine (en ' + (dim === 2 ? '|x|, |y| ≤ 6' : '|x|, |y|, |z| ≤ 4') + ') : il se peut qu’il n’y ait pas d’extrema ou qu’ils soient plus loin.' });
    } else {
      if (reg.length) pasos.push({ t: 'Résoudre le système', html: `On le résout numériquement (Newton depuis ${semillas.length} points de départ) et on reconnaît les valeurs exactes. Il y a ${reg.length} point${reg.length === 1 ? '' : 's'} critique${reg.length === 1 ? '' : 's'} :<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$ avec $λ = ${N(q.lambda)}$ et $f = ${N(q.valor)}$`).join('<br>')}` });
      if (reg.length) pasos.push({ t: 'Classification', html: dim === 2
        ? `Avec $L = f − λ g$, en chaque point on regarde la hessienne bordée $\\bar H$ (ou $q = t^T H_L t$ sur la tangente $t = (−g_y ; g_x)$) : si $q > 0$ c’est un minimum et si $q < 0$, un maximum.<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$: $q = ${N(q.q)}$, $|\\bar H| = ${N(q.orlado)}$ → <b>${q.tipo}</b>`).join('<br>')}`
        : `Avec $L = f − λ g$ on regarde $H_L$ restreinte au plan tangent à $g = c$ (valeurs propres $μ_1$, $μ_2$) : toutes deux positives, minimum ; toutes deux négatives, maximum ; de signes différents, point selle.<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$: ${q.autovalores ? `$μ_1 = ${N(q.autovalores[0])}$, $μ_2 = ${N(q.autovalores[1])}$` : 'sans plan tangent'} → <b>${q.tipo}</b>`).join('<br>')}` });
      if (sing.length) pasos.push({ t: 'Points où ∇g = 0', html: `La méthode de Lagrange exige $∇g ≠ 0$ sur la contrainte ; les points avec $∇g = 0$ qui sont sur $g = ${N(c)}$ doivent être testés à part, car $∇f = λ∇g$ ne les détecte pas. Ici : ${sing.map((q) => `$(${q.p.map(N).join(' ; ')})$ avec $f = ${N(q.valor)}$ → <b>${muchos ? 'non classé : ∇g = 0 sur toute une courbe (seuls quelques points sont affichés)' : q.tipo === 'aislado' ? 'point isolé de la contrainte' : q.tipo === 'sin extremo' ? 'ni maximum ni minimum (f prend des valeurs plus grandes et plus petites à proximité)' : q.tipo + ' (on compare f avec ses valeurs dans un voisinage de la contrainte)'}</b>`).join('<br>')}` });
      const mx = puntos.filter((q) => q.valor > gMax - 1e-9 * Math.max(1, Math.abs(gMax))), mn = puntos.filter((q) => q.valor < gMin + 1e-9 * Math.max(1, Math.abs(gMin)));
      const lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$`).join(' y ');
      pasos.push({ t: 'Conclusion', html: puntos.length === 1 ? `Un seul point critique, $${lista(puntos).replace(/^\$|\$$/g, '')}$, qui est un <b>${puntos[0].tipo}</b>.` : `En comparant les valeurs de $f$ : la plus grande est $${N(gMax)}$ en ${lista(mx)} et la plus petite est $${N(gMin)}$ en ${lista(mn)}. Si la contrainte est une courbe ou une surface fermée et bornée, ce sont le maximum et le minimum absolus ; sinon, seulement les extrema locaux qui ont été classés.` });
    }
    if (region) {
      const conc = pasos.find((q) => q.t === 'Conclusion'); if (conc) conc.t = 'Meilleures valeurs sur la frontière';
      pasos.splice(1, 0, { t: 'Région fermée', html: `On cherche les extrema <b>absolus</b> de $f$ dans la région $g(${nom}) ≤ ${N(c)}$ : il faut regarder l’<b>intérieur</b> ($∇f = 0$ avec $g < ${N(c)}$) et la <b>frontière</b> ($g = ${N(c)}$, avec Lagrange) et garder la plus grande et la plus petite de toutes les valeurs.` });
      pasos.push({ t: 'Intérieur de la région', html: interiores.length ? `En résolvant $∇f = 0$ dans la région : ${interiores.map((q) => `$(${q.p.map(N).join(' ; ')})$ avec $f = ${N(q.valor)}$ (${q.tipo})`).join('; ')}.` : 'Il n’y a aucun point avec $∇f = 0$ dans la région ($f$ n’a pas de points critiques à l’intérieur) : les extrema absolus sont sur la frontière.' });
      const lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$ ${q.interior ? '(interior)' : '(frontera)'}`).join(' y ');
      const mx = todos.filter((q) => q.abs === 'maximum'), mn = todos.filter((q) => q.abs === 'minimum');
      pasos.push({ t: 'Extrema absolus', html: gMax === null ? 'Je n’ai trouvé aucun candidat.' : `En comparant les candidats, le <b>maximum absolu</b> est $f = ${N(gMax)}$${mx.length ? ` en ${lista(mx)}` : ' (sur toute la frontière)'} et le <b>minimum absolu</b> est $f = ${N(gMin)}$${mn.length ? ` en ${lista(mn)}` : ' (sur toute la frontière)'}.` });
      pasos.push({ t: 'Vérification de la région', html: acotada ? `La région $g ≤ ${N(c)}$ est fermée et semble bornée (g croît sans limite loin de l’origine) : d’après le théorème de Weierstrass $f$ atteint un maximum et un minimum absolus, et ils font partie des candidats ci-dessus.` : `Je ne peux pas vérifier que la région $g ≤ ${N(c)}$ soit bornée (il y a des directions dans lesquelles $g$ ne dépasse pas $${N(c)}$ loin de l’origine). Si elle ne l’est pas, Weierstrass n’assure pas que des extrema absolus existent et ces candidats pourraient ne pas en être.` });
    }
    return { dim, V, fa, ga, c, constante, region, acotada, interiores, f: (p) => ev(fa, p), g: (p) => ev(ga, p), puntos: todos, max: gMax, min: gMin, nsemillas: semillas.length, fT: T(E.simp(fa)), gT: T(E.simp(ga)), pasos };
  }

  function dosRestricciones(sc) {
    if (vacio(sc.f)) throw new Error('Il manque la fonction f à optimiser');
    if (vacio(sc.g)) throw new Error('Il manque la contrainte g');
    if (vacio(sc.g2)) throw new Error('Il manque la seconde contrainte g₂');
    const fa = E.lee(sc.f, 'La fonction f', V3), ga = E.lee(sc.g, 'La contrainte g', V3), gb = E.lee(sc.g2, 'La seconde contrainte', V3);
    const num = (t, nom) => { const v = vacio(t) ? 0 : E.valor(E.lee(t, nom, []), 0); if (!isFinite(v)) throw new Error(`${nom} doit être un nombre`); return v; };
    const c1 = num(sc.c, 'La valeur de la contrainte'), c2 = num(sc.c2, 'La valeur de la seconde contrainte');
    if (!V3.some((v) => E.tieneX(ga, v)) || !V3.some((v) => E.tieneX(gb, v))) throw new Error('Les deux contraintes doivent dépendre de x, y ou z');
    if (!V3.some((v) => E.tieneX(fa, v))) throw new Error('La fonction f doit dépendre de x, y ou z');
    const D = (n, v) => E.deriva(n, v), T = (n) => E.texto(n);
    const fg = V3.map((v) => D(fa, v)), g1 = V3.map((v) => D(ga, v)), g2 = V3.map((v) => D(gb, v));
    const Hf = fg.map((p) => V3.map((v) => D(p, v))), H1 = g1.map((p) => V3.map((v) => D(p, v))), H2 = g2.map((p) => V3.map((v) => D(p, v)));
    const ev = (n, p) => E.valor(n, p[0], { y: p[1], z: p[2] }), evN = (n, p) => { const v = ev(n, p); return isFinite(v) ? v : NaN; };
    const norma = (v) => Math.sqrt(v.reduce((a, b) => a + b * b, 0));
    const res = (u) => { const p = u.slice(0, 3), l = u[3], m = u[4]; return [...V3.map((_, i) => evN(fg[i], p) - l * evN(g1[i], p) - m * evN(g2[i], p)), evN(ga, p) - c1, evN(gb, p) - c2]; };
    function newton(u) {
      for (let it = 0; it < 80; it++) {
        const F = res(u), nF = norma(F);
        if (!isFinite(nF)) return null;
        if (nF < 1e-13) return u;
        const p = u.slice(0, 3), l = u[3], m = u[4];
        const J = V3.map((_, i) => [...V3.map((__, j) => evN(Hf[i][j], p) - l * evN(H1[i][j], p) - m * evN(H2[i][j], p)), -evN(g1[i], p), -evN(g2[i], p)]);
        J.push([...V3.map((_, j) => evN(g1[j], p)), 0, 0]); J.push([...V3.map((_, j) => evN(g2[j], p)), 0, 0]);
        const d = gauss(J, F);
        if (!d || d.some((x) => !isFinite(x))) return null;
        let t = 1, nu;
        for (let k = 0; k < 30; k++) { nu = u.map((a, i) => a - t * d[i]); const nn = norma(res(nu)); if (isFinite(nn) && nn < nF) break; t /= 2; }
        u = nu;
        if (u.some((a) => Math.abs(a) > 1e6)) return null;
      }
      return norma(res(u)) < 1e-9 ? u : null;
    }
    const sols = [], paso = 1.7, n = 5, semillas = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) semillas.push([(i - 2) * paso + 0.137, (j - 2) * paso - 0.211, (k - 2) * paso + 0.093]);
    for (const s0 of semillas) {
      const a = V3.map((_, i) => evN(g1[i], s0)), b = V3.map((_, i) => evN(g2[i], s0)), r = V3.map((_, i) => evN(fg[i], s0));
      const dot = (x, y) => x.reduce((t, xi, i) => t + xi * y[i], 0), A = [[dot(a, a), dot(a, b)], [dot(a, b), dot(b, b)]], lm = gauss(A, [dot(a, r), dot(b, r)]) || [0, 0];
      for (const ini of [lm.map((x) => (isFinite(x) ? x : 0)), [0, 0]]) {
        const u = newton([...s0, ...ini]);
        if (u && !sols.some((w) => Math.hypot(...w.slice(0, 3).map((x, i) => x - u[i])) < 1e-6)) sols.push(u);
      }
    }
    const puntos = sols.map((u) => {
      const p = u.slice(0, 3).map((x) => (Math.abs(x) < 1e-11 ? 0 : x)), l = Math.abs(u[3]) < 1e-11 ? 0 : u[3], m = Math.abs(u[4]) < 1e-11 ? 0 : u[4];
      const a = V3.map((_, i) => evN(g1[i], p)), b = V3.map((_, i) => evN(g2[i], p));
      const t = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nt = norma(t);
      const HL = V3.map((_, i) => V3.map((__, j) => evN(Hf[i][j], p) - l * evN(H1[i][j], p) - m * evN(H2[i][j], p)));
      const pt = { p, lambda: l, mu: m, valor: ev(fa, p), grad: a, tangente: t };
      if (nt < 1e-9) { pt.tipo = 'no decide'; return pt; }
      const tn = t.map((x) => x / nt);
      pt.q = tn.reduce((sum, ti, i) => sum + ti * tn.reduce((s2, tj, j) => s2 + HL[i][j] * tj, 0), 0);
      const esc = Math.max(1, ...HL.flat().map(Math.abs));
      pt.tipo = Math.abs(pt.q) < 1e-9 * esc ? 'no decide' : pt.q > 0 ? 'minimum' : 'maximum';
      return pt;
    }).sort((a, b) => a.valor - b.valor);
    const gMax = puntos.length ? Math.max(...puntos.map((q) => q.valor)) : null, gMin = puntos.length ? Math.min(...puntos.map((q) => q.valor)) : null;
    const nom = 'x, y, z', lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$`).join(' y ');
    const pasos = [
      { t: 'Données', html: `Optimiser $f(${nom}) = ${T(E.simp(fa))}$ avec les deux contraintes $g_1 = ${T(E.simp(ga))} = ${N(c1)}$ et $g_2 = ${T(E.simp(gb))} = ${N(c2)}$ (leur intersection est une courbe)` },
      { t: 'Gradients', html: `$∇f = (${fg.map(T).join(' ; ')})$<br>$∇g_1 = (${g1.map(T).join(' ; ')})$<br>$∇g_2 = (${g2.map(T).join(' ; ')})$` },
      { t: 'Système de Lagrange', html: `En un extremum sous contraintes $∇f = λ ∇g_1 + μ ∇g_2$ et les deux contraintes sont vérifiées :<br>${V3.map((v, i) => `$${T(fg[i])} = λ (${T(g1[i])}) + μ (${T(g2[i])})$`).join('<br>')}<br>$${T(E.simp(ga))} = ${N(c1)}$<br>$${T(E.simp(gb))} = ${N(c2)}$<br>Ce sont 5 équations à 5 inconnues ($x$, $y$, $z$, λ, μ).` },
    ];
    if (!puntos.length) pasos.push({ t: 'Points critiques', html: 'Je ne trouve aucune solution du système près de l’origine (|x|, |y|, |z| ≤ 4) : il se peut qu’il n’y ait pas d’extrema, que les contraintes ne se coupent pas ou qu’ils soient plus loin.' });
    else {
      pasos.push({ t: 'Résoudre le système', html: `On le résout numériquement (Newton depuis ${semillas.length} points de départ) et on reconnaît les valeurs exactes. Il y a ${puntos.length} point${puntos.length === 1 ? '' : 's'} critique${puntos.length === 1 ? '' : 's'} :<br>${puntos.map((q) => `$(${q.p.map(N).join(' ; ')})$ avec $λ = ${N(q.lambda)}$, $μ = ${N(q.mu)}$ et $f = ${N(q.valor)}$`).join('<br>')}` });
      pasos.push({ t: 'Classification', html: `L’intersection des deux contraintes est une courbe de tangente $t = ∇g_1 × ∇g_2$. Avec $L = f − λ g_1 − μ g_2$, en chaque point on regarde $q = t^T H_L t$ ($t$ unitaire) : si $q > 0$ c’est un minimum et si $q < 0$, un maximum.<br>${puntos.map((q) => `$(${q.p.map(N).join(' ; ')})$: ${q.q === undefined ? '$∇g_1 ∥ ∇g_2$ ici' : `$q = ${N(q.q)}$`} → <b>${q.tipo}</b>`).join('<br>')}` });
      const mx = puntos.filter((q) => q.valor > gMax - 1e-9 * Math.max(1, Math.abs(gMax))), mn = puntos.filter((q) => q.valor < gMin + 1e-9 * Math.max(1, Math.abs(gMin)));
      pasos.push({ t: 'Conclusion', html: puntos.length === 1 ? `Un seul point critique, ${lista(puntos)}, qui est un <b>${puntos[0].tipo}</b>.` : `En comparant les valeurs de $f$ : la plus grande est $${N(gMax)}$ en ${lista(mx)} et la plus petite est $${N(gMin)}$ en ${lista(mn)}. Si la courbe d’intersection est fermée et bornée, ce sont le maximum et le minimum absolus de $f$ sur elle.` });
    }
    return { dim: 3, V: V3, dos: true, fa, ga, gb, c: c1, c2, constante: null, f: (p) => ev(fa, p), g: (p) => ev(ga, p), puntos, max: gMax, min: gMin, nsemillas: semillas.length, fT: T(E.simp(fa)), gT: T(E.simp(ga)), g2T: T(E.simp(gb)), pasos };
  }

  const ejemplos = [
    { clave: 'circulo', nombre: 'Max et min de x + y sur x² + y² = 1', sc: { f: 'x + y', g: 'x^2 + y^2', c: '1' } },
    { clave: 'producto', nombre: 'Min de x² + y² avec x + y = 2', sc: { f: 'x^2 + y^2', g: 'x + y', c: '2' } },
    { clave: 'rectangulo', nombre: 'Rectangle d’aire maximale de périmètre 20', sc: { f: 'x y', g: '2x + 2y', c: '20' } },
    { clave: 'elipse', nombre: 'f = x y sur l’ellipse x²/4 + y² = 1', sc: { f: 'x y', g: 'x^2/4 + y^2', c: '1' } },
    { clave: 'esfera', nombre: 'Max et min de x + 2y + 3z sur la sphère de rayon 1', sc: { f: 'x + 2y + 3z', g: 'x^2 + y^2 + z^2', c: '1' } },
    { clave: 'plano', nombre: 'Point du plan x + y + z = 1 le plus proche de l’origine', sc: { f: 'x^2 + y^2 + z^2', g: 'x + y + z', c: '1' } },
    { clave: 'cilindro-plano', nombre: 'Deux contraintes : x + 2y + 3z sur le cylindre x² + y² = 1 et le plan x + y + z = 1', sc: { f: 'x + 2y + 3z', g: 'x^2 + y^2', c: '1', g2: 'x + y + z', c2: '1', modo: 'dos' } },
    { clave: 'disco', nombre: 'Région : x² + 2y² − x sur le disque x² + y² ≤ 1', sc: { f: 'x^2 + 2y^2 - x', g: 'x^2 + y^2', c: '1', modo: 'region' } },
    { clave: 'disco-silla', nombre: 'Région : x y sur le disque x² + y² ≤ 2', sc: { f: 'x y', g: 'x^2 + y^2', c: '2', modo: 'region' } },
    { clave: 'cubica', nombre: 'x y² avec x + y = 3', sc: { f: 'x y^2', g: 'x + y', c: '3' } },
  ];

  return { resolver, ejemplos, f };
})();

