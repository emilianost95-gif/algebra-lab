import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base` se define por variable de entorno para poder publicar tanto en la raíz
// (Vercel / Netlify) como en un subdirectorio (GitHub Pages).
//   npm run build                      -> base "/"
//   BASE_PATH=/algebra-lab/ npm run build -> base "/algebra-lab/"
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH ?? '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        // KaTeX es pesado y no cambia nunca: en su propio chunk se cachea aparte
        // del código de la app, así una actualización no obliga a re-bajarlo.
        manualChunks: {
          katex: ['katex'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
});
