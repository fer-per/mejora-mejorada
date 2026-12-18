import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rutaWorkerPdf = fileURLToPath(
  new URL('./node_modules/pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url),
);
const codigoWorkerPdf = readFileSync(rutaWorkerPdf);
const hashWorkerPdf = createHash('sha256').update(codigoWorkerPdf).digest('hex').slice(0, 8);
const archivoWorkerPdf = `assets/pdf.worker.min-${hashWorkerPdf}.js`;
const idModuloWorkerPdf = '\0worker-pdf-url';

function pluginWorkerPdf() {
  return {
    name: 'worker-pdf-como-js',
    resolveId(id) {
      if (id === 'virtual:worker-pdf-url') return idModuloWorkerPdf;
      return null;
    },
    load(id) {
      if (id === idModuloWorkerPdf) {
        return `export default ${JSON.stringify(`/${archivoWorkerPdf}`)};`;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use(`/${archivoWorkerPdf}`, (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.end(codigoWorkerPdf);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: archivoWorkerPdf,
        source: codigoWorkerPdf,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), pluginWorkerPdf()],
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
