import { z, name, amount } from "./core";
import { publicId } from "./identity";
export const studentInput = z.strictObject({
  firstName: name,
  lastName: name,
  birthDate: z.iso.date(),
  height: amount.optional(),
  weight: amount.optional(),
  phone: name.optional(),
  email: z.email().optional(),
  address: name.optional(),
  rankId: publicId,
});
