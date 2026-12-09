# Acervo de pruebas

Datos e imágenes **solo para esta máquina**. Reproducen el catálogo
«COPIA 1. CATÁLOGO - DIEGO DE AGUILAR 1567-1600 (6).xlsx» con 22 documentos.

## Contenido

- `manifiesto.json`: selección de 22 filas del catálogo, tipologías de la hoja
  «Hoja 1» y ruta física calculada de cada documento.
- `storage/repositorio/acervo-pruebas/`: PDF generados a partir de las imágenes
  en `Imagenes-pruebas-doc/`, organizados en la jerarquía de 11 niveles:

  ```
  acervo-pruebas/<siglo>/<fondo>/<escribano>/<año>/<protocolo>/<registro>/<tipología>/<mes>/<primer interesado>/<segundo interesado>.pdf
  ```

  El nombre del PDF usa el segundo interesado del documento (si no existe, usa el
  primero).

- `storage/repositorio/miniaturas-pruebas/`: miniaturas PNG usadas por la
  consulta documental.
- Metadatos cargados en PostgreSQL (`siarc.repositorio`, `fondo`,
  `entidad_escribano`, `protocolo`, `anio_protocolo`, `registro`,
  `titulo_escritura`, `archivo`, `interesado`, `rol_interesado`).

## Regenerar

Desde `backend/`:

```bash
npm run acervo:pruebas
```

El script es idempotente: vuelve a convertir los PDF, actualiza miniaturas y
hace *upsert* de los metadatos sin duplicar registros.

> Requiere PostgreSQL en ejecución y el archivo `backend/.env` con las
> credenciales de `DB_ARA`.
