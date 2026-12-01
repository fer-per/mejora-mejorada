(function () {
  "use strict";

  var estado = { fuente: "local" };
  var datos = [];

  var botonLocal = document.getElementById("btn-fuente-local");
  var botonSim = document.getElementById("btn-fuente-sim");
  var banner = document.getElementById("banner-simulacion");
  var sinDatos = document.getElementById("sin-datos");
  var panel = document.getElementById("panel-resultados");
  var fuenteActual = document.getElementById("fuente-actual");
  var notaPie = document.getElementById("nota-pie");

  function escaparHTML(texto) {
    return String(texto === null || texto === undefined ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function obtenerDatos() {
    if (estado.fuente === "sim") {
      var simulacion = window.DATOS_SIMULADOS;
      if (!simulacion || !Array.isArray(simulacion.participantes)) return [];
      return simulacion.participantes.map(function (p) {
        return Object.assign({}, p, { tipo: "SIMULACION" });
      });
    }
    return SUS.leerRespuestas().map(function (p) {
      return Object.assign({}, p, { tipo: "REAL" });
    });
  }

  function preparar(registros) {
    return registros.map(function (p) {
      var calculo = SUS.calcularPuntaje(p.respuestas);
      var interp = SUS.interpretar(calculo.puntaje);
      return Object.assign({}, p, {
        puntaje: calculo.puntaje,
        total: calculo.total,
        contribuciones: calculo.contribuciones,
        valoracion: interp.valoracion,
        grado: interp.grado,
        color: interp.color
      });
    });
  }

  function renderizarResumen() {
    var puntajes = datos.map(function (d) { return d.puntaje; });
    var st = SUS.estadisticas(puntajes);
    var alpha = SUS.alfaCronbach(datos.map(function (d) { return d.respuestas; }));
    var global = SUS.interpretar(st.media);

    document.getElementById("res-n").textContent = st.n;
    document.getElementById("res-media").textContent = SUS.formatear(st.media);
    document.getElementById("res-mediana").textContent = SUS.formatear(st.mediana);
    document.getElementById("res-de").textContent = SUS.formatear(st.de);
    document.getElementById("res-ic").textContent =
      SUS.formatear(st.ic95[0]) + " – " + SUS.formatear(st.ic95[1]);
    document.getElementById("res-alfa").textContent = alpha === null ? "—" : SUS.formatear(alpha, 3);

    var insignia = document.getElementById("res-valoracion");
    insignia.textContent = global.valoracion + " · " + global.grado;
    insignia.style.backgroundColor = global.color;
    insignia.style.color = "#ffffff";

    fuenteActual.textContent = estado.fuente === "sim"
      ? "Fuente: simulación sintética de " + st.n + " participantes (semilla " + (window.DATOS_SIMULADOS.meta ? window.DATOS_SIMULADOS.meta.semilla : "—") + ")."
      : "Fuente: " + st.n + " respuesta(s) guardada(s) en este navegador.";
    notaPie.textContent = estado.fuente === "sim"
      ? "Vista de simulación: los datos no son reales."
      : "Los datos se almacenan solo en este navegador (localStorage).";
  }

  function renderizarTabla() {
    var cuerpo = document.getElementById("tabla-participantes");
    cuerpo.innerHTML = datos.map(function (d) {
      return [
        "<tr>",
        "  <td>" + escaparHTML(d.id) + "</td>",
        "  <td>" + escaparHTML(d.perfil) + "</td>",
        "  <td>" + escaparHTML(d.dispositivo) + "</td>",
        "  <td>" + escaparHTML(d.fecha) + "</td>",
        '  <td class="numero"><strong>' + SUS.formatear(d.puntaje) + "</strong></td>",
        '  <td><span class="insignia" style="background:' + d.color + '">' +
             escaparHTML(d.valoracion) + " (" + escaparHTML(d.grado) + ")</span></td>",
        "</tr>"
      ].join("");
    }).join("");
  }

  function renderizarGrafico() {
    var contenedor = document.getElementById("grafico");
    var barras = datos.map(function (d) {
      var altura = Math.max(2, Math.min(100, d.puntaje));
      return [
        '<div class="barra-col" title="' + escaparHTML(d.id) + ": " + SUS.formatear(d.puntaje) + ' / 100">',
        '  <div class="barra" style="height:' + altura + "%;background:" + d.color + '">',
        '    <span class="barra-valor">' + SUS.formatear(d.puntaje, 1) + "</span>",
        "  </div>",
        "</div>"
      ].join("");
    }).join("");

    var etiquetas = datos.map(function (d) {
      return "<span>" + escaparHTML(d.id) + "</span>";
    }).join("");

    contenedor.innerHTML = [
      '<div class="grafico-area">',
      '  <div class="linea-referencia" style="bottom:68%"><span>68</span></div>',
      '  <div class="linea-referencia linea-excelente" style="bottom:85%"><span>85</span></div>',
      '  <div class="barras" style="min-width:' + Math.max(320, datos.length * 64) + 'px">' + barras + "</div>",
      "</div>",
      '<div class="etiquetas" style="min-width:' + Math.max(320, datos.length * 64) + 'px">' + etiquetas + "</div>"
    ].join("");
  }

  function renderizarItems() {
    var cuerpo = document.getElementById("tabla-items");
    cuerpo.innerHTML = SUS.ITEMS.map(function (item) {
      var valores = datos.map(function (d) { return d.respuestas[item.numero - 1]; });
      var media = valores.reduce(function (a, b) { return a + b; }, 0) / valores.length;
      var varianza = valores.length > 1
        ? valores.reduce(function (a, b) { return a + Math.pow(b - media, 2); }, 0) / (valores.length - 1)
        : 0;
      var de = Math.sqrt(varianza);
      var ajustada = item.positiva ? media - 1 : 5 - media;

      return [
        "<tr>",
        "  <td>" + item.numero + "</td>",
        "  <td>" + escaparHTML(item.texto) + "</td>",
        '  <td><span class="insignia ' + (item.positiva ? "insignia-positiva" : "insignia-negativa") + '">' +
             (item.positiva ? "Positivo" : "Negativo") + "</span></td>",
        '  <td class="numero">' + SUS.formatear(media) + "</td>",
        '  <td class="numero">' + SUS.formatear(de) + "</td>",
        '  <td class="numero"><strong>' + SUS.formatear(ajustada) + "</strong></td>",
        "</tr>"
      ].join("");
    }).join("");
  }

  function renderizarComentarios() {
    var seccion = document.getElementById("seccion-comentarios");
    var contenedor = document.getElementById("comentarios");
    var conComentario = datos.filter(function (d) {
      return d.comentario && String(d.comentario).trim();
    });

    if (!conComentario.length) {
      seccion.hidden = true;
      contenedor.innerHTML = "";
      return;
    }

    seccion.hidden = false;
    contenedor.innerHTML = conComentario.map(function (d) {
      return [
        '<blockquote class="comentario">',
        "  <p>" + escaparHTML(d.comentario) + "</p>",
        "  <footer>" + escaparHTML(d.id) + " · " + escaparHTML(d.perfil) +
             (estado.fuente === "sim" ? " · comentario simulado" : "") + "</footer>",
        "</blockquote>"
      ].join("");
    }).join("");
  }

  function renderizar() {
    datos = preparar(obtenerDatos());

    botonLocal.classList.toggle("activo", estado.fuente === "local");
    botonSim.classList.toggle("activo", estado.fuente === "sim");
    banner.hidden = estado.fuente !== "sim";

    if (!datos.length) {
      sinDatos.hidden = false;
      panel.hidden = true;
      fuenteActual.textContent = "";
      notaPie.textContent = "";
      return;
    }

    sinDatos.hidden = true;
    panel.hidden = false;

    renderizarResumen();
    renderizarTabla();
    renderizarGrafico();
    renderizarItems();
    renderizarComentarios();
  }

  function exportarRespuestas() {
    if (!datos.length) {
      window.alert("No hay datos para exportar.");
      return;
    }
    var tipo = estado.fuente === "sim" ? "SIMULACION" : "REAL";
    var nombre = estado.fuente === "sim" ? "resultados-sus-simulacion.csv" : "resultados-sus.csv";
    SUS.descargarCSV(nombre, SUS.filasCSV(datos, tipo));
  }

  function exportarResumen() {
    if (!datos.length) {
      window.alert("No hay datos para exportar.");
      return;
    }
    var nombre = estado.fuente === "sim" ? "resumen-sus-simulacion.csv" : "resumen-sus.csv";
    SUS.descargarCSV(nombre, SUS.resumenCSV(datos));
  }

  function borrarDatos() {
    if (estado.fuente === "sim") {
      window.alert("La simulación es de solo lectura. Cambie a «Respuestas locales» para borrar datos reales.");
      return;
    }
    if (!datos.length) {
      window.alert("No hay datos locales para borrar.");
      return;
    }
    if (window.confirm("¿Borrar todas las respuestas guardadas en este navegador? Esta acción no se puede deshacer.")) {
      SUS.borrarRespuestas();
      renderizar();
    }
  }

  botonLocal.addEventListener("click", function () {
    estado.fuente = "local";
    renderizar();
  });

  botonSim.addEventListener("click", function () {
    estado.fuente = "sim";
    renderizar();
  });

  var botonCargarSim = document.getElementById("btn-cargar-sim");
  if (botonCargarSim) {
    botonCargarSim.addEventListener("click", function () {
      estado.fuente = "sim";
      renderizar();
    });
  }

  document.getElementById("btn-exportar").addEventListener("click", exportarRespuestas);
  document.getElementById("btn-exportar-resumen").addEventListener("click", exportarResumen);
  document.getElementById("btn-imprimir").addEventListener("click", function () { window.print(); });
  document.getElementById("btn-borrar").addEventListener("click", borrarDatos);

  // Permite abrir la simulación directamente: resultados.html?sim=1
  var parametros = new URLSearchParams(window.location.search);
  if (parametros.get("sim") === "1") {
    estado.fuente = "sim";
  }

  renderizar();
})();
