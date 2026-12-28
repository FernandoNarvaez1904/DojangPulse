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
});
