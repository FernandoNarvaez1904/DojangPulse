import {
  type Context,
  allow,
  z,
  stmt,
  guard,
  write,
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
  ]);
}
