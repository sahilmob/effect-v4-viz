import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import instrumentEffect from "./babel-instrument-effect.ts";

export default defineConfig(({ mode }) => {
  if (mode === "effect-bundle") {
    return {
      publicDir: false,
      build: {
        outDir: "public/effect",
        lib: {
          entry: "node_modules/effect/src/index.ts",
          formats: ["es"],
          fileName: "effect",
        },
        emptyOutDir: false,
      },
      plugins: [
        babel({
          include: /[\\/]node_modules[\\/]effect[\\/]src[\\/]internal[\\/]effect\.ts$/,
          exclude: /\0rolldown\/runtime\.js/,
          plugins: [instrumentEffect],
        }),
      ],
    };
  }

  return {
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  };
});
