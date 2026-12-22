import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^fireyjs$/, replacement: path.resolve(__dirname, 'vendor/fireyjs/src/index.js') },
      {
        find: /^fireyjs\/(.*)$/,
        replacement: `${path.resolve(__dirname, 'vendor/fireyjs/src')}/$1`,
      },
      { find: '@', replacement: path.resolve(__dirname, 'src') },
    ],
  },
})