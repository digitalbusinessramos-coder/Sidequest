import { useState } from 'react';
import { tx } from '../i18n.js';
import { Avatar, ErrorState, Icon, Loading, Sheet, TeamBadge, useApp } from '../components.jsx';
import { useApi } from '../util.js';
import { ShareButton } from './Share.jsx';

const STATUS_LABEL = { going: 'Going', invited: 'Invited', asked: 'Asked to join', not_allowed: 'Can’t be invited' };

/**
 * Invite people to a plan you are in (organiser or confirmed). Friends first, then other students in Buddies.
 * They get an invitation in My Plans and decide themselves. Also has the share link for WhatsApp and Instagram.
 */
export function PlanInviteSheet({ activity: a, onClose }) {
  const { api, toast } = useApp();
  const { data, error, loading, reload } = useApi(`/activities/${a.id}/invite-candidates`);
  const [sent, setSent] = useState({});
  const [busy, setBusy] = useState(null);
  const [q, setQ] = useState('');
  const isOrg = a.my_status === 'organiser';
  const invite = async (p) => {
    setBusy(p.id);
    try {
      await api.post(`/activities/${a.id}/invite`, { userId: p.id });
      setSent((x) => ({ ...x, [p.id]: true }));
      toast(tx('Invitation sent to {name}. They decide whether to join.', { name: p.first_name }));
    } catch (x) { toast(tx(x.message), true); } finally { setBusy(null); }
  };
  const s = q.trim().toLowerCase();
  const match = (p) => !s || p.first_name.toLowerCase().includes(s);
  const row = (p) => {
    const status = sent[p.id] ? 'invited' : p.status;
    return (
      <div key={p.id} className="person-row" style={{ padding: '8px 14px' }}>
        <Avatar person={p} size="sm" />
        <span style={{ flex: 1, minWidth: 0 }}><strong>{p.first_name}</strong>{p.team && <> <TeamBadge small /></>}</span>
        {status
          ? <span className="small muted" style={status === 'invited' ? { color: 'var(--lime-ink)', fontWeight: 650 } : undefined}>{status === 'invited' && <Icon name="check" size={15} />} {tx(STATUS_LABEL[status])}</span>
          : <button className="btn btn-primary btn-sm" disabled={busy === p.id || data?.full} onClick={() => invite(p)}>{tx('Invite')}</button>}
      </div>
    );
  };
  const friends = (data?.friends || []).filter(match);
  const others = (data?.others || []).filter(match);
  return (
    <Sheet title={tx('Invite friends')} onClose={onClose}>
      <div className="stack">
        <p className="small muted">{isOrg || a.join_mode === 'open'
          ? tx('They get an invitation in My Plans and decide whether to join.')
          : tx('They get an invitation in My Plans. {name} accepts people for this plan, so if they say yes, {name} confirms them.', { name: a.organiser.first_name })}</p>
        <ShareButton activity={a} />
        {loading && !data ? <Loading rows={2} /> : error ? <ErrorState error={error} onRetry={reload} /> : (
          <>
            {data.full && <div className="notice"><Icon name="group" />{tx('This plan is full, so nobody new can be invited.')}</div>}
            {(data.friends.length + data.others.length) > 8 && (
              <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Search by name')} aria-label={tx('Search by name')} />
            )}
            <section className="stack-sm" aria-labelledby="inv-friends">
              <h3 id="inv-friends">{tx('Your friends')}</h3>
              {data.friends.length === 0
                ? <p className="small muted">{tx('No friends here yet. Open a student’s profile and tap Connect. Once they accept, they show up here.')}</p>
                : friends.length === 0 ? <p className="small muted">{tx('Nobody matches “{q}”.', { q })}</p>
                  : <div className="card" style={{ padding: 0 }}>{friends.map(row)}</div>}
            </section>
            {data.others.length > 0 && (
              <section className="stack-sm" aria-labelledby="inv-others">
                <h3 id="inv-others">{tx('Other students')}</h3>
                {others.length === 0 ? <p className="small muted">{tx('Nobody matches “{q}”.', { q })}</p>
                  : <div className="card" style={{ padding: 0, maxHeight: 320, overflowY: 'auto' }}>{others.map(row)}</div>}
              </section>
            )}
          </>
        )}
        <button className="btn btn-ghost btn-block" onClick={onClose}>{tx('Done')}</button>
      </div>
    </Sheet>
  );
}
