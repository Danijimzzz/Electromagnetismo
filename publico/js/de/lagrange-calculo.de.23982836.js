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
    if (vacio(sc.f)) throw new Error('Es fehlt die Funktion f, die optimiert werden soll');
    if (vacio(sc.g)) throw new Error('Es fehlt die Nebenbedingung g');
    const fa = E.lee(sc.f, 'Die Funktion f', V3), ga = E.lee(sc.g, 'Die Nebenbedingung g', V3);
    const c = vacio(sc.c) ? 0 : E.valor(E.lee(sc.c, 'Der Wert der Nebenbedingung', []), 0);
    if (!isFinite(c)) throw new Error('Der Wert der Nebenbedingung muss eine Zahl sein');
    const dim = E.tieneX(fa, 'z') || E.tieneX(ga, 'z') ? 3 : 2;
    const V = V3.slice(0, dim);
    if (!V.some((v) => E.tieneX(ga, v))) throw new Error('Die Nebenbedingung g muss von x oder y abhängen');
    if (!V.some((v) => E.tieneX(fa, v))) throw new Error('Die Funktion f muss von x oder y abhängen');
    if (dim === 3 && !E.tieneX(fa, 'y') && !E.tieneX(ga, 'y') && !E.tieneX(fa, 'x') && !E.tieneX(ga, 'x')) throw new Error('Verwende mindestens x und y');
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
        pt.tipo = Math.abs(pt.q) < 1e-9 * esc ? 'no decide' : pt.q > 0 ? 'Minimum' : 'Maximum';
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
          pt.tipo = e1 > tol ? 'Minimum' : e2 < -tol ? 'Maximum' : e1 < -tol && e2 > tol ? 'silla' : 'no decide';
        }
      }
      return pt;
    });
    if (constante !== null) puntos.length = 0;
    const muchos = singulares.length > 8;
    for (const p of singulares.slice(0, muchos ? 3 : 8)) {
      if (puntos.some((w) => Math.hypot(...w.p.map((a, i) => a - p[i])) < 1e-6)) continue;
      const f0 = ev(fa, p), cerca = entorno(p), df = cerca.map((q) => ev(fa, q) - f0), tol = 1e-9 * Math.max(1, Math.abs(f0));
      const tipo = muchos ? 'no decide' : !cerca.length ? 'aislado' : df.every((d) => d > -tol) ? 'Minimum' : df.every((d) => d < tol) ? 'Maximum' : 'sin extremo';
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
        const tipo = Math.abs(det) < esc ? 'no decide' : dim === 2 ? (m2 < 0 ? 'silla' : m1 > 0 ? 'Minimum' : 'Maximum') : (m1 > 0 && m2 > 0 && det > 0 ? 'Minimum' : m1 < 0 && m2 > 0 && det < 0 ? 'Maximum' : 'silla');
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
    if (region) for (const q of todos) q.abs = Math.abs(q.valor - gMax) < 1e-9 * Math.max(1, Math.abs(gMax)) ? 'Maximum' : Math.abs(q.valor - gMin) < 1e-9 * Math.max(1, Math.abs(gMin)) ? 'Minimum' : null;

    const nom = V.join(', ');
    const pasos = [
      { t: 'Daten', html: `Optimiere $f(${nom}) = ${T(E.simp(fa))}$ unter der Nebenbedingung $g(${nom}) = ${T(E.simp(ga))} = ${N(c)}$` },
      { t: 'Gradienten', html: `$∇f = (${fg.map(T).join(' ; ')})$<br>$∇g = (${gg.map(T).join(' ; ')})$` },
      { t: 'Lagrange-System', html: `In einem Extremum unter Nebenbedingung gilt $∇f = λ ∇g$, und die Nebenbedingung ist erfüllt:<br>${V.map((v, i) => `$${T(fg[i])} = λ (${T(gg[i])})$`).join('<br>')}<br>$${T(E.simp(ga))} = ${N(c)}$`
        + `<br>Das sind ${dim + 1} Gleichungen mit ${dim + 1} Unbekannten (${nom}, λ).` },
    ];
    const reg = puntos.filter((q) => !q.singular), sing = puntos.filter((q) => q.singular);
    if (constante !== null) {
      pasos.push({ t: 'f ist auf der Nebenbedingung konstant', html: `In allen Punkten der Nebenbedingung hat $f$ denselben Wert, $f = ${N(constante)}$: $∇f$ ist in jedem parallel zu $∇g$ (alle erfüllen das System), und es gibt kein Maximum oder Minimum zu suchen. Deshalb wird keine Liste von Punkten angegeben: Die „Lösung“ ist die gesamte Nebenbedingung.` });
    } else if (!puntos.length) {
      pasos.push({ t: 'Kritische Punkte', html: 'Ich finde keine Lösung des Systems in der Nähe des Ursprungs (in' + (dim === 2 ? '|x|, |y| ≤ 6' : '|x|, |y|, |z| ≤ 4') + '): Möglicherweise gibt es keine Extrema, oder sie liegen weiter entfernt.' });
    } else {
      if (reg.length) pasos.push({ t: 'Das System lösen', html: `Es wird numerisch gelöst (Newton von ${semillas.length} Startpunkten aus) und die exakten Werte werden erkannt. Es gibt ${reg.length} kritische${reg.length === 1 ? 'n' : ''} Punkt${reg.length === 1 ? '' : 'e'}:<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$ mit $λ = ${N(q.lambda)}$ und $f = ${N(q.valor)}$`).join('<br>')}` });
      if (reg.length) pasos.push({ t: 'Einordnung', html: dim === 2
        ? `Mit $L = f − λ g$ betrachtet man in jedem Punkt die geränderte Hesse-Matrix $\\bar H$ (oder $q = t^T H_L t$ auf der Tangente $t = (−g_y ; g_x)$): Ist $q > 0$, liegt ein Minimum vor, ist $q < 0$, ein Maximum.<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$: $q = ${N(q.q)}$, $|\\bar H| = ${N(q.orlado)}$ → <b>${q.tipo}</b>`).join('<br>')}`
        : `Mit $L = f − λ g$ betrachtet man $H_L$ eingeschränkt auf die Tangentialebene an $g = c$ (Eigenwerte $μ_1$, $μ_2$): beide positiv, Minimum; beide negativ, Maximum; mit verschiedenen Vorzeichen, Sattelpunkt.<br>${reg.map((q) => `$(${q.p.map(N).join(' ; ')})$: ${q.autovalores ? `$μ_1 = ${N(q.autovalores[0])}$, $μ_2 = ${N(q.autovalores[1])}$` : 'keine Tangentialebene'} → <b>${q.tipo}</b>`).join('<br>')}` });
      if (sing.length) pasos.push({ t: 'Punkte mit ∇g = 0', html: `Die Lagrange-Methode verlangt $∇g ≠ 0$ auf der Nebenbedingung; die Punkte mit $∇g = 0$, die auf $g = ${N(c)}$ liegen, müssen gesondert untersucht werden, da $∇f = λ∇g$ sie nicht erfasst. Hier: ${sing.map((q) => `$(${q.p.map(N).join(' ; ')})$ mit $f = ${N(q.valor)}$ → <b>${muchos ? 'wird nicht eingeordnet: ∇g = 0 auf einer ganzen Kurve (es werden nur einige Punkte gezeigt)' : q.tipo === 'aislado' ? 'isolierter Punkt der Nebenbedingung' : q.tipo === 'sin extremo' ? 'weder Maximum noch Minimum (f nimmt in der Nähe größere und kleinere Werte an)' : q.tipo + ' (f wird mit seinen Werten in einer Umgebung der Nebenbedingung verglichen)'}</b>`).join('<br>')}` });
      const mx = puntos.filter((q) => q.valor > gMax - 1e-9 * Math.max(1, Math.abs(gMax))), mn = puntos.filter((q) => q.valor < gMin + 1e-9 * Math.max(1, Math.abs(gMin)));
      const lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$`).join(' y ');
      pasos.push({ t: 'Ergebnis', html: puntos.length === 1 ? `Ein einziger kritischer Punkt, $${lista(puntos).replace(/^\$|\$$/g, '')}$, und zwar ein <b>${puntos[0].tipo}</b>.` : `Beim Vergleich der Werte von $f$: Der größte ist $${N(gMax)}$ bei ${lista(mx)} und der kleinste ist $${N(gMin)}$ bei ${lista(mn)}. Ist die Nebenbedingung eine abgeschlossene und beschränkte Kurve oder Fläche, sind das das absolute Maximum und Minimum; andernfalls nur die lokalen Extrema, die eingeordnet wurden.` });
    }
    if (region) {
      const conc = pasos.find((q) => q.t === 'Ergebnis'); if (conc) conc.t = 'Beste Werte auf dem Rand';
      pasos.splice(1, 0, { t: 'Abgeschlossenes Gebiet', html: `Gesucht sind die <b>absoluten</b> Extrema von $f$ im Gebiet $g(${nom}) ≤ ${N(c)}$: Man muss das <b>Innere</b> ($∇f = 0$ mit $g < ${N(c)}$) und den <b>Rand</b> ($g = ${N(c)}$, mit Lagrange) betrachten und von allen Werten den größten und den kleinsten behalten.` });
      pasos.push({ t: 'Inneres des Gebiets', html: interiores.length ? `Löst man $∇f = 0$ im Gebiet: ${interiores.map((q) => `$(${q.p.map(N).join(' ; ')})$ mit $f = ${N(q.valor)}$ (${q.tipo})`).join('; ')}.` : 'Im Gebiet gibt es keinen Punkt mit $∇f = 0$ ($f$ hat im Inneren keine kritischen Punkte): Die absoluten Extrema liegen auf dem Rand.' });
      const lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$ ${q.interior ? '(interior)' : '(frontera)'}`).join(' y ');
      const mx = todos.filter((q) => q.abs === 'Maximum'), mn = todos.filter((q) => q.abs === 'Minimum');
      pasos.push({ t: 'Absolute Extrema', html: gMax === null ? 'Ich habe keinen Kandidaten gefunden.' : `Beim Vergleich der Kandidaten ist das <b>absolute Maximum</b> $f = ${N(gMax)}$${mx.length ? ` bei ${lista(mx)}` : ' (auf dem ganzen Rand)'} und das <b>absolute Minimum</b> $f = ${N(gMin)}$${mn.length ? ` bei ${lista(mn)}` : ' (auf dem ganzen Rand)'}.` });
      pasos.push({ t: 'Prüfung des Gebiets', html: acotada ? `Das Gebiet $g ≤ ${N(c)}$ ist abgeschlossen und scheint beschränkt zu sein (g wächst fern vom Ursprung unbegrenzt): Nach dem Satz von Weierstraß nimmt $f$ ein absolutes Maximum und Minimum an, und sie gehören zu den obigen Kandidaten.` : `Ich kann nicht prüfen, dass das Gebiet $g ≤ ${N(c)}$ beschränkt ist (es gibt Richtungen, in denen $g$ fern vom Ursprung $${N(c)}$ nicht übersteigt). Ist es das nicht, garantiert Weierstraß keine absoluten Extrema, und diese Kandidaten sind möglicherweise keine.` });
    }
    return { dim, V, fa, ga, c, constante, region, acotada, interiores, f: (p) => ev(fa, p), g: (p) => ev(ga, p), puntos: todos, max: gMax, min: gMin, nsemillas: semillas.length, fT: T(E.simp(fa)), gT: T(E.simp(ga)), pasos };
  }

  function dosRestricciones(sc) {
    if (vacio(sc.f)) throw new Error('Es fehlt die Funktion f, die optimiert werden soll');
    if (vacio(sc.g)) throw new Error('Es fehlt die Nebenbedingung g');
    if (vacio(sc.g2)) throw new Error('Die zweite Nebenbedingung g₂ fehlt');
    const fa = E.lee(sc.f, 'Die Funktion f', V3), ga = E.lee(sc.g, 'Die Nebenbedingung g', V3), gb = E.lee(sc.g2, 'Die zweite Nebenbedingung', V3);
    const num = (t, nom) => { const v = vacio(t) ? 0 : E.valor(E.lee(t, nom, []), 0); if (!isFinite(v)) throw new Error(`${nom} muss eine Zahl sein`); return v; };
    const c1 = num(sc.c, 'Der Wert der Nebenbedingung'), c2 = num(sc.c2, 'Der Wert der zweiten Nebenbedingung');
    if (!V3.some((v) => E.tieneX(ga, v)) || !V3.some((v) => E.tieneX(gb, v))) throw new Error('Beide Nebenbedingungen müssen von x, y oder z abhängen');
    if (!V3.some((v) => E.tieneX(fa, v))) throw new Error('Die Funktion f muss von x, y oder z abhängen');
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
      pt.tipo = Math.abs(pt.q) < 1e-9 * esc ? 'no decide' : pt.q > 0 ? 'Minimum' : 'Maximum';
      return pt;
    }).sort((a, b) => a.valor - b.valor);
    const gMax = puntos.length ? Math.max(...puntos.map((q) => q.valor)) : null, gMin = puntos.length ? Math.min(...puntos.map((q) => q.valor)) : null;
    const nom = 'x, y, z', lista = (a) => a.map((q) => `$(${q.p.map(N).join(' ; ')})$`).join(' y ');
    const pasos = [
      { t: 'Daten', html: `$f(${nom}) = ${T(E.simp(fa))}$ optimieren mit den beiden Nebenbedingungen $g_1 = ${T(E.simp(ga))} = ${N(c1)}$ und $g_2 = ${T(E.simp(gb))} = ${N(c2)}$ (ihr Schnitt ist eine Kurve)` },
      { t: 'Gradienten', html: `$∇f = (${fg.map(T).join(' ; ')})$<br>$∇g_1 = (${g1.map(T).join(' ; ')})$<br>$∇g_2 = (${g2.map(T).join(' ; ')})$` },
      { t: 'Lagrange-System', html: `In einem Extremum unter Nebenbedingungen gilt $∇f = λ ∇g_1 + μ ∇g_2$ und beide Nebenbedingungen sind erfüllt:<br>${V3.map((v, i) => `$${T(fg[i])} = λ (${T(g1[i])}) + μ (${T(g2[i])})$`).join('<br>')}<br>$${T(E.simp(ga))} = ${N(c1)}$<br>$${T(E.simp(gb))} = ${N(c2)}$<br>Das sind 5 Gleichungen mit 5 Unbekannten ($x$, $y$, $z$, λ, μ).` },
    ];
    if (!puntos.length) pasos.push({ t: 'Kritische Punkte', html: 'Ich finde keine Lösung des Systems in der Nähe des Ursprungs (|x|, |y|, |z| ≤ 4): Möglicherweise gibt es keine Extrema, die Nebenbedingungen schneiden sich nicht, oder sie liegen weiter weg.' });
    else {
      pasos.push({ t: 'Das System lösen', html: `Es wird numerisch gelöst (Newton von ${semillas.length} Startpunkten aus) und die exakten Werte werden erkannt. Es gibt ${puntos.length} kritische${puntos.length === 1 ? 'n' : ''} Punkt${puntos.length === 1 ? '' : 'e'}:<br>${puntos.map((q) => `$(${q.p.map(N).join(' ; ')})$ mit $λ = ${N(q.lambda)}$, $μ = ${N(q.mu)}$ und $f = ${N(q.valor)}$`).join('<br>')}` });
      pasos.push({ t: 'Einordnung', html: `Der Schnitt der beiden Nebenbedingungen ist eine Kurve mit der Tangente $t = ∇g_1 × ∇g_2$. Mit $L = f − λ g_1 − μ g_2$ betrachtet man in jedem Punkt $q = t^T H_L t$ ($t$ als Einheitsvektor): Ist $q > 0$, liegt ein Minimum vor, ist $q < 0$, ein Maximum.<br>${puntos.map((q) => `$(${q.p.map(N).join(' ; ')})$: ${q.q === undefined ? '$∇g_1 ∥ ∇g_2$ hier' : `$q = ${N(q.q)}$`} → <b>${q.tipo}</b>`).join('<br>')}` });
      const mx = puntos.filter((q) => q.valor > gMax - 1e-9 * Math.max(1, Math.abs(gMax))), mn = puntos.filter((q) => q.valor < gMin + 1e-9 * Math.max(1, Math.abs(gMin)));
      pasos.push({ t: 'Ergebnis', html: puntos.length === 1 ? `Ein einziger kritischer Punkt, ${lista(puntos)}, der ein <b>${puntos[0].tipo}</b> ist.` : `Beim Vergleich der Werte von $f$: Der größte ist $${N(gMax)}$ bei ${lista(mx)} und der kleinste ist $${N(gMin)}$ bei ${lista(mn)}. Ist die Schnittkurve abgeschlossen und beschränkt, sind es das absolute Maximum und Minimum von $f$ auf ihr.` });
    }
    return { dim: 3, V: V3, dos: true, fa, ga, gb, c: c1, c2, constante: null, f: (p) => ev(fa, p), g: (p) => ev(ga, p), puntos, max: gMax, min: gMin, nsemillas: semillas.length, fT: T(E.simp(fa)), gT: T(E.simp(ga)), g2T: T(E.simp(gb)), pasos };
  }

  const ejemplos = [
    { clave: 'circulo', nombre: 'Max. und Min. von x + y auf x² + y² = 1', sc: { f: 'x + y', g: 'x^2 + y^2', c: '1' } },
    { clave: 'producto', nombre: 'Min. von x² + y² mit x + y = 2', sc: { f: 'x^2 + y^2', g: 'x + y', c: '2' } },
    { clave: 'rectangulo', nombre: 'Rechteck mit größtem Flächeninhalt bei Umfang 20', sc: { f: 'x y', g: '2x + 2y', c: '20' } },
    { clave: 'elipse', nombre: 'f = x y auf der Ellipse x²/4 + y² = 1', sc: { f: 'x y', g: 'x^2/4 + y^2', c: '1' } },
    { clave: 'esfera', nombre: 'Max. und Min. von x + 2y + 3z auf der Kugel mit Radius 1', sc: { f: 'x + 2y + 3z', g: 'x^2 + y^2 + z^2', c: '1' } },
    { clave: 'plano', nombre: 'Punkt der Ebene x + y + z = 1, der dem Ursprung am nächsten liegt', sc: { f: 'x^2 + y^2 + z^2', g: 'x + y + z', c: '1' } },
    { clave: 'cilindro-plano', nombre: 'Zwei Nebenbedingungen: x + 2y + 3z auf dem Zylinder x² + y² = 1 und der Ebene x + y + z = 1', sc: { f: 'x + 2y + 3z', g: 'x^2 + y^2', c: '1', g2: 'x + y + z', c2: '1', modo: 'dos' } },
    { clave: 'disco', nombre: 'Gebiet: x² + 2y² − x auf der Kreisscheibe x² + y² ≤ 1', sc: { f: 'x^2 + 2y^2 - x', g: 'x^2 + y^2', c: '1', modo: 'region' } },
    { clave: 'disco-silla', nombre: 'Gebiet: x y auf der Kreisscheibe x² + y² ≤ 2', sc: { f: 'x y', g: 'x^2 + y^2', c: '2', modo: 'region' } },
    { clave: 'cubica', nombre: 'x y² mit x + y = 3', sc: { f: 'x y^2', g: 'x + y', c: '3' } },
  ];

  return { resolver, ejemplos, f };
})();

