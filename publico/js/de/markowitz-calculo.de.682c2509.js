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
      if (tk.length < 3) throw new Error(`Anlagen, Zeile ${i + 1}: Schreibe „Name; Rendite %; Volatilität %“`);
      const mu = K.leeNum(tk[tk.length - 2]), sg = K.leeNum(tk[tk.length - 1]);
      if (!isFinite(mu) || !isFinite(sg)) throw new Error(`Anlagen, Zeile ${i + 1}: Rendite und Volatilität müssen Zahlen sein (in %)`);
      if (sg <= 0) throw new Error(`Anlagen, Zeile ${i + 1}: Die Volatilität muss größer als 0 sein`);
      out.push({ nombre: tk.slice(0, -2).join(' ').replace(/[$<>&]/g, '') || `Anlage ${out.length + 1}`, mu: mu / 100, sg: sg / 100 });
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
    if (!lin.length) throw new Error('Kurse: Füge eine Spalte je Anlage und eine Zeile je Datum ein, mit den Namen oben (optional)');
    let nombres = null, i0 = 0; const p0 = parte(lin[0]);
    if (p0.some((t) => !isFinite(K.leeNum(t)))) { nombres = p0.map((t) => t.replace(/[$<>&]/g, '')); i0 = 1; }
    const fl = lin.slice(i0).map((l, i) => { const v = parte(l).map(K.leeNum); if (v.some((x) => !isFinite(x))) throw new Error(`Kurse, Zeile ${i + 1}: „${l}“ sind keine Zahlen`); return v; });
    const m = fl.length ? fl[0].length : 0;
    if (m < 2) throw new Error('Kurse: Es braucht mindestens 2 Spalten (2 Anlagen)');
    if (m > 6) throw new Error('Kurse: höchstens 6 Anlagen (Spalten)');
    fl.forEach((r, i) => { if (r.length !== m) throw new Error(`Kurse, Zeile ${i + 1}: Sie hat ${r.length} Zahlen und die erste ${m}`); if (r.some((x) => !(x > 0))) throw new Error(`Kurse, Zeile ${i + 1}: Die Kurse müssen größer als 0 sein`); });
    if (nombres && nombres.length !== m) throw new Error(`Kurse: Die Namenszeile hat ${nombres.length} Wörter, und es gibt ${m} Spalten`);
    if (fl.length < 4) throw new Error(`Kurse: Füge mindestens 4 Kurszeilen ein (besser 30 oder mehr); es sind ${fl.length}`);
    if (!(k > 0)) throw new Error('Die Perioden pro Jahr müssen eine positive Zahl sein');
    const T = fl.length - 1, r = Array.from({ length: m }, (_, j) => Array.from({ length: T }, (_, t) => (tipo === 'log' ? Math.log(fl[t + 1][j] / fl[t][j]) : fl[t + 1][j] / fl[t][j] - 1)));
    const med = (v) => v.reduce((a, b) => a + b, 0) / v.length, mr = r.map(med);
    const cov = (a, b) => r[a].reduce((s, x, t) => s + (x - mr[a]) * (r[b][t] - mr[b]), 0) / (T - 1);
    const sd = r.map((_, j) => Math.sqrt(cov(j, j)));
    if (sd.some((x) => !(x > 0))) throw new Error('Kurse: Eine Spalte ändert nie ihren Wert, daher ist ihre Volatilität 0');
    const rho = r.map((_, a) => r.map((__, b) => (a === b ? 1 : Math.max(-1, Math.min(1, cov(a, b) / (sd[a] * sd[b]))))));
    const nom = nombres || Array.from({ length: m }, (_, j) => `Anlage ${j + 1}`), mu = mr.map((x) => x * k), sg = sd.map((x) => x * Math.sqrt(k));
    const c = (x, d = 4) => x.toFixed(d).replace('.', ',');
    return { nombres: nom, T, mu, sg, rho, mr, sd,
      activos: nom.map((q, j) => `${q}; ${c(100 * mu[j])}; ${c(100 * sg[j])}`).join('\n'), corr: rho.map((f) => f.map((x) => c(x)).join(' ')).join('\n') };
  }

  function resolver(sc) {
    if (!K.vacio(sc.precios)) desdePrecios(sc.precios, K.leeNum(sc.periodos || '12'), sc.tipoR === 'log' ? 'log' : 'simple');
    const act = activos(sc.activos), n = act.length;
    if (n < 2) throw new Error('Gib mindestens 2 Anlagen ein (eine pro Zeile)');
    if (n > 6) throw new Error('Höchstens 6 Anlagen');
    const nombres = act.map((a) => a.nombre), mu = act.map((a) => a.mu), sg = act.map((a) => a.sg);
    if (new Set(mu.map((x) => x.toFixed(12))).size === 1) throw new Error('Die Anlagen dürfen nicht alle dieselbe erwartete Rendite haben: Es gäbe keine Effizienzlinie');
    const rho = filas(sc.corr, n, 'Die Korrelationsmatrix');
    if (rho.length !== n) throw new Error(`Die Korrelationsmatrix muss ${n} Zeilen und ${n} Spalten haben (eine pro Anlage)`);
    for (let i = 0; i < n; i++) {
      if (Math.abs(rho[i][i] - 1) > 1e-9) throw new Error(`In der Korrelationsmatrix muss die Diagonale (Zeile ${i + 1}) 1 sein`);
      for (let j = 0; j < n; j++) {
        if (Math.abs(rho[i][j]) > 1 + 1e-9) throw new Error('Die Korrelationen müssen zwischen −1 und 1 liegen');
        if (Math.abs(rho[i][j] - rho[j][i]) > 1e-9) throw new Error(`Die Korrelationsmatrix muss symmetrisch sein (sieh dir die Positionen ${i + 1},${j + 1} und ${j + 1},${i + 1} an)`);
      }
    }
    const cov = rho.map((r, i) => r.map((x, j) => x * sg[i] * sg[j]));
    const extremo = n === 2 && Math.abs(Math.abs(rho[0][1]) - 1) < 1e-9, r12 = extremo ? Math.sign(rho[0][1]) : 0;
    if (!extremo && !definidaPositiva(cov)) throw new Error('Diese Korrelationsmatrix ist nicht gültig: Mit ihr hätte ein Portfolio die Varianz null oder negativ (zum Beispiel zwei Anlagen mit Korrelation 1)');
    const rf = lee(sc, 'rf', 'der risikolose Zins', { min: -50, max: 100 }) / 100;
    const ventas = sc.ventas === 'si';
    const objPct = lee(sc, 'objetivo', 'die Zielrendite', { min: -100, max: 1000, def: NaN });
    const m0 = isNaN(objPct) ? null : objPct / 100;
    const grafico = sc.grafico === 'sml' ? 'sml' : 'frontera';
    const M = extremo ? modeloDos(mu, sg, r12, rf, ventas) : modelo(mu, cov, rf, ventas), { mv, tg } = M;
    if (!mv) throw new Error('Das Minimum-Varianz-Portfolio konnte nicht berechnet werden');
    const maxMu = Math.max(...mu), minMu = Math.min(...mu);
    let obj = null;
    if (m0 !== null) {
      if (!ventas && (m0 < minMu - 1e-12 || m0 > maxMu + 1e-12)) throw new Error(`Ohne Leerverkäufe muss die Zielrendite zwischen ${pct(minMu)} und ${pct(maxMu)} liegen (die der am wenigsten und der der am meisten rentierenden Anlage)`);
      obj = M.objetivo(m0);
      if (!obj) throw new Error('Das Portfolio für diese Zielrendite konnte nicht berechnet werden');
    }

    let mer = null, merTipo = null;
    const txtM = String(sc.mercado ?? '').trim();
    if (txtM) {
      const w = lista(txtM, 'die Marktgewichte');
      if (w.length !== n) throw new Error(`Die Marktgewichte müssen ${n} sein (eines pro Anlage)`);
      const s = w.reduce((a, b) => a + b, 0);
      if (Math.abs(s) < 1e-12) throw new Error('Die Marktgewichte dürfen sich nicht zu 0 summieren');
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
    if (extremo) pasos.push({ t: `Sonderfall: Korrelation ${r12 > 0 ? '+1' : '−1'} bei zwei Anlagen`, html: `Mit $ρ = ${r12 > 0 ? '1' : '−1'}$ ist die Varianz des Portfolios ein vollkommenes Quadrat: $σ_p = |w·σ_1 ${r12 > 0 ? '+' : '−'} (1 − w)·σ_2|$ (mit $w$ als Gewicht der ersten Anlage). Alle Portfolios liegen auf einer Geraden und werden direkt gelöst, ohne die Kovarianzmatrix zu invertieren (die hier singulär ist).<br>${mv.sg < 1e-9 ? `Es gibt ein <b>risikoloses Portfolio</b>: Mit $w = ${e(mv.w[0])}$ ($σ_p = 0$) rentiert es ${pct(mv.mu)}.` : `Es gibt kein risikoloses Portfolio (die beiden Anlagen haben dieselbe Volatilität und Korrelation 1): Das geringste Risiko erreicht man mit der Anlage mit der höchsten Rendite unter denen mit dem kleinsten σ.`}${M.arbitraje ? ` Da dieses risikolose Portfolio ${mv.mu > rf ? 'mehr' : 'weniger'} rentiert als die risikolose Anlage (${pct(rf)}), gäbe es <b>Arbitrage</b> (risikoloser Gewinn, ${mv.mu > rf ? 'indem man zu $r_f$ leiht und in es investiert' : 'indem man es leerverkauft und zu $r_f$ anlegt'}); deshalb gibt es kein Tangentialportfolio.` : ''}` });
    const pesos = (w, S = nombres) => w.map((x, i) => `${esc(S[i])}: <b>${pct(x)}</b>`).join(' · ');
    const filaCov = (i, j) => `$σ_{${i + 1}${j + 1}} = ρ_{${i + 1}${j + 1}}·σ_${i + 1}·σ_${j + 1} = ${e(rho[i][j])}·${e(sg[i])}·${e(sg[j])} = ${e6(cov[i][j])}$`;
    pasos.push({ t: 'Kovarianzmatrix', html: `Mit den Volatilitäten σ und den Korrelationen ρ ist die Kovarianz zwischen zwei Anlagen $σ_{ij} = ρ_{ij}·σ_i·σ_j$ (und die Diagonale ist die Varianz $σ_i^2$).<br>${filaCov(0, 1)}${n > 2 ? `<br>${filaCov(0, 2)}` : ''}<table class="tabla"><thead><tr><th>Vermögen</th>${nombres.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${cov.map((r, i) => `<tr><th>${esc(nombres[i])}</th>${r.map((x) => `<td>${e6(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>Rendite und Varianz eines Portfolios mit den Gewichten $w$ sind $μ_p = w^T·μ$ und $σ_p^2 = w^T·Σ·w$.` });
    const sin = ventas ? '' : ' Ohne Leerverkäufe wird jede mögliche Gruppe von Anlagen ausprobiert und die beste mit allen positiven Gewichten behalten; die übrigen Anlagen bleiben bei 0.';
    pasos.push({ t: 'Minimum-Varianz-Portfolio', html: `${ventas ? '$w = {Σ^{−1}·1}/{1^T·Σ^{−1}·1}$.' : 'Minimiere $σ_p^2$ mit $Σw_i = 1$ und $w_i ≥ 0$.'}${sin}<br>Gewichte: ${pesos(mv.w)}<br>$μ_{min} = ${e(mv.mu)}$ = <b>${pct(mv.mu)}</b> und $σ_{min} = ${e(mv.sg)}$ = <b>${pct(mv.sg)}</b>. Keine Kombination dieser Anlagen hat weniger Risiko.` });
    if (tg) pasos.push({ t: 'Tangentialportfolio', html: `Es ist das mit der höchsten Sharpe-Ratio $S = (μ_p − r_f)/σ_p$ bei $r_f$ = ${pct(rf)}: ${ventas ? '$w ∝ Σ^{−1}·(μ − r_f·1)$, normiert, sodass es sich zu 1 summiert.' : 'dasselbe Kriterium, mit $w_i ≥ 0$.'}<br>Gewichte: ${pesos(tg.w)}<br>$μ_T = ${e(tg.mu)}$ = <b>${pct(tg.mu)}</b>, $σ_T = ${e(tg.sg)}$ = <b>${pct(tg.sg)}</b> y $S = {${e(tg.mu)} − ${e(rf)}}/${e(tg.sg)} = ${e(tg.sharpe)}$.` });
    else if (M.arbitraje) pasos.push({ t: 'Tangentialportfolio', html: 'Es existiert nicht: Bei Korrelation ±1 und einem risikolosen Portfolio, das nicht dasselbe rentiert wie die risikolose Anlage, gibt es Arbitrage, und die Sharpe-Ratio wäre unendlich.' });
    else if (extremo && ventas) pasos.push({ t: 'Tangentialportfolio', html: 'Es ist nicht definiert: Mit Leerverkäufen und Korrelation ±1 haben alle Portfolios dieselbe Sharpe-Ratio oder wachsen unbegrenzt. Probiere es ohne Leerverkäufe.' });
    else pasos.push({ t: 'Tangentialportfolio', html: `Es existiert nicht: ${ventas ? `der risikolose Zins ${pct(rf)} ist nicht kleiner als die Rendite des Minimum-Varianz-Portfolios (${pct(mv.mu)})` : `keine Anlage rentiert mehr als der risikolose Zins ${pct(rf)}`}, also ist die Anlage in die risikolose Anlage besser als jedes Risikoportfolio.` });
    if (tg) pasos.push({ t: 'Kapitalmarktlinie', html: `Die Kombination der risikolosen Anlage mit dem Tangentialportfolio ergibt die Gerade $μ_p = r_f + S·σ_p = ${e(rf)} + ${e(tg.sharpe)}·σ_p$. Mit $α$ im Tangentialportfolio und $1 − α$ in der risikolosen Anlage beträgt das Risiko $α·σ_T$ (bei α > 1 wird mit geliehenem Geld zu $r_f$ investiert). Es ist die bestmögliche Kombination: immer oberhalb der Effizienzlinie.` });
    if (obj) pasos.push({ t: `Portfolio mit Rendite ${pct(m0)}`, html: `${ventas ? 'Mit $A = 1^TΣ^{−1}1$, $B = 1^TΣ^{−1}μ$, $C = μ^TΣ^{−1}μ$ und $D = AC − B^2$: $w = λ·Σ^{−1}1 + γ·Σ^{−1}μ$ mit $λ = (C − B·m)/D$ und $γ = (A·m − B)/D$.' : 'Minimiere die Varianz bei festgelegter Rendite $m$ und $w_i ≥ 0$.'}<br>Gewichte: ${pesos(obj.w)}<br>Minimales Risiko für diese Rendite: $σ_p = ${e(obj.sg)}$ = <b>${pct(obj.sg)}</b>${m0 < mv.mu - 1e-12 ? '. Es liegt unter dem Minimum-Varianz-Portfolio: Es ist ineffizient, es gibt ein anderes mit höherer Rendite und demselben Risiko.' : '.'}` });
    if (mer) {
      const filasC = nombres.map((x, i) => `<tr><th>${esc(x)}</th><td>${e(beta[i])}</td><td>${pct(req[i])}</td><td>${pct(mu[i])}</td><td>${(Math.abs(alfa[i]) < 5e-5 ? '' : alfa[i] > 0 ? '+' : '−') + pct(Math.abs(alfa[i]))}</td></tr>`).join('');
      pasos.push({ t: 'CAPM: Beta, geforderte Rendite und Alpha', html: `Marktportfolio: ${merTipo === 'dado' ? 'die von dir eingegebenen Gewichte (normiert)' : 'das Tangentialportfolio (wenn alle nach Markowitz investieren, ist der Markt das Tangentialportfolio)'}, mit $μ_M = ${e(mer.mu)}$ und $σ_M = ${e(mer.sg)}$.<br>$β_i = σ_{iM}/σ_M^2 = (Σw)_i/σ_M^2$, die geforderte Rendite ist $μ_i^* = r_f + β_i·(μ_M − r_f)$ und $α_i = μ_i − μ_i^*$.<table class="tabla"><thead><tr><th>Vermögen</th><th>β</th><th>Gefordert</th><th>Erwartet</th><th>α</th></tr></thead><tbody>${filasC}</tbody></table>${merTipo === 'tangente' && ventas ? 'Mit Leerverkäufen liegen alle Anlagen auf der SML (α = 0): Das ist die Bedingung des Tangentialportfolios selbst.' : 'α > 0: Die Anlage rentiert mehr, als ihr Marktrisiko verlangt (oberhalb der SML); α < 0, weniger.'}` });
    } else pasos.push({ t: 'CAPM', html: 'Ohne Tangentialportfolio gibt es standardmäßig kein Marktportfolio. Gib die Marktgewichte ein, um Betas, geforderte Renditen und Alphas zu berechnen.' });

    return { extremo, arbitraje: !!M.arbitraje, n, nombres, mu, sg, rho, cov, rf, ventas, m0, grafico, mv, tg, obj, mer, merTipo, beta, req, alfa, frontera, pasos };
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const ejemplos = [
    { clave: 'dos', nombre: 'Zwei Anlagen: Aktien und Anleihen', sc: { activos: 'Aktien; 10; 20\nAnleihen; 6; 10', corr: '1 0,3\n0,3 1', rf: '2', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'tres', nombre: 'Drei Anlagen, ohne Leerverkäufe', sc: { activos: 'Technologie; 12; 25\nEnergie; 8; 15\nAnleihen; 5; 8', corr: '1 0,4 0,2\n0,4 1 0,3\n0,2 0,3 1', rf: '3', ventas: 'no', objetivo: '8', mercado: '', grafico: 'frontera' } },
    { clave: 'corto', nombre: 'Vier Anlagen mit Leerverkäufen', sc: { activos: 'A; 14; 30\nB; 10; 20\nC; 7; 12\nD; 4; 6', corr: '1 0,5 0,3 0,1\n0,5 1 0,4 0,2\n0,3 0,4 1 0,3\n0,1 0,2 0,3 1', rf: '2', ventas: 'si', objetivo: '10', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-menos-uno', nombre: 'Korrelation −1: ein risikoloses Portfolio', sc: { activos: 'Anlage X; 12; 20\nAnlage Y; 6; 10', corr: '1 -1\n-1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'rho-uno', nombre: 'Korrelation +1: keine Diversifikation', sc: { activos: 'Anlage X; 12; 20\nAnlage Y; 6; 10', corr: '1 1\n1 1', rf: '2', ventas: 'no', objetivo: '9', mercado: '', grafico: 'frontera' } },
    { clave: 'negativa', nombre: 'Negative Korrelation: echte Diversifikation', sc: { activos: 'Gold; 5; 15\nBörse; 9; 18', corr: '1 -0,5\n-0,5 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'precios', nombre: 'Aus Kursen: drei Fonds mit 13 Monatsschlusskursen', sc: { precios: 'Aktien Anleihen Gold\n100 100 100\n103 100,4 99\n101 100,9 102\n106 101,1 104\n108 101,2 101\n105 101,8 103\n110 102,0 107\n113 102,3 105\n111 102,9 108\n115 103,0 112\n118 103,1 110\n116 103,8 113\n121 104,0 115', periodos: '12', tipoR: 'simple', activos: 'Aktien; 19,6648; 9,9536\nAnleihen; 3,931; 0,7436\nGold; 14,3733; 8,3079', corr: '1 -0,8408 -0,18\n-0,8408 1 0,3437\n-0,18 0,3437 1', rf: '1', ventas: 'no', objetivo: '', mercado: '', grafico: 'frontera' } },
    { clave: 'capm', nombre: 'CAPM mit Marktgewichten und die SML', sc: { activos: 'Alfa AG; 11; 22\nBeta AG; 8; 14\nGamma AG; 6; 9', corr: '1 0,6 0,3\n0,6 1 0,4\n0,3 0,4 1', rf: '2,5', ventas: 'si', objetivo: '', mercado: '50 30 20', grafico: 'sml' } },
  ];

  const AZ = K.az, azar = AZ.desde(ejemplos, () => {
    const nom = ['Aktien', 'Anleihen', 'Gold', 'Immobilien'], mu = [AZ.toma([10, 12, 14]), AZ.toma([4, 5, 6]), AZ.toma([6, 7, 8])], sg = [AZ.toma([20, 25]), AZ.toma([6, 8, 10]), AZ.toma([12, 15])], n = AZ.toma([2, 3]);
    const R = Array.from({ length: n }, () => Array(n).fill('1')); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) R[i][j] = R[j][i] = AZ.t([0.2, 0.3, 0.4, -0.2, 0, 0.5][AZ.e(0, 5)]);
    return { activos: Array.from({ length: n }, (_, k) => `${nom[k]}; ${mu[k]}; ${sg[k]}`).join('\n'), corr: R.map((f) => f.join(' ')).join('\n'), rf: String(AZ.toma([1, 2, 3])), ventas: 'no', objetivo: String(Math.round((mu[0] + mu[1]) / 2)), mercado: '', grafico: 'frontera' };
  }, (sc) => sc.grafico === 'frontera' && !sc.mercado && sc.ventas === 'no' && !sc.activos.includes('-1'), (sc) => resolver(sc));
  const enunciado = (sc) => `Du hast ${sc.activos.split('\n').length} Anlagen (Name; erwartete Rendite in %; Volatilität in %): ${sc.activos.split('\n').join(' · ')}, mit der Korrelationsmatrix der Tabelle und einem risikolosen Zins von ${sc.rf} %. Berechne ohne Leerverkäufe das Minimum-Varianz-Portfolio, das Tangentialportfolio, seine Sharpe-Ratio und das minimale Risiko für eine Rendite von ${sc.objetivo} %.`;

  return { azar, enunciado, resolver, ejemplos, f, modelo, desdePrecios };
})();

