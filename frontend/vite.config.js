import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement (npm run dev), /api est relayé vers l'API locale :
// le front appelle toujours /api, que ce soit derrière Vite, Nginx ou Kubernetes.
// Commit affiché dans le pied de page : fourni par Render (RENDER_GIT_COMMIT)
// ou par GitHub Actions (GITHUB_SHA) au moment du build, sinon « local ».
const buildCommit = (process.env.RENDER_GIT_COMMIT || process.env.GITHUB_SHA || 'local').slice(0, 7);

export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.VITE_BUILD_COMMIT': JSON.stringify(buildCommit),
  },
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
