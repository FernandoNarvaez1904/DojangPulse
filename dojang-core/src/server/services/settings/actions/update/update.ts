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

export const settingsUpdateInput = z.strictObject({ config: schoolInput });
export async function settingsUpdate(
  c: Context,
  i: z.output<typeof settingsUpdateInput>,
) {
  allow(c);
  const value = JSON.stringify(i.config);
  return write(c, "settings.update", "school", [
    stmt(
      c,
      "UPDATE @school_settings SET config=? WHERE id=1 AND json_extract(config,'$.currency')=? AND json_extract(config,'$.precision')=?",
      value,
      i.config.currency,
      i.config.precision,
    ),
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
