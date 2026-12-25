import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  server: {
    host: "127.0.0.1",
    port: 5174,
    watch: {
      ignored: ["**/test-results/**", "**/dist/**"],
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4174,
  },
  build: {
    target:"esnext",
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if(id.includes("three/examples/"))return "addons";
          if (id.includes("node_modules/three")) {
            return "three";
          }

          if (id.includes("node_modules/cannon-es")) {
            return "physics";
          }
        },
      },
    },
  },
});
