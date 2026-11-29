#!/usr/bin/env python3
"""Valores de referencia para Economía (Fase 16, ECO.EC-6).
Solo usa la biblioteca estándar de Python (math), con otro algoritmo que el de las herramientas: la TIR y la TIR de
un bono por bisección en vez de Newton, las anualidades con las fórmulas cerradas de numpy-financial (pmt, pv, fv,
irr: se reproducen aquí a mano porque no está instalado), Black-Scholes con math.erf y la duración y la convexidad
como sumas término a término. Escribe economia.json, que lee pruebas/referencias-economia.js.
    python3 pruebas/referencias/economia.py
Convenciones que usan las herramientas: el tipo del ahorro y de las rentas es efectivo anual; en Black-Scholes, vega y
rho van por cada 1 % y theta por día (365)."""
import json, math, os, sys

N = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
n_ = lambda x: math.exp(-x * x / 2) / math.sqrt(2 * math.pi)
casos = []
def caso(tool, sc, esperado, tol=1e-9): casos.append({'tool': tool, 'sc': sc, 'esperado': esperado, 'tol': tol})

# --- interés compuesto y simple ---
for c0, i, t, m in [(10000, 3, 5, 1), (10000, 3, 5, 12), (2500, 4.5, 8, 4), (800, 1.25, 3, 2)]:
    cn = c0 * (1 + i / 100 / m) ** (m * t)
    caso('interes', {'modo': 'final', 'regimen': 'compuesto', 'c0': str(c0), 'i': str(i), 't': str(t), 'm': str(m)}, {'cn': cn, 'I': cn - c0, 'tae': (1 + i / 100 / m) ** m - 1})
for c0, i, t in [(10000, 3, 5), (4000, 6.5, 2.5)]:
    caso('interes', {'modo': 'final', 'regimen': 'simple', 'c0': str(c0), 'i': str(i), 't': str(t), 'm': '1'}, {'cn': c0 * (1 + i / 100 * t), 'I': c0 * i / 100 * t})

# --- préstamos: francés (pmt de numpy-financial), lineal y americano ---
for c, i, anos, m in [(150000, 3, 25, 12), (30000, 7.5, 5, 12), (200000, 1.9, 30, 12)]:
    r, k = i / 100 / m, anos * m
    cuota = c * r / (1 - (1 + r) ** -k)
    caso('prestamos', {'sistema': 'frances', 'c': str(c), 'i': str(i), 'anos': str(anos), 'm': str(m), 'comision': ''}, {'cuota': cuota, 'total': cuota * k, 'intereses': cuota * k - c})
    caso('prestamos', {'sistema': 'lineal', 'c': str(c), 'i': str(i), 'anos': str(anos), 'm': str(m), 'comision': ''}, {'intereses': c * r * (k + 1) / 2, 'total': c + c * r * (k + 1) / 2, 'primera_cuota': c / k + c * r})
    caso('prestamos', {'sistema': 'americano', 'c': str(c), 'i': str(i), 'anos': str(anos), 'm': str(m), 'comision': ''}, {'intereses': c * r * k, 'total': c + c * r * k})

# --- VAN y TIR (irr de numpy-financial por bisección) ---
def npv(r, fl): return sum(f / (1 + r) ** t for t, f in enumerate(fl))
def irr(fl):
    lo, hi = -0.99, 10.0
    for _ in range(300):
        mid = (lo + hi) / 2
        if npv(lo, fl) * npv(mid, fl) <= 0: hi = mid
        else: lo = mid
    return (lo + hi) / 2
for a, fl, k in [(10000, [3000, 4000, 5000, 2000], 8), (50000, [12000, 15000, 18000, 20000, 22000], 6), (1200, [100, 300, 500, 700], 10)]:
    flujos = [-a] + fl
    pb = next((t + (-sum(flujos[:t + 1]) / flujos[t + 1]) for t in range(len(fl)) if sum(flujos[:t + 2]) >= 0), None)
    caso('van-tir', {'a': str(a), 'flujos': ' '.join(map(str, fl)), 'k': str(k)}, {'van': npv(k / 100, flujos), 'tir': irr(flujos), 'pb': pb}, 1e-8)

# --- rentas temporales (pv y fv de numpy-financial) ---
for c, n, i, pago in [(1000, 10, 5, 'pos'), (1000, 10, 5, 'pre'), (350, 24, 2.5, 'pos'), (1800, 6, 9, 'pre')]:
    r = i / 100
    va = c * (1 - (1 + r) ** -n) / r * ((1 + r) if pago == 'pre' else 1)
    caso('rentas', {'modo': 'va', 'pago': pago, 'duracion': 'temporal', 'c': str(c), 'n': str(n), 'i': str(i), 'm': '1', 'd': '0'}, {'va': va, 'vf': va * (1 + r) ** n})

# --- bonos con cupón anual: precio, duración de Macaulay, modificada y convexidad (sumas término a término) ---
for nom, cup, anos, y in [(1000, 5, 3, 4), (1000, 3, 10, 5.5), (500, 8, 7, 8), (1000, 0, 5, 6)]:
    cf = [nom * cup / 100] * (anos - 1) + [nom * cup / 100 + nom]
    yy = y / 100
    P = sum(c / (1 + yy) ** (t + 1) for t, c in enumerate(cf))
    D = sum((t + 1) * c / (1 + yy) ** (t + 1) for t, c in enumerate(cf)) / P
    C = sum((t + 1) * (t + 2) * c / (1 + yy) ** (t + 3) for t, c in enumerate(cf)) / P
    caso('bonos', {'modo': 'tir', 'nominal': str(nom), 'cupon': str(cup), 'm': '1', 'anos': str(anos), 'y': str(y), 'precio': '', 'shock': '1'}, {'P': P, 'durM': D, 'durMod': D / (1 + yy), 'conv': C})
# la TIR de un bono, a partir de su precio (irr por bisección)
for nom, cup, anos, precio in [(1000, 5, 3, 980), (1000, 4, 8, 1040)]:
    cf = [-precio] + [nom * cup / 100] * (anos - 1) + [nom * cup / 100 + nom]
    caso('bonos', {'modo': 'precio', 'nominal': str(nom), 'cupon': str(cup), 'm': '1', 'anos': str(anos), 'y': '', 'precio': str(precio), 'shock': '1'}, {'y': irr(cf)}, 1e-8)

# --- Black-Scholes-Merton con math.erf ---
for S, K, T, r, s, q in [(100, 100, 1, 5, 20, 0), (50, 55, 0.5, 3, 35, 0), (120, 100, 2, 1.5, 25, 2), (80, 90, 0.25, 4, 40, 1)]:
    rr, ss, qq = r / 100, s / 100, q / 100
    d1 = (math.log(S / K) + (rr - qq + ss * ss / 2) * T) / (ss * math.sqrt(T)); d2 = d1 - ss * math.sqrt(T)
    eq, er = math.exp(-qq * T), math.exp(-rr * T)
    call = S * eq * N(d1) - K * er * N(d2); put = K * er * N(-d2) - S * eq * N(-d1)
    tc = (-S * eq * n_(d1) * ss / (2 * math.sqrt(T)) - rr * K * er * N(d2) + qq * S * eq * N(d1)) / 365
    tp = (-S * eq * n_(d1) * ss / (2 * math.sqrt(T)) + rr * K * er * N(-d2) - qq * S * eq * N(-d1)) / 365
    caso('black-scholes', {'S': str(S), 'K': str(K), 'T': str(T), 'r': str(r), 'sigma': str(s), 'q': str(q), 'tipo': 'call'},
         {'call': call, 'put': put, 'deltaC': eq * N(d1), 'deltaP': -eq * N(-d1), 'gamma': eq * n_(d1) / (S * ss * math.sqrt(T)), 'vega': S * eq * n_(d1) * math.sqrt(T) / 100,
          'thetaC': tc, 'thetaP': tp, 'rhoC': K * T * er * N(d2) / 100, 'rhoP': -K * T * er * N(-d2) / 100})

# --- ahorro: capital final con aportaciones mensuales (tipo efectivo anual, como en la herramienta) ---
for c0, a, r, n in [(1000, 100, 5, 20), (0, 800, 4, 30), (20000, 300, 3, 20)]:
    im = (1 + r / 100) ** (1 / 12) - 1; k = 12 * n
    final = c0 * (1 + im) ** k + a * ((1 + im) ** k - 1) / im
    caso('ahorro', {'modo': 'final', 'c0': str(c0), 'a': str(a), 'm': '12', 'r': str(r), 'pi': '2', 'n': str(n), 'indexa': 'no'}, {'final': final, 'aportado': c0 + a * k})

# --- amortización del inmovilizado: lineal y por suma de dígitos ---
for v0, vr, n in [(50000, 5000, 5), (12000, 0, 4), (80000, 8000, 8)]:
    base = v0 - vr
    caso('amortizacion-inmovilizado', {'metodo': 'lineal', 'v0': str(v0), 'vr': str(vr), 'n': str(n)}, {'cuotas': [base / n] * n})
    sd = n * (n + 1) / 2
    caso('amortizacion-inmovilizado', {'metodo': 'digitos', 'v0': str(v0), 'vr': str(vr), 'n': str(n)}, {'cuotas': [base * (n - k) / sd for k in range(n)]})

salida = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'economia.json')
json.dump({'versiones': {'python': sys.version.split()[0]}, 'casos': casos}, open(salida, 'w'), indent=1, ensure_ascii=False)
print(len(casos), 'casos escritos en', salida)
