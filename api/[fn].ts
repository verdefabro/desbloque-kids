// Función serverless de Vercel: POST /api/<operación>
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dispatch } from './_lib/dispatch.js';

type VercelReq = IncomingMessage & { query: Record<string, string | string[]>; body?: unknown };

const allowed = () => (process.env.KIDS_ALLOWED_ORIGINS ?? 'https://kids.desbloque.ar').split(',').map((s) => s.trim()).filter(Boolean);

export default async function handler(req: VercelReq, res: ServerResponse) {
  const origin = String(req.headers.origin ?? '');
  // CORS: solo los orígenes de kids. Nada de "*". Sin cookies: la autenticación es siempre por encabezado Authorization.
  if (origin && allowed().includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  if (req.method === 'OPTIONS') { res.statusCode = origin && allowed().includes(origin) ? 204 : 403; res.end(); return; }
  const name = String(req.query.fn ?? '');
  const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || null;
  const out = await dispatch(name, req.method ?? 'GET', req.headers.authorization, req.body, { ip: fwd });
  res.statusCode = out.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(out.body));
}
