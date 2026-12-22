import {
  type Context,
  allow,
  z,
  id,
  ulid,
  stmt,
  guard,
  write,
  settings,
  schoolInput,
} from "../../../core";

export const settingsInitializeInput = z.strictObject({ config: schoolInput });
export async function settingsInitialize(
  c: Context,
  i: z.output<typeof settingsInitializeInput>,
) {
  allow(c);
  const value = JSON.stringify(i.config);
  return write(c, "settings.initialize", "school", [
    stmt(c, "INSERT INTO @school_settings VALUES(1,?)", value),
    guard(c),
    stmt(
      c,
      "INSERT INTO @entity_version VALUES(?,'settings','school',?,?,?) RETURNING id",
      ulid(),
      value,
      c.userId,
      Date.now(),
    ),
  ]);
}
