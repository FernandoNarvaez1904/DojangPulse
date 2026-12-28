// Additive, repeatable school configuration. Preserve existing targets and evaluations.
import { medals } from "../src/lib/shinsa.ts";
const forms = ["Il", "I", "Sam", "Sa", "O", "Yuk", "Chil", "Pal"].map(
  (n, i) => `Taegeuk ${i + 1} · ${n} Jang`,
);
const syllabus = [
  [
    "Fundamentos · Kibon Dongjak",
    "Postura · Seogi básico",
    "Pateo · Ap-chagi (frontal)",
    "Pateo · Dollyeo-chagi (circular)",
    "Teoría · Significado del cinturón blanco",
    "Teoría · Saludo marcial y comportamiento",
    "Teoría · Conteo en coreano del 1 al 10",
    "Combate · Guardia y desplazamientos básicos",
  ],
  [
    "Fundamentos · Dominio de Kibon Dongjak",
    "Pateo · Mireo-chagi (empuje)",
    "Pateo · Tres patadas iniciales",
    "Teoría · Comandos básicos en coreano",
    "Teoría · Significado del cinturón amarillo",
    "Combate · Pasos pactados",
    "Combate · Autocontrol y distancia",
  ],
  [
    "Pateo · Yeop-chagi (lateral)",
    "Pateo · Naeryeo-chagi (descendente)",
    "Teoría · Origen del Taekwondo",
    "Teoría · Historia inicial del Taekwondo",
    "Combate · Combate controlado",
    "Combate · Mantenimiento de guardia",
  ],
  [
    "Pateo · An-chagi (hacia adentro)",
    "Pateo · Bakkat-chagi (hacia afuera)",
    "Pateo · Dominio de siete patadas",
    "Teoría · Fundación del Kukkiwon",
    "Teoría · Terminología de las patadas",
    "Combate · Control de distancia y guardia",
  ],
  [
    "Pateo · Dwi-chagi (hacia atrás)",
    "Pateo · Huryeo-chagi (gancho)",
    "Teoría · Vocabulario de técnicas fundamentales",
    "Teoría · Cinco principios del Taekwondo",
    "Combate · Combinaciones de dos patadas",
    "Combate · Desplazamientos tácticos básicos",
  ],
  [
    "Pateo · Biteureo-chagi (torsión)",
    "Pateo · Dominio de las diez patadas básicas",
    "Teoría · Terminología fundamental completa",
    "Teoría · Aplicación de los cinco principios",
    "Combate · Combinaciones múltiples",
    "Combate · Desplazamiento táctico y precisión",
  ],
  [
    "Pateo · Patadas a zona alta (Eolgul)",
    "Pateo · Dubal-chagi (patadas dobles)",
    "Pateo · Bandae-dollyeo-chagi (giro sin salto)",
    "Teoría · Historia de los Kwans",
    "Teoría · Personajes históricos del Taekwondo",
    "Combate · Fintas y estrategia",
    "Liderazgo · Apoyo a cinturones inferiores",
  ],
  [
    "Pateo · Momdollyeo-yeop-chagi (lateral con giro)",
    "Pateo · Diez patadas a zona alta",
    "Pateo · Combinaciones dobles y giros",
    "Teoría · Filosofía del Taekwondo",
    "Teoría · Mentalidad de servicio",
    "Combate · Contraataques y anticipación",
    "Liderazgo · Orientación a grados menores",
  ],
  [
    "Pateo · Dwi-huryeo-chagi (gancho con giro)",
    "Pateo · Dolgae-chagi (tornado)",
    "Pateo · Ttwieo-ap-chagi (frontal con salto)",
    "Rompimiento · Kyeokpa de precisión",
    "Teoría · Dominio filosófico del Taekwondo",
    "Combate · Combate libre y control táctico",
    "Liderazgo · Apoyo al Maestro",
  ],
];
const black = [
  ...forms,
  "Pateo · Diez patadas básicas",
  "Pateo · Ttwieo-dwi-chagi (atrás con salto)",
  "Pateo · Ttwieo-yeop-chagi (lateral con salto)",
  "Pateo · Giros y saltos especiales",
  "Pateo · Combinaciones avanzadas",
  "Rompimiento · Kyeokpa de precisión",
  "Rompimiento · Kyeokpa de potencia",
  "Combate · Dominio integral de Kyeorugi",
  "Teoría · Historia y filosofía integral",
  "Teoría · Terminología coreana completa",
  "Liderazgo · Conducta ejemplar y enseñanza",
  medals,
];
const goals = [];
function add(code, names) {
  for (const name of [...names, "Elasticidad y postura", "Condición física"])
    goals.push({
      code,
      name,
      unit: name === medals ? "repetitions" : "level",
      target: name === medals ? 10 : 8,
    });
}
syllabus.forEach((items, i) =>
  add("GUP_" + (9 - i), [
    ...(i ? [forms[i - 1]] : []),
    ...(i > 1
      ? [
          i === 2
            ? "Poomsae · Repaso de Taegeuk 1"
            : "Poomsae · Dominio de Taegeuk 1–" + (i - 1),
        ]
      : []),
    ...items,
  ]),
);
for (const prefix of ["POOM_", "DAN_"]) {
  add(prefix + 1, black);
  const masters = [
    "Koryo",
    "Keumgang",
    "Taebaek",
    "Pyongwon",
    "Jitae",
    "Cheonkwon",
    "Hansu",
    "Ilyeo",
  ];
  masters
    .slice(0, prefix === "POOM_" ? 3 : 8)
    .forEach((form, i) => add(prefix + (i + 2), [form]));
}
export const curriculum = `WITH goals AS (
SELECT value->>'$.code' code,value->>'$.name' name,value->>'$.unit' unit,value->>'$.target' target
FROM json_each('${JSON.stringify(goals).replaceAll("'", "''")}')
)
INSERT INTO "dojang-core_rankRequirement"(public_id,rankId,name,levelNeeded,unit,isTimeRequired)
SELECT lower(hex(randomblob(16))),r.id,g.name,g.target,g.unit,0
FROM goals g JOIN "dojang-core_ranks" r ON r.code=g.code AND r.archived_at IS NULL
WHERE NOT EXISTS (SELECT 1 FROM "dojang-core_rankRequirement" q WHERE q.rankId=r.id AND q.name=g.name)
RETURNING id`;
