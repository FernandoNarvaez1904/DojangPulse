import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const contactsListInput = z.strictObject({ ...directory });
export async function contactsList(
  c: Context,
  i: z.output<typeof contactsListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "p.name COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.* FROM @contacts p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name||' '||coalesce(p.phone,'')||' '||coalesce(p.email,'')),lower(?))>0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
