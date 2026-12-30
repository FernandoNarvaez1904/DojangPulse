export const categories = [
  "Posiciones y pasos",
  "Defensas",
  "Golpes",
  "Puñetazos",
  "Preparación y control",
] as const;
type Technique = {
  category: (typeof categories)[number];
  korean: string;
  name: string;
  page: number;
  start: number;
  instructions: string;
};
// Kukkiwon Key Moves, in video order. Omit kicks and repeated techniques.
// Page numbers refer to Kukkiwon’s Spanish PDF, Terminología técnica del Taekwondo (2011), counting the cover as page 1.
export const techniques: Record<string, { video: string; moves: Technique[] }> =
  {
    "taegeuk-1": {
      video: "WhkjRruCBTo",
      moves: [
        {
          category: "Preparación y control",
          korean: "Gibon-junbi",
          name: "Preparación básica",
          page: 54,
          start: 161,
          instructions:
            "Desde pies juntos, abre con el izquierdo. Sube las manos abiertas al pecho y bájalas cerrando los puños frente al abdomen.",
        },
        {
          category: "Defensas",
          korean: "Arae-makgi",
          name: "Defensa baja",
          page: 68,
          start: 216,
          instructions:
            "Prepara el puño junto al hombro opuesto. Baja el antebrazo en diagonal hacia fuera y recoge el otro puño a la cintura.",
        },
        {
          category: "Puñetazos",
          korean: "Momtong jireugi",
          name: "Puño medio",
          page: 44,
          start: 250,
          instructions:
            "Lleva un puño desde la cintura hasta el centro del torso. Gira el antebrazo al extenderlo y recoge el puño opuesto al mismo tiempo.",
        },
        {
          category: "Defensas",
          korean: "Momtong an-makgi",
          name: "Defensa media hacia dentro",
          page: 58,
          start: 305,
          instructions:
            "Abre el brazo a un lado y flexiona el codo. Lleva el antebrazo de fuera hacia el centro del torso con el puño arriba.",
        },
        {
          category: "Defensas",
          korean: "Eolgul-makgi",
          name: "Defensa alta",
          page: 69,
          start: 344,
          instructions:
            "Eleva el antebrazo desde el lado contrario. Termina por encima de la frente, con la muñeca más alta que el codo.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Narani-seogi",
          name: "Pies paralelos",
          page: 87,
          start: 408,
          instructions:
            "Separa los pies al ancho de los hombros. Orienta ambas puntas al frente y centra el peso.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Ap-seogi",
          name: "Paso corto",
          page: 82,
          start: 423,
          instructions:
            "Avanza la distancia de un paso natural. Apoya toda la planta y mantén el cuerpo erguido entre ambos pies.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Apgubi",
          name: "Posición larga hacia delante",
          page: 82,
          start: 448,
          instructions:
            "Da un paso largo y flexiona la rodilla delantera. Lleva el peso hacia delante con el talón posterior apoyado.",
        },
      ],
    },
    "taegeuk-2": {
      video: "tGlrUplKHh8",
      moves: [
        {
          category: "Puñetazos",
          korean: "Eolgul-jireugi",
          name: "Puño alto",
          page: 44,
          start: 132,
          instructions:
            "Proyecta el puño desde la cintura hasta la altura de la cara. Alinea la muñeca con el antebrazo y recoge la mano contraria.",
        },
      ],
    },
    "taegeuk-3": {
      video: "ksSqKt0UkWo",
      moves: [
        {
          category: "Golpes",
          korean: "Sonnal mok-chigi",
          name: "Golpe interior con el canto de la mano",
          page: 31,
          start: 148,
          instructions:
            "Prepara la mano abierta a un lado. Traza un arco hacia dentro a la altura del cuello con el canto del meñique por delante.",
        },
        {
          category: "Defensas",
          korean: "Sonnal momtong bakkat-makgi",
          name: "Defensa media con un canto de mano",
          page: 60,
          start: 228,
          instructions:
            "Junta los dedos y recoge el pulgar. Abre el antebrazo hacia fuera a la altura del torso y lleva la otra mano a la cintura.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Dwitgubi",
          name: "Posición atrasada",
          page: 83,
          start: 276,
          instructions:
            "Coloca los pies en ángulo recto y flexiona las rodillas. Carga la mayor parte del peso sobre la pierna de atrás.",
        },
        {
          category: "Puñetazos",
          korean: "Dubeon-jireugi",
          name: "Dos puños consecutivos",
          page: 44,
          start: 308,
          instructions:
            "Lanza dos golpes rectos alternando los brazos. Al recoger el primer puño impulsa el segundo hacia el mismo punto.",
        },
      ],
    },
    "taegeuk-4": {
      video: "Lt917gacJho",
      moves: [
        {
          category: "Defensas",
          korean: "Sonnal geodeureo-makgi",
          name: "Defensa media con ambas manos abiertas",
          page: 64,
          start: 175,
          instructions:
            "Lleva una mano hacia fuera con el canto al frente. Coloca la otra frente al plexo solar con la palma arriba para apoyar la defensa.",
        },
        {
          category: "Golpes",
          korean: "Pyeonsonkkeut sewo-jjireugi",
          name: "Punta de dedos vertical",
          page: 50,
          start: 223,
          instructions:
            "Extiende la mano con los dedos juntos y el pulgar arriba. La otra palma presiona hacia abajo bajo el codo que avanza.",
        },
        {
          category: "Golpes",
          korean: "Jebipum mok-chigi",
          name: "Golpe en posición de golondrina",
          page: 35,
          start: 260,
          instructions:
            "Eleva una mano abierta por encima de la frente. Al mismo tiempo, traza con el canto de la otra mano un arco hacia dentro.",
        },
        {
          category: "Golpes",
          korean: "Deungjumeok ap-chigi",
          name: "Golpe frontal de revés",
          page: 31,
          start: 378,
          instructions:
            "Recoge el puño cerca de la axila opuesta. Proyecta el dorso de los nudillos hacia delante con un movimiento del antebrazo.",
        },
      ],
    },
    "taegeuk-5": {
      video: "VdqNEAHWCBM",
      moves: [
        {
          category: "Golpes",
          korean: "Mejumeok naeryeo-chigi",
          name: "Martillo descendente",
          page: 35,
          start: 159,
          instructions:
            "Eleva el puño cerrado. Baja el brazo en arco presentando el borde acolchado del lado del meñique.",
        },
        {
          category: "Golpes",
          korean: "Palgup dollyeo-chigi",
          name: "Codazo circular",
          page: 34,
          start: 196,
          instructions:
            "Flexiona el brazo y acerca el puño al torso. Gira la cintura y conduce el codo en un arco horizontal.",
        },
        {
          category: "Golpes",
          korean: "Palgup pyojeok-chigi",
          name: "Codazo a la palma",
          page: 37,
          start: 244,
          instructions:
            "Presenta la palma abierta como referencia. Gira el torso y acerca el codo opuesto a la palma con control.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Dwi-kkoa-seogi",
          name: "Cruce por detrás",
          page: 85,
          start: 276,
          instructions:
            "Pasa un pie detrás de la pierna de apoyo. Flexiona ambas rodillas y deja elevado el talón del pie cruzado.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Yeop-seogi",
          name: "Posición lateral",
          page: 88,
          start: 313,
          instructions:
            "Desde pies paralelos gira una punta un cuarto de vuelta hacia fuera. El pie que gira da nombre al lado de la posición, izquierdo o derecho.",
        },
      ],
    },
    "taegeuk-6": {
      video: "jcBwWo4wN7c",
      moves: [
        {
          category: "Defensas",
          korean: "Hansonnal eolgul biteureo-makgi",
          name: "Defensa alta con giro y canto de mano",
          page: 61,
          start: 148,
          instructions:
            "Con la mano abierta, rota el tronco hacia el lado de la defensa. Eleva el canto hacia fuera a la altura de la cabeza.",
        },
        {
          category: "Defensas",
          korean: "Eolgul bakkat-makgi",
          name: "Defensa alta hacia fuera",
          page: 60,
          start: 217,
          instructions:
            "Parte del lado opuesto y abre el antebrazo por fuera de la línea de la cara. Termina con el puño arriba.",
        },
        {
          category: "Defensas",
          korean: "Arae hecheo-makgi",
          name: "Apertura baja",
          page: 66,
          start: 255,
          instructions:
            "Cruza los antebrazos frente al cuerpo. Separa los puños hacia abajo y hacia los lados hasta quedar frente a los muslos.",
        },
        {
          category: "Defensas",
          korean: "Batangson momtong-makgi",
          name: "Defensa media con la base de la palma",
          page: 58,
          start: 292,
          instructions:
            "Lleva la mano abierta desde fuera hacia el centro. Orienta la base de la palma hacia delante y mantén el codo bajo.",
        },
      ],
    },
    "taegeuk-7": {
      video: "6FUM1p6qqhQ",
      moves: [
        {
          category: "Defensas",
          korean: "Sonnal geodeureo arae-makgi",
          name: "Defensa baja con cantos de mano",
          page: 68,
          start: 176,
          instructions:
            "Extiende un canto en diagonal hacia abajo. Lleva la otra mano abierta frente al torso como apoyo.",
        },
        {
          category: "Defensas",
          korean: "Geodeureo batangson an-makgi",
          name: "Defensa de palma con apoyo",
          page: 64,
          start: 236,
          instructions:
            "Desvía hacia dentro con la base de la palma. Coloca el puño contrario bajo el brazo que defiende para reforzarlo.",
        },
        {
          category: "Preparación y control",
          korean: "Bojumeok-junbi",
          name: "Puño cubierto",
          page: 53,
          start: 290,
          instructions:
            "Junta los pies y cierra el puño derecho. Envuélvelo con la mano izquierda y eleva las manos juntas frente al cuerpo.",
        },
        {
          category: "Defensas",
          korean: "Gawi-makgi",
          name: "Defensa de tijera",
          page: 63,
          start: 329,
          instructions:
            "Cruza los antebrazos frente al pecho. Abre uno hacia fuera con la cara interna de la muñeca y baja el otro simultáneamente.",
        },
        {
          category: "Golpes",
          korean: "Mureup-chigi",
          name: "Golpe de rodilla",
          page: 37,
          start: 359,
          instructions:
            "Eleva la rodilla con la pierna plegada. Coordina el ascenso con un tirón de ambas manos hacia abajo.",
        },
        {
          category: "Defensas",
          korean: "Momtong hecheo-makgi",
          name: "Apertura media",
          page: 66,
          start: 374,
          instructions:
            "Cruza los antebrazos y sepáralos al mismo tiempo hacia ambos lados. Acaba con los puños altos y los codos flexionados.",
        },
        {
          category: "Puñetazos",
          korean: "Dujumeok jeocheo-jireugi",
          name: "Doble puño invertido",
          page: 47,
          start: 398,
          instructions:
            "Parte con los codos cerca del torso. Impulsa los dos puños hacia delante y arriba con las palmas orientadas hacia ti.",
        },
        {
          category: "Defensas",
          korean: "Arae eotgeoreo-makgi",
          name: "Defensa baja en cruz",
          page: 65,
          start: 453,
          instructions:
            "Junta los antebrazos frente al cuerpo y bájalos a la vez. Mantén las muñecas cruzadas en forma de equis.",
        },
        {
          category: "Golpes",
          korean: "Deungjumeok bakkat-chigi",
          name: "Revés hacia fuera",
          page: 32,
          start: 487,
          instructions:
            "Prepara el puño junto al lado opuesto del pecho. Abre el antebrazo hacia fuera con el dorso de los nudillos por delante.",
        },
        {
          category: "Puñetazos",
          korean: "Yeop-jireugi",
          name: "Puño lateral",
          page: 48,
          start: 542,
          instructions:
            "Desde la posición de jinete, dirige la mirada a un lado. Extiende el puño hacia ese lado mientras recoges el contrario.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Beom-seogi",
          name: "Posición de tigre",
          page: 82,
          start: 566,
          instructions:
            "Carga el peso atrás y flexiona ambas piernas. Acerca las rodillas y apoya solo la parte delantera del pie que va delante.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Juchum-seogi",
          name: "Posición de jinete",
          page: 84,
          start: 611,
          instructions:
            "Separa los pies paralelos a unos dos anchos de hombros. Baja la cadera flexionando ambas rodillas por igual y mantén el tronco erguido.",
        },
      ],
    },
    "taegeuk-8": {
      video: "Gr_Je2ZkgkI",
      moves: [
        {
          category: "Defensas",
          korean: "Geodeureo bakkat-makgi",
          name: "Defensa exterior con apoyo",
          page: 64,
          start: 206,
          instructions:
            "Abre un antebrazo a la altura del torso. Lleva el otro puño frente al cuerpo para apoyar la defensa.",
        },
        {
          category: "Defensas",
          korean: "Oesanteul-makgi",
          name: "Defensa de media montaña",
          page: 69,
          start: 236,
          instructions:
            "Abre un antebrazo a la altura de la cara y extiende el otro hacia abajo en el lado contrario. Termina ambas acciones a la vez.",
        },
        {
          category: "Puñetazos",
          korean: "Danggyeo-jireugi",
          name: "Puño con tracción",
          page: 45,
          start: 275,
          instructions:
            "Simula sujetar y atraer con una mano. Con la otra impulsa el puño invertido hacia arriba mientras acercas el codo al cuerpo.",
        },
        {
          category: "Defensas",
          korean: "Geodeureo arae-makgi",
          name: "Defensa baja con apoyo",
          page: 67,
          start: 319,
          instructions:
            "Lleva un antebrazo hacia abajo y fuera. Recoge el puño contrario delante del abdomen para acompañar el bloqueo.",
        },
      ],
    },
    koryo: {
      video: "mGa60JDtWmg",
      moves: [
        {
          category: "Preparación y control",
          korean: "Tongmilgi-junbi",
          name: "Preparación de empuje",
          page: 55,
          start: 187,
          instructions:
            "Con los pies paralelos, eleva las manos desde el vientre hasta la cara. Extiende ambas palmas despacio como si empujaras un tronco.",
        },
        {
          category: "Golpes",
          korean: "Jeocheo-jjireugi",
          name: "Punta de dedos con la palma arriba",
          page: 50,
          start: 288,
          instructions:
            "Junta y extiende los dedos. Gira la palma hacia arriba y dirige las puntas en línea recta hacia la zona baja.",
        },
        {
          category: "Preparación y control",
          korean: "Mureup nulleo-kkeokgi",
          name: "Presión sobre la rodilla",
          page: 56,
          start: 297,
          instructions:
            "En el aire, representa el apoyo de una pierna con una mano. La otra palma presiona en sentido opuesto sobre la rodilla imaginaria.",
        },
        {
          category: "Golpes",
          korean: "Palgup yeop-chigi",
          name: "Codazo lateral",
          page: 38,
          start: 332,
          instructions:
            "Pliega el brazo y lleva el puño frente al pecho. Proyecta el codo hacia un lado con el apoyo de la mano contraria.",
        },
        {
          category: "Golpes",
          korean: "Sonnal bakkat-chigi",
          name: "Golpe exterior con el canto",
          page: 32,
          start: 351,
          instructions:
            "Parte con la mano abierta cerca del hombro contrario. Extiende el brazo hacia fuera en arco con el canto por delante.",
        },
        {
          category: "Defensas",
          korean: "Hansonnal arae-makgi",
          name: "Defensa baja con un canto",
          page: 68,
          start: 367,
          instructions:
            "Lleva una mano abierta desde el hombro contrario hacia el muslo. Recoge la otra mano a la cintura en vez de dejarla en apoyo.",
        },
        {
          category: "Golpes",
          korean: "Ageumson ap-chigi",
          name: "Golpe con la horquilla de la mano",
          page: 32,
          start: 383,
          instructions:
            "Abre el espacio entre el pulgar y el índice. Proyecta esa curva hacia delante a la altura del cuello y mantén la muñeca alineada.",
        },
        {
          category: "Defensas",
          korean: "Batangson nulleo-makgi",
          name: "Presión descendente de palma",
          page: 68,
          start: 405,
          instructions:
            "Con la palma hacia abajo, presiona desde el pecho hasta la parte baja del torso. Mantén la base de la mano firme durante el descenso.",
        },
        {
          category: "Golpes",
          korean: "Mejumeok arae pyojeok-chigi",
          name: "Martillo bajo a la palma",
          page: 37,
          start: 431,
          instructions:
            "Coloca la palma de referencia delante del abdomen. Baja el canto del puño opuesto hasta tocarla sin perder la vertical.",
        },
        {
          category: "Defensas",
          korean: "Anpalmok hecheo-makgi",
          name: "Apertura con el interior de los antebrazos",
          page: 66,
          start: 467,
          instructions:
            "Cruza los antebrazos delante del pecho. Separa las muñecas hacia fuera presentando la cara interna de ambos antebrazos.",
        },
        {
          category: "Defensas",
          korean: "Sonnal yeop-makgi",
          name: "Defensa lateral con canto de mano",
          page: 71,
          start: 503,
          instructions:
            "Mira hacia el costado y abre la mano en esa dirección. Conserva el codo flexionado y el canto externo orientado hacia fuera.",
        },
        {
          category: "Puñetazos",
          korean: "Pyojeok-jireugi",
          name: "Puño a la palma",
          page: 48,
          start: 525,
          instructions:
            "Coloca una palma abierta delante del puño contrario. Extiende el brazo en línea recta hasta reunir los nudillos con la palma.",
        },
      ],
    },
    keumgang: {
      video: "CRGVSOmaQaY",
      moves: [
        {
          category: "Golpes",
          korean: "Batangson teok-chigi",
          name: "Palma ascendente",
          page: 36,
          start: 212,
          instructions:
            "Orienta los dedos hacia arriba y deja adelantada la base de la palma. Proyecta la mano hacia delante y arriba a la altura del mentón.",
        },
        {
          category: "Defensas",
          korean: "Sonnal an-makgi",
          name: "Defensa interior con canto de mano",
          page: 59,
          start: 249,
          instructions:
            "Con los dedos unidos, conduce el canto de la mano desde fuera hacia el eje del cuerpo. Mantén el codo ligeramente flexionado.",
        },
        {
          category: "Defensas",
          korean: "Geumgang-makgi",
          name: "Defensa de diamante",
          page: 65,
          start: 271,
          instructions:
            "Eleva un antebrazo sobre la frente mientras el otro baja hacia el lado contrario. Coordina ambas defensas sin inclinarte.",
        },
        {
          category: "Preparación y control",
          korean: "Keun-doljjeogwi",
          name: "Preparación de bisagra grande",
          page: 89,
          start: 319,
          instructions:
            "Reúne los puños a un lado del tronco con el dorso del superior hacia arriba. Usa el giro del torso para enlazar la acción siguiente.",
        },
        {
          category: "Defensas",
          korean: "Santeul-makgi",
          name: "Defensa de montaña",
          page: 70,
          start: 346,
          instructions:
            "Eleva ambos codos hacia los lados. Coloca los antebrazos verticales y combina una defensa interior con otra exterior.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Hakdari-seogi",
          name: "Posición de grulla",
          page: 84,
          start: 383,
          instructions:
            "Flexiona la pierna de apoyo y eleva la otra rodilla hacia fuera. Acerca el borde interno del pie al lado interior de la rodilla de apoyo.",
        },
      ],
    },
    taebaek: {
      video: "Q4dYdFRbE4U",
      moves: [
        {
          category: "Defensas",
          korean: "Sonnal arae hecheo-makgi",
          name: "Apertura baja con cantos",
          page: 66,
          start: 148,
          instructions:
            "Adopta la posición de tigre y cruza las manos abiertas delante del torso. Separa los cantos hacia abajo y hacia los lados al mismo tiempo.",
        },
        {
          category: "Preparación y control",
          korean: "Sonnal eopeo-japgi",
          name: "Agarre con la palma abajo",
          page: 43,
          start: 180,
          instructions:
            "Extiende la mano abierta con la palma hacia abajo. Cierra los dedos al representar la captura y recoge el brazo.",
        },
        {
          category: "Defensas",
          korean: "Geumgang anpalmok bakkat-makgi",
          name: "Diamante con defensa media",
          page: 65,
          start: 212,
          instructions:
            "Protege la frente con un antebrazo. Abre el otro desde el centro a la altura del torso y detén ambas manos a la vez.",
        },
        {
          category: "Preparación y control",
          korean: "Miteuro teureo-ppaegi",
          name: "Liberación de muñeca con giro",
          page: 81,
          start: 228,
          instructions:
            "Con la palma hacia abajo, gira la mano que imaginas sujeta. Acompaña la rotación con el torso y libera la muñeca hacia abajo.",
        },
        {
          category: "Golpes",
          korean: "Deungjumeok eolgul bakkat-chigi",
          name: "Revés alto hacia fuera",
          page: 32,
          start: 244,
          instructions:
            "Prepara el puño junto al hombro opuesto. Abre el antebrazo hacia fuera a la altura de la cara y termina con el dorso de los nudillos al frente.",
        },
      ],
    },
    pyongwon: {
      video: "RB-7mBtvtZw",
      moves: [
        {
          category: "Preparación y control",
          korean: "Gyeopson-junbi",
          name: "Preparación con manos superpuestas",
          page: 54,
          start: 164,
          instructions:
            "Junta los pies y coloca la mano izquierda sobre la derecha. Mantén las dos delante del abdomen bajo sin apretarlas contra el cuerpo.",
        },
        {
          category: "Golpes",
          korean: "Palgup ollyeo-chigi",
          name: "Codazo ascendente",
          page: 36,
          start: 196,
          instructions:
            "Pliega el brazo y mantén el puño cerca del hombro. Eleva el codo en un arco corto coordinándolo con el cambio de apoyo.",
        },
        {
          category: "Defensas",
          korean: "Geodeureo eolgul yeop-makgi",
          name: "Defensa lateral alta con apoyo",
          page: 71,
          start: 239,
          instructions:
            "Orienta la defensa hacia un lado a la altura de la cabeza. Acerca el brazo auxiliar al que defiende para darle apoyo.",
        },
        {
          category: "Golpes",
          korean: "Danggyeo deungjumeok ap-chigi",
          name: "Revés frontal con tracción",
          page: 33,
          start: 276,
          instructions:
            "Simula atraer con una mano mientras proyectas la otra hacia delante. Dirige el dorso del puño hacia el frente al completar el tirón.",
        },
        {
          category: "Golpes",
          korean: "Meongye-chigi",
          name: "Golpe doble de codos",
          page: 38,
          start: 308,
          instructions:
            "Lleva los puños frente al pecho y abre ambos codos hacia los lados. Termina con los dos brazos a la misma altura.",
        },
        {
          category: "Defensas",
          korean: "Hecheo santeul-makgi",
          name: "Apertura en montaña",
          page: 71,
          start: 346,
          instructions:
            "Cruza los brazos frente al pecho y ábrelos hacia ambos lados. Eleva los antebrazos con los puños arriba sin encoger los hombros.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Moa-seogi",
          name: "Pies juntos",
          page: 86,
          start: 378,
          instructions:
            "Acerca los pies hasta juntar sus bordes internos. Reparte el peso entre las dos piernas y mantén el tronco vertical.",
        },
      ],
    },
    sipjin: {
      video: "hOZB0IESJ38",
      moves: [
        {
          category: "Defensas",
          korean: "Hwangso-makgi",
          name: "Defensa de cuernos de toro",
          page: 67,
          start: 244,
          instructions:
            "Junta los puños sobre la cabeza con los codos abiertos. Inclina ambos antebrazos para formar dos líneas oblicuas.",
        },
        {
          category: "Defensas",
          korean: "Sonbadak geodeureo-makgi",
          name: "Defensa reforzada con la palma",
          page: 61,
          start: 297,
          instructions:
            "Abre el antebrazo que defiende. Acompaña su avance con la palma contraria apoyada sobre el brazo.",
        },
        {
          category: "Golpes",
          korean: "Pyeonsonkkeut eopeo-jjireugi",
          name: "Punta de dedos horizontal",
          page: 49,
          start: 340,
          instructions:
            "Mantén juntos los dedos y gira la palma hacia el suelo. Extiende la mano en línea recta sin doblar la muñeca.",
        },
        {
          category: "Preparación y control",
          korean: "Bawi-milgi",
          name: "Empuje de roca",
          page: 73,
          start: 388,
          instructions:
            "En posición larga, coloca una mano a la cintura y otra junto al costado. Empújalas juntas en diagonal hasta la altura de la cara.",
        },
        {
          category: "Defensas",
          korean: "Sonnaldeung momtong hecheo-makgi",
          name: "Apertura con los cantos internos",
          page: 66,
          start: 474,
          instructions:
            "Cruza las manos abiertas y separa los brazos hacia fuera. Presenta el borde de cada mano del lado del pulgar y conserva los codos flexionados.",
        },
        {
          category: "Preparación y control",
          korean: "Kkeureo-olligi",
          name: "Elevación con tracción",
          page: 70,
          start: 506,
          instructions:
            "Desplaza un puño desde abajo hacia el centro del cuerpo. Acompaña el ascenso con el paso y mantén el codo cerca del costado.",
        },
        {
          category: "Puñetazos",
          korean: "Chetdari-jireugi",
          name: "Puños en horquilla",
          page: 44,
          start: 570,
          instructions:
            "Extiende los dos puños hacia delante a la altura del torso. Conserva una separación regular entre ambos brazos.",
        },
        {
          category: "Defensas",
          korean: "Pyeonson eotgeoreo arae-makgi",
          name: "Cruz baja con manos abiertas",
          page: 65,
          start: 618,
          instructions:
            "Baja ambas manos con los dedos juntos y extendidos. Cruza las muñecas delante de la parte baja del cuerpo.",
        },
        {
          category: "Defensas",
          korean: "Sonnaldeung geodeureo-makgi",
          name: "Defensa media con el canto interno",
          page: 64,
          start: 634,
          instructions:
            "Gira la mano para presentar el borde del pulgar. Desvía hacia fuera a la altura del torso con la otra mano en apoyo.",
        },
        {
          category: "Golpes",
          korean: "Geodeureo deungjumeok ap-chigi",
          name: "Revés frontal con apoyo",
          page: 34,
          start: 671,
          instructions:
            "Prepara el puño frente al cuerpo y lleva la otra mano bajo el brazo. Extiende el antebrazo al frente con el dorso de los nudillos por delante.",
        },
      ],
    },
    jitae: {
      video: "nur2WsN7dQw",
      moves: [
        {
          category: "Defensas",
          korean: "Hansonnal eolgul-makgi",
          name: "Defensa superior con un canto",
          page: 69,
          start: 169,
          instructions:
            "Eleva una mano abierta en diagonal sobre la frente. Mantén el canto orientado hacia arriba y recoge la otra mano.",
        },
        {
          category: "Puñetazos",
          korean: "Geumgang momtong-jireugi",
          name: "Puño medio en diamante",
          page: 46,
          start: 233,
          instructions:
            "Eleva un antebrazo sobre la cabeza. Extiende al mismo tiempo el puño contrario hacia delante a la altura del torso.",
        },
        {
          category: "Golpes",
          korean: "Mejumeok yeop pyojeok-chigi",
          name: "Martillo lateral a la palma",
          page: 37,
          start: 244,
          instructions:
            "Presenta una palma abierta a un lado. Lleva hasta ella el borde del puño contrario mediante un recorrido lateral.",
        },
        {
          category: "Defensas",
          korean: "Anpalmok bakkat-makgi",
          name: "Defensa exterior con el antebrazo interno",
          page: 60,
          start: 265,
          instructions:
            "Desde el lado contrario, abre el antebrazo hacia fuera. Presenta la cara interna de la muñeca y mantén el codo flexionado.",
        },
      ],
    },
    cheonkwon: {
      video: "FBxCzK5c4bE",
      moves: [
        {
          category: "Puñetazos",
          korean: "Bamjumeok chi-jireugi",
          name: "Puños ascendentes con nudillo saliente",
          page: 44,
          start: 201,
          instructions:
            "Cierra los puños dejando un nudillo adelantado en cada uno. Eleva ambos desde la cintura sin separar los codos de los costados.",
        },
        {
          category: "Preparación y control",
          korean: "Nalgae-pyeogi",
          name: "Apertura de alas",
          page: 74,
          start: 223,
          instructions:
            "Eleva las manos hasta el pecho. Empuja con las palmas hacia ambos lados a la altura de los hombros con los dedos hacia arriba.",
        },
        {
          category: "Defensas",
          korean: "Hwidulleo-makgi",
          name: "Defensa en arco",
          page: 64,
          start: 255,
          instructions:
            "Conduce el brazo en una trayectoria circular para desviar la línea de ataque. Acompaña el arco con el giro del torso.",
        },
        {
          category: "Preparación y control",
          korean: "Hwidulleo jabadanggigi",
          name: "Agarre y tracción en arco",
          page: 43,
          start: 271,
          instructions:
            "Dibuja un arco con la mano abierta. Cierra los dedos al simular el agarre y recoge el codo hacia el costado.",
        },
        {
          category: "Puñetazos",
          korean: "Geumgang yeop-jireugi",
          name: "Puño lateral en diamante",
          page: 46,
          start: 287,
          instructions:
            "Mantén una defensa por encima de la frente. Proyecta el puño contrario hacia el costado sin desplazar la base.",
        },
        {
          category: "Preparación y control",
          korean: "Taesan-milgi",
          name: "Empuje de montaña",
          page: 75,
          start: 303,
          instructions:
            "Acerca las bases de las palmas frente al pecho. Orienta hacia abajo los dedos del lado adelantado y hacia arriba los otros antes de empujar.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Jajeunbal",
          name: "Pasos cortos y rápidos",
          page: 39,
          start: 340,
          instructions:
            "Flexiona las rodillas y baja el centro de gravedad. Avanza con pasos breves y seguidos manteniendo la misma altura.",
        },
      ],
    },
    hansu: {
      video: "lRp1JE7f-a8",
      moves: [
        {
          category: "Golpes",
          korean: "Mejumeok yangyeopguri an-chigi",
          name: "Martillos hacia ambos flancos",
          page: 30,
          start: 193,
          instructions:
            "Abre los brazos y flexiona los codos. Lleva el borde de ambos puños hacia dentro a la altura de los costados, con los puños algo por encima de los codos.",
        },
        {
          category: "Golpes",
          korean: "Geodeureo kaljaebi",
          name: "Golpe de horquilla con apoyo",
          page: 32,
          start: 215,
          instructions:
            "Separa el pulgar del índice y proyecta la mano hacia delante. Usa la mano opuesta como apoyo del brazo extendido.",
        },
        {
          category: "Defensas",
          korean: "Anpalmok arae pyojeok-makgi",
          name: "Defensa baja a la palma",
          page: 68,
          start: 244,
          instructions:
            "Extiende un brazo hacia abajo como referencia. Gira el cuerpo y reúne la cara interna del otro antebrazo con la mano opuesta a baja altura.",
        },
        {
          category: "Defensas",
          korean: "Sonnal geumgang-makgi",
          name: "Diamante con manos abiertas",
          page: 65,
          start: 271,
          instructions:
            "Eleva un canto sobre la frente y baja el otro al costado. Mantén las manos abiertas y las dos trayectorias coordinadas.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Gyeotdari-seogi",
          name: "Posición de apoyo auxiliar",
          page: 83,
          start: 282,
          instructions:
            "Flexiona las piernas y carga el peso en un pie. Apoya la parte delantera del otro junto al arco interno del pie principal.",
        },
      ],
    },
    ilyeo: {
      video: "jWClKVOrqJ8",
      moves: [
        {
          category: "Defensas",
          korean: "Eotgeoreo eolgul-makgi",
          name: "Defensa alta en cruz",
          page: 69,
          start: 180,
          instructions:
            "Cruza los antebrazos por las muñecas. Eleva la cruz por encima de la frente con las manos abiertas y los dedos juntos.",
        },
        {
          category: "Preparación y control",
          korean: "Dusonpyeo biteureo jabadanggigi",
          name: "Tracción con giro de ambas manos",
          page: 43,
          start: 196,
          instructions:
            "Desde la defensa alta en cruz, gira las muñecas para representar el agarre. Tira con las dos manos mientras las acercas al cuerpo.",
        },
        {
          category: "Posiciones y pasos",
          korean: "Ogeum-seogi",
          name: "Grulla con el pie detrás de la rodilla",
          page: 84,
          start: 239,
          instructions:
            "Flexiona la pierna de apoyo. Coloca el pie elevado en el hueco posterior de la rodilla y conserva el equilibrio sobre un solo pie.",
        },
      ],
    },
  };
