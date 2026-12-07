import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const repoRoot = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // The seed catalog doubles as the landing page's preview data.
      '@seed': fileURLToPath(new URL('../utils/seed-data.json', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
    fs: { allow: [repoRoot] },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
})
