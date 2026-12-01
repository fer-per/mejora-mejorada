# Encuesta de usabilidad SUS — SIARC-ARA

Implementación web de la **System Usability Scale (SUS)** para evaluar la usabilidad percibida del sistema SIARC-ARA del Archivo Regional de Arequipa.

> **Los datos incluidos en `assets/datos-simulados.js`, `resultados-simulados.csv` y `resultados-sus.svg` son una simulación.** No son respuestas reales ni evidencia empírica. Sirven para probar el cálculo, el panel y el formato de las tablas. Para la tesis deben reemplazarse por respuestas reales.

## Contenido

```
encuesta-sus/
├─ index.html                 Formulario SUS (10 ítems)
├─ resultados.html            Panel de resultados
├─ assets/
│  ├─ estilos.css             Diseño responsivo e impresión
│  ├─ sus.js                  Ítems, cálculo, estadística, alfa y CSV
│  ├─ encuesta.js             Lógica del formulario
│  ├─ resultados.js           Lógica del panel
│  └─ datos-simulados.js      10 respuestas sintéticas (solo demostración)
├─ resultados-simulados.csv   Exportación de la simulación
├─ resultados-sus.svg         Gráfico de barras de la simulación
├─ CUESTIONARIO-SUS.md        Versión imprimible / para Google Forms
├─ INFORME-SUS.md             Informe con método, resultados y texto para la tesis
└─ README.md                  Este archivo
```

## Cómo abrirla

### Opción recomendada: servidor local

Desde esta carpeta:

```powershell
python -m http.server 8080
```

Luego abra:

- Formulario: <http://localhost:8080/>
- Resultados: <http://localhost:8080/resultados.html>

También puede usar `npx serve .` o la extensión Live Server de Visual Studio Code.

> Abrir `index.html` con doble clic puede funcionar, pero algunos navegadores bloquean `localStorage` en archivos locales o tratan cada archivo como un origen distinto. Para que el formulario y el panel compartan datos, use un servidor local.

## Cómo aplicar la encuesta

1. La persona debe **usar primero el SIARC-ARA**: iniciar sesión, buscar, abrir una ficha y el visor; si es archivista o administrador, también la ingesta o la gestión.
2. Abrir el formulario y explicar que es anónimo y voluntario.
3. El participante marca una opción por cada uno de los 10 ítems.
4. Completar perfil, dispositivo y aceptar el consentimiento.
5. Enviar. El sistema calcula el puntaje SUS y guarda la respuesta en `localStorage`.
6. Para ver los resultados agregados, abrir `resultados.html`.

**Tiempo estimado:** 3 minutos.

## Panel de resultados

- **Respuestas locales:** lee las respuestas guardadas en este navegador.
- **Simulación (10):** carga los 10 registros sintéticos para ver el formato.
- **Exportar respuestas (CSV):** incluye las 10 respuestas, el puntaje, la valoración y el tipo (`REAL` o `SIMULACION`).
- **Exportar resumen (CSV):** incluye n, media, mediana, DE, mínimo, máximo, IC 95 %, alfa y valoración.
- **Imprimir / PDF:** genera una versión limpia para anexar a la tesis.
- **Borrar datos locales:** elimina las respuestas reales de este navegador; no borra la simulación.

Los CSV usan **punto y coma** como separador y BOM UTF-8, para que Excel en español los abra con columnas separadas.

## Cálculo

Para cada participante:

1. Ítems impares (1, 3, 5, 7, 9): contribución = respuesta − 1.
2. Ítems pares (2, 4, 6, 8, 10): contribución = 5 − respuesta.
3. Suma de contribuciones (0–40).
4. Puntaje SUS = suma × 2,5 (0–100).

La media, la mediana, la desviación estándar y el intervalo de confianza al 95 % se calculan sobre los puntajes individuales. El alfa de Cronbach se calcula sobre los 10 ítems, invirtiendo previamente los negativos.

Interpretación usada en el panel:

| SUS | Valoración | Grado |
|---:|---|---|
| 85–100 | Excelente | A |
| 68–84,9 | Bueno | B |
| 50–67,9 | Aceptable | C |
| 0–49,9 | Deficiente | D |

## Reemplazar la simulación por datos reales

1. Aplique la encuesta a los participantes reales.
2. Exporte el CSV desde `resultados.html` (botón «Exportar respuestas»).
3. Archive el CSV con la fecha y el código del estudio, por ejemplo `resultados-sus-reales-2026-12-01.csv`.
4. Actualice las tablas y el gráfico de la tesis con esos valores.
5. No modifique `datos-simulados.js` para “convertirlo” en datos reales: deje la simulación separada y etiquetada.

### Si recolecta en varios dispositivos

`localStorage` guarda los datos en el navegador de cada equipo. Si cada participante usa su propio equipo, exporte el CSV en cada uno y únalos en una hoja de cálculo. Si necesita un formulario centralizado, se puede integrar un endpoint en el backend del SIARC-ARA; esta versión estática no lo incluye.

## Ética y validez

- La encuesta no solicita nombre, documento ni correo.
- Use un código de participante (P01, P02…) y conserve la lista de códigos por separado, si necesita trazabilidad.
- Aplique un consentimiento informado (el formulario incluye una casilla; para la tesis conviene además un documento firmado o aceptado en línea).
- Mínimo sugerido: 10 participantes. Para un estudio más robusto: 12–20.
- La SUS mide usabilidad percibida; no mide eficiencia, eficacia ni calidad del contenido documental. Complemente con pruebas de tarea (tiempo, éxito, errores) y entrevistas.
- Con 10 participantes, reporte los resultados como descriptivos y no generalizables.

## Relación con la tesis

- El informe `INFORME-SUS.md` incluye la tabla de resultados, la estadística descriptiva, el análisis por ítem y un párrafo sugerido para el Capítulo V.
- La tesis plantea una meta de 4,0/5,0. La SUS se puntúa de 0 a 100. El informe explica cómo reportar ambos valores sin mezclar escalas: se recomienda usar «SUS ≥ 68» como criterio principal y la equivalencia lineal 4,04/5,0 solo como lectura complementaria.
- La Tabla 4 del Capítulo V, que está vacía y usa dimensiones ad hoc, puede reemplazarse por la tabla de estadística descriptiva de la SUS.

## Referencias

- Brooke, J. (1996). SUS: A “quick and dirty” usability scale. En *Usability Evaluation in Industry* (pp. 189–194). Taylor & Francis. Texto original consultado en: https://hci-studies.org/methods-and-measures/downloads/SUS_Brooke1996.pdf
- Sevilla-González, M. del R., et al. (2020). Spanish version of the System Usability Scale for the assessment of electronic tools. *JMIR Human Factors, 7*(4), e21161. https://doi.org/10.2196/21161
- Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594.

## Verificación rápida

Si desea comprobar los cálculos con Node.js, cargue `assets/sus.js` y `assets/datos-simulados.js` en un contexto con `window` y `localStorage` simulados. Los valores esperados para la simulación son:

- Puntajes: 87,50; 80,00; 72,50; 90,00; 67,50; 82,50; 77,50; 95,00; 70,00; 85,00.
- Media: 80,75.
- Mediana: 81,25.
- DE: 8,98.
- IC 95 %: 74,33 – 87,17.
- Alfa de Cronbach: 0,781.
