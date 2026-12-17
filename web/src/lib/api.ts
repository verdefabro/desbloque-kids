const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}

/** POST /api/<operación>. La autenticación va SIEMPRE por encabezado (nunca cookies): no hay sesiones compartidas entre dominios. */
export async function api<T = any>(name: string, data: object = {}, token?: string | null): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/${name}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ data }), credentials: 'omit',
    });
  } catch {
    throw new ApiError('unavailable', 'No hay conexión. Revisá internet y probá de nuevo.', 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body?.error?.code ?? 'internal', body?.error?.message ?? 'Algo salió mal.', res.status);
  return body.result as T;
}
