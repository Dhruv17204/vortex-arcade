import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'vendor-three';
          }
          if (id.includes('src/games/')) {
            return 'legacy-games';
          }
          if (id.includes('src/shared/v2/')) {
            return 'v2-shared';
          }
        }
      }
    }
  }
});
