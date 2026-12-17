/** Tipos compartidos entre servidor (api/) y navegador (web/). Sin dependencias. */

export type AgeBand = '4-6' | '7-9' | '10-12';
export const AGE_BANDS: AgeBand[] = ['4-6', '7-9', '10-12'];
export const AGE_BAND_LABEL: Record<AgeBand, string> = { '4-6': '4 a 6 años', '7-9': '7 a 9 años', '10-12': '10 a 12 años' };

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
export const RARITY_LABEL: Record<Rarity, string> = { common: 'Común', rare: 'Rara', epic: 'Épica', legendary: 'Legendaria' };
/** Probabilidad relativa de cada rareza al abrir un huevo. */
export const RARITY_WEIGHT: Record<Rarity, number> = { common: 70, rare: 20, epic: 8, legendary: 2 };

export type Slot =
  | 'face' | 'glasses' | 'headwear' | 'scarf' | 'necklace' | 'clothes'
  | 'headphones' | 'accessory' | 'frame' | 'background' | 'companion';
export const SLOTS: Slot[] = ['face', 'glasses', 'headwear', 'scarf', 'necklace', 'clothes', 'headphones', 'accessory', 'frame', 'background', 'companion'];
export const SLOT_LABEL: Record<Slot, string> = {
  face: 'Rostros', glasses: 'Anteojos', headwear: 'Gorros y sombreros', scarf: 'Bufandas', necklace: 'Collares', clothes: 'Ropa',
  headphones: 'Auriculares', accessory: 'Accesorios', frame: 'Marcos', background: 'Fondos', companion: 'Compañeros',
};

export interface Accessory {
  id: string; name: string; slot: Slot; rarity: Rarity;
  /** Clave del dibujo (web/src/art/avatarArt.tsx). El contenido nuevo reutiliza dibujos existentes con otro color. */
  artKey: string; tint?: string;
  /** free = lo tienen todos desde el principio; egg = solo se descubre en huevos misteriosos. */
  source: 'free' | 'egg';
  active: boolean;
}

/** Un valor por ranura (id de accesorio) o null. `color` es el color del cuerpo. */
export type AvatarConfig = { color: string } & Partial<Record<Slot, string | null>>;

export type CharacterId = 'bloqui' | 'rumbi' | 'firu';
export interface Character { id: CharacterId; name: string; role: string; personality: string; color: string; image: string; lines: Record<string, string[]>; active: boolean }

export interface Place {
  id: string; name: string; character: CharacterId; blurb: string; color: string; ageBands: AgeBand[];
  /** Posición del lugar en el mapa del mundo (porcentaje). */
  x: number; y: number; active: boolean;
}

export interface HiddenObject { id: string; placeId: string; label: string; glyph: string; x: number; y: number; kind: 'star' | 'egg'; eggId?: string }

export interface EggType { id: string; name: string; placeId: string; pool: string[]; active: boolean; season?: { from: string; to: string } }

export type GameId =
  | 'memoria' | 'rompecabezas' | 'objetos' | 'diferencias' | 'preguntas'
  | 'asociacion' | 'animales' | 'naturaleza' | 'logica' | 'creatividad';
export interface GameMeta { id: GameId; name: string; placeId: string; blurb: string; ageBands: AgeBand[]; active: boolean }

export type MissionArea = 'animal' | 'nature' | 'community';
export type MissionStep =
  | { id: string; type: 'learn'; title: string; text: string }
  | { id: string; type: 'quiz'; question: string; options: string[]; answer: number; explain: string }
  | { id: string; type: 'withAdult'; title: string; text: string; safety: string };
export interface Mission {
  id: string; title: string; area: MissionArea; character: CharacterId; placeId: string; ageBands: AgeBand[];
  intro: string; steps: MissionStep[]; reward: { stars: number; eggs: number; itemId?: string }; active: boolean;
}

export interface ChildSettings {
  /** 0 = sin límite diario. */
  dailyMinutes: number;
  /** Lugares permitidos (ids). Vacío = todos. */
  places: string[];
  sound: boolean;
  /** Si es false, el niño no ve la información de comercios y organizaciones que ayudan a los animales. */
  communityInfo: boolean;
}
export const DEFAULT_SETTINGS: ChildSettings = { dailyMinutes: 45, places: [], sound: false, communityInfo: true };

export interface PendingApproval { missionId: string; stepId: string; at: number }

/** Lo que ve el adulto de un perfil infantil. Nunca incluye datos de contacto ni información que identifique al niño más allá del apodo. */
export interface ChildView {
  id: string; nickname: string; ageBand: AgeBand; avatar: AvatarConfig; settings: ChildSettings;
  stars: number; eggs: number; owned: number; missionsDone: number; createdAt: number; lastSeenAt: number | null; todaySeconds: number;
  pending: PendingApproval[];
}

/** Estado completo que recibe el propio niño. */
export interface KidState {
  id: string; nickname: string; ageBand: AgeBand; avatar: AvatarConfig; settings: ChildSettings;
  stars: number; level: number; eggInv: Record<string, number>; stardust: number; owned: string[];
  missions: Record<string, { done: boolean; steps: string[]; waiting: string[] }>;
  gamesBest: Record<string, number>; foundToday: string[]; todaySeconds: number; limitSeconds: number;
  pending: PendingApproval[];
}

export interface ActivityEvent { at: number; type: 'game' | 'egg' | 'mission' | 'avatar' | 'found'; ref: string }

export const NICKNAME_MAX = 16;
export const MAX_CHILDREN = 6;
