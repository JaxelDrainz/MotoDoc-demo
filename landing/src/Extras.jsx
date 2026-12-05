import { Loading } from './Feedback.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowSquareOutIcon,
  CaretDownIcon,
  CaretUpIcon,
  CarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  CrownIcon,
  InfoIcon,
  LightningIcon,
  ShieldCheckIcon,
  SparkleIcon,
  ThumbsUpIcon,
  WarningCircleIcon,
  WarningIcon,
  WrenchIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Status } from './DashParts.jsx';
import { toast } from './Toasts.jsx';
import { FREE_LIMITS, PLAN_FEATURES, PRIORITY } from './extras.js';
import './extras-panels.css';

import { loc } from './locale.js';
const euro = (value) =>
  new Intl.NumberFormat(loc(), {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: value % 1 ? 2 : 0,
  }).format(value);
const dayText = (date) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString(loc(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
const daysUntil = (date) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.now()) / 86400000);

function useLoad(path) {
  const [data, setData] = useState(null);
  const load = useCallback(
    () =>
      api(path)
        .then(setData)
        .catch((e) => toast(e.message, 'error')),
    [path],
  );
  useEffect(() => {
    load();
  }, [load]);
  return [data, load];
}

export function PlanPanel({ open }) {
  const [info, load] = useLoad('/subscription');
  const [yearly, setYearly] = useState(false);
  if (!info) return <Loading label="Loading your plan…" />;
  const features = PLAN_FEATURES[info.role];
  const month = info.price_month;
  const year = Math.round(month * 10 * 100) / 100;
  const change = (plan) =>
    open({
      silent: true,
      title: plan === 'pro' ? 'Switch to Pro?' : 'Switch to the Free plan?',
      note:
        plan === 'pro'
          ? info.launch_bonus
            ? 'Pro is free during our launch. You won’t be charged.'
            : ''
          : info.role === 'driver'
            ? `The Free plan covers up to ${FREE_LIMITS.vehicles} cars and ${FREE_LIMITS.bookings} bookings a month.`
            : `The Free plan is meant for up to ${FREE_LIMITS.customers} customers.`,
      submit: plan === 'pro' ? 'Switch to Pro' : 'Switch to Free',
      save: async () => {
        await api('/subscription', {
          method: 'PUT',
          body: { plan, period: yearly ? 'yearly' : 'monthly' },
        });
        toast(plan === 'pro' ? 'Welcome to MotoDoc Pro!' : 'Switched to Free plan.');
        await load();
      },
    });
  const usage =
    info.role === 'driver'
      ? [
          `${info.usage.vehicles} of ${FREE_LIMITS.vehicles} cars`,
          `${info.usage.bookings} of ${FREE_LIMITS.bookings} bookings this month`,
        ]
      : [`${info.usage.customers} of ${FREE_LIMITS.customers} customers`];
  return (
    <div className="md-plan">
      <header className="md-plan-head">
        <span className="md-plan-badge">
          <SparkleIcon size={16} /> Platform subscription
        </span>
        <h1>Choose your plan</h1>
        <p>
          {info.role === 'driver'
            ? 'Get more out of MotoDoc with premium driver features.'
            : 'Unlock advanced tools to grow your garage business.'}
        </p>
        <div className="md-plan-toggle" role="group" aria-label="Billing period">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
            Monthly
          </button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
            Yearly <span>Save 17%</span>
          </button>
        </div>
      </header>
      {info.launch_bonus && (
        <p className="md-plan-bonus">
          <CrownIcon size={18} />
          <span>
            <strong>Launch bonus:</strong> everyone gets Pro for free while MotoDoc is new.
          </span>
        </p>
      )}
      <div className="md-plan-grid">
        {['free', 'pro'].map((key) => {
          const current = info.plan === key;
          const pro = key === 'pro';
          return (
            <article className={`md-plan-card${pro ? ' is-pro' : ''}`} key={key}>
              {pro && <span className="md-plan-rec">Recommended</span>}
              <div className="md-plan-name">
                <span className="md-plan-icon">
                  {pro ? <CrownIcon size={20} /> : <LightningIcon size={20} />}
                </span>
                <div>
                  <h3>{pro ? 'Pro' : 'Free'}</h3>
                  {current && <small>Current plan</small>}
                </div>
              </div>
              <p className="md-plan-price">
                {key === 'free' ? (
                  <strong>{euro(0)}</strong>
                ) : info.launch_bonus ? (
                  <>
                    <strong>{euro(0)}</strong> <span>during launch</span>
                  </>
                ) : (
                  <>
                    <strong>{euro(yearly ? year : month)}</strong>{' '}
                    <span>{yearly ? '/ year' : '/ month'}</span>
                  </>
                )}
              </p>
              {pro && info.launch_bonus && (
                <small className="md-plan-then">
                  <span>Then</span> <span>{euro(yearly ? year : month)}</span>{' '}
                  <span>{yearly ? '/ year' : '/ month'}</span>
                </small>
              )}
              <ul className="md-plan-list">
                {features[key].map((f) => (
                  <li key={f}>
                    <CheckIcon size={16} weight="bold" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {current ? (
                <button type="button" className="md-ghost md-plan-btn" disabled>
                  Current plan
                </button>
              ) : info.can_change ? (
                <button
                  type="button"
                  className={`${pro ? 'md-primary' : 'md-ghost'} md-plan-btn`}
                  onClick={() => change(key)}
                >
                  {pro ? 'Upgrade to Pro' : 'Switch to Free'}
                </button>
              ) : (
                <small className="md-plan-then">Only the garage owner can change the plan.</small>
              )}
            </article>
          );
        })}
      </div>
      {info.plan === 'free' && (
        <p className="md-plan-foot">{`You’re using ${usage.join(' and ')}.`}</p>
      )}
      {!info.launch_bonus && (
        <p className="md-plan-foot">
          Pro can’t be bought online yet because payments aren’t connected. It will be available
          soon.
        </p>
      )}
    </div>
  );
}

const PRIORITY_ICON = {
  overdue: WarningCircleIcon,
  due_soon: ClockIcon,
  upcoming: InfoIcon,
  on_track: CheckCircleIcon,
};

// Service recommendations, laid out like the reference app: pick a car, see a count per
// priority, then one card per service that opens to show the details.
export function RecommendationsPanel({ navigate }) {
  const [cars] = useLoad('/recommendations');
  const [pick, setPick] = useState('');
  const [openIds, setOpenIds] = useState([]);
  const head = (
    <header className="md-page-head">
      <div>
        <h1>Service recommendations</h1>
        <p>What each of your cars needs next, based on its mileage, history and the season.</p>
      </div>
    </header>
  );
  if (!cars)
    return (
      <div className="md-recs">
        {head}
        <Loading label="Working out what your cars need…" />
      </div>
    );
  if (!cars.length)
    return (
      <div className="md-recs">
        {head}
        <div className="dash-empty">
          <p>Add your car to see what it needs and when.</p>
          <button className="button button-small" onClick={() => navigate('vehicles')}>
            Add your car
          </button>
        </div>
      </div>
    );
  const car = cars.find((c) => c.vehicle.id === pick) || cars[0];
  const order = PRIORITY.map(([k]) => k);
  const items = [...car.items].sort(
    (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority),
  );
  const toggle = (id) =>
    setOpenIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  return (
    <div className="md-recs">
      {head}
      <section className="md-card md-recs-pick">
        <label className="md-field-label" htmlFor="md-recs-car">
          Select vehicle
        </label>
        <select
          id="md-recs-car"
          className="md-select md-recs-select"
          value={car.vehicle.id}
          onChange={(e) => {
            setPick(e.target.value);
            setOpenIds([]);
          }}
        >
          {cars.map((c) => (
            <option key={c.vehicle.id} value={c.vehicle.id}>
              {`${c.vehicle.make} ${c.vehicle.model} — ${c.vehicle.registration}`}
            </option>
          ))}
        </select>
        <p className="md-muted">
          {car.vehicle.mileage ? (
            <span>{`${car.vehicle.mileage.toLocaleString(loc())} km`}</span>
          ) : (
            <span>Mileage unknown</span>
          )}
          <span> • </span>
          <span>
            Based on your car’s mileage, condition, service history and the season. Estimates are
            typical Finnish prices; your garage confirms the final price.
          </span>
        </p>
      </section>
      <div className="md-recs-stats">
        {PRIORITY.map(([key, label]) => {
          const Icon = PRIORITY_ICON[key];
          return (
            <div key={key} className={`md-recs-stat is-${key}`}>
              <span>
                <Icon size={15} /> {label}
              </span>
              <strong>{car.items.filter((i) => i.priority === key).length}</strong>
            </div>
          );
        })}
      </div>
      <ul className="md-recs-list">
        {items.map((i) => {
          const Icon = PRIORITY_ICON[i.priority] || CheckCircleIcon;
          const label = PRIORITY.find(([k]) => k === i.priority)?.[1];
          const shown = openIds.includes(i.id);
          return (
            <li key={i.id} className="md-card md-recs-item">
              <button
                type="button"
                className="md-recs-row"
                aria-expanded={shown}
                onClick={() => toggle(i.id)}
              >
                <span className={`md-recs-icon is-${i.priority}`}>
                  <Icon size={20} />
                </span>
                <span className="md-recs-text">
                  <span className="md-recs-title">
                    <strong>{i.title}</strong>
                    <span className={`md-recs-pill is-${i.priority}`}>{label}</span>
                  </span>
                  <small>
                    <span>{i.interval}</span>
                    <span> • </span>
                    <span>Next:</span> <span>{i.next_due}</span>
                  </small>
                </span>
                <span className="md-recs-cost">
                  <strong>{`${euro(i.estimate[0])}–${euro(i.estimate[1])}`}</strong>
                  {shown ? <CaretUpIcon size={16} /> : <CaretDownIcon size={16} />}
                </span>
              </button>
              {shown && (
                <div className="md-recs-detail">
                  <dl>
                    <dt>Last done</dt>
                    <dd>
                      {i.last_done
                        ? `${dayText(i.last_done.date)} · ${i.last_done.mileage.toLocaleString(loc())} km`
                        : 'Not on record'}
                    </dd>
                    <dt>Why it matters</dt>
                    <dd>{i.why}</dd>
                    <dt>Tip</dt>
                    <dd>{i.tip}</dd>
                  </dl>
                  <button className="md-primary" onClick={() => navigate('garages')}>
                    <WrenchIcon size={16} /> Book this service
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const INSPECTION_CHAINS = [
  ['A-Katsastus', 'Finland’s largest inspection chain. Book online.', 'https://www.a-katsastus.fi'],
  [
    'K1 Katsastajat',
    'Fast, affordable inspections across Finland.',
    'https://www.k1katsastajat.fi',
  ],
];

// Inspections (katsastus), laid out like the reference app: a note, four counts, the
// inspection chains to book with, each car's due date, and the next one due on the side.
export function InspectionsPanel({ open }) {
  const [cars] = useLoad('/recommendations');
  const head = (
    <header className="md-page-head">
      <div>
        <h1>Inspections (Katsastus)</h1>
        <p>Katsastus dates and reminders for your cars.</p>
      </div>
    </header>
  );
  if (!cars)
    return (
      <div className="md-insp">
        {head}
        <Loading label="Loading…" />
      </div>
    );
  const remind = (c) =>
    open({
      silent: true,
      title: `Inspection reminder · ${c.vehicle.registration}`,
      note: 'Check your car’s inspection period on Traficom’s website or the registration certificate.',
      values: { due_date: c.mot_due || '' },
      fields: [{ name: 'due_date', label: 'Inspection due by', type: 'date', required: true }],
      submit: 'Set reminder',
      save: async (d) => {
        await api('/reminders', {
          method: 'POST',
          body: { title: `Katsastus · ${c.vehicle.registration}`, due_date: d.due_date },
        });
        toast('Reminder set. We’ll remind you a week before.');
      },
    });
  const rows = cars.map((c) => ({ ...c, days: c.mot_due ? daysUntil(c.mot_due) : null }));
  const kind = (d) => (d == null ? 'unset' : d < 0 ? 'overdue' : d <= 30 ? 'soon' : 'ok');
  const next = rows.filter((r) => r.days != null).sort((a, b) => a.days - b.days)[0];
  const stats = [
    ['Cars tracked', rows.length, CarIcon],
    ['On track', rows.filter((r) => kind(r.days) === 'ok').length, CheckCircleIcon],
    ['Due soon', rows.filter((r) => kind(r.days) === 'soon').length, ClockIcon],
    ['Overdue', rows.filter((r) => kind(r.days) === 'overdue').length, XCircleIcon],
  ];
  return (
    <div className="md-insp">
      {head}
      <p className="md-insp-note">
        <WarningIcon size={18} />
        <span>
          <strong>Manual reminder</strong>
          <span> — </span>
          <span>Automatic sync with Traficom is still in development.</span>
        </span>
      </p>
      <div className="md-insp-stats">
        {stats.map(([label, value, Icon]) => (
          <div key={label} className="md-card md-insp-stat">
            <span>
              <Icon size={20} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="md-insp-grid">
        <div className="md-insp-main">
          <section className="md-card">
            <div className="md-card-head">
              <h2>Your cars</h2>
            </div>
            {rows.length ? (
              <ul className="md-insp-cars">
                {rows.map((c) => (
                  <li key={c.vehicle.id}>
                    <span className="md-insp-icon">
                      <CarIcon size={20} />
                    </span>
                    <div>
                      <strong>{`${c.vehicle.make} ${c.vehicle.model}`}</strong>
                      <small>
                        <span>{c.vehicle.registration}</span>
                        <span> · </span>
                        <span>
                          {!c.mot_due ? (
                            'No inspection date yet'
                          ) : c.days < 0 ? (
                            <>
                              <span>Overdue since</span> <span>{dayText(c.mot_due)}</span>
                            </>
                          ) : (
                            <>
                              <span>Due by</span> <span>{dayText(c.mot_due)}</span>
                              <span> · </span>
                              <span>{`in ${c.days} days`}</span>
                            </>
                          )}
                        </span>
                      </small>
                    </div>
                    {c.days != null && (
                      <Status>
                        {c.days < 0 ? 'overdue' : c.days <= 30 ? 'due soon' : 'on track'}
                      </Status>
                    )}
                    <button className="md-ghost md-small" onClick={() => remind(c)}>
                      Set a reminder
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="md-muted md-pad">Add your car to track its inspection.</p>
            )}
          </section>
          <section>
            <h2 className="md-insp-h2">Book an inspection</h2>
            <ul className="md-insp-chains">
              {INSPECTION_CHAINS.map(([name, text, url]) => (
                <li key={name} className="md-card">
                  <span className="md-insp-icon is-grey">
                    <CarIcon size={20} />
                  </span>
                  <div>
                    <strong>{name}</strong>
                    <small>{text}</small>
                  </div>
                  <a
                    className="md-ghost md-small"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Book <ArrowSquareOutIcon size={14} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="md-card md-insp-next">
          <div className="md-card-head">
            <h2>Next due</h2>
          </div>
          <div className="md-insp-nextbody">
            <span className="md-insp-icon is-grey">
              <CarIcon size={20} />
            </span>
            {next ? (
              <div>
                <strong>{`${next.vehicle.make} ${next.vehicle.model}`}</strong>
                <small>
                  <span>{next.vehicle.registration}</span>
                  <span> · </span>
                  <span>{dayText(next.mot_due)}</span>
                </small>
              </div>
            ) : (
              <div>
                <strong>Your vehicle</strong>
                <small>Status: not set</small>
              </div>
            )}
          </div>
          {next && (
            <button className="md-primary md-insp-remind" onClick={() => remind(next)}>
              Set reminder
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

export function PayLaterCard({ invoices }) {
  const unpaid = (invoices || []).filter((i) => i.state === 'unpaid' || i.state === 'overdue');
  const [config] = useLoad('/payments/config');
  return (
    <article className="dash-tile ex-paylater">
      <ClockIcon size={24} />
      <div>
        <h3>Pay later</h3>
        <p>
          {config?.online
            ? 'Split a repair bill or pay it in 30 days with Klarna. Open an invoice, choose Pay now and pick Klarna at checkout.'
            : 'Split a repair bill or pay it in 30 days with Klarna, right from your invoice. Pay later arrives when online payments are connected. Until then, pay by bank transfer with the reference number on the invoice.'}
        </p>
        {unpaid.length > 0 && (
          <p className="dash-help">
            {`${unpaid.length} ${unpaid.length === 1 ? 'invoice' : 'invoices'} ready to pay: ${euro(
              unpaid.reduce((s, i) => s + i.totals.total, 0) / 100,
            )}`}
          </p>
        )}
      </div>
    </article>
  );
}

export function ReferPanel({ user }) {
  const [info, load] = useLoad('/referrals');
  const [form, setForm] = useState({ email: '', kind: 'driver' });
  const [busy, setBusy] = useState(false);
  if (!info) return <Loading label="Loading…" />;
  const link = (kind) => `${location.origin}/join?ref=${info.code}&as=${kind}`;
  const copy = async (kind) => {
    try {
      await navigator.clipboard.writeText(link(kind));
      toast('Link copied');
    } catch {
      window.prompt('Copy this link', link(kind));
    }
  };
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/referrals', { method: 'POST', body: form });
      toast(
        r.already
          ? 'They’re already on MotoDoc, so we marked them as joined.'
          : 'Invite saved. Send them your link so they can join.',
      );
      setForm({ ...form, email: '' });
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const resend = async (r) => {
    try {
      await api(`/referrals/${r.id}/resend`, { method: 'POST', body: {} });
      await copy(r.kind);
      await load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const joined = info.invites.filter((i) => i.joined_at).length;
  return (
    <>
      <p className="dash-help">
        {user.role === 'garage'
          ? 'Invite other garages and drivers who aren’t on MotoDoc yet. MotoDoc doesn’t email invites yet, so share your link with them.'
          : 'Invite friends and garages you trust. MotoDoc doesn’t email invites yet, so share your link with them.'}
      </p>
      <article className="dash-tile ex-links">
        <h3>Your personal links</h3>
        {['driver', 'garage'].map((kind) => (
          <div className="ex-link" key={kind}>
            <span>{kind === 'driver' ? 'For drivers' : 'For garages'}</span>
            <code>{link(kind)}</code>
            <button className="dash-text-button" onClick={() => copy(kind)}>
              <CopyIcon size={15} /> Copy
            </button>
          </div>
        ))}
      </article>
      <form className="dash-tile ex-invite" onSubmit={send}>
        <h3>Who are you inviting?</h3>
        <div className="mk-tabs" role="radiogroup">
          {[
            ['driver', user.role === 'garage' ? 'A driver or customer' : 'A driver'],
            ['garage', 'Another garage'],
          ].map(([kind, label]) => (
            <button
              type="button"
              key={kind}
              role="radio"
              aria-checked={form.kind === kind}
              className={form.kind === kind ? 'active' : ''}
              onClick={() => setForm({ ...form, kind })}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="dash-field">
          Email
          <input
            type="email"
            required
            maxLength={254}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <button className="button button-small" disabled={busy}>
          Save invite
        </button>
      </form>
      <div className="dash-section-heading">
        <h2>Your invites</h2>
      </div>
      <p className="dash-help">{`${joined} of ${info.invites.length} joined`}</p>
      {info.invites.length ? (
        <div className="dash-list">
          {info.invites.map((r) => (
            <article className="dash-row" key={r.id}>
              <div className="dash-row-body">
                <div className="dash-row-title">
                  <h3>{r.email}</h3>
                  <span className="mem-pill">{r.kind === 'garage' ? 'Garage' : 'Driver'}</span>
                  {r.joined_at ? (
                    <span className="ex-joined">
                      <ShieldCheckIcon size={14} /> Joined
                    </span>
                  ) : (
                    <Status>invited</Status>
                  )}
                </div>
                <p>{`Invited ${dayText(r.created_at.slice(0, 10))}`}</p>
              </div>
              {!r.joined_at && (
                <div className="ex-buttons">
                  <button className="dash-text-button" onClick={() => resend(r)}>
                    Resend
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="dash-help">No invites yet.</p>
      )}
    </>
  );
}
