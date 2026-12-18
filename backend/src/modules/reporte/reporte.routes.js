import { Router } from 'express';
import { manejar } from '../../common/async-handler.js';
import { autenticar } from '../../middlewares/authenticate.js';
import { autorizar, PERFILES } from '../../middlewares/authorize.js';
import * as servicio from './reporte.service.js';

const router = Router();

router.use(autenticar, autorizar(PERFILES.ADMINISTRADOR, PERFILES.ARCHIVISTA));

router.get(
  '/',
  manejar(async (req, res) => {
    res.json(await servicio.obtenerReporte(req.usuario));
  }),
);

router.get(
  '/pdf',
  manejar(async (req, res) => {
    const { nombreArchivo, contenido } = await servicio.generarReportePdf(req.usuario);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    res.setHeader('Content-Length', contenido.length);
    res.setHeader('Cache-Control', 'no-store');
    res.end(contenido);
  }),
);

export default router;
