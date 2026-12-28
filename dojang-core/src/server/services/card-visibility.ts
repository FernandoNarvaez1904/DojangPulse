import { cardFields, type CardField } from "../../lib/card-visibility";
// Persisted flags. 511 preserves the original fields and excludes blood type.
const bits: Record<CardField, number> = {
  name: 1,
  photo: 2,
  rank: 4,
  birth: 8,
  emergency: 16,
  contacts: 32,
  allergies: 64,
  conditions: 128,
  instructions: 256,
  blood: 512,
};
export function encodeVisibility(fields: CardField[]) {
  return fields.reduce((mask, key) => mask | bits[key], 0);
}
export function visibleFields(mask: number) {
  return cardFields.filter((key) => mask & bits[key]);
}
