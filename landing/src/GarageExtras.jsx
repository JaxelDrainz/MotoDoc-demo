import { Loading } from './Feedback.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  ChatCircleIcon,
  EnvelopeSimpleIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  PlusIcon,
  StarIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Status } from './DashParts.jsx';
import { JobStatus } from './Jobs.jsx';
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

// Garage home: the day's work first. A slim header with the online switch, today's schedule by
// time, what is waiting on the garage beside it, then one row of plain numbers.
export function GarageHome({ data, allowed, navigate, feed, onSchedule, onOpen, top, news }) {
  const [toReply, setToReply] = useState(0);
  const canCustomers = allowed('customers');
  useEffect(() => {
    if (!canCustomers) return;
    api('/garage/reviews')
      .then((r) => setToReply(r.reviews.filter((x) => !x.reply && !x.hidden).length))
      .catch(() => {});
  }, [canCustomers]);
  const bookings = data.bookings || [];
  const garageName = data['garage/profile']?.name || bookings[0]?.garage_name || '';
  const requests = bookings.filter((b) => b.status === 'pending' && b.requested_by !== 'garage');
  const ready = bookings.filter((b) => b.status === 'confirmed' && b.stage === 'ready_for_pickup');
  const overdue = (data.invoices || []).filter((i) => i.state === 'overdue');
  const unread = (feed.items || []).filter((i) => i.type === 'reply-reminder').length;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // [target, what is waiting, button]
  const waiting = [
    allowed('bookings') &&
      requests.length > 0 && [
        'bookings',
        plural(requests.length, 'booking request', 'booking requests'),
        'Review',
      ],
    allowed('jobs') &&
      unread > 0 && [
        'messages',
        plural(unread, 'unanswered message', 'unanswered messages'),
        'Reply',
      ],
    allowed('invoicing') &&
      overdue.length > 0 && [
        'invoices',
        plural(overdue.length, 'overdue invoice', 'overdue invoices'),
        'View',
      ],
    allowed('jobs') &&
      ready.length > 0 && [
        'jobs',
        plural(ready.length, 'car ready for pickup', 'cars ready for pickup'),
        'View',
      ],
    toReply > 0 && ['reviews', plural(toReply, 'review to answer', 'reviews to answer'), 'Reply'],
  ].filter(Boolean);

  const today = helsinkiDay(Date.now());
  const dayOf = (b) => helsinkiDay(iso(b.starts_at));
  const byTime = (a, b) => Date.parse(iso(a.starts_at)) - Date.parse(iso(b.starts_at));
  // Cars that came in on an earlier day and are still being worked on belong to today too.
  const inWorkshop = (b) =>
    b.status === 'confirmed' && ['in_progress', 'finished', 'ready_for_pickup'].includes(b.stage);
  const now = bookings
    .filter(
      (b) =>
        b.status !== 'cancelled' && (dayOf(b) === today || (dayOf(b) < today && inWorkshop(b))),
    )
    .sort(byTime);
  const next = bookings
    .filter((b) => ['pending', 'confirmed'].includes(b.status) && dayOf(b) > today)
    .sort(byTime)
    .slice(0, 5);
  const shortDay = (b) =>
    new Date(iso(b.starts_at)).toLocaleDateString(loc(), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Europe/Helsinki',
    });
  const schedule = (list) => (
    <ul className="md-day-list">
      {list.map((b) => (
        <li key={b.id}>
          <button type="button" onClick={() => onOpen(b)}>
            <span className="md-day-time">
              {dayOf(b) !== today && <small>{shortDay(b)}</small>}
              <strong>{clock(b.starts_at)}</strong>
            </span>
            <span className="md-day-job">
              <strong>{b.service}</strong>
              <small>{`${b.make} ${b.model} · ${b.registration}`}</small>
            </span>
            <span className="md-day-who">{b.driver_name}</span>
            <JobStatus booking={b} isGarage />
          </button>
        </li>
      ))}
    </ul>
  );

  const numbers = [
    [data.overview?.upcoming ?? next.length, 'Upcoming bookings'],
    [data.overview?.completed ?? 0, 'Services completed'],
    canCustomers && [data.customers?.length || 0, 'Customers'],
    allowed('invoicing') &&
      data.overview?.invoiceTotals && [
        euro(data.overview.invoiceTotals.unpaid),
        'Awaiting payment',
      ],
  ].filter(Boolean);

  return (
    <div className="md-day">
      <header className="md-day-head">
        <div>
          <p>
            {new Date().toLocaleDateString(loc(), {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'Europe/Helsinki',
            })}
          </p>
          <h1>{garageName || 'Today'}</h1>
        </div>
        {allowed('bookings') && (
          <button type="button" className="md-primary" onClick={onSchedule}>
            <PlusIcon size={16} weight="bold" /> Schedule appointment
          </button>
        )}
      </header>
      {top}
      <div className="md-day-grid">
        <div>
          <section>
            <div className="md-day-title">
              <h2>Today’s schedule</h2>
              {allowed('bookings') && <a href="#bookings">All bookings</a>}
            </div>
            {now.length ? schedule(now) : <p className="md-day-none">Nothing booked for today.</p>}
          </section>
          {next.length > 0 && (
            <section>
              <div className="md-day-title">
                <h2>Coming up</h2>
              </div>
              {schedule(next)}
            </section>
          )}
        </div>
        <aside>
          <section>
            <div className="md-day-title">
              <h2>Needs your attention</h2>
            </div>
            {waiting.length ? (
              <ul className="md-day-wait">
                {waiting.map(([target, text, button]) => (
                  <li key={target}>
                    <span>{text}</span>
                    <button
                      type="button"
                      className="md-ghost md-small"
                      onClick={() => navigate(target)}
                    >
                      {button}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="md-day-none">Nothing is waiting on you right now.</p>
            )}
          </section>
          {feed.items?.length > 0 && (
            <section>
              <div className="md-day-title">
                <h2>Recent activity</h2>
                <a href="#notifications">See all</a>
              </div>
              <ul className="md-day-feed">
                {feed.items.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <a href={item.link}>
                      <strong>{item.title}</strong>
                      <small>{splitDots(item.body)}</small>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <dl className="md-day-numbers">
        {numbers.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {news}
    </div>
  );
}
