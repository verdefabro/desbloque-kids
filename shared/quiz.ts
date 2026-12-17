/** Banco de preguntas del laboratorio. Cada una indica desde qué franja de edad aparece. */
import type { AgeBand } from './types.js';
import { rng, shuffle } from './rules.js';

export interface Question { q: string; options: string[]; answer: number; min: AgeBand; topic: 'animales' | 'naturaleza' | 'comunidad' | 'ciencia' }

export const QUESTIONS: Question[] = [
  { q: '¿Qué necesitan las plantas para crecer?', options: ['Agua, luz y tierra', 'Solo ruido', 'Solo plástico'], answer: 0, min: '4-6', topic: 'naturaleza' },
  { q: '¿Qué animal dice "guau"?', options: ['El gato', 'El perro', 'La vaca'], answer: 1, min: '4-6', topic: 'animales' },
  { q: '¿De qué color son las hojas de la mayoría de las plantas?', options: ['Verdes', 'Negras', 'Azules'], answer: 0, min: '4-6', topic: 'naturaleza' },
  { q: '¿Quién cuida la salud de los animales?', options: ['La veterinaria', 'El panadero', 'El cartero'], answer: 0, min: '4-6', topic: 'comunidad' },
  { q: '¿Qué hay que hacer con la canilla mientras me lavo los dientes?', options: ['Cerrarla', 'Dejarla abierta', 'Romperla'], answer: 0, min: '4-6', topic: 'naturaleza' },
  { q: '¿Qué animal pone huevos?', options: ['La gallina', 'El perro', 'El caballo'], answer: 0, min: '4-6', topic: 'animales' },
  { q: '¿Cuántas patas tiene un perro?', options: ['Dos', 'Cuatro', 'Seis'], answer: 1, min: '4-6', topic: 'animales' },
  { q: '¿Qué hacemos con una botella de plástico limpia?', options: ['La reciclamos', 'La tiramos a la calle', 'La enterramos'], answer: 0, min: '4-6', topic: 'naturaleza' },
  { q: '¿Cuál es el planeta donde vivimos?', options: ['La Tierra', 'Marte', 'Júpiter'], answer: 0, min: '7-9', topic: 'ciencia' },
  { q: '¿Qué es un mamífero?', options: ['Un animal que toma leche de su mamá cuando es chiquito', 'Un animal que vive solo en el agua', 'Una planta'], answer: 0, min: '7-9', topic: 'animales' },
  { q: '¿Qué hacen las abejas por las flores?', options: ['Ayudan a que den frutos', 'Se las comen todas', 'Las pintan'], answer: 0, min: '7-9', topic: 'naturaleza' },
  { q: '¿Cuál es la flor nacional argentina?', options: ['El ceibo', 'El girasol', 'La rosa'], answer: 0, min: '7-9', topic: 'naturaleza' },
  { q: '¿Qué hay que hacer si ves un perro que no conocés en la calle?', options: ['Mantener la calma y avisar a un adulto', 'Correr hacia él', 'Gritarle'], answer: 0, min: '7-9', topic: 'animales' },
  { q: '¿Para qué sirve el compost?', options: ['Para convertir restos de comida en abono', 'Para guardar juguetes', 'Para fabricar plástico'], answer: 0, min: '7-9', topic: 'naturaleza' },
  { q: '¿Qué estado del agua es el hielo?', options: ['Sólido', 'Líquido', 'Gaseoso'], answer: 0, min: '7-9', topic: 'ciencia' },
  { q: '¿Qué hace un panadero?', options: ['Hace pan', 'Arregla autos', 'Cuida plantas'], answer: 0, min: '7-9', topic: 'comunidad' },
  { q: '¿Qué gas necesitan las plantas del aire para hacer la fotosíntesis?', options: ['Dióxido de carbono', 'Helio', 'Humo'], answer: 0, min: '10-12', topic: 'ciencia' },
  { q: '¿Qué significa adoptar de forma responsable?', options: ['Cuidar al animal toda su vida', 'Devolverlo si crece', 'Regalarlo a cualquiera'], answer: 0, min: '10-12', topic: 'animales' },
  { q: '¿Cuál de estos es un recurso natural renovable?', options: ['La luz del sol', 'El plástico', 'Las latas'], answer: 0, min: '10-12', topic: 'ciencia' },
  { q: '¿Qué es una comunidad?', options: ['Personas que viven y colaboran en un mismo lugar', 'Un juego de mesa', 'Una montaña'], answer: 0, min: '10-12', topic: 'comunidad' },
  { q: '¿Por qué es importante dejar agua limpia para los animales en verano?', options: ['Porque con el calor necesitan tomar más', 'Porque les gusta jugar con ella', 'Porque se les acaba la comida'], answer: 0, min: '10-12', topic: 'animales' },
  { q: '¿Cuál de estas cosas NO se puede reciclar fácilmente?', options: ['Un pañuelo usado', 'Una caja de cartón limpia', 'Un frasco de vidrio'], answer: 0, min: '10-12', topic: 'naturaleza' },
];

const ORDER: AgeBand[] = ['4-6', '7-9', '10-12'];
export function pickQuestions(age: AgeBand, count: number, seed: number): Question[] {
  const r = rng(seed);
  const pool = QUESTIONS.filter((q) => ORDER.indexOf(q.min) <= ORDER.indexOf(age));
  // Priorizar lo de su franja exacta, completar con lo anterior.
  const own = shuffle(pool.filter((q) => q.min === age), r), rest = shuffle(pool.filter((q) => q.min !== age), r);
  return [...own, ...rest].slice(0, count).map((q) => {
    const order = shuffle(q.options.map((_, i) => i), r);
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  });
}
