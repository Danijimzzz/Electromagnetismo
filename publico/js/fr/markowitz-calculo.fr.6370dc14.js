const Markowitz = (() => {
  const K = typeof Eco !== 'undefined' ? Eco : require('../economia/comun.js');
  const { f, lee, lista, filas, pct } = K;
  const e = (x) => x.toFixed(4).replace('.', ',').replace('-', '−');
  const e6 = (x) => x.toFixed(6).replace('.', ',').replace('-', '−');
  const EPS = 1e-10;

  function resuelve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  function definidaPositiva(A) {
    const n = A.length, L = A.map(() => Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) { if (s <= 1e-12) return false; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
    }
    return true;
  }
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const mulv = (M, v) => M.map((r) => dot(r, v));

  function activos(texto) {
    const out = [];
    String(texto ?? '').split(/\r?\n/).forEach((lin, i) => {
      const l = lin.trim(); if (!l || l.startsWith('#')) return;
      const tk = (/[;\t]/.test(l) ? l.split(/\s*[;\t]\s*/) : l.split(/\s+/)).filter((t) => t !== '');
      if (tk.length < 3) throw new Error(`Actifs, ligne ${i + 1} : saisissez « Nom; rendement %; volatilité % »`);
      const mu = K.leeNum(tk[tk.length - 2]), sg = K.leeNum(tk[tk.length - 1]);
      if (!isFinite(mu) || !isFinite(sg)) throw new Error(`Actifs, ligne ${i + 1} : le rendement et la volatilité doivent être des nombres (en %)`);
      if (sg <= 0) throw new Error(`Actifs, ligne ${i + 1} : la volatilité doit être supérieure à 0`);
      out.push({ nombre: tk.slice(0, -2).join(' ').replace(/[$<>&]/g, '') || `Actif ${out.length + 1}`, mu: mu / 100, sg: sg / 100 });
    });
    return out;
  }

  function modelo(mu, cov, rf, ventas) {
    const n = mu.length, todos = [...Array(n).keys()];
    const stats = (w) => { const v = Math.max(0, dot(w, mulv(cov, w))); return { w, mu: dot(w, mu), sg: Math.sqrt(v), v }; };
    const subs = ventas ? [todos] : Array.from({ length: (1 << n) - 1 }, (_, m) => todos.filter((i) => (m + 1) >> i & 1));
    const parte = (S) => {
      const C = S.map((i) => S.map((j) => cov[i][j])), m = S.map((i) => mu[i]), un = S.map(() => 1);
      const x1 = resuelve(C, un), xm = resuelve(C, m);
      if (!x1 || !xm) return null;
      const A = dot(un, x1), B = dot(un, xm), Cc = dot(m, xm);
      return { S, x1, xm, A, B, C: Cc, D: A * Cc - B * B };
    };
    const completa = (S, wS) => { const w = Array(n).fill(0); S.forEach((i, k) => { w[i] = wS[k]; }); return w; };
    const ok = (wS) => wS.every((x) => x >= -1e-9);
    const limpia = (w) => w.map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
    const partes = subs.map(parte).filter(Boolean);
    const minimo = (cands) => cands.reduce((a, b) => (!a || b.v < a.v - 1e-15 ? b : a), null);

    const mv = minimo(partes.map((p) => { const w = p.x1.map((x) => x / p.A); return ok(w) || ventas ? stats(limpia(completa(p.S, w))) : null; }).filter(Boolean));
    const objetivo = (m) => {
      const c = [];
      for (const p of partes) {
        if (p.S.length === 1) { if (Math.abs(mu[p.S[0]] - m) < 1e-12) c.push(stats(completa(p.S, [1]))); continue; }
        if (Math.abs(p.D) < 1e-14) continue;
        const lam = (p.C - p.B * m) / p.D, gam = (p.A * m - p.B) / p.D, w = p.x1.map((x, i) => lam * x + gam * p.xm[i]);
        if (ventas || ok(w)) c.push(stats(limpia(completa(p.S, w))));
      }
      return minimo(c);
    };
    let tg = null;
    for (const p of partes) {
      const z = p.xm.map((x, i) => x - rf * p.x1[i]), s = z.reduce((a, b) => a + b, 0);
      if (!(s > EPS)) continue;
      const w = z.map((x) => x / s);
      if (!ventas && !ok(w)) continue;
      const st = stats(limpia(completa(p.S, w))), sh = (st.mu - rf) / st.sg;
      if (sh > 0 && (!tg || sh > tg.sharpe)) tg = { ...st, sharpe: sh };
    }
    return { stats, mv, objetivo, tg };
  }

  function modeloDos(mu, sg, r, rf, ventas) {
    const [m1, m2] = mu, [s1, s2] = sg;
    const st = (w1) => { const sgp = Math.abs(w1 * s1 + r * (1 - w1) * s2); return { w: [w1, 1 - w1], mu: w1 * m1 + (1 - w1) * m2, sg: sgp, v: sgp * sgp }; };
    const ok = (w1) => ventas || (w1 >= -1e-12 && w1 <= 1 + 1e-12);
    const objetivo = (m) => { const w1 = (m - m2) / (m1 - m2); return ok(w1) ? st(w1) : null; };
    const den = s1 - r * s2, w0 = den === 0 ? null : -r * s2 / den;
    let mv;
    if (w0 !== null && ok(w0)) mv = st(w0);
    else { const a = st(0), b = st(1); mv = a.sg < b.sg - 1e-15 ? a : b.sg < a.sg - 1e-15 ? b : (a.mu >= b.mu ? a : b); }
    let tg = null, arbitraje = false;
    if (mv.sg < 1e-12 && mv.mu > rf + 1e-12) arbitraje = true;
    else if (mv.sg < 1e-12 && ventas && mv.mu < rf - 1e-12) arbitraje = true;
    else if (!ventas) for (const w1 of [0, 1]) { const p = st(w1), sh = p.sg > 1e-12 ? (p.mu - rf) / p.sg : -Infinity; if (sh > 0 && (!tg || sh > tg.sharpe)) tg = { ...p, sharpe: sh }; }
    return { stats: (w) => { const v = sg.reduce((a, _, i) => a + sg.reduce((b, __, j) => b + w[i] * w[j] * (i === j ? 1 : r) * sg[i] * sg[j], 0), 0); return { w, mu: dot(w, mu), sg: Math.sqrt(Math.max(0, v)), v: Math.max(0, v) }; }, mv, objetivo, tg, arbitraje };
  }

  function desdePrecios(texto, k, tipo) {
    const lin = String(texto ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const parte = (l) => (/[;\t]/.test(l) ? l.split(/\s*[;\t]\s*/) : l.split(/\s+/)).filter((t) => t !== '');
    if (!lin.length) throw new Error('Prix : collez une colonne par actif et une ligne par date, avec les noms en haut (facultatif)');
    let nombres = null, i0 = 0; const p0 = parte(lin[0]);
    if (p0.some((t) => !isFinite(K.leeNum(t)))) { nombres = p0.map((t) => t.replace(/[$<>&]/g, '')); i0 = 1; }
    const fl = lin.slice(i0).map((l, i) => { const v = parte(l).map(K.leeNum); if (v.some((x) => !isFinite(x))) throw new Error(`Prix, ligne ${i + 1} : « ${l} » ne sont pas des nombres`); return v; });
    const m = fl.length ? fl[0].length : 0;
    if (m < 2) throw new Error('Prix : il faut au moins 2 colonnes (2 actifs)');
    if (m > 6) throw new Error('Prix : 6 actifs (colonnes) au maximum');
    fl.forEach((r, i) => { if (r.length !== m) throw new Error(`Prix, ligne ${i + 1} : elle contient ${r.length} nombres et la première ${m}`); if (r.some((x) => !(x > 0))) throw new Error(`Prix, ligne ${i + 1} : les prix doivent être supérieurs à 0`); });
    if (nombres && nombres.length !== m) throw new Error(`Prix : la ligne des noms contient ${nombres.length} mots et il y a ${m} colonnes`);
    if (fl.length < 4) throw new Error(`Prix : collez au moins 4 lignes de prix (mieux, 30 ou plus) ; il y en a ${fl.length}`);
    if (!(k > 0)) throw new Error('Les périodes par an doivent être un nombre positif');
    const T = fl.length - 1, r = Array.from({ length: m }, (_, j) => Array.from({ length: T }, (_, t) => (tipo === 'log' ? Math.log(fl[t + 1][j] / fl[t][j]) : fl[t + 1][j] / fl[t][j] - 1)));
    const med = (v) => v.reduce((a, b) => a + b, 0) / v.length, mr = r.map(med);
    const cov = (a, b) => r[a].reduce((s, x, t) => s + (x - mr[a]) * (r[b][t] - mr[b]), 0) / (T - 1);
    const sd = r.map((_, j) => Math.sqrt(cov(j, j)));
    if (sd.some((x) => !(x > 0))) throw new Error('Prix : une colonne ne change jamais de valeur, donc sa volatilité est 0');
    const rho = r.map((_, a) => r.map((__, b) => (a === b ? 1 : Math.max(-1, Math.min(1, cov(a, b) / (sd[a] * sd[b]))))));
    const nom = nombres || Array.from({ length: m }, (_, j) => `Actif ${j + 1}`), mu = mr.map((x) => x * k), sg = sd.map((x) => x * Math.sqrt(k));
    const c = (x, d = 4) => x.toFixed(d).replace('.', ',');
    return { nombres: nom, T, mu, sg, rho, mr, sd,
      activos: nom.map((q, j) => `${q}; ${c(100 * mu[j])}; ${c(100 * sg[j])}`).join('\n'), corr: rho.map((f) => f.map((x) => c(x)).join(' ')).join('\n') };
  }

  function resolver(sc) {
    if (!K.vacio(sc.precios)) desdePrecios(sc.precios, K.leeNum(sc.periodos || '12'), sc.tipoR === 'log' ? 'log' : 'simple');
    const act = activos(sc.activos), n = act.length;
    if (n < 2) throw new Error('Saisissez au moins 2 actifs (un par ligne)');
    if (n > 6) throw new Error('6 actifs au maximum');
    const nombres = act.map((a) => a.nombre), mu = act.map((a) => a.mu), sg = act.map((a) => a.sg);
    if (new Set(mu.map((x) => x.toFixed(12))).size === 1) throw new Error('Les actifs ne peuvent pas tous avoir le même rendement espéré : il n’y aurait pas de frontière efficiente');
    const rho = filas(sc.corr, n, 'La matrice de corrélations');
    if (rho.length !== n) throw new Error(`La matrice de corrélations doit avoir ${n} lignes et ${n} colonnes (une par actif)`);
    for (let i = 0; i < n; i++) {
      if (Math.abs(rho[i][i] - 1) > 1e-9) throw new Error(`Dans la matrice de corrélations, la diagonale (ligne ${i + 1}) doit valoir 1`);
      for (let j = 0; j < n; j++) {
        if (Math.abs(rho[i][j]) > 1 + 1e-9) throw new Error('Les corrélations doivent être comprises entre −1 et 1');
        if (Math.abs(rho[i][j] - rho[j][i]) > 1e-9) throw new Error(`La matrice de corrélations doit être symétrique (regardez les positions ${i + 1},${j + 1} et ${j + 1},${i + 1})`);
      }
    }
    const cov = rho.map((r, i) => r.map((x, j) => x * sg[i] * sg[j]));
    const extremo = n === 2 && Math.abs(Math.abs(rho[0][1]) - 1) < 1e-9, r12 = extremo ? Math.sign(rho[0][1]) : 0;
    if (!extremo && !definidaPositiva(cov)) throw new Error('Cette matrice de corrélations n’est pas valide : avec elle, un portefeuille aurait une variance nulle ou négative (par exemple, deux actifs avec une corrélation de 1)');
    const rf = lee(sc, 'rf', 'le taux sans risque', { min: -50, max: 100 }) / 100;
    const ventas = sc.ventas === 'si';
    const objPct = lee(sc, 'objetivo', 'le rendement cible', { min: -100, max: 1000, def: NaN });
    const m0 = isNaN(objPct) ? null : objPct / 100;
    const grafico = sc.grafico === 'sml' ? 'sml' : 'frontera';
    const M = extremo ? modeloDos(mu, sg, r12, rf, ventas) : modelo(mu, cov, rf, ventas), { mv, tg } = M;
    if (!mv) throw new Error('Le portefeuille de variance minimale n’a pas pu être calculé');
    const maxMu = Math.max(...mu), minMu = Math.min(...mu);
    let obj = null;
    if (m0 !== null) {
      if (!ventas && (m0 < minMu - 1e-12 || m0 > maxMu + 1e-12)) throw new Error(`Sans ventes à découvert, le rendement cible doit être compris entre ${pct(minMu)} et ${pct(maxMu)} (celui de l’actif le moins et le plus rentable)`);
      obj = M.objetivo(m0);
      if (!obj) throw new Error('Le portefeuille pour ce rendement cible n’a pas pu être calculé');
    }

    let mer = null, merTipo = null;
    const txtM = String(sc.mercado ?? '').trim();
    if (txtM) {
      const w = lista(txtM, 'les poids de marché');
      if (w.length !== n) throw new Error(`Les poids de marché doivent être au nombre de ${n} (un par actif)`);
      const s = w.reduce((a, b) => a + b, 0);
      if (Math.abs(s) < 1e-12) throw new Error('Les poids de marché ne peuvent pas sommer à 0');
      mer = M.stats(w.map((x) => x / s)); merTipo = 'dado';
    } else if (tg) { mer = tg; merTipo = 'tangente'; }
    let beta = null, req = null, alfa = null;
    if (mer) {
      const cw = mulv(cov, mer.w);
      beta = cw.map((c) => c / mer.v);
      req = beta.map((b) => rf + b * (mer.mu - rf));
      alfa = mu.map((m, i) => m - req[i]);
    }

    const N = 70, hi = ventas ? Math.max(maxMu + 0.25 * (maxMu - minMu), tg ? tg.mu * 1.1 : -Infinity, mer ? mer.mu * 1.05 : -Infinity) : maxMu;
    const lo = ventas ? mv.mu - 0.5 * (hi - mv.mu) : minMu;
    const rama = (a, b) => { const out = []; for (let i = 0; i <= N; i++) { const p = M.objetivo(a + ((b - a) * i) / N); if (p) out.push([p.sg, p.mu]); } return out; };
    const frontera = { ef: rama(mv.mu, hi), ineficiente: ventas ? rama(lo, mv.mu) : rama(minMu, mv.mu) };

    const pasos = [];
    if (extremo) pasos.push({ t: `Cas particulier : corrélation ${r12 > 0 ? '+1' : '−1'} avec deux actifs`, html: `Avec $ρ = ${r12 > 0 ? '1' : '−1'}$, la variance du portefeuille est un carré parfait : $σ_p = |w·σ_1 ${r12 > 0 ? '+' : '−'} (1 − w)·σ_2|$ (avec $w$ le poids du premier actif). Tous les portefeuilles sont sur une droite et se résolvent directement, sans inverser la matrice de covariances (qui est ici singulière).<br>${mv.sg < 1e-9 ? `Il existe un <b>portefeuille sans risque</b> : avec $w = ${e(mv.w[0])}$ ($σ_p = 0$), il rapporte ${pct(mv.mu)}.` : `Il n’y a pas de portefeuille sans risque (les deux actifs ont la même volatilité et une corrélation de 1) : le plus faible risque s’obtient avec l’actif le plus rentable parmi ceux de plus faible σ.`}${M.arbitraje ? ` Comme ce portefeuille sans risque rapporte ${mv.mu > rf ? 'plus' : 'moins'} que l’actif sans risque (${pct(rf)}), il y aurait <b>arbitrage</b> (gagner de l’argent sans risque ${mv.mu > rf ? 'en empruntant à $r_f$ et en investissant dedans' : 'en le vendant à découvert et en plaçant à $r_f$'}) ; c’est pourquoi il n’y a pas de portefeuille tangent.` : ''}` });
    const pesos = (w, S = nombres) => w.map((x, i) => `${esc(S[i])}: <b>${pct(x)}</b>`).join(' · ');
    const filaCov = (i, j) => `$σ_{${i + 1}${j + 1}} = ρ_{${i + 1}${j + 1}}·σ_${i + 1}·σ_${j + 1} = ${e(rho[i][j])}·${e(sg[i])}·${e(sg[j])} = ${e6(cov[i][j])}$`;
    pasos.push({ t: 'Matrice de covariances', html: `Avec les volatilités σ et les corrélations ρ, la covariance entre deux actifs est $σ_{ij} = ρ_{ij}·σ_i·σ_j$ (et la diagonale, la variance $σ_i^2$).<br>${filaCov(0, 1)}${n > 2 ? `<br>${filaCov(0, 2)}` : ''}<table class="tabla"><thead><tr><th>Actif</th>${nombres.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${cov.map((r, i) => `<tr><th>${esc(nombres[i])}</th>${r.map((x) => `<td>${e6(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>Le rendement et la variance d’un portefeuille de poids $w$ sont $μ_p = w^T·μ$ et $σ_p^2 = w^T·Σ·w$.` });
    const sin = ventas ? '' : ' Sans ventes à découvert, on essaie chaque groupe d’actifs possible et on garde le meilleur avec tous les poids positifs ; les autres actifs restent à 0.';
    pasos.push({ t: 'Portefeuille de variance minimale', html: `${ventas ? '$w = {Σ^{−1}·1}/{1^T·Σ^{−1}·1}$.' : 'Il minimise $σ_p^2$ avec $Σw_i = 1$ et $w_i ≥ 0$.'}${sin}<br>Poids : ${pesos(mv.w)}<br>$μ_{min} = ${e(mv.mu)}$ = <b>${pct(mv.mu)}</b> et $σ_{min} = ${e(mv.sg)}$ = <b>${pct(mv.sg)}</b>. Aucune combinaison de ces actifs n’a moins de risque.` });
    if (tg) pasos.push({ t: 'Portefeuille tangent', html: `C’est celui de plus grand ratio de Sharpe $S = (μ_p − r_f)/σ_p$ avec $r_f$ = ${pct(rf)} : ${ventas ? '$w ∝ Σ^{−1}·(μ − r_f·1)$, normalisé pour que la somme vaille 1.' : 'le même critère, avec $w_i ≥ 0$.'}<br>Poids : ${pesos(tg.w)}<br>$μ_T = ${e(tg.mu)}$ = <b>${pct(tg.mu)}</b>, $σ_T = ${e(tg.sg)}$ = <b>${pct(tg.sg)}</b> y $S = {${e(tg.mu)} − ${e(rf)}}/${e(tg.sg)} = ${e(tg.sharpe)}$.` });
    else if (M.arbitraje) pasos.push({ t: 'Portefeuille tangent', html: 'Il n’existe pas : avec une corrélation de ±1 et un portefeuille sans risque qui ne rapporte pas autant que l’actif sans risque, il y a arbitrage, et le ratio de Sharpe serait infini.' });
    else if (extremo && ventas) pasos.push({ t: 'Portefeuille tangent', html: 'Il n’est pas défini : avec ventes à découvert et corrélation de ±1, tous les portefeuilles ont le même ratio de Sharpe ou celui-ci croît sans limite. Essayez sans ventes à découvert.' });
    else pasos.push({ t: 'Portefeuille tangent', html: `Il n’existe pas : ${ventas ? `le taux sans risque ${pct(rf)} n’est pas inférieur au rendement du portefeuille de variance minimale (${pct(mv.mu)})` : `aucun actif ne rapporte plus que le taux sans risque ${pct(rf)}`}, donc placer sur l’actif sans risque est meilleur que n’importe quel portefeuille risqué.` });
    if (tg) pasos.push({ t: 'Droite de marché des capitaux', html: `Combiner l’actif sans risque avec le portefeuille tangent donne la droite $μ_p = r_f + S·σ_p = ${e(rf)} + ${e(tg.sharpe)}·σ_p$. Avec $α$ dans le tangent et $1 − α$ dans l’actif sans risque, le risque est $α·σ_T$ (avec α > 1, on investit en empruntant à $r_f$). C’est la meilleure combinaison possible : toujours au-dessus de la frontière.` });
    if (obj) pasos.push({ t: `Portefeuille de rendement ${pct(m0)}`, html: `${ventas ? 'Avec $A = 1^TΣ^{−1}1$, $B = 1^TΣ^{−1}μ$, $C = μ^TΣ^{−1}μ$ et $D = AC − B^2$ : $w = λ·Σ^{−1}1 + γ·Σ^{−1}μ$ avec $λ = (C − B·m)/D$ et $γ = (A·m − B)/D$.' : 'Il minimise la variance avec le rendement fixé à $m$ et $w_i ≥ 0$.'}<br>Poids : ${pesos(obj.w)}<br>Risque minimal pour ce rendement : $σ_p = ${e(obj.sg)}$ = <b>${pct(obj.sg)}</b>${m0 < mv.mu - 1e-12 ? '. Il est en dessous du portefeuille de variance minimale : il est inefficient, il y en a un autre avec plus de rendement et le même risque.' : '.'}` });
    if (mer) {
      const filasC = nombres.map((x, i) => `<tr><th>${esc(x)}</th><td>${e(beta[i])}</td><td>${pct(req[i])}</td><td>${pct(mu[i])}</td><td>${(Math.abs(alfa[i]) < 5e-5 ? '' : alfa[i] > 0 ? '+' : '−') + pct(Math.abs(alfa[i]))}</td></tr>`).join('');
      pasos.push({ t: 'MEDAF : bêta, rendement exigé et alpha', html: `Portefeuille de marché : ${merTipo === 'dado' ? 'les poids que vous avez saisis (normalisés)' : 'le portefeuille tangent (si tous investissent selon Markowitz, le marché est le tangent)'}, avec $μ_M = ${e(mer.mu)}$ et $σ_M = ${e(mer.sg)}$.<br>$β_i = σ_{iM}/σ_M^2 = (Σw)_i/σ_M^2$, le rendement exigé est $μ_i^* = r_f + β_i·(μ_M − r_f)$ et $α_i = μ_i − μ_i^*$.<table class="tabla"><thead><tr><th>Actif</th><th>β</th><th>Exigé</th><th>Espéré</th><th>α</th></tr></thead><tbody>${filasC}</tbody></table>${merTipo === 'tangente' && ventas ? 'Avec ventes à découvert, tous les actifs sont sur la SML (α = 0) : c’est la condition même du portefeuille tangent.' : 'α > 0 : l’actif rapporte plus que ce que son risque de marché exige (au-dessus de la SML) ; α < 0, moins.'}` });
    } else pasos.push({ t: 'CAPM', html: 'Sans portefeuille tangent, il n’y a pas de portefeuille de marché par défaut. Saisissez les poids de marché pour calculer bêtas, rendements exigés et alphas.' });

    return { extremo, arbitraje: !!M.arbitraje, n, nombres, mu, sg, rho, cov, rf, ventas, m0, grafico, mv, tg, obj, mer, merTipo, beta, req, alfa, frontera, pasos };
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const ejemplos = [
    { clave: 'dos', nombre: 'Deux actifs : actions et obligations', sc: { activos: 'Actions; 10; 20\nObligations; 6; 10', corr: '1 0,3\n0,3 1', rf: '2', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'tres', nombre: 'Trois actifs, sans ventes à découvert', sc: { activos: 'Technologie; 12; 25\nÉnergie; 8; 15\nObligations; 5; 8', corr: '1 0,4 0,2\n0,4 1 0,3\n0,2 0,3 1', rf: '3', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'corto', nombre: 'Quatre actifs avec ventes à découvert', sc: { activos: 'A; 14; 30\nB; 10; 20\nC; 7; 12\nD; 4; 6', corr: '1 0,5 0,3 0,1\n0,5 1 0,4 0,2\n0,3 0,4 1 0,3\n0,1 0,2 0,3 1', rf: '2', ventas: 'si', objetivo: '10', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-menos-uno', nombre: 'Corrélation −1 : un portefeuille sans risque', sc: { activos: 'Actif X; 12; 20\nActif Y; 6; 10', corr: '1 -1\n-1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-uno', nombre: 'Corrélation +1 : pas de diversification', sc: { activos: 'Actif X; 12; 20\nActif Y; 6; 10', corr: '1 1\n1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'negativa', nombre: 'Corrélation négative : diversifier vraiment', sc: { activos: 'Or; 5; 15\nBourse; 9; 18', corr: '1 -0,5\n-0,5 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'precios', nombre: 'À partir des prix : trois fonds avec 13 clôtures mensuelles', sc: { precios: 'Actions Obligations Or\n100 100 100\n103 100,4 99\n101 100,9 102\n106 101,1 104\n108 101,2 101\n105 101,8 103\n110 102,0 107\n113 102,3 105\n111 102,9 108\n115 103,0 112\n118 103,1 110\n116 103,8 113\n121 104,0 115', periodos: '12', tipoR: 'simple', activos: 'Actions; 19,6648; 9,9536\nObligations; 3,931; 0,7436\nOr; 14,3733; 8,3079', corr: '1 -0,8408 -0,18\n-0,8408 1 0,3437\n-0,18 0,3437 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'capm', nombre: 'MEDAF avec poids de marché et la SML', sc: { activos: 'Alpha SA; 11; 22\nBêta SA; 8; 14\nGamma SA; 6; 9', corr: '1 0,6 0,3\n0,6 1 0,4\n0,3 0,4 1', rf: '2,5', ventas: 'si', objetivo: '', mercado: '50 30 20', grafico: 'sml' } },
  ];

  const AZ = K.az, azar = AZ.desde(ejemplos, () => {
    const nom = ['Actions', 'Obligations', 'Or', 'Immobilier'], mu = [AZ.toma([10, 12, 14]), AZ.toma([4, 5, 6]), AZ.toma([6, 7, 8])], sg = [AZ.toma([20, 25]), AZ.toma([6, 8, 10]), AZ.toma([12, 15])], n = AZ.toma([2, 3]);
    const R = Array.from({ length: n }, () => Array(n).fill('1')); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) R[i][j] = R[j][i] = AZ.t([0.2, 0.3, 0.4, -0.2, 0, 0.5][AZ.e(0, 5)]);
    return { activos: Array.from({ length: n }, (_, k) => `${nom[k]}; ${mu[k]}; ${sg[k]}`).join('\n'), corr: R.map((f) => f.join(' ')).join('\n'), rf: String(AZ.toma([1, 2, 3])), ventas: 'no', objetivo: String(Math.round((mu[0] + mu[1]) / 2)), mercado: '', grafico: 'frontera' };
  }, (sc) => sc.grafico === 'frontera' && !sc.mercado && sc.ventas === 'no' && !sc.activos.includes('-1'), (sc) => resolver(sc));
  const enunciado = (sc) => `Vous avez ${sc.activos.split('\n').length} actifs (nom; rendement espéré en % ; volatilité en %) : ${sc.activos.split('\n').join(' · ')}, avec la matrice de corrélations du tableau et un taux sans risque de ${sc.rf} %. Sans ventes à découvert, calculez le portefeuille de variance minimale, le portefeuille tangent, son ratio de Sharpe et le risque minimal pour un rendement de ${sc.objetivo} %.`;

  return { azar, enunciado, resolver, ejemplos, f, modelo, desdePrecios };
})();

