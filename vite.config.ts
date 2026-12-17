import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'web',
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true },
  server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:3101' } },
  test: { root: '.', include: ['shared/**/*.test.ts', 'api/**/*.test.ts', 'tests/**/*.test.ts'], environment: 'node' },
});
