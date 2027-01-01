import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  CarIcon,
  FileTextIcon,
  PencilSimpleIcon,
  TrashIcon,
  CalendarBlankIcon,
  ChatCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  GiftIcon,
  EnvelopeSimpleIcon,
  MapPinIcon,
  PaperPlaneRightIcon,
  PhoneIcon,
  PlusIcon,
  ShieldCheckIcon,
  StarIcon,
  UserIcon,
  WrenchIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Status } from './DashParts.jsx';
import { BASIC_BENEFITS, FULL_EXTRAS } from './membership.js';
import { WEEKDAYS } from './finland.js';
import './driver-extras.css';

import { loc } from './locale.js';
const euro = (cents) =>
  new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(cents / 100);
const iso = (value) => (value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
const day = (value) =>
  new Date(value.length === 10 ? `${value}T12:00:00Z` : iso(value)).toLocaleDateString(loc(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/Helsinki',
  });
const clock = (value) =>
  new Date(iso(value)).toLocaleTimeString(loc(), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Helsinki',
  });
const FUEL = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  hybrid: 'Hybrid',
  electric: 'Electric',
  gas: 'Gas',
};
const daysTo = (date) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.now()) / 86400000);

export function CarDetail({ vehicle: v, history, onBack, onEdit, onRemove }) {
  const records = history.filter((r) => r.vehicle_id === v.id);
  const spent = records.reduce((s, r) => s + (r.cost_cents || 0), 0);
  const deadlines = [
    ['Inspection', v.mot_due, CalendarBlankIcon],
    ['Insurance', v.insurance_due, ShieldCheckIcon],
    ['Vehicle tax', v.tax_due, FileTextIcon],
  ];
  const details = [
    ['Make', v.make],
    ['Model', v.model],
    ['Year', v.year || '—'],
    ['Plate number', v.registration || '—'],
    ['Fuel type', FUEL[v.fuel_type] || '—'],
    ['Mileage', `${v.mileage.toLocaleString(loc())} km`],
    ['VIN', v.vin || '—'],
    ...(v.oil_life != null ? [['Oil life', `${v.oil_life}%`]] : []),
    ...(v.brake_wear != null ? [['Brake wear', `${v.brake_wear}%`]] : []),
  ];
  return (
    <div className="md-narrow md-car-page">
      <button className="md-back" onClick={onBack}>
        <ArrowLeftIcon size={16} /> All cars
      </button>
      <section className="md-card md-car-card">
        <div className="md-car-top">
          <span className="md-car-big">
            <CarIcon size={32} />
          </span>
          <div className="md-car-name">
            <h1>{`${v.make} ${v.model}`}</h1>
            <p>{[v.year, v.registration].filter(Boolean).join(' • ')}</p>
          </div>
          <div className="md-car-tools">
            <button className="md-ghost md-small" onClick={onEdit}>
              <PencilSimpleIcon size={15} /> Edit details
            </button>
            <button
              type="button"
              className="md-icon-button danger"
              aria-label="Remove car"
              title="Remove car"
              onClick={onRemove}
            >
              <TrashIcon size={17} />
            </button>
          </div>
        </div>
        <dl className="md-car-details">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="md-card md-car-block">
        <h2>Important dates</h2>
        <ul className="md-car-dates">
          {deadlines.map(([label, due, Icon]) => {
            const n = due ? daysTo(due) : null;
            return (
              <li key={label}>
                <span className="md-car-dicon">
                  <Icon size={17} />
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{due ? day(due) : 'Not set'}</strong>
                  {due ? (
                    <span className={`md-car-when ${n < 0 ? 'is-late' : n <= 30 ? 'is-soon' : ''}`}>
                      {n < 0 ? `${-n} days late` : `in ${n} days`}
                    </span>
                  ) : (
                    <button className="md-link md-car-when" onClick={onEdit}>
                      Add date
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="md-card md-car-block">
        <div className="md-car-block-head">
          <h2>Service history</h2>
          {spent > 0 && (
            <span className="md-muted">
              <span>Total spent</span> <strong>{euro(spent)}</strong>
            </span>
          )}
        </div>
        {records.length ? (
          <ul className="md-car-records">
            {records.map((r) => (
              <li key={r.id}>
                <span className="md-car-dicon">
                  <WrenchIcon size={16} />
                </span>
                <div>
                  <strong>{r.service}</strong>
                  <small>
                    <span>{day(r.performed_at)}</span>
                    <span> • </span>
                    <span>{r.garage_name}</span>
                    <span> • </span>
                    <span>{`${r.mileage.toLocaleString(loc())} km`}</span>
                  </small>
                  {r.summary && <p>{r.summary}</p>}
                </div>
                {r.cost_cents ? <span className="md-car-cost">{euro(r.cost_cents)}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="md-muted md-car-none">No service records for this vehicle yet.</p>
        )}
      </section>
    </div>
  );
}

export function GarageSheet({ garage: g, member = false }) {
  const [reviews, setReviews] = useState(null);
  useEffect(() => {
    api(`/garages/${g.id}/reviews`)
      .then(setReviews)
      .catch(() => setReviews(null));
  }, [g.id]);
  const today = WEEKDAYS[(new Date().getDay() + 6) % 7]?.[0];
  const services = g.menu?.length ? g.menu : (g.services || []).map((name) => ({ name }));
  return (
    <div className="dx-sheet">
      <p className="dx-sheet-meta">
        <span className={`gt-pill ${g.open_now && g.online ? 'open' : ''}`}>
          {!g.online ? 'Not taking bookings' : g.open_now ? 'Open now' : 'Closed now'}
        </span>
        {g.verification === 'verified' && <span className="gt-pill open">Verified by MotoDoc</span>}
        {member && <span className="gt-pill open">You’re a member</span>}
      </p>
      {(g.hourly_rate || g.member_rate) && (
        <section>
          <h3>Hourly rates</h3>
          <div className="dx-rates">
            {g.hourly_rate && (
              <div>
                <small>Normal price</small>
                <strong>{`€${g.hourly_rate}/h`}</strong>
              </div>
            )}
            {g.member_rate && (
              <div className="is-member">
                <small>Member price</small>
                <strong>{`€${g.member_rate}/h`}</strong>
              </div>
            )}
          </div>
        </section>
      )}
      {g.memberships && !member && (
        <p className="dx-member">
          <strong>Want to pay less?</strong> Join this garage’s membership for member prices and
          benefits. <a href="#memberships">See plans</a>
        </p>
      )}
      {services.length > 0 && (
        <section>
          <h3>Services and prices</h3>
          <ul className="dx-menu">
            {services.map((s) => (
              <li key={s.id || s.name}>
                <span>{s.name}</span>
                <span>
                  {s.price_min_cents != null
                    ? s.price_max_cents != null && s.price_max_cents !== s.price_min_cents
                      ? `€${s.price_min_cents / 100}–${s.price_max_cents / 100}`
                      : `from €${s.price_min_cents / 100}`
                    : 'Ask for a quote'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {g.hours && (
        <section>
          <h3>Opening hours</h3>
          <ul className="dx-menu">
            {WEEKDAYS.map(([key, label]) => (
              <li key={key} className={key === today ? 'today' : ''}>
                <span>{label}</span>
                <span>
                  {g.hours[key]?.open ? `${g.hours[key].from}–${g.hours[key].to}` : 'Closed'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3>Contact</h3>
        <ul className="dx-contact">
          {g.phone && (
            <li>
              <PhoneIcon size={16} />
              <a href={`tel:${g.phone.replace(/\s/g, '')}`}>{g.phone}</a>
            </li>
          )}
          {g.email && (
            <li>
              <EnvelopeSimpleIcon size={16} />
              <a href={`mailto:${g.email}`}>{g.email}</a>
            </li>
          )}
          <li>
            <MapPinIcon size={16} />
            <span>
              {g.address && g.city && g.address.includes(g.city)
                ? g.address
                : [g.address, g.city].filter(Boolean).join(', ')}
            </span>
          </li>
        </ul>
      </section>
      <section>
        <h3>Reviews</h3>
        {reviews?.count > 0 ? (
          <>
            <p>{`${reviews.average} ★ (${reviews.count})`}</p>
            <ul className="dx-breakdown">
              {reviews.breakdown.map(([stars, n]) => (
                <li key={stars}>
                  <span>{`${stars} ★`}</span>
                  <div className="fd-bar">
                    <span style={{ width: `${(n / reviews.count) * 100}%` }} />
                  </div>
                  <small>{n}</small>
                </li>
              ))}
            </ul>
            {reviews.latest.map((r, i) => (
              <blockquote key={i} className="dx-review">
                <p>
                  <StarIcon size={13} weight="fill" /> {`${r.rating}/5 · ${r.driver_name}`}
                </p>
                {r.tags.length > 0 && <small>{r.tags.join(' · ')}</small>}
                {r.comment && <p>{`“${r.comment}”`}</p>}
                {r.reply && <p className="gx-reply">{`Reply from ${g.name}: ${r.reply}`}</p>}
              </blockquote>
            ))}
          </>
        ) : (
          <p>No reviews yet</p>
        )}
      </section>
    </div>
  );
}

export function MyMechanic({ data, book, chat, navigate, showGarage }) {
  const [copied, setCopied] = useState('');
  const live = data.memberships.filter((m) => m.status === 'active');
  const lastBooking = [...data.bookings].sort((a, b) => (a.starts_at < b.starts_at ? 1 : -1))[0];
  const garageId = live[0]?.garage_id || lastBooking?.garage_id;
  const g = data.garages.find((x) => x.id === garageId);
  const membership = g && live.find((m) => m.garage_id === g.id);
  const head = (
    <header className="md-page-head">
      <div>
        <span className="md-eyebrow">Your trusted car care partner</span>
        <h1>My mechanic</h1>
        <p>Chat with your mechanic, book your next visit and see the benefits you get.</p>
      </div>
      {!membership && (
        <button className="md-primary" onClick={() => navigate('memberships')}>
          <PlusIcon size={16} weight="bold" /> Become a member
        </button>
      )}
    </header>
  );
  if (!g)
    return (
      <>
        {head}
        <div className="dash-empty">
          <WrenchIcon size={30} />
          <h2>Your own mechanic, one tap away</h2>
          <p>Book a garage once, or join a garage membership, and your mechanic appears here.</p>
          <button className="button button-small" onClick={() => navigate('garages')}>
            Find a garage
          </button>
        </div>
      </>
    );
  const cars = data.vehicles.filter((v) =>
    membership
      ? membership.vehicles.some((x) => x.id === v.id)
      : data.bookings.some((b) => b.garage_id === g.id && b.vehicle_id === v.id),
  );
  const chatWith = data.bookings
    .filter((b) => b.garage_id === g.id && b.chat_open)
    .sort((a, b) => (a.starts_at < b.starts_at ? 1 : -1))[0];
  const address =
    g.address && g.city && g.address.includes(g.city)
      ? g.address
      : [g.address, g.city].filter(Boolean).join(', ');
  const copy = (key, value) => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(key);
        setTimeout(() => setCopied(''), 1500);
      },
      () => {},
    );
  };
  const today = WEEKDAYS[(new Date().getDay() + 6) % 7]?.[0];
  const perks =
    membership && membership.plan_kind !== 'basic'
      ? (membership.benefits || '').split('\n').filter(Boolean)
      : [];
  const price = (s) =>
    s.price_min_cents != null
      ? s.price_max_cents != null && s.price_max_cents !== s.price_min_cents
        ? `€${s.price_min_cents / 100}–${s.price_max_cents / 100}`
        : `€${s.price_min_cents / 100}`
      : 'Quote';
  return (
    <div className="md-mech">
      {head}
      <section className="md-card md-mech-hero">
        <div className="md-mech-top">
          <span className="md-mech-avatar">
            <UserIcon size={30} />
          </span>
          <div className="md-mech-who">
            <h2>{g.mechanic_name || g.name}</h2>
            <p>
              <span>{g.name}</span>
              {g.online && g.open_now && <span className="md-mech-live">On site now</span>}
            </p>
            {cars.length > 0 && (
              <p className="md-mech-cars">
                <span>Looks after your cars: </span>
                <strong>{cars.map((v) => `${v.make} ${v.model}`).join(', ')}</strong>
              </p>
            )}
          </div>
          <div className="md-mech-actions">
            {chatWith && (
              <button className="md-primary" onClick={() => chat(chatWith)}>
                <ChatCircleIcon size={17} /> Chat with your mechanic
              </button>
            )}
            <button className="md-ghost" onClick={() => book(g)}>
              <CalendarBlankIcon size={17} /> Book service
            </button>
          </div>
        </div>
        <ul className="md-mech-contact">
          {g.phone && (
            <li>
              <PhoneIcon size={18} />
              <div>
                <small>Call</small>
                <a href={`tel:${g.phone.replace(/\s/g, '')}`}>{g.phone}</a>
              </div>
              <button
                type="button"
                className="md-copy"
                aria-label="Copy phone number"
                onClick={() => copy('phone', g.phone)}
              >
                {copied === 'phone' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              </button>
            </li>
          )}
          {g.email && (
            <li>
              <EnvelopeSimpleIcon size={18} />
              <div>
                <small>Email</small>
                <a href={`mailto:${g.email}`}>{g.email}</a>
              </div>
              <button
                type="button"
                className="md-copy"
                aria-label="Copy email"
                onClick={() => copy('email', g.email)}
              >
                {copied === 'email' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              </button>
            </li>
          )}
          <li>
            <MapPinIcon size={18} />
            <div>
              <small>Garage</small>
              <span>{address}</span>
            </div>
          </li>
        </ul>
      </section>
      <div className="md-mech-grid">
        <section className="md-card md-mech-benefits">
          <div className="md-card-head">
            <h2>
              <ShieldCheckIcon size={20} /> Your benefits
            </h2>
            {membership && <span className="md-mech-pill">Active</span>}
          </div>
          {membership ? (
            <>
              <p className="md-mech-plan">
                <strong>{membership.plan_name}</strong>
                {membership.renews_at && (
                  <>
                    <span> · </span>
                    <span>{membership.auto_renew ? 'Renews' : 'Ends'}</span>
                    <span> </span>
                    <span>{day(membership.renews_at)}</span>
                  </>
                )}
              </p>
              <ul className="md-mech-tiles">
                {[...BASIC_BENEFITS, ...(membership.plan_kind === 'basic' ? [] : FULL_EXTRAS)].map(
                  (b) => (
                    <li key={b}>
                      <CheckIcon size={15} weight="bold" />
                      <span>{b}</span>
                    </li>
                  ),
                )}
                {perks.map((b) => (
                  <li key={`perk-${b}`} className="is-perk">
                    <GiftIcon size={15} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="md-mech-foot">
                {membership.price_cents > 0 && (
                  <p>
                    <strong>{euro(membership.price_cents)}</strong>
                    <span> </span>
                    <span>{membership.billing === 'yearly' ? '/ year' : '/ month'}</span>
                  </p>
                )}
                <button className="md-link" onClick={() => navigate('memberships')}>
                  Manage membership
                </button>
              </div>
            </>
          ) : (
            <div className="md-mech-join">
              <p>Members get lower hourly rates, priority booking and seasonal checks.</p>
              <button className="md-primary" onClick={() => navigate('memberships')}>
                See plans
              </button>
            </div>
          )}
        </section>
        <section className="md-card md-mech-hours">
          <div className="md-card-head">
            <h2>
              <ClockIcon size={20} /> Garage opening hours
            </h2>
          </div>
          {g.hours ? (
            <ul>
              {WEEKDAYS.map(([key, label]) => (
                <li key={key} className={key === today ? 'is-today' : ''}>
                  <span>{label}</span>
                  <span>
                    {g.hours[key]?.open ? `${g.hours[key].from}–${g.hours[key].to}` : 'Closed'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="md-muted">Ask the garage for its opening hours.</p>
          )}
        </section>
      </div>
      {(g.menu?.length > 0 || g.hourly_rate || g.member_rate) && (
        <section className="md-card md-mech-services">
          <div className="md-card-head">
            <h2>
              <WrenchIcon size={20} /> Available services
            </h2>
            <button className="md-link" onClick={() => showGarage(g)}>
              Garage details
            </button>
          </div>
          {(g.hourly_rate || g.member_rate) && (
            <div className="md-mech-rates">
              {g.hourly_rate && (
                <span>
                  <span>Standard hourly rate</span> <strong>{`€${g.hourly_rate}/h`}</strong>
                </span>
              )}
              {g.member_rate && (
                <span className="is-member">
                  <span>Member hourly rate</span> <strong>{`€${g.member_rate}/h`}</strong>
                </span>
              )}
            </div>
          )}
          {g.menu?.length > 0 && (
            <ul className="md-mech-menu">
              {g.menu.map((s) => (
                <li key={s.id}>
                  <div>
                    <strong>{s.name}</strong>
                    {s.minutes ? <small>{`${s.minutes} min`}</small> : null}
                  </div>
                  <span>{price(s)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="md-muted md-mech-note">
            <span>Services and prices are provided by </span>
            <span>{g.name}</span>
          </p>
        </section>
      )}
    </div>
  );
}

// Messages, laid out like the reference app: conversations on the left, the chosen chat on
// the right with bubbles and a send box. On a phone the list and the chat take turns.
export function MessagesPanel({ bookings, messages, user, isGarage, send }) {
  const [chosen, setChosen] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const end = useRef(null);
  const threads = bookings
    .map((b) => {
      const list = messages.filter((m) => m.booking_id === b.id);
      return { b, list, last: list[list.length - 1], count: list.length };
    })
    .filter((t) => t.count || t.b.chat_open)
    .sort((a, z) => {
      if (!!a.last !== !!z.last) return a.last ? -1 : 1;
      const ka = a.last?.created_at || a.b.starts_at;
      const kz = z.last?.created_at || z.b.starts_at;
      return ka < kz ? 1 : -1;
    });
  const current = threads.find((t) => t.b.id === chosen);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [chosen, current?.count]);
  if (!threads.length)
    return (
      <div className="dash-empty">
        <ChatCircleIcon size={30} />
        <h2>No messages yet</h2>
        <p>When you book a service you can chat with the garage here.</p>
      </div>
    );
  const when = (value) =>
    new Date(iso(value)).toDateString() === new Date().toDateString() ? clock(value) : day(value);
  const submit = async (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || busy || !current) return;
    setBusy(true);
    setFailed('');
    try {
      await send(current.b, body);
      setDraft('');
    } catch (err) {
      setFailed(err.message || 'Your message could not be sent. Try again.');
    } finally {
      setBusy(false);
    }
  };
  const replies = isGarage
    ? [
        'Your car is ready for pickup!',
        'We need an extra hour, sorry for the delay.',
        'Found an extra issue — may I proceed?',
      ]
    : ['What’s the status?', 'Can I pick it up later today?', 'Please call me before extra work.'];
  return (
    <div className={`md-inbox${current ? ' has-chat' : ''}`}>
      <aside className="md-inbox-list" aria-label="Conversations">
        <p className="md-inbox-title">Conversations</p>
        <ul>
          {threads.map(({ b, last, count }) => (
            <li key={b.id}>
              <button
                type="button"
                className={chosen === b.id ? 'active' : ''}
                aria-current={chosen === b.id ? 'true' : undefined}
                onClick={() => {
                  setChosen(b.id);
                  setFailed('');
                }}
              >
                <span className="md-inbox-top">
                  <strong>{isGarage ? b.driver_name : b.garage_name}</strong>
                  {count > 0 && <span className="md-inbox-count">{count}</span>}
                </span>
                <span className="md-inbox-sub">
                  <span>{b.service}</span> · <span>{b.registration}</span>
                </span>
                <span className="md-inbox-preview">
                  {last
                    ? `${last.sender_id === user.id ? 'You: ' : ''}${last.body.slice(0, 90)}`
                    : 'Ask the garage about this booking'}
                </span>
                <small>{last ? when(last.created_at) : !b.chat_open ? 'Chat closed' : ''}</small>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="md-inbox-chat" aria-label="Chat">
        {current ? (
          <>
            <header>
              <button
                type="button"
                className="md-inbox-back"
                aria-label="Back to conversations"
                onClick={() => setChosen('')}
              >
                <ArrowLeftIcon size={18} />
              </button>
              <div>
                <h2>{isGarage ? current.b.driver_name : current.b.garage_name}</h2>
                <p>{`${current.b.service} · ${current.b.registration}`}</p>
              </div>
            </header>
            <ol className="md-bubbles">
              {current.list.length ? (
                current.list.map((m) => (
                  <li key={m.id} className={m.sender_id === user.id ? 'mine' : ''}>
                    <p>{m.body}</p>
                    <small>
                      {m.sender_id === user.id ? '' : `${m.sender_name} · `}
                      {when(m.created_at)}
                    </small>
                  </li>
                ))
              ) : (
                <li className="md-bubbles-empty">No messages about this booking yet.</li>
              )}
              <li ref={end} aria-hidden="true" className="md-bubbles-end" />
            </ol>
            {current.b.chat_open ? (
              <form className="md-compose" onSubmit={submit}>
                <div className="md-quick" aria-label="Quick replies">
                  {replies.map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={(e) => setDraft(e.currentTarget.textContent)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                {failed && (
                  <p role="alert" className="md-compose-error">
                    {failed}
                  </p>
                )}
                <div className="md-compose-row">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message…"
                    aria-label="Your message"
                    maxLength={2000}
                  />
                  <button type="submit" disabled={busy || !draft.trim()} aria-label="Send message">
                    <PaperPlaneRightIcon size={18} weight="fill" />
                  </button>
                </div>
              </form>
            ) : (
              <p className="md-compose-closed">Chat closed 24 hours after the repair</p>
            )}
          </>
        ) : (
          <div className="md-inbox-none">
            <ChatCircleIcon size={36} />
            <p>Select a conversation</p>
          </div>
        )}
      </section>
    </div>
  );
}

export function WeekView({ bookings, details }) {
  const [offset, setOffset] = useState(0);
  const now = new Date();
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const key = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Helsinki' });
  const live = bookings.filter((b) => !['cancelled', 'declined', 'no_show'].includes(b.state));
  return (
    <div className="dx-week">
      <div className="dx-week-head">
        <button className="dash-text-button" onClick={() => setOffset(offset - 1)}>
          ← Previous
        </button>
        <strong>
          {`${days[0].toLocaleDateString(loc(), { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(loc(), { day: 'numeric', month: 'short' })}`}
        </strong>
        <button className="dash-text-button" onClick={() => setOffset(offset + 1)}>
          Next →
        </button>
      </div>
      <div className="dx-week-grid">
        {days.map((d) => {
          const items = live
            .filter((b) => key(new Date(b.starts_at)) === key(d))
            .sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1));
          return (
            <section key={key(d)} className={key(d) === key(now) ? 'today' : ''}>
              <h4>{d.toLocaleDateString(loc(), { weekday: 'short', day: 'numeric' })}</h4>
              {items.length ? (
                items.map((b) => (
                  <button key={b.id} className={`dx-slot ${b.state}`} onClick={() => details(b)}>
                    <strong>{clock(b.starts_at)}</strong>
                    <span>{b.service}</span>
                    <small>{b.driver_name}</small>
                  </button>
                ))
              ) : (
                <small className="dx-free">No bookings</small>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function MonthView({ bookings, details }) {
  const [offset, setOffset] = useState(0),
    [pick, setPick] = useState('');
  const key = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Helsinki' });
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const live = bookings.filter((b) => !['cancelled', 'declined', 'no_show'].includes(b.state));
  const byDay = new Map();
  for (const b of live) {
    const k = key(new Date(b.starts_at));
    byDay.set(k, [...(byDay.get(k) || []), b]);
  }
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from(
      { length: count },
      (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1, 12),
    ),
  ];
  const chosen = [...(byDay.get(pick) || [])].sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1));
  return (
    <div className="dx-week">
      <div className="dx-week-head">
        <button className="dash-text-button" onClick={() => setOffset(offset - 1)}>
          ← Previous
        </button>
        <strong>{first.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })}</strong>
        <button className="dash-text-button" onClick={() => setOffset(offset + 1)}>
          Next →
        </button>
      </div>
      <div className="dx-month">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {cells.map((d, i) =>
          d ? (
            <button
              key={key(d)}
              className={`${key(d) === key(now) ? 'today' : ''} ${byDay.get(key(d)) ? 'busy' : ''}`}
              aria-pressed={pick === key(d)}
              onClick={() => setPick(key(d))}
            >
              <span>{d.getDate()}</span>
              {byDay.get(key(d)) && <small>{byDay.get(key(d)).length}</small>}
            </button>
          ) : (
            <span key={`x${i}`} />
          ),
        )}
      </div>
      {pick && (
        <div className="dx-month-day">
          <h4>
            {new Date(`${pick}T12:00:00`).toLocaleDateString(loc(), {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </h4>
          {chosen.length ? (
            chosen.map((b) => (
              <button key={b.id} className={`dx-slot ${b.state}`} onClick={() => details(b)}>
                <strong>{clock(b.starts_at)}</strong>
                <span>{b.service}</span>
                <small>{b.driver_name}</small>
              </button>
            ))
          ) : (
            <small className="dx-free">No bookings</small>
          )}
        </div>
      )}
    </div>
  );
}

export function SetupChecklist({ user, data, navigate }) {
  const g = data['garage/profile'];
  const items =
    user.role === 'garage'
      ? [
          ['Publish your garage profile', !!g?.published, 'profile'],
          [
            'Add your services and prices',
            !!g?.menu?.some((s) => s.price_min_cents != null),
            'services',
          ],
          ['Set your hourly rate', !!g?.hourly_rate, 'profile'],
          ['Add a phone number for customers', !!g?.phone, 'profile'],
        ]
      : [
          ['Add your car', data.vehicles.length > 0, 'vehicles'],
          ['Add your phone number', !!user.phone, 'account'],
          ['Add your address', !!user.address, 'account'],
        ];
  const done = items.filter(([, ok]) => ok).length;
  if (done === items.length) return null;
  return (
    <article className="dash-tile dx-setup">
      <div className="dx-setup-head">
        <h2>Complete your setup</h2>
        <small>{`${done} of ${items.length} done`}</small>
      </div>
      <div className="fd-bar" aria-hidden="true">
        <span style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul>
        {items.map(([label, ok, target]) => (
          <li key={label} className={ok ? 'ok' : ''}>
            {ok ? (
              <span>{`✓ ${label}`}</span>
            ) : (
              <button className="dash-text-button" onClick={() => navigate(target)}>
                {label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </article>
  );
}
