import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement (npm run dev), /api est relayé vers l'API locale :
// le front appelle toujours /api, que ce soit derrière Vite, Nginx ou Kubernetes.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'node',
  },
});
