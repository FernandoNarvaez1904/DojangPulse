import { kickSections, kickFamilies, poomsaeKicks } from "./kick-families";
import { strikes } from "./strikes";
import { PoomsaeVideo } from "./poomsae-video";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  PlayCircle,
} from "lucide-react";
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
type Forms = readonly { id: string; name: string }[];
type Strike = (typeof strikes)[number];
const punches = strikes.filter((t) => t.category === "Puñetazos");
const sectionNames = new Set(kickSections.map((s) => s.title));
const visibleKicks = kickFamilies.flatMap(({ main, variants }) => [
  main,
  ...variants,
]);
function matches(t: Strike, term: string, filter: string) {
  if (
    filter &&
    filter !== t.form &&
    !(filter === "video" && t.clip) &&
    !(filter === "unlinked" && !t.form) &&
    !sectionNames.has(filter)
  )
    return false;
  return [t.korean, t.name, t.aliases].some((text) =>
    normalize(text).includes(term),
  );
}
function KickContent({ kick, forms }: { kick: Strike; forms: Forms }) {
  const { go } = useView();
  const form = forms.find((f) => f.id === kick.form);
  return (
    <div className="grid min-w-0 gap-3">
      {kick.clip && kick.poster && (
        <PoomsaeVideo
          form={kick.form ?? "golpes"}
          clip={kick.clip}
          poster={kick.poster}
          title={kick.korean}
          source={kick.source}
        />
      )}
      {"youtubeId" in kick && kick.youtubeId && (
        <ButtonLink
          className="justify-self-start text-sm"
          href={"https://www.youtube.com/watch?v=" + kick.youtubeId}
          target="_blank"
          rel="noopener noreferrer"
        >
          Video original de {kick.source} <ExternalLink size={14} />
        </ButtonLink>
      )}
      <p className="leading-relaxed">{kick.instructions}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        {form && (
          <Button variant="link" onClick={() => go("poomsae", form.id)}>
            Primera aparición · {form.name}
            <ChevronRight size={14} />
          </Button>
        )}
        {kick.page === null ? (
          <span className="text-sm text-muted-foreground">
            Normativa Shinsa Ji Do Kwan · Cinturón azul y azul avanzado · pág. 2
          </span>
        ) : (
          <ButtonLink
            className="text-xs"
            href={manual + "#page=" + kick.page}
            target="_blank"
            rel="noopener noreferrer"
          >
            Kukkiwon PDF · pág. {kick.page}
            <ExternalLink size={12} />
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
function KickPage({
  family,
  forms,
  term,
  filter,
}: {
  family: (typeof kickFamilies)[number];
  forms: Forms;
  term: string;
  filter: string;
}) {
  const { go } = useView();
  const { main, variants } = family;
  const selected = !matches(main, term, filter)
    ? variants.find((t) => matches(t, term, filter))
    : undefined;
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-3xl gap-4">
      <Button
        variant="link"
        className="justify-self-start"
        onClick={() => go("golpes")}
      >
        <ChevronLeft size={16} />
        Todas las patadas
      </Button>
      <header>
        <h2 lang="ko-Latn" className="text-2xl font-bold tracking-tight">
          {main.korean}
        </h2>
        <p className="text-muted-foreground">{main.name}</p>
      </header>
      <KickContent kick={main} forms={forms} />
      {variants.length > 0 && (
        <section>
          <h3 className="mb-2 text-lg font-bold">
            Variantes · {variants.length}
          </h3>
          <div className="divide-y rounded-xl border">
            {variants.map((t) => (
              <details
                className="group px-4"
                key={t.korean}
                open={selected === t}
                onToggle={(e) => {
                  if (!e.currentTarget.open)
                    e.currentTarget.querySelector("video")?.pause();
                }}
              >
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <strong lang="ko-Latn" className="block">
                      {t.korean}
                    </strong>
                    <span className="text-sm text-muted-foreground">
                      {t.name}
                    </span>
                  </span>
                  {t.clip && (
                    <PlayCircle
                      aria-label="Con video"
                      size={18}
                      className="text-primary"
                    />
                  )}
                  <ChevronDown className="group-open:rotate-180" size={18} />
                </summary>
                <div className="pb-3">
                  <KickContent kick={t} forms={forms} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
      <p className="text-sm text-muted-foreground">
        Practica los saltos y las acrobacias bajo supervisión.
      </p>
    </div>
  );
}
function KickDirectory({ term, filter }: { term: string; filter: string }) {
  const { go } = useView();
  const sections = kickSections
    .map(({ title, families }) => ({
      title,
      families: families.filter(
        ({ main, variants }) =>
          (!sectionNames.has(filter) || filter === title) &&
          [main, ...variants].some((t) => matches(t, term, filter)),
      ),
    }))
    .filter((s) => s.families.length);
  if (!sections.length)
    return <p role="status">Prueba con otro nombre o cambia los filtros.</p>;
  return (
    <div className="grid gap-7">
      {sections.map(({ title, families }) => (
        <section key={title}>
          <h3 className="mb-2 flex items-baseline gap-2 text-lg font-bold">
            {title}
            <span className="text-sm font-medium text-muted-foreground">
              {families.length}
            </span>
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {families.map(({ id, main, variants }) => {
              const match = !matches(main, term, filter)
                ? variants.find((t) => matches(t, term, filter))
                : undefined;
              return (
                <Button
                  variant="plain"
                  className="min-w-0 gap-3 rounded-xl border border-input p-2.5 hover:border-primary/50 hover:bg-muted"
                  key={id}
                  onClick={() => go("golpes", id)}
                >
                  {main.poster ? (
                    <img
                      src={main.poster}
                      loading="lazy"
                      alt=""
                      className="h-14 w-20 shrink-0 rounded-lg bg-muted object-cover"
                    />
                  ) : (
                    <span className="grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                      Pág. {main.page}
                    </span>
                  )}
                  <span className="grid min-w-0 flex-1 gap-1">
                    <strong lang="ko-Latn" className="text-base leading-tight">
                      {main.korean}
                    </strong>
                    <span className="leading-snug text-muted-foreground">
                      {main.name}
                    </span>
                    {(match || variants.length > 0) && (
                      <span className="text-xs font-medium text-primary">
                        {match?.korean ??
                          (variants.length === 1
                            ? "1 variante"
                            : variants.length + " variantes")}
                      </span>
                    )}
                  </span>
                  <ChevronRight size={17} className="text-muted-foreground" />
                </Button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
export default function TechniqueIndex({
  forms,
  striking = false,
}: {
  striking?: boolean;
  forms: Forms;
}) {
  const { id, go } = useView();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [first, setFirst] = useState("");
  const term = normalize(query);
  const family = striking ? kickFamilies.find((f) => f.id === id) : undefined;
  if (family)
    return (
      <KickPage
        key={family.id}
        family={family}
        forms={forms}
        term={term}
        filter={first}
      />
    );
  const browsing = striking && category !== "Puñetazos";
  const entries = striking
    ? browsing
      ? visibleKicks
      : punches
    : forms.flatMap(({ id }) => [
        ...(techniques[id]?.moves ?? []).map((t) => ({
          ...t,
          aliases: "",
          kind: "",
          form: id,
          clip: id + "-" + t.start,
          poster: "/poomsae/" + id + "-" + t.start + ".jpg",
        })),
        ...poomsaeKicks.filter((kick) => kick.form === id),
      ]);
  const results = (browsing ? [] : entries)
    .filter(
      (t) =>
        (!first || first === t.form) &&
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
          Busca por nombre en español o coreano. Cada video muestra una técnica
          con audio en español.{" "}
          {browsing && "Abre una patada para consultar sus variantes."}
        </p>
      </header>
      {striking && (
        <div
          role="group"
          aria-label="Tipo de golpe"
          className="flex gap-1 rounded-xl bg-muted p-1 sm:w-fit"
        >
          {["Patadas", "Puñetazos"].map((c) => (
            <Button
              key={c}
              variant="plain"
              aria-pressed={(category || "Patadas") === c}
              className="min-h-11 flex-1 justify-center gap-1 rounded-lg px-1 text-sm sm:px-5 aria-pressed:bg-background aria-pressed:text-primary aria-pressed:shadow-sm"
              onClick={() => {
                setCategory(c);
                setQuery("");
                setFirst("");
              }}
            >
              {c}
              <span className="text-xs">
                {c === "Patadas" ? kickFamilies.length : punches.length}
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
            browsing
              ? "Patada frontal, tornado, 720°…"
              : striking
                ? "Puño medio, jireugi…"
                : "Defensa baja, arae makgi…"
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
            {[...categories, "Patadas"].map((c) => (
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
          {browsing && (
            <>
              {kickSections.map((s) => (
                <option key={s.title}>{s.title}</option>
              ))}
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
      {(!browsing || query || first) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p role="status" className="font-semibold">
            {browsing
              ? null
              : results.length === 1
                ? "1 técnica"
                : results.length + " técnicas"}
          </p>
          {(query || (!striking && category) || first) && (
            <Button
              variant="link"
              size="inline"
              onClick={() => {
                setQuery("");
                setFirst("");
                if (!striking) setCategory("");
              }}
            >
              Limpiar filtros
            </Button>
          )}
        </div>
      )}
      {browsing ? (
        <KickDirectory term={term} filter={first} />
      ) : (
        <>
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
                    {t.name} · {(striking && t.kind) || t.category}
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
        </>
      )}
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
          técnica o su familia.{" "}
          {browsing
            ? "Las demostraciones incluyen videos de Kukkiwon, World Taekwondo y los canales de YouTube indicados en cada ficha."
            : "Las imágenes proceden de videos de Kukkiwon."}{" "}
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
