import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { getAppName, getLanguage, setAppName, setLanguage, t, tx } from './i18n.js';
import { AppCtx, ErrorState, Icon, LanguageSwitch, Loading, useToast } from './components.jsx';
import Welcome from './screens/Welcome.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Explore from './screens/Explore.jsx';
import ActivityDetail from './screens/ActivityDetail.jsx';
import ActivityForm from './screens/ActivityForm.jsx';
import Events from './screens/Events.jsx';
import EventDetail from './screens/EventDetail.jsx';
import Chat from './screens/Chat.jsx';
import EventChat from './screens/EventChat.jsx';
import Market, { ListingChat, ListingDetail, ListingForm } from './screens/Market.jsx';
import Plans from './screens/Plans.jsx';
import Buddies from './screens/Buddies.jsx';
import Guide from './screens/Guide.jsx';
import Profile from './screens/Profile.jsx';
import Person from './screens/Person.jsx';
import { AccountSheet } from './screens/Account.jsx';
import Team from './screens/Team.jsx';
import Chats from './screens/Chats.jsx';
import InstallPage from './screens/InstallPage.jsx';
import Help, { ExamplePlan } from './screens/Help.jsx';
import ResetPassword from './screens/Reset.jsx';
import Tour from './screens/Tour.jsx';
import { InstallButton } from './screens/Install.jsx';
import { DmChat } from './screens/Connect.jsx';
import { QuestionDetail } from './screens/Ask.jsx';
import { registerServiceWorker, syncPush } from './push.js';
import { FeedbackSheet } from './screens/Market.jsx';

/**
 * Going back to a list (Explore, My Plans…) brings you back to where you were in it, instead of the top.
 * Every screen remembers its scroll position; when the new address is the one you came from, that position is restored
 * as soon as the list has loaded (for up to 2 seconds, and never against the student's own scrolling).
 */
const scrollMemory = new Map();
let trail = [];
let currentHash = typeof location !== 'undefined' ? location.hash || '#/explore' : '';
function restoreScroll(y) {
  let stop = false;
  const cancel = () => { stop = true; };
  for (const ev of ['wheel', 'touchstart', 'keydown']) window.addEventListener(ev, cancel, { once: true, passive: true });
  const until = Date.now() + 2000;
  const tick = () => {
    if (stop) return;
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && Date.now() < until) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function useHashRoute() {
  const parse = () => {
    const raw = location.hash.replace(/^#/, '') || '/explore';
    const [path, qs] = raw.split('?');
    return { path, parts: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(qs || '')) };
  };
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const remember = () => { scrollMemory.set(currentHash, window.scrollY); };
    window.addEventListener('scroll', remember, { passive: true });
    const on = () => {
      const next = location.hash || '#/explore';
      const back = trail.length > 0 && trail[trail.length - 1] === next;
      if (back) trail.pop(); else { trail.push(currentHash); if (trail.length > 50) trail = trail.slice(-50); }
      currentHash = next;
      setRoute(parse());
      const saved = scrollMemory.get(next);
      if (back && saved > 0) restoreScroll(saved); else window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('scroll', remember); };
  }, []);
  return route;
}

const TABS = [
  ['explore', 'explore', 'nav.explore'],
  ['buddies', 'buddies', 'nav.buddies'],
  ['plans', 'plans', 'nav.plans'],
  ['market', 'shopping', 'nav.market'],
  ['guide', 'guide', 'nav.guide'],
  ['profile', 'profile', 'nav.profile'],
];
const TAB_OF = { activity: 'explore', event: 'explore', events: 'explore', create: 'explore', person: 'buddies', dm: 'chats', ask: 'guide', install: 'profile' };

/**
 * A tagged link (…/?src=instagram, or #/explore?src=poster) tells the team which post or poster brought someone in.
 * The tag is read once, sent with the visit count, and removed from the address so it isn't shared on.
 */
function takeLinkTag() {
  try {
    const q = new URLSearchParams(location.search);
    const h = location.hash.includes('?') ? new URLSearchParams(location.hash.split('?')[1]) : null;
    const src = q.get('src') || h?.get('src') || '';
    if (src) {
      q.delete('src'); h?.delete('src');
      const hash = h ? `${location.hash.split('?')[0]}${h.toString() ? `?${h}` : ''}` : location.hash;
      history.replaceState(history.state, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${hash}`);
    }
    return src.slice(0, 32);
  } catch { return ''; }
}

export default function App() {
  const route = useHashRoute();
  const [meta, setMeta] = useState(null);
  const [me, setMe] = useState(undefined);
  const [counts, setCounts] = useState({ toReview: 0, invites: 0, notifications: 0, chats: 0 });
  const [bootError, setBootError] = useState(null);
  const [lang, setLang] = useState(getLanguage());
  const changeLanguage = useCallback((l) => {
    setLanguage(l);
    setLang(l);
    api.put('/me/privacy', { lang: l }).catch(() => {}); // remembered on the account when logged in
  }, []);
  const [toastNode, toast] = useToast();

  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };
  const [account, setAccount] = useState(null); // { mode: 'signup' | 'login', reason, onDone }
  const [feedback, setFeedback] = useState(false);
  const [tour, setTour] = useState(false);
  const openTour = () => { setTour(true); };
  const closeTour = useCallback(() => { setTour(false); store('sq_tour_done', '1'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    registerServiceWorker();
    // A tapped notification asks an open window to show the right screen.
    const on = (e) => { if (e.data?.type === 'open' && e.data.url) location.href = e.data.url; };
    navigator.serviceWorker?.addEventListener('message', on);
    return () => navigator.serviceWorker?.removeEventListener('message', on);
  }, []);

  const reloadMe = useCallback(async () => {
    const r = await api.get('/me');
    setMe(r.user);
    if (r.counts) setCounts(r.counts);
    return r.user;
  }, []);

  const boot = useCallback(async () => {
    setBootError(null);
    try {
      const m = await api.get('/meta');
      setAppName(m.appName);
      document.title = `${m.appName} · Las Palmas`;
      setMeta(m);
      let u = await reloadMe();
      // No login wall: first-time visitors look around as a guest. Someone who chose "Log in" sees the login screen instead.
      if (!u && m.demoMode && store('sq_wants_login') !== '1') {
        try { await api.post('/auth/guest', {}); u = await reloadMe(); } catch { /* fall back to the welcome screen */ }
      }
      // A browser where a team account has been used is remembered, so the team's own guest visits there are left out of the numbers too.
      if (u?.team) store('sq_team_device', '1');
      const teamDevice = store('sq_team_device') === '1';
      if (u) api.post('/visit', { src: takeLinkTag(), team_device: teamDevice }).catch(() => {}); // one count per app open, for the team's visitor numbers
      if (u) syncPush();
      // No popup on arrival: Explore opens directly. “How it works” is one screen under Help.
    } catch (e) { setBootError(e); }
  }, [reloadMe]);

  useEffect(() => { boot(); }, [boot]);
  useEffect(() => {
    if (!me) return undefined;
    const id = setInterval(() => { if (document.visibilityState === 'visible') reloadMe().catch(() => {}); }, 20000);
    return () => clearInterval(id);
  }, [me?.id, reloadMe]); // eslint-disable-line react-hooks/exhaustive-deps

  // Number on the app icon (installed app, where the phone supports it): things waiting for you.
  useEffect(() => {
    const n = (counts.notifications || 0) + (counts.chats || 0) + (counts.invites || 0) + (counts.dms || 0);
    try { if (navigator.setAppBadge) (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch { /* not supported */ }
  }, [counts.notifications, counts.chats, counts.invites, counts.dms]);

  if (bootError) return <div className="page"><ErrorState error={bootError} onRetry={boot} /></div>;
  if (!meta || me === undefined) return <div className="page"><Loading /></div>;

  const city = meta.cities.find((c) => c.slug === me?.city?.slug) || meta.cities[0];
  // Guest sign-up steps for the team numbers: each step at most once per day from this browser, only a daily total is kept.
  const countStep = (step) => {
    if (!me?.is_guest) return;
    const key = `sq_step_${step}`; const day = new Date().toISOString().slice(0, 10);
    if (store(key) === day) return;
    store(key, day);
    api.post('/guest-step', { step, team_device: store('sq_team_device') === '1' }).catch(() => {});
  };
  const openAccount = (mode = 'signup', opts = {}) => { if (mode === 'signup') countStep('signup_open'); setAccount({ mode, ...opts }); };
  const openFeedback = () => setFeedback(true);
  const ctx = { meta, me, city, reloadMe, toast, api, counts, lang, changeLanguage, openAccount, openFeedback, openTour, countStep };

  if (route.parts[0] === 'reset') return <AppCtx.Provider value={ctx}><ResetPassword token={route.query.token} />{toastNode}</AppCtx.Provider>;
  if (!me) return <AppCtx.Provider value={ctx}><Welcome key={lang} />{toastNode}</AppCtx.Provider>;
  if (!me.onboarded) return <AppCtx.Provider value={ctx}><Onboarding key={lang} />{toastNode}</AppCtx.Provider>;

  const [p0, p1, p2] = route.parts;
  let screen;
  if (p0 === 'activity' && p2 === 'chat') screen = <Chat id={p1} />;
  else if (p0 === 'activity' && p2 === 'edit') screen = <ActivityForm editId={p1} />;
  else if (p0 === 'activity') screen = <ActivityDetail id={p1} query={route.query} />;
  else if (p0 === 'market' && p1 === 'new') screen = <ListingForm query={route.query} />;
  else if (p0 === 'market' && p1 && p2 === 'edit') screen = <ListingForm editId={p1} />;
  else if (p0 === 'market' && p1 && p2 === 'chat') screen = <ListingChat id={p1} query={route.query} />;
  else if (p0 === 'market' && p1) screen = <ListingDetail id={p1} />;
  else if (p0 === 'market') screen = <Market query={route.query} />;
  else if (p0 === 'event' && p2 === 'chat') screen = <EventChat id={p1} />;
  else if (p0 === 'event') screen = <EventDetail id={p1} />;
  else if (p0 === 'events') screen = <Events />;
  else if (p0 === 'create') screen = <ActivityForm query={route.query} />;
  else if (p0 === 'person') screen = <Person id={p1} />;
  else if (p0 === 'dm') screen = <DmChat id={p1} />;
  else if (p0 === 'ask') screen = <QuestionDetail id={p1} />;
  else if (p0 === 'example') screen = <ExamplePlan />;
  else if (p0 === 'help') screen = <Help />;
  else if (p0 === 'team') screen = <Team />;
  else if (p0 === 'plans') screen = <Plans />;
  else if (p0 === 'chats') screen = <Chats />;
  else if (p0 === 'install') screen = <InstallPage />;
  else if (p0 === 'buddies') screen = <Buddies />;
  else if (p0 === 'guide') screen = <Guide />;
  else if (p0 === 'profile') screen = <Profile sub={p1} />;
  else screen = <Explore />;

  const activeTab = TAB_OF[p0] || p0 || 'explore';
  const unreadChats = (counts.chats || 0) + (counts.dms || 0);
  const badge = { plans: (counts.notifications || 0) + (counts.chats || 0), buddies: (counts.invites || 0) + (counts.connect_requests || 0) + (counts.dms || 0) };
  const chatsLink = (cls) => (
    <a className={cls} href="#/chats" aria-current={activeTab === 'chats' ? 'page' : undefined} aria-label={unreadChats ? tx('Chats, {n} unread', { n: unreadChats }) : tx('Chats')}>
      <Icon name="chat" size={cls === 'header-chats' ? 20 : 22} /><span className="chats-label">{tx('Chats')}</span>
      {unreadChats > 0 && <span className="tab-badge">{unreadChats}</span>}
    </a>
  );

  return (
    <AppCtx.Provider value={ctx}>
      {me.is_demo && <div className="demo-banner">{tx('You are trying the app as {name}, an example student.', { name: me.first_name })}</div>}
      {me.is_guest && (
        <div className="guest-bar">
          <span><Icon name="eye" size={16} /> <span className="guest-short">{tx('Guest mode')}</span><span className="guest-long">{tx('You’re looking around as a guest. Create a free account to join plans.')}</span></span>
          <button className="btn btn-sm btn-primary" onClick={() => openAccount('signup')}>{tx('Create account')}</button>
          <button className="btn btn-sm btn-ghost" onClick={() => openAccount('login')}>{tx('Log in')}</button>
        </div>
      )}
      <header className="mobile-brand"><a href="#/explore"><img src="/brand/erasquest-logo-480.png" alt={`${getAppName()} · Las Palmas`} height="34" /></a><span className="row" style={{ gap: 6 }}>{!me.is_guest && chatsLink('header-chats')}<InstallButton /><LanguageSwitch compact /></span></header>
      <div className="app">
        <main id="main" key={lang}>{screen}</main>
      </div>
      <nav className="tabbar" aria-label="Main">
        <a className="side-logo" href="#/explore"><img src="/brand/erasquest-logo-480.png" srcSet="/brand/erasquest-logo-480.png 1x, /brand/erasquest-logo-960.png 2x" alt={`${getAppName()} · Las Palmas`} width="200" height="51" /></a>
        <ul>
          {TABS.map(([key, icon, label]) => (
            <li key={key}>
              <a href={`#/${key}`} data-tour={`nav-${key}`} aria-current={activeTab === key ? 'page' : undefined}>
                <Icon name={icon} size={22} />
                <span className="tab-long">{t(label)}</span><span className="tab-short" aria-hidden="true">{t(`${label}Short`)}</span>
                {badge[key] > 0 && <span className="tab-badge" aria-label={tx('{n} need your attention', { n: badge[key] })}>{badge[key]}</span>}
              </a>
            </li>
          ))}
        </ul>
        {!me.is_guest && chatsLink('side-chats')}
        <div className="side-foot">
          <InstallButton className="btn-secondary" />
          <LanguageSwitch compact />
          <a className="side-help" href="#/help"><Icon name="info" size={18} />{tx('Help')}</a>
          <p className="side-indep">{tx('{app} is an independent student project developed for the Digital Business course at ULPGC.', { app: getAppName() })}</p>
        </div>
      </nav>
      {account && <AccountSheet initial={account.mode} reason={account.reason} onDone={account.onDone} onClose={() => setAccount(null)} />}
      {feedback && <FeedbackSheet onClose={() => setFeedback(false)} />}
      {tour && <Tour onDone={closeTour} />}
      {toastNode}
    </AppCtx.Provider>
  );
}
