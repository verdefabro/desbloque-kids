import type { Store } from '../lib/store';
export interface Ctx { store: Store; now: number; ipHash: string | null; authorization?: string; data: Record<string, unknown> }
export type Handler = (c: Ctx) => Promise<unknown>;
