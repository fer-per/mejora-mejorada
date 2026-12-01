(function () {
  "use strict";

  var form = document.getElementById("form-sus");
  var contenedorItems = document.getElementById("items");
  var progreso = document.getElementById("progreso");
  var mensajeError = document.getElementById("mensaje-error");
  var resultado = document.getElementById("resultado");
  var consentimiento = document.getElementById("consentimiento");
  var botonOtra = document.getElementById("btn-otra");

  function escaparHTML(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderizarItems() {
    contenedorItems.innerHTML = SUS.ITEMS.map(function (item) {
      var opciones = SUS.ESCALA.map(function (opcion) {
        return [
          '<label class="opcion" title="' + escaparHTML(opcion.etiqueta) + '">',
          '  <input type="radio" name="item-' + item.numero + '" value="' + opcion.valor + '"' +
               (opcion.valor === 1 ? " required" : "") + '>',
          '  <span class="opcion-numero">' + opcion.valor + '</span>',
          '  <span class="sr-only">' + escaparHTML(opcion.etiqueta) + '</span>',
          '</label>'
        ].join("");
      }).join("");

      return [
        '<div class="item" data-numero="' + item.numero + '">',
        '  <div class="item-cabecera">',
        '    <span class="item-numero">' + item.numero + '</span>',
        '    <p id="item-' + item.numero + '-texto">' + escaparHTML(item.texto) + '</p>',
        '  </div>',
        '  <div class="escala" role="radiogroup" aria-labelledby="item-' + item.numero + '-texto" aria-required="true">',
        opciones,
        '  </div>',
        '</div>'
      ].join("");
    }).join("");
  }

  function respuestasSeleccionadas() {
    var seleccionadas = 0;
    SUS.ITEMS.forEach(function (item) {
      if (form.querySelector('input[name="item-' + item.numero + '"]:checked')) {
        seleccionadas += 1;
      }
    });
    return seleccionadas;
  }

  function actualizarProgreso() {
    progreso.textContent = respuestasSeleccionadas() + " / " + SUS.ITEMS.length + " respondidas";
    form.querySelectorAll(".item").forEach(function (elemento) {
      var numero = elemento.getAttribute("data-numero");
      if (form.querySelector('input[name="item-' + numero + '"]:checked')) {
        elemento.classList.remove("faltante");
      }
    });
  }

  function mostrarError(texto) {
    mensajeError.textContent = texto;
    mensajeError.hidden = false;
    mensajeError.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function limpiarError() {
    mensajeError.hidden = true;
    mensajeError.textContent = "";
  }

  function generarCodigo() {
    var ahora = new Date();
    var fecha = ahora.toISOString().slice(0, 10).replace(/-/g, "");
    var azar = Math.floor(Math.random() * 9000 + 1000);
    return "P-" + fecha + "-" + azar;
  }

  function mostrarResultado(registro) {
    form.hidden = true;
    resultado.hidden = false;
    document.getElementById("puntaje-valor").textContent = SUS.formatear(registro.puntaje, 2);
    var interpretacion = SUS.interpretar(registro.puntaje);
    document.getElementById("puntaje-valoracion").textContent =
      interpretacion.valoracion + " (grado " + interpretacion.grado + ")";
    resultado.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function reiniciarFormulario() {
    form.reset();
    document.getElementById("fecha").value = new Date().toISOString().slice(0, 10);
    form.querySelectorAll(".item").forEach(function (elemento) {
      elemento.classList.remove("faltante");
    });
    actualizarProgreso();
    limpiarError();
    resultado.hidden = true;
    form.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  form.addEventListener("change", function () {
    actualizarProgreso();
    if (mensajeError && !mensajeError.hidden) limpiarError();
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    limpiarError();

    var respuestas = [];
    var faltantes = [];

    SUS.ITEMS.forEach(function (item) {
      var marcada = form.querySelector('input[name="item-' + item.numero + '"]:checked');
      if (marcada) {
        respuestas.push(Number(marcada.value));
      } else {
        respuestas.push(null);
        faltantes.push(item.numero);
      }
    });

    form.querySelectorAll(".item").forEach(function (elemento) {
      elemento.classList.remove("faltante");
    });

    if (faltantes.length) {
      faltantes.forEach(function (numero) {
        var elemento = form.querySelector('.item[data-numero="' + numero + '"]');
        if (elemento) elemento.classList.add("faltante");
      });
      mostrarError("Faltan " + faltantes.length + " respuesta(s). Complete todas las preguntas del cuestionario SUS.");
      var primero = form.querySelector('.item[data-numero="' + faltantes[0] + '"]');
      if (primero) primero.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    var perfil = document.getElementById("perfil").value;
    var dispositivo = document.getElementById("dispositivo").value;
    var fecha = document.getElementById("fecha").value;

    if (!perfil) {
      mostrarError("Seleccione su perfil.");
      return;
    }
    if (!dispositivo) {
      mostrarError("Seleccione el dispositivo utilizado.");
      return;
    }
    if (!fecha) {
      mostrarError("Indique la fecha de la encuesta.");
      return;
    }
    if (!consentimiento.checked) {
      mostrarError("Debe aceptar el consentimiento informado para enviar la respuesta.");
      return;
    }

    var codigo = document.getElementById("participante").value.trim() || generarCodigo();
    var comentario = document.getElementById("comentario").value.trim();

    var existentes = SUS.leerRespuestas();
    var repetido = existentes.some(function (registro) {
      return String(registro.id).toLowerCase() === codigo.toLowerCase();
    });
    if (repetido) {
      mostrarError("El código «" + codigo + "» ya tiene una respuesta registrada. Use otro código.");
      return;
    }

    var calculo;
    try {
      calculo = SUS.calcularPuntaje(respuestas);
    } catch (error) {
      mostrarError(error.message);
      return;
    }

    var interpretacion = SUS.interpretar(calculo.puntaje);
    var registro = {
      id: codigo,
      perfil: perfil,
      dispositivo: dispositivo,
      fecha: fecha,
      respuestas: respuestas,
      comentario: comentario,
      puntaje: calculo.puntaje,
      valoracion: interpretacion.valoracion,
      grado: interpretacion.grado,
      tipo: "REAL",
      creado: new Date().toISOString()
    };

    try {
      SUS.guardarRespuesta(registro);
    } catch (error) {
      mostrarError(error.message);
      return;
    }

    mostrarResultado(registro);
  });

  botonOtra.addEventListener("click", reiniciarFormulario);

  // Inicio
  document.getElementById("fecha").value = new Date().toISOString().slice(0, 10);
  renderizarItems();
  actualizarProgreso();
})();
