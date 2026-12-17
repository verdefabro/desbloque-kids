/** Sesión del NIÑO: la emite el servidor de kids para un perfil. Dura 8 horas y el adulto puede revocarla. */
const KEY = 'kids.child.session';
interface Saved { token: string; at: number }
export const saveChildToken = (token: string) => { try { localStorage.setItem(KEY, JSON.stringify({ token, at: Date.now() } satisfies Saved)); } catch { /* sin almacenamiento */ } };
export function getChildToken(): string | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!s || Date.now() - s.at > 8 * 3_600_000) { localStorage.removeItem(KEY); return null; }
    return s.token;
  } catch { return null; }
}
export const clearChildToken = () => { try { localStorage.removeItem(KEY); } catch { /* nada */ } };
