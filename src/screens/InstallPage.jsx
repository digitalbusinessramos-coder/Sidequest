import { useState } from 'react';
import { getAppName, tx } from '../i18n.js';
import { Icon, TopBar } from '../components.jsx';
import { InstallSteps, installContext } from './Install.jsx';
import { NotifySettings } from './Notify.jsx';

/**
 * "How do I install it?" in one place (#/install), linked from the header button, Explore, Profile and Help.
 * The main point people miss: it is not in the App Store or Google Play. You add it from the browser.
 * Steps for this device come first; the other devices are one tap away, for helping a friend.
 */
export default function InstallPage() {
  const app = getAppName();
  const ctx = installContext();
  const mine = ctx.ios ? 'iphone' : ctx.android ? 'android' : 'computer';
  const [other, setOther] = useState(null);
  const STEPS = {
    iphone: [
      tx('Open {app} in Safari (on iPhone, only Safari can add it to the home screen).', { app }),
      tx('Tap the Share button (a square with an arrow pointing up). If you don’t see it, tap ••• first, then Share.'),
      tx('Scroll down and tap “Add to Home Screen”. If you don’t see it, tap “More” or “Edit Actions”.'),
      tx('Tap “Add”. {app} now opens from its icon, like an app, and can send you notifications.', { app }),
    ],
    android: [
      tx('Open {app} in Chrome.', { app }),
      tx('Tap ⋮ (the menu) at the top right of Chrome.'),
      tx('Tap “Add to Home screen” or “Install app”, then “Add”.'),
    ],
    computer: [
      tx('Open {app} in Chrome or Edge.', { app }),
      tx('Click the install icon at the right end of the address bar. Or open the browser menu and look for “Install” (in Chrome under “Cast, save and share”, in Edge under “Apps”).'),
      tx('In Safari on a Mac: File, then “Add to Dock”.'),
    ],
  };
  const LABEL = { iphone: tx('iPhone'), android: tx('Android'), computer: tx('Computer') };
  return (
    <>
      <TopBar title={tx('Install the app')} />
      <div className="page">
        <div className="stack-sm">
          <h1>{tx('Get {app} on your home screen', { app })}</h1>
          <p>{tx('{app} is not in the App Store or Google Play. You add it straight from your browser, in under a minute. It’s free and you can remove it like any app.', { app })}</p>
        </div>
        <ul className="small stack-sm install-why">
          <li><Icon name="bolt" size={16} />{tx('Opens with one tap from its own icon, full screen.')}</li>
          <li><Icon name="bell" size={16} />{tx('Can tell you when someone joins your plan or writes in a chat. On iPhone this only works from the home-screen app.')}</li>
          <li><Icon name="check" size={16} />{tx('Same account and plans: log in once and everything is there.')}</li>
        </ul>

        {ctx.standalone ? (
          <div className="notice lime"><Icon name="check" />{tx('{app} is already on your home screen. You’re using it from there right now.', { app })}</div>
        ) : (
          <section className="card card-pad stack-sm" aria-labelledby="inst-mine">
            <h2 id="inst-mine">{tx('On this {device}', { device: LABEL[mine] })}</h2>
            {(ctx.inApp || ctx.mobile) ? <InstallSteps /> : (
              <>
                <InstallSteps />
                <ol className="small install-steps">{STEPS.computer.map((x) => <li key={x}>{x}</li>)}</ol>
              </>
            )}
          </section>
        )}

        <section className="stack-sm" aria-labelledby="inst-other">
          <h2 id="inst-other">{tx('Other devices')}</h2>
          <div className="chips" role="group" aria-label={tx('Other devices')}>
            {Object.keys(STEPS).filter((k) => k !== mine || ctx.standalone).map((k) => (
              <button key={k} className="chip" aria-pressed={other === k} onClick={() => setOther(other === k ? null : k)}>{LABEL[k]}</button>
            ))}
          </div>
          {other && <ol className="small install-steps card card-pad">{STEPS[other].map((x) => <li key={x}>{x}</li>)}</ol>}
        </section>

        <section className="card card-pad stack-sm" aria-labelledby="inst-notify">
          <h2 id="inst-notify" className="row"><Icon name="bell" />{tx('Notifications')}</h2>
          <NotifySettings compact />
        </section>
      </div>
    </>
  );
}
