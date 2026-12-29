import { PoomsaeVideo } from "./poomsae-video";
import { lazy, Suspense } from "react";
import { BookOpen, Footprints, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PoomsaeLevels } from "./poomsae";
import { useView } from "../lib/navigation";

const TechniqueIndex = lazy(() => import("./technique-index"));

const forms = [
  {
    id: "taegeuk-1",
    poster: "/poomsae/taegeuk-1-161.jpg",
    name: "Taegeuk Il Jang",
    symbol: "☰",
    meaning: "Cielo",
    description:
      "El cielo representa el comienzo. La primera forma combina defensas bajas, medias y altas con golpes directos y patadas frontales.",
    practice:
      "Compara el paso corto con la posición larga al avanzar por el centro.",
  },
  {
    id: "taegeuk-2",
    poster: "/poomsae/taegeuk-2-132.jpg",
    name: "Taegeuk I Jang",
    symbol: "☱",
    meaning: "Lago",
    description:
      "El lago combina una superficie tranquila con profundidad. La secuencia alterna pasos cortos y largos e introduce golpes a la altura de la cara.",
    practice:
      "Observa cómo cambia la altura del puño después de cada patada frontal.",
  },
  {
    id: "taegeuk-3",
    poster: "/poomsae/taegeuk-3-148.jpg",
    name: "Taegeuk Sam Jang",
    symbol: "☲",
    meaning: "Fuego",
    description:
      "El fuego simboliza la energía que se propaga. Aparecen los golpes con el canto de la mano y las defensas en posición atrasada.",
    practice:
      "Sigue el ritmo de los dos golpes de puño después de la patada frontal.",
  },
  {
    id: "taegeuk-4",
    poster: "/poomsae/taegeuk-4-175.jpg",
    name: "Taegeuk Sa Jang",
    symbol: "☳",
    meaning: "Trueno",
    description:
      "El trueno representa una fuerza repentina. La forma combina defensas con ambas manos abiertas, ataques con la punta de los dedos y patadas laterales.",
    practice:
      "Fíjate en el giro del pie de apoyo durante las dos patadas laterales consecutivas.",
  },
  {
    id: "taegeuk-5",
    poster: "/poomsae/taegeuk-5-159.jpg",
    name: "Taegeuk O Jang",
    symbol: "☴",
    meaning: "Viento",
    description:
      "El viento puede pasar de brisa a ráfaga. Los cambios de ritmo acompañan los golpes de martillo y los ataques con el codo.",
    practice:
      "Observa cómo se acerca la mano abierta al codo en el golpe de codo.",
  },
  {
    id: "taegeuk-6",
    poster: "/poomsae/taegeuk-6-148.jpg",
    name: "Taegeuk Yuk Jang",
    symbol: "☵",
    meaning: "Agua",
    description:
      "El agua se adapta al terreno. En esta secuencia, las patadas circulares cambian la orientación del cuerpo y las defensas finales se ejecutan en retroceso.",
    practice:
      "Sigue el giro de la cadera en la patada circular y la dirección del paso al bajar el pie.",
  },
  {
    id: "taegeuk-7",
    poster: "/poomsae/taegeuk-7-176.jpg",
    name: "Taegeuk Chil Jang",
    symbol: "☶",
    meaning: "Montaña",
    description:
      "La montaña simboliza la firmeza. Las posiciones de tigre y de jinete exigen repartir el peso de manera distinta sin perder estabilidad.",
    practice:
      "Compara la altura de ambos brazos al cruzarlos y abrirlos en la defensa de tijera.",
  },
  {
    id: "taegeuk-8",
    poster: "/poomsae/taegeuk-8-206.jpg",
    name: "Taegeuk Pal Jang",
    symbol: "☷",
    meaning: "Tierra",
    description:
      "La tierra sostiene y da origen a la vida. La última forma Taegeuk reúne técnicas de las anteriores y añade patadas frontales en salto.",
    practice:
      "Distingue las dos alturas de la doble patada frontal y observa cómo termina el salto.",
  },
  {
    id: "koryo",
    poster: "/poomsae/koryo-187.jpg",
    name: "Koryo",
    symbol: "고려",
    meaning: "Dinastía Goryeo",
    description:
      "El nombre recuerda a los guerreros de la dinastía Goryeo y su formación física e intelectual. La forma combina patadas laterales a dos alturas con técnicas de mano abierta.",
    practice:
      "Observa cómo se recoge la rodilla entre las dos patadas laterales con la misma pierna.",
  },
  {
    id: "keumgang",
    poster: "/poomsae/keumgang-212.jpg",
    name: "Keumgang",
    symbol: "금강",
    meaning: "Diamante",
    description:
      "El nombre alude a la dureza del diamante y a la montaña Geumgang. La defensa de diamante combina una protección alta y otra baja mientras el cuerpo se sostiene sobre una pierna.",
    practice:
      "Fíjate en la estabilidad del tronco durante la posición de grulla.",
  },
  {
    id: "taebaek",
    poster: "/poomsae/taebaek-148.jpg",
    name: "Taebaek",
    symbol: "태백",
    meaning: "Montaña sagrada",
    description:
      "Taebaek evoca la montaña sagrada vinculada al origen mítico de Corea. La secuencia combina defensas dobles con acciones de agarre y contraataque.",
    practice:
      "Sigue la trayectoria de la mano que sujeta mientras la otra golpea.",
  },
  {
    id: "pyongwon",
    poster: "/poomsae/pyongwon-164.jpg",
    name: "Pyongwon",
    symbol: "평원",
    meaning: "Llanura",
    description:
      "La llanura representa un espacio abierto y fértil. El recorrido se extiende sobre una sola línea e incluye golpes ascendentes de codo y patadas laterales.",
    practice:
      "Observa cómo se mantiene la línea horizontal del recorrido al cambiar de dirección.",
  },
  {
    id: "sipjin",
    poster: "/poomsae/sipjin-244.jpg",
    name: "Sipjin",
    symbol: "십진",
    meaning: "Diez símbolos de longevidad",
    description:
      "La forma evoca diez símbolos de longevidad, entre ellos el sol, el agua y la tortuga. Su recorrido reproduce el carácter chino que representa el número diez.",
    practice: "Identifica los dos ejes del recorrido que forman el signo 十.",
  },
  {
    id: "jitae",
    poster: "/poomsae/jitae-169.jpg",
    name: "Jitae",
    symbol: "지태",
    meaning: "El ser humano sobre la tierra",
    description:
      "Jitae representa al ser humano con los pies en la tierra y la mirada hacia el cielo. Los cambios de nivel y de velocidad evocan el esfuerzo de superar obstáculos.",
    practice:
      "Compara la velocidad de las defensas lentas con la de los golpes que las siguen.",
  },
  {
    id: "cheonkwon",
    poster: "/poomsae/cheonkwon-201.jpg",
    name: "Cheonkwon",
    symbol: "천권",
    meaning: "Poder del cielo",
    description:
      "Cheonkwon representa la fuerza del cielo. Los movimientos circulares de los brazos y las técnicas en salto dan amplitud a la secuencia.",
    practice:
      "Sigue los arcos que dibujan los brazos al abrirse y volver al centro.",
  },
  {
    id: "hansu",
    poster: "/poomsae/hansu-193.jpg",
    name: "Hansu",
    symbol: "한수",
    meaning: "Agua",
    description:
      "Hansu evoca la capacidad del agua de fluir y también de ejercer fuerza. El recorrido incorpora diagonales que cambian el ángulo de los ataques y las defensas.",
    practice:
      "Observa cómo se enlazan las técnicas de mano abierta al avanzar en diagonal.",
  },
  {
    id: "ilyeo",
    poster: "/poomsae/ilyeo-180.jpg",
    name: "Ilyeo",
    symbol: "일여",
    meaning: "Unidad de cuerpo y mente",
    description:
      "Ilyeo expresa la unión del cuerpo y la mente. La posición inicial reúne los puños frente al mentón y la secuencia combina equilibrios sobre una pierna con patadas en salto.",
    practice:
      "Compara la posición de equilibrio antes de la patada lateral con la recepción después del salto.",
  },
];

const collections = [
  { title: "Taegeuk", items: forms.slice(0, 8) },
  {
    title: "Cinturón negro",

    items: forms.slice(8),
  },
];

export function PoomsaeLibrary() {
  const { id, go, page } = useView();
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
  if (page === "golpes" || id === "tecnicas")
    return (
      <article className="grid gap-4 pb-6">
        {page !== "golpes" && back}
        <Suspense fallback={<p role="status">Cargando técnicas…</p>}>
          <TechniqueIndex
            key={page}
            forms={forms}
            striking={page === "golpes"}
          />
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
        <PoomsaeVideo form={form.id} title={form.name} poster={form.poster} />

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
    <article className="mx-auto grid w-full max-w-5xl gap-5 pb-6">
      <header className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Poomsae</h2>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="gap-2 bg-blue-50 text-primary"
            onClick={() => go("poomsae", "tecnicas")}
          >
            <Footprints size={18} />
            Técnicas
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => go("poomsae", "niveles")}
          >
            <BookOpen size={18} />
            Niveles
          </Button>
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {collections.map(({ title, items }, group) => (
          <section key={title}>
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-lg font-bold">{title}</h3>
              <span className="text-xs text-muted-foreground">
                {items.length} formas
              </span>
            </header>
            <div className="divide-y overflow-hidden rounded-xl border bg-background">
              {items.map((item, i) => (
                <Button
                  variant="plain"
                  type="button"
                  key={item.id}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  onClick={() => go("poomsae", item.id)}
                >
                  <span
                    lang="ko"
                    className={
                      group
                        ? "grid size-12 shrink-0 place-items-center rounded-lg bg-slate-900 text-base font-semibold text-white"
                        : "grid size-12 shrink-0 place-items-center rounded-lg bg-blue-50 text-3xl text-blue-800"
                    }
                  >
                    {item.symbol}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong
                      lang="ko-Latn"
                      className="block text-base font-semibold"
                    >
                      {item.name}
                    </strong>
                    <span className="block text-sm text-muted-foreground">
                      {item.meaning}
                    </span>
                  </span>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </Button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
