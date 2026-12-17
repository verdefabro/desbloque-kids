import type { AgeBand } from '../../../shared/types';
export interface GameProps { age: AgeBand; level: 1 | 2 | 3; seed: number; onDone: (stars: 1 | 2 | 3) => void }
