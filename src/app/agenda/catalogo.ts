export const PRESTACIONES = [
  { id: 'evaluacion', nombre: 'Evaluación dental' },
  { id: 'limpieza', nombre: 'Limpieza dental' },
  { id: 'ortodoncia', nombre: 'Ortodoncia' },
  { id: 'restauracion', nombre: 'Restauración dental' },
  { id: 'odontopediatria', nombre: 'Odontopediatría' },
] as const;

type PrestacionId = typeof PRESTACIONES[number]['id'];

export interface Profesional {
  id: string;
  readonly nombre: string;
  nombreCompleto: string;
  tratamiento: 'Dra.' | 'Dr.';
  especialidad: string;
  clinica: string;
  anioIngreso: number;
  correo: string;
  nacionalidad: string;
  formacion: string;
  idiomas: readonly string[];
  resena: string;
  prestaciones: readonly PrestacionId[];
}

// Datos ficticios para la demostración; se conservan los IDs usados por citas y antecedentes.
const FICHAS_PROFESIONALES: readonly Omit<Profesional, 'nombre'>[] = [
  {
    id: 'camila', nombreCompleto: 'Camila Andrea Fuentes Rojas', tratamiento: 'Dra.',
    especialidad: 'Odontología general', clinica: 'Clínica AgendaDental', anioIngreso: 2019,
    correo: 'camila.fuentes@example.com', nacionalidad: 'Chilena', formacion: 'Cirujana dentista',
    idiomas: ['Español', 'Inglés'], prestaciones: ['evaluacion', 'limpieza'],
    resena: 'Atención de odontología general, evaluación y cuidado preventivo de la salud bucal.',
  },
  {
    id: 'diego', nombreCompleto: 'Diego Andrés Morales Soto', tratamiento: 'Dr.',
    especialidad: 'Odontología general', clinica: 'Clínica AgendaDental', anioIngreso: 2021,
    correo: 'diego.morales@example.com', nacionalidad: 'Chilena', formacion: 'Cirujano dentista',
    idiomas: ['Español'], prestaciones: ['limpieza', 'evaluacion'],
    resena: 'Evaluación dental y atención preventiva, con una explicación clara de cada visita.',
  },
  {
    id: 'valentina', nombreCompleto: 'Valentina Isabel Rojas Pérez', tratamiento: 'Dra.',
    especialidad: 'Ortodoncia', clinica: 'Clínica AgendaDental', anioIngreso: 2018,
    correo: 'valentina.rojas@example.com', nacionalidad: 'Argentina', formacion: 'Odontóloga con formación en ortodoncia',
    idiomas: ['Español', 'Inglés'], prestaciones: ['ortodoncia'],
    resena: 'Atención de ortodoncia y acompañamiento durante los controles del tratamiento.',
  },
  {
    id: 'nicolas', nombreCompleto: 'Nicolás Alejandro Herrera Díaz', tratamiento: 'Dr.',
    especialidad: 'Odontología restauradora', clinica: 'Clínica AgendaDental', anioIngreso: 2020,
    correo: 'nicolas.herrera@example.com', nacionalidad: 'Chilena', formacion: 'Cirujano dentista',
    idiomas: ['Español'], prestaciones: ['restauracion'],
    resena: 'Atención orientada a la restauración dental y al seguimiento de cada paciente.',
  },
  {
    id: 'sofia', nombreCompleto: 'Sofía Belén Muñoz Castro', tratamiento: 'Dra.',
    especialidad: 'Odontopediatría', clinica: 'Clínica AgendaDental', anioIngreso: 2022,
    correo: 'sofia.munoz@example.com', nacionalidad: 'Peruana', formacion: 'Cirujana dentista con formación en odontopediatría',
    idiomas: ['Español', 'Inglés'], prestaciones: ['odontopediatria'],
    resena: 'Atención dental infantil y orientación a las familias durante las visitas a la clínica.',
  },
];

// La etiqueta de las reservas se deriva del nombre completo, sin guardar otra copia.
export const PROFESIONALES: readonly Profesional[] = FICHAS_PROFESIONALES.map(persona => ({
  ...persona, nombre: `${persona.tratamiento} ${persona.nombreCompleto}`,
}));

export function antiguedadEnClinica(persona: Pick<Profesional, 'anioIngreso'>, anioActual = new Date().getFullYear()): number {
  return Math.max(0, anioActual - persona.anioIngreso);
}
