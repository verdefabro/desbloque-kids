import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Character } from '../components/Character';
import { api } from '../lib/api';
import { saveChildToken } from '../lib/childSession';

export default function Play() {
  const nav = useNavigate();
  const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api<{ token: string }>('kidRedeemCode', { code }); saveChildToken(r.token); nav('/mundo', { replace: true }); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="center-card">
      <Character id="rumbi" size={140} />
      <h1>¡A jugar!</h1>
      <p>Pedile a un adulto el código de 8 letras y números. Lo encuentra en su panel de desbloque.kids.</p>
      <form onSubmit={go}>
        <label htmlFor="code" className="sr">Código</label>
        <input id="code" className="codebox" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD 1234" />
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn big" disabled={busy || code.replace(/\W/g, '').length < 8}>Entrar</button>
      </form>
      <p><Link to="/padres">Soy adulto</Link> · <Link to="/">Inicio</Link></p>
    </div>
  );
}
