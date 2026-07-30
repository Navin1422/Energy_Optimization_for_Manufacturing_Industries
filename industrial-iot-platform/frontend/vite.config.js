import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Set your Render backend URL here after deploying the backend
const BACKEND_URL = process.env.VITE_BACKEND_URL || "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: BACKEND_URL,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
      "/safety": {
        target: BACKEND_URL,
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
