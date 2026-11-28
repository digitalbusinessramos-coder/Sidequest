import { useState } from 'react';
import { t, tx } from '../i18n.js';
import { ActivityCard, Avatar, EmailBadge, ErrorState, Icon, Loading, ReportSheet, SampleBadge, Sheet, TeamBadge, TopBar, useApp } from '../components.jsx';
import { areaName, useApi } from '../util.js';
import { InviteSheet } from './Buddies.jsx';
import { ConnectActions } from './Connect.jsx';
import { FlagList, langName, stayText } from './ProfileBits.jsx';
import { categoryLabel } from '../../shared/catalog.js';

export const ROLE_LABEL = { exchange: 'Erasmus / exchange student', international: 'International student', intern: 'Intern / trainee', local: 'Local student' };

export default function Person({ id }) {
  const { me, api, toast, city, meta, openAccount } = useApp();
  const { data, error, loading, reload } = useApi(me.is_guest ? null : `/users/${id}`);
  const [report, setReport] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [blocking, setBlocking] = useState(false);
  if (Number(id) === me.id) { location.replace('#/profile'); return null; }
  if (me.is_guest) return <><TopBar title="" /><div className="page"><div className="card card-pad stack-sm">
          <strong>{tx('Profiles are for students with an account')}</strong>
          <p className="small muted">{tx('Create a free account to see other students, connect and invite them to plans. Your own profile is only shown to people with an account too.')}</p>
          <button className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => openAccount('signup', { reason: tx('Create a free account to see other students.') })}>{tx('Create a free account')}</button>
        </div></div></>;
  if (loading) return <><TopBar title="" /><div className="page"><Loading rows={1} /></div></>;
  if (error) return <><TopBar title="" /><div className="page"><ErrorState error={error} onRetry={reload} /></div></>;
  const p = data.profile;
  const block = async () => {
    try { await api.post(`/users/${p.id}/block`); toast(tx('{name} is blocked.', { name: p.first_name })); location.hash = '#/explore'; } catch (x) { toast(tx(x.message), true); }
  };
  const roleLabel = { exchange: tx("Erasmus / exchange student"), international: tx("International student"), intern: tx("Intern / trainee"), local: tx("Local student") }[p.role];
  return (
    <>
      <TopBar title={p.first_name} />
      <div className="page">
        <div className="row" style={{ gap: 16 }}>
          <Avatar person={p} size="xl" />
          <div className="stack-sm">
            <h1>{p.first_name}</h1>
            <div className="row wrap" style={{ gap: 6 }}>{p.is_demo && <SampleBadge />}{p.team && <TeamBadge />}{p.email_verified && <EmailBadge />}<span className="small muted">{roleLabel}</span></div>
          </div>
        </div>
        {p.intro && <p>{p.intro}</p>}
        <div className="row wrap" style={{ gap: 8 }}>
          <ConnectActions person={p} connection={data.connection} onChange={() => reload(true)} />
          {data.connection?.status !== 'pending' || data.connection?.direction !== 'incoming'
            ? <button className={`btn ${data.connection?.status === 'accepted' ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setInviting(true)}><Icon name="plus" size={16} />{tx('Invite to a plan')}</button> : null}
        </div>
        <div className="card card-pad facts-list">
          {p.languages.length > 0 && <><Icon name="globe" /><div>{p.languages.map(langName).join(', ')}</div></>}
          {p.flags?.length > 0 && <><Icon name="flag" /><div><FlagList flags={p.flags} /></div></>}
          {p.interests.length > 0 && <><Icon name="heart" /><div>{p.interests.map((c) => tx(categoryLabel(c))).join(', ')}</div></>}
          {(p.meet_area || p.area) && <><Icon name="pin" /><div>{tx('Likes to meet around {area}', { area: p.meet_area || areaName(city.areas, p.area) })}</div></>}
          {p.university && <><Icon name="school" /><div>{p.university} <span className="tiny muted">{tx('(self-reported, not verified)')}</span></div></>}
          {stayText(p) && <><Icon name="plans" /><div>{stayText(p)}</div></>}
        </div>
        {(() => {
          const friend = data.connection?.status === 'accepted';
          const plans = data.plans || [];
          if (!plans.length && !friend) return null;
          return (
            <section className="stack-sm" aria-labelledby="their-plans">
              <h2 id="their-plans">{friend ? tx('Plans {name} is in', { name: p.first_name }) : tx('Plans by {name}', { name: p.first_name })}</h2>
              {plans.length === 0
                ? <p className="small muted">{tx('{name} has no upcoming plans right now.', { name: p.first_name })}</p>
                : <div className="card-list">{plans.map((a) => (
                  <div key={a.id} className="stack-sm">
                    {friend && <span className="tiny muted">{a.their_role === 'organiser' ? tx('{name} organises this', { name: p.first_name }) : tx('{name} is going', { name: p.first_name })}</span>}
                    <ActivityCard a={a} />
                  </div>
                ))}</div>}
              {!friend && <p className="tiny muted">{tx('Once you are friends, you also see the plans {name} joined.', { name: p.first_name })}</p>}
            </section>
          );
        })()}
        <div className="notice"><Icon name="shield" />{tx("Meet in public places, share plans with a friend, and leave whenever you want.")}</div>
        <div className="row">
          <button className="btn btn-secondary btn-sm" onClick={() => setBlocking(true)}>{t('person.block')}</button>
          <button className="btn btn-danger btn-sm" onClick={() => setReport({ type: 'user', id: p.id, label: p.first_name })}><Icon name="flag" size={16} />{t('person.report')}</button>
        </div>
      </div>
      {blocking && (
        <Sheet title={tx('Block {name}?', { name: p.first_name })} onClose={() => setBlocking(false)}>
          <div className="stack">
            <ul className="small stack-sm" style={{ paddingLeft: 18, margin: 0 }}>
              <li>{tx('It works straight away. You won’t see each other’s profile, plans or tips any more.')}</li>
              <li>{tx('{name} can’t invite you, ask to join your plans or message you about your listings.', { name: p.first_name })}</li>
              <li>{tx('If you are both already in the same plan, you both stay in it, but you won’t see each other’s messages in its chat. Leave the plan if you prefer.')}</li>
              <li>{tx('{name} is not told. You can unblock any time in Profile.', { name: p.first_name })}</li>
            </ul>
            <button className="btn btn-danger btn-block" onClick={block}>{tx('Block {name}', { name: p.first_name })}</button>
            <button className="btn btn-ghost btn-block" onClick={() => setBlocking(false)}>{tx('Cancel')}</button>
          </div>
        </Sheet>
      )}
      {inviting && <InviteSheet person={p} onClose={() => setInviting(false)} />}
      {report && <ReportSheet target={report} onClose={() => setReport(null)} meta={meta} />}
    </>
  );
}
