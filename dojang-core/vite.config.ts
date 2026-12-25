import { cardAssets } from "./scripts/card-assets";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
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
    react(),
  ],
});
