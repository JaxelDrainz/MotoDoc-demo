import { Loading } from './Feedback.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  BellIcon,
  BuildingsIcon,
  CalendarCheckIcon,
  CalendarPlusIcon,
  CarIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  ClipboardTextIcon,
  EnvelopeSimpleIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  PlusIcon,
  ClockIcon,
  FileTextIcon,
  PencilSimpleIcon,
  StarIcon,
  TrendUpIcon,
  UsersIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Status } from './DashParts.jsx';
import { toast } from './Toasts.jsx';

import { loc } from './locale.js';
import { splitDots } from './splitDots.jsx';
const euro = (cents) =>
  new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(cents / 100);
const iso = (value) => (value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
const day = (value) =>
  value
    ? new Date(iso(value)).toLocaleDateString(loc(), {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Europe/Helsinki',
      })
    : '—';
const isNew = (c) => Date.now() - Date.parse(iso(c.first_booking)) < 30 * 86400000;

export function recordDialog(open, customers, services, preset = {}) {
  const people = customers.filter((c) => c.vehicles?.length);
  const options = people.flatMap((c) =>
    c.vehicles.map((v) => ({
      value: `${c.id}|${v.id}`,
      label: `${c.name} · ${v.make} ${v.model} · ${v.registration}`,
    })),
  );
  open({
    silent: true,
    title: 'Add a service record',
    note: 'For work done outside a booking. Records can only be added for your MotoDoc customers, and the customer sees it in their service history.',
    values: {
      who: preset.who || options[0]?.value || '',
      service: services[0] || '',
      performed_on: new Date().toISOString().slice(0, 10),
    },
    fields: [
      { name: 'who', label: 'Customer and car', required: true, options },
      {
        name: 'service',
        label: 'Service',
        required: true,
        options: services.map((s) => ({ value: s, label: s })),
      },
      { name: 'performed_on', label: 'Date', type: 'date', required: true },
      { name: 'mileage', label: 'Mileage (km)', type: 'number', min: 1, required: true },
      { name: 'cost', label: 'Cost (€)', type: 'number', min: 0, step: 0.01 },
      { name: 'parts', label: 'Parts used', maxLength: 500 },
      { name: 'summary', label: 'Work done', type: 'textarea', required: true, maxLength: 2000 },
    ],
    submit: 'Save record',
    save: async (d) => {
      const [driver_id, vehicle_id] = (d.who || '').split('|');
      if (!vehicle_id) throw new Error('Choose the customer and car.');
      await api('/service-records', {
        method: 'POST',
        body: {
          driver_id,
          vehicle_id,
          service: d.service,
          performed_on: d.performed_on,
          mileage: Number(d.mileage),
          ...(d.cost ? { cost: Number(d.cost) } : {}),
          parts: d.parts || '',
          summary: d.summary,
        },
      });
      toast('Service record added. The customer can see it now.');
    },
  });
}

export function CustomersPanel({
  customers,
  bookings,
  open,
  act,
  services,
  canRecord,
  canInvite = true,
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [expanded, setExpanded] = useState('');
  const counts = {
    all: customers.length,
    members: customers.filter((c) => c.member).length,
    others: customers.filter((c) => !c.member).length,
    new: customers.filter(isNew).length,
  };
  const list = customers
    .filter((c) =>
      filter === 'members'
        ? c.member
        : filter === 'others'
          ? !c.member
          : filter === 'new'
            ? isNew(c)
            : true,
    )
    .filter((c) =>
      `${c.name} ${c.email} ${c.phone || ''} ${c.vehicles.map((v) => `${v.make} ${v.model} ${v.registration}`).join(' ')}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  return (
    <div className="md-cust-page">
      <header className="md-page-head">
        <div>
          <h1>Customers</h1>
          <p>MotoDoc users who have booked with you and your members.</p>
        </div>
        {canInvite && (
          <a className="md-primary" href="#refer">
            <PlusIcon size={16} weight="bold" /> Invite customers
          </a>
        )}
      </header>
      <label className="md-search md-cust-search">
        <MagnifyingGlassIcon size={16} aria-hidden="true" />
        <input
          type="search"
          placeholder="Name, email, phone, car or plate"
          aria-label="Search customers"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="md-chips md-cust-chips" role="tablist" aria-label="Filter customers">
        {[
          ['all', 'All'],
          ['members', 'Garage members'],
          ['others', 'Non-members'],
          ['new', 'New customers'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={filter === key ? 'active' : ''}
            onClick={() => setFilter(key)}
          >
            <span>{label}</span> <span>{`(${counts[key]})`}</span>
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="md-cust-list">
          {list.map((c) => {
            const theirs = bookings
              .filter((b) => b.driver_id === c.id)
              .sort((a, b) => (a.starts_at < b.starts_at ? 1 : -1))
              .slice(0, 4);
            return (
              <article className="md-card md-cust" key={c.id}>
                <button
                  type="button"
                  className="md-cust-main"
                  aria-expanded={expanded === c.id}
                  onClick={() => setExpanded(expanded === c.id ? '' : c.id)}
                >
                  <span className="md-cust-left">
                    <span className="md-cust-name">
                      <strong>{c.name}</strong>
                      {c.vehicles.length > 0 && (
                        <span className="md-cust-cars">
                          {`— ${c.vehicles.map((v) => `${v.make} ${v.model}`).join(', ')}`}
                        </span>
                      )}
                      {c.member ? <span className="md-cust-pill is-member">Member</span> : null}
                      {isNew(c) && <span className="md-cust-pill">New</span>}
                    </span>
                    <span className="md-cust-contact">
                      <span>
                        <EnvelopeSimpleIcon size={13} />
                        <span>{c.email}</span>
                      </span>
                      {c.phone && (
                        <span>
                          <PhoneIcon size={13} />
                          <span>{c.phone}</span>
                        </span>
                      )}
                      {(c.tags || '')
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((t) => (
                          <span key={t} className="md-cust-tag">
                            {t}
                          </span>
                        ))}
                    </span>
                  </span>
                  <span className="md-cust-spent">
                    <strong>{euro(c.spent_cents || 0)}</strong>
                    <small>total spent</small>
                  </span>
                </button>
                {expanded === c.id && (
                  <div className="ex-detail md-cust-detail">
                    <dl className="mk-summary">
                      <dt>Customer since</dt>
                      <dd>{day(c.first_booking)}</dd>
                      <dt>Last visit</dt>
                      <dd>{day(c.last_visit)}</dd>
                      <dt>Membership</dt>
                      <dd>{c.member ? 'Active member' : 'Not a member'}</dd>
                      <dt>Total spent</dt>
                      <dd>{euro(c.spent_cents || 0)}</dd>
                      <dt>Cars</dt>
                      <dd>
                        {c.vehicles
                          .map((v) => `${v.make} ${v.model} · ${v.registration}`)
                          .join(', ') || '—'}
                      </dd>
                      {c.mechanic_notes && (
                        <>
                          <dt>From the customer</dt>
                          <dd>{c.mechanic_notes}</dd>
                        </>
                      )}
                      <dt>Internal notes</dt>
                      <dd>{c.notes || 'No notes yet. Only your team can see notes.'}</dd>
                    </dl>
                    {theirs.length > 0 && (
                      <ul className="gx-bookings">
                        {theirs.map((b) => (
                          <li key={b.id}>
                            <span>
                              <span>{b.service}</span> · <span>{day(b.starts_at)}</span>
                            </span>
                            <Status>{b.status}</Status>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="ex-buttons">
                      <button
                        className="dash-text-button"
                        onClick={() =>
                          open({
                            title: `Notes for ${c.name}`,
                            note: 'These notes are private to your garage.',
                            values: c,
                            fields: [
                              { name: 'tags', label: 'Tags', maxLength: 300 },
                              {
                                name: 'notes',
                                label: 'Customer notes',
                                type: 'textarea',
                                maxLength: 3000,
                              },
                            ],
                            save: (d) => act(`/customers/${c.id}`, d, 'PUT'),
                          })
                        }
                      >
                        {c.notes ? 'Edit note' : 'Add note'}
                      </button>
                      <button
                        className="dash-text-button"
                        onClick={() =>
                          open({
                            silent: true,
                            title: `Set a reminder for ${c.name}`,
                            note: 'They see it in their reminders and get a notification.',
                            values: { type: 'other' },
                            fields: [
                              { name: 'title', label: 'Reminder', required: true, maxLength: 160 },
                              {
                                name: 'type',
                                label: 'Type',
                                required: true,
                                options: [
                                  ['oil', 'Oil change'],
                                  ['tyres', 'Tyre change'],
                                  ['inspection', 'Inspection'],
                                  ['other', 'Other'],
                                ].map(([value, label]) => ({ value, label })),
                              },
                              { name: 'due_date', label: 'Date', type: 'date', required: true },
                              ...(c.vehicles.length
                                ? [
                                    {
                                      name: 'vehicle_id',
                                      label: 'Car (optional)',
                                      options: c.vehicles.map((v) => ({
                                        value: v.id,
                                        label: `${v.make} ${v.model} · ${v.registration}`,
                                      })),
                                    },
                                  ]
                                : []),
                              { name: 'note', label: 'Note (optional)', maxLength: 500 },
                            ],
                            submit: 'Send reminder',
                            save: async (d) => {
                              await api(`/customers/${c.id}/reminders`, {
                                method: 'POST',
                                body: {
                                  title: d.title,
                                  type: d.type,
                                  due_date: d.due_date,
                                  note: d.note || '',
                                  ...(d.vehicle_id ? { vehicle_id: d.vehicle_id } : {}),
                                },
                              });
                              toast(`Reminder sent to ${c.name}`);
                            },
                          })
                        }
                      >
                        Set reminder
                      </button>
                      {canRecord && c.vehicles.length > 0 && (
                        <button
                          className="dash-text-button"
                          onClick={() =>
                            recordDialog(open, customers, services, {
                              who: `${c.id}|${c.vehicles[0].id}`,
                            })
                          }
                        >
                          Add service record
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="md-card md-cust-none">No customers match.</p>
      )}
    </div>
  );
}

export function ReviewsPanel({ open }) {
  const [data, setData] = useState(null),
    [filter, setFilter] = useState('all');
  const load = useCallback(
    () =>
      api('/garage/reviews')
        .then(setData)
        .catch((e) => toast(e.message, 'error')),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  if (!data) return <Loading label="Loading reviews…" />;
  const total = data.breakdown.reduce((s, [, n]) => s + n, 0);
  const needReply = data.reviews.filter((r) => !r.reply && !r.hidden);
  const list = filter === 'reply' ? needReply : data.reviews;
  const reply = (r) =>
    open({
      silent: true,
      title: `Reply to ${r.driver_name}`,
      note: 'Your reply is public and shown under the review. You can reply once.',
      fields: [
        { name: 'reply', label: 'Your reply', type: 'textarea', required: true, maxLength: 1000 },
      ],
      submit: 'Post reply',
      save: async (d) => {
        await api(`/bookings/${r.booking_id}/review/reply`, { method: 'POST', body: d });
        toast('Reply posted');
        await load();
      },
    });
  return (
    <div className="md-rev">
      <header className="md-page-head">
        <div>
          <h1>Reviews</h1>
          <p>What drivers say about your garage. Replies are public.</p>
        </div>
      </header>
      <section className="md-card md-rev-summary">
        <div className="md-rev-score">
          <strong>{data.average ?? '—'}</strong>
          <span className="md-rev-stars" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon
                key={n}
                size={16}
                weight={data.average && n <= Math.round(data.average) ? 'fill' : 'regular'}
              />
            ))}
          </span>
          <small>{`${total} ${total === 1 ? 'review' : 'reviews'}`}</small>
        </div>
        <ul className="md-rev-bars">
          {data.breakdown.map(([stars, n]) => (
            <li key={stars}>
              <span>{`${stars} ★`}</span>
              <span className="md-an-bar">
                <span style={{ width: total ? `${(n / total) * 100}%` : 0 }} />
              </span>
              <small>{n}</small>
            </li>
          ))}
        </ul>
      </section>
      <div className="md-chips" role="tablist">
        {[
          ['all', 'All', data.reviews.length],
          ['reply', 'Needs reply', needReply.length],
        ].map(([key, label, n]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={filter === key ? 'active' : ''}
            onClick={() => setFilter(key)}
          >
            <span>{label}</span> <span>{`(${n})`}</span>
          </button>
        ))}
      </div>
      {list.length ? (
        <ul className="md-rev-list">
          {list.map((r) => (
            <li className="md-card md-rev-item" key={r.booking_id}>
              <div className="md-rev-head">
                <span className="md-rev-avatar">{(r.driver_name || '?').charAt(0)}</span>
                <div>
                  <strong>{r.driver_name}</strong>
                  <small>
                    <span>{r.service}</span> · <span>{day(r.created_at)}</span>
                  </small>
                </div>
                <span className="md-rev-rating">
                  <StarIcon size={14} weight="fill" /> <span>{`${r.rating}/5`}</span>
                </span>
              </div>
              {r.hidden && <span className="md-svc-pill is-off">Hidden by MotoDoc</span>}
              {r.tags.length > 0 && (
                <div className="md-rev-tags">
                  {r.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
              {r.comment && (
                <p className="md-rev-comment">
                  “<span>{r.comment}</span>”
                </p>
              )}
              {r.reply ? (
                <div className="md-rev-reply">
                  <small>Your reply</small>
                  <p>{r.reply}</p>
                </div>
              ) : (
                !r.hidden && (
                  <button type="button" className="md-ghost md-small" onClick={() => reply(r)}>
                    <ChatCircleIcon size={14} /> Reply publicly
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="md-card md-svc-empty">
          <StarIcon size={40} />
          <p>{filter === 'reply' ? 'All reviews have a reply.' : 'No reviews yet.'}</p>
        </div>
      )}
    </div>
  );
}

const helsinkiDay = (value) =>
  new Date(value).toLocaleDateString('en-CA', { timeZone: 'Europe/Helsinki' });
const clock = (value) =>
  new Date(iso(value)).toLocaleTimeString(loc(), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Helsinki',
  });

// Garage home, laid out like the reference app: the garage card, quick actions, four counts,
// what needs attention, then upcoming appointments beside recent activity.
export function GarageHome({ data, allowed, navigate, feed, onSchedule, onProfile, isOwner }) {
  const [toReply, setToReply] = useState(0);
  const canCustomers = allowed('customers');
  useEffect(() => {
    if (!canCustomers) return;
    api('/garage/reviews')
      .then((r) => setToReply(r.reviews.filter((x) => !x.reply && !x.hidden).length))
      .catch(() => {});
  }, [canCustomers]);
  const bookings = data.bookings || [];
  const g = data['garage/profile'];
  const garageName = g?.name || bookings[0]?.garage_name || '';
  const garageAddress = g
    ? g.address && g.city && g.address.includes(g.city)
      ? g.address
      : [g.address, g.city].filter(Boolean).join(', ')
    : '';
  const requests = bookings.filter((b) => b.status === 'pending' && b.requested_by !== 'garage');
  const ready = bookings.filter((b) => b.status === 'confirmed' && b.stage === 'ready_for_pickup');
  const overdue = (data.invoices || []).filter((i) => i.state === 'overdue');
  const unread = (feed.items || []).filter((i) => i.type === 'reply-reminder').length;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // [target, title, detail, icon, button]
  const items = [
    allowed('bookings') &&
      requests.length > 0 && [
        'bookings',
        'New booking awaiting confirmation',
        plural(requests.length, 'booking request', 'booking requests'),
        CalendarCheckIcon,
        'Review',
      ],
    allowed('jobs') &&
      ready.length > 0 && [
        'jobs',
        'Cars ready for pickup',
        plural(ready.length, 'car', 'cars'),
        CarIcon,
        'View',
      ],
    allowed('invoicing') &&
      overdue.length > 0 && [
        'invoices',
        'Overdue invoices',
        plural(overdue.length, 'overdue invoice', 'overdue invoices'),
        FileTextIcon,
        'View',
      ],
    allowed('jobs') &&
      unread > 0 && [
        'messages',
        'Messages waiting for your reply',
        plural(unread, 'message', 'messages'),
        ChatCircleIcon,
        'Reply',
      ],
    toReply > 0 && [
      'reviews',
      'Reviews waiting for your reply',
      plural(toReply, 'review', 'reviews'),
      StarIcon,
      'Reply',
    ],
  ].filter(Boolean);
  const now = Date.now();
  const upcoming = bookings
    .filter(
      (b) => ['pending', 'confirmed'].includes(b.status) && Date.parse(iso(b.starts_at)) >= now,
    )
    .sort((a, b) => Date.parse(iso(a.starts_at)) - Date.parse(iso(b.starts_at)))
    .slice(0, 5);
  const today = helsinkiDay(now);
  const inDays = (value) => {
    const d = Math.round(
      (Date.parse(`${helsinkiDay(iso(value))}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) /
        86400000,
    );
    return d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `in ${d} days`;
  };
  const actions = [
    allowed('bookings') && [
      'Review requests',
      'Approve incoming bookings and changes',
      CalendarCheckIcon,
      () => navigate('bookings'),
    ],
    allowed('bookings') && [
      'Schedule an appointment',
      'Book a customer in yourself',
      CalendarPlusIcon,
      onSchedule,
    ],
    allowed('invoicing') && [
      'Create invoice',
      'Issue bills for finished jobs',
      FileTextIcon,
      () => navigate('invoices'),
    ],
    isOwner && [
      'Manage team',
      'Invite staff and set access levels',
      UsersIcon,
      () => navigate('team'),
    ],
    allowed('services') &&
      onProfile && [
        'Update profile',
        'Refresh workshop details and services',
        BuildingsIcon,
        onProfile,
      ],
    allowed('customers') && [
      'Find a customer',
      'Look up a driver and their cars',
      UsersIcon,
      () => navigate('customers'),
    ],
  ]
    .filter(Boolean)
    .slice(0, 4);
  const stats = [
    canCustomers && [UsersIcon, 'Customers', data.customers?.length || 0],
    allowed('bookings') && [CalendarCheckIcon, 'Pending bookings', requests.length],
    [ClockIcon, 'Upcoming bookings', data.overview?.upcoming ?? upcoming.length],
    [ClipboardTextIcon, 'Services completed', data.overview?.completed ?? 0],
    allowed('invoicing') &&
      data.overview?.invoiceTotals && [
        FileTextIcon,
        'Awaiting payment',
        euro(data.overview.invoiceTotals.unpaid),
      ],
  ]
    .filter(Boolean)
    .slice(0, 4);
  return (
    <div className="md-gh">
      {garageName && (
        <section className="md-card md-gh-head">
          <div>
            <h2>{garageName}</h2>
            {garageAddress && <p>{garageAddress}</p>}
          </div>
          {allowed('services') && onProfile && (
            <button className="md-ghost md-small" onClick={onProfile}>
              <PencilSimpleIcon size={15} /> Edit profile
            </button>
          )}
        </section>
      )}
      {actions.length > 0 && (
        <div className="md-gh-actions">
          {actions.map(([title, text, Icon, run]) => (
            <button key={title} type="button" className="md-card md-gh-action" onClick={run}>
              <span className="md-gh-aicon">
                <Icon size={18} />
              </span>
              <strong>{title}</strong>
              <small>{text}</small>
            </button>
          ))}
        </div>
      )}
      <div className="md-gh-stats">
        {stats.map(([Icon, label, value]) => (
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
      <section className="md-gh-attn">
        <h2>
          <WarningCircleIcon size={20} /> Needs your attention
        </h2>
        {items.length ? (
          <ul>
            {items.map(([target, title, detail, Icon, button]) => (
              <li key={target} className="md-card">
                <span className="md-gh-aicon">
                  <Icon size={18} />
                </span>
                <div>
                  <p>
                    <strong>{title}</strong>
                    <span className="md-gh-pill">Action needed</span>
                  </p>
                  <small>{detail}</small>
                </div>
                <button className="md-primary md-small" onClick={() => navigate(target)}>
                  {button}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="md-card md-gh-clear">
            <CheckCircleIcon size={18} /> All clear. Nothing is waiting on you right now.
          </p>
        )}
      </section>
      <div className="md-gh-grid">
        <section className="md-card md-gh-panel">
          <div className="md-gh-panel-head">
            <h2>
              <ClockIcon size={20} /> Upcoming
            </h2>
            {allowed('bookings') && (
              <button className="md-primary md-small" onClick={() => navigate('bookings')}>
                All bookings
              </button>
            )}
          </div>
          {upcoming.length ? (
            <ul className="md-gh-up">
              {upcoming.map((b) => (
                <li key={b.id}>
                  <span className="md-gh-date">
                    <small>
                      {new Date(iso(b.starts_at)).toLocaleDateString(loc(), {
                        month: 'short',
                        timeZone: 'Europe/Helsinki',
                      })}
                    </small>
                    <strong>
                      {new Date(iso(b.starts_at)).toLocaleDateString(loc(), {
                        day: 'numeric',
                        timeZone: 'Europe/Helsinki',
                      })}
                    </strong>
                  </span>
                  <div>
                    <strong>{b.service}</strong>
                    <small>
                      <span>{b.driver_name}</span>
                      <span> · </span>
                      <span>{`${b.make} ${b.model} · ${b.registration}`}</span>
                    </small>
                    {b.status === 'pending' && (
                      <span className="md-gh-pill">Waiting for approval</span>
                    )}
                  </div>
                  <span className="md-gh-time">
                    <strong>{clock(b.starts_at)}</strong>
                    <small>{inDays(b.starts_at)}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="md-muted md-gh-none">No upcoming bookings.</p>
          )}
        </section>
        <section className="md-card md-gh-panel">
          <div className="md-gh-panel-head">
            <h2>
              <TrendUpIcon size={20} /> Recent activity
            </h2>
          </div>
          {feed.items?.length ? (
            <ul className="md-gh-feed">
              {feed.items.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <a href={item.link}>
                    <span className="md-gh-ficon">
                      <BellIcon size={16} />
                    </span>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{splitDots(item.body)}</small>
                    </div>
                    <span className="md-gh-ftime">{day(item.at)}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="md-muted md-gh-none">
              Bookings, messages and payments will show up here.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
