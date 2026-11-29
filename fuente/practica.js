/* =====================================================================
   Modo práctica común a todas las herramientas. «Otro ejercicio» parte de
   un ejemplo al azar y cambia sus datos numéricos (con la misma forma de
   número: enteros pequeños, ángulos, probabilidades…), tapa los resultados
   y el desarrollo, y pide al alumno los resultados principales, con un
   hueco por cada número de lo que la herramienta escribiría. «Comprobar»
   los corrige (1 % o la última cifra mostrada) y «Ver la solución» destapa
   el desarrollo. Al salir se vuelve a los datos que había antes.
   Lee de la página lo que ya calcula cada app: no repite ninguna física.
   Ejercicios inventados (F18): cada ejercicio sale de una semilla y un nivel
   (fácil, medio, difícil) y se identifica con un código tipo «M-4F7K2»: el
   mismo código da siempre el mismo ejercicio. Mientras se inventa, Math.random
   es un generador con esa semilla (así lo siguen cumpliendo los azar() de cada
   herramienta sin tocarlos) y Practica.nivel dice el nivel que los azar()
   nuevos pueden leer para elegir datos más redondos o más largos.
   ===================================================================== */
const Practica = (() => {
  // generador con semilla (mulberry32) y niveles; Practica.nivel lo lee quien invente datos
  const NIVELES = { F: 'facil', M: 'medio', D: 'dificil' };
  const rngDe = (sem) => { let a = sem >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const codigoDe = (nivel, sem) => `${nivel[0].toUpperCase()}-${(sem >>> 0).toString(36).toUpperCase()}`;
  const leeCodigo = (c) => { const m = /^\s*([FMD])\s*-?\s*([0-9A-Z]{1,7})\s*$/i.exec(String(c)); return m ? { nivel: NIVELES[m[1].toUpperCase()], sem: parseInt(m[2], 36) >>> 0 } : null; };
  let nivelAhora = 'medio';
  // ejecuta f con Math.random sustituido por el generador de la semilla
  const conSemilla = (sem, f) => { const orig = Math.random, r = rngDe(sem); Math.random = r; try { return f(r); } finally { Math.random = orig; } };
  const azar = (a, b) => a + Math.random() * (b - a), entero = (a, b) => Math.floor(azar(a, b + 1));
  const toma = (xs) => xs[Math.floor(Math.random() * xs.length)];
  const visible = (e) => !!e && !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) && !e.closest('[hidden]');
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // lo que cambia de una herramienta a otra; lo demás sale de la estructura común de las páginas
  const CONF = {
    // calorimetría: una mezcla, un problema al revés, un calentador o una dilatación
    calorimetria: { datos: null, items: '#te, #resumen-d > div', genera: () => window.CalorApp?.azar(), enunciado: () => window.CalorApp?.enunciado() },
    // disoluciones: lo que se pide depende de la pestaña abierta (solo cuentan los que se ven)
    disoluciones: { items: '#valores > .valor:not(.dato), #valores-prep > .valor, #valores-col > .valor, #res-dil, #res-mez' },
    // simulador de circuitos: un circuito de continua al azar; se pregunta la tensión de cada nudo
    simulador: { datos: null, tapa: '#modos, #panel > .tabla-scroll, #panel > h3, #panel > .nota', items: '#resumen > div.num', genera: () => window.SimuladorApp?.azar(), enunciado: () => window.SimuladorApp?.enunciado() },
    matrices: { items: '#res' },
    // solo sistemas compatibles determinados: la solución paramétrica no se pregunta por huecos
    // complejos: una operación al azar con números pequeños (los datos son textos como 3 − 2i)
    // taylor: una función y un punto de los de clase; se preguntan los coeficientes, la aproximación y el error
    taylor: { datos: null, items: '#resumen > div.num', genera: () => window.TaylorApp?.azar(), enunciado: () => window.TaylorApp?.enunciado() },
    // fourier: una función de las de clase; se preguntan a₀ y los primeros coeficientes
    fourier: { datos: null, items: '#resumen > div.num', genera: () => window.FourierApp?.azar(), enunciado: () => window.FourierApp?.enunciado() },
    // edos: una ecuación de las de clase (Euler, segundo orden o sistema lineal); se preguntan los valores numéricos
    edos: { datos: null, items: '#resumen > div.num', genera: () => window.EDOsApp?.azar(), enunciado: () => window.EDOsApp?.enunciado() },
    // cinetica: un ejercicio de los de clase (ley integrada, datos, velocidades iniciales o Arrhenius)
    cinetica: { datos: null, items: '#resumen > div.num', genera: () => window.CineticaApp?.azar(), enunciado: () => window.CineticaApp?.enunciado() },
    // campos: gradiente, divergencia y rotacional, trabajo o Green con números enteros; se preguntan los valores decimales
    // solubilidad: Kps, solubilidad, ion común o mezcla de dos disoluciones con una sal de tabla
    solubilidad: { datos: null, items: '#resumen > div.num', genera: () => window.SolubilidadApp?.azar(), enunciado: () => window.SolubilidadApp?.enunciado() },
    equilibrio: { datos: null, items: '#resumen > div.num', genera: () => window.EquilibrioApp?.azar(), enunciado: () => window.EquilibrioApp?.enunciado() },
    // integrales-multiples: una integral doble o triple de las de clase (cartesianas, polares, cilíndricas o esféricas); se pregunta la integral, el área o volumen y el valor medio
    'integrales-multiples': { datos: null, items: '#resumen > div.num', genera: () => window.IntegralesMultiplesApp?.azar(), enunciado: () => window.IntegralesMultiplesApp?.enunciado() },
    // series y lagrange: una serie con suma o un extremo condicionado con puntos racionales
    series: { datos: null, items: '#resumen > div.num', genera: () => window.SeriesApp?.azar(), enunciado: () => window.SeriesApp?.enunciado() },
    lagrange: { datos: null, items: '#resumen > div.num', genera: () => window.LagrangeApp?.azar(), enunciado: () => window.LagrangeApp?.enunciado() },
    campos: { datos: null, items: '#resumen > div.num', genera: () => window.CamposApp?.azar(), enunciado: () => window.CamposApp?.enunciado() },
    // imagenes: una carga frente a un plano, una esfera (a tierra, aislada o a un potencial) o dentro de una cavidad
    imagenes: { datos: null, items: '#resumen > div', genera: () => window.ImagenesApp?.azar(), enunciado: () => window.ImagenesApp?.enunciado() },
    // fuerza: una carga, unos vectores, un selector, un ciclotrón o unos hilos con números de clase
    fuerza: { datos: null, items: '#res > div', genera: () => window.FuerzaApp?.azar(), enunciado: () => window.FuerzaApp?.enunciado() },
    // intervalos: una media, una proporción, una varianza, dos medias o un tamaño de muestra
    intervalos: { datos: null, items: '#res > div', genera: () => window.IntervalosApp?.azar(), enunciado: () => window.IntervalosApp?.enunciado() },
    // laplace-numerica: una caja con los bordes a potenciales de clase (y a veces un electrodo central); se pregunta el potencial en la sonda, el campo y el potencial en el centro
    'laplace-numerica': { datos: null, items: '#resumen > div.num', genera: () => window.LaplaceNumericaApp?.azar(), enunciado: () => window.LaplaceNumericaApp?.enunciado() },
    // ondasem: una onda plana, una intensidad o un medio con pérdidas
    // guias-onda: una guía rectangular con un modo TE o TM; se preguntan fc, λc, β, λg, vf, vg y Z (o la atenuación)
    'guias-onda': { datos: null, items: '#resumen > div.num', genera: () => window.GuiasOndaApp?.azar(), enunciado: () => window.GuiasOndaApp?.enunciado() },
    // líneas de transmisión: una carga y una línea al azar; se preguntan Γ, ROE, RL, λ, Zin y la posición del primer máximo
    // cavidades: una cavidad rectangular, cilíndrica o esférica con uno de sus modos más bajos; se preguntan f0, λ, δ, Qc, Q y Δf
    cavidades: { datos: null, items: '#resumen > div.num', genera: () => window.CavidadesApp?.azar(), enunciado: () => window.CavidadesApp?.enunciado() },
    'lineas-transmision': { datos: null, items: '#resumen > div.num', genera: () => window.LineasTransmisionApp?.azar(), enunciado: () => window.LineasTransmisionApp?.enunciado() },
    'ondas-em': { datos: null, items: '#res > div', genera: () => window.OndasEMApp?.azar(), enunciado: () => window.OndasEMApp?.enunciado() },
    // maxwell: una ecuación al azar (Gauss, Gauss para B, Faraday, Ampère–Maxwell u onda)
    maxwell: { datos: null, items: '#res > div', genera: () => window.MaxwellApp?.azar(), enunciado: () => window.MaxwellApp?.enunciado() },
    // fresnel: una incidencia oblicua entre dos medios con índices de clase
    fresnel: { datos: null, items: '#res > div', genera: () => window.FresnelApp?.azar(), enunciado: () => window.FresnelApp?.enunciado() },
    // trabajo y energía: una rampa con muelle, un rizo, un péndulo, una montaña rusa o una fuerza variable
    'trabajo-y-energia': { datos: null, items: '#resumen > div', genera: () => window.EnergiaApp?.azar(), enunciado: () => window.EnergiaApp?.enunciado() },
    // tiro parabólico: un tiro, un blanco, una frenada, un encuentro o un giro (cuentan los resultados de la pestaña abierta)
    'tiro-parabolico': { datos: null, items: '#resumen > div, #resumen-r > div, #resumen-c > div, #resumen-p > div', genera: () => window.TiroApp?.azar(), enunciado: () => window.TiroApp?.enunciado() },
    // sólido rígido: un momento de inercia, una rodadura, una polea, una patinadora, un choque, un péndulo o una escalera
    'solido-rigido': { datos: null, items: '#res > div', genera: () => window.SolidoApp?.azar(), enunciado: () => window.SolidoApp?.enunciado() },
    // ondas: una cuerda, un tubo, un Doppler, un nivel sonoro, unas pulsaciones, una potencia o una reflexión
    ondas: { datos: null, items: '#res > div', genera: () => window.OndasApp?.azar(), enunciado: () => window.OndasApp?.enunciado() },
    // doppler: una fuente en línea o en ángulo, una que pasa, un eco, un cono de Mach o una luz que se corre al rojo
    doppler: { datos: null, items: '#resumen > div', genera: () => window.DopplerApp?.azar(), enunciado: () => window.DopplerApp?.enunciado() },
    // ciclos: un Carnot, un Otto, un Diesel, un Brayton, un Stirling, un ciclo propio o una máquina
    ciclos: { datos: null, items: '#resumen > div', genera: () => window.CiclosApp?.azar(), enunciado: () => window.CiclosApp?.enunciado() },
    // fluidos: una presión, un tubo en U, una prensa, un empuje, una tubería, un chorro, una viscosidad, un medidor, una presa o un capilar
    // gases: un estado, una transformación, una mezcla, un gas real o una velocidad molecular
    gases: { datos: null, items: '#res > div', genera: () => window.GasesApp?.azar(), enunciado: () => window.GasesApp?.enunciado() },
    fluidos: { datos: null, items: '#resumen > div', genera: () => window.FluidosApp?.azar(), enunciado: () => window.FluidosApp?.enunciado() },
    // dinamica: un bloque en un plano, dos bloques, Atwood, una curva, un péndulo cónico o un muelle
    dinamica: { datos: null, items: '#res > div', genera: () => window.DinamicaApp?.azar(), enunciado: () => window.DinamicaApp?.enunciado() },
    // antena dipolo: un dipolo al azar; se pregunta λ, Rrad, Prad, D y el campo
    antena: { datos: null, items: '#resumen > div', genera: () => window.AntenaApp?.azar(), enunciado: () => window.AntenaApp?.enunciado() },
    // choques: elástico, inelástico o pegados, en 1D o 2D
    choques: { datos: null, items: '#resumen > div', genera: () => window.ChoquesApp?.azar(), enunciado: () => window.ChoquesApp?.enunciado() },
    // gravitación: una fuerza, un satélite, una velocidad de escape, una órbita por su periodo o una elipse de Kepler
    gravitacion: { datos: null, items: '#resumen > div', genera: () => window.GravitacionApp?.azar(), enunciado: () => window.GravitacionApp?.enunciado() },
    // interferencia: Young, una rendija, una red o una lámina delgada
    interferencia: { datos: null, items: '#res > div', genera: () => window.InterferenciaApp?.azar(), enunciado: () => window.InterferenciaApp?.enunciado() },
    // laplace: una transformada, una inversa por fracciones simples o una EDO; se preguntan los valores numéricos
    laplace: { datos: null, items: '#resumen > div.num', genera: () => window.LaplaceApp?.azar(), enunciado: () => window.LaplaceApp?.enunciado() },
    // control: Routh, lugar de las raíces o Nyquist de una ganancia de lazo; se preguntan cambios de signo, K crítica, asíntotas, rupturas y márgenes
    control: { datos: null, items: '#resumen > div.num', genera: () => window.ControlApp?.azar(), enunciado: () => window.ControlApp?.enunciado() },
    // convolución: dos señales de clase o un filtro RC; se preguntan el máximo, su instante, el área o la respuesta al escalón
    convolucion: { datos: null, items: '#resumen > div.num', genera: () => window.ConvolucionApp?.azar(), enunciado: () => window.ConvolucionApp?.enunciado() },
    // superficies: una función de dos variables y un punto; se preguntan f, fₓ, f_y, |∇f| y la derivada direccional
    superficies: { datos: null, items: '#resumen > div.num', genera: () => window.SuperficiesApp?.azar(), enunciado: () => window.SuperficiesApp?.enunciado() },
    // derivadas: una derivada en un punto o una integral definida de las de clase
    derivadas: { datos: null, items: '#resumen > div.num', genera: () => window.DerivadasApp?.azar(), enunciado: () => window.DerivadasApp?.enunciado() },
    complejos: { datos: null, genera: () => window.ComplejosApp?.azar(), enunciado: () => window.ComplejosApp?.enunciado() },
    sistemas: { items: '#res', valido: () => !/[λμ]|incompatible|no tiene/i.test(document.querySelector('#res')?.textContent + document.querySelector('#tipo')?.textContent) },
    // distribuciones: un ejercicio con enunciado (normal, binomial, Poisson, valores críticos…)
    estadistica: { datos: null, items: '#res', genera: () => window.EstadisticaApp?.azar(), enunciado: () => window.EstadisticaApp?.enunciado() },
    // regresión: una tabla de datos al azar alrededor de una recta (están en un textarea, no en campos numéricos)
    regresion: { datos: null, genera: () => window.RegresionApp?.azar(), enunciado: () => 'Con los datos de la tabla, calcula la recta de regresión de Y sobre X, la de X sobre Y, el coeficiente de correlación, las medias, la covarianza y la estimación de y que se pide.' },
    // resistencias: unos colores al azar (no hay números que cambiar en los datos)
    resistencias: { datos: null, genera: () => window.ResistenciasApp?.azar(), enunciado: () => `¿Cuánto vale una resistencia con las bandas <b>${esc(window.ResistenciasApp?.colores() || '')}</b>? Escribe el valor y el margen en el que puede estar en las mismas unidades.` },
    magnetostatica: { items: '[data-res]', tapa: '[data-res], [data-steps], .cvwrap', datos: '#fuentes',
      // el enunciado del ejemplo ya no vale con los datos nuevos
      despues: () => pon(document.querySelector('#enunciado'), 'Ejercicio de práctica: calcula el campo magnético en los puntos de las preguntas con las fuentes de la izquierda.'),
      antes: () => { const m = document.querySelector('#modo'); if (m && m.value !== 'si') { m.value = 'si'; m.dispatchEvent(new Event('change', { bubbles: true })); } } },
    // masa-molar: según la pestaña, una masa molar, una estequiometría con su limitante o una fórmula empírica
    'masa-molar': {
      items: '#res-masa .grande, #resumen-este > div, #resumen-emp > div', quitar: '', datos: null,
      tapa: '#res-masa, #conv-card, #tabla-este td.n, #tabla-este td.m, #tabla-este td.s, #resumen-este, #este .pasos, #resumen-emp, #emp .pasos',
      genera: () => window.MasaApp?.azar(), enunciado: () => window.MasaApp?.enunciado(),
      get textos() { return document.querySelector('#tab-emp')?.getAttribute('aria-selected') === 'true' ? [{ et: 'Fórmula empírica', sel: '#resumen-emp .formula' }] : []; },
    },
    // graficador: un polinomio o una racional sencilla para estudiar
    graficador: { datos: null, genera: () => window.GraficadorApp?.azar(), enunciado: () => window.GraficadorApp?.enunciado() },
    // errores: un péndulo, una ley de Ohm o una densidad con medidas al azar
    errores: { datos: null, genera: () => window.ErroresApp?.azar(), enunciado: () => window.ErroresApp?.enunciado() },
    // contrastes: una media o una proporción con enunciado
    contrastes: { datos: null, genera: () => window.ContrastesApp?.azar(), enunciado: () => window.ContrastesApp?.enunciado() },
    // chi2-bondad: un dado o una tabla 2 × 3 con enunciado
    'chi2-bondad': { datos: null, genera: () => window.Chi2BondadApp?.azar(), enunciado: () => window.Chi2BondadApp?.enunciado() },
    // probabilidad: un problema de probabilidad total y Bayes con tres máquinas
    probabilidad: { datos: null, items: '#resumen > div.pr', genera: () => window.ProbabilidadApp?.azar(), enunciado: () => window.ProbabilidadApp?.enunciado() },
    // oferta-demanda: un mercado con equilibrio entero
    // puertas-logicas: una tabla de verdad de 3 variables; se piden los minitérminos
    'puertas-logicas': { datos: null, items: '#resumen > div.pr', genera: () => window.PuertasLogicasApp?.azar(), enunciado: () => window.PuertasLogicasApp?.enunciado() },
    // unidades: un valor con su conversión (solo el resultado, no el factor)
    unidades: { datos: null, items: '#resumen > div.pr', genera: () => window.UnidadesApp?.azar(), enunciado: () => window.UnidadesApp?.enunciado() },
    'sistemas-numericos': { datos: null, items: '#resumen > div.pr', genera: () => window.SistemasNumericosApp?.azar(), enunciado: () => window.SistemasNumericosApp?.enunciado() },
    'oferta-demanda': { datos: null, genera: () => window.OfertaDemandaApp?.azar(), enunciado: () => window.OfertaDemandaApp?.enunciado() },
    // excedentes: un impuesto en un mercado con equilibrio entero
    excedentes: { datos: null, genera: () => window.ExcedentesApp?.azar(), enunciado: () => window.ExcedentesApp?.enunciado() },
    // descriptiva: unas notas al azar (los datos están en un textarea)
    descriptiva: { datos: null, genera: () => window.DescriptivaApp?.azar(), enunciado: () => window.DescriptivaApp?.enunciado() },
    // anova: tres grupos al azar
    'anova': { datos: null, genera: () => window.AnovaApp?.azar(), enunciado: () => window.AnovaApp?.enunciado() },
    // no-parametricos: dos muestras o pares al azar
    'no-parametricos': { datos: null, genera: () => window.NoParametricosApp?.azar(), enunciado: () => window.NoParametricosApp?.enunciado() },
    // regresion-multiple: un plano con ruido
    'regresion-multiple': { datos: null, genera: () => window.RegresionMultipleApp?.azar(), enunciado: () => window.RegresionMultipleApp?.enunciado() },
    // regresión económica: una función de consumo al azar (los datos están en un textarea)
    'regresion-economia': { datos: null, genera: () => window.RegresionEconomiaApp?.azar(), enunciado: () => window.RegresionEconomiaApp?.enunciado() },
    // Economía (ECO.EC-1): cada herramienta genera su ejercicio con azar() y lo enuncia con enunciado() (en su calculo.js)
    elasticidades: { datos: null, genera: () => window.ElasticidadesApp?.azar(), enunciado: () => window.ElasticidadesApp?.enunciado() },
    costes: { datos: null, genera: () => window.CostesApp?.azar(), enunciado: () => window.CostesApp?.enunciado() },
    beneficio: { datos: null, genera: () => window.BeneficioApp?.azar(), enunciado: () => window.BeneficioApp?.enunciado() },
    'pib-ipc': { datos: null, genera: () => window.PibIpcApp?.azar(), enunciado: () => window.PibIpcApp?.enunciado() },
    multiplicador: { datos: null, genera: () => window.MultiplicadorApp?.azar(), enunciado: () => window.MultiplicadorApp?.enunciado() },
    'is-lm': { datos: null, genera: () => window.IsLmApp?.azar(), enunciado: () => window.IsLmApp?.enunciado() },
    'phillips-okun': { datos: null, genera: () => window.PhillipsOkunApp?.azar(), enunciado: () => window.PhillipsOkunApp?.enunciado() },
    'tipos-cambio': { datos: null, genera: () => window.TiposCambioApp?.azar(), enunciado: () => window.TiposCambioApp?.enunciado() },
    interes: { datos: null, genera: () => window.InteresApp?.azar(), enunciado: () => window.InteresApp?.enunciado() },
    prestamos: { datos: null, genera: () => window.PrestamosApp?.azar(), enunciado: () => window.PrestamosApp?.enunciado() },
    'van-tir': { datos: null, genera: () => window.VanTirApp?.azar(), enunciado: () => window.VanTirApp?.enunciado() },
    rentas: { datos: null, genera: () => window.RentasApp?.azar(), enunciado: () => window.RentasApp?.enunciado() },
    ahorro: { datos: null, genera: () => window.AhorroApp?.azar(), enunciado: () => window.AhorroApp?.enunciado() },
    'punto-muerto': { datos: null, genera: () => window.PuntoMuertoApp?.azar(), enunciado: () => window.PuntoMuertoApp?.enunciado() },
    'amortizacion-inmovilizado': { datos: null, genera: () => window.AmortizacionApp?.azar(), enunciado: () => window.AmortizacionApp?.enunciado() },
    'numeros-indice': { datos: null, genera: () => window.NumerosIndiceApp?.azar(), enunciado: () => window.NumerosIndiceApp?.enunciado() },
    'lorenz-gini': { datos: null, genera: () => window.LorenzGiniApp?.azar(), enunciado: () => window.LorenzGiniApp?.enunciado() },
    solow: { datos: null, genera: () => window.SolowApp?.azar(), enunciado: () => window.SolowApp?.enunciado() },
    bonos: { datos: null, genera: () => window.BonosApp?.azar(), enunciado: () => window.BonosApp?.enunciado() },
    'black-scholes': { datos: null, genera: () => window.BlackScholesApp?.azar(), enunciado: () => window.BlackScholesApp?.enunciado() },
    markowitz: { datos: null, genera: () => window.MarkowitzApp?.azar(), enunciado: () => window.MarkowitzApp?.enunciado() },
    // ratios: un balance al azar que cuadre (si se cambian los datos sueltos, el activo y el pasivo no coinciden)
    ratios: { datos: null, genera: () => window.RatiosApp?.azar(), enunciado: () => window.RatiosApp?.enunciado() },
    balance: { datos: null, genera: () => window.BalanceApp?.azar(), enunciado: () => window.BalanceApp?.enunciado() },
    // ajustador: una reacción de los ejemplos; se preguntan los coeficientes
    ajustador: { datos: null, items: '#coefs > div', genera: () => window.AjustadorApp?.azar(), enunciado: () => window.AjustadorApp?.enunciado() },
    // formulacion: un compuesto habitual, de fórmula a nombre o de nombre a fórmula; las respuestas válidas están en #ac0, #ac1…
    formulacion: {
      datos: null, items: null, genera: () => window.FormulacionApp?.azar(), enunciado: () => window.FormulacionApp?.enunciado(),
      textos: [{ et: 'Tu respuesta', sel: '#ac0', otros: Array.from({ length: 59 }, (_, i) => `#ac${i + 1}`), ph: 'Escribe el nombre o la fórmula' }],
    },
    // redox: una reacción de los ejemplos; se preguntan los coeficientes
    redox: { datos: null, items: '#coefs > div', genera: () => window.RedoxApp?.azar(), enunciado: () => window.RedoxApp?.enunciado() },
    // vsepr: una molécula neutra de los ejemplos; se preguntan dominios, pares libres, geometría, hibridación y polaridad
    vsepr: {
      datos: null, items: '#resumen > div.num', genera: () => window.VseprApp?.azar(), enunciado: () => window.VseprApp?.enunciado(),
      textos: [{ et: 'Geometría molecular', sel: '#r-geo', ph: 'tetraédrica…' }, { et: 'Hibridación', sel: '#r-hib', ph: 'sp3…' }, { et: 'Polaridad', sel: '#r-pol', ph: 'polar o apolar' }],
    },
    // organica: una molécula de los ejemplos; se pregunta su nombre IUPAC, los centros quirales y los estereoisómeros
    organica: {
      datos: null, items: null, genera: () => window.OrganicaApp?.azar(), enunciado: () => window.OrganicaApp?.enunciado(),
      textos: [{ et: 'Nombre IUPAC', sel: '#titulo-mol', ph: 'butan-2-ol…' }],
      numeros: [{ et: 'Centros quirales', sel: '#r-nc' }, { et: 'Estereoisómeros', sel: '#r-ne' }],
    },
    'configuracion-electronica': {
      items: null, tapa: '#res', datos: null,
      genera: () => { window.ConfigApp?.pestana('el'); pon(document.querySelector('#entrada'), String(entero(1, 56))); },
      enunciado: () => { const g = (s) => document.querySelector(s)?.textContent.trim() || ''; return `Escribe la configuración electrónica del <b>${esc(g('#nombre').toLowerCase())}</b> (${esc(g('#sim'))}, Z = ${esc(g('#z'))}) en orden de llenado y cuántos electrones desapareados tiene.`; },
      textos: [{ et: 'Configuración electrónica', sel: '#llenado', otros: ['#abreviada', '#capas-txt'] }],
      numeros: [{ et: 'Electrones desapareados', sel: '#desap' }],
    },
  };

  function pon(el, v) {
    if (!el) return;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const lee = (s) => { const t = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-'); return /^-?\d+(,\d+)?$/.test(t) || /^-?\d*\.\d+$/.test(t) ? parseFloat(t.replace(',', '.')) : null; };
  const escribe = (x, como) => (como.includes(',') || !Number.isInteger(x) ? String(x).replace('.', ',') : String(x));
  const redondea = (x, cifras) => { if (x === 0) return 0; const e = Math.floor(Math.log10(Math.abs(x))) - cifras + 1; return Math.round(x / 10 ** e) * 10 ** e; };
  const limpio = (x) => parseFloat(x.toPrecision(12));

  // un dato numérico nuevo, del mismo tipo que el que había
  function otroValor(v, etiqueta, texto) {
    if (v === 0) return 0;
    const ang = /°|ángulo|grados|α|θ|φ/i.test(etiqueta), s = Math.sign(v), a = Math.abs(v);
    if (Number.isInteger(v) && !texto.includes(',') && a <= 12) return s * entero(Math.max(1, Math.round(a * 0.5)), Math.round(a * 1.5) + 1);
    if (ang && a > 0 && a < 90) return s * Math.round(azar(Math.max(5, a * 0.6), Math.min(85, a * 1.4)));
    if (a > 0 && a < 1) return limpio(s * Math.min(0.98, Math.max(0.02, redondea(a * azar(0.6, 1.5), 2))));
    const dec = (texto.split(',')[1] || '').length, cifras = Math.max(2, String(Math.round(a * 10 ** dec)).replace(/^0+/, '').length);
    return limpio(s * redondea(a * azar(0.6, 1.5), nivelAhora === 'facil' ? 2 : Math.min(3, cifras)));
  }
  const etiquetaDe = (inp) => [inp.getAttribute('aria-label'), inp.id && document.querySelector(`label[for="${inp.id}"]`)?.textContent, inp.closest('label')?.textContent, inp.closest('.row, .fila')?.textContent].filter(Boolean).join(' ');

  // los números de un resultado: la plantilla con un hueco por número y su valor (los de sub/sup, fórmulas y notas no cuentan)
  // (también el número de la parte imaginaria, j31, y el decimal con punto de magnetostática)
  const RE = /(?:(?<![\p{L}\d,.])|(?<=(?:^|[^\p{L}\d])j))([−-]?\d+(?:[.,]\d+)?(?:\/\d+)?)(\s*[·×]\s*10)?/gu;
  const conEtiqueta = (el) => el.matches('div') && el.firstElementChild?.tagName === 'SPAN' && !el.firstElementChild.className && el.firstChild === el.firstElementChild;
  function numeros(el, quitar = 'small, .nota') {
    const c = el.cloneNode(true);
    if (conEtiqueta(c)) c.firstElementChild.remove();
    if (quitar) for (const x of c.querySelectorAll(quitar)) x.remove();
    // las fracciones de matrices y sistemas (numerador y denominador apilados) pasan a a/b
    for (const fr of c.querySelectorAll('.fr')) if (fr.children.length === 2) fr.replaceWith(`${fr.children[0].textContent.trim()}/${fr.children[1].textContent.trim()}`);
    c.normalize();
    const vals = [], tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), nodos = [];
    while (tw.nextNode()) if (!tw.currentNode.parentElement.closest('sub, sup, math, .formula')) nodos.push(tw.currentNode);
    for (const n of nodos) {
      const t = n.nodeValue, frag = document.createDocumentFragment();
      let i = 0, m;
      RE.lastIndex = 0;
      while ((m = RE.exec(t))) {
        let texto = m[1], v = texto.includes('/') ? texto.replace('−', '-').split('/').map((x) => parseFloat(x.replace(',', '.'))).reduce((a, b) => a / b) : parseFloat(texto.replace('−', '-').replace(',', '.')), exp = 0, fin = m.index + m[0].length;
        // la unidad que sigue al número (F17.6): el texto de después y, si lo hay, el exponente en <sup> (m/s<sup>2</sup>)
        let resto = t.slice(fin), pegado = n.nextSibling;
        if (m[2]) {
          const sup = n.nextSibling;
          if (fin === t.length && sup && sup.nodeName === 'SUP' && /^[−-]?\d+$/.test(sup.textContent.trim())) { exp = parseInt(sup.textContent.trim().replace('−', '-'), 10); v *= 10 ** exp; resto = sup.nextSibling?.nodeType === 3 ? sup.nextSibling.nodeValue : ''; pegado = sup.nextSibling?.nextSibling; sup.remove(); } else { fin = m.index + m[1].length; resto = t.slice(fin); }
        }
        if (!Number.isFinite(v)) continue;
        frag.append(t.slice(i, m.index));
        const h = document.createElement('span'); h.dataset.hueco = String(vals.length); frag.append(h);
        const mu = /^\s?([A-Za-zµμΩ°%‰][A-Za-zµμΩ°%‰·/*^()⁻⁰¹²³⁴⁵⁶⁷⁸⁹]*)/.exec(resto);
        let u = mu ? mu[1].replace(/\)$/, (c) => (mu[1].includes('(') ? c : '')) : '';
        if (mu && mu[0].length === resto.length && pegado && pegado.nodeName === 'SUP' && /^[−-]?\d+$/.test(pegado.textContent.trim())) u += pegado.textContent.trim();
        vals.push({ t: texto + (exp ? `·10^${exp}` : ''), v, dec: (texto.split('/')[0].split(/[.,]/)[1] || '').length, exp, frac: texto.includes('/'), u });
        i = fin;
      }
      if (vals.length && i) { frag.append(t.slice(i)); n.replaceWith(frag); }
    }
    return { plantilla: c.innerHTML, vals };
  }
  // lo que escribe el alumno: 12,5 · 1.2e-3 · 1,2·10^-3 · −3/4
  function leeAlumno(s) {
    let t = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/,/g, '.');
    if (!t) return null;
    t = t.replace(/(?:·|\*|x|×)10\^?\(?(-?\d+)\)?$/i, 'e$1');
    if (/^-?\d*\.?\d+(e-?\d+)?\/-?\d*\.?\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return b ? a / b : null; }
    return /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? Number(t) : null;
  }
  const tolerancia = (x) => (x.frac ? 1e-9 + 0.005 * Math.abs(x.v) : Math.max(0.01 * Math.abs(x.v), 0.5 * 10 ** (x.exp - x.dec) * 1.0001));
  const normaConf = (s) => String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/\^/g, '').replace(/\s+/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const CSS = `
.prac-btn { display: inline-flex; align-items: center; gap: 6px; font: 600 13.5px var(--f-ui, system-ui); color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: 999px; padding: 5px 12px; cursor: pointer; white-space: nowrap }
.prac-btn:hover { border-color: var(--accent); color: var(--accent) }
.prac-btn[aria-pressed=true] { background: var(--accent); border-color: var(--accent); color: var(--panel) }
.prac-tapa { filter: blur(9px); opacity: .45; pointer-events: none; user-select: none; transition: filter .2s }
.prac { background: var(--panel); border: 1px solid var(--accent); border-radius: 10px; padding: 14px; margin-bottom: 14px; box-shadow: inset 4px 0 0 var(--accent) }
.prac h2 { font: 600 15px var(--f-ui, system-ui); margin: 0 0 6px; color: var(--accent) }
.prac > p { margin: 0 0 10px; color: var(--muted) }
.prac .enun { color: var(--ink) }
.prac-q { display: grid; gap: 8px; margin: 0 0 12px }
.prac-q > div { display: grid; grid-template-columns: minmax(120px, max-content) minmax(0, 1fr); gap: 4px 12px; align-items: baseline }
.prac-q .et { color: var(--muted); font-size: 13px }
.prac-q .val { line-height: 2.1 }
@media (max-width: 560px) { .prac-q > div { grid-template-columns: minmax(0, 1fr) } }
.prac-in { font: 13.5px var(--f-mono, ui-monospace, monospace); color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px; width: 7.5em; margin: 0 2px }
.prac-in.ancha { width: min(100%, 22em) }
.prac-in.bien { border-color: #1d8a5b; box-shadow: 0 0 0 1px #1d8a5b } .prac-in.mal { border-color: #c0392b; box-shadow: 0 0 0 1px #c0392b }
.prac-sol { font: 12.5px var(--f-mono, ui-monospace, monospace); color: var(--accent); margin-left: 2px }
.prac-acc { display: flex; flex-wrap: wrap; gap: 8px }
.prac-acc button, .comp-fila button { font: 500 13px var(--f-ui, system-ui); border: 1px solid var(--line); background: var(--panel); color: var(--ink); border-radius: 6px; padding: 6px 12px; cursor: pointer }
.prac-acc button.si, .comp-fila button.si { background: var(--accent); border-color: var(--accent); color: var(--panel) }
.prac-cod { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin: 10px 0 0; font-size: 13px; color: var(--muted) }
.prac-cod select { font: 13px var(--f-ui, system-ui); color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px }
.prac-codigo { font: 13.5px var(--f-mono, ui-monospace, monospace); color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px; width: 6.5em; text-transform: uppercase }
.prac-codigo.mal { border-color: #c0392b }
.comp-fila { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 8px }
.comp-fila label { color: var(--muted); font-size: 13px; display: inline-flex; align-items: center; gap: 6px }
.comp-in { width: min(100%, 20em) }
.comp-tapa { margin: 0 0 4px }
@media (max-width: 560px) { .comp-btn .largo { display: none } }
.prac-nota { margin: 10px 0 0; font-weight: 600 } .prac-nota.bien { color: #1d8a5b } .prac-nota.mal { color: #c0392b }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .prac-nota.bien { color: #4cc48e } :root:not([data-theme="light"]) .prac-nota.mal { color: #ef6a5a } }
:root[data-theme="dark"] .prac-nota.bien { color: #4cc48e } :root[data-theme="dark"] .prac-nota.mal { color: #ef6a5a }
`;

  function monta(herramienta, clave) {
    const cab = document.querySelector('header.top');
    if (!cab || herramienta === 'tabla-periodica' || document.querySelector('.prac-btn')) return null;
    const conf = CONF[herramienta] || {};
    const K_ANTES = `simu-practica:${herramienta}`;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'prac-btn'; btn.setAttribute('aria-pressed', 'false'); btn.title = 'Ejercicios con datos al azar: escribe tus resultados y compruébalos antes de ver el desarrollo';
    btn.innerHTML = '<span aria-hidden="true">✎</span> Modo práctica';
    // a la derecha de la miga (diseno.js); en páginas sin miga, en la cabecera
    const der = document.querySelector('.miga-der'), tras = cab.querySelector('.bib-btn') || cab.querySelector('.a-inicio');
    if (der) der.append(btn); else (tras ? tras.after(btn) : cab.prepend(btn));

    let activo = false, card = null, preguntas = [], tapados = [], resuelto = false;
    const layout = () => [...document.querySelectorAll('.layout')].find(visible);
    const datos = () => (conf.datos === null ? null : conf.datos ? document.querySelector(conf.datos) : layout()?.firstElementChild);
    const hayError = () => [...document.querySelectorAll('.error, #errores')].some((e) => visible(e) && e.textContent.trim());
    function zonaTapa() {
      if (conf.tapa) return [...document.querySelectorAll(conf.tapa)].filter((e) => !e.closest('.prac'));
      const l = layout(); return l ? [...l.children].slice(1).flatMap((col) => [...col.children]).filter((e) => !e.classList.contains('prac')) : [];
    }
    function items() {
      if (!conf.items && conf.items !== undefined) return [];
      const sel = conf.items || '#res > div, #resumen > div';
      return [...document.querySelectorAll(sel)].filter((e) => !e.closest('.prac') && (visible(e) || e.closest('.prac-tapa')));
    }
    function ejemplo() {
      const d = datos(); if (!d) return;
      // el desplegable de ejemplos está oculto cuando la barra «Mis ejercicios» los lista (body.bib-ejemplos)
      const usable = (x) => visible(x) || (document.body.classList.contains('bib-ejemplos') && /^ejemplo/.test(x.id) && !x.closest('[hidden]'));
      const s = [...d.querySelectorAll('select')].find((x) => usable(x) && x.options.length > 2 && /ejemplo/i.test(x.id + ' ' + x.options[0].textContent));
      if (s) { s.selectedIndex = entero(1, s.options.length - 1); s.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function cambiaDatos() {
      const d = datos(); if (!d) return;
      for (const inp of [...d.querySelectorAll('input')].filter((x) => visible(x) && (!x.type || x.type === 'text' || x.type === 'number' || x.type === 'search') && !x.classList.contains('nom'))) {
        const v = lee(inp.value); if (v === null) continue;
        pon(inp, escribe(otroValor(v, etiquetaDe(inp), inp.value), inp.value));
      }
    }
    // escoge qué resultados se preguntan: todos si son pocos; si no, el primero y tres al azar
    function arma() {
      const its = items().map((el) => ({ el, et: conEtiqueta(el) ? el.firstElementChild.textContent.trim() : '', n: numeros(el, conf.quitar) })).filter((x) => x.n.vals.length && x.n.vals.length <= 9);
      let elegidos = its.length <= 4 ? its : [its[0], ...its.slice(1).sort(() => Math.random() - 0.5).slice(0, 3)].sort((a, b) => its.indexOf(a) - its.indexOf(b));
      let huecos = 0; elegidos = elegidos.filter((x) => (huecos += x.n.vals.length) <= 10 || x === elegidos[0]);
      const q = elegidos.map((x) => ({ tipo: 'num', idx: its.indexOf(x), et: x.et, plantilla: x.n.plantilla, vals: x.n.vals, el: x.el }));
      for (const t of conf.textos || []) q.push({ tipo: 'texto', et: t.et, sel: t.sel, otros: t.otros || [], ph: t.ph });
      for (const t of conf.numeros || []) { const el = document.querySelector(t.sel), n = el && numeros(el); if (n && n.vals.length) q.push({ tipo: 'num', et: t.et, sel: t.sel, plantilla: '', vals: n.vals.slice(0, 1) }); }
      return q;
    }
    // nivel y semilla del ejercicio de ahora (se guardan para recordar el último nivel)
    let nivel = 'medio', semilla = 0;
    try { const g = localStorage.getItem('simu-practica-nivel'); if (['facil', 'medio', 'dificil'].includes(g)) nivel = g; } catch (e) { /* sin almacenamiento */ }
    function nuevo(sem) {
      resuelto = false; nivelAhora = nivel;
      semilla = sem === undefined ? Math.floor(Math.random() * 36 ** 5) + 1 : sem;
      let q = [];
      conSemilla(semilla, () => {
        for (let intento = 0; intento < 15 && !q.length; intento++) {
          conf.antes?.();
          if (conf.genera) conf.genera(); else { ejemplo(); cambiaDatos(); }
          conf.despues?.();
          if (!hayError() && (!conf.valido || conf.valido())) q = arma();
        }
        if (!q.length) { conf.genera ? conf.genera() : ejemplo(); q = arma(); }
      });
      preguntas = q; pinta();
    }
    // abre el ejercicio de un código («M-4F7K2»); false si no es un código válido
    function abreCodigo(c) {
      const k = leeCodigo(c); if (!k) return false;
      nivel = k.nivel; nuevo(k.sem); return true;
    }
    function tapa(v) {
      for (const e of tapados) { e.classList.remove('prac-tapa'); e.removeAttribute('aria-hidden'); }
      tapados = v ? zonaTapa() : [];
      for (const e of tapados) { e.classList.add('prac-tapa'); e.setAttribute('aria-hidden', 'true'); }
    }
    function pinta() {
      if (!card) { card = document.createElement('section'); card.className = 'prac'; card.setAttribute('aria-label', 'Modo práctica'); card.addEventListener('click', clic); card.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('prac-codigo')) { e.preventDefault(); if (!abreCodigo(e.target.value)) e.target.classList.add('mal'); } else if (e.key === 'Enter' && e.target.classList.contains('prac-in')) { e.preventDefault(); comprueba(); } }); card.addEventListener('change', (e) => { if (e.target.dataset.a === 'nivel') { nivel = e.target.value; try { localStorage.setItem('simu-practica-nivel', nivel); } catch (x) { /* sin almacenamiento */ } nuevo(); } }); }
      tapa(!resuelto);
      const z = zonaTapa()[0] || tapados[0]; if (z && card.nextElementSibling !== z) z.before(card);
      let n = 0;
      const filas = preguntas.map((p, i) => {
        if (p.tipo === 'texto') return `<div><span class="et">${esc(p.et)}</span><span class="val"><input class="prac-in ancha" data-p="${i}" aria-label="${esc(p.et)}" autocomplete="off" spellcheck="false" placeholder="${esc(p.ph ?? '1s2 2s2 2p6…')}"></span></div>`;
        if (p.tipo === 'texto') return `<div><span class="et">${esc(p.et)}</span><span class="val"><input class="prac-in ancha" data-p="${i}" aria-label="${esc(p.et)}" autocomplete="off" spellcheck="false" placeholder="${esc(p.ph || '1s2 2s2 2p6…')}"></span></div>`;
        const tpl = p.plantilla ? p.plantilla.replace(/<span data-hueco="(\d+)"><\/span>/g, (_, k) => `<input class="prac-in" data-p="${i}" data-k="${k}" inputmode="decimal" autocomplete="off" aria-label="${esc(p.et || 'Resultado')} (${+k + 1})">`) : `<input class="prac-in" data-p="${i}" data-k="0" inputmode="decimal" autocomplete="off" aria-label="${esc(p.et)}">`;
        n++; return `<div><span class="et">${esc(p.et || (preguntas.length > 1 ? `Pregunta ${n}` : 'Resultado'))}</span><span class="val">${tpl}</span></div>`;
      }).join('');
      card.innerHTML = `<h2>Modo práctica</h2>
<p class="enun">${conf.enunciado ? conf.enunciado() : 'Resuelve el ejercicio con estos datos y escribe tus resultados en las mismas unidades. Puedes usar coma o punto, 1,2·10^-3 y fracciones como 3/4.'}</p>
${preguntas.length ? `<div class="prac-q">${filas}</div>` : '<p>Con estos datos no hay resultados numéricos que preguntar: prueba con otro ejercicio.</p>'}
<div class="prac-acc"><button class="si" data-a="comprobar"${preguntas.length ? '' : ' disabled'}>Comprobar</button><button data-a="solucion">${resuelto ? 'Ocultar la solución' : 'Ver la solución'}</button><button data-a="otro">Inventar otro ejercicio</button></div>
<div class="prac-cod"><label>Nivel <select data-a="nivel">${[['facil', 'Fácil'], ['medio', 'Medio'], ['dificil', 'Difícil']].map(([v, t]) => `<option value="${v}"${v === nivel ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Código <input class="prac-codigo" data-a="codigo" value="${codigoDe(nivel, semilla)}" aria-label="Código del ejercicio" autocomplete="off" spellcheck="false"></label><span class="prac-pista">Escribe un código y pulsa Intro para repetir un ejercicio.</span></div>
<p class="prac-nota" role="status" hidden></p>`;
    }
    // el valor correcto se lee al comprobar, por si el alumno ha tocado los datos
    function esperado(p) {
      if (p.tipo === 'texto') return [document.querySelector(p.sel), ...p.otros.map((s) => document.querySelector(s))].filter(Boolean).map((e) => e.textContent);
      const el = p.sel ? document.querySelector(p.sel) : items()[p.idx]; const n = el && numeros(el, conf.quitar);
      return n && n.vals.length >= p.vals.length ? (p.sel ? n.vals.slice(0, 1) : n.vals) : p.vals;
    }
    function comprueba(mostrar) {
      let bien = 0, total = 0, vacios = 0;
      for (const inp of card.querySelectorAll('.prac-in:not(.prac-codigo)')) {
        const p = preguntas[+inp.dataset.p], e = esperado(p); total++;
        inp.classList.remove('bien', 'mal'); inp.nextElementSibling?.classList.contains('prac-sol') && inp.nextElementSibling.remove();
        let ok, sol;
        if (p.tipo === 'texto') { ok = e.some((x) => normaConf(x) === normaConf(inp.value)); sol = e[0]; }
        else { const x = e[+inp.dataset.k], a = leeAlumno(inp.value); ok = a !== null && Math.abs(a - x.v) <= tolerancia(x); sol = x.t; }
        if (!inp.value.trim()) vacios++;
        else { inp.classList.add(ok ? 'bien' : 'mal'); if (ok) bien++; }
        if (mostrar && !ok && sol !== null) { const s = document.createElement('span'); s.className = 'prac-sol'; s.textContent = `(${sol.trim()})`; inp.after(s); }
      }
      const nota = card.querySelector('.prac-nota'); nota.hidden = false;
      nota.className = 'prac-nota ' + (bien === total ? 'bien' : 'mal');
      nota.textContent = mostrar ? (vacios === total ? 'Aquí tienes la solución, con el desarrollo debajo.' : `${bien} de ${total} bien. La solución y el desarrollo están debajo.`) : bien === total ? '¡Todo bien! Mira el desarrollo con «Ver la solución» o prueba con otro.' : vacios === total ? 'Escribe primero tus resultados.' : `${bien} de ${total} bien${vacios ? ` (${vacios} sin contestar)` : ''}. Revisa los que están en rojo.`;
    }
    function clic(e) {
      const a = e.target.closest('button[data-a]')?.dataset.a;
      if (a === 'comprobar') comprueba(false);
      else if (a === 'otro') nuevo();
      else if (a === 'solucion') {
        const valores = [...card.querySelectorAll('.prac-in:not(.prac-codigo)')].map((i) => i.value);
        resuelto = !resuelto; pinta();
        card.querySelectorAll('.prac-in:not(.prac-codigo)').forEach((inp, k) => { inp.value = valores[k] ?? ''; });
        if (resuelto) comprueba(true);
      }
    }
    function activa(v) {
      if (v === activo) return;
      activo = v; btn.setAttribute('aria-pressed', String(v)); btnC.hidden = v; if (v) cierraComp();
      if (v) {
        try { if (clave) sessionStorage.setItem(K_ANTES, localStorage.getItem(clave) ?? ''); } catch (e) { /* sin almacenamiento */ }
        nuevo(); card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        tapa(false); card?.remove(); card = null;
        // vuelve a los datos de antes de practicar
        let antes = null; try { antes = clave ? sessionStorage.getItem(K_ANTES) : null; sessionStorage.removeItem(K_ANTES); } catch (e) { /* sin almacenamiento */ }
        if (antes !== null) {
          const restaura = () => { try { if (antes) localStorage.setItem(clave, antes); else localStorage.removeItem(clave); } catch (e) { /* sin almacenamiento */ } };
          // otra vez al irse la página, por si la herramienta guarda con retraso (un guardado pendiente pisaría los datos de antes)
          restaura(); window.addEventListener('pagehide', restaura, { once: true });
          history.replaceState(null, '', location.pathname + location.search); location.reload();
        }
      }
    }
    // si se recargó en mitad de una práctica, deja los datos como estaban
    let recarga = false;
    try { const antes = clave ? sessionStorage.getItem(K_ANTES) : null; if (antes !== null) { recarga = true; sessionStorage.removeItem(K_ANTES); if (antes) localStorage.setItem(clave, antes); else localStorage.removeItem(clave); history.replaceState(null, '', location.pathname + location.search); location.reload(); } } catch (e) { /* sin almacenamiento */ }

    // ---- F17.6 «Comprueba tu resultado»: el alumno escribe su resultado (con su unidad si quiere) y se compara con los
    // números que la herramienta calcula ahora, con la misma tolerancia que el modo práctica; los resultados se tapan
    // mientras tanto, y la solución solo se ve cuando él quiere. No toca ninguna física: lee de la página.
    const PREF = { p: 1e-12, n: 1e-9, µ: 1e-6, μ: 1e-6, u: 1e-6, m: 1e-3, c: 1e-2, k: 1e3, M: 1e6, G: 1e9, T: 1e12 };
    const normaUni = (s) => String(s).replace(/\s+/g, '').replace(/[·*^]/g, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/⁻/g, '-').replace(/[µμ]/g, 'u').replace(/Ω|ohmios?|ohms?/gi, 'Ω').replace(/[º˚]/g, '°');
    const candU = (u) => { const c = [{ f: 1, b: u }]; if (u.length > 1 && PREF[u[0]]) c.push({ f: PREF[u[0]], b: u.slice(1) }); return c; };
    // número (12,5 · 1.2e-3 · 1,2·10^-3 · −3/4) y, detrás, la unidad opcional
    function leeRespuesta(s) {
      const sola = leeAlumno(s); if (sola !== null) return { a: sola, u: '' };
      const m = /^\s*([−+-]?\s*(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:\/\d+(?:[.,]\d+)?)?(?:\s*(?:[eE][+−-]?\d+|(?:·|\*|x|×)\s*10\s*\^?\s*\(?\s*[−+-]?\d+\s*\)?))?)\s*(\S.*?)?\s*$/.exec(String(s));
      const a = m ? leeAlumno(m[1]) : null;
      return a === null ? null : { a, u: normaUni(m[2] || '') };
    }
    // todos los números de los resultados que se ven, con su etiqueta, y los textos válidos (nombres, fórmulas)
    function candidatos() {
      const out = [];
      for (const el of items()) {
        const et = conEtiqueta(el) ? el.firstElementChild.textContent.trim() : '', resumen = et || el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
        for (const x of numeros(el, conf.quitar).vals.slice(0, 40)) out.push({ et: resumen, x });
      }
      for (const t of conf.numeros || []) { const el = document.querySelector(t.sel); if (el) for (const x of numeros(el).vals.slice(0, 3)) out.push({ et: t.et, x }); }
      return out;
    }
    const textosValidos = () => (conf.textos || []).map((t) => ({ et: t.et, vale: [document.querySelector(t.sel), ...(t.otros || []).map((s) => document.querySelector(s))].filter(Boolean).map((e) => e.textContent) }));
    // compara lo escrito con la página: { tipo: bien | unidad | cerca | potencia | signo | no | vacio | ilegible | nada, et, … }
    function compara(texto) {
      if (!String(texto).trim()) return { tipo: 'vacio' };
      const cands = candidatos(), r = leeRespuesta(texto);
      if (!r) {
        const t = textosValidos().find((x) => x.vale.some((v) => normaConf(v) === normaConf(texto)));
        if (t) return { tipo: 'bien', et: t.et };
        return textosValidos().length ? { tipo: 'no' } : { tipo: 'ilegible' };
      }
      if (!cands.length) return { tipo: 'nada' };
      const orden = ['bien', 'unidad', 'signo', 'potencia', 'cerca'];
      let mejor = null;
      const pon = (o) => { if (!mejor || orden.indexOf(o.tipo) < orden.indexOf(mejor.tipo)) mejor = o; };
      for (const c of cands) {
        const x = c.x, tol = tolerancia(x);
        // el valor del alumno en la unidad en que la herramienta muestra el resultado
        let a2 = r.a, unidadMal = false, otraEscala = false;
        if (r.u && x.u) {
          const par = candU(r.u).flatMap((cs) => candU(normaUni(x.u)).filter((cr) => cs.b === cr.b).map((cr) => ({ cs, cr })))[0];
          if (par) { a2 = r.a * par.cs.f / par.cr.f; otraEscala = par.cs.f !== par.cr.f; } else unidadMal = true;
        }
        const d = Math.abs(a2 - x.v);
        if (d <= tol) pon(unidadMal ? { tipo: 'unidad', et: c.et, u: x.u } : { tipo: 'bien', et: c.et, otraEscala });
        else if (Math.abs(a2 + x.v) <= tol && x.v !== 0) pon({ tipo: 'signo', et: c.et });
        else if (x.v !== 0 && a2 !== 0 && Math.sign(a2) === Math.sign(x.v)) {
          const k = Math.round(Math.log10(Math.abs(a2 / x.v)));
          if (k !== 0 && Math.abs(k) <= 12 && Math.abs(Math.abs(a2) / 10 ** k - Math.abs(x.v)) <= tol) pon({ tipo: 'potencia', et: c.et, k });
          else if (d <= 0.05 * Math.abs(x.v)) pon({ tipo: 'cerca', et: c.et, pct: (100 * d / Math.abs(x.v)).toFixed(1).replace('.', ',') });
        }
      }
      return mejor || { tipo: 'no' };
    }
    const MENSAJES = {
      bien: (m) => (m.otraEscala ? `Coincide con «${m.et}»: está bien, aunque lo has dado en otra escala de la unidad que la herramienta.` : `Coincide con «${m.et}».`),
      unidad: (m) => `El valor coincide con «${m.et}», pero la unidad no: la herramienta lo da en ${m.u}.`,
      cerca: (m) => `Casi: te quedas a un ${m.pct} % de «${m.et}». Revisa el redondeo o las constantes que has usado.`,
      potencia: (m) => `Tiene las mismas cifras que «${m.et}», pero con un factor 10^${m.k}: revisa la potencia de 10 o el prefijo de la unidad (m, k, M, µ…).`,
      signo: (m) => `Es el valor de «${m.et}» con el signo contrario: revisa el sentido o el criterio de signos.`,
      no: () => 'No coincide con ningún resultado de esta herramienta. Revisa tus pasos y vuelve a probar, o destapa los resultados para compararlos.',
      vacio: () => 'Escribe primero tu resultado.',
      ilegible: () => 'No lo entiendo: escribe un número, como 12,5 o 1,2·10^-3, y si quieres su unidad (12,5 N).',
      nada: () => 'Ahora mismo la herramienta no muestra resultados numéricos que comparar.',
    };
    let cc = null, ccTapa = true;
    try { ccTapa = localStorage.getItem('simu-comprueba-tapa') !== '0'; } catch (e) { /* sin almacenamiento */ }
    const btnC = document.createElement('button');
    btnC.type = 'button'; btnC.className = 'prac-btn comp-btn'; btnC.setAttribute('aria-pressed', 'false'); btnC.title = 'Escribe el resultado que has obtenido y mira si coincide con el de la herramienta, sin ver la solución';
    btnC.innerHTML = '<span aria-hidden="true">✓</span> Comprobar<span class="largo"> mi resultado</span>';
    if (!window.name) btn.after(btnC);
    function cierraComp() {
      if (!cc) return;
      tapa(false); cc.remove(); cc = null; btnC.setAttribute('aria-pressed', 'false');
    }
    function abreComp() {
      if (cc || activo) return;
      cc = document.createElement('section'); cc.className = 'prac comp'; cc.setAttribute('aria-label', 'Comprueba tu resultado');
      cc.innerHTML = `<h2>Comprueba tu resultado</h2>
<p>Resuelve el ejercicio con los datos de la herramienta, escribe aquí tu resultado (con su unidad si quieres, como 12,5 N o 3,2·10^5 V/m) y mira si coincide, sin ver la solución.</p>
<div class="comp-fila"><input class="prac-in ancha comp-in" aria-label="Tu resultado" autocomplete="off" spellcheck="false" placeholder="Tu resultado, p. ej. 12,5 N"><button type="button" class="si" data-c="comprobar">Comprobar</button><button type="button" data-c="cerrar">Cerrar</button></div>
<div class="comp-fila comp-tapa"><label><input type="checkbox" data-c="tapa"${ccTapa ? ' checked' : ''}> Tapar los resultados mientras compruebo</label></div>
<p class="prac-nota" role="status" hidden></p>`;
      cc.addEventListener('click', (e) => {
        const a = e.target.closest('[data-c]')?.dataset.c;
        if (a === 'comprobar') compruebaComp(); else if (a === 'cerrar') cierraComp();
        else if (a === 'tapa') { ccTapa = e.target.checked; try { localStorage.setItem('simu-comprueba-tapa', ccTapa ? '1' : '0'); } catch (x) { /* sin almacenamiento */ } tapa(ccTapa); }
      });
      cc.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('comp-in')) { e.preventDefault(); compruebaComp(); } else if (e.key === 'Escape') { cierraComp(); btnC.focus(); } });
      const z = zonaTapa()[0]; if (z) z.before(cc); else (layout() || document.querySelector('.wrap'))?.before(cc);
      tapa(ccTapa); btnC.setAttribute('aria-pressed', 'true'); cc.querySelector('.comp-in').focus();
    }
    function compruebaComp(texto) {
      if (!cc) abreComp();
      const inp = cc.querySelector('.comp-in'); if (texto !== undefined) inp.value = texto;
      const m = compara(inp.value), nota = cc.querySelector('.prac-nota');
      inp.classList.remove('bien', 'mal'); if (m.tipo !== 'vacio') inp.classList.add(m.tipo === 'bien' ? 'bien' : 'mal');
      nota.hidden = false; nota.className = 'prac-nota ' + (m.tipo === 'bien' ? 'bien' : 'mal'); nota.textContent = MENSAJES[m.tipo](m);
      return m;
    }
    btnC.addEventListener('click', () => (cc ? cierraComp() : abreComp()));
    window.ComprobarApp = { abre: abreComp, cierra: cierraComp, comprueba: compruebaComp, compara, candidatos, get abierto() { return !!cc; } };
    btn.addEventListener('click', () => activa(!activo));
    // F17.1: «#practica=M-4F7K2» abre la herramienta ya en modo práctica con ese ejercicio (el repaso del modo examen enlaza así)
    const hash = /[#&]practica=([^&]+)/.exec(location.hash);
    if (hash && !recarga && !window.name) { history.replaceState(null, '', location.pathname + location.search); activa(true); if (!abreCodigo(decodeURIComponent(hash[1]))) nuevo(); }
    // F17.1: el modo examen (examen.js) abre en un marco el ejercicio de un código, sin tapar nada ni activar el modo,
    // y se lleva el enunciado, los huecos con su valor y su tolerancia (el valor se lee ahora, como al comprobar)
    // sin enunciado propio, los datos de la tarjeta de entrada (nombre: valor) para que el ejercicio se entienda fuera de la herramienta
    function datosComoTexto() {
      const d = datos() || layout()?.firstElementChild; if (!d) return '';
      const nombre = (x) => (x.getAttribute('aria-label') || (x.id && document.querySelector(`label[for="${x.id}"]`)?.textContent) || x.closest('label')?.textContent || x.closest('.row, .fila')?.firstElementChild?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
      const filas = [];
      for (const x of d.querySelectorAll('input, select, textarea')) {
        if (!visible(x) || /^(checkbox|radio|range|button|file)$/.test(x.type) || x.classList.contains('nom')) continue;
        const v = (x.tagName === 'SELECT' ? x.options[x.selectedIndex]?.textContent : x.value || '').trim(); if (!v) continue;
        const n = nombre(x); filas.push(x.tagName === 'TEXTAREA' || v.includes('\n') ? `<li>${n ? esc(n) + ':' : ''}<pre>${esc(v)}</pre></li>` : `<li>${n ? esc(n) + ' = ' : ''}<b>${esc(v)}</b></li>`);
        if (filas.length >= 16) break;
      }
      return filas.length ? `Con estos datos, calcula lo que se pide:<ul class="ex-datos">${filas.join('')}</ul>` : '';
    }
    const exporta = (c) => {
      if (!abreCodigo(c)) return null;
      const leePreg = (p) => (p.tipo === 'texto' ? { tipo: 'texto', et: p.et, ph: p.ph ?? '', sol: esperado(p).map((x) => String(x).trim()) } : { tipo: 'num', et: p.et, plantilla: p.plantilla, vals: esperado(p).map((x) => ({ t: x.t, v: x.v, tol: tolerancia(x) })) });
      return { codigo: codigoDe(nivel, semilla), enunciado: conf.enunciado ? conf.enunciado() : datosComoTexto(), preguntas: preguntas.map(leePreg) };
    };
    // lo que habría que escribir en cada hueco, en orden (para las pruebas)
    const respuestas = () => [...(card?.querySelectorAll('.prac-in') || [])].map((inp) => { const p = preguntas[+inp.dataset.p], e = esperado(p); return p.tipo === 'texto' ? e[0] : e[+inp.dataset.k].t; });
    return (window.PracticaApp = { activa, nuevo, abreCodigo, exporta, respuestas, get codigo() { return codigoDe(nivel, semilla); }, get nivel() { return nivel; }, get activo() { return activo; }, get preguntas() { return preguntas; } });
  }
  return { monta, CONF, numeros, leeAlumno, tolerancia, otroValor, rngDe, codigoDe, leeCodigo, get nivel() { return nivelAhora; } };
})();
if (typeof module !== 'undefined') module.exports = Practica;
