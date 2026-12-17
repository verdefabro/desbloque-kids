import type { Mission } from '../../../shared/types.js';
import type { ChildDoc } from './child.js';
import { pushRecent } from './child.js';

export const eggIdForPlace = (placeId: string) => `huevo-${placeId}`;

export interface MissionReward { stars: number; eggs: number; itemId?: string; duplicate?: boolean }

/** Marca la misión como hecha y entrega la recompensa (siempre virtual). Idempotente: no se cobra dos veces. */
export function completeMission(ch: ChildDoc, mission: Mission, now: number): MissionReward | null {
  const st = (ch.missions[mission.id] ??= { done: false, steps: [], waiting: [] });
  if (st.done) return null;
  st.done = true;
  ch.stars += mission.reward.stars;
  if (mission.reward.eggs > 0) ch.eggInv[eggIdForPlace(mission.placeId)] = (ch.eggInv[eggIdForPlace(mission.placeId)] ?? 0) + mission.reward.eggs;
  let duplicate: boolean | undefined;
  if (mission.reward.itemId) {
    duplicate = ch.owned.includes(mission.reward.itemId);
    if (duplicate) ch.stardust += 1; else ch.owned.push(mission.reward.itemId);
  }
  pushRecent(ch, 'mission', `done:${mission.id}`, now);
  return { stars: mission.reward.stars, eggs: mission.reward.eggs, itemId: mission.reward.itemId, duplicate };
}
