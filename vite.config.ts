import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    target: 'es2022',
    sourcemap: true,
    // Three.js is ~530 kB minified but loads lazily after first paint (src/loader/index.ts).
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Keep Three.js in its own chunk so app changes don't bust its cache.
        manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
