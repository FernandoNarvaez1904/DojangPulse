import { z } from "zod";
export const cardLabels = {
  name: "Nombre completo",
  photo: "Foto",
  rank: "Grado y cinta",
  birth: "Fecha de nacimiento",
  emergency: "Contacto de la ficha médica",
  contacts: "Otros contactos de emergencia",
  allergies: "Alergias",
  conditions: "Condiciones médicas",
  instructions: "Indicaciones de emergencia",
  blood: "Tipo de sangre",
};
export type CardField = keyof typeof cardLabels;
export const cardFields = Object.keys(cardLabels) as CardField[];
export const visibility = z.array(z.enum(cardFields)).max(cardFields.length);
