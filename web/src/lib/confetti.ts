/** Confeti de celebración en un canvas propio (sin librerías). Respeta "reducir movimiento". */
const COLORS = ['#7057F5', '#F2673F', '#2EABA1', '#F2C94C', '#E86FA8', '#4C9BE8', '#6BCB77'];
export function confetti(opts: { count?: number } = {}) {
  if (typeof document === 'undefined') return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const count = reduce ? 18 : opts.count ?? 140;
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '9999' });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const g = c.getContext('2d')!; g.scale(dpr, dpr);
  const ps = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 13 - 4,
    r: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, col: COLORS[Math.floor(Math.random() * COLORS.length)], star: Math.random() < 0.25,
  }));
  const t0 = performance.now();
  const frame = (t: number) => {
    const k = t - t0;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.a += p.va;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = Math.max(0, 1 - k / 2600); g.fillStyle = p.col;
      if (p.star) { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? p.r * 0.5 : p.r * 1.4, an = (Math.PI / 5) * i; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); }
      else g.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.66);
      g.restore();
    }
    if (k < 2600) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
