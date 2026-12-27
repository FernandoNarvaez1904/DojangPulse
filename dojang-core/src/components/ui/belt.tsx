import { beltByName, beltColor, belts } from "../../ranks";
export function Belt({
  name,
  code,
  iconOnly = false,
}: {
  name?: string | null;
  code?: string | null;
  iconOnly?: boolean;
}) {
  const b = code
    ? belts.find((x) => x.code === code)
    : beltByName(name ?? null);
  if (!b) return iconOnly ? null : <>{name ?? "—"}</>;
  return (
    <span className="belt-label">
      <i
        aria-hidden="true"
        className="belt"
        style={{ background: beltColor(b) }}
      />
      {!iconOnly && b.name}
    </span>
  );
}
export function RankTitle({ title }: { title: string }) {
  const [from, to] = title.split(" → ");
  return from && beltByName(from) ? (
    <>
      <Belt name={from} />
      {to && (
        <>
          {" "}
          → <Belt name={to} />
        </>
      )}
    </>
  ) : (
    <>{title}</>
  );
}
