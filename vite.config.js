import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Baseball/',
  server: { host: '127.0.0.1' },
  build: { target: 'es2022', assetsInlineLimit: 4096 }
});
