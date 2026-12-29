import { techniques } from "./poomsae-techniques";

import { mainKicks, kickVariants } from "./kicks";

function kicks(items: typeof mainKicks, kind: "Principal" | "Variante") {
  return items.map(
    ([
      korean,
      name,
      page,
      instructions,
      video,
      form,
      aliases = "",
      source = "Kukkiwon",
      youtubeId,
    ]) => ({
      korean,
      name,
      page,
      instructions,
      form,
      aliases,
      source,
      youtubeId,
      kind,
      category: "Patadas",
      clip: video ? "patada-" + video : undefined,
      poster: video ? "/golpes/patada-" + video + ".jpg" : undefined,
    }),
  );
}
export const strikes = [
  ...kicks(mainKicks, "Principal"),
  ...kicks(kickVariants, "Variante"),
  ...Object.entries(techniques).flatMap(([form, group]) =>
    group.moves
      .filter((t) => /(?:^|[- ])jireugi$/i.test(t.korean))
      .map((t) => ({
        ...t,
        aliases: "",
        source: "Kukkiwon",
        kind: "",
        form,
        category: "Puñetazos",
        clip: form + "-" + t.start,
        poster: "/poomsae/" + form + "-" + t.start + ".jpg",
      })),
  ),
].sort((a, b) => Number(Boolean(b.clip)) - Number(Boolean(a.clip)));
