import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  build: {
    outDir: "public/effect",
    lib: {
      entry: "node_modules/effect/src/index.ts",
      formats: ["es"],
      fileName: "effect",
    },
    emptyOutDir: false,
    rolldownOptions: {
      external: [],
    },
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset(), "@babel/preset-typescript"] }),
  ],
});
