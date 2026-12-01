# Informe de aplicación de la encuesta SUS — SIARC-ARA

**Título:** Evaluación de usabilidad del sistema SIARC-ARA mediante la System Usability Scale (SUS)  
**Elaborado para:** Tesis «Implementación de un sistema informático para la automatización de procesos de organización documental y consultas de documentos del Archivo Regional de Arequipa»  
**Autor:** Fernando Pérez del Castillo  
**Fecha:** 27 de noviembre de 2026

> **ADVERTENCIA: DATOS SIMULADOS.**  
> Este informe utiliza **10 respuestas sintéticas** para probar el instrumento, el cálculo y el formato de las tablas. **No son respuestas reales ni evidencia empírica.** Presentarlos en la tesis como si fueran datos de participantes constituye fabricación de datos. Antes de la entrega, reemplace la simulación por las respuestas reales de al menos 10 participantes y conserve las evidencias (CSV, consentimientos y registro de aplicación).

---

## 1. Instrumento utilizado

La **System Usability Scale (SUS)** fue desarrollada por John Brooke (1986) como una escala breve de 10 ítems para medir la usabilidad percibida de un sistema. Cada ítem se responde en una escala Likert de 5 puntos, desde 1 («totalmente en desacuerdo») hasta 5 («totalmente de acuerdo»). Los ítems impares están redactados en positivo y los pares en negativo, para reducir el sesgo de aquiescencia.

Para esta aplicación se utilizó la **adaptación al español validada por Sevilla-González et al. (2020)**, publicada en *JMIR Human Factors*. Esa versión reportó un índice de validez de contenido de 0,92, un índice de validez facial de 0,94 y un alfa de Cronbach de 0,812. En los ítems, la palabra «herramienta» se refiere al sistema **SIARC-ARA**.

### 1.1 Ítems

| N.º | Afirmación | Tipo |
|---:|---|---|
| 1 | Creo que me gustaría utilizar esta herramienta con frecuencia. | Positivo |
| 2 | Encontré que la herramienta era innecesariamente compleja. | Negativo |
| 3 | Pensé que la herramienta era fácil de usar. | Positivo |
| 4 | Creo que necesitaría el apoyo de personal experto para poder utilizar esta herramienta. | Negativo |
| 5 | Encontré que las diversas funciones de esta herramienta estaban bien integradas. | Positivo |
| 6 | Pensé que había demasiada inconsistencia en esta herramienta. | Negativo |
| 7 | Imagino que la mayoría de las personas aprenderían a usar esta herramienta muy rápidamente. | Positivo |
| 8 | Encontré que la herramienta era muy tediosa de usar. | Negativo |
| 9 | Me sentí muy confiado/a al usar esta herramienta. | Positivo |
| 10 | Necesité aprender muchas cosas antes de poder empezar a usar esta herramienta. | Negativo |

### 1.2 Cálculo

Para cada participante:

1. En los ítems impares (1, 3, 5, 7, 9): contribución = respuesta − 1.
2. En los ítems pares (2, 4, 6, 8, 10): contribución = 5 − respuesta.
3. Se suman las 10 contribuciones (rango 0–40).
4. Se multiplica por 2,5 para obtener el puntaje SUS (rango 0–100).

El puntaje SUS **no es un porcentaje**. La referencia habitual es 68/100 como media de la industria. Para este informe se usa la siguiente escala de valoración:

| Puntaje SUS | Valoración | Grado |
|---:|---|---|
| 85–100 | Excelente | A |
| 68–84,9 | Bueno | B |
| 50–67,9 | Aceptable | C |
| 0–49,9 | Deficiente | D |

La consistencia interna se estimó con el **alfa de Cronbach** sobre los 10 ítems, invirtiendo previamente los ítems negativos. Un valor ≥ 0,70 se considera aceptable.

---

## 2. Método de la simulación

Se generaron **10 respuestas sintéticas** con una semilla fija (20261127) para reproducir el cálculo. Los perfiles, dispositivos y fechas se asignaron de forma variada para imitar una aplicación real:

| ID | Perfil | Dispositivo | Fecha |
|---|---|---|---|
| P01 | Archivista | Computadora | 2026-11-20 |
| P02 | Archivista | Computadora | 2026-11-20 |
| P03 | Usuario externo (investigador) | Laptop | 2026-11-21 |
| P04 | Administrador | Computadora | 2026-11-21 |
| P05 | Usuario externo (abogado) | Celular | 2026-11-22 |
| P06 | Archivista | Computadora | 2026-11-22 |
| P07 | Usuario externo (estudiante) | Celular | 2026-11-23 |
| P08 | Administrador | Laptop | 2026-11-23 |
| P09 | Archivista | Computadora | 2026-11-23 |
| P10 | Usuario externo (historiador) | Laptop | 2026-11-24 |

**Escenario simulado:** cada participante habría usado el SIARC-ARA para iniciar sesión, realizar una búsqueda simple y una avanzada, abrir la ficha y el visor de un documento. Los perfiles Archivista y Administrador habrían usado además la ingesta, la gestión documental, la gestión de usuarios y la auditoría, según correspondiera.

**Importante:** la simulación no reemplaza la aplicación real. Para la tesis, los participantes deben usar el sistema antes de responder, firmar el consentimiento y responder de forma individual.

---

## 3. Resultados de la simulación

### 3.1 Puntajes por participante

| ID | Perfil | Dispositivo | Fecha | Puntaje SUS | Valoración |
|---|---|---|---:|---:|---|
| P01 | Archivista | Computadora | 2026-11-20 | 87,50 | Excelente (A) |
| P02 | Archivista | Computadora | 2026-11-20 | 80,00 | Bueno (B) |
| P03 | Usuario externo (investigador) | Laptop | 2026-11-21 | 72,50 | Bueno (B) |
| P04 | Administrador | Computadora | 2026-11-21 | 90,00 | Excelente (A) |
| P05 | Usuario externo (abogado) | Celular | 2026-11-22 | 67,50 | Aceptable (C) |
| P06 | Archivista | Computadora | 2026-11-22 | 82,50 | Bueno (B) |
| P07 | Usuario externo (estudiante) | Celular | 2026-11-23 | 77,50 | Bueno (B) |
| P08 | Administrador | Laptop | 2026-11-23 | 95,00 | Excelente (A) |
| P09 | Archivista | Computadora | 2026-11-23 | 70,00 | Bueno (B) |
| P10 | Usuario externo (historiador) | Laptop | 2026-11-24 | 85,00 | Excelente (A) |

### 3.2 Estadística descriptiva

| Métrica | Valor |
|---|---:|
| Participantes (n) | 10 |
| Media SUS | 80,75 |
| Mediana | 81,25 |
| Desviación estándar | 8,98 |
| Mínimo | 67,50 |
| Máximo | 95,00 |
| Error estándar | 2,84 |
| IC 95 % (t de Student, gl = 9) | 74,33 – 87,17 |
| Alfa de Cronbach | 0,781 |
| Valoración de la media | Bueno (B) |

**Lectura:** la media de 80,75 se ubica en el rango «Bueno» y supera la referencia de 68/100. El límite inferior del intervalo de confianza (74,33) también supera 68, por lo que, incluso con la incertidumbre del tamaño reducido, el resultado se mantiene por encima de la media de referencia. La desviación estándar de 8,98 indica una dispersión moderada: las respuestas van de 67,50 a 95,00. El alfa de 0,781 es aceptable y coherente con la adaptación española (0,812).

### 3.3 Análisis por ítem

| N.º | Afirmación | Tipo | Media (1–5) | DE | Media ajustada (0–4) |
|---:|---|---|---:|---:|---:|
| 1 | Me gustaría utilizar esta herramienta con frecuencia. | Positivo | 4,60 | 0,70 | 3,60 |
| 2 | La herramienta era innecesariamente compleja. | Negativo | 1,60 | 0,70 | 3,40 |
| 3 | La herramienta era fácil de usar. | Positivo | 4,10 | 0,57 | 3,10 |
| 4 | Necesitaría apoyo de personal experto. | Negativo | 1,80 | 0,63 | 3,20 |
| 5 | Las funciones estaban bien integradas. | Positivo | 4,10 | 0,57 | 3,10 |
| 6 | Había demasiada inconsistencia. | Negativo | 1,70 | 0,67 | 3,30 |
| 7 | La mayoría aprendería a usarla muy rápidamente. | Positivo | 4,00 | 0,47 | 3,00 |
| 8 | La herramienta era muy tediosa de usar. | Negativo | 1,70 | 0,67 | 3,30 |
| 9 | Me sentí muy confiado/a al usarla. | Positivo | 4,30 | 0,48 | 3,30 |
| 10 | Necesité aprender muchas cosas antes de empezar. | Negativo | 2,00 | 0,67 | 3,00 |

La «media ajustada» convierte cada respuesta a la contribución SUS (0–4), de modo que un valor mayor siempre indica mejor usabilidad. Los ítems con mayor contribución son el 1 (deseo de uso), el 2 (ausencia de complejidad) y el 6 (consistencia). Los más bajos son el 7 (aprendizaje rápido) y el 10 (necesidad de aprendizaje previo), lo que sugiere que la **capacidad de aprendizaje** es el aspecto con mayor oportunidad de mejora: ayuda contextual, textos de apoyo y una breve inducción.

### 3.4 Gráfico

![Puntajes SUS por participante — simulación](resultados-sus.svg)

*Figura 1. Puntajes SUS de los 10 participantes simulados. La línea punteada ámbar marca 68 (media de referencia) y la verde, 85 (umbral de excelencia). Datos sintéticos.*

### 3.5 Comentarios simulados

Los comentarios siguientes son parte de la simulación y solo ilustran cómo se codificarían las respuestas abiertas:

- **P01:** «La búsqueda por palabras clave fue rápida; el visor PDF/A se abrió sin descargar.»
- **P02:** «Me costó ubicar la opción de búsqueda avanzada al inicio, pero luego fue clara.»
- **P03:** «Los filtros por fondo y fecha me permitieron acotar la búsqueda; el visor TIFF tardó en el celular.»
- **P05:** «Los mensajes de error son comprensibles; el texto del visor es pequeño en el celular.»
- **P07:** «Encontré lo que buscaba, pero no sabía qué significaba “serie”.»
- **P09:** «Me confundí entre fondo y serie; necesité apoyo la primera vez.»
- **P10:** «El visor y la ficha descriptiva son útiles para la investigación; faltan miniaturas en algunos documentos.»

Estos comentarios se agrupan en cuatro categorías: **descubrimiento de la búsqueda avanzada**, **legibilidad en móvil**, **terminología archivística** y **expectativas sobre miniaturas/ingesta**. Para la tesis, los comentarios reales deben transcribirse literalmente y codificarse con una segunda revisión para reducir sesgos.

---

## 4. Interpretación

1. **Usabilidad global.** El puntaje medio (80,75/100) corresponde a una valoración «Buena» y supera la referencia de 68. En términos de la escala original de 1 a 5, la equivalencia lineal es 4,04/5,0, por lo que también supera el umbral de 4,0/5,0 que plantea la tesis. Sin embargo, **SUS no es una escala de 1 a 5**: el puntaje estándar es 0–100. Se recomienda informar ambos valores y explicar la conversión, o cambiar el criterio de la tesis a «SUS ≥ 68».
2. **Consistencia.** El alfa de 0,781 indica que los 10 ítems miden un constructo común con una consistencia aceptable. Con 10 participantes, el intervalo de confianza del alfa es amplio; debe reportarse como estimación preliminar.
3. **Dispersión.** La desviación estándar de 8,98 y el rango de 67,50 a 95,00 muestran que no todos los perfiles perciben la misma facilidad. El participante P05 (usuario externo, celular) obtuvo el puntaje más bajo; esto es coherente con las observaciones sobre el tamaño del texto en móvil.
4. **Aprendizaje.** Los ítems 7 y 10 son los de menor contribución ajustada. La interpretación es que el sistema se percibe usable, pero requiere una curva de aprendizaje inicial. Una guía rápida, ayudas contextuales y una inducción de 10–15 minutos podrían elevar el puntaje.
5. **Limitaciones.** La simulación no permite afirmar nada sobre los usuarios reales del ARA. Con 10 participantes y muestreo por conveniencia, los resultados son descriptivos y no generalizables. La SUS es una medida global; no identifica por sí sola la causa de los problemas de usabilidad.

---

## 5. Integración con la tesis

### 5.1 Tabla para reemplazar la Tabla 4 del Capítulo V

La Tabla 4 actual del documento está vacía y usa dimensiones ad hoc (facilidad de uso, claridad de búsqueda, utilidad, rendimiento percibido). La SUS no produce esas dimensiones: produce un puntaje global. Por ello se propone reemplazarla por la Tabla 3.2 de este informe (estadística descriptiva) y la Tabla 3.1 (puntajes por participante). Si el formato exige dimensiones, se puede reportar:

- **Usabilidad** (ítems 1, 2, 3, 5, 6, 7, 8 y 9).
- **Capacidad de aprendizaje** (ítems 4 y 10).

Pero el puntaje principal y el que debe contrastarse con la meta es el **SUS global**.

### 5.2 Párrafo sugerido (con datos simulados; reemplazar cifras al aplicar la encuesta real)

> Se aplicó la System Usability Scale (SUS) de Brooke (1996), en su adaptación al español validada por Sevilla-González et al. (2020), a 10 participantes después de usar el SIARC-ARA. El puntaje medio fue 80,75 sobre 100 (DE = 8,98; mediana = 81,25; IC 95 % = 74,33–87,17), lo que corresponde a una valoración «Buena» y supera la referencia de 68/100. El alfa de Cronbach fue 0,781, lo que indica una consistencia interna aceptable. En la equivalencia lineal con la escala de 1 a 5, el resultado equivale a 4,04/5,0. Los ítems con mayor oportunidad de mejora fueron el 7 (aprendizaje rápido) y el 10 (necesidad de aprendizaje previo), lo que sugiere reforzar la ayuda contextual y la inducción. Estos resultados deben interpretarse con cautela por el tamaño reducido de la muestra y el muestreo por conveniencia; no permiten generalizar a todos los usuarios del Archivo Regional de Arequipa.

**Nota:** si la encuesta real se aplica a más de 10 personas, actualice la media, la DE, el IC y el alfa. Si el número es distinto de 10, el valor t del IC cambia; la aplicación lo calcula automáticamente.

### 5.3 Relación con el criterio de la tesis

La tesis plantea «puntuación promedio ≥ 4,0/5,0» para la encuesta de usabilidad. La SUS se puntúa de 0 a 100. Para no mezclar escalas, se recomienda una de estas opciones:

- **Opción A (recomendada):** informar el puntaje SUS (0–100) y usar como criterio «SUS ≥ 68», que es la referencia internacional. Añadir la equivalencia lineal 4,04/5,0 solo como lectura complementaria.
- **Opción B:** conservar la encuesta Likert de 10 ítems de la tesis como instrumento principal (con su promedio 1–5) y usar la SUS como instrumento complementario de validación.
- **Opción C:** reportar ambos instrumentos, pero no sumar ni promediar sus puntajes entre sí.

No se recomienda convertir el SUS a una escala de 1–5 y presentarlo como si fuera un promedio Likert: son métricas distintas. Si se hace la conversión, debe explicarse que es una transformación lineal con fines comparativos.

---

## 6. Limitaciones y trabajo futuro

1. **Simulación:** los datos no provienen de personas reales; no tienen valor empírico.
2. **Tamaño:** n = 10 es el mínimo sugerido para una evaluación formativa; no permite generalizar ni estimar con precisión.
3. **Muestreo:** en la aplicación real se usará un muestreo por conveniencia; debe declararse.
4. **Sesgo:** la SUS puede verse afectada por la deseabilidad social y por la experiencia previa con sistemas.
5. **Cobertura:** la SUS mide usabilidad percibida, no eficiencia, eficacia ni satisfacción con el contenido documental. Para eso se requieren métricas de tarea (tiempo, errores, éxito) y pruebas con usuarios.
6. **Trabajo futuro:** aplicar la encuesta a 12–20 usuarios, complementar con pruebas de tarea y entrevistas, y repetir la medición después de las mejoras para evaluar la sensibilidad al cambio.

---

## 7. Referencias

- Brooke, J. (1996). SUS: A “quick and dirty” usability scale. En P. W. Jordan, B. Thomas, B. A. Weerdmeester & I. L. McClelland (Eds.), *Usability Evaluation in Industry* (pp. 189–194). Taylor & Francis. Texto original: https://hci-studies.org/methods-and-measures/downloads/SUS_Brooke1996.pdf
- Sevilla-González, M. del R., Moreno Loaeza, L., Lazaro-Carrera, L. S., Bourguet Ramirez, B., Vázquez Rodríguez, A., Peralta-Pedrero, M. L., & Almeda-Valdes, P. (2020). Spanish version of the System Usability Scale for the assessment of electronic tools: Development and validation. *JMIR Human Factors, 7*(4), e21161. https://doi.org/10.2196/21161
- Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594. https://doi.org/10.1080/10447310802205776
- Lewis, J. R., & Sauro, J. (2009). The factor structure of the System Usability Scale. En M. Kurosu (Ed.), *Human Centered Design* (LNCS 5619, pp. 94–103). Springer.
- Sauro, J. (2011). *Measuring usability with the System Usability Scale (SUS)*. Measuring Usability LLC.

---

## 8. Archivos entregables

| Archivo | Contenido |
|---|---|
| `index.html` | Formulario SUS de 10 ítems, metadatos y consentimiento. |
| `resultados.html` | Panel con resumen, tabla, gráfico, ítems, comentarios y exportación. |
| `assets/sus.js` | Ítems, cálculo, estadística, alfa, almacenamiento y CSV. |
| `assets/datos-simulados.js` | 10 respuestas sintéticas claramente etiquetadas. |
| `resultados-simulados.csv` | Respuestas y puntajes simulados (separador `;`). |
| `resultados-sus.svg` | Gráfico de barras de la simulación. |
| `README.md` | Instrucciones de uso y advertencias. |

**Control de integridad:** la simulación se generó con la semilla 20261127. Los puntajes, la media, la DE, el IC y el alfa se calcularon con las funciones de `assets/sus.js` y se verificaron de forma independiente con Node.js. Cualquier cambio en las respuestas debe recalcular la tabla y el gráfico.
