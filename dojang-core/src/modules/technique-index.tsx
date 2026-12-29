import { strikes } from "./strikes";
import { PoomsaeVideo } from "./poomsae-video";
import { useState } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useView } from "../lib/navigation";
import { categories, techniques } from "./poomsae-techniques";

const manual = "https://research.kukkiwon.or.kr/homepage/boardMedia/11635";
const source =
  "https://www.kukkiwon.or.kr/eng/board/list?boardManagementNo=55&menuLevel=3&menuNo=72";
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f°\s-]/g, "")
    .replaceAll("chagui", "chagi");
}
export default function TechniqueIndex({
  forms,
  striking = false,
}: {
  striking?: boolean;
  forms: readonly { id: string; name: string }[];
}) {
  const { go } = useView();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [first, setFirst] = useState("");
  const term = normalize(query);
  const entries = striking
    ? strikes
    : forms.flatMap(({ id }) =>
        (techniques[id]?.moves ?? []).map((t) => ({
          ...t,
          aliases: "",
          kind: "",
          form: id,
          clip: id + "-" + t.start,
          poster: "/poomsae/" + id + "-" + t.start + ".jpg",
        })),
      );
  const results = entries
    .filter(
      (t) =>
        (!first ||
          first === t.form ||
          first === t.kind ||
          (first === "video" && t.clip) ||
          (first === "unlinked" && !t.form)) &&
        (!category || category === t.category) &&
        (!term ||
          normalize(t.korean).includes(term) ||
          normalize(t.name).includes(term) ||
          normalize(t.aliases).includes(term)),
    )
    .map((technique) => {
      const form = forms.find((f) => f.id === technique.form);
      return { form, technique };
    });
  return (
    <>
      <header className="max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight">
          {striking ? "Técnicas de golpe" : "Técnicas de poomsae"}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {striking &&
            "Explora las patadas de Kukkiwon y sus variantes, con o sin poomsae. "}
          Busca por nombre en español o coreano. Cada video muestra una técnica
          con audio en español.{" "}
          {striking && "Practica los saltos y las acrobacias bajo supervisión."}
        </p>
      </header>
      {striking && (
        <div
          role="group"
          aria-label="Tipo de golpe"
          className="flex gap-1 rounded-xl bg-muted p-1 sm:w-fit"
        >
          {["", "Patadas", "Puñetazos"].map((c) => (
            <Button
              key={c}
              variant="plain"
              aria-pressed={category === c}
              className="min-h-11 flex-1 justify-center gap-1 rounded-lg px-1 text-sm sm:px-5 aria-pressed:bg-background aria-pressed:text-primary aria-pressed:shadow-sm"
              onClick={() => {
                setCategory(c);
                setFirst("");
              }}
            >
              {c || "Todas"}
              <span className="text-xs">
                {entries.filter((t) => !c || t.category === c).length}
              </span>
            </Button>
          ))}
        </div>
      )}
      <div
        className={
          striking
            ? "grid gap-2 sm:grid-cols-2"
            : "grid gap-2 sm:grid-cols-[1.3fr_1fr_1fr]"
        }
      >
        <Input
          type="search"
          aria-label="Buscar técnica"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          placeholder={
            striking ? "Patada frontal, jireugi…" : "Defensa baja, arae makgi…"
          }
        />
        {!striking && (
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
        )}
        <NativeSelect
          aria-label={striking ? "Filtrar técnicas" : "Primera aparición"}
          value={first}
          onChange={(e) => {
            setFirst(e.target.value);
          }}
        >
          <option value="">
            {striking ? "Todos los grupos" : "Todas las formas"}
          </option>
          {striking && category !== "Puñetazos" && (
            <>
              <option value="Principal">Patadas principales</option>
              <option value="Variante">Variantes de patada</option>
              <option value="video">Con video</option>
              <option value="unlinked">Sin forma asociada</option>
            </>
          )}
          <optgroup label="Primera aparición">
            {forms
              .filter(
                (f) =>
                  !striking ||
                  entries.some(
                    (t) =>
                      t.form === f.id && (!category || t.category === category),
                  ),
              )
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
          </optgroup>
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
        {results.map(({ form, technique: t }) => (
          <section key={t.korean} className="grid min-w-0 gap-3">
            <header>
              <h3 lang="ko-Latn" className="text-lg font-bold">
                {t.korean}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t.name} · {t.kind || t.category}
              </p>
            </header>
            {t.clip && t.poster && (
              <PoomsaeVideo
                form={form?.id ?? "golpes"}
                clip={t.clip}
                title={t.korean}
                poster={t.poster}
              />
            )}
            <p className="text-sm leading-relaxed">{t.instructions}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b pb-2">
              {form && (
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
              )}
              <ButtonLink
                className="text-xs"
                href={manual + "#page=" + t.page}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Referencia de ${t.name}, Kukkiwon, página ${t.page}`}
              >
                Kukkiwon PDF · pág. {t.page}
                <ExternalLink size={12} />
              </ButtonLink>
            </div>
          </section>
        ))}
      </div>
      <footer className="max-w-3xl border-t pt-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          Consulta el manual oficial en español{" "}
          <a
            className="underline"
            href={manual}
            target="_blank"
            rel="noopener noreferrer"
          >
            Terminología técnica del Taekwondo de Kukkiwon
          </a>{" "}
          (2011). Las páginas del PDF se cuentan desde la portada y describen la
          técnica o su familia. Las imágenes proceden de los videos de Kukkiwon.
          La primera aparición corresponde a la primera vez que la serie destaca
          esa técnica en «Key Moves» dentro de las{" "}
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
