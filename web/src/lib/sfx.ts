/** Sonidos opcionales, generados al vuelo (sin archivos ni servicios externos). Apagados por defecto: los activa el adulto. */
let ctx: AudioContext | null = null;
let on = false;
export const setSound = (v: boolean) => { on = v; };
export function beep(kind: 'ok' | 'no' | 'win' | 'egg' = 'ok') {
  if (!on || typeof AudioContext === 'undefined') return;
  ctx ??= new AudioContext();
  const notes = { ok: [660], no: [220], win: [523, 659, 784], egg: [440, 554, 659, 880] }[kind];
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.11;
    o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.2);
  });
}
