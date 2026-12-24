import { publicId } from "../../../identity";
import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const requirementsListInput = z.strictObject({
  ...directory,
  rankId: publicId,
});
export async function requirementsList(
  c: Context,
  i: z.output<typeof requirementsListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "p.name COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.* FROM @rankRequirement p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name),lower(?))>0 AND p.rankId=(SELECT id FROM @ranks WHERE public_id=?) ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    i.rankId,
    i.limit + 1,
    c.position ?? 0,
  );
}
