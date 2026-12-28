// The eight point caps add up to the four official sections: 20, 20, 20, 40.
export const shinsa = {
  passingScore: 80,
  criteria: [
    { name: "Elasticidad y apertura", weight: 10 },
    { name: "Posturas y alineación", weight: 10 },
    { name: "Resistencia y fuerza", weight: 10 },
    { name: "Ejecución de patadas", weight: 10 },
    { name: "Examen escrito", weight: 20 },
    { name: "Poomsae", weight: 15 },
    { name: "Kyeorugi", weight: 15 },
    { name: "Dominio técnico y Kyeokpa según grado", weight: 10 },
  ],
};
export const theoryIndex = 4;
export const theoryMinimum = 16;
export const medals =
  "Competencias · Medallas oficiales verificadas como cinturón de color";
export function isShinsa(r: typeof shinsa | null) {
  return (
    r?.passingScore === shinsa.passingScore &&
    r.criteria.length === shinsa.criteria.length &&
    r.criteria.every(
      (c, i) =>
        c.name === shinsa.criteria[i]!.name &&
        c.weight === shinsa.criteria[i]!.weight,
    )
  );
}
