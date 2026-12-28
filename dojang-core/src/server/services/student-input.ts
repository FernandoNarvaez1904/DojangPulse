import { rankCode } from "../../ranks";
import { z, name } from "./core";
export const measurement = z.number().positive().max(1e12);
export const studentInput = z.strictObject({
  firstName: name,
  lastName: name,
  birthDate: z.iso.date(),
  height: measurement.optional(),
  weight: measurement.optional(),
  phone: name.optional(),
  email: z.email().optional(),
  address: name.optional(),
  rankId: rankCode,
});
