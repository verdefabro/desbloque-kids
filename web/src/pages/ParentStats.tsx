import { useMemo, useState, type ReactNode } from 'react';
import { levelFromStars, todayKey } from '../../../shared/rules';
import type { ChildView } from '../../../shared/types';
import type { PublicCatalog } from '../lib/kid';

/** Tablero de estadísticas para el adulto. Todo se calcula en el navegador con lo que ya devuelve `childActivity`. */

const DAY = 86_400_000;
const fmt = (s: number) => {
  const m = Math.round(s / 60);
  if (s > 0 && m === 0) return '<1 min';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};
const dayLabel = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
const dayLong = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
const when = (ts: number) => new Date(ts).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const hourAR = (ts: number) => new Date(ts - 3 * 3_600_000).getUTCHours();

interface Props {
  child: ChildView;
  act: { usage: { day: string; seconds: number }[]; recent: { at: number; type: string; ref: string }[]; gamesBest: Record<string, number>; missions: { id: string; done: boolean; steps: number; waiting: string[] }[]; eggs: number; stardust: number };
  cat: PublicCatalog;
  eventText: (e: { type: string; ref: string }, cat: PublicCatalog) => string;
}

function Delta({ now, before }: { now: number; before: number }) {
  if (before <= 0) return <small className="muted">sin semana anterior para comparar</small>;
  const diff = now - before;
  if (Math.abs(diff) < 60) return <small className="muted">igual que la semana anterior</small>;
  return <small className={diff > 0 ? 'up' : 'down'}>{diff > 0 ? '▲' : '▼'} {fmt(Math.abs(diff))} {diff > 0 ? 'más' : 'menos'} que la semana anterior</small>;
}

function Kpi({ icon, value, label, extra }: { icon: string; value: ReactNode; label: string; extra?: ReactNode }) {
  return <div className="kpi"><span className="kicon" aria-hidden>{icon}</span><b>{value}</b><span className="klabel">{label}</span>{extra && <span className="kextra">{extra}</span>}</div>;
}

function Meter({ value, max, label, tone = 'teal' }: { value: number; max: number; label: string; tone?: 'teal' | 'violet' | 'sun' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className={`meter ${tone}`} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}><i style={{ width: `${pct}%` }} /></div>;
}

/** Barras de uso por día con la línea del límite diario. SVG para que escale solo en el celular. */
function UsageChart({ days, secs, limit }: { days: string[]; secs: number[]; limit: number }) {
  const W = 700, H = 230, L = 44, R = 10, T = 26, B = 34;
  const iw = W - L - R, ih = H - T - B;
  const top = Math.max(60, limit, ...secs);
  // Eje en minutos, con tope "lindo".
  const mins = top / 60, step = mins <= 20 ? 5 : mins <= 60 ? 15 : mins <= 120 ? 30 : 60;
  const maxMin = Math.ceil(mins / step) * step, maxS = maxMin * 60;
  const y = (s: number) => T + ih - (s / maxS) * ih;
  const bw = iw / days.length;
  const ticks = Array.from({ length: maxMin / step + 1 }, (_, i) => i * step);
  const dense = days.length > 8;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Tiempo de juego por día, últimos ${days.length} días. Total ${fmt(secs.reduce((a, b) => a + b, 0))}.`}>
        {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t * 60)} y2={y(t * 60)} className="cgrid" /><text x={L - 8} y={y(t * 60) + 4} textAnchor="end" className="caxis">{t}{t === maxMin ? ' min' : ''}</text></g>)}
        {limit > 0 && <g><line x1={L} x2={W - R} y1={y(limit)} y2={y(limit)} className="climit" /><text x={W - R} y={y(limit) - 6} textAnchor="end" className="climitlbl">límite {limit / 60} min</text></g>}
        {days.map((d, i) => {
          const s = secs[i], h = s ? Math.max(4, T + ih - y(s)) : 0, x = L + i * bw + bw * 0.16, w = bw * 0.68, isToday = i === days.length - 1;
          const over = limit > 0 && s >= limit;
          return (
            <g key={d}>
              <title>{`${dayLong(d)}: ${s ? fmt(s) : 'no jugó'}`}</title>
              <rect x={L + i * bw} y={T} width={bw} height={ih} fill="transparent" />
              {s > 0 ? <rect x={x} y={T + ih - h} width={w} height={h} rx={6} className={`cbar ${over ? 'over' : isToday ? 'today' : ''}`} /> : <rect x={x} y={T + ih - 3} width={w} height={3} rx={1.5} className="cbar none" />}
              {s > 0 && !dense && <text x={x + w / 2} y={T + ih - h - 6} textAnchor="middle" className="cval">{fmt(s)}</text>}
              <text x={x + w / 2} y={H - 12} textAnchor="middle" className={`cday${isToday ? ' now' : ''}`}>{isToday ? 'hoy' : dense && i % 2 === (days.length - 1) % 2 ? '' : dayLabel(d)}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr"><caption>Minutos de juego por día</caption><tbody>{days.map((d, i) => <tr key={d}><th scope="row">{dayLong(d)}</th><td>{secs[i] ? fmt(secs[i]) : 'no jugó'}</td></tr>)}</tbody></table>
    </>
  );
}

const BANDS = [
  { id: 'm', label: 'Mañana', hint: '6 a 12 h', from: 6, to: 12, icon: '🌅' },
  { id: 't', label: 'Tarde', hint: '12 a 19 h', from: 12, to: 19, icon: '☀️' },
  { id: 'n', label: 'Noche', hint: '19 a 6 h', from: 19, to: 30, icon: '🌙' },
];
const bandOf = (h: number) => (h >= 6 && h < 12 ? 'm' : h >= 12 && h < 19 ? 't' : 'n');
const TYPE_LABEL: Record<string, string> = { game: 'Juegos', egg: 'Huevos abiertos', found: 'Hallazgos en el mundo', mission: 'Misiones', avatar: 'Cambios de personaje' };

export default function Stats({ child, act, cat, eventText }: Props) {
  const [range, setRange] = useState<7 | 14>(7);

  const m = useMemo(() => {
    const usage: Record<string, number> = Object.fromEntries(act.usage.map((u) => [u.day, u.seconds]));
    const keys = Array.from({ length: 14 }, (_, i) => todayKey(Date.now() - (13 - i) * DAY));
    const all = keys.map((k) => usage[k] ?? 0);
    const cur = all.slice(7), prev = all.slice(0, 7);
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    const played = cur.filter(Boolean).length;
    // Racha: días seguidos jugando; si hoy todavía no jugó, cuenta desde ayer.
    let streak = 0; for (let i = 13; i >= 0; i--) { if (all[i] > 0) streak++; else if (i === 13) continue; else break; }
    const lim = child.settings.dailyMinutes * 60;
    const bestIdx = cur.reduce((b, s, i) => (s > cur[b] ? i : b), 0);
    // Cuándo juega: según las últimas acciones registradas (hasta 30).
    const byBand: Record<string, number> = { m: 0, t: 0, n: 0 };
    for (const e of act.recent) byBand[bandOf(hourAR(e.at))]++;
    const byType: Record<string, number> = {};
    for (const e of act.recent) byType[e.type] = (byType[e.type] ?? 0) + 1;
    return { keys, all, cur, prev, totalCur: sum(cur), totalPrev: sum(prev), played, streak, lim, avg: played ? Math.round(sum(cur) / played) : 0, atLimit: lim ? cur.filter((s) => s >= lim).length : 0, bestIdx, byBand, byType, anyData: sum(all) > 0 };
  }, [act, child.settings.dailyMinutes]);

  const shownDays = range === 7 ? m.keys.slice(7) : m.keys;
  const shownSecs = range === 7 ? m.cur : m.all;

  const gameRows = cat.games.map((g) => ({ g, best: act.gamesBest[g.id] ?? 0, tried: g.id in act.gamesBest })).sort((a, b) => Number(b.tried) - Number(a.tried) || b.best - a.best);
  const tried = gameRows.filter((r) => r.tried).length;
  const missionRows = cat.missions.filter((x) => x.active).map((x) => { const p = act.missions.find((y) => y.id === x.id); return { x, done: !!p?.done, steps: p?.steps ?? 0, waiting: p?.waiting.length ?? 0, started: !!p }; });
  const startedMissions = missionRows.filter((r) => r.started);
  const level = levelFromStars(child.stars);
  const eventsN = act.recent.length;
  const maxBand = Math.max(1, ...Object.values(m.byBand));

  // Lectura en lenguaje simple: lo que un adulto querría saber sin mirar gráficos.
  const notes: string[] = [];
  if (!m.anyData) notes.push(`${child.nickname} todavía no jugó en las últimas dos semanas.`);
  else {
    notes.push(m.totalCur ? `Esta semana jugó ${fmt(m.totalCur)} en ${m.played} ${m.played === 1 ? 'día' : 'días'}, unos ${fmt(m.avg)} por día de juego.` : `Esta semana no jugó todavía.`);
    if (m.lim && m.atLimit) notes.push(`Llegó al límite diario ${m.atLimit} ${m.atLimit === 1 ? 'día' : 'días'} de los últimos 7. Si te parece mucho o poco, podés ajustarlo en «Límites y ajustes».`);
    else if (m.lim && m.totalCur) notes.push(`No llegó al límite de ${child.settings.dailyMinutes} min ningún día: hay margen.`);
    if (m.streak >= 3) notes.push(`Lleva ${m.streak} días seguidos jugando.`);
  }
  if (act.missions.some((x) => x.waiting.length)) notes.push('Tiene pasos de misión esperando tu aprobación.');

  const csv = () => {
    const rows = [['fecha', 'segundos', 'minutos'], ...m.keys.map((k, i) => [k, String(m.all[i]), (m.all[i] / 60).toFixed(1)])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `uso-${child.nickname}-${todayKey()}.csv`; a.click();
  };

  return (
    <div className="statsboard">
      <div className="statsbar noprint">
        <p className="muted small">Datos de {child.nickname}, calculados al abrir esta pantalla.</p>
        <div className="row start"><button className="btn small ghost" onClick={csv}>⬇ Descargar uso (CSV)</button><button className="btn small ghost" onClick={() => window.print()}>🖨 Imprimir o guardar PDF</button></div>
      </div>

      <div className="insight" aria-label="Resumen"><b>En pocas palabras</b><ul>{notes.map((n, i) => <li key={i}>{n}</li>)}</ul></div>

      <div className="kpis">
        <Kpi icon="⏱️" value={fmt(m.totalCur)} label="jugados esta semana" extra={<Delta now={m.totalCur} before={m.totalPrev} />} />
        <Kpi icon="📅" value={<>{m.played}<small>/7</small></>} label="días con juego" extra={m.streak > 1 ? <small className="up">🔥 racha de {m.streak} días</small> : undefined} />
        <Kpi icon="📊" value={m.played ? fmt(m.avg) : '—'} label="promedio por día de juego" extra={m.lim ? <small className="muted">límite: {child.settings.dailyMinutes} min</small> : <small className="muted">sin límite diario</small>} />
        <Kpi icon="⭐" value={child.stars} label={`estrellas · nivel ${level}`} extra={<small className="muted">{child.missionsDone} misiones · {child.owned} accesorios</small>} />
      </div>

      <section className="panel" aria-labelledby="h-time">
        <div className="panelhead"><h3 id="h-time">Tiempo de juego por día</h3>
          <div className="seg noprint" role="group" aria-label="Rango de días"><button aria-pressed={range === 7} className={range === 7 ? 'on' : ''} onClick={() => setRange(7)}>7 días</button><button aria-pressed={range === 14} className={range === 14 ? 'on' : ''} onClick={() => setRange(14)}>14 días</button></div>
        </div>
        {m.anyData ? <UsageChart days={shownDays} secs={shownSecs} limit={m.lim} /> : <p className="empty">Cuando juegue, vas a ver acá el tiempo de cada día.</p>}
        <div className="legend" aria-hidden><span><i className="lg teal" /> día de juego</span><span><i className="lg violet" /> hoy</span>{m.lim > 0 && <span><i className="lg coral" /> llegó al límite</span>}</div>
        {m.totalCur > 0 && <p className="muted small">Día más largo de la semana: <b>{dayLong(m.keys.slice(7)[m.bestIdx])}</b> ({fmt(m.cur[m.bestIdx])}).</p>}
      </section>

      <div className="twocol">
        <section className="panel" aria-labelledby="h-when">
          <h3 id="h-when">¿Cuándo juega?</h3>
          {eventsN === 0 ? <p className="empty">Todavía no hay acciones registradas.</p> : <>
            <div className="hbars">{BANDS.map((b) => <div key={b.id} className="hbar"><span className="hl">{b.icon} {b.label}<small>{b.hint}</small></span><span className="track"><i style={{ width: `${(m.byBand[b.id] / maxBand) * 100}%` }} /></span><b>{Math.round((m.byBand[b.id] / eventsN) * 100)}%</b></div>)}</div>
            <p className="muted small">Según sus últimas {eventsN} acciones (hora de Argentina).</p></>}
        </section>
        <section className="panel" aria-labelledby="h-what">
          <h3 id="h-what">¿Qué hace más?</h3>
          {eventsN === 0 ? <p className="empty">Todavía no hay acciones registradas.</p> : <>
            <div className="hbars">{Object.entries(m.byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => <div key={t} className="hbar"><span className="hl">{TYPE_LABEL[t] ?? t}</span><span className="track"><i className="violet" style={{ width: `${(n / eventsN) * 100}%` }} /></span><b>{n}</b></div>)}</div>
            <p className="muted small">Entre sus últimas {eventsN} acciones.</p></>}
        </section>
      </div>

      <section className="panel" aria-labelledby="h-games">
        <div className="panelhead"><h3 id="h-games">Juegos</h3><span className="chip">{tried} de {gameRows.length} probados</span></div>
        <ul className="rows">{gameRows.map(({ g, best, tried: t }) => (
          <li key={g.id} className={t ? '' : 'dim'}><span className="rname">{g.name}</span>
            {t ? <span className="stars3" role="img" aria-label={`Mejor resultado: ${best} de 3 estrellas`}>{[1, 2, 3].map((n) => <i key={n} className={n <= best ? 'on' : ''}>★</i>)}</span> : <span className="muted small">sin jugar</span>}</li>))}</ul>
        <p className="muted small">Las estrellas son su mejor resultado en cada juego (máximo 3).</p>
      </section>

      <section className="panel" aria-labelledby="h-miss">
        <div className="panelhead"><h3 id="h-miss">Misiones</h3><span className="chip">{child.missionsDone} de {missionRows.length} completadas</span></div>
        {startedMissions.length === 0 ? <p className="empty">Todavía no empezó ninguna misión.{missionRows.length > 0 && ` Hay ${missionRows.length} para elegir.`}</p> :
          <ul className="rows">{startedMissions.map(({ x, done, steps, waiting }) => (
            <li key={x.id} className="mrow"><span className="rname">{done ? '✅' : waiting ? '✋' : '🔄'} {x.title}</span>
              <Meter value={steps} max={x.steps.length} label={`${x.title}: ${steps} de ${x.steps.length} pasos`} tone={done ? 'teal' : 'violet'} />
              <span className="muted small">{done ? 'completada' : waiting ? 'espera tu aprobación' : `${steps} de ${x.steps.length} pasos`}</span></li>))}</ul>}
      </section>

      <section className="panel" aria-labelledby="h-coll">
        <h3 id="h-coll">Colección y premios</h3>
        <div className="collrow"><span>Accesorios <b>{child.owned}</b> de {cat.accessories.filter((a) => a.active).length}</span><Meter value={child.owned} max={cat.accessories.filter((a) => a.active).length} label="Accesorios conseguidos" tone="sun" /></div>
        <p className="muted">🥚 {act.eggs} {act.eggs === 1 ? 'huevo' : 'huevos'} sin abrir · ✨ {act.stardust} de polvo de estrellas</p>
      </section>

      <section className="panel" aria-labelledby="h-last">
        <h3 id="h-last">Lo último que hizo</h3>
        {act.recent.length === 0 ? <p className="empty">Todavía no hizo nada.</p> :
          <ul className="timeline">{act.recent.slice(0, 12).map((r, i) => <li key={i}><span className="muted">{when(r.at)}</span><span>{eventText(r, cat)}</span></li>)}</ul>}
      </section>
    </div>
  );
}
