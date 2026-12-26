export interface CarreraCatalogo {
  id: string;
  nombre: string;
  cursos: string[];
}

export interface InstitutoCatalogo {
  id: string;
  nombre: string;
  carreras: CarreraCatalogo[];
}

export const OTRO_INSTITUTO_ID = "otro";
export const OTRA_CARRERA_ID = "otra";

const CURSOS_GENERALES = [
  "Programación 1 (Python / JS)",
  "Programación 2 (POO)",
  "Estructuras de Datos y Algoritmos",
  "Bases de Datos (SQL)",
  "Robótica y Arduino",
  "Matemática / Lógica",
];

export const INSTITUTOS_URUGUAY: InstitutoCatalogo[] = [
  {
    id: "udelar-fing",
    nombre: "UDELAR · Facultad de Ingeniería (FING)",
    carreras: [
      {
        id: "fing-ic",
        nombre: "Ingeniería en Computación",
        cursos: [
          "Programación 1 (P1)",
          "Programación 2 (P2)",
          "Programación 3 (P3)",
          "Programación 4 (P4)",
          "Matemática Discreta 1",
          "Matemática Discreta 2",
          "Cálculo DIV / 1",
          "Álgebra Lineal 1 (GAL 1)",
          "Arquitectura de Computadoras",
          "Sistemas Operativos",
          "Fundamentos de Bases de Datos",
          "Redes de Computadoras",
        ],
      },
      {
        id: "fing-ti",
        nombre: "Tecnólogo en Informática (FING · UTU · UTEC)",
        cursos: [
          "Principios de Programación",
          "Programación Avanzada",
          "Estructuras de Datos y Algoritmos",
          "Bases de Datos 1",
          "Bases de Datos 2",
          "Arquitectura y Sistemas Operativos",
          "Taller de Programación",
        ],
      },
      {
        id: "fing-ie",
        nombre: "Ingeniería Eléctrica",
        cursos: [
          "Programación 1 (P1)",
          "Sistemas Digitales",
          "Microprocesadores / Embebidos",
          "Señales y Sistemas",
          "Cálculo DIV / 1",
        ],
      },
    ],
  },
  {
    id: "ort",
    nombre: "Universidad ORT Uruguay",
    carreras: [
      {
        id: "ort-is",
        nombre: "Ingeniería en Sistemas / Licenciatura en Sistemas",
        cursos: [
          "Programación 1",
          "Programación 2",
          "Algoritmos y Estructuras de Datos 1 (AED1)",
          "Algoritmos y Estructuras de Datos 2 (AED2)",
          "Diseño y Arquitectura de Aplicaciones",
          "Bases de Datos 1",
          "Matemática Discreta",
          "Fundamentos de Computación",
        ],
      },
      {
        id: "ort-ati",
        nombre: "Analista en Tecnologías de la Información (ATI)",
        cursos: [
          "Programación 1",
          "Programación 2",
          "Programación 3",
          "Bases de Datos 1",
          "Diseño de Interfaz Web",
          "Taller de Tecnologías",
        ],
      },
      {
        id: "ort-ap",
        nombre: "Analista Programador",
        cursos: [
          "Programación 1",
          "Programación 2",
          "Estructuras de Datos",
          "Bases de Datos",
          "Desarrollo Web",
        ],
      },
    ],
  },
  {
    id: "utec",
    nombre: "UTEC · Universidad Tecnológica",
    carreras: [
      {
        id: "utec-lti",
        nombre: "Licenciatura en Tecnologías de la Información (LTI)",
        cursos: [
          "Fundamentos de Programación",
          "Programación Orientada a Objetos",
          "Estructuras de Datos y Algoritmos",
          "Bases de Datos",
          "Infraestructura y Redes",
          "Desarrollo Web / Móvil",
        ],
      },
      {
        id: "utec-ti",
        nombre: "Tecnólogo en Informática",
        cursos: [
          "Principios de Programación",
          "Programación Avanzada",
          "Estructuras de Datos",
          "Bases de Datos",
        ],
      },
      {
        id: "utec-mec",
        nombre: "Ingeniería en Mecatrónica",
        cursos: [
          "Programación / C / Python",
          "Electrónica y Microcontroladores",
          "Robótica Industrial",
          "Sistemas de Control",
        ],
      },
    ],
  },
  {
    id: "utu",
    nombre: "UTU · DGETP",
    carreras: [
      {
        id: "utu-emt",
        nombre: "Bachillerato Tecnológico en Informática (EMT)",
        cursos: [
          "Programación 1 (1.º EMT)",
          "Programación 2 (2.º EMT)",
          "Programación 3 / Proyecto (3.º EMT)",
          "Bases de Datos",
          "Diseño Web",
          "Sistemas Operativos y Redes",
          "Matemática",
        ],
      },
      {
        id: "utu-emp",
        nombre: "Educación Media Profesional (EMP) · Informática",
        cursos: [
          "Lógica y Programación",
          "Soporte y Redes",
          "Bases de Datos",
          "Robótica Educativa",
        ],
      },
      {
        id: "utu-rob",
        nombre: "Robótica, Electrónica y Automatización",
        cursos: [
          "Arduino y Sensores",
          "Electrónica Básica",
          "Programación en C / C++",
          "Control y Actuadores",
        ],
      },
    ],
  },
  {
    id: "ucu",
    nombre: "UCU · Universidad Católica del Uruguay",
    carreras: [
      {
        id: "ucu-ii",
        nombre: "Ingeniería en Informática",
        cursos: [
          "Algoritmos y Estructuras de Datos 1",
          "Algoritmos y Estructuras de Datos 2",
          "Programación 1",
          "Programación 2",
          "Bases de Datos",
          "Arquitectura de Computadoras",
        ],
      },
      {
        id: "ucu-cd",
        nombre: "Licenciatura en Ciencia de Datos",
        cursos: [
          "Programación en Python",
          "Probabilidad y Estadística",
          "Bases de Datos / SQL",
          "Aprendizaje Automático",
        ],
      },
    ],
  },
  {
    id: "um",
    nombre: "UM · Universidad de Montevideo",
    carreras: [
      {
        id: "um-ii",
        nombre: "Ingeniería en Informática",
        cursos: [
          "Programación 1",
          "Programación 2",
          "Algoritmos y Estructuras de Datos",
          "Bases de Datos",
          "Matemática Discreta",
        ],
      },
      {
        id: "um-cd",
        nombre: "Licenciatura en Ciencia de Datos",
        cursos: [
          "Programación en Python",
          "Estadística y Álgebra",
          "Bases de Datos",
        ],
      },
    ],
  },
  {
    id: "ude",
    nombre: "UDE · Universidad de la Empresa",
    carreras: [
      {
        id: "ude-ii",
        nombre: "Ingeniería en Informática / Licenciatura",
        cursos: [
          "Programación 1",
          "Programación 2",
          "Estructuras de Datos",
          "Bases de Datos",
          "Ingeniería de Software",
        ],
      },
      {
        id: "ude-ap",
        nombre: "Analista en Informática",
        cursos: [
          "Algoritmos y Programación",
          "Bases de Datos",
          "Desarrollo Web",
        ],
      },
    ],
  },
  {
    id: "udelar-fcea-fcien",
    nombre: "UDELAR · FCEA / Facultad de Ciencias",
    carreras: [
      {
        id: "fcea-est",
        nombre: "Licenciatura en Estadística / Economía",
        cursos: [
          "Programación en R / Python",
          "Cálculo 1",
          "Álgebra Lineal",
          "Probabilidad y Estadística",
        ],
      },
      {
        id: "fcien-mat",
        nombre: "Licenciatura en Matemática / Física / Computación",
        cursos: [
          "Programación Científica (Python)",
          "Cálculo 1",
          "Álgebra Lineal",
          "Matemática Discreta",
        ],
      },
    ],
  },
  {
    id: "secundaria",
    nombre: "Secundaria · Liceo (DGES / Privados)",
    carreras: [
      {
        id: "sec-ebi",
        nombre: "Educación Básica Integrada (7.º, 8.º y 9.º)",
        cursos: [
          "Pensamiento Computacional / Scratch",
          "Robótica Educativa (micro:bit / Arduino)",
          "Introducción a Python",
          "Matemática (Apoyo)",
        ],
      },
      {
        id: "sec-bach-ing",
        nombre: "Bachillerato · Orientación Científica / Ingeniería",
        cursos: [
          "Programación / Informática",
          "Matemática (4.º, 5.º o 6.º)",
          "Física (Apoyo)",
          "Robótica y Arduino",
        ],
      },
      {
        id: "sec-bach-gen",
        nombre: "Bachillerato · Otras orientaciones",
        cursos: [
          "Introducción a la Programación",
          "Robótica y Electrónica",
          "Matemática (Apoyo)",
        ],
      },
    ],
  },
];

export function obtenerInstitutoPorId(id: string): InstitutoCatalogo | undefined {
  return INSTITUTOS_URUGUAY.find((inst) => inst.id === id);
}

export function obtenerCursosPorSeleccion(
  institutoId: string,
  carreraId: string,
): string[] {
  if (institutoId === OTRO_INSTITUTO_ID || carreraId === OTRA_CARRERA_ID) {
    return CURSOS_GENERALES;
  }
  const inst = obtenerInstitutoPorId(institutoId);
  const carrera = inst?.carreras.find((c) => c.id === carreraId);
  return carrera?.cursos ?? CURSOS_GENERALES;
}

export function parsearCursosGuardados(cursoStr: string | null | undefined): string[] {
  if (!cursoStr) return [];
  return cursoStr
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function resolverSeleccionInicial(
  institutoNombre?: string | null,
  carreraNombre?: string | null,
) {
  const inst = INSTITUTOS_URUGUAY.find(
    (i) => i.nombre.toLowerCase() === (institutoNombre ?? "").trim().toLowerCase(),
  );
  if (!inst) {
    return {
      institutoId: institutoNombre ? OTRO_INSTITUTO_ID : "",
      institutoCustom: institutoNombre ?? "",
      carreraId: carreraNombre ? OTRA_CARRERA_ID : "",
      carreraCustom: carreraNombre ?? "",
    };
  }
  const carrera = inst.carreras.find(
    (c) => c.nombre.toLowerCase() === (carreraNombre ?? "").trim().toLowerCase(),
  );
  if (!carrera) {
    return {
      institutoId: inst.id,
      institutoCustom: "",
      carreraId: carreraNombre ? OTRA_CARRERA_ID : "",
      carreraCustom: carreraNombre ?? "",
    };
  }
  return {
    institutoId: inst.id,
    institutoCustom: "",
    carreraId: carrera.id,
    carreraCustom: "",
  };
}
