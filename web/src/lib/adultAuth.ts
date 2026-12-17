/**
 * Identidad del ADULTO: su cuenta de desbloque.ar (Firebase Auth del proyecto de desbloque.ar, dominio kids.desbloque.ar autorizado).
 * La sesión del adulto vive solo en la pestaña (sessionStorage): al cerrar el navegador se cierra. El niño nunca usa esto.
 */
import type { Auth, User } from 'firebase/auth';

const DEV = import.meta.env.VITE_DEV_AUTH === 'true';
let authP: Promise<Auth> | null = null;

async function getAuthInstance(): Promise<Auth> {
  authP ??= (async () => {
    const { initializeApp } = await import('firebase/app');
    const { getAuth, setPersistence, browserSessionPersistence } = await import('firebase/auth');
    const app = initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID,
    });
    const a = getAuth(app);
    await setPersistence(a, browserSessionPersistence);
    return a;
  })();
  return authP;
}

export const isDevAuth = () => DEV;
export const authConfigured = () => DEV || !!import.meta.env.VITE_FIREBASE_API_KEY;

export async function currentUser(): Promise<{ uid: string } | null> {
  if (DEV) { const u = sessionStorage.getItem('kids.dev.uid'); return u ? { uid: u } : null; }
  if (!authConfigured()) return null;
  const a = await getAuthInstance();
  await a.authStateReady();
  return a.currentUser ? { uid: a.currentUser.uid } : null;
}
export async function getToken(): Promise<string | null> {
  if (DEV) { const u = sessionStorage.getItem('kids.dev.uid'); return u ? `dev:${u}` : null; }
  if (!authConfigured()) return null;
  const a = await getAuthInstance(); await a.authStateReady();
  return a.currentUser ? a.currentUser.getIdToken() : null;
}
export async function signInGoogle() {
  const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  await signInWithPopup(await getAuthInstance(), new GoogleAuthProvider());
}
export async function signInEmail(email: string, password: string) {
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  await signInWithEmailAndPassword(await getAuthInstance(), email, password);
}
export function signInDev(uid: string) { sessionStorage.setItem('kids.dev.uid', uid.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)); }
/** Vuelve a pedir la identidad al adulto (acciones sensibles) y devuelve un token con inicio de sesión reciente. */
export async function reauthenticate(): Promise<string | null> {
  if (DEV) return getToken();
  const { GoogleAuthProvider, reauthenticateWithPopup } = await import('firebase/auth');
  const a = await getAuthInstance(); const u = a.currentUser as User | null;
  if (!u) return null;
  await reauthenticateWithPopup(u, new GoogleAuthProvider());
  return u.getIdToken(true);
}
export async function signOutAdult() {
  if (DEV) { sessionStorage.removeItem('kids.dev.uid'); return; }
  if (!authConfigured()) return;
  const { signOut } = await import('firebase/auth');
  await signOut(await getAuthInstance());
}
