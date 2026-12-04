import { useId } from 'react';
import { colorSerie, colorConservacion, etiquetaMes, formatearNumero } from '../utils.js';

function Vacio({ mensaje = 'Sin datos para mostrar.' }) {
  return <p className="dash-vacio">{mensaje}</p>;
}

export function GraficoBarras({ datos = [], sufijo = '' }) {
  const total = datos.reduce((acumulado, fila) => acumulado + (Number(fila.valor) || 0), 0);
  if (!datos.length || total === 0) {
    return <Vacio mensaje="Aún no hay documentos registrados por año." />;
  }

  const ancho = Math.max(560, datos.length * 34);
  const alto = 230;
  const margen = { arriba: 18, derecha: 14, abajo: 36, izquierda: 46 };
  const areaAncho = ancho - margen.izquierda - margen.derecha;
  const areaAlto = alto - margen.arriba - margen.abajo;
  const maximo = Math.max(...datos.map((fila) => Number(fila.valor) || 0), 1);
  const anchoBarra = Math.min(26, (areaAncho / datos.length) * 0.62);
  const paso = Math.ceil(datos.length / 9);

  const lineas = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="dash-chart-scroll">
      <svg
        className="dash-chart"
        viewBox={`0 0 ${ancho} ${alto}`}
        role="img"
        aria-label="Documentos por año"
        style={{ minWidth: `${ancho}px` }}
      >
        {lineas.map((fraccion) => {
          const y = margen.arriba + areaAlto * (1 - fraccion);
          return (
            <g key={fraccion}>
              <line
                x1={margen.izquierda}
                x2={ancho - margen.derecha}
                y1={y}
                y2={y}
                className="dash-chart-grid"
              />
              <text x={margen.izquierda - 8} y={y + 4} className="dash-chart-eje" textAnchor="end">
                {formatearNumero(Math.round(maximo * fraccion))}
              </text>
            </g>
          );
        })}

        {datos.map((fila, indice) => {
          const valor = Number(fila.valor) || 0;
          const altoBarra = (valor / maximo) * areaAlto;
          const x = margen.izquierda + (indice + 0.5) * (areaAncho / datos.length) - anchoBarra / 2;
          const y = margen.arriba + areaAlto - altoBarra;
          return (
            <g key={fila.etiqueta}>
              <title>{`${fila.etiqueta}: ${formatearNumero(valor)}${sufijo}`}</title>
              <rect
                x={x}
                y={y}
                width={anchoBarra}
                height={Math.max(altoBarra, valor > 0 ? 2 : 0)}
                rx={3}
                className="dash-chart-barra"
              />
              {indice % paso === 0 && (
                <text
                  x={x + anchoBarra / 2}
                  y={alto - 14}
                  className="dash-chart-eje"
                  textAnchor="middle"
                >
                  {fila.etiqueta}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function GraficoArea({ datos = [] }) {
  const id = useId().replace(/:/g, '');
  const total = datos.reduce((acumulado, fila) => acumulado + (Number(fila.total) || 0), 0);
  if (!datos.length || total === 0) {
    return <Vacio mensaje="Sin ingresos registrados en los últimos 12 meses." />;
  }

  const ancho = 660;
  const alto = 220;
  const margen = { arriba: 18, derecha: 16, abajo: 34, izquierda: 44 };
  const areaAncho = ancho - margen.izquierda - margen.derecha;
  const areaAlto = alto - margen.arriba - margen.abajo;
  const maximo = Math.max(...datos.map((fila) => Number(fila.total) || 0), 1);
  const base = margen.arriba + areaAlto;

  const puntos = datos.map((fila, indice) => {
    const x = margen.izquierda + (datos.length === 1 ? areaAncho / 2 : (indice / (datos.length - 1)) * areaAncho);
    const y = base - ((Number(fila.total) || 0) / maximo) * areaAlto;
    return { ...fila, x, y };
  });

  const linea = puntos.map((punto, indice) => `${indice === 0 ? 'M' : 'L'}${punto.x},${punto.y}`).join(' ');
  const area = `${linea} L${puntos[puntos.length - 1].x},${base} L${puntos[0].x},${base} Z`;
  const paso = Math.ceil(datos.length / 6);

  return (
    <svg
      className="dash-chart"
      viewBox={`0 0 ${ancho} ${alto}`}
      role="img"
      aria-label="Ingresos de documentos en los últimos doce meses"
    >
      <defs>
        <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6d1a1d" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6d1a1d" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((fraccion) => {
        const y = margen.arriba + areaAlto * (1 - fraccion);
        return (
          <g key={fraccion}>
            <line
              x1={margen.izquierda}
              x2={ancho - margen.derecha}
              y1={y}
              y2={y}
              className="dash-chart-grid"
            />
            <text x={margen.izquierda - 8} y={y + 4} className="dash-chart-eje" textAnchor="end">
              {formatearNumero(Math.round(maximo * fraccion))}
            </text>
          </g>
        );
      })}

      <path d={area} fill={`url(#area-${id})`} />
      <path d={linea} className="dash-chart-linea" />

      {puntos.map((punto, indice) => (
        <g key={punto.periodo}>
          <title>{`${etiquetaMes(punto.periodo)} ${punto.periodo.slice(0, 4)}: ${formatearNumero(punto.total)}`}</title>
          <circle cx={punto.x} cy={punto.y} r={3.4} className="dash-chart-punto" />
          {indice % paso === 0 && (
            <text x={punto.x} y={alto - 12} className="dash-chart-eje" textAnchor="middle">
              {etiquetaMes(punto.periodo)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function GraficoDonut({ datos = [] }) {
  const total = datos.reduce((acumulado, fila) => acumulado + (Number(fila.total) || 0), 0);
  if (!total) {
    return <Vacio mensaje="Sin tipologías documentales registradas." />;
  }

  const radio = 54;
  const grosor = 19;
  const circunferencia = 2 * Math.PI * radio;
  let acumulado = 0;

  return (
    <div className="dash-donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="Distribución por tipología documental">
        <circle cx="80" cy="80" r={radio} fill="none" stroke="#ece9e2" strokeWidth={grosor} />
        <g transform="rotate(-90 80 80)">
          {datos.map((fila, indice) => {
            const valor = Number(fila.total) || 0;
            const longitud = (valor / total) * circunferencia;
            const segmento = (
              <circle
                key={fila.etiqueta}
                cx="80"
                cy="80"
                r={radio}
                fill="none"
                stroke={colorSerie(indice)}
                strokeWidth={grosor}
                strokeDasharray={`${Math.max(longitud - 2, 0)} ${circunferencia - Math.max(longitud - 2, 0)}`}
                strokeDashoffset={-acumulado}
                strokeLinecap="butt"
              >
                <title>{`${fila.etiqueta}: ${formatearNumero(valor)}`}</title>
              </circle>
            );
            acumulado += longitud;
            return segmento;
          })}
        </g>
        <text x="80" y="76" textAnchor="middle" className="dash-donut-total">
          {formatearNumero(total)}
        </text>
        <text x="80" y="92" textAnchor="middle" className="dash-donut-etiqueta">
          documentos
        </text>
      </svg>

      <ul className="dash-leyenda">
        {datos.map((fila, indice) => (
          <li key={fila.etiqueta}>
            <span className="dash-leyenda-color" style={{ background: colorSerie(indice) }} />
            <span className="dash-leyenda-texto" title={fila.etiqueta}>
              {fila.etiqueta}
            </span>
            <span className="dash-leyenda-valor">
              {formatearNumero(fila.total)}
              <span className="dash-leyenda-pct">
                {Math.round((Number(fila.total) / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarraConservacion({ datos = [] }) {
  const total = datos.reduce((acumulado, fila) => acumulado + (Number(fila.total) || 0), 0);
  if (!total) {
    return <Vacio mensaje="Sin documentos para evaluar conservación." />;
  }

  return (
    <div className="dash-conservacion">
      <div className="dash-conservacion-barra" role="img" aria-label="Distribución por estado de conservación">
        {datos.map((fila) => {
          const valor = Number(fila.total) || 0;
          return (
            <span
              key={fila.etiqueta}
              style={{
                width: `${(valor / total) * 100}%`,
                background: colorConservacion(fila.etiqueta),
              }}
              title={`${fila.etiqueta}: ${formatearNumero(valor)}`}
            />
          );
        })}
      </div>
      <ul className="dash-conservacion-leyenda">
        {datos.map((fila) => (
          <li key={fila.etiqueta}>
            <span className="dash-leyenda-color" style={{ background: colorConservacion(fila.etiqueta) }} />
            <span>{fila.etiqueta}</span>
            <strong>{formatearNumero(fila.total)}</strong>
            <span className="dash-leyenda-pct">
              {Math.round((Number(fila.total) / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarrasHorizontales({ datos = [], vacio = 'Sin datos para mostrar.' }) {
  if (!datos.length) {
    return <Vacio mensaje={vacio} />;
  }
  const maximo = Math.max(...datos.map((fila) => Number(fila.total) || 0), 1);

  return (
    <ul className="dash-barras-h">
      {datos.map((fila, indice) => (
        <li key={fila.etiqueta}>
          <div className="dash-barras-h-cabecera">
            <span className="dash-barras-h-etiqueta" title={fila.etiqueta}>
              {fila.etiqueta}
            </span>
            <span className="dash-barras-h-valor">{formatearNumero(fila.total)}</span>
          </div>
          <div className="dash-barras-h-pista">
            <span
              style={{
                width: `${Math.max(((Number(fila.total) || 0) / maximo) * 100, 2)}%`,
                background: colorSerie(indice),
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
