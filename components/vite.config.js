import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { notifyEditorAfterBuildPlugin } from "./vite.postbuild.ts";

export default defineConfig({
  plugins: [
    svelte({
      compilerOptions: {
        customElement: true,
      },
    }),
    notifyEditorAfterBuildPlugin(),
  ],
  build: {
    lib: {
      entry: "src/main.js",
      name: "components",
      fileName: "components",
      formats: ["es"],
    },
    outDir: "dist",
    emptyOutDir: true,
  },
});
