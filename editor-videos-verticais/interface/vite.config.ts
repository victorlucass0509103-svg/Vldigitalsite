import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
const alvo = `http://localhost:${process.env.EDITOR_PORTA ?? 4580}`;
export default defineConfig({
  root: import.meta.dirname, plugins: [react()], base: '/',
  build: { outDir: path.join(import.meta.dirname, '../programa/interface'), emptyOutDir: true, assetsDir: 'partes', target: 'es2022', chunkSizeWarningLimit: 1200 },
  server: { port: 4590, strictPort: true, fs: { allow: ['..'] }, proxy: { '/api': { target: alvo, changeOrigin: true, configure: (p) => p.on('proxyReq', (r) => { r.removeHeader('origin'); }) }, '/recursos': { target: alvo, changeOrigin: true } } },
});
