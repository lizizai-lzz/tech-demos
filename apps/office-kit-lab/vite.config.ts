import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.wasm'],
  optimizeDeps: {
    exclude: [
      '@extend-ai/pages',
      '@extend-ai/slides',
      '@extend-ai/office-charts',
      '@extend-ai/office-charts/full',
    ],
  },
  server: {
    port: 5173,
    host: true,
  },
})