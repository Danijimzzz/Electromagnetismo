const Markowitz = (() => {
  const K = typeof Eco !== 'undefined' ? Eco : require('../economia/comun.js');
  const { f, lee, lista, filas, pct } = K;
  const e = (x) => x.toFixed(4).replace('.', '.').replace('-', '−');
  const e6 = (x) => x.toFixed(6).replace('.', '.').replace('-', '−');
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
      if (tk.length < 3) throw new Error(`Assets, line ${i + 1}: write «Name; return %; volatility %»`);
      const mu = K.leeNum(tk[tk.length - 2]), sg = K.leeNum(tk[tk.length - 1]);
      if (!isFinite(mu) || !isFinite(sg)) throw new Error(`Assets, line ${i + 1}: the return and the volatility must be numbers (in %)`);
      if (sg <= 0) throw new Error(`Assets, line ${i + 1}: the volatility must be greater than 0`);
      out.push({ nombre: tk.slice(0, -2).join(' ').replace(/[$<>&]/g, '') || `Asset ${out.length + 1}`, mu: mu / 100, sg: sg / 100 });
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
    if (!lin.length) throw new Error('Prices: paste one column per asset and one row per date, with the names on top (optional)');
    let nombres = null, i0 = 0; const p0 = parte(lin[0]);
    if (p0.some((t) => !isFinite(K.leeNum(t)))) { nombres = p0.map((t) => t.replace(/[$<>&]/g, '')); i0 = 1; }
    const fl = lin.slice(i0).map((l, i) => { const v = parte(l).map(K.leeNum); if (v.some((x) => !isFinite(x))) throw new Error(`Prices, row ${i + 1}: «${l}» are not numbers`); return v; });
    const m = fl.length ? fl[0].length : 0;
    if (m < 2) throw new Error('Prices: at least 2 columns (2 assets) are needed');
    if (m > 6) throw new Error('Prices: at most 6 assets (columns)');
    fl.forEach((r, i) => { if (r.length !== m) throw new Error(`Prices, row ${i + 1}: it has ${r.length} numbers and the first has ${m}`); if (r.some((x) => !(x > 0))) throw new Error(`Prices, row ${i + 1}: prices must be greater than 0`); });
    if (nombres && nombres.length !== m) throw new Error(`Prices: the names row has ${nombres.length} words and there are ${m} columns`);
    if (fl.length < 4) throw new Error(`Prices: paste at least 4 rows of prices (better 30 or more); there are ${fl.length}`);
    if (!(k > 0)) throw new Error('The periods per year must be a positive number');
    const T = fl.length - 1, r = Array.from({ length: m }, (_, j) => Array.from({ length: T }, (_, t) => (tipo === 'log' ? Math.log(fl[t + 1][j] / fl[t][j]) : fl[t + 1][j] / fl[t][j] - 1)));
    const med = (v) => v.reduce((a, b) => a + b, 0) / v.length, mr = r.map(med);
    const cov = (a, b) => r[a].reduce((s, x, t) => s + (x - mr[a]) * (r[b][t] - mr[b]), 0) / (T - 1);
    const sd = r.map((_, j) => Math.sqrt(cov(j, j)));
    if (sd.some((x) => !(x > 0))) throw new Error('Prices: a column never changes value, so its volatility is 0');
    const rho = r.map((_, a) => r.map((__, b) => (a === b ? 1 : Math.max(-1, Math.min(1, cov(a, b) / (sd[a] * sd[b]))))));
    const nom = nombres || Array.from({ length: m }, (_, j) => `Asset ${j + 1}`), mu = mr.map((x) => x * k), sg = sd.map((x) => x * Math.sqrt(k));
    const c = (x, d = 4) => x.toFixed(d).replace('.', '.');
    return { nombres: nom, T, mu, sg, rho, mr, sd,
      activos: nom.map((q, j) => `${q}; ${c(100 * mu[j])}; ${c(100 * sg[j])}`).join('\n'), corr: rho.map((f) => f.map((x) => c(x)).join(' ')).join('\n') };
  }

  function resolver(sc) {
    if (!K.vacio(sc.precios)) desdePrecios(sc.precios, K.leeNum(sc.periodos || '12'), sc.tipoR === 'log' ? 'log' : 'simple');
    const act = activos(sc.activos), n = act.length;
    if (n < 2) throw new Error('Enter at least 2 assets (one per line)');
    if (n > 6) throw new Error('At most 6 assets');
    const nombres = act.map((a) => a.nombre), mu = act.map((a) => a.mu), sg = act.map((a) => a.sg);
    if (new Set(mu.map((x) => x.toFixed(12))).size === 1) throw new Error('The assets cannot all have the same expected return: there would be no efficient frontier');
    const rho = filas(sc.corr, n, 'The correlation matrix');
    if (rho.length !== n) throw new Error(`The correlation matrix must have ${n} rows and ${n} columns (one per asset)`);
    for (let i = 0; i < n; i++) {
      if (Math.abs(rho[i][i] - 1) > 1e-9) throw new Error(`In the correlation matrix, the diagonal (row ${i + 1}) must be 1`);
      for (let j = 0; j < n; j++) {
        if (Math.abs(rho[i][j]) > 1 + 1e-9) throw new Error('Correlations must be between −1 and 1');
        if (Math.abs(rho[i][j] - rho[j][i]) > 1e-9) throw new Error(`The correlation matrix must be symmetric (check positions ${i + 1},${j + 1} and ${j + 1},${i + 1})`);
      }
    }
    const cov = rho.map((r, i) => r.map((x, j) => x * sg[i] * sg[j]));
    const extremo = n === 2 && Math.abs(Math.abs(rho[0][1]) - 1) < 1e-9, r12 = extremo ? Math.sign(rho[0][1]) : 0;
    if (!extremo && !definidaPositiva(cov)) throw new Error('That correlation matrix is not valid: with it some portfolio would have zero or negative variance (for example, two assets with correlation 1)');
    const rf = lee(sc, 'rf', 'the risk-free rate', { min: -50, max: 100 }) / 100;
    const ventas = sc.ventas === 'si';
    const objPct = lee(sc, 'objetivo', 'the target return', { min: -100, max: 1000, def: NaN });
    const m0 = isNaN(objPct) ? null : objPct / 100;
    const grafico = sc.grafico === 'sml' ? 'sml' : 'frontera';
    const M = extremo ? modeloDos(mu, sg, r12, rf, ventas) : modelo(mu, cov, rf, ventas), { mv, tg } = M;
    if (!mv) throw new Error('The minimum-variance portfolio could not be calculated');
    const maxMu = Math.max(...mu), minMu = Math.min(...mu);
    let obj = null;
    if (m0 !== null) {
      if (!ventas && (m0 < minMu - 1e-12 || m0 > maxMu + 1e-12)) throw new Error(`Without short selling, the target return must be between ${pct(minMu)} and ${pct(maxMu)} (that of the lowest- and the highest-yielding asset)`);
      obj = M.objetivo(m0);
      if (!obj) throw new Error('The portfolio for that target return could not be calculated');
    }

    let mer = null, merTipo = null;
    const txtM = String(sc.mercado ?? '').trim();
    if (txtM) {
      const w = lista(txtM, 'the market weights');
      if (w.length !== n) throw new Error(`The market weights must be ${n} (one per asset)`);
      const s = w.reduce((a, b) => a + b, 0);
      if (Math.abs(s) < 1e-12) throw new Error('The market weights cannot add up to 0');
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
    if (extremo) pasos.push({ t: `Special case: correlation ${r12 > 0 ? '+1' : '−1'} with two assets`, html: `With $ρ = ${r12 > 0 ? '1' : '−1'}$ the portfolio variance is a perfect square: $σ_p = |w·σ_1 ${r12 > 0 ? '+' : '−'} (1 − w)·σ_2|$ (with $w$ the weight of the first asset). All portfolios lie on a line and are solved directly, without inverting the covariance matrix (which is singular here).<br>${mv.sg < 1e-9 ? `There is a <b>risk-free portfolio</b>: with $w = ${e(mv.w[0])}$ ($σ_p = 0$) it yields ${pct(mv.mu)}.` : `There is no risk-free portfolio (both assets have the same volatility and correlation 1): the lowest risk is obtained with the highest-yielding asset among those with the lowest σ.`}${M.arbitraje ? ` Since that risk-free portfolio yields ${mv.mu > rf ? 'more' : 'less'} than the risk-free asset (${pct(rf)}), there would be <b>arbitrage</b> (making money without risk ${mv.mu > rf ? 'by borrowing at $r_f$ and investing in it' : 'by selling it short and investing at $r_f$'}); that is why there is no tangency portfolio.` : ''}` });
    const pesos = (w, S = nombres) => w.map((x, i) => `${esc(S[i])}: <b>${pct(x)}</b>`).join(' · ');
    const filaCov = (i, j) => `$σ_{${i + 1}${j + 1}} = ρ_{${i + 1}${j + 1}}·σ_${i + 1}·σ_${j + 1} = ${e(rho[i][j])}·${e(sg[i])}·${e(sg[j])} = ${e6(cov[i][j])}$`;
    pasos.push({ t: 'Covariance matrix', html: `With the volatilities σ and the correlations ρ, the covariance between two assets is $σ_{ij} = ρ_{ij}·σ_i·σ_j$ (and the diagonal is the variance $σ_i^2$).<br>${filaCov(0, 1)}${n > 2 ? `<br>${filaCov(0, 2)}` : ''}<table class="tabla"><thead><tr><th>Assets</th>${nombres.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${cov.map((r, i) => `<tr><th>${esc(nombres[i])}</th>${r.map((x) => `<td>${e6(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>The return and the variance of a portfolio with weights $w$ are $μ_p = w^T·μ$ and $σ_p^2 = w^T·Σ·w$.` });
    const sin = ventas ? '' : ' Without short selling, every possible group of assets is tried and the best one with all weights positive is kept; the other assets stay at 0.';
    pasos.push({ t: 'Minimum-variance portfolio', html: `${ventas ? '$w = {Σ^{−1}·1}/{1^T·Σ^{−1}·1}$.' : 'Minimize $σ_p^2$ subject to $Σw_i = 1$ and $w_i ≥ 0$.'}${sin}<br>Weights: ${pesos(mv.w)}<br>$μ_{min} = ${e(mv.mu)}$ = <b>${pct(mv.mu)}</b> and $σ_{min} = ${e(mv.sg)}$ = <b>${pct(mv.sg)}</b>. No combination of these assets has less risk.` });
    if (tg) pasos.push({ t: 'Tangency portfolio', html: `It is the one with the highest Sharpe ratio $S = (μ_p − r_f)/σ_p$ with $r_f$ = ${pct(rf)}: ${ventas ? '$w ∝ Σ^{−1}·(μ − r_f·1)$, normalized so that it adds up to 1.' : 'the same criterion, with $w_i ≥ 0$.'}<br>Weights: ${pesos(tg.w)}<br>$μ_T = ${e(tg.mu)}$ = <b>${pct(tg.mu)}</b>, $σ_T = ${e(tg.sg)}$ = <b>${pct(tg.sg)}</b> y $S = {${e(tg.mu)} − ${e(rf)}}/${e(tg.sg)} = ${e(tg.sharpe)}$.` });
    else if (M.arbitraje) pasos.push({ t: 'Tangency portfolio', html: 'It does not exist: with correlation ±1 and a risk-free portfolio that does not yield the same as the risk-free asset there is arbitrage, and the Sharpe ratio would be infinite.' });
    else if (extremo && ventas) pasos.push({ t: 'Tangency portfolio', html: 'It is not defined: with short selling and correlation ±1 all portfolios have the same Sharpe ratio or grow without limit. Try without short selling.' });
    else pasos.push({ t: 'Tangency portfolio', html: `It does not exist: ${ventas ? `the risk-free rate ${pct(rf)} is not lower than the return of the minimum-variance portfolio (${pct(mv.mu)})` : `no asset yields more than the risk-free rate ${pct(rf)}`}, so investing in the risk-free asset is better than any risky portfolio.` });
    if (tg) pasos.push({ t: 'Capital market line', html: `Combining the risk-free asset with the tangency portfolio gives the line $μ_p = r_f + S·σ_p = ${e(rf)} + ${e(tg.sharpe)}·σ_p$. With $α$ in the tangency portfolio and $1 − α$ in the risk-free asset, the risk is $α·σ_T$ (with α > 1 you invest by borrowing at $r_f$). It is the best possible combination: always above the frontier.` });
    if (obj) pasos.push({ t: `Portfolio with return ${pct(m0)}`, html: `${ventas ? 'With $A = 1^TΣ^{−1}1$, $B = 1^TΣ^{−1}μ$, $C = μ^TΣ^{−1}μ$ and $D = AC − B^2$: $w = λ·Σ^{−1}1 + γ·Σ^{−1}μ$ with $λ = (C − B·m)/D$ and $γ = (A·m − B)/D$.' : 'Minimize the variance with the return fixed at $m$ and $w_i ≥ 0$.'}<br>Weights: ${pesos(obj.w)}<br>Minimum risk for that return: $σ_p = ${e(obj.sg)}$ = <b>${pct(obj.sg)}</b>${m0 < mv.mu - 1e-12 ? '. It is below the minimum-variance portfolio: it is inefficient, there is another with a higher return and the same risk.' : '.'}` });
    if (mer) {
      const filasC = nombres.map((x, i) => `<tr><th>${esc(x)}</th><td>${e(beta[i])}</td><td>${pct(req[i])}</td><td>${pct(mu[i])}</td><td>${(Math.abs(alfa[i]) < 5e-5 ? '' : alfa[i] > 0 ? '+' : '−') + pct(Math.abs(alfa[i]))}</td></tr>`).join('');
      pasos.push({ t: 'CAPM: beta, required return and alpha', html: `Market portfolio: ${merTipo === 'dado' ? 'the weights you entered (normalized)' : 'the tangency portfolio (if everyone invests with Markowitz, the market is the tangency portfolio)'}, with $μ_M = ${e(mer.mu)}$ and $σ_M = ${e(mer.sg)}$.<br>$β_i = σ_{iM}/σ_M^2 = (Σw)_i/σ_M^2$, the required return is $μ_i^* = r_f + β_i·(μ_M − r_f)$ and $α_i = μ_i − μ_i^*$.<table class="tabla"><thead><tr><th>Assets</th><th>β</th><th>Required</th><th>Expected</th><th>α</th></tr></thead><tbody>${filasC}</tbody></table>${merTipo === 'tangente' && ventas ? 'With short selling, all assets lie on the SML (α = 0): that is the very condition of the tangency portfolio.' : 'α > 0: the asset yields more than its market risk requires (above the SML); α < 0, less.'}` });
    } else pasos.push({ t: 'CAPM', html: 'Without a tangency portfolio there is no market portfolio by default. Enter the market weights to calculate betas, required returns and alphas.' });

    return { extremo, arbitraje: !!M.arbitraje, n, nombres, mu, sg, rho, cov, rf, ventas, m0, grafico, mv, tg, obj, mer, merTipo, beta, req, alfa, frontera, pasos };
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const ejemplos = [
    { clave: 'dos', nombre: 'Two assets: stocks and bonds', sc: { activos: 'Stocks; 10; 20\nBonds; 6; 10', corr: '1 0,3\n0,3 1', rf: '2', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'tres', nombre: 'Three assets, no short selling', sc: { activos: 'Technology; 12; 25\nEnergy; 8; 15\nBonds; 5; 8', corr: '1 0,4 0,2\n0,4 1 0,3\n0,2 0,3 1', rf: '3', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'corto', nombre: 'Four assets with short selling', sc: { activos: 'A; 14; 30\nB; 10; 20\nC; 7; 12\nD; 4; 6', corr: '1 0,5 0,3 0,1\n0,5 1 0,4 0,2\n0,3 0,4 1 0,3\n0,1 0,2 0,3 1', rf: '2', ventas: 'si', objetivo: '10', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-menos-uno', nombre: 'Correlation −1: a risk-free portfolio', sc: { activos: 'Asset X; 12; 20\nAsset Y; 6; 10', corr: '1 -1\n-1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-uno', nombre: 'Correlation +1: no diversification', sc: { activos: 'Asset X; 12; 20\nAsset Y; 6; 10', corr: '1 1\n1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'negativa', nombre: 'Negative correlation: real diversification', sc: { activos: 'Gold; 5; 15\nStocks; 9; 18', corr: '1 -0,5\n-0,5 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'precios', nombre: 'From prices: three funds with 13 monthly closes', sc: { precios: 'Stocks Bonds Gold\n100 100 100\n103 100.4 99\n101 100.9 102\n106 101.1 104\n108 101.2 101\n105 101.8 103\n110 102.0 107\n113 102.3 105\n111 102.9 108\n115 103.0 112\n118 103.1 110\n116 103.8 113\n121 104.0 115', periodos: '12', tipoR: 'simple', activos: 'Stocks; 19.6648; 9.9536\nBonds; 3.931; 0.7436\nGold; 14.3733; 8.3079', corr: '1 -0,8408 -0,18\n-0,8408 1 0,3437\n-0,18 0,3437 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'capm', nombre: 'CAPM with market weights and the SML', sc: { activos: 'Alpha Inc; 11; 22\nBeta Inc; 8; 14\nGamma Inc; 6; 9', corr: '1 0,6 0,3\n0,6 1 0,4\n0,3 0,4 1', rf: '2,5', ventas: 'si', objetivo: '', mercado: '50 30 20', grafico: 'sml' } },
  ];

  const AZ = K.az, azar = AZ.desde(ejemplos, () => {
    const nom = ['Stocks', 'Bonds', 'Gold', 'Real estate'], mu = [AZ.toma([10, 12, 14]), AZ.toma([4, 5, 6]), AZ.toma([6, 7, 8])], sg = [AZ.toma([20, 25]), AZ.toma([6, 8, 10]), AZ.toma([12, 15])], n = AZ.toma([2, 3]);
    const R = Array.from({ length: n }, () => Array(n).fill('1')); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) R[i][j] = R[j][i] = AZ.t([0.2, 0.3, 0.4, -0.2, 0, 0.5][AZ.e(0, 5)]);
    return { activos: Array.from({ length: n }, (_, k) => `${nom[k]}; ${mu[k]}; ${sg[k]}`).join('\n'), corr: R.map((f) => f.join(' ')).join('\n'), rf: String(AZ.toma([1, 2, 3])), ventas: 'no', objetivo: String(Math.round((mu[0] + mu[1]) / 2)), mercado: '', grafico: 'frontera' };
  }, (sc) => sc.grafico === 'frontera' && !sc.mercado && sc.ventas === 'no' && !sc.activos.includes('-1'), (sc) => resolver(sc));
  const enunciado = (sc) => `You have ${sc.activos.split('\n').length} assets (name; expected return in %; volatility in %): ${sc.activos.split('\n').join(' · ')}, with the correlation matrix in the table and a risk-free rate of ${sc.rf} %. Without short selling, calculate the minimum-variance portfolio, the tangency portfolio, its Sharpe ratio and the minimum risk for a return of ${sc.objetivo} %.`;

  return { azar, enunciado, resolver, ejemplos, f, modelo, desdePrecios };
})();

