import type { ComponentType } from 'react';
import type { GameId } from '../../../shared/types';
import { Diferencias, Memoria, Objetos, Preguntas, Rompecabezas } from './set1';
import { Animales, Asociacion, Creatividad, Logica, Naturaleza } from './set2';
import type { GameProps } from './types';

export const GAME_COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  memoria: Memoria, rompecabezas: Rompecabezas, objetos: Objetos, diferencias: Diferencias, preguntas: Preguntas,
  asociacion: Asociacion, animales: Animales, naturaleza: Naturaleza, logica: Logica, creatividad: Creatividad,
};
