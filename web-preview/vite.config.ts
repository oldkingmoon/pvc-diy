import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@pvc-diy/core": path.resolve(__dirname, "../packages/core/src/index.ts"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 4173,
    proxy: {
      "/api/cutout": {
        target: "https://api.aibeesheet.com",
        changeOrigin: true,
        rewrite: () => "/img/cutout",
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    proxy: {
      "/api/cutout": {
        target: "https://api.aibeesheet.com",
        changeOrigin: true,
        rewrite: () => "/img/cutout",
      },
    },
  },
});
