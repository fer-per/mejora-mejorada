/*
 * SIARC-ARA — Encuesta de usabilidad SUS
 * Funciones compartidas: ítems, cálculo, estadística, almacenamiento y CSV.
 *
 * Instrumento: System Usability Scale (SUS) de John Brooke (1996).
 * Adaptación al español: Sevilla-González et al. (2020), JMIR Human Factors.
 */
(function (global) {
  "use strict";

  var ITEMS = [
    { numero: 1, texto: "Creo que me gustaría utilizar esta herramienta con frecuencia.", positiva: true },
    { numero: 2, texto: "Encontré que la herramienta era innecesariamente compleja.", positiva: false },
    { numero: 3, texto: "Pensé que la herramienta era fácil de usar.", positiva: true },
    { numero: 4, texto: "Creo que necesitaría el apoyo de personal experto para poder utilizar esta herramienta.", positiva: false },
    { numero: 5, texto: "Encontré que las diversas funciones de esta herramienta estaban bien integradas.", positiva: true },
    { numero: 6, texto: "Pensé que había demasiada inconsistencia en esta herramienta.", positiva: false },
    { numero: 7, texto: "Imagino que la mayoría de las personas aprenderían a usar esta herramienta muy rápidamente.", positiva: true },
    { numero: 8, texto: "Encontré que la herramienta era muy tediosa de usar.", positiva: false },
    { numero: 9, texto: "Me sentí muy confiado/a al usar esta herramienta.", positiva: true },
    { numero: 10, texto: "Necesité aprender muchas cosas antes de poder empezar a usar esta herramienta.", positiva: false }
  ];

  var ESCALA = [
    { valor: 1, etiqueta: "Totalmente en desacuerdo" },
    { valor: 2, etiqueta: "En desacuerdo" },
    { valor: 3, etiqueta: "Ni de acuerdo ni en desacuerdo" },
    { valor: 4, etiqueta: "De acuerdo" },
    { valor: 5, etiqueta: "Totalmente de acuerdo" }
  ];

  var STORAGE_KEY = "siarc_sus_respuestas_v1";

  function calcularPuntaje(respuestas) {
    if (!Array.isArray(respuestas) || respuestas.length !== ITEMS.length) {
      throw new Error("La encuesta debe tener las 10 respuestas.");
    }
    var contribuciones = respuestas.map(function (valor, indice) {
      var item = ITEMS[indice];
      if (valor < 1 || valor > 5) {
        throw new Error("Cada respuesta debe estar entre 1 y 5.");
      }
      return item.positiva ? valor - 1 : 5 - valor;
    });
    var total = contribuciones.reduce(function (a, b) { return a + b; }, 0);
    return {
      contribuciones: contribuciones,
      total: total,
      puntaje: total * 2.5
    };
  }

  function interpretar(puntaje) {
    if (puntaje >= 85) {
      return { valoracion: "Excelente", grado: "A", color: "#1f7a3d", referencia: "≥ 85" };
    }
    if (puntaje >= 68) {
      return { valoracion: "Bueno", grado: "B", color: "#2f6fbf", referencia: "68–84,9" };
    }
    if (puntaje >= 50) {
      return { valoracion: "Aceptable", grado: "C", color: "#b7791f", referencia: "50–67,9" };
    }
    return { valoracion: "Deficiente", grado: "D", color: "#b03a2e", referencia: "< 50" };
  }

  function tCritico(df) {
    var tabla = {
      1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
      6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
      11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131,
      16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086,
      21: 2.080, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.060,
      26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042
    };
    return tabla[df] || 1.96;
  }

  function estadisticas(puntajes) {
    var n = puntajes.length;
    if (!n) return null;

    var suma = puntajes.reduce(function (a, b) { return a + b; }, 0);
    var media = suma / n;
    var ordenados = puntajes.slice().sort(function (a, b) { return a - b; });
    var mediana = n % 2 === 1
      ? ordenados[(n - 1) / 2]
      : (ordenados[n / 2 - 1] + ordenados[n / 2]) / 2;
    var varianza = n > 1
      ? puntajes.reduce(function (a, b) { return a + Math.pow(b - media, 2); }, 0) / (n - 1)
      : 0;
    var de = Math.sqrt(varianza);
    var ee = de / Math.sqrt(n);
    var t = tCritico(n - 1);
    var margen = t * ee;

    return {
      n: n,
      media: media,
      mediana: mediana,
      de: de,
      minimo: ordenados[0],
      maximo: ordenados[n - 1],
      ee: ee,
      t: t,
      ic95: [media - margen, media + margen]
    };
  }

  function alfaCronbach(respuestas) {
    var n = respuestas.length;
    var k = ITEMS.length;
    if (n < 2) return null;

    var puntuadas = respuestas.map(function (fila) {
      return fila.map(function (valor, indice) {
        return ITEMS[indice].positiva ? valor : 6 - valor;
      });
    });

    var varianzas = [];
    for (var j = 0; j < k; j++) {
      var columna = puntuadas.map(function (fila) { return fila[j]; });
      var media = columna.reduce(function (a, b) { return a + b; }, 0) / n;
      var varianza = columna.reduce(function (a, b) { return a + Math.pow(b - media, 2); }, 0) / (n - 1);
      varianzas.push(varianza);
    }

    var totales = puntuadas.map(function (fila) {
      return fila.reduce(function (a, b) { return a + b; }, 0);
    });
    var mediaTotal = totales.reduce(function (a, b) { return a + b; }, 0) / n;
    var varianzaTotal = totales.reduce(function (a, b) { return a + Math.pow(b - mediaTotal, 2); }, 0) / (n - 1);

    if (varianzaTotal === 0) return null;
    var sumaVarianzas = varianzas.reduce(function (a, b) { return a + b; }, 0);
    return (k / (k - 1)) * (1 - sumaVarianzas / varianzaTotal);
  }

  function formatear(numero, decimales) {
    if (numero === null || numero === undefined || Number.isNaN(numero)) return "—";
    var d = decimales === undefined ? 2 : decimales;
    return new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    }).format(numero);
  }

  function leerRespuestas() {
    try {
      var crudo = global.localStorage.getItem(STORAGE_KEY);
      if (!crudo) return [];
      var datos = JSON.parse(crudo);
      if (!Array.isArray(datos)) return [];
      return datos.filter(function (registro) {
        return registro && Array.isArray(registro.respuestas) && registro.respuestas.length === ITEMS.length;
      });
    } catch (error) {
      return [];
    }
  }

  function guardarRespuesta(registro) {
    var datos = leerRespuestas();
    datos.push(registro);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
    } catch (error) {
      throw new Error("No se pudo guardar la respuesta en este navegador. Abra la encuesta desde un servidor local (véase README).");
    }
    return datos;
  }

  function borrarRespuestas() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Sin localStorage no hay nada que borrar.
    }
  }

  function escaparCSV(valor) {
    var texto = String(valor === null || valor === undefined ? "" : valor);
    if (/[;"\n\r]/.test(texto)) {
      return '"' + texto.replace(/"/g, '""') + '"';
    }
    return texto;
  }

  function filasCSV(participantes, tipo) {
    var cabecera = [
      "id", "perfil", "dispositivo", "fecha",
      "item1", "item2", "item3", "item4", "item5",
      "item6", "item7", "item8", "item9", "item10",
      "puntaje_sus", "valoracion", "grado", "comentario", "tipo"
    ];
    var filas = participantes.map(function (p) {
      var calculo = calcularPuntaje(p.respuestas);
      var interp = interpretar(calculo.puntaje);
      return [
        p.id, p.perfil, p.dispositivo, p.fecha
      ].concat(p.respuestas, [
        calculo.puntaje.toFixed(2),
        interp.valoracion,
        interp.grado,
        p.comentario || "",
        tipo || p.tipo || "REAL"
      ]);
    });
    return [cabecera].concat(filas);
  }

  function resumenCSV(participantes) {
    var puntajes = participantes.map(function (p) {
      return calcularPuntaje(p.respuestas).puntaje;
    });
    var st = estadisticas(puntajes);
    var alpha = alfaCronbach(participantes.map(function (p) { return p.respuestas; }));
    var global = st ? interpretar(st.media) : null;
    var filas = [
      ["metrica", "valor"],
      ["n", st ? st.n : 0],
      ["media_sus", st ? st.media.toFixed(2) : ""],
      ["mediana_sus", st ? st.mediana.toFixed(2) : ""],
      ["desviacion_estandar", st ? st.de.toFixed(2) : ""],
      ["minimo", st ? st.minimo.toFixed(2) : ""],
      ["maximo", st ? st.maximo.toFixed(2) : ""],
      ["ic95_inferior", st ? st.ic95[0].toFixed(2) : ""],
      ["ic95_superior", st ? st.ic95[1].toFixed(2) : ""],
      ["alfa_cronbach", alpha === null ? "" : alpha.toFixed(3)],
      ["valoracion_media", global ? global.valoracion : ""],
      ["grado_medio", global ? global.grado : ""]
    ];
    return filas;
  }

  function descargarCSV(nombre, filas) {
    var contenido = filas.map(function (fila) {
      return fila.map(escaparCSV).join(";");
    }).join("\r\n");
    var blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  global.SUS = {
    ITEMS: ITEMS,
    ESCALA: ESCALA,
    STORAGE_KEY: STORAGE_KEY,
    calcularPuntaje: calcularPuntaje,
    interpretar: interpretar,
    estadisticas: estadisticas,
    alfaCronbach: alfaCronbach,
    formatear: formatear,
    leerRespuestas: leerRespuestas,
    guardarRespuesta: guardarRespuesta,
    borrarRespuestas: borrarRespuestas,
    filasCSV: filasCSV,
    resumenCSV: resumenCSV,
    descargarCSV: descargarCSV
  };
})(window);
