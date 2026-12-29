import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const enginePort = Number(process.env.CARAMEL_ENGINE_PORT || 7860);
const engine = `http://127.0.0.1:${enginePort}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": { target: engine, changeOrigin: true },
      "/generations": { target: engine, changeOrigin: true },
    },
  },
});