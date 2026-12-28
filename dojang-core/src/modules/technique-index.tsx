import { useState } from "react";
import { ChevronRight, ExternalLink, CirclePlay } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useView } from "../lib/navigation";
import { categories, techniques } from "./poomsae-techniques";

const manual =
  "https://www.stevenagetaekwondo.co.uk/downloads/kukkiwon-terminology.pdf";
const source =
  "https://www.kukkiwon.or.kr/eng/board/list?boardManagementNo=55&menuLevel=3&menuNo=72";
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s-]/g, "");
}
export default function TechniqueIndex({
  forms,
}: {
  forms: readonly { id: string; name: string }[];
}) {
  const { go } = useView();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [first, setFirst] = useState("");
  const term = normalize(query);
  const results = forms.flatMap((form) => {
    if (first && first !== form.id) return [];
    const group = techniques[form.id];
    if (!group) return [];
    return group.moves
      .filter(
        (t) =>
          (!category || category === t.category) &&
          (!term ||
            normalize(t.korean).includes(term) ||
            normalize(t.name).includes(term)),
      )
      .map((technique) => ({ form, technique, video: group.video }));
  });
  return (
    <>
      <header className="max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight">
          Técnicas de poomsae
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Busca por nombre en español o coreano. Toca una imagen para ver la
          demostración de Kukkiwon desde esa técnica.
        </p>
      </header>
      <div className="grid gap-2 sm:grid-cols-[1.3fr_1fr_1fr]">
        <Input
          type="search"
          aria-label="Buscar técnica"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          placeholder="Defensa baja, arae makgi…"
        />
        <NativeSelect
          aria-label="Tipo de técnica"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
          }}
        >
          <option value="">Todos los tipos</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Primera aparición"
          value={first}
          onChange={(e) => {
            setFirst(e.target.value);
          }}
        >
          <option value="">Todas las formas</option>
          {forms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" className="font-semibold">
          {results.length === 1 ? "1 técnica" : results.length + " técnicas"}
        </p>
        {(query || category || first) && (
          <Button
            variant="link"
            size="inline"
            onClick={() => {
              setQuery("");
              setFirst("");
              setCategory("");
            }}
          >
            Limpiar filtros
          </Button>
        )}
      </div>
      {results.length === 0 && (
        <p>Prueba con otro nombre o cambia los filtros.</p>
      )}
      <div className="grid min-w-0 items-start gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
        {results.map(({ form, technique: t, video }) => (
          <section key={t.korean} className="grid min-w-0 gap-3">
            <header>
              <p className="text-xs font-semibold text-muted-foreground">
                {t.category}
              </p>
              <h3 className="text-lg font-semibold">{t.name}</h3>
              <p className="text-sm text-primary" lang="ko-Latn">
                {t.korean}
              </p>
            </header>
            <a
              href={`https://www.youtube.com/watch?v=${video}&t=${t.start}s`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-black focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={`Ver ${t.name} en YouTube · Kukkiwon`}
            >
              {" "}
              <img
                className="size-full object-contain"
                src={`/poomsae/${form.id}-${t.start}.jpg`}
                alt={`Kukkiwon demuestra ${t.korean}`}
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
              />
              <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-black/80 px-2 py-1 text-xs font-semibold text-white group-hover:bg-primary">
                <CirclePlay size={18} />
                Ver en YouTube · {Math.floor(t.start / 60)}:
                {String(t.start % 60).padStart(2, "0")}
              </span>
            </a>{" "}
            <p className="text-sm leading-relaxed">{t.instructions}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b pb-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Primera aparición
                </p>
                <Button
                  variant="link"
                  size="inline"
                  className="min-h-9 px-0 text-left"
                  onClick={() => go("poomsae", form.id)}
                >
                  {form.name}
                  <ChevronRight size={14} />
                </Button>
              </div>
              <ButtonLink
                className="text-xs"
                href={manual + "#page=" + t.page}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Referencia de ${t.name}, Kukkiwon, página ${t.page}`}
              >
                Kukkiwon · pág. {t.page}
                <ExternalLink size={12} />
              </ButtonLink>
            </div>
          </section>
        ))}
      </div>
      <footer className="max-w-3xl border-t pt-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          Indicaciones resumidas en español a partir de{" "}
          <a
            className="underline"
            href={manual}
            target="_blank"
            rel="noopener noreferrer"
          >
            Taekwondo Technical Terminology de Kukkiwon
          </a>{" "}
          (2012). Cada página de referencia describe la técnica o su familia.
          Las imágenes proceden de los videos de Kukkiwon. La primera aparición
          corresponde a la primera vez que la serie destaca esa técnica en «Key
          Moves» dentro de las{" "}
          <a
            className="underline"
            href={source}
            target="_blank"
            rel="noopener noreferrer"
          >
            17 formas de Kukkiwon
          </a>{" "}
          y agrupa las repeticiones de ambos lados.
        </p>
      </footer>
    </>
  );
}
