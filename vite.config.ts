import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
  server: {
    proxy: { '/api': 'http://127.0.0.1:4001' },
    port: 3000,
    host: true,
  },
});
