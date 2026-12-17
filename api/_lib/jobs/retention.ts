/** Política de retención: se borra lo inactivo. Perfiles sin uso en 18 meses, registros de auditoría de más de 12 meses y códigos vencidos. */
import type { Store } from '../lib/store.js';

export const RETENTION = { inactiveChildMonths: 18, auditMonths: 12 } as const;
const MONTH = 30 * 24 * 3_600_000;

export async function purge(store: Store, now = Date.now()) {
  const res = { children: 0, audit: 0, codes: 0, rateLimits: 0 };
  for (const r of await store.list('children')) {
    const last = Number(r.data.lastSeenAt ?? r.data.createdAt ?? 0);
    if (now - last > RETENTION.inactiveChildMonths * MONTH) {
      if (r.data.activeCode) await store.delete(`linkCodes/${r.data.activeCode}`);
      await store.delete(`children/${r.id}`); res.children++;
    }
  }
  for (const r of await store.list('audit')) if (now - Number(r.data.at ?? 0) > RETENTION.auditMonths * MONTH) { await store.delete(`audit/${r.id}`); res.audit++; }
  for (const r of await store.list('linkCodes')) if (Number(r.data.expiresAt ?? 0) < now) { await store.delete(`linkCodes/${r.id}`); res.codes++; }
  for (const r of await store.list('rateLimits')) if (Number(r.data.resetAt ?? 0) < now) { await store.delete(`rateLimits/${r.id}`); res.rateLimits++; }
  return res;
}
