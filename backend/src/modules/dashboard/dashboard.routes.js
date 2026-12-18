import { Router } from 'express';
import { manejar } from '../../common/async-handler.js';
import { autenticar } from '../../middlewares/authenticate.js';
import { autorizar, PERFILES } from '../../middlewares/authorize.js';
import * as servicio from './dashboard.service.js';

const router = Router();

router.use(
  autenticar,
  autorizar(PERFILES.ADMINISTRADOR, PERFILES.ARCHIVISTA, PERFILES.USUARIO_EXTERNO),
);

router.get(
  '/',
  manejar(async (req, res) => {
    res.json(await servicio.obtenerDashboard(req.usuario));
  }),
);

export default router;
