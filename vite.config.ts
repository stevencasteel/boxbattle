import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 6502,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // The silent-context bootstrap must run inside the Tone chunk, ahead of Tone's own index.
          if (id.includes("src/core/audio/toneBootstrap")) {
            return "vendor-tone";
          }
          if (id.includes("node_modules")) {
            if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) {
              return "vendor-react";
            }
            if (id.includes("framer-motion")) {
              return "vendor-motion";
            }
            if (id.includes("zustand")) {
              return "vendor-zustand";
            }
            if (id.includes("lucide-react")) {
              return "vendor-icons";
            }
            if (id.includes("tone")) {
              return "vendor-tone";
            }
            if (id.includes("react-syntax-highlighter") || id.includes("prismjs")) {
              return "vendor-highlighter";
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 1500,
  },
});
