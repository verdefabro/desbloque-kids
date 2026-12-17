// Servidor local de desarrollo: http://127.0.0.1:3101/api/<operación>  (datos en memoria; KIDS_DEV_AUTH=1 habilita tokens "dev:<uid>")
import { createServer } from 'node:http';
import { dispatch } from '../api/_lib/dispatch';

process.env.KIDS_DEV_AUTH ??= '1';
createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const name = url.pathname.replace(/^\/api\//, '');
  const chunks: Buffer[] = []; for await (const ch of req) chunks.push(ch as Buffer);
  let body: unknown; try { body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { body = {}; }
  const out = await dispatch(name, req.method ?? 'GET', req.headers.authorization, body, { ip: req.socket.remoteAddress });
  res.statusCode = out.status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(out.body));
}).listen(3101, '127.0.0.1', () => console.log('API de desarrollo en http://127.0.0.1:3101 (memoria, tokens dev:<uid>)'));
