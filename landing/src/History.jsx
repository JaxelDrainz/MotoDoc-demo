import { useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';

import { loc } from './locale.js';
const euro = (cents) =>
  new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(cents / 100);
const iso = (value) => (value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
const day = (value) =>
  new Date(iso(value)).toLocaleDateString(loc(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/Helsinki',
  });

const initials = (name) =>
  (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

// Service history, laid out like the reference app: a header card with the record count,
// then one table of every record with a search box and a car filter.
export function HistoryPanel({ records, isGarage, action, empty }) {
  const [query, setQuery] = useState(''),
    [car, setCar] = useState('');
  const cars = [...new Map(records.map((r) => [r.vehicle_id, r])).values()];
  const list = records.filter(
    (r) =>
      (!car || r.vehicle_id === car) &&
      `${r.service} ${r.summary} ${r.garage_name} ${r.registration} ${r.make || ''} ${r.model || ''}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const spent = records.reduce((s, r) => s + (r.cost_cents || 0), 0);
  return (
    <div className="md-hist">
      <header className="md-card md-hist-head">
        <div>
          <span className="md-eyebrow md-dot">Vehicle records</span>
          <h1>Service history</h1>
          <p>
            {isGarage
              ? 'Every service your garage has recorded, in one place.'
              : 'A complete record of the services and repairs on your cars.'}
          </p>
        </div>
        <div className="md-hist-stats">
          <div className="md-hist-stat">
            <strong>{records.length}</strong>
            <span>{records.length === 1 ? 'service record' : 'service records'}</span>
          </div>
          {spent > 0 && (
            <div className="md-hist-stat is-plain">
              <strong>{euro(spent)}</strong>
              <span>{isGarage ? 'Invoiced' : 'Total spent'}</span>
            </div>
          )}
          {action}
        </div>
      </header>
      {!records.length ? (
        empty
      ) : (
        <section className="md-table-card">
          <div className="md-table-head">
            <div>
              <h2>All records</h2>
              <p className="md-muted">What was done, when and by whom.</p>
            </div>
            <div className="md-table-tools">
              <label className="md-search">
                <MagnifyingGlassIcon size={16} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search history"
                  aria-label="Search history"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {cars.length > 1 && (
                <select
                  className="md-select"
                  aria-label="Filter by car"
                  value={car}
                  onChange={(e) => setCar(e.target.value)}
                >
                  <option value="">All vehicles</option>
                  {cars.map((r) => (
                    <option key={r.vehicle_id} value={r.vehicle_id}>
                      {[r.make, r.model, r.registration].filter(Boolean).join(' ')}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {list.length ? (
            <div className="md-table-scroll">
              <table className="md-table md-hist-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service type</th>
                    <th>Work done</th>
                    <th>Mileage</th>
                    <th>Vehicle</th>
                    <th>Garage</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r, i) => (
                    <tr key={r.id}>
                      <td className="md-hist-num">{i + 1}</td>
                      <td>
                        <span className="md-hist-type">{r.service}</span>
                      </td>
                      <td className="md-hist-work">
                        <strong>{r.summary}</strong>
                        {r.cost_cents ? (
                          <small>
                            <span>Cost: </span>
                            <span>{euro(r.cost_cents)}</span>
                          </small>
                        ) : null}
                      </td>
                      <td className="md-hist-nowrap">{`${r.mileage.toLocaleString(loc())} km`}</td>
                      <td>
                        <strong>{[r.make, r.model].filter(Boolean).join(' ')}</strong>
                        <small>{r.registration}</small>
                      </td>
                      <td>
                        <div className="md-hist-who">
                          <span className="md-hist-avatar">{initials(r.garage_name)}</span>
                          <span>{r.garage_name}</span>
                        </div>
                      </td>
                      <td className="md-hist-nowrap">{day(r.performed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="md-table-empty">No services match.</p>
          )}
        </section>
      )}
    </div>
  );
}
