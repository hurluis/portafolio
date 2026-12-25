import { defineConfig } from "vite";

import { staticPage } from "./build/static-page.ts";

export default defineConfig({
  // Rutas relativas: la página funciona en un dominio propio o dentro de una carpeta.
  base: "./",
  resolve: { tsconfigPaths: true },
  plugins: [staticPage()],
  // Three.js llega aparte y solo cuando hay 3D; su tamaño ya se conoce.
  build: { target: "es2023", chunkSizeWarningLimit: 800 },
});
