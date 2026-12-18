import { consultar } from '../../config/database.js';

export async function obtenerSistema() {
  const { rows: sistema } = await consultar(`
    SELECT
      current_database()                                                        AS base,
      current_schema()                                                          AS esquema,
      current_setting('server_version')                                         AS version,
      pg_database_size(current_database())                                      AS tamano_bytes,
      pg_postmaster_start_time()                                                AS inicio,
      EXTRACT(EPOCH FROM (now() - pg_postmaster_start_time()))::bigint          AS uptime_segundos,
      (SELECT count(*)::int FROM pg_stat_activity
        WHERE datname = current_database())                                     AS conexiones,
      (SELECT count(*)::int FROM pg_stat_activity
        WHERE datname = current_database() AND state = 'active')                AS consultas_activas,
      current_setting('max_connections')::int                                   AS max_conexiones,
      (SELECT count(*)::int
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = current_schema() AND c.relkind = 'r')                 AS tablas,
      (SELECT count(*)::int FROM pg_indexes WHERE schemaname = current_schema()) AS indices
  `);

  const { rows: estadisticas } = await consultar(`
    SELECT
      COALESCE(ROUND(100.0 * SUM(blks_hit) / NULLIF(SUM(blks_hit) + SUM(blks_read), 0), 2), 0) AS cache_hit,
      COALESCE(SUM(xact_commit), 0)::bigint     AS commits,
      COALESCE(SUM(xact_rollback), 0)::bigint   AS rollbacks,
      COALESCE(SUM(tup_returned), 0)::bigint    AS tuplas_leidas,
      COALESCE(SUM(tup_fetched), 0)::bigint     AS tuplas_obtenidas
      FROM pg_stat_database
     WHERE datname = current_database()
  `);

  return { ...sistema[0], ...estadisticas[0] };
}

export async function obtenerAcervo() {
  const { rows } = await consultar(`
    SELECT
      (SELECT COUNT(*)::int FROM archivo WHERE anulado = false)                    AS documentos,
      (SELECT COUNT(*)::int FROM archivo WHERE anulado = true)                     AS anulados,
      (SELECT COUNT(*)::int FROM titulo_escritura)                                 AS titulos,
      (SELECT COUNT(*)::int FROM interesado)                                       AS interesados,
      (SELECT COUNT(*)::int FROM rol_interesado)                                   AS roles,
      (SELECT COUNT(*)::int FROM registro)                                         AS registros,
      (SELECT COUNT(*)::int FROM anio_protocolo)                                   AS anios,
      (SELECT COUNT(*)::int FROM protocolo)                                        AS protocolos,
      (SELECT COUNT(*)::int FROM entidad_escribano)                                AS escribanos,
      (SELECT COUNT(*)::int FROM fondo)                                            AS fondos,
      (SELECT COUNT(*)::int FROM repositorio)                                      AS repositorios,
      (SELECT COUNT(*)::int FROM historial_cambio)                                 AS cambios,
      (SELECT COUNT(*)::int FROM archivo
        WHERE anulado = false AND ruta_archivo IS NOT NULL)                        AS digitalizados,
      (SELECT COUNT(*)::int FROM archivo
        WHERE anulado = false AND ruta_archivo IS NULL)                            AS sin_archivo,
      (SELECT COALESCE(SUM(tamano_bytes), 0)::bigint FROM archivo
        WHERE anulado = false)                                                     AS tamano_bytes,
      (SELECT MIN(fecha_produccion) FROM archivo WHERE anulado = false)            AS desde,
      (SELECT MAX(fecha_produccion) FROM archivo WHERE anulado = false)            AS hasta
  `);

  return rows[0];
}

export async function obtenerUsuarios() {
  const { rows: resumen } = await consultar(`
    SELECT
      COUNT(*)::int                                              AS total,
      COUNT(*) FILTER (WHERE estado = 'ACTIVO')::int             AS activos,
      COUNT(*) FILTER (WHERE estado = 'INACTIVO')::int           AS inactivos,
      COUNT(*) FILTER (WHERE bloqueado_hasta > now())::int       AS bloqueados
      FROM usuario
  `);

  const { rows: porPerfil } = await consultar(`
    SELECT perfil AS etiqueta, COUNT(*)::int AS total
      FROM usuario
     GROUP BY perfil
     ORDER BY total DESC
  `);

  const { rows: sesiones } = await consultar(`
    SELECT COUNT(*)::int AS activas
      FROM sesion
     WHERE revocada_en IS NULL AND expira_en > now()
  `);

  return { ...resumen[0], sesionesActivas: sesiones[0]?.activas ?? 0, porPerfil };
}

export async function obtenerDocumentosPorAnio() {
  const { rows } = await consultar(`
    SELECT ap.anio AS anio, COUNT(*)::int AS total
      FROM archivo a
      JOIN titulo_escritura te ON te.id = a.id_titulo_escritura
      JOIN registro r ON r.id = te.id_registro
      JOIN anio_protocolo ap ON ap.id = r.id_anio_protocolo
     WHERE a.anulado = false
     GROUP BY ap.anio
     ORDER BY ap.anio
  `);
  return rows.map((fila) => ({ anio: Number(fila.anio), total: fila.total }));
}

export async function obtenerDocumentosPorTipologia(limite = 8) {
  const { rows } = await consultar(
    `SELECT tipologia_documental AS etiqueta, COUNT(*)::int AS total
       FROM archivo
      WHERE anulado = false
      GROUP BY tipologia_documental
      ORDER BY total DESC, etiqueta
      LIMIT $1`,
    [limite],
  );
  return rows;
}

export async function obtenerDocumentosPorConservacion() {
  const { rows } = await consultar(`
    SELECT estado_conservacion AS etiqueta, COUNT(*)::int AS total
      FROM archivo
     WHERE anulado = false
     GROUP BY estado_conservacion
     ORDER BY CASE estado_conservacion
       WHEN 'Bueno' THEN 1
       WHEN 'Regular' THEN 2
       WHEN 'Malo' THEN 3
       ELSE 4
     END
  `);
  return rows;
}

export async function obtenerDocumentosPorFondo(limite = 6) {
  const { rows } = await consultar(
    `SELECT f.denominacion AS etiqueta, COUNT(*)::int AS total
       FROM archivo a
       JOIN titulo_escritura te ON te.id = a.id_titulo_escritura
       JOIN registro r ON r.id = te.id_registro
       JOIN anio_protocolo ap ON ap.id = r.id_anio_protocolo
       JOIN protocolo p ON p.id = ap.id_protocolo
       JOIN fondo f ON f.id = p.id_fondo
      WHERE a.anulado = false
      GROUP BY f.denominacion
      ORDER BY total DESC, f.denominacion
      LIMIT $1`,
    [limite],
  );
  return rows;
}

export async function obtenerDocumentosPorSerie(limite = 6) {
  const { rows } = await consultar(
    `SELECT COALESCE(NULLIF(serie, ''), 'Sin serie') AS etiqueta, COUNT(*)::int AS total
       FROM archivo
      WHERE anulado = false
      GROUP BY 1
      ORDER BY total DESC, etiqueta
      LIMIT $1`,
    [limite],
  );
  return rows;
}

export async function obtenerIngresosPorMes() {
  const { rows } = await consultar(`
    SELECT to_char(date_trunc('month', fecha_carga), 'YYYY-MM') AS periodo,
           COUNT(*)::int AS total
      FROM archivo
     WHERE anulado = false
       AND fecha_carga >= date_trunc('month', now()) - INTERVAL '11 months'
     GROUP BY 1
     ORDER BY 1
  `);
  return rows;
}

export async function obtenerTablasDestacadas(limite = 8) {
  const { rows } = await consultar(
    `SELECT c.relname AS nombre,
            pg_total_relation_size(c.oid) AS tamano_bytes,
            GREATEST(c.reltuples, 0)::bigint AS filas,
            (SELECT COUNT(*)::int FROM pg_index i WHERE i.indrelid = c.oid) AS indices
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = current_schema() AND c.relkind = 'r'
      ORDER BY pg_total_relation_size(c.oid) DESC
      LIMIT $1`,
    [limite],
  );
  return rows;
}

export async function obtenerActividadHoy() {
  const { rows } = await consultar(`
    SELECT
      COUNT(*) FILTER (WHERE fecha_hora::date = current_date)::int                    AS hoy,
      COUNT(*) FILTER (WHERE fecha_hora >= now() - INTERVAL '7 days')::int            AS semana,
      COUNT(*) FILTER (WHERE tipo_accion = 'INICIO_SESION_EXITOSO'
                         AND fecha_hora::date = current_date)::int                    AS sesiones_hoy,
      COUNT(*) FILTER (WHERE tipo_accion LIKE 'INICIO_SESION_FALLIDO%'
                         AND fecha_hora::date = current_date)::int                    AS fallos_hoy
      FROM registro_auditoria
  `);
  return rows[0];
}

export async function obtenerActividadReciente(limite = 8) {
  const { rows } = await consultar(
    `SELECT ra.id,
            ra.tipo_accion,
            ra.descripcion,
            ra.fecha_hora,
            u.nombre_usuario,
            u.nombres,
            u.apellidos
       FROM registro_auditoria ra
       LEFT JOIN usuario u ON u.id = ra.id_usuario
      ORDER BY ra.fecha_hora DESC, ra.id DESC
      LIMIT $1`,
    [limite],
  );
  return rows;
}
