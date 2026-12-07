import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    origin: 'http://localhost:4000',
    hmr: { host: 'localhost', clientPort: 4000 },
    fs: { allow: ['../..'] },
  },
  preview: { port: 5174, strictPort: true },
});
