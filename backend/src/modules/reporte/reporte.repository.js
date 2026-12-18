import { consultar } from '../../config/database.js';

export async function obtenerListaUsuariosReporte() {
  const { rows } = await consultar(`
    SELECT u.id,
           u.nombre_usuario,
           u.correo,
           u.perfil,
           u.estado,
           u.nombres,
           u.apellidos,
           u.fecha_creacion,
           (SELECT MAX(s.fecha_creacion)
              FROM sesion s
             WHERE s.id_usuario = u.id) AS ultimo_acceso
      FROM usuario u
     ORDER BY u.id
  `);
  return rows.map((fila) => ({
    id: fila.id,
    nombreUsuario: fila.nombre_usuario,
    correo: fila.correo,
    perfil: fila.perfil,
    estado: fila.estado,
    nombreCompleto: `${fila.nombres ?? ''} ${fila.apellidos ?? ''}`.trim(),
    fechaCreacion: fila.fecha_creacion instanceof Date
      ? fila.fecha_creacion.toISOString()
      : fila.fecha_creacion,
    ultimoAcceso: fila.ultimo_acceso instanceof Date
      ? fila.ultimo_acceso.toISOString()
      : fila.ultimo_acceso,
  }));
}
