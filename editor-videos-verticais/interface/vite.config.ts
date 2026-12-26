import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
const alvo = `http://localhost:${process.env.EDITOR_PORTA ?? 4580}`;
// Dois modos: o programa do computador (padrão) e a versão para iPhone (“navegador”), que roda inteira no Safari.
export default defineConfig(({ mode }) => {
  const navegador = mode === 'navegador';
  return {
    root: import.meta.dirname, plugins: [react()],
    base: navegador ? './' : '/',
    define: { 'import.meta.env.VITE_MODO': JSON.stringify(navegador ? 'navegador' : 'servidor') },
    build: { outDir: path.join(import.meta.dirname, navegador ? '../versao-iphone' : '../programa/interface'), emptyOutDir: true, assetsDir: 'partes', target: 'es2022', chunkSizeWarningLimit: 1200 },
    server: { port: 4590, strictPort: true, fs: { allow: ['..'] }, proxy: { '/api': { target: alvo, changeOrigin: true, configure: (p) => p.on('proxyReq', (r) => { r.removeHeader('origin'); }) }, '/recursos': { target: alvo, changeOrigin: true } } },
  };
});
