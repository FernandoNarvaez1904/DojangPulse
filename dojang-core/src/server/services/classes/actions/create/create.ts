import {
  type Context,
  allow,
  z,
  id,
  student,
  ulid,
  amount,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const classesCreateInput = z.strictObject({
  coach: student,
  groups: z.array(amount).min(1).max(20),
  start: z.number().int().positive(),
  end: z.number().int().positive(),
});
export async function classesCreate(
  c: Context,
  i: z.output<typeof classesCreateInput>,
) {
  allow(c, "staff");
  const key = ulid(),
    coach = await person(c, i.coach);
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
