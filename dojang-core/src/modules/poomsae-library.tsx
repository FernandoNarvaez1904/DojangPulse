import { lazy, Suspense } from "react";
import {
  BookOpen,
  Footprints,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { PoomsaeLevels } from "./poomsae";
import { useView } from "../lib/navigation";

const TechniqueIndex = lazy(() => import("./technique-index"));

const forms = [
  {
    id: "taegeuk-1",
    name: "Taegeuk 1 · Il Jang",
    symbol: "☰",
    meaning: "Cielo",
    description:
      "El cielo representa el comienzo. La primera forma combina defensas bajas, medias y altas con golpes directos y patadas frontales.",
    practice:
      "Compara el paso corto con la posición larga al avanzar por el centro.",
    video: "eEpJG93Pu8Q",
  },
  {
    id: "taegeuk-2",
    name: "Taegeuk 2 · I Jang",
    symbol: "☱",
    meaning: "Lago",
    description:
      "El lago combina una superficie tranquila con profundidad. La secuencia alterna pasos cortos y largos e introduce golpes a la altura de la cara.",
    practice:
      "Observa cómo cambia la altura del puño después de cada patada frontal.",
    video: "DSfVTGpsh-Q",
  },
  {
    id: "taegeuk-3",
    name: "Taegeuk 3 · Sam Jang",
    symbol: "☲",
    meaning: "Fuego",
    description:
      "El fuego simboliza la energía que se propaga. Aparecen los golpes con el canto de la mano y las defensas en posición atrasada.",
    practice:
      "Sigue el ritmo de los dos golpes de puño después de la patada frontal.",
    video: "mcVBdx7X--Y",
  },
  {
    id: "taegeuk-4",
    name: "Taegeuk 4 · Sa Jang",
    symbol: "☳",
    meaning: "Trueno",
    description:
      "El trueno representa una fuerza repentina. La forma combina defensas con ambas manos abiertas, ataques con la punta de los dedos y patadas laterales.",
    practice:
      "Fíjate en el giro del pie de apoyo durante las dos patadas laterales consecutivas.",
    video: "bY9JmbpXsmU",
  },
  {
    id: "taegeuk-5",
    name: "Taegeuk 5 · O Jang",
    symbol: "☴",
    meaning: "Viento",
    description:
      "El viento puede pasar de brisa a ráfaga. Los cambios de ritmo acompañan los golpes de martillo y los ataques con el codo.",
    practice:
      "Observa cómo se acerca la mano abierta al codo en el golpe de codo.",
    video: "WjjRF6aSmEk",
  },
  {
    id: "taegeuk-6",
    name: "Taegeuk 6 · Yuk Jang",
    symbol: "☵",
    meaning: "Agua",
    description:
      "El agua se adapta al terreno. En esta secuencia, las patadas circulares cambian la orientación del cuerpo y las defensas finales se ejecutan en retroceso.",
    practice:
      "Sigue el giro de la cadera en la patada circular y la dirección del paso al bajar el pie.",
    video: "6Kb3gjVRQbo",
  },
  {
    id: "taegeuk-7",
    name: "Taegeuk 7 · Chil Jang",
    symbol: "☶",
    meaning: "Montaña",
    description:
      "La montaña simboliza la firmeza. Las posiciones de tigre y de jinete exigen repartir el peso de manera distinta sin perder estabilidad.",
    practice:
      "Compara la altura de ambos brazos al cruzarlos y abrirlos en la defensa de tijera.",
    video: "z8T4aXXu1nw",
  },
  {
    id: "taegeuk-8",
    name: "Taegeuk 8 · Pal Jang",
    symbol: "☷",
    meaning: "Tierra",
    description:
      "La tierra sostiene y da origen a la vida. La última forma Taegeuk reúne técnicas de las anteriores y añade patadas frontales en salto.",
    practice:
      "Distingue las dos alturas de la doble patada frontal y observa cómo termina el salto.",
    video: "04N_DQC9Q00",
  },
  {
    id: "koryo",
    name: "Koryo",
    symbol: "고려",
    meaning: "Dinastía Goryeo",
    description:
      "El nombre recuerda a los guerreros de la dinastía Goryeo y su formación física e intelectual. La forma combina patadas laterales a dos alturas con técnicas de mano abierta.",
    practice:
      "Observa cómo se recoge la rodilla entre las dos patadas laterales con la misma pierna.",
    video: "lq6hgIj6a8c",
  },
  {
    id: "keumgang",
    name: "Keumgang",
    symbol: "금강",
    meaning: "Diamante",
    description:
      "El nombre alude a la dureza del diamante y a la montaña Geumgang. La defensa de diamante combina una protección alta y otra baja mientras el cuerpo se sostiene sobre una pierna.",
    practice:
      "Fíjate en la estabilidad del tronco durante la posición de grulla.",
    video: "PR3B5Gbph8M",
  },
  {
    id: "taebaek",
    name: "Taebaek",
    symbol: "태백",
    meaning: "Montaña sagrada",
    description:
      "Taebaek evoca la montaña sagrada vinculada al origen mítico de Corea. La secuencia combina defensas dobles con acciones de agarre y contraataque.",
    practice:
      "Sigue la trayectoria de la mano que sujeta mientras la otra golpea.",
    video: "oa7NlNmUT44",
  },
  {
    id: "pyongwon",
    name: "Pyongwon",
    symbol: "평원",
    meaning: "Llanura",
    description:
      "La llanura representa un espacio abierto y fértil. El recorrido se extiende sobre una sola línea e incluye golpes ascendentes de codo y patadas laterales.",
    practice:
      "Observa cómo se mantiene la línea horizontal del recorrido al cambiar de dirección.",
    video: "zkUpSLNZKLQ",
  },
  {
    id: "sipjin",
    name: "Sipjin",
    symbol: "십진",
    meaning: "Diez símbolos de longevidad",
    description:
      "La forma evoca diez símbolos de longevidad, entre ellos el sol, el agua y la tortuga. Su recorrido reproduce el carácter chino que representa el número diez.",
    practice: "Identifica los dos ejes del recorrido que forman el signo 十.",
    video: "qNewGrQQGLc",
  },
  {
    id: "jitae",
    name: "Jitae",
    symbol: "지태",
    meaning: "El ser humano sobre la tierra",
    description:
      "Jitae representa al ser humano con los pies en la tierra y la mirada hacia el cielo. Los cambios de nivel y de velocidad evocan el esfuerzo de superar obstáculos.",
    practice:
      "Compara la velocidad de las defensas lentas con la de los golpes que las siguen.",
    video: "xW-gXyyXtqA",
  },
  {
    id: "cheonkwon",
    name: "Cheonkwon",
    symbol: "천권",
    meaning: "Poder del cielo",
    description:
      "Cheonkwon representa la fuerza del cielo. Los movimientos circulares de los brazos y las técnicas en salto dan amplitud a la secuencia.",
    practice:
      "Sigue los arcos que dibujan los brazos al abrirse y volver al centro.",
    video: "1t8ejpPY_kk",
  },
  {
    id: "hansu",
    name: "Hansu",
    symbol: "한수",
    meaning: "Agua",
    description:
      "Hansu evoca la capacidad del agua de fluir y también de ejercer fuerza. El recorrido incorpora diagonales que cambian el ángulo de los ataques y las defensas.",
    practice:
      "Observa cómo se enlazan las técnicas de mano abierta al avanzar en diagonal.",
    video: "EX6jrQn0s-o",
  },
  {
    id: "ilyeo",
    name: "Ilyeo",
    symbol: "일여",
    meaning: "Unidad de cuerpo y mente",
    description:
      "Ilyeo expresa la unión del cuerpo y la mente. La posición inicial reúne los puños frente al mentón y la secuencia combina equilibrios sobre una pierna con patadas en salto.",
    practice:
      "Compara la posición de equilibrio antes de la patada lateral con la recepción después del salto.",
    video: "gAJJaFRccJs",
  },
];

const collections = [
  { title: "Taegeuk", source: "Taekwondo DCM", items: forms.slice(0, 8) },
  {
    title: "Cinturón negro",
    source: "Centro Cultural Coreano en Argentina",
    items: forms.slice(8),
  },
];

export function PoomsaeLibrary() {
  const { id, go } = useView();
  const back = (
    <Button
      variant="link"
      size="inline"
      className="justify-self-start"
      onClick={() => go("poomsae")}
    >
      <ChevronLeft size={16} />
      Todos los poomsae
    </Button>
  );
  if (id === "tecnicas")
    return (
      <article className="grid gap-4 pb-6">
        {back}
        <Suspense fallback={<p role="status">Cargando técnicas…</p>}>
          <TechniqueIndex forms={forms} />
        </Suspense>
      </article>
    );
  if (id === "niveles")
    return (
      <article className="mx-auto grid w-full max-w-3xl gap-4 pb-6">
        {back}
        <h2 className="text-2xl font-bold tracking-tight">
          Niveles de poomsae
        </h2>
        <p className="leading-relaxed">
          El instructor evalúa cada forma del 0 al 10. El nivel 8 indica que ya
          puedes ejecutarla completa con errores menores. El examen de ascenso
          se califica por separado.
        </p>
        <div className="rounded-xl border bg-background">
          <PoomsaeLevels />
        </div>
      </article>
    );
  const form = forms.find((item) => item.id === id);
  if (form) {
    const collection = collections.find((group) => group.items.includes(form));
    return (
      <article
        key={form.id}
        className="mx-auto grid w-full max-w-3xl gap-5 pb-6"
      >
        {back}
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{collection?.title}</p>
            <h2 className="text-2xl font-bold tracking-tight">{form.name}</h2>
          </div>
          <span className="text-3xl font-semibold text-primary" lang="ko">
            {form.symbol}
          </span>
        </header>
        <figure>
          <iframe
            className="aspect-video w-full rounded-xl bg-black"
            title={`${form.name} en español`}
            src={`https://www.youtube-nocookie.com/embed/${form.video}?hl=es&rel=0`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
          <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            {collection?.source}
            <ButtonLink
              href={`https://www.youtube.com/watch?v=${form.video}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver en YouTube <ExternalLink size={14} />
            </ButtonLink>
          </figcaption>
        </figure>
        <section>
          <h3 className="mb-1 text-lg font-semibold">{form.meaning}</h3>
          <p className="leading-relaxed">{form.description}</p>
        </section>
        <section className="border-l-2 border-primary pl-4">
          <h3 className="mb-1 font-semibold">Qué observar</h3>
          <p className="leading-relaxed">{form.practice}</p>
        </section>
      </article>
    );
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Button
        variant="outline"
        className="h-auto justify-start gap-3 p-4 text-left"
        onClick={() => go("poomsae", "niveles")}
      >
        <BookOpen className="text-primary" size={20} />
        Niveles de poomsae
        <ChevronRight className="ml-auto" size={18} />
      </Button>
      <Button
        variant="outline"
        className="h-auto justify-start gap-3 p-4 text-left"
        onClick={() => go("poomsae", "tecnicas")}
      >
        <Footprints className="text-primary" size={20} />
        Técnicas de poomsae
        <ChevronRight className="ml-auto" size={18} />
      </Button>
      {collections.map(({ title, items }) => (
        <section key={title}>
          <h2 className="mb-3 text-lg font-semibold">{title}</h2>
          <div className="divide-y rounded-xl border bg-background">
            {items.map((item) => (
              <Button
                key={item.id}
                variant="plain"
                className="flex h-auto w-full gap-3 p-4 hover:bg-muted"
                onClick={() => go("poomsae", item.id)}
              >
                <span
                  className="w-12 text-center font-medium text-primary"
                  lang="ko"
                >
                  {item.symbol}
                </span>
                <span className="flex-1 text-sm">
                  <strong className="block font-semibold">{item.name}</strong>
                  <span className="text-muted-foreground">{item.meaning}</span>
                </span>
                <ChevronRight size={18} />
              </Button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
