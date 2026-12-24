import { Temporal } from "@js-temporal/polyfill";
import { type Context, page, name, z, fail, settings } from "./core";
export const ordered = {
  ...page,
  sort: z.enum(["asc", "desc"]).default("asc"),
};
export const directory = {
  ...ordered,
  search: name.optional(),
  archived: z.boolean().default(false),
  sortBy: z.enum(["created", "name"]).default("created"),
};
export const range = {
  ...ordered,
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
};
export const classFilters = {
  ...range,
  state: z.enum(["scheduled", "active", "completed", "cancelled"]).optional(),
};
export function order(sort: "asc" | "desc") {
  return sort === "asc" ? "ASC" : "DESC";
}
export function dates(i: { startDate?: string; endDate?: string }) {
  if (i.startDate && i.endDate && i.endDate < i.startDate) fail("BAD_REQUEST");
  return [i.startDate ?? "0001-01-01", i.endDate ?? "9999-12-31"] as const;
}
export async function times(
  c: Context,
  i: { startDate?: string; endDate?: string },
) {
  dates(i);
  if (!i.startDate && !i.endDate)
    return [-8640000000000000, 8640000000000000] as const;
  const { timezone } = await settings(c);
  return [
    i.startDate
      ? Temporal.PlainDate.from(i.startDate).toZonedDateTime(timezone)
          .epochMilliseconds
      : -8640000000000000,
    i.endDate
      ? Temporal.PlainDate.from(i.endDate)
          .add({ days: 1 })
          .toZonedDateTime(timezone).epochMilliseconds
      : 8640000000000000,
  ] as const;
}
