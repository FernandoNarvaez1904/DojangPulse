// Only static school artwork and licensed typefaces enter the Worker build.
import { readFileSync } from "node:fs";
import type { CardAssets } from "../src/server/services/student-card";
function font(name: string, weight: number) {
  return readFileSync(
    `node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff`,
    "base64",
  );
}
export const cardAssets: CardAssets = {
  logo: readFileSync("public/ji-do-kwan.png", "base64"),
  bold: font("manrope", 800),
  regular: font("manrope", 700),
  mono: font("ibm-plex-mono", 600),
};
