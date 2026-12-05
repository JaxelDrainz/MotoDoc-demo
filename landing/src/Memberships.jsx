import { Loading } from './Feedback.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  CarIcon,
  CheckIcon,
  CrownIcon,
  GiftIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  PercentIcon,
  SparkleIcon,
  TrendUpIcon,
  UsersIcon,
  ThumbsUpIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Status } from './DashParts.jsx';
import { toast } from './Toasts.jsx';
import { BASIC_BENEFITS, FULL_EXTRAS, REFUND_REASONS, UPDATE_AUDIENCES } from './membership.js';
import './memberships.css';

import { loc } from './locale.js';
const euro = (cents) =>
  new Intl.NumberFormat(loc(), {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
const longDate = (iso) =>
  new Date(iso).toLocaleDateString(loc(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Helsinki',
  });
const monthYear = (iso) =>
  new Date(iso).toLocaleDateString(loc(), {
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Helsinki',
  });
const lines = (text) => (text || '').split('\n').filter(Boolean);
const carName = (v) => `${v.make} ${v.model} · ${v.registration}`;
const NO_PAYMENTS =
  'Online payments aren’t connected yet, so no money is taken now. The garage arranges payment with you.';

function Benefits({ items, extra }) {
  return (
    <ul className="mem-benefits">
      {items.map((b) => (
        <li key={b}>
          <CheckIcon size={15} weight="bold" />
          <span>{b}</span>
        </li>
      ))}
      {extra?.map((b) => (
        <li key={b} className="mem-perk">
          <GiftIcon size={15} />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

function stateNote(m) {
  if (m.state === 'refunded')
    return (
      <>
        <span>Refund requested</span>: <span>{euro(m.refund_cents)}</span>
      </>
    );
  if (m.state === 'ended')
    return (
      <>
        <span>Ended</span> <span>{longDate(m.ended_at || m.renews_at)}</span>
      </>
    );
  if (m.garage_stopped)
    return (
      <>
        <span>{m.garage_name}</span> <span>stopped offering memberships.</span>{' '}
        <span>Your benefits stay until</span> <span>{longDate(m.renews_at)}</span>
      </>
    );
  if (m.state === 'ends')
    return (
      <>
        <span>Cancelled, won’t renew. Your benefits stay until</span>{' '}
        <span>{longDate(m.renews_at)}</span>
      </>
    );
  return (
    <>
      <span>Renews</span> <span>{longDate(m.renews_at)}</span>
    </>
  );
}

function garageNote(m) {
  if (m.state === 'refunded')
    return (
      <>
        <span>Asked for a refund of</span> <span>{euro(m.refund_cents)}</span>
      </>
    );
  if (m.state === 'ended')
    return (
      <>
        <span>Ended</span> <span>{longDate(m.ended_at || m.renews_at)}</span>
      </>
    );
  if (m.state === 'ends')
    return (
      <>
        <span>Ends</span> <span>{longDate(m.renews_at)}</span>
        {', '}
        <span>won’t renew</span>
      </>
    );
  return (
    <>
      <span>Renews</span> <span>{longDate(m.renews_at)}</span>
    </>
  );
}

export function DriverMemberships({ data, open, navigate, reload }) {
  const live = data.memberships.filter((m) => m.status === 'active');
  const past = data.memberships.filter((m) => m.status !== 'active');
  const [pick, setPick] = useState(live[0]?.id);
  const [monthly, setMonthly] = useState(false);
  const current = live.find((m) => m.id === pick) || live[0];
  const shown = (cents) =>
    monthly ? `${euro(Math.round(cents / 12))} / month` : `${euro(cents)} / year`;

  const garages = [];
  for (const p of data.plans) {
    let g = garages.find((x) => x.id === p.garage_id);
    if (!g)
      garages.push(
        (g = {
          id: p.garage_id,
          name: p.garage_name,
          city: p.garage_city,
          rate: p.hourly_rate_cents,
          member: p.member_rate_cents,
          plans: [],
        }),
      );
    g.plans.push(p);
  }
  const coveredAt = (garageId) =>
    new Set(
      live.filter((m) => m.garage_id === garageId).flatMap((m) => m.vehicles.map((v) => v.id)),
    );

  const join = (plan, garage) => {
    const covered = coveredAt(garage.id);
    const cars = data.vehicles.filter((v) => !covered.has(v.id));
    if (!data.vehicles.length) return toast('Add a car first to join a membership.', 'error');
    if (!cars.length) return toast('All your cars are already covered here.', 'error');
    open({
      silent: true,
      title: `Join ${plan.kind === 'basic' ? 'Basic' : plan.name}`,
      note: `${euro(plan.price_cents)} a year for each car. ${NO_PAYMENTS}`,
      values: { vehicle_ids: cars.length === 1 ? [cars[0].id] : [], billing: 'yearly' },
      fields: [
        {
          name: 'vehicle_ids',
          label: 'Which cars should it cover?',
          type: 'checkboxes',
          options: cars.map((v) => ({ value: v.id, label: carName(v) })),
        },
        {
          name: 'billing',
          label: 'How would you like to pay?',
          required: true,
          options: [
            { value: 'yearly', label: 'Once a year' },
            { value: 'instalments', label: 'In 3 instalments' },
          ],
        },
      ],
      submit: 'Join',
      save: async (d) => {
        if (!d.vehicle_ids.length) throw new Error('Choose at least one car to cover.');
        const r = await api('/memberships', {
          method: 'POST',
          body: { plan_id: plan.id, vehicle_ids: d.vehicle_ids, billing: d.billing },
        });
        toast(`You joined ${plan.kind === 'basic' ? 'Basic' : r.plan_name} · ${r.garage_name}`);
      },
    });
  };
  const cancel = (m) =>
    open({
      silent: true,
      title: 'Cancel your membership?',
      cancel: 'Keep my membership',
      note: `You keep your benefits until ${longDate(m.renews_at)}. After that you won’t be charged again.`,
      submit: 'Cancel membership',
      save: async () => {
        await api(`/memberships/${m.id}/cancel`, { method: 'POST', body: {} });
        toast('Membership cancelled');
      },
    });
  const keep = async (m) => {
    try {
      await api(`/memberships/${m.id}/resume`, { method: 'POST', body: {} });
      toast('Your membership continues');
      await reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const refund = (m) =>
    open({
      silent: true,
      title: 'Request a refund',
      note: `Your membership at ${m.garage_name} ends now and ${euro(m.price_cents)} is marked for refund. ${NO_PAYMENTS.replace('arranges payment', 'settles the refund')}`,
      fields: [
        {
          name: 'reason',
          label: 'Why are you asking for a refund?',
          required: true,
          options: REFUND_REASONS.map(([value, label]) => ({ value, label })),
        },
      ],
      submit: 'Request refund',
      save: async (d) => {
        const r = await api(`/memberships/${m.id}/refund`, { method: 'POST', body: d });
        toast(`Refund requested — ${euro(r.refund_cents)}`);
      },
    });

  return (
    <>
      {current ? (
        <>
          {live.length > 1 && (
            <div className="mem-chips md-scroll-x" role="tablist" aria-label="Your memberships">
              {live.map((m) => (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={m.id === current.id}
                  className={m.id === current.id ? 'active' : ''}
                  onClick={() => setPick(m.id)}
                >
                  {m.garage_name} · {m.plan_kind === 'basic' ? 'Basic' : 'Full'}
                </button>
              ))}
            </div>
          )}
          <article className="dash-tile mem-current">
            <div className="mem-current-head">
              <CrownIcon size={26} />
              <div>
                <span className="eyebrow">Your membership</span>
                <h2>{current.garage_name}</h2>
                <p>{current.plan_kind === 'basic' ? 'Basic' : current.plan_name}</p>
              </div>
              <Status>{current.state}</Status>
            </div>
            <p className={current.state === 'active' ? 'dash-help' : 'mem-note'}>
              {stateNote(current)}
            </p>
            <p className="mem-cars">
              <CarIcon size={17} />
              <span>Covers</span>{' '}
              <span>{current.vehicles.map(carName).join(', ') || 'no cars'}</span>
            </p>
            <Benefits
              items={
                current.plan_kind === 'basic' ? BASIC_BENEFITS : [...BASIC_BENEFITS, ...FULL_EXTRAS]
              }
              extra={current.plan_kind === 'basic' ? [] : lines(current.benefits)}
            />
            <p className="mem-price">
              <span>
                <span>
                  {current.billing === 'instalments'
                    ? `3 × ${euro(Math.round(current.price_cents / 3))}`
                    : euro(current.price_cents)}
                </span>{' '}
                <span>a year</span>
              </span>
              <small>
                <span>Member since</span> <span>{monthYear(current.member_since)}</span>
              </small>
            </p>
            <div className="mem-buttons">
              {current.state === 'ends' && !current.garage_stopped && current.offering && (
                <button className="button button-small" onClick={() => keep(current)}>
                  Keep my membership
                </button>
              )}
              {current.auto_renew && (
                <button className="dash-text-button" onClick={() => cancel(current)}>
                  Cancel membership
                </button>
              )}
              <button className="dash-text-button muted" onClick={() => refund(current)}>
                Request a refund
              </button>
            </div>
          </article>
        </>
      ) : (
        <article className="dash-tile mem-hero">
          <CrownIcon size={28} />
          <span className="eyebrow">Garage membership</span>
          <h2>Your own mechanic, one tap away</h2>
          <p>
            Join a garage you trust. Chat with your mechanic directly, pay member prices and get
            seen first.
          </p>
          <ul className="mem-benefits">
            {[
              'Direct chat with your mechanic',
              'Member prices on labour and services',
              'Priority booking when you need it',
              'Seasonal checks and reminders',
            ].map((b) => (
              <li key={b}>
                <CheckIcon size={15} weight="bold" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </article>
      )}

      <div className="dash-section-heading">
        <h2>Choose your garage</h2>
        <div className="mem-toggle" role="group" aria-label="Show prices">
          <button aria-pressed={!monthly} onClick={() => setMonthly(false)}>
            Yearly
          </button>
          <button aria-pressed={monthly} onClick={() => setMonthly(true)}>
            Monthly
          </button>
        </div>
      </div>
      <p className="dash-help">
        {monthly
          ? 'Billed once a year only. Monthly shows the cost per month.'
          : 'Each plan is priced per car and billed once a year, or in 3 instalments. You can cancel any time.'}
      </p>
      {garages.length ? (
        garages.map((g) => (
          <section className="mem-garage" key={g.id}>
            <header>
              <h3>{g.name}</h3>
              <p>
                {g.city}
                {g.rate ? ` · Standard ${euro(g.rate)}/h` : ''}
                {g.member ? ` · Member ${euro(g.member)}/h` : ''}
              </p>
            </header>
            <div className="mem-plans">
              {g.plans.map((p) => {
                const basic = p.kind === 'basic';
                const mine = live.some((m) => m.plan_id === p.id);
                return (
                  <article className={`mem-plan${basic ? '' : ' featured'}`} key={p.id}>
                    <span className="eyebrow">
                      {basic ? 'Garage essentials' : 'Garage membership'}
                    </span>
                    {!basic && (
                      <span className="mem-recommended">
                        <ThumbsUpIcon size={14} /> Recommended
                      </span>
                    )}
                    <h4>{basic ? 'Basic' : p.name}</h4>
                    <p className="mem-plan-sub">
                      {basic
                        ? 'Set by MotoDoc, the same at every garage'
                        : g.member && g.rate
                          ? `Member rate ${euro(g.member)}/h instead of ${euro(g.rate)}/h`
                          : 'Full membership'}
                    </p>
                    <strong className="mem-plan-price">{shown(p.price_cents)}</strong>
                    <small>per car</small>
                    <Benefits
                      items={basic ? BASIC_BENEFITS : [...BASIC_BENEFITS, ...FULL_EXTRAS]}
                      extra={basic ? [] : lines(p.benefits)}
                    />
                    <button
                      className={basic ? 'dash-secondary' : 'button button-small'}
                      onClick={() => join(p, g)}
                    >
                      {mine ? 'Add another car' : basic ? 'Join Basic' : `Join ${g.name}`}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="dash-empty">
          <p>No garages offer memberships near you yet.</p>
          <button className="button button-small" onClick={() => navigate('garages')}>
            Find a garage <ArrowRightIcon size={16} />
          </button>
        </div>
      )}
      {past.length > 0 && (
        <>
          <div className="dash-section-heading">
            <h2>Past memberships</h2>
          </div>
          <div className="dash-list">
            {past.map((m) => (
              <article className="dash-row" key={m.id}>
                <div className="dash-row-body">
                  <div className="dash-row-title">
                    <h3>{m.garage_name}</h3>
                    <Status>{m.state}</Status>
                  </div>
                  <p>{m.plan_kind === 'basic' ? 'Basic' : m.plan_name}</p>
                  <p>{stateNote(m)}</p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function GarageMemberships({ data, open, user }) {
  const [info, setInfo] = useState(null);
  const load = useCallback(
    () =>
      api('/garage/membership')
        .then(setInfo)
        .catch(() => {}),
    [],
  );
  useEffect(() => {
    load();
  }, [load, data.memberships]);
  if (!info) return <Loading label="Loading your membership…" />;
  if (!info.launched_at)
    return (
      <div className="md-memg">
        <header className="md-page-head">
          <div>
            <h1>Memberships</h1>
            <p>Good things from a garage you know.</p>
          </div>
        </header>
        <article className="dash-tile dash-launch">
          <GiftIcon size={28} />
          <div>
            <h2>Turn your regulars into members.</h2>
            <p>Lock in customers for a year. Get paid for loyalty you already earn.</p>
          </div>
          {user.garageRole === 'owner' ? (
            <a className="button button-small" href="/onboarding/membership">
              Set up your membership <ArrowRightIcon size={16} />
            </a>
          ) : (
            <p className="dash-help">Ask the garage owner to set up your membership.</p>
          )}
        </article>
      </div>
    );

  const owner = user.garageRole === 'owner';
  const members = data.memberships;
  const live = members.filter((m) => m.status === 'active');
  const plan = info.plan;
  const after = async (message) => {
    toast(message);
    await load();
  };
  const editPlan = () =>
    open({
      silent: true,
      title: 'Edit your plan',
      note: 'Drivers see the new prices straight away. Current members keep the yearly price they paid until renewal.',
      values: {
        price: plan.price_cents / 100,
        hourly_rate: info.hourly_rate ?? '',
        member_rate: info.member_rate ?? '',
        perks: plan.benefits,
      },
      fields: [
        {
          name: 'price',
          label: 'Yearly price per car (€29–59)',
          type: 'number',
          min: 29,
          max: 59,
          step: 1,
          required: true,
        },
        {
          name: 'hourly_rate',
          label: 'Hourly rate (€, incl. VAT)',
          type: 'number',
          min: 1,
          step: 1,
          required: true,
        },
        {
          name: 'member_rate',
          label: 'Member hourly rate (€)',
          type: 'number',
          min: 1,
          step: 1,
          required: true,
        },
        {
          name: 'perks',
          label: 'Perks from your workshop (one per line, 3–6)',
          type: 'textarea',
          required: true,
          maxLength: 500,
        },
      ],
      submit: 'Change prices',
      confirm: (d) => {
        const changes = [
          Number(d.price) * 100 !== plan.price_cents &&
            `yearly price ${euro(plan.price_cents)} → ${euro(Number(d.price) * 100)}`,
          Number(d.hourly_rate) !== Number(info.hourly_rate ?? '') &&
            `standard rate → ${euro(Number(d.hourly_rate) * 100)}/h`,
          Number(d.member_rate) !== Number(info.member_rate ?? '') &&
            `member rate → ${euro(Number(d.member_rate) * 100)}/h`,
        ].filter(Boolean);
        return changes.length
          ? `You’re changing the ${changes.join(', ')}. Drivers see the new prices straight away; current members keep the yearly price they paid until renewal.`
          : '';
      },
      save: async (d) => {
        await api('/garage/membership', {
          method: 'PUT',
          body: {
            price: Number(d.price),
            hourly_rate: Number(d.hourly_rate),
            member_rate: Number(d.member_rate),
            perks: lines(d.perks).map((l) => l.trim()),
          },
        });
        await after('Membership updated');
      },
    });
  const offering = () =>
    open(
      info.offering
        ? {
            silent: true,
            title: 'Stop offering memberships?',
            note: 'Drivers can’t join any more. Your current members keep their benefits until their renewal date, then their membership ends and they aren’t charged again. We’ll tell them.',
            submit: 'Stop offering',
            save: async () => {
              await api('/garage/membership/offering', { method: 'PUT', body: { on: false } });
              await after(
                'Memberships are off. Current members keep their benefits until renewal.',
              );
            },
          }
        : {
            silent: true,
            title: 'Offer memberships again?',
            note: 'Drivers can join again and see your member hourly rate. Members whose membership was ending will renew as usual, and we’ll tell them.',
            submit: 'Turn memberships on',
            save: async () => {
              await api('/garage/membership/offering', { method: 'PUT', body: { on: true } });
              await after('Drivers can join your membership again.');
            },
          },
    );
  const count = (audience) =>
    new Set(
      live
        .filter(
          (m) => audience === 'all' || m.plan_kind === (audience === 'basic' ? 'basic' : 'garage'),
        )
        .map((m) => m.driver_id),
    ).size;
  const update = () =>
    open({
      silent: true,
      title: 'Send members an update',
      note: 'They get it in MotoDoc. It can’t be taken back.',
      values: {
        audience: 'all',
        message: `Hi! A quick update from ${data['garage/profile']?.name || 'your garage'}: `,
      },
      fields: [
        {
          name: 'audience',
          label: 'Who should get it?',
          required: true,
          options: UPDATE_AUDIENCES.map(([value, label]) => ({
            value,
            label: `${label} (${count(value)})`,
          })),
        },
        { name: 'message', label: 'Message', type: 'textarea', required: true, maxLength: 600 },
      ],
      submit: 'Send update',
      save: async (d) => {
        const r = await api('/garage/membership/updates', { method: 'POST', body: d });
        await after(`Update sent to ${r.recipients} ${r.recipients === 1 ? 'member' : 'members'}`);
      },
    });
  const custom = () =>
    open({
      silent: true,
      title: 'Ask for a custom plan',
      note: 'Tell the MotoDoc team what you’d like, for example a fleet or company plan.',
      fields: [
        {
          name: 'message',
          label: 'Your custom plan',
          type: 'textarea',
          required: true,
          maxLength: 1500,
        },
      ],
      submit: 'Send to MotoDoc',
      save: async (d) => {
        await api('/garage/membership/custom', { method: 'POST', body: d });
        await after('Sent to the MotoDoc team — we’ll be in touch within 2 working days.');
      },
    });

  const keep = 100 - (info.stats.share ?? 30);
  const stats = [
    [UsersIcon, 'Subscribers', info.stats.subscribers],
    [CrownIcon, 'Yearly price', euro(plan.price_cents)],
    [PercentIcon, `You keep (${keep}%)`, euro(Math.round((plan.price_cents * keep) / 100))],
    [TrendUpIcon, 'Yearly income', euro(info.stats.keep_cents)],
  ];
  return (
    <div className="md-memg">
      <header className="md-page-head">
        <div>
          <p className="md-memg-live">
            <span>Live since</span> <span>{longDate(info.launched_at)}</span>
          </p>
          <h1>Your membership</h1>
          <p>
            The plan you offer, who has joined, and the member price drivers see on your profile.
          </p>
        </div>
        <div className="md-memg-buttons">
          <button type="button" className="md-ghost" onClick={editPlan}>
            <PencilSimpleIcon size={16} /> Edit plan
          </button>
          {owner && (
            <button type="button" className="md-primary" onClick={custom}>
              <SparkleIcon size={16} /> Ask for a custom plan
            </button>
          )}
        </div>
      </header>
      <section className={`md-card md-memg-offer${info.offering ? ' on' : ''}`}>
        <div>
          <h3>Offer memberships to drivers</h3>
          <p>
            {info.offering
              ? 'On: drivers can join your membership and see your member hourly rate.'
              : 'Off: drivers can’t join and don’t see a member rate. Current members keep their benefits until their renewal date, then it ends.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={info.offering}
          className="mem-switch"
          onClick={offering}
          aria-label="Offer memberships to drivers"
        >
          <span />
        </button>
      </section>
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
      <div className="md-memg-grid">
        <section className="md-card md-memg-plan">
          <div className="md-memg-plan-head">
            <small>MotoDoc Membership</small>
            <h2>Your plan</h2>
            <p>
              <span>{euro(plan.price_cents)}</span> <span>/ year · auto-renews</span>
            </p>
          </div>
          <div className="md-memg-plan-body">
            <h4 className="md-rem-label">Always included</h4>
            <Benefits items={[...BASIC_BENEFITS, ...FULL_EXTRAS]} />
            <h4 className="md-rem-label md-memg-sep">Plus from your workshop</h4>
            <Benefits items={[]} extra={lines(plan.benefits)} />
            <div className="md-memg-rates">
              <strong>Your hourly rates</strong>
              <p>
                <span>Standard</span>{' '}
                <span>{info.hourly_rate ? `${euro(info.hourly_rate * 100)}/h` : '—'}</span>
                {' · '}
                <span>Member</span>{' '}
                <span>{info.member_rate ? `${euro(info.member_rate * 100)}/h` : '—'}</span>
              </p>
            </div>
          </div>
        </section>
        <section className="md-card md-memg-subs">
          <div className="md-memg-subs-head">
            <h2>Subscribers</h2>
            <button
              type="button"
              className="md-ghost md-small"
              onClick={update}
              disabled={!live.length}
            >
              <PaperPlaneTiltIcon size={14} /> Send members an update
            </button>
          </div>
          <p className="md-memg-subs-note">
            <span>{`${info.stats.subscribers}`}</span>{' '}
            <span>{info.stats.subscribers === 1 ? 'member' : 'members'}</span>
            {' · '}
            <span>{`${info.stats.on_plan}`}</span> <span>on your plan</span>
            {info.last_update && (
              <>
                {' · '}
                <span>Last update sent</span> <span>{longDate(info.last_update.sent_at)}</span>
              </>
            )}
          </p>
          {members.length ? (
            <ul className="md-memg-list">
              {members.map((m) => (
                <li key={m.id}>
                  <span className="md-rev-avatar">{(m.driver_name || '?').charAt(0)}</span>
                  <div>
                    <strong>{m.driver_name}</strong>
                    <small>{m.vehicles.map(carName).join(', ')}</small>
                    <small>
                      <span>Member since</span> <span>{monthYear(m.member_since)}</span>
                      {' · '}
                      <span>{m.billing === 'instalments' ? '3 instalments' : 'Yearly'}</span>
                      {' · '}
                      <span>{euro(m.price_cents)}</span>
                    </small>
                    <small>{garageNote(m)}</small>
                  </div>
                  <span className="md-memg-pills">
                    <span className="md-svc-pill">
                      {m.plan_kind === 'basic' ? 'Basic' : 'Your plan'}
                    </span>
                    <Status>{m.state}</Status>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="md-memg-empty">
              No members yet — we’ll tell you the moment someone joins.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
