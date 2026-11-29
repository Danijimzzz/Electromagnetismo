/* ===== Preguntas frecuentes de Estadística (para seo.js y diseno.js; ver ../preguntas.js) ===== */
module.exports = {
  distribuciones: [
    ['¿Cómo se calcula una probabilidad en la distribución normal?', 'Se tipifica, z = (x − μ)/σ, y se busca el área hasta z. Con μ = 100 y σ = 15, P(X < 130) corresponde a z = 2, que da 0,9772.'],
    ['¿Cómo se calculan las probabilidades binomial y de Poisson?', 'Binomial: P(k) = C(n, k)·pᵏ(1 − p)ⁿ⁻ᵏ, con media np. Con n = 10 y p = 0,5, P(3) = 120/1024 ≈ 0,117. Poisson: P(k) = e⁻λ·λᵏ/k!; con λ = 2, P(0) = e⁻² ≈ 0,135.'],
  ],
  regresion: [
    ['¿Cómo se calcula la recta de regresión?', 'y = a + bx, con b = Sₓᵧ/Sₓₓ y a = ȳ − b·x̄. Con los puntos (1, 2), (2, 4), (3, 5), (4, 4), (5, 5): x̄ = 3, ȳ = 4, Sₓᵧ = 6, Sₓₓ = 10, luego b = 0,6 y a = 2,2.'],
    ['¿Cómo se interpreta el coeficiente de correlación?', 'r = Sₓᵧ/√(SₓₓSᵧᵧ) va de −1 a 1, y R² = r² es la parte de la variabilidad de y explicada por la recta. En el ejemplo anterior, r = 6/√60 ≈ 0,77 y R² = 0,6. Spearman usa los rangos en lugar de los valores.'],
  ],
  intervalos: [
    ['¿Cómo se calcula el intervalo de confianza de una media?', 'Con σ conocida: x̄ ± z·σ/√n; con σ desconocida, x̄ ± t·s/√n. Con x̄ = 50, s = 10, n = 25 y 95 % (t₂₄ = 2,064): 50 ± 4,13, es decir, (45,87; 54,13).'],
    ['¿Y el de una proporción?', 'p̂ ± z·√(p̂(1 − p̂)/n). Si 120 de 400 personas responden que sí, p̂ = 0,3 y, al 95 %, el intervalo es 0,3 ± 1,96 · 0,0229 = (0,255; 0,345).'],
  ],
  errores: [
    ['¿Cómo se propaga el error en una magnitud calculada?', 'σ_f = √(Σ(∂f/∂xᵢ · σᵢ)²). Para f = x·y con x = 10 ± 0,1 e y = 5 ± 0,1, los errores relativos se suman en cuadratura: √(0,01² + 0,02²) ≈ 2,2 %, así que f = 50 ± 1,1.'],
    ['¿Cómo se redondea una medida con su incertidumbre?', 'La incertidumbre se da con una o dos cifras significativas y el valor se redondea hasta la misma cifra decimal. Para sumas y restas, σ = √(σ₁² + σ₂²).'],
  ],
  contrastes: [
    ['¿Cómo se hace un contraste de hipótesis?', 'Se plantean H₀ y H₁, se calcula el estadístico, se compara con la región crítica (o el p-valor con α) y se decide. Para una media con σ conocida, z = (x̄ − μ₀)/(σ/√n): con x̄ = 52, μ₀ = 50, σ = 10 y n = 100, z = 2 > 1,96, luego se rechaza H₀ al 5 % (p ≈ 0,046).'],
    ['¿Qué es el p-valor y qué errores se pueden cometer?', 'Es la probabilidad de obtener un resultado igual o más extremo si H₀ es cierta; se rechaza H₀ si p < α. El error de tipo I (α) es rechazar una H₀ cierta; el de tipo II (β), no rechazar una H₀ falsa.'],
  ],
  descriptiva: [
    ['¿Cómo se calculan la media, la mediana y la desviación típica?', 'Con los datos 2, 3, 3, 5, 7: media 4, mediana 3 y moda 3. La varianza muestral es s² = Σ(x − x̄)²/(n − 1) = 16/4 = 4, luego s = 2.'],
    ['¿Cómo se detectan datos atípicos?', 'Con los cuartiles: IQR = Q₃ − Q₁, y son atípicos los valores fuera de [Q₁ − 1,5·IQR, Q₃ + 1,5·IQR], que son también los extremos de los bigotes del diagrama de caja.'],
  ],
  probabilidad: [
    ['¿Cómo se aplica el teorema de Bayes?', 'P(A|B) = P(B|A)·P(A)/P(B). Si una enfermedad afecta al 1 %, el test detecta el 99 % de los enfermos y da falsos positivos al 5 %: P(enfermo | +) = 0,0099/(0,0099 + 0,0495) ≈ 16,7 %.'],
    ['¿Cuándo se usan permutaciones, variaciones y combinaciones?', 'Permutaciones, n!, si se ordenan todos; variaciones, n!/(n − k)!, si importa el orden al elegir k; combinaciones, C(n, k) = n!/(k!(n − k)!), si no importa. Hay C(5, 2) = 10 formas de elegir 2 de 5 elementos.'],
  ],
  'chi2-bondad': [
    ['¿Cómo se hace un contraste χ² de bondad de ajuste?', 'χ² = Σ(O − E)²/E, con k − 1 − (parámetros estimados) grados de libertad. Un dado lanzado 60 veces da 8, 10, 12, 9, 11 y 10; con E = 10 en cada cara, χ² = 1,0 con 5 grados de libertad, por debajo del valor crítico 11,07, y no se rechaza que sea equilibrado.'],
    ['¿Y el de independencia en una tabla de contingencia?', 'La frecuencia esperada de cada casilla es E = (total de fila · total de columna)/total, y los grados de libertad son (filas − 1)(columnas − 1). Una tabla 2×2 tiene 1 grado de libertad y su valor crítico al 5 % es 3,84.'],
  ],
  anova: [
    ['¿Cómo se hace un ANOVA de un factor?', 'Se compara la variabilidad entre grupos con la de dentro: F = CMₑ/CM_d, con CMₑ = SCₑ/(k − 1) y CM_d = SC_d/(N − k). Con los grupos 20 21 23 19 22, 24 26 25 27 23 y 29 28 31 27 30: medias 21, 25 y 29, SCₑ = 160, SC_d = 30, F = 80/2,5 = 32 con 2 y 12 g. l., que supera F₂,₁₂;0,95 = 3,885, luego se rechaza H₀.'],
    ['¿Qué hacer si el ANOVA sale significativo?', 'Solo dice que alguna media difiere. Para saber cuáles se comparan las parejas con una t usando CM_d y se corrige el p-valor por el número de comparaciones (Bonferroni). El tamaño del efecto es η² = SCₑ/SC_T, en el ejemplo anterior 160/190 ≈ 0,84.'],
  ],
  'regresion-multiple': [
    ['¿Cómo se calculan los coeficientes de una regresión lineal múltiple?', 'Por mínimos cuadrados, resolviendo las ecuaciones normales (XᵀX)β = Xᵀy, es decir, β̂ = (XᵀX)⁻¹Xᵀy. Cada coeficiente es el cambio medio de Y al subir una unidad esa variable manteniendo constantes las demás.'],
    ['¿Qué diferencia hay entre R² y R² ajustado?', 'R² = 1 − SC_R/SC_T nunca baja al añadir variables; R² ajustado = 1 − (1 − R²)(n − 1)/(n − p − 1) penaliza las que no aportan. La F global contrasta que todos los coeficientes (salvo la constante) valgan 0 a la vez.'],
    ['¿Cómo se usa una columna de texto, como la zona, en una regresión múltiple?', 'Se convierte en variables ficticias 0/1: una por cada categoría menos la primera, que es la referencia. Con las zonas norte, sur y este (norte de referencia) salen «zona=sur» y «zona=este», y el coeficiente de cada una es la diferencia media de Y con respecto al norte, con las demás variables constantes. Si estuvieran las tres, sus columnas sumarían 1 y habría multicolinealidad perfecta.'],
    ['¿Qué dicen el apalancamiento, el residuo estudentizado y la distancia de Cook?', 'El apalancamiento h mide lo rara que es una observación en las X (suman p + 1; se mira si h > 2(p + 1)/n), el residuo estudentizado r = e/(s√(1 − h)) marca atípicos si |r| > 2 y la distancia de Cook D = r²h/((1 − h)(p + 1)) dice cuánto cambiaría el modelo sin esa fila (sospechosa si D > 4/n). Con el ejemplo de ventas, la primera observación tiene h = 0,4231, r = 2,2209 y D = 1,206: manda mucho sobre el plano ajustado.'],
  ],
  'no-parametricos': [
    ['¿Cómo se calcula la U de Mann-Whitney?', 'Se ordenan juntos todos los datos, se suman los rangos de cada muestra y U₁ = R₁ − n₁(n₁ + 1)/2, con U₁ + U₂ = n₁n₂. Con 14 17 16 19 22 y 10 12 15 11 13 9: R₁ = 44, U₁ = 44 − 15 = 29 y U₂ = 1, con p exacto bilateral = 4/462 ≈ 0,0087.'],
    ['¿Cuándo usar Wilcoxon en lugar de la t de Student?', 'Cuando los datos apareados (o la muestra) no son normales o hay atípicos: el test usa los rangos de |d| con su signo, W⁺ y W⁻, y no necesita normalidad. Con n pequeño y sin empates el p-valor es exacto; si no, se usa la aproximación normal.'],
  ],
};
