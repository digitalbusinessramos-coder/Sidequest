import { useEffect, useState } from 'react';
import { tx } from '../i18n.js';
import { Avatar, EmojiBadge, Empty, ErrorState, Icon, Loading, TeamBadge, useApp } from '../components.jsx';
import { fmtPlanWhen, fmtWhen, useApi } from '../util.js';

/** Short time for the list: "14:05" today, otherwise the day. */
function shortAgo(iso, tz) {
  const full = fmtWhen(iso, tz);
  const [day, time] = full.split(', ');
  return day === tx('Today') ? time : day;
}

/**
 * Every chat in one list: plan chats you are in (organiser or confirmed) and private chats with friends.
 * Unread chats first, then the most recent message. Opening a chat marks it as read.
 */
export default function Chats() {
  const { me, city, openAccount, reloadMe } = useApp();
  const { data, error, loading, reload } = useApi(me.is_guest ? null : '/chats', { poll: 10000 });
  const [filter, setFilter] = useState('all');
  // Keep the unread numbers in the header and tabs in step with this list.
  useEffect(() => { if (data) reloadMe().catch(() => {}); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (me.is_guest) {
    return (
      <div className="page">
        <h1>{tx('Chats')}</h1>
        <div className="card card-pad stack-sm">
          <strong>{tx('Your plan chats will be here')}</strong>
          <p className="small muted">{tx('When you join a plan, its group chat opens and shows up in this list. Create a free account to join plans.')}</p>
          <button className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => openAccount('signup')}>{tx('Create a free account')}</button>
        </div>
      </div>
    );
  }
  const all = data?.chats || [];
  const unread = all.filter((c) => c.unread > 0).length;
  const list = all.filter((c) => (filter === 'all' ? true : filter === 'unread' ? c.unread > 0 : c.type === filter));
  return (
    <div className="page">
      <div className="page-head">
        <div className="stack-sm"><h1>{tx('Chats')}</h1>
          <p className="small muted">{tx('All your plan chats and messages with friends in one place.')}</p></div>
      </div>
      {all.length > 0 && (
        <div className="chips" role="group" aria-label={tx('Show')}>
          {[['all', tx('All')], ['unread', unread ? tx('Unread ({n})', { n: unread }) : tx('Unread')], ['plan', tx('Plans')], ['dm', tx('Friends')]].map(([k, label]) => (
            <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
      )}
      {loading && !data ? <Loading rows={3} /> : error && !data ? <ErrorState error={error} onRetry={reload} /> : all.length === 0 ? (
        <Empty icon="chat" title={tx('No chats yet')} hint={tx('Join or create a plan and its group chat appears here. Chats with friends show up once you write to each other.')}>
          <a className="btn btn-primary btn-sm" href="#/explore">{tx('Find a plan')}</a>
        </Empty>
      ) : list.length === 0 ? <p className="small muted">{tx('Nothing here.')}</p> : (
        <ul className="chat-list card" aria-label={tx('Chats')}>
          {list.map((c) => {
            const preview = !c.last ? tx('No messages yet. Say hello!')
              : c.last.system ? c.last.body
                : c.last.mine ? tx('You: {text}', { text: c.last.body })
                  : c.type === 'plan' && c.last.name ? `${c.last.name}: ${c.last.body}` : c.last.body;
            return (
              <li key={`${c.type}${c.id}`}>
                <a href={c.href} className={`chat-row ${c.unread ? 'unread' : ''}`}>
                  {c.type === 'plan'
                    ? (c.photo ? <img className="avatar photo" src={c.photo} alt="" loading="lazy" /> : <EmojiBadge a={c} />)
                    : <Avatar person={c.person} />}
                  <span className="chat-row-main">
                    <span className="row" style={{ gap: 6 }}>
                      <strong className="chat-row-title">{c.type === 'plan' ? c.title : c.person.first_name}</strong>
                      {c.type === 'dm' && c.person.team && <TeamBadge small />}
                      <span className="spacer" />
                      {c.last && <span className="tiny muted">{shortAgo(c.last.created_at, city.timezone)}</span>}
                    </span>
                    <span className="tiny muted chat-row-sub">
                      {c.type === 'plan'
                        ? <>{c.state === 'cancelled' ? tx('Cancelled') : c.state === 'past' ? tx('Finished') : fmtPlanWhen(c.when)} · {tx(c.people === 1 ? '1 person' : '{n} people', { n: c.people })}</>
                        : tx('Private chat')}
                    </span>
                    <span className="small chat-row-preview">{preview}</span>
                  </span>
                  {c.unread > 0 && <span className="tab-badge chat-unread" aria-label={tx('{n} unread', { n: c.unread })}>{c.unread}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="tiny muted">{tx('Plan chats are open to everyone confirmed in the plan. Finished plans leave this list after two weeks; their chat stays readable from the plan.')}</p>
    </div>
  );
}
