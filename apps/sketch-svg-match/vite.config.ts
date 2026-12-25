import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'sketch-svg-match': path.resolve(__dirname, './vendor/sketch-svg-match/index.ts'),
      'sketch-svg-match/worker': path.resolve(__dirname, './vendor/sketch-svg-match/worker.ts'),
    },
  },
})