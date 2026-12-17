import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const vendorRoot = path.resolve(__dirname, 'vendor/nedo-web-sim/src')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: 'nedo-web-sim/three', replacement: path.join(vendorRoot, 'three/index.ts') },
      { find: 'nedo-web-sim/weights', replacement: path.join(vendorRoot, 'weights/index.ts') },
      { find: 'nedo-web-sim/testing', replacement: path.join(vendorRoot, 'testing/index.ts') },
      { find: 'nedo-web-sim', replacement: path.join(vendorRoot, 'index.ts') },
      { find: '@', replacement: path.resolve(__dirname, './src') },
    ],
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, '..'), __dirname],
    },
  },
  assetsInclude: ['**/*.nedw'],
})