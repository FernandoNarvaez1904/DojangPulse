import { techniques } from "./poomsae-techniques";

const kicks: readonly [string, string, string, number, string][] = [
  [
    "taegeuk-1",
    "Ap-chagi",
    "Patada frontal",
    15,
    "Eleva la rodilla flexionada y extiende la pierna hacia delante. Presenta la base de los dedos del pie y vuelve a flexionar antes de apoyar.",
  ],
  [
    "taegeuk-4",
    "Yeop-chagi",
    "Patada lateral",
    29,
    "Recoge la rodilla y gira el pie de apoyo. Empuja el talón hacia el lado con el canto externo alineado y vuelve a recoger la pierna.",
  ],
  [
    "taegeuk-6",
    "Dollyeo-chagi",
    "Patada circular",
    19,
    "Eleva la rodilla y pivota sobre el pie de apoyo. Gira la cadera para que el empeine describa un arco y recoge la pierna.",
  ],
  [
    "taegeuk-7",
    "Pyojeok-chagi",
    "Patada a la palma",
    28,
    "Extiende la palma opuesta como referencia. Lleva el pie en un arco de fuera hacia dentro hasta encontrar la mano.",
  ],
  [
    "taegeuk-8",
    "Dubaldangseong ap-chagi",
    "Doble patada frontal en salto",
    20,
    "Inicia con una patada baja de la pierna atrasada. Cambia de pierna en el aire y ejecuta la segunda patada a mayor altura.",
  ],
  [
    "taegeuk-8",
    "Ttwieo ap-chagi",
    "Patada frontal en salto",
    28,
    "Usa el impulso de una pierna para elevarte. Extiende la otra al frente durante el salto y vuelve a plegarla antes de caer.",
  ],
  [
    "koryo",
    "Geodeup yeop-chagi",
    "Patada lateral repetida",
    22,
    "Lanza una patada lateral baja. Recoge la rodilla sin apoyar el pie y repite con la misma pierna a mayor altura.",
  ],
  [
    "ilyeo",
    "Oesanteul yeop-chagi",
    "Patada lateral en media montaña",
    29,
    "Cruza los antebrazos delante del pecho. Abre los brazos en direcciones opuestas mientras extiendes la pierna hacia el lado.",
  ],
  [
    "ilyeo",
    "Ttwieo yeop-chagi",
    "Patada lateral en salto",
    28,
    "Impúlsate y recoge la rodilla durante el salto. Extiende el talón hacia el lado y repliega la pierna antes de aterrizar.",
  ],
];

export const strikes = [
  ...kicks.map(([form, korean, name, page, instructions], i) => ({
    form,
    korean,
    name,
    page,
    instructions,
    category: "Patadas",
    clip: "patada-" + (i + 1),
    poster: "/golpes/patada-" + (i + 1) + ".jpg",
  })),
  ...Object.entries(techniques).flatMap(([form, group]) =>
    group.moves
      .filter((t) => /(?:^|[- ])jireugi$/i.test(t.korean))
      .map((t) => ({
        ...t,
        form,
        category: "Puñetazos",
        clip: form + "-" + t.start,
        poster: "/poomsae/" + form + "-" + t.start + ".jpg",
      })),
  ),
];
