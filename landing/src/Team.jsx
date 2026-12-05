import { Loading } from './Feedback.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  CopyIcon,
  EnvelopeSimpleIcon,
  LockKeyIcon,
  PauseCircleIcon,
  PencilSimpleIcon,
  PhoneIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Brand } from './Brand.jsx';
import { Status } from './DashParts.jsx';
import { toast } from './Toasts.jsx';
import { AREAS, ASSIGNABLE, ROLES } from './team.js';
import './team.css';

const roleName = (role) => ROLES[role]?.[0] || role;
const inviteLink = (code) => `${location.origin}/auth?invite=${code}`;
const SENSITIVE = ['wallet', 'team'];
const areaOptions = AREAS.map(([value, label]) => ({ value, label }));

async function copy(code, emailed = false) {
  try {
    await navigator.clipboard.writeText(inviteLink(code));
    toast(
      emailed
        ? 'Invite emailed to them. The link is copied too.'
        : 'Invite link copied. Share it with them by message or email.',
    );
  } catch {
    window.prompt('Copy this invite link', inviteLink(code));
  }
}

function AreaList({ keys }) {
  return AREAS.filter(([k]) => keys.includes(k)).map(([key, label], i) => (
    <span key={key}>
      {i > 0 && <span>, </span>}
      <span>{label}</span>
    </span>
  ));
}

export function TeamPanel({ open, user }) {
  const [team, setTeam] = useState(null),
    [error, setError] = useState('');
  const load = useCallback(
    () =>
      api('/team')
        .then((t) => {
          setTeam(t);
          setError('');
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  const call = async (path, method, body, done) => {
    await api(path, { method, body });
    toast(done);
    await load();
  };
  const invite = () =>
    open({
      silent: true,
      title: 'Invite a team member',
      note: 'They get a link to set their own password. If email is set up, we send it to them; the link is also copied for you.',
      values: { role: 'mechanic' },
      fields: [
        { name: 'name', label: 'Name', required: true, maxLength: 100 },
        { name: 'email', label: 'Email', type: 'email', required: true, maxLength: 254 },
        { name: 'phone', label: 'Phone (optional)', type: 'tel', maxLength: 30 },
        {
          name: 'role',
          label: 'Role',
          required: true,
          options: ASSIGNABLE.map((r) => ({ value: r, label: `${roleName(r)} — ${ROLES[r][1]}` })),
        },
      ],
      submit: 'Create invite',
      save: async (d) => {
        const { code, emailed } = await api('/team/invites', { method: 'POST', body: d });
        await load();
        await copy(code, emailed);
      },
    });
  const access = (m) => {
    const missing = SENSITIVE.filter((k) => !m.permissions.includes(k));
    open({
      silent: true,
      title: `Access for ${m.name}`,
      note: 'Choose what they can see and change. The owner always has full access.',
      values: { permissions: m.permissions },
      fields: [
        { name: 'permissions', label: 'Areas', type: 'checkboxes', options: areaOptions },
        ...(missing.length
          ? [
              {
                name: 'confirm',
                label: 'Payouts and team changes',
                type: 'checkboxes',
                options: [
                  {
                    value: 'yes',
                    label:
                      'I understand that Wallet & payouts or Team & access lets them see earnings or change who has access.',
                  },
                ],
              },
            ]
          : []),
      ],
      submit: 'Save access',
      confirm: (d) => {
        const removed = m.permissions.filter((k) => !d.permissions.includes(k));
        const added = d.permissions.filter((k) => !m.permissions.includes(k));
        if (!removed.length && !added.length) return '';
        const name = (k) => areaOptions.find((o) => o.value === k)?.label || k;
        return [
          added.length && `${m.name} gets ${added.map(name).join(', ')}.`,
          removed.length && `${m.name} loses ${removed.map(name).join(', ')}.`,
          'This takes effect straight away.',
        ]
          .filter(Boolean)
          .join(' ');
      },
      save: async (d) => {
        const adding = d.permissions.filter((k) => missing.includes(k));
        if (adding.length && !d.confirm?.includes('yes'))
          throw new Error('Tick the box to confirm giving payouts or team access.');
        await call(
          `/team/members/${m.id}`,
          'PUT',
          { permissions: d.permissions },
          `Access updated for ${m.name}`,
        );
      },
    });
  };
  const role = (m) =>
    open({
      silent: true,
      title: `Change ${m.name}’s role`,
      note: 'Changing the role resets their access to that role’s usual areas. You can fine-tune it afterwards.',
      values: { role: m.role },
      fields: [
        {
          name: 'role',
          label: 'Role',
          required: true,
          options: ASSIGNABLE.map((r) => ({ value: r, label: roleName(r) })),
        },
      ],
      submit: 'Change role',
      confirm: (d) =>
        d.role === m.role
          ? ''
          : `${m.name} becomes ${roleName(d.role)} and their access is reset to that role’s areas straight away.`,
      save: (d) =>
        call(
          `/team/members/${m.id}`,
          'PUT',
          { role: d.role },
          `${m.name} is now ${roleName(d.role)}`,
        ),
    });
  const pause = (m) =>
    open({
      silent: true,
      title: m.active ? `Pause ${m.name}’s access?` : `Turn ${m.name}’s access back on?`,
      note: m.active
        ? 'They’ll be signed out straight away and can’t use the garage account until you turn access back on.'
        : 'They can sign in again with their own password.',
      submit: m.active ? 'Pause access' : 'Turn access on',
      save: () =>
        call(
          `/team/members/${m.id}`,
          'PUT',
          { active: !m.active },
          m.active ? `${m.name}’s access is paused` : `${m.name}’s access is back on`,
        ),
    });
  const remove = (m) =>
    open({
      silent: true,
      title: `Remove ${m.name} from the team?`,
      note: 'They’ll be signed out and lose access to your garage. Their past work stays in your records.',
      submit: 'Remove from team',
      save: () =>
        call(`/team/members/${m.id}`, 'DELETE', {}, `${m.name} was removed from the team`),
    });
  const cancel = (i) =>
    open({
      silent: true,
      title: `Cancel ${i.name}’s invite?`,
      note: 'The invite link stops working straight away.',
      submit: 'Cancel invite',
      save: () => call(`/team/invites/${i.code}`, 'DELETE', {}, 'Invite cancelled'),
    });
  const resend = async (i) => {
    try {
      const { emailed } = await api(`/team/invites/${i.code}/resend`, {
        method: 'POST',
        body: {},
      });
      await load();
      await copy(i.code, emailed);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  if (error)
    return (
      <p role="alert" className="dash-error">
        {error}
      </p>
    );
  if (!team) return <Loading label="Loading your team…" />;
  const people = [team.owner, ...team.members];
  const rows = [...people, ...team.invites];
  return (
    <div className="md-team">
      <header className="md-page-head">
        <div>
          <h1>Team & access</h1>
          <p>Invite the people who work with you and choose exactly what each of them can do.</p>
        </div>
        <button className="md-primary" onClick={invite}>
          <UserPlusIcon size={16} weight="bold" /> Invite someone
        </button>
      </header>
      <div className="md-team-stats">
        {[
          [UsersThreeIcon, 'People', people.length],
          [ShieldCheckIcon, 'Active', people.filter((p) => p.status === 'active').length],
          [PlusIcon, 'Pending invites', team.invites.length],
        ].map(([Icon, label, value]) => (
          <div key={label} className="md-card md-gh-stat">
            <span className="md-gh-stat-top">
              <span className="md-gh-aicon is-small">
                <Icon size={16} />
              </span>
              <span>{label}</span>
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <ul className="md-card md-team-list">
        {rows.map((p) => {
          const isOwner = p.role === 'owner',
            isInvite = p.status === 'invited',
            isMe = p.id === user.id;
          return (
            <li key={p.code || p.id}>
              <span className="md-team-avatar">
                {(p.name || p.email || '?').charAt(0).toUpperCase()}
              </span>
              <div className="md-team-body">
                <p className="md-team-name">
                  <strong>{p.name || p.email}</strong>
                  {isMe && <span className="md-muted">(you)</span>}
                  <span className="md-team-pill">{roleName(p.role)}</span>
                  {isInvite ? (
                    <span className="md-team-pill is-invited">Invited</span>
                  ) : (
                    p.status !== 'active' && <span className="md-team-pill">Paused</span>
                  )}
                </p>
                <p className="md-team-contact">
                  {p.email && (
                    <span>
                      <EnvelopeSimpleIcon size={12} />
                      <span>{p.email}</span>
                    </span>
                  )}
                  {p.phone && (
                    <span>
                      <PhoneIcon size={12} />
                      <span>{p.phone}</span>
                    </span>
                  )}
                </p>
                <p className="md-team-areas">
                  {isOwner ? (
                    'Full access to everything'
                  ) : p.permissions.length ? (
                    <AreaList keys={p.permissions} />
                  ) : (
                    'No areas yet'
                  )}
                </p>
              </div>
              {!isOwner && !isMe && (
                <div className="md-team-actions">
                  {isInvite ? (
                    <>
                      <button className="md-ghost md-small" onClick={() => copy(p.code)}>
                        <CopyIcon size={14} /> Copy invite link
                      </button>
                      <button className="md-ghost md-small" onClick={() => resend(p)}>
                        Resend
                      </button>
                      <button
                        className="md-icon-button danger"
                        aria-label="Cancel invite"
                        title="Cancel invite"
                        onClick={() => cancel(p)}
                      >
                        <TrashIcon size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="md-ghost md-small" onClick={() => access(p)}>
                        <ShieldCheckIcon size={14} /> Access
                      </button>
                      <button
                        className="md-ghost md-small"
                        aria-label="Edit role"
                        title="Edit role"
                        onClick={() => role(p)}
                      >
                        <PencilSimpleIcon size={14} />
                      </button>
                      <button className="md-ghost md-small" onClick={() => pause(p)}>
                        {p.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        className="md-icon-button danger"
                        aria-label="Remove"
                        title="Remove"
                        onClick={() => remove(p)}
                      >
                        <TrashIcon size={16} />
                      </button>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <h2 className="md-rem-label md-team-roles-h">Roles</h2>
      <div className="team-roles">
        {Object.entries(ROLES).map(([key, [label, about, areas]]) => (
          <article key={key}>
            <h3>{label}</h3>
            <p>{about}</p>
            <p className="team-areas">
              <AreaList keys={areas} />
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function NoAccess() {
  return (
    <div className="team-state">
      <LockKeyIcon size={34} />
      <h2>You don’t have access to this page</h2>
      <p>Ask the garage owner to give you access under Team & access.</p>
      <a className="button button-small" href="#overview">
        Back to overview <ArrowRightIcon size={16} />
      </a>
    </div>
  );
}

export function TeamGate({ user, onLogout }) {
  const paused = user.teamStatus === 'paused';
  return (
    <main className="team-gate">
      <Brand />
      <div className="team-state">
        {paused || user.suspended ? <PauseCircleIcon size={38} /> : <UserMinusIcon size={38} />}
        <h1>
          {user.suspended
            ? 'Your account is suspended'
            : paused
              ? 'Your access is paused'
              : 'You’re no longer on this team'}
        </h1>
        <p>
          {user.suspended
            ? 'MotoDoc has suspended this account. Contact us at info@motodoc.app if you think this is a mistake.'
            : paused
              ? 'The garage owner has paused your access for now. Ask them to turn it back on.'
              : 'The garage owner removed you from the team. Ask them for a new invite if this is a mistake.'}
        </p>
        <button className="button button-small" onClick={onLogout}>
          Log out
        </button>
      </div>
    </main>
  );
}
