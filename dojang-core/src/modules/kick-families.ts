import { strikes } from "./strikes";

// Curated student directory. The full reference catalog remains available in kicks.ts.
const sections = {
  "Patadas fundamentales": [
    ["Ap-chagi", "Ttwieo ap-chagi"],
    ["Yeop-chagi", "Ttwieo yeop-chagi", "Ttwieo dubal yeop-chagi"],
    ["Dollyeo-chagi", "Ttwieo dollyeo-chagi", "Ieo dollyeo-chagi"],
    ["Dwi-chagi", "Ttwieo dwi-chagi"],
    ["Naeryeo-chagi", "Balbutyeo naeryeo-chagi"],
    ["An-chagi"],
    ["Bakkat-chagi"],
    ["Pichagui"],
  ],
  "Patadas de combate": [
    ["Mireo-chagi", "Mireo yeop-chagi"],
    ["Balbutyeo-chagi"],
    ["Gulleo-chagi"],
    ["Geodeup-chagi"],
    ["Dubal-chagi"],
    ["Japgo-chagi"],
    ["Jitjjiki"],
  ],
  "Patadas avanzadas": [
    ["Biteureo-chagi"],
    ["Bandae-dollyeo-chagi"],
    ["Momdollyeo-yeop-chagi"],
    ["Huryeo-chagi"],
    ["Dwi-huryeo-chagi", "Ttwieo dwi-huryeo-chagi"],
    ["Nakka-chagi"],
    ["Dolgae-chagi", "540° Dolgae-chagi", "720° Dolgae-chagi"],
    ["Ttwieo-chagi"],
    ["Dubaldangseong-chagi"],
    ["Narae-chagi"],
  ],
} as const;
const byName = new Map(
  strikes.filter((t) => t.category === "Patadas").map((t) => [t.korean, t]),
);
function kick(name: string) {
  const item = byName.get(name);
  if (!item) throw new Error("Unknown kick: " + name);
  return item;
}
export const kickSections = Object.entries(sections).map(([title, groups]) => ({
  title,
  families: groups.map(([name, ...variants]) => ({
    // Preserve saved links to the original Bandal-chagi page.
    id: name === "Pichagui" ? "bandal-chagi" : name.toLowerCase(),
    main: kick(name),
    variants: variants.map(kick),
  })),
}));
export const kickFamilies = kickSections.flatMap((section) => section.families);

// These kicks appear in the poomsae index, under their first Key Moves lesson.
export const poomsaeKicks = [
  "Pyojeok-chagi",
  "Ttwieo ap-chagi",
  "Geodeup yeop-chagi",
  "Oesanteul yeop-chagi",
  "Ttwieo yeop-chagi",
].map(kick);
