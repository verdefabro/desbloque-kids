import { handlers } from './registry.js';
import { HttpsError } from './lib/http.js';
import { getStore, type Store } from './lib/store.js';
import { ipHash } from './lib/util.js';

export interface DispatchResult { status: number; body: unknown }
export interface ClientInfo { ip?: string | null }

/** POST /api/<operación> con cuerpo { data }. Respuesta { result } o { error: { code, message } } (mismo formato que desbloque.ar). */
export async function dispatch(name: string, method: string, authorization: string | undefined, body: unknown, client: ClientInfo = {}, storeOverride?: Store, now = Date.now()): Promise<DispatchResult> {
  if (method !== 'POST') return { status: 405, body: { error: { code: 'invalid-argument', message: 'Método no permitido.' } } };
  const handler = Object.hasOwn(handlers, name) ? handlers[name] : undefined;
  if (!handler) return { status: 404, body: { error: { code: 'not-found', message: 'Operación inexistente.' } } };
  try {
    const store = storeOverride ?? (await getStore());
    const raw = body && typeof body === 'object' ? (body as { data?: unknown }).data : undefined;
    const data = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
    const result = await handler({ store, now, ipHash: ipHash(client.ip), authorization, data });
    return { status: 200, body: { result } };
  } catch (e) {
    if (e instanceof HttpsError) return { status: e.status, body: { error: { code: e.code, message: e.message } } };
    // El detalle (que podría tener datos) queda solo en los registros del servidor, sin el cuerpo de la solicitud.
    console.error(`[api/${name}]`, e instanceof Error ? e.message.split('\n')[0] : 'error');
    return { status: 500, body: { error: { code: 'internal', message: 'Algo falló de nuestro lado. Probá de nuevo en un momento.' } } };
  }
}
