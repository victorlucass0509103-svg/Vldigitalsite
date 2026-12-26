import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['testes/**/*.teste.ts'], testTimeout: 30000, pool: 'threads' } });
