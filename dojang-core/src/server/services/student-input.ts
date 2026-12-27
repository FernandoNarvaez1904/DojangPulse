import { rankCode } from "../../ranks";
import { z, name, amount } from "./core";
export const studentInput = z.strictObject({
  firstName: name,
  lastName: name,
  birthDate: z.iso.date(),
  height: amount.optional(),
  weight: amount.optional(),
  phone: name.optional(),
  email: z.email().optional(),
  address: name.optional(),
  rankId: rankCode,
  membership: z
    .strictObject({
      plan: name,
      fee: amount,
      start: z.iso.date(),
      end: z.iso.date().optional(),
    })
    .refine((m) => !m.end || m.end >= m.start, "Invalid membership dates"),
});
