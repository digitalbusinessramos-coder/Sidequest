import { useState } from 'react';
import { getAppName, t, tx } from '../i18n.js';
import { Avatar, Icon, LanguageSwitch, PasswordInput, PhotoHero, SampleBadge, useApp } from '../components.jsx';

export default function Welcome() {
  const { meta, api, reloadMe } = useApp();
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [news, setNews] = useState(false);
  const [forgot, setForgot] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const name = getAppName();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api.post(mode === 'signup' ? '/auth/signup' : '/auth/login', mode === 'signup' ? { email, password, news } : { email, password });
      await reloadMe(); // stays on the link the student opened (a shared plan, for example)
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const sendReset = async () => {
    setBusy(true); setErr('');
    try {
      await api.post('/auth/password/forgot', { email });
      setForgot(!meta.passwordReset ? tx('Password reset by email is not switched on yet. Please contact the project team through Feedback.') : tx('If an account uses this address, we sent a link to choose a new password. It works for 1 hour. Not there in a few minutes? Check your spam or junk folder.'));
    } catch (x) { setErr(tx(x.message)); } finally { setBusy(false); }
  };

  const guest = async () => {
    setBusy(true); setErr('');
    try { localStorage.removeItem('sq_wants_login'); } catch { /* ignore */ }
    try { await api.post('/auth/guest', {}); await reloadMe(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const demo = async (id) => {
    setBusy(true); setErr('');
    try { await api.post('/auth/demo', { personaId: id }); await reloadMe(); location.hash = '#/explore'; } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <main className="welcome">
      <LanguageSwitch />
      <PhotoHero photoKey="canteras" height={230}>
        <span className="eyebrow">{tx("Las Palmas de Gran Canaria")}</span>
        <div className="logo logo-on-photo">{name.length > 6 ? <>{name.slice(0, -5)}<span>{name.slice(-5)}</span></> : name}</div>
      </PhotoHero>
      <p style={{ fontSize: '1.1rem' }}>{t('welcome.tagline')}</p>
      <ol className="journey" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {['welcome.step1', 'welcome.step2', 'welcome.step3'].map((k, i) => (
          <li key={k}><span className="n">{i + 1}</span>{t(k)}</li>
        ))}
      </ol>

      {meta.demoMode && (
        <button className="btn btn-primary btn-block btn-lg" disabled={busy} onClick={guest}>
          <Icon name="explore" />{tx('Look around without an account')}
        </button>
      )}
      <section className="card card-pad stack" aria-label={tx("Account")}>
        <div className="tabs-inline" role="tablist">
          <button role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')}>{t('welcome.signup')}</button>
          <button role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>{t('welcome.login')}</button>
        </div>
        <form className="stack" onSubmit={submit}>
          <label className="field"><span>{tx("Email")}</span>
            <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field"><span>{tx("Password")}</span>
            <PasswordInput autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === 'signup' && <span className="hint">{tx("At least 8 characters.")}</span>}
          </label>
          {mode === 'signup' && (
            <label className="check-row"><input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} />
              <span>{tx('Email me news about new plans and features (a few times a month at most). You can stop any time.')}</span></label>
          )}
          {err && <div className="form-error" role="alert">{err}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{mode === 'signup' ? t('welcome.signup') : t('welcome.login')}</button>
          {mode === 'login' && (
            <div className="stack-sm">
              <button type="button" className="link-btn small" style={{ alignSelf: 'flex-start' }} disabled={busy || !email} onClick={sendReset}>{tx('Forgot your password?')}</button>
              {!email && <span className="tiny muted">{tx('Type your email above first.')}</span>}
              {forgot && <p className="small" role="status">{forgot}</p>}
            </div>
          )}
          <p className="tiny muted">{t('welcome.emailNote')} {tx('Adults (18+) only.')}</p>
        </form>
      </section>

      {meta.demoMode && meta.personas.length > 0 && (
        <section className="stack" aria-labelledby="demo-h">
          <div className="row"><h2 id="demo-h" style={{ fontSize: '1.05rem' }}>{t('welcome.demoTitle')}</h2><SampleBadge /></div>
          <p className="small muted">{t('welcome.demoHint')} {tx('Open a second browser window with a different persona to test requests and chat between two people.')}</p>
          <div className="stack-sm">
            {meta.personas.map((p) => (
              <button key={p.id} className="persona" onClick={() => demo(p.id)} disabled={busy}>
                <Avatar person={p} size="sm" />
                <span style={{ flex: 1 }}><strong>{p.first_name}</strong><br /><span className="tiny muted">{p.intro}</span></span>
                <Icon name="back" style={{ transform: 'rotate(180deg)' }} />
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
