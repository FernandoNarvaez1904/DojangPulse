import { ChevronDown, Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

type Form = readonly [
  name: string,
  symbol: string,
  meaning: string,
  practice: string,
  official: string,
  spanish?: string,
];

const groups: Record<string, Form[]> = {
  Taegeuk: [
    [
      "Il Jang",
      "☰",
      "Cielo",
      "Compara el paso corto con la posición larga al avanzar por el centro.",
      "WhkjRruCBTo",
      "eEpJG93Pu8Q",
    ],
    [
      "I Jang",
      "☱",
      "Lago",
      "Observa cómo cambia la altura del puño después de cada patada frontal.",
      "tGlrUplKHh8",
      "DSfVTGpsh-Q",
    ],
    [
      "Sam Jang",
      "☲",
      "Fuego",
      "Sigue el ritmo de los dos golpes de puño después de la patada frontal.",
      "ksSqKt0UkWo",
      "mcVBdx7X--Y",
    ],
    [
      "Sa Jang",
      "☳",
      "Trueno",
      "Fíjate en el giro del pie de apoyo durante las dos patadas laterales consecutivas.",
      "Lt917gacJho",
      "bY9JmbpXsmU",
    ],
    [
      "O Jang",
      "☴",
      "Viento",
      "Observa cómo se acerca la mano abierta al codo en el golpe de codo.",
      "VdqNEAHWCBM",
      "WjjRF6aSmEk",
    ],
    [
      "Yuk Jang",
      "☵",
      "Agua",
      "Sigue el giro de la cadera en la patada circular y la dirección del paso al bajar el pie.",
      "jcBwWo4wN7c",
      "6Kb3gjVRQbo",
    ],
    [
      "Chil Jang",
      "☶",
      "Montaña",
      "Compara la altura de ambos brazos al cruzarlos y abrirlos en la defensa de tijera.",
      "6FUM1p6qqhQ",
      "z8T4aXXu1nw",
    ],
    [
      "Pal Jang",
      "☷",
      "Tierra",
      "Distingue las dos alturas de la doble patada frontal y observa cómo termina el salto.",
      "Gr_Je2ZkgkI",
      "04N_DQC9Q00",
    ],
  ],
  "Cinturón negro": [
    [
      "Koryo",
      "고려",
      "Dinastía Goryeo",
      "Observa cómo se recoge la rodilla entre las dos patadas laterales con la misma pierna.",
      "mGa60JDtWmg",
    ],
    [
      "Keumgang",
      "금강",
      "Diamante",
      "Fíjate en la estabilidad del tronco durante la posición de grulla.",
      "CRGVSOmaQaY",
    ],
    [
      "Taebaek",
      "태백",
      "Montaña sagrada",
      "Sigue la trayectoria de la mano que sujeta mientras la otra golpea.",
      "Q4dYdFRbE4U",
    ],
    [
      "Pyongwon",
      "평원",
      "Llanura",
      "Observa cómo se mantiene la línea horizontal del recorrido al cambiar de dirección.",
      "RB-7mBtvtZw",
    ],
    [
      "Sipjin",
      "십진",
      "Diez símbolos de longevidad",
      "Identifica los dos ejes del recorrido que forman el signo 十.",
      "hOZB0IESJ38",
    ],
    [
      "Jitae",
      "지태",
      "El ser humano sobre la tierra",
      "Compara la velocidad de las defensas lentas con la de los golpes que las siguen.",
      "nur2WsN7dQw",
    ],
    [
      "Cheonkwon",
      "천권",
      "Poder del cielo",
      "Sigue los arcos que dibujan los brazos al abrirse y volver al centro.",
      "FBxCzK5c4bE",
    ],
    [
      "Hansu",
      "한수",
      "Agua",
      "Observa cómo se enlazan las técnicas de mano abierta al avanzar en diagonal.",
      "lRp1JE7f-a8",
    ],
    [
      "Ilyeo",
      "일여",
      "Unidad de cuerpo y mente",
      "Compara la posición de equilibrio antes de la patada lateral con la recepción después del salto.",
      "jWClKVOrqJ8",
    ],
  ],
};

function video(id: string) {
  return (
    "https://www.youtube.com/watch?v=" +
    id +
    "&hl=es&cc_lang_pref=es&cc_load_policy=1"
  );
}

export function PoomsaeLibrary() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {Object.entries(groups).map(([title, forms]) => (
        <section key={title}>
          <h2 className="mb-3 text-lg font-semibold">{title}</h2>
          <div className="divide-y rounded-xl border bg-background">
            {forms.map(
              ([name, symbol, meaning, practice, official, spanish], index) => (
                <details key={name} name={title} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 hover:bg-muted">
                    <span
                      className="w-12 text-center font-medium text-primary"
                      lang="ko"
                    >
                      {symbol}
                    </span>
                    <span className="flex-1 text-sm">
                      <strong className="block font-semibold">
                        {title === "Taegeuk"
                          ? `Taegeuk ${index + 1} · ${name}`
                          : name}
                      </strong>
                      <span className="text-muted-foreground">{meaning}</span>
                    </span>
                    <ChevronDown size={18} className="group-open:rotate-180" />
                  </summary>
                  <div className="grid gap-3 px-4 pb-4 text-sm leading-relaxed">
                    <p>{practice}</p>
                    <ButtonLink
                      variant="default"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={video(official)}
                    >
                      <Play size={16} />
                      Video oficial de Kukkiwon
                    </ButtonLink>
                    {spanish ? (
                      <ButtonLink
                        variant="outline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={video(spanish)}
                      >
                        En español · Taekwondo DCM
                      </ButtonLink>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Para ver subtítulos en español, elige «Traducir
                        automáticamente» en YouTube si está disponible.
                      </p>
                    )}
                  </div>
                </details>
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
