import { publicId, resolveMany } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  ulid,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const classesCreateInput = z.strictObject({
  coachId: student,
  groups: z.array(publicId).min(1).max(20),
  start: z.number().int().positive(),
  end: z.number().int().positive(),
});
export async function classesCreate(
  c: Context,
  input: z.output<typeof classesCreateInput>,
) {
  allow(c, "staff");
  const i = { ...input, groups: await resolveMany(c, "groups", input.groups) };

  const key = ulid(),
    coach = await person(c, i.coachId);
  return (
    await write(c, "classes.create", key, [
      stmt(
        c,
        "INSERT INTO @classSession(public_id,coach_id,start_time,end_time) VALUES(?,?,?,?)",
        key,
        coach,
        i.start,
        i.end,
      ),
      ...i.groups.flatMap((g) => [
        stmt(
          c,
          "INSERT INTO @classSessionGroup(session_id,group_id) SELECT s.id,g.id FROM @classSession s,@groups g WHERE s.public_id=? AND g.id=? AND g.archived_at IS NULL",
          key,
          g,
        ),
        guard(c),
      ]),
      stmt(c, "SELECT public_id FROM @classSession WHERE public_id=?", key),
    ])
  )[0];
}
