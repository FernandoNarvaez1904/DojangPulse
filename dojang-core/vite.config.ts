import { fileURLToPath } from "node:url";
import { cardAssets } from "./scripts/card-assets.ts";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { __TRAZO_ASSETS__: JSON.stringify(cardAssets) },
  plugins: [
    {
      name: "pdfkit-worker-profile",
      enforce: "pre",
      // PDFKit registers its bundled ICC bytes in memory by URL. Workers have
      // no module file URL, so give that in-memory key a stable base.
      transform(code, id) {
        if (id.endsWith("/pdfkit/js/pdfkit.browser.mjs")) {
          return code.replaceAll(
            "import.meta.url",
            '"https://pdfkit.invalid/"',
          );
        }
      },
    },
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart(),
    tailwindcss(),
    react(),
    babel({
      include: [/[/\\]src[/\\](components|modules|routes)[/\\].*\.tsx(?:$|\?)/],
      presets: [reactCompilerPreset()],
    }),
  ],
});
