/**
 * Dos identidades distintas, sin mezclar:
 *  1) ADULTO: ID token de Firebase emitido por el proyecto de desbloque.ar. Se verifica solo con las claves PÚBLICAS de Google
 *     (no hace falta ningún secreto de desbloque.ar). Del token solo se usa el uid; los roles de desbloque.ar (comercio, superadmin)
 *     NO otorgan nada en kids.
 *  2) NIÑO: sesión propia de kids (JWT HS256, 8 h) emitida por este servidor para un perfil concreto. No hay cuenta ni contraseña.
 */
import { SignJWT, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { HttpsError } from './http.js';

export interface Guardian { uid: string; authTime: number; emailVerified: boolean }

const isProd = () => process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
let JWKS: JWTVerifyGetKey = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export const setJwksForTests = (k: JWTVerifyGetKey) => { JWKS = k; };

let verifierOverride: ((token: string) => Promise<Guardian>) | null = null;
export const setGuardianVerifierForTests = (f: typeof verifierOverride) => { verifierOverride = f; };

export async function verifyGuardian(authorization: string | undefined): Promise<Guardian> {
  const m = /^Bearer (.+)$/.exec(authorization ?? '');
  if (!m) throw new HttpsError('unauthenticated', 'Tenés que iniciar sesión con tu cuenta de desbloque.ar.');
  const token = m[1];
  if (verifierOverride) return verifierOverride(token);
  // Modo desarrollo local (nunca en producción): "dev:<uid>"
  if (!isProd() && process.env.KIDS_DEV_AUTH === '1' && token.startsWith('dev:')) {
    const uid = token.slice(4).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (uid) return { uid, authTime: Math.floor(Date.now() / 1000), emailVerified: true };
  }
  const pid = process.env.DESBLOQUE_AR_FIREBASE_PROJECT_ID;
  if (!pid) throw new HttpsError('unavailable', 'Servidor mal configurado: falta el proyecto de autenticación.');
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: `https://securetoken.google.com/${pid}`, audience: pid, algorithms: ['RS256'] });
    if (!payload.sub || payload.sub.length > 128) throw new Error('sub');
    if (payload.email_verified !== true) throw new HttpsError('permission-denied', 'Tu cuenta de desbloque.ar necesita un correo verificado.');
    return { uid: payload.sub, authTime: Number(payload.auth_time ?? 0), emailVerified: true };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    throw new HttpsError('unauthenticated', 'Tu sesión venció. Volvé a iniciar sesión.');
  }
}

/** Acciones sensibles: exigen que el adulto se haya autenticado hace poco (10 minutos). */
export const FRESH_SECONDS = 600;
export function requireFresh(g: Guardian, now = Date.now()) {
  if (now / 1000 - g.authTime > FRESH_SECONDS) throw new HttpsError('reauth-required', 'Por seguridad, confirmá tu identidad otra vez para hacer esto.');
}

const secret = () => {
  const s = process.env.KIDS_SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (isProd()) throw new HttpsError('unavailable', 'Servidor mal configurado: falta el secreto de sesiones.');
  return new TextEncoder().encode('desarrollo-local-no-usar-en-produccion-0123456789');
};
const ISS = 'kids.desbloque.ar', AUD = 'kids-child';
export const CHILD_SESSION_HOURS = 8;

export interface ChildClaims { childId: string; guardianUid: string; sv: number }
export async function signChildSession(c: ChildClaims): Promise<string> {
  return new SignJWT({ gid: c.guardianUid, sv: c.sv, scope: 'child' })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(c.childId).setIssuer(ISS).setAudience(AUD)
    .setIssuedAt().setExpirationTime(`${CHILD_SESSION_HOURS}h`).sign(secret());
}
export async function verifyChildSession(authorization: string | undefined): Promise<ChildClaims> {
  const m = /^Bearer (.+)$/.exec(authorization ?? '');
  if (!m) throw new HttpsError('unauthenticated', 'Pedile a un adulto que te abra la sesión.');
  try {
    const { payload } = await jwtVerify(m[1], secret(), { issuer: ISS, audience: AUD, algorithms: ['HS256'] });
    if (payload.scope !== 'child' || !payload.sub || typeof payload.gid !== 'string' || typeof payload.sv !== 'number') throw new Error('claims');
    return { childId: payload.sub, guardianUid: payload.gid, sv: payload.sv };
  } catch {
    throw new HttpsError('unauthenticated', 'La sesión terminó. Pedile a un adulto que la vuelva a abrir.');
  }
}
