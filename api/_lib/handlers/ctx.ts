import type { Store } from '../lib/store.js';
export interface Ctx { store: Store; now: number; ipHash: string | null; authorization?: string; data: Record<string, unknown> }
export type Handler = (c: Ctx) => Promise<unknown>;
