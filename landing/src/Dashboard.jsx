import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  CaretDownIcon,
  ChatTeardropTextIcon,
  DotsThreeIcon,
  WarningCircleIcon,
  BellIcon,
  ChatCircleIcon,
  EnvelopeSimpleIcon,
  PhoneIcon,
  GaugeIcon,
  CalendarBlankIcon,
  CarIcon,
  SnowflakeIcon,
  SmileyIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  GiftIcon,
  HouseIcon,
  ReceiptIcon,
  SignOutIcon,
  StarIcon,
  StorefrontIcon,
  UsersIcon,
  XIcon,
  PlusIcon,
  WrenchIcon,
  LockKeyIcon,
  ListChecksIcon,
  ChartBarIcon,
  QuestionIcon,
  UsersThreeIcon,
  LifebuoyIcon,
  ChatTextIcon,
  GasPumpIcon,
  ThumbsUpIcon,
  CalendarCheckIcon,
  ShareNetworkIcon,
  CrownIcon,
  SidebarSimpleIcon,
  CaretRightIcon,
  ListBulletsIcon,
  CalendarDotsIcon,
  EyeIcon,
  PencilSimpleIcon,
  TrashIcon,
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  ClockIcon,
  CheckIcon,
} from '@phosphor-icons/react';
import { api } from './api.js';
import { Brand } from './Brand.jsx';
import { Bell, SlotPicker, Status, ThemeToggle } from './DashParts.jsx';
import { flash, toast } from './Toasts.jsx';
import { DemoBar } from './Demo.jsx';
import { AccountSettings } from './Settings.jsx';
import { JobDetails, JobStatus, STAGES, jobActions, stateKind, toLocalInput } from './Jobs.jsx';
import { InvoicesPanel } from './Invoices.jsx';
import { AnalyticsPanel } from './GarageTools.jsx';
import { SPECIALIZATIONS } from './finland.js';
import {
  AvailabilityCard,
  ServicesPanel,
  durationText,
  priceText,
  specLabel,
} from './GarageTools.jsx';
import { GuidedTour } from './Tour.jsx';
import { NoAccess, TeamGate, TeamPanel } from './Team.jsx';
import { DriverMemberships, GarageMemberships } from './Memberships.jsx';
import { DriverMarketplace, GarageMarketplace } from './Marketplace.jsx';
import { durationLabel } from './marketplace.js';
import { DriverFuelDay, fuelOffer } from './FuelDay.jsx';
import {
  InspectionsPanel,
  PayLaterCard,
  PlanPanel,
  RecommendationsPanel,
  ReferPanel,
} from './Extras.jsx';
import { NotificationsPage } from './Notifications.jsx';
import { HistoryPanel } from './History.jsx';
import { CustomersPanel, GarageHome, ReviewsPanel, recordDialog } from './GarageExtras.jsx';
import {
  CarDetail,
  GarageSheet,
  MessagesPanel,
  MonthView,
  MyMechanic,
  SetupChecklist,
  WeekView,
} from './DriverExtras.jsx';
import { BookingWizard } from './BookingWizard.jsx';
import { AssistantPanel } from './Assistant.jsx';
import { cityPoint, distanceKm, distanceText } from './fiCities.js';
import { TAB_AREAS } from './team.js';
import { FEEDBACK_KINDS } from './platform.js';
import { siteFlag } from './site.jsx';
import './dashboard.css';

import { loc } from './locale.js';
const euro = (cents) =>
  new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(cents / 100);
const date = (value) =>
  new Date(value).toLocaleDateString(loc(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
const time = (value) =>
  new Date(value).toLocaleString(loc(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Helsinki',
  });
const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T10:00`;
};
const defaultVehicle = {
  make: '',
  model: '',
  year: new Date().getFullYear(),
  registration: '',
  mileage: 0,
};
const vehicleFields = [
  {
    name: 'make',
    label: 'Make',
    required: true,
    maxLength: 60,
    suggest: true,
    placeholder: 'Start typing, e.g. Volvo',
  },
  {
    name: 'model',
    label: 'Model',
    required: true,
    maxLength: 60,
    suggest: true,
    placeholder: 'Choose a make first, then search',
  },
  {
    name: 'year',
    label: 'Year',
    type: 'number',
    min: 1900,
    max: new Date().getFullYear() + 1,
    required: true,
  },
  {
    name: 'registration',
    label: 'Registration',
    required: true,
    maxLength: 8,
    placeholder: 'ABC-123',
  },
  { name: 'mileage', label: 'Mileage (km)', type: 'number', min: 0, max: 5000000, required: true },
  {
    name: 'fuel_type',
    label: 'Fuel',
    options: [
      { value: 'petrol', label: 'Petrol' },
      { value: 'diesel', label: 'Diesel' },
      { value: 'hybrid', label: 'Hybrid' },
      { value: 'electric', label: 'Electric' },
      { value: 'gas', label: 'Gas' },
    ],
  },
  { name: 'vin', label: 'VIN (optional)', maxLength: 17, placeholder: '17 letters and numbers' },
  { name: 'inspection_due', label: 'Next inspection (katsastus)', type: 'date' },
  { name: 'insurance_due', label: 'Insurance renews', type: 'date' },
  { name: 'tax_due', label: 'Vehicle tax due', type: 'date' },
];
const WHATS_NEW_VERSION = '2026-11';
const WHATS_NEW = {
  driver: [
    [
      'bookings',
      'Book in 6 easy steps',
      'Pick a service, your car and a free time on the calendar.',
    ],
    ['mechanic', 'Meet your mechanic', 'Contact, prices, opening hours and your member benefits.'],
    [
      'recommendations',
      'What your car needs next',
      'Oil, brakes, tyres and inspection, for each car.',
    ],
    [
      'messages',
      'All your chats in one place',
      'Every conversation with your garages, newest first.',
    ],
    ['plan', 'Pro is free during our launch', 'Unlimited cars and bookings while MotoDoc is new.'],
  ],
  garage: [
    ['bookings', 'Week and month calendars', 'See your workshop’s days at a glance.'],
    [
      'reviews',
      'Reviews and replies',
      'Your rating breakdown, and reviews still waiting for a reply.',
    ],
    [
      'customers',
      'Know your customers',
      'Total spent, last visit, notes and reminders you send them.',
    ],
    ['history', 'Add service records by hand', 'For work done outside a booking.'],
    ['refer', 'Invite & refer', 'Bring garages and drivers you trust to MotoDoc.'],
  ],
};
// Pages redone like the reference app draw their own heading, so the old page header is skipped.
const OWN_HEADER = [
  'overview',
  'bookings',
  'messages',
  'invoices',
  'mechanic',
  'history',
  'reminders',
  'inspections',
  'recommendations',
  'garages',
  'jobs',
  'analytics',
  'team',
  'services',
  'reviews',
  'profile',
  'plan',
  'account',
];

const REMINDER_TYPES = [
  ['oil', 'Oil change'],
  ['tyres', 'Tyre change'],
  ['inspection', 'Inspection'],
  ['insurance', 'Insurance'],
  ['tax', 'Vehicle tax'],
  ['other', 'Other'],
];
const FUEL = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  hybrid: 'Hybrid',
  electric: 'Electric',
  gas: 'Gas',
};
export const deadlinesOf = (v) =>
  [
    ['Inspection', v.mot_due],
    ['Insurance', v.insurance_due],
    ['Vehicle tax', v.tax_due],
  ]
    .filter(([, due]) => due)
    .map(([label, due]) => ({
      label,
      due,
      days: Math.round((Date.parse(`${due}T12:00:00Z`) - Date.now()) / 86400000),
    }))
    .sort((a, b) => a.days - b.days);
const deadlineText = (d) =>
  d.days < 0
    ? `${d.label} ${-d.days} ${-d.days === 1 ? 'day' : 'days'} late`
    : d.days === 0
      ? `${d.label} today`
      : `${d.label} in ${d.days} ${d.days === 1 ? 'day' : 'days'}`;

export function FormDialog({ config, onClose, onSave }) {
  const ref = useRef(null),
    opener = useRef(document.activeElement);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [suggestions, setSuggestions] = useState({}),
    [preview, setPreview] = useState(null),
    [confirming, setConfirming] = useState('');

  async function suggest(e) {
    const input = e.target;
    if (!config.fields?.some((f) => f.suggest && f.name === input.name)) return;
    const q = encodeURIComponent(input.value),
      path =
        input.name === 'make'
          ? `/catalog/makes?q=${q}`
          : `/catalog/models?make=${encodeURIComponent(input.form.elements.make.value)}&q=${q}`;
    try {
      const list = await api(path);
      setSuggestions((s) => ({ ...s, [input.name]: list }));
    } catch {}
  }

  async function showCar(e) {
    const form = e.target.form;
    if (!form?.elements.make || !['make', 'model'].includes(e.target.name)) return;
    const make = form.elements.make.value.trim(),
      model = form.elements.model.value.trim();
    if (!make || !model) {
      setPreview(null);
      return;
    }
    try {
      setPreview(
        await api(
          `/catalog/image?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`,
        ),
      );
    } catch {
      setPreview(null);
    }
  }
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => {
      d.close();
      opener.current?.focus();
    };
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(form);
    for (const field of config.fields || [])
      if (field.type === 'checkboxes') values[field.name] = form.getAll(field.name);
    try {
      if (config.fields?.some((field) => field.type === 'slots' && !values[field.name]))
        throw new Error('Choose an available appointment time before continuing.');
      // An optional second step for changes that affect other people (prices, access).
      const check = !confirming && config.confirm?.(values);
      if (check) {
        setConfirming(check);
        return;
      }
      await config.save(values);
      await onSave();
      onClose();
      if (config.then) setTimeout(config.then, 60);
    } catch (err) {
      setError(err.message);
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="dash-dialog"
      aria-labelledby="dash-dialog-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else onClose();
      }}
      onClick={(e) => {
        // Links to another page of the app close the pop-up so that page is visible.
        if (!busy && e.target.closest('a[href^="#"]')) onClose();
      }}
    >
      <button
        type="button"
        className="icon-button dialog-close"
        aria-label="Close form"
        disabled={busy}
        onClick={onClose}
      >
        <XIcon size={21} />
      </button>
      <span className="eyebrow">MOTODOC</span>
      <h2 id="dash-dialog-title">{config.title}</h2>
      {config.note && <p className="dash-help">{config.note}</p>}
      {config.content}
      <form
        onSubmit={submit}
        onInput={suggest}
        onFocus={suggest}
        onBlur={showCar}
        onChange={(e) => {
          if (confirming) setConfirming('');
          showCar(e);
        }}
      >
        {(config.fields || []).map((f) =>
          f.type === 'slots' ? (
            <div className="dash-field" key={f.name}>
              {f.label}
              <span className="required"> *</span>
              <SlotPicker garageId={f.garageId} name={f.name} />
            </div>
          ) : f.type === 'checkboxes' ? (
            <fieldset className="dash-field dash-checks" key={f.name}>
              <legend>{f.label}</legend>
              {f.options.map((o) => (
                <label key={o.value}>
                  <input
                    type="checkbox"
                    name={f.name}
                    value={o.value}
                    defaultChecked={config.values?.[f.name]?.includes(o.value)}
                  />
                  {o.label}
                </label>
              ))}
            </fieldset>
          ) : (
            <label className="dash-field" key={f.name}>
              {f.label}
              {f.required && <span className="required"> *</span>}
              {f.options ? (
                <select
                  name={f.name}
                  required={f.required}
                  defaultValue={config.values?.[f.name] || ''}
                >
                  <option value="">Choose…</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea
                  name={f.name}
                  required={f.required}
                  maxLength={f.maxLength || 2000}
                  defaultValue={config.values?.[f.name] || ''}
                  rows={3}
                />
              ) : (
                <input
                  name={f.name}
                  type={f.type || 'text'}
                  required={f.required}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  maxLength={f.maxLength}
                  placeholder={f.placeholder}
                  autoComplete={f.suggest ? 'off' : undefined}
                  list={f.suggest ? `dash-${f.name}-options` : undefined}
                  defaultValue={config.values?.[f.name] ?? ''}
                />
              )}
              {f.suggest && (
                <datalist id={`dash-${f.name}-options`}>
                  {(suggestions[f.name] || []).map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              )}
            </label>
          ),
        )}
        {preview && <CarPicture vehicle={preview} className="dash-preview" />}
        {error && (
          <p role="alert" className="dash-error">
            {error}
          </p>
        )}
        {confirming && (
          <p role="alert" className="dash-confirm-step">
            {confirming}
          </p>
        )}
        <div className="dash-form-actions">
          <button
            type="button"
            className="dash-secondary"
            disabled={busy}
            onClick={() => (confirming ? setConfirming('') : onClose())}
          >
            {confirming ? 'Go back' : config.cancel || 'Cancel'}
          </button>
          <button className="button button-small" disabled={busy}>
            {busy
              ? 'Saving…'
              : confirming
                ? `Yes, ${(config.submit || 'save').toLowerCase()}`
                : config.submit || 'Save'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
function CarPicture({ vehicle, className = '' }) {
  const [failedSources, setFailedSources] = useState([]);
  const photo =
    siteFlag('md-no-photos') && vehicle.image_url && !failedSources.includes(vehicle.image_url)
      ? vehicle.image_url
      : null;
  const source = photo || `/api/catalog/art/${vehicle.body || 'car'}.svg`;
  return (
    <figure className={`dash-car ${className}`.trim()}>
      <div className={`dash-car-frame ${photo ? 'photo' : 'art'}`}>
        {failedSources.includes(source) ? (
          <div className="dash-car-fallback">
            <CarIcon size={64} aria-hidden="true" />
            <span>
              {vehicle.make} {vehicle.model}
            </span>
            <small>Vehicle image unavailable</small>
          </div>
        ) : (
          <img
            src={source}
            alt={`${vehicle.make} ${vehicle.model}, model image`}
            loading="lazy"
            onError={() => setFailedSources((current) => [...current, source])}
          />
        )}
      </div>
      {photo && vehicle.image_source && (
        <figcaption>
          <a href={vehicle.image_source} target="_blank" rel="noreferrer">
            Photo: {vehicle.image_credit}
            {vehicle.image_license && ` � ${vehicle.image_license}`}
          </a>
        </figcaption>
      )}
    </figure>
  );
}

function Avatar({ name, photo, className = '' }) {
  return photo ? (
    <img className={`dash-avatar ${className}`.trim()} src={photo} alt="" />
  ) : (
    <span className={`dash-avatar ${className}`.trim()}>{name.slice(0, 1).toUpperCase()}</span>
  );
}
function PhotoUpload({ user, onChange }) {
  const input = useRef(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [askRemove, setAskRemove] = useState(false);
  async function save(work, message) {
    setBusy(true);
    setError('');
    try {
      await work();
      await onChange(message);
    } catch (e) {
      const message = e.status ? e.message : 'That image could not be used. Try a JPG or PNG.';
      setError(message);
      toast(message, 'error');
    } finally {
      setBusy(false);
    }
  }
  function choose(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    save(async () => {
      const bitmap = await createImageBitmap(file),
        side = Math.min(bitmap.width, bitmap.height),
        canvas = document.createElement('canvas'),
        context = canvas.getContext('2d');
      canvas.width = canvas.height = 160;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 160, 160);
      context.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        160,
        160,
      );
      await api('/account/photo', {
        method: 'PUT',
        body: { image: canvas.toDataURL('image/jpeg', 0.82) },
      });
    }, 'Photo updated.');
  }
  return (
    <div className="dash-photo">
      <Avatar name={user.name} photo={user.photo} className="large" />
      <div>
        <div className="dash-tile-actions">
          <button className="dash-secondary" disabled={busy} onClick={() => input.current.click()}>
            {busy ? 'Saving…' : user.photo ? 'Change photo' : 'Upload a photo'}
          </button>
          {user.photo && askRemove && (
            <>
              <span className="dash-help">Remove your photo?</span>
              <button
                className="dash-text-button"
                disabled={busy}
                onClick={() => {
                  setAskRemove(false);
                  save(
                    () => api('/account/photo', { method: 'DELETE', body: {} }),
                    'Photo removed.',
                  );
                }}
              >
                Yes, remove
              </button>
              <button className="dash-text-button muted" onClick={() => setAskRemove(false)}>
                Keep it
              </button>
            </>
          )}
          {user.photo && !askRemove && (
            <button
              className="dash-text-button muted"
              disabled={busy}
              onClick={() => setAskRemove(true)}
            >
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={choose}
        />
        {error && (
          <p role="alert" className="dash-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
function Empty({ icon: Icon = WrenchIcon, title, children, action }) {
  return (
    <div className="dash-empty">
      <span className="dash-empty-art" aria-hidden="true">
        <Icon size={34} weight="regular" />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
function Skeleton() {
  return (
    <div className="dashboard" aria-busy="true">
      <aside className="dash-sidebar" data-fit>
        <Brand />
      </aside>
      <main className="dash-main">
        <p role="status" className="dash-visually-hidden">
          Loading your MotoDoc…
        </p>
        <div className="dash-skeleton header" />
        <div className="dash-stats">
          <div className="dash-skeleton stat" />
          <div className="dash-skeleton stat" />
          <div className="dash-skeleton stat" />
        </div>
        <div className="dash-skeleton list" />
      </main>
    </div>
  );
}
function MoreSheet({ children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const sheet = ref.current;
    sheet.showModal();
    return () => sheet.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dash-more"
      aria-label="More sections"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current || event.target.closest('a')) onClose();
      }}
    >
      {children}
    </dialog>
  );
}

function ConnectGoogle({ onLinked }) {
  const button = useRef(null),
    [clientId, setClientId] = useState(null),
    [error, setError] = useState('');
  useEffect(() => {
    api('/config')
      .then((c) => setClientId(c.googleClientId || ''))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!clientId) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            setError('');
            await api('/auth/link-google', {
              method: 'POST',
              body: { credential: response.credential },
            });
            onLinked();
          } catch (e) {
            setError(e.message);
          }
        },
      });
      if (button.current)
        window.google.accounts.id.renderButton(button.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          width: 300,
        });
    };
    script.onerror = () => setError('Google Sign-In could not load. Try again later.');
    document.head.appendChild(script);
    return () => script.remove();
  }, [clientId, onLinked]);
  return (
    <div className="dash-google-link">
      {clientId === null ? (
        <p>Checking Google Sign-In…</p>
      ) : clientId ? (
        <div ref={button} />
      ) : (
        <p>Google sign-in will be available here when MotoDoc is connected to Google.</p>
      )}
      {error && (
        <p role="alert" className="dash-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function Dashboard() {
  const [notice, setNotice] = useState('');
  const [notificationFeed, setNotificationFeed] = useState({
    items: [],
    unread: 0,
    seen_at: '',
    counts: {},
    loading: true,
  });
  useEffect(() => {
    document.title = 'Your account — MotoDoc';
  }, []);

  const [opening, setOpening] = useState(() => {
    if (!siteFlag('md-no-splash')) return false;
    try {
      return !sessionStorage.getItem('motodoc-opened');
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(
      () => {
        setOpening(false);
        try {
          sessionStorage.setItem('motodoc-opened', '1');
        } catch {}
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600,
    );
    return () => clearTimeout(timer);
  }, [opening]);
  const [more, setMore] = useState(false);
  const [seen, setSeen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('motodoc-seen') || '[]');
    } catch {
      return [];
    }
  });
  const [hiddenNews, setHiddenNews] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`motodoc-whats-new-${WHATS_NEW_VERSION}`) || '[]');
    } catch {
      return [];
    }
  });
  const [tourOpen, setTourOpen] = useState(
    () => new URLSearchParams(location.search).get('from') === 'onboarding',
  );
  const [tourTarget, setTourTarget] = useState('');
  const [sideHidden, setSideHidden] = useState(() => {
    try {
      return localStorage.getItem('motodoc-side') === 'hidden';
    } catch {
      return false;
    }
  });
  const [, setLangTick] = useState(0);
  useEffect(() => {
    const rerender = () => setLangTick((n) => n + 1);
    window.addEventListener('motodoc-lang', rerender);
    return () => window.removeEventListener('motodoc-lang', rerender);
  }, []);
  useEffect(() => {
    if (!notice) return;
    toast(notice);
    setNotice('');
  }, [notice]);
  const [user, setUser] = useState(null),
    [data, setData] = useState(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [view, setView] = useState(location.hash.slice(1) || 'overview'),
    [dialog, setDialog] = useState(null),
    [search, setSearch] = useState(''),
    [carDetail, setCarDetail] = useState(''),
    [garageFilter, setGarageFilter] = useState({ spec: '', open: false }),
    [bookingView, setBookingView] = useState('list'),
    [bookingFilter, setBookingFilter] = useState('all'),
    [wizard, setWizard] = useState(null),
    [here, setHere] = useState(null);
  const nearMe = () => {
    if (!navigator.geolocation) {
      setHere({ error: 'Location is off. Allow location for MotoDoc, or search by city.' });
      return;
    }
    setHere({ busy: true });
    navigator.geolocation.getCurrentPosition(
      (pos) => setHere({ point: [pos.coords.latitude, pos.coords.longitude] }),
      () => setHere({ error: 'Location is off. Allow location for MotoDoc, or search by city.' }),
      { timeout: 10000, maximumAge: 600000 },
    );
  };
  const kmTo = (g) => {
    const point = here?.point && cityPoint(g.city);
    return point ? distanceKm(here.point, point) : null;
  };
  const garageMatch = (g) =>
    `${g.name} ${g.city} ${g.services.join(' ')} ${(g.specializations || []).map(specLabel).join(' ')}`
      .toLowerCase()
      .includes(search.toLowerCase()) &&
    (!garageFilter.spec || (g.specializations || []).includes(garageFilter.spec)) &&
    (!garageFilter.open || (g.open_now && g.online));
  const showGarage = (g) =>
    setDialog({
      silent: true,
      title: g.name,
      content: (
        <GarageSheet
          garage={g}
          member={data?.memberships?.some((m) => m.status === 'active' && m.garage_id === g.id)}
        />
      ),
      cancel: 'Close',
      submit: data?.vehicles?.length ? 'Book here' : 'Add a vehicle to book',
      save: async () => {},
      then: () => book(g),
    });
  const isGarage = user?.role === 'garage';
  const isMember = !isGarage && !!data?.memberships?.some((m) => m.status === 'active');
  const isStaff = isGarage && user?.garageRole !== 'owner';
  const allowed = (area) => !isGarage || !!user?.permissions?.includes(area);
  const load = useCallback(async (account) => {
    const may = (area) => account.role !== 'garage' || account.permissions?.includes(area);
    const paths = [
      'overview',
      'bookings',
      'messages',
      'service-history',
      'plans',
      'memberships',
      ...(may('invoicing') ? ['invoices'] : []),
      'reminders',
      ...(account.role === 'garage'
        ? ['garage/profile', ...(may('customers') ? ['customers'] : [])]
        : ['vehicles', 'garages', 'fuel-day']),
    ];
    const results = await Promise.all(paths.map((p) => api('/' + p)));
    const loaded = Object.fromEntries(paths.map((p, i) => [p, results[i]]));
    if (loaded.vehicles) {
      loaded.archivedVehicles = loaded.vehicles.filter((v) => v.archived_at);
      loaded.vehicles = loaded.vehicles.filter((v) => !v.archived_at);
    }
    setData(loaded);
    setError('');
  }, []);
  useEffect(() => {
    let active = true;
    const paidSession = new URLSearchParams(location.search).get('paid');
    if (paidSession) history.replaceState(null, '', `${location.pathname}${location.hash}`);
    // Confirm a returning Stripe payment first, even if this browser is signed in as someone else.
    let paymentNote = null;
    (paidSession
      ? api('/payments/confirm', { method: 'POST', body: { session_id: paidSession } })
          .then((r) => {
            paymentNote = [
              r.paid
                ? `Payment received${r.number ? ` for invoice ${r.number}` : ''}. Thank you!`
                : 'Your payment is being processed. The invoice updates when it’s confirmed.',
              'success',
            ];
          })
          .catch((e) => {
            paymentNote = [e.message, 'error'];
          })
      : Promise.resolve()
    )
      .then(() => api('/auth/me'))
      .then(async ({ user: u }) => {
        if (!active) return;
        if (paymentNote) toast(...paymentNote);
        if (!u.onboarded) return location.replace('/onboarding');
        setUser(u);
        if (u.suspended || ['paused', 'removed'].includes(u.teamStatus)) return;
        await load(u);
      })
      .catch((e) => {
        if (e.status === 401) {
          if (paymentNote) flash(...paymentNote);
          location.replace('/login');
        } else if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);
  useEffect(() => {
    const changed = () => {
      setView(location.hash.slice(1) || 'overview');
      setSearch('');
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  const reload = () => load(user);
  const open = (config) => setDialog(config);
  const navigate = (v) => {
    location.hash = v;
  };
  const nav = [
    ['overview', HouseIcon, 'Overview'],
    ...(isGarage
      ? [
          ['profile', StorefrontIcon, 'Garage profile'],
          ['services', WrenchIcon, 'Services'],
        ]
      : [
          ['vehicles', CarIcon, 'My vehicles'],
          ['garages', StorefrontIcon, 'Find a garage'],
        ]),
    ['bookings', CalendarBlankIcon, 'Bookings'],
    ['marketplace', LifebuoyIcon, 'Emergency Marketplace'],
    ['messages', ChatCircleIcon, 'Messages'],
    ...(isMember ? [['mechanic', WrenchIcon, 'My mechanic']] : []),
    ...(!isGarage && data?.['fuel-day']?.day ? [['fuel-day', GasPumpIcon, 'Fuel Day']] : []),
    ...(isGarage ? [['jobs', ListChecksIcon, 'Jobs']] : []),
    ['history', ClockCounterClockwiseIcon, 'Service history'],
    ['assistant', ChatTeardropTextIcon, 'Ask MotoDoc'],
    ...(!isGarage
      ? [
          ['recommendations', ThumbsUpIcon, 'Recommendations'],
          ['inspections', CalendarCheckIcon, 'Inspections'],
        ]
      : []),
    ...(isGarage
      ? [
          ['customers', UsersIcon, 'Customers'],
          ['reviews', StarIcon, 'Reviews'],
        ]
      : []),
    ['memberships', GiftIcon, 'Memberships'],
    ['invoices', ReceiptIcon, 'Invoices'],
    ...(isGarage ? [['analytics', ChartBarIcon, 'Analytics']] : []),
    ['reminders', BellIcon, 'Reminders'],
    ['notifications', BellIcon, 'Notifications'],
    ...(isGarage ? [['team', UsersThreeIcon, 'Team']] : []),
    ['refer', ShareNetworkIcon, 'Invite & refer'],
    ...(!isStaff ? [['plan', CrownIcon, 'Plan']] : []),
    ['account', LockKeyIcon, 'Account'],
  ].filter(([key]) => !isGarage || !TAB_AREAS[key] || allowed(TAB_AREAS[key]));
  const blocked = isGarage && !!TAB_AREAS[view] && !allowed(TAB_AREAS[view]);
  const selected = blocked ? 'no-access' : nav.some((n) => n[0] === view) ? view : 'overview';
  const quick = isGarage
    ? { overview: 'Overview', bookings: 'Bookings', customers: 'Customers', profile: 'Profile' }
    : { overview: 'Overview', vehicles: 'Vehicles', garages: 'Garages', bookings: 'Bookings' };
  const notificationCount = (key) => notificationFeed.counts?.[key] || 0;
  const primary = isGarage
    ? ['overview', 'bookings', 'jobs', 'messages', 'customers', 'profile']
    : ['overview', 'bookings', 'garages', 'messages', 'mechanic', 'vehicles'];
  const groups = isGarage
    ? [
        ['Work', ['jobs', 'messages', 'marketplace', 'history', 'reminders', 'assistant']],
        ['Customers', ['customers', 'reviews', 'memberships', 'refer']],
        ['Business', ['profile', 'services', 'invoices', 'analytics', 'team', 'plan']],
        ['Account', ['notifications', 'account']],
      ]
    : [
        ['Your garage', ['mechanic', 'messages', 'marketplace', 'memberships']],
        [
          'Car care',
          ['assistant', 'fuel-day', 'history', 'recommendations', 'inspections', 'reminders'],
        ],
        ['Money', ['invoices', 'plan']],
        ['Account', ['notifications', 'refer', 'account']],
      ];
  const newTabs = isGarage
    ? ['messages', 'reviews', 'refer', 'plan', 'marketplace', 'assistant']
    : [
        'messages',
        'mechanic',
        'recommendations',
        'inspections',
        'plan',
        'refer',
        'fuel-day',
        'assistant',
      ];
  const isNew = (key) => newTabs.includes(key) && !seen.includes(key);
  useEffect(() => {
    if (!user || !newTabs.includes(selected) || seen.includes(selected)) return;
    const next = [...seen, selected];
    setSeen(next);
    try {
      localStorage.setItem('motodoc-seen', JSON.stringify(next));
    } catch {}
  }, [selected, user]);
  const grouped = (keys) => {
    const known = groups.flatMap(([, list]) => list);
    const out = groups
      .map(([title, list]) => [title, nav.filter(([k]) => keys.includes(k) && list.includes(k))])
      .filter(([, items]) => items.length);
    const rest = nav.filter(([k]) => keys.includes(k) && !known.includes(k));
    if (rest.length) out.push(['Other', rest]);
    return out;
  };
  const hiddenDesktop = nav.map(([k]) => k).filter((k) => !primary.includes(k));
  const hiddenMobile = nav.map(([k]) => k).filter((k) => !quick[k]);
  const moreKeys = window.matchMedia('(max-width: 760px)').matches ? hiddenMobile : hiddenDesktop;
  const navItem = ([key, Icon, label], size = 20) => (
    <a
      href={`#${key}`}
      className={selected === key ? 'active' : ''}
      aria-current={selected === key ? 'page' : undefined}
      key={key}
      data-tour-active={tourTarget === key ? 'true' : undefined}
    >
      <Icon size={size} />
      <span>{label}</span>
      {notificationCount(key) > 0 ? (
        <span className="dash-nav-badge" aria-label={`${notificationCount(key)} unread`}>
          {Math.min(notificationCount(key), 99)}
        </span>
      ) : (
        isNew(key) && <span className="dash-new-dot" aria-label="New" />
      )}
    </a>
  );
  // Desktop side menu, laid out like the reference app: home first, then labelled groups,
  // with plan and account pinned at the bottom.
  const sideFoot = ['plan', 'account'];
  const sideGroups = isGarage
    ? [
        ['', ['overview']],
        ['Work', ['bookings', 'jobs', 'messages', 'marketplace', 'history', 'reminders']],
        ['Customers', ['customers', 'reviews', 'memberships', 'refer']],
        ['Business', ['profile', 'services', 'invoices', 'analytics', 'team']],
      ]
    : [
        ['', ['overview', 'fuel-day']],
        ['Get it fixed', ['garages', 'marketplace', 'bookings', 'messages', 'invoices']],
        [
          'My car',
          ['vehicles', 'mechanic', 'history', 'recommendations', 'inspections', 'reminders'],
        ],
      ];
  const sidePlaced = [...sideGroups.flatMap(([, keys]) => keys), ...sideFoot];
  const sideSections = [
    ...sideGroups,
    ['More', nav.map(([k]) => k).filter((k) => !sidePlaced.includes(k))],
  ]
    .map(([title, keys]) => [title, keys.map((k) => nav.find(([n]) => n === k)).filter(Boolean)])
    .filter(([, items]) => items.length);
  const toggleSide = () => {
    const next = !sideHidden;
    setSideHidden(next);
    try {
      localStorage.setItem('motodoc-side', next ? 'hidden' : 'shown');
    } catch {}
  };
  const go = (target, label) => (
    <button className="button button-small" onClick={() => navigate(target)}>
      {label} <ArrowRightIcon size={16} />
    </button>
  );
  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
      flash('You have been signed out.');
      location.assign('/login');
    } catch (e) {
      setError(e.message);
    }
  };
  const act = (path, body, method = 'POST') => api(path, { method, body });
  function changeVehicle(v) {
    open({
      title: v ? 'Edit vehicle' : 'Add your vehicle',
      fields: vehicleFields,
      values: v ? { ...v, inspection_due: v.mot_due || '' } : defaultVehicle,
      save: (d) =>
        act(
          v ? `/vehicles/${v.id}` : '/vehicles',
          {
            ...d,
            year: Number(d.year),
            mileage: Number(d.mileage),
            fuel_type: d.fuel_type || '',
            vin: d.vin || '',
            inspection_due: d.inspection_due || null,
            insurance_due: d.insurance_due || null,
            tax_due: d.tax_due || null,
          },
          v ? 'PATCH' : 'POST',
        ),
    });
  }
  function book(g) {
    setWizard({ garage: g || null });
  }
  function profile() {
    const g = data['garage/profile'];
    open({
      title: 'Your garage profile',
      values: { ...g, services: g.services.join(', '), published: String(g.published) },
      fields: [
        { name: 'name', label: 'Garage name', required: true },
        { name: 'city', label: 'City', required: true },
        { name: 'address', label: 'Address', required: true },
        { name: 'description', label: 'About your garage', type: 'textarea', maxLength: 1500 },
        {
          name: 'published',
          label: 'Visibility',
          required: true,
          options: [
            { value: 'false', label: 'Draft — only you can see it' },
            { value: 'true', label: 'Listed in this MotoDoc app' },
          ],
        },
      ],
      save: (d) =>
        act(
          '/garage/profile',
          {
            ...d,
            services: g.services.length ? g.services : ['Oil change'],
            published: d.published === 'true',
          },
          'PUT',
        ),
    });
  }
  function workshop() {
    const g = data['garage/profile'];
    open({
      title: 'Workshop details',
      note: 'Shown on your garage card and invoices. Drivers can filter garages by specialisation.',
      values: {
        business_id: g.business_id,
        hourly_rate: g.hourly_rate ?? '',
        specializations: g.specializations,
        main_focus: g.main_focus,
      },
      fields: [
        {
          name: 'business_id',
          label: 'Business ID (Y-tunnus)',
          maxLength: 9,
          placeholder: '1234567-1',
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
          name: 'specializations',
          label: 'Specialisations',
          type: 'checkboxes',
          options: SPECIALIZATIONS.map(([value, label]) => ({ value, label })),
        },
        {
          name: 'main_focus',
          label: 'Your main focus',
          required: true,
          options: SPECIALIZATIONS.map(([value, label]) => ({ value, label })),
        },
      ],
      save: (d) =>
        act(
          '/garage/details',
          {
            business_id: d.business_id,
            hourly_rate: Number(d.hourly_rate),
            specializations: d.specializations,
            main_focus: d.main_focus,
          },
          'PUT',
        ),
    });
  }
  function contact() {
    const g = data['garage/profile'];
    open({
      title: 'Contact details',
      note: 'Shown to drivers who have a booking with your garage.',
      values: g,
      fields: [
        { name: 'mechanic_name', label: 'Mechanic drivers will meet', maxLength: 100 },
        { name: 'phone', label: 'Phone number', type: 'tel', maxLength: 30 },
      ],
      save: (d) => act('/garage/contact', d, 'PUT'),
    });
  }
  function messageBooking(b) {
    const thread = data.messages.filter((m) => m.booking_id === b.id);
    open({
      title: `Messages with ${isGarage ? b.driver_name : b.garage_name}`,
      note: `${b.service} · ${b.registration} · ${time(b.starts_at)}`,
      content: (
        <>
          {thread.length ? (
            <ul className="dash-thread">
              {thread.map((m) => (
                <li key={m.id} className={m.sender_id === user.id ? 'mine' : ''}>
                  <Avatar name={m.sender_name} photo={m.sender_photo} className="small" />
                  <p>{m.body}</p>
                  <small>
                    {m.sender_id === user.id ? 'You' : m.sender_name} · {time(m.created_at)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-help">No messages about this booking yet.</p>
          )}
          <div className="dash-quick-replies" aria-label="Quick replies">
            {(isGarage
              ? [
                  'Your car is ready for pickup!',
                  'We need an extra hour, sorry for the delay.',
                  'Found an extra issue — may I proceed?',
                ]
              : [
                  'What’s the status?',
                  'Can I pick it up later today?',
                  'Please call me before extra work.',
                ]
            ).map((reply) => (
              <button
                type="button"
                key={reply}
                onClick={(e) => {
                  const box = e.currentTarget
                    .closest('dialog')
                    ?.querySelector('textarea[name="body"]');
                  if (box) {
                    box.value = reply;
                    box.focus();
                  }
                }}
              >
                {reply}
              </button>
            ))}
          </div>
        </>
      ),
      fields: [
        { name: 'body', label: 'Your message', type: 'textarea', required: true, maxLength: 2000 },
      ],
      submit: 'Send message',
      save: (d) => act(`/bookings/${b.id}/messages`, d),
    });
  }
  const quickAction = async (path, body, message) => {
    try {
      await act(path, body);
      await reload();
      toast(message);
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const openDetails = (b) =>
    open({
      title: b.service,
      note: `${isGarage ? b.driver_name : b.garage_name} · ${b.make} ${b.model} · ${b.registration}`,
      content: <JobDetails booking={b} isGarage={isGarage} />,
      submit: 'Close',
      save: async () => {},
    });
  function scheduleForCustomer() {
    const choices = (data.customers || []).flatMap((c) =>
      (c.vehicles || []).map((v) => ({
        value: `${c.id}|${v.id}`,
        label: `${c.name} · ${v.make} ${v.model} · ${v.registration}`,
      })),
    );
    if (!choices.length) {
      toast(
        'Customers appear here after they book with you. Invite people who aren’t on MotoDoc yet.',
        'error',
      );
      return;
    }
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(9, 0, 0, 0);
    const services = data['garage/profile']?.services || [];
    open({
      title: 'Schedule an appointment',
      note: 'For a customer on MotoDoc. They get a request in the app and approve or decline it. It shows in your calendar as waiting for the customer until they approve it.',
      values: {
        customer: choices[0].value,
        service: services[0],
        starts_at: toLocalInput(tomorrow.toISOString()),
      },
      fields: [
        { name: 'customer', label: 'Customer and car', required: true, options: choices },
        {
          name: 'service',
          label: 'Service',
          required: true,
          options: services.map((x) => ({ value: x, label: x })),
        },
        {
          name: 'starts_at',
          label: 'Date and time',
          type: 'datetime-local',
          step: 3600,
          required: true,
        },
        { name: 'notes', label: 'Note for the customer', type: 'textarea', maxLength: 1000 },
      ],
      submit: 'Send to customer',
      save: ({ customer, starts_at, ...d }) => {
        const [driver_id, vehicle_id] = customer.split('|');
        const start = new Date(starts_at);
        start.setMinutes(0, 0, 0);
        return act('/bookings/schedule', {
          ...d,
          driver_id,
          vehicle_id,
          starts_at: start.toISOString(),
        });
      },
    });
  }
  const confirm = (title, note, path, body, method = 'PATCH') =>
    open({ title, note, submit: 'Confirm', save: () => act(path, body, method) });
  function rows(bookings) {
    return (
      <div className="dash-list">
        {bookings.map((b) => (
          <article className="dash-row" key={b.id}>
            <Avatar
              name={isGarage ? b.driver_name : b.garage_name}
              photo={isGarage ? b.driver_photo : b.garage_photo}
              className="row"
            />
            <div className="dash-row-body">
              <div className="dash-row-title">
                <h3>{b.service}</h3>
                <JobStatus booking={b} isGarage={isGarage} />
                {b.source === 'marketplace' && b.quote_cents != null && (
                  <span className="mk-pill strong">
                    {`Agreed quote ${euro(b.quote_cents)} · ${durationLabel(b.quote_minutes)}`}
                  </span>
                )}
              </div>
              <p>
                {isGarage ? b.driver_name : b.garage_name} · {b.make} {b.model} · {b.registration}
              </p>
              <p>
                {time(b.starts_at)}
                {b.notes && (
                  <>
                    {' · '}
                    <span>{b.notes}</span>
                  </>
                )}
              </p>
            </div>
            <div className="dash-row-actions">
              {jobActions(b, {
                isGarage,
                open,
                act,
                quick: quickAction,
                details: () => openDetails(b),
                rebook: () => navigate('garages'),
              }).map(([label, onClick, tone]) => (
                <button
                  key={label}
                  className={`dash-text-button${tone === 'danger' ? ' muted' : ''}${tone === 'primary' ? ' strong' : ''}`}
                  onClick={onClick}
                >
                  {label}
                </button>
              ))}
              <button
                className="dash-text-button"
                onClick={() => messageBooking(b)}
                disabled={!b.chat_open}
                title={b.chat_open ? undefined : 'Chat closed 24 hours after the repair'}
              >
                <ChatCircleIcon size={16} /> {b.chat_open ? 'Messages' : 'Chat closed'}
                {b.chat_open &&
                  data.messages.some((m) => m.booking_id === b.id) &&
                  ` (${data.messages.filter((m) => m.booking_id === b.id).length})`}
              </button>
            </div>
          </article>
        ))}
      </div>
    );
  }

  if (user && (user.suspended || ['paused', 'removed'].includes(user.teamStatus)))
    return <TeamGate user={user} onLogout={logout} />;
  if (!user || !data) {
    if (error || !loading)
      return (
        <main className="dash-fault">
          <Empty
            icon={WarningCircleIcon}
            title="MotoDoc could not open"
            action={
              <button className="button button-small" onClick={() => location.reload()}>
                Try again
              </button>
            }
          >
            {error || 'Your account could not be loaded.'}
          </Empty>
          <a href="/login">Return to login</a>
        </main>
      );
    if (!opening) return <Skeleton />;
  }
  if (opening)
    return (
      <main className="md-splash">
        <div className="md-splash-logo">
          <img src="/landing/assets/motodoc-logo.png" alt="" />
        </div>
        <p className="md-splash-name">MotoDoc</p>
        <div className="md-splash-pixels" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <p role="status" className="md-splash-status">
          Opening your MotoDoc…
        </p>
      </main>
    );
  const hideNews = () => {
    const next = [...hiddenNews, user.role];
    setHiddenNews(next);
    try {
      localStorage.setItem(`motodoc-whats-new-${WHATS_NEW_VERSION}`, JSON.stringify(next));
    } catch {}
  };
  const garageNews = isGarage && !isStaff && !hiddenNews.includes(user.role) && (
    <p className="md-day-news">
      <strong>New in MotoDoc</strong>
      {WHATS_NEW.garage.map(([target, title]) => (
        <a key={title} href={`#${target}`}>
          {title}
        </a>
      ))}
      <button type="button" className="dash-text-button" onClick={hideNews}>
        Got it
      </button>
    </p>
  );
  const whatsNew = !isGarage && !hiddenNews.includes(user.role) && (
    <article className="dash-tile dash-whats-new">
      <div className="dash-whats-new-head">
        <div>
          <span className="eyebrow">What’s new</span>
          <h2>New in MotoDoc</h2>
        </div>
        <button type="button" className="dash-text-button" onClick={hideNews}>
          Got it
        </button>
      </div>
      <ul>
        {WHATS_NEW.driver
          .filter(([target]) => target !== 'mechanic' || isMember)
          .map(([target, title, text]) => (
            <li key={title}>
              <a
                href={`#${target}`}
                onClick={(e) => {
                  if (target === 'bookings') {
                    e.preventDefault();
                    book();
                  }
                }}
              >
                <strong>{title}</strong>
                <span>{text}</span>
              </a>
            </li>
          ))}
      </ul>
    </article>
  );
  return (
    <div className={`dashboard md-has-side${sideHidden ? ' md-side-hidden' : ''}`}>
      <aside className="md-side" aria-label="Side menu">
        <Brand />
        <span className="md-side-role">
          {isStaff ? 'Garage team' : isGarage ? 'Garage account' : 'Driver account'}
        </span>
        <nav aria-label="Account navigation">
          {sideSections.map(([title, items]) => (
            <div className="md-side-group" key={title || 'home'}>
              {title && <span className="md-side-title">{title}</span>}
              {items.map((item) => navItem(item, 16))}
            </div>
          ))}
        </nav>
        <div className="md-side-foot">
          {nav.filter(([k]) => sideFoot.includes(k)).map((item) => navItem(item, 16))}
          {!isStaff && (
            <button type="button" className="md-side-tour" onClick={() => setTourOpen(true)}>
              <QuestionIcon size={16} />
              <span>Take the tour</span>
            </button>
          )}
        </div>
      </aside>
      <aside className="dash-sidebar" data-fit>
        <button
          type="button"
          className="icon-button md-side-toggle"
          aria-label={sideHidden ? 'Show menu' : 'Hide menu'}
          aria-expanded={!sideHidden}
          onClick={toggleSide}
        >
          <SidebarSimpleIcon size={20} />
        </button>
        <Brand />
        <span className="dash-role">
          {isStaff ? 'Garage team' : isGarage ? 'For garages' : 'For drivers'}
        </span>
        <nav aria-label="Account navigation">
          {nav.filter(([key]) => primary.includes(key)).map((item) => navItem(item))}
          {hiddenDesktop.length > 0 && (
            <button
              type="button"
              className={`dash-more-button${hiddenDesktop.includes(selected) ? ' active' : ''}`}
              aria-haspopup="dialog"
              aria-current={hiddenDesktop.includes(selected) ? 'page' : undefined}
              onClick={() => setMore(true)}
            >
              <span>
                {hiddenDesktop.includes(selected) ? nav.find(([k]) => k === selected)?.[2] : 'More'}
              </span>
              <CaretDownIcon
                className="dash-more-caret"
                size={14}
                weight="bold"
                aria-hidden="true"
              />
              {hiddenDesktop.reduce((n, k) => n + notificationCount(k), 0) > 0 ? (
                <span className="dash-nav-badge">
                  {Math.min(
                    hiddenDesktop.reduce((n, k) => n + notificationCount(k), 0),
                    99,
                  )}
                </span>
              ) : (
                hiddenDesktop.some(isNew) && <span className="dash-new-dot" aria-label="New" />
              )}
            </button>
          )}
        </nav>
        <div className="dash-account">
          <span data-lang-switch />
          <Bell user={user} onFeed={setNotificationFeed} />
          <Avatar name={user.name} photo={user.photo} />
          <ThemeToggle />
          {!isStaff && (
            <button
              type="button"
              className="icon-button dash-help-button"
              aria-label="Start guided tour"
              onClick={() => setTourOpen(true)}
            >
              <QuestionIcon size={20} />
            </button>
          )}
          <button
            type="button"
            className="icon-button dash-feedback-button"
            aria-label="Leave feedback"
            title="Leave feedback"
            onClick={() =>
              open({
                silent: true,
                title: 'Leave feedback',
                note: 'Report a problem or share an idea. The MotoDoc team reads every message.',
                values: { kind: 'problem' },
                fields: [
                  {
                    name: 'kind',
                    label: 'What is it about?',
                    required: true,
                    options: FEEDBACK_KINDS.map(([value, label]) => ({ value, label })),
                  },
                  {
                    name: 'message',
                    label: 'Message',
                    type: 'textarea',
                    required: true,
                    maxLength: 2000,
                  },
                ],
                submit: 'Send feedback',
                save: async (d) => {
                  await api('/feedback', { method: 'POST', body: { ...d, page: `#${selected}` } });
                  toast('Thanks! Your feedback reached the MotoDoc team.');
                },
              })
            }
          >
            <ChatTextIcon size={20} />
          </button>
          <div className="dash-user-name">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button
            aria-label="Log out"
            className="icon-button dash-logout-button"
            onClick={async () => {
              try {
                await act('/auth/logout', {});
                flash('You have been signed out.');
                location.assign('/login');
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            <SignOutIcon size={20} />
          </button>
        </div>
      </aside>
      <main className="dash-main" key={selected}>
        {user.demo && <DemoBar persona={user.demo} />}
        {selected === 'overview' && !isGarage && (
          <header className="md-today">
            <p>
              {new Date().toLocaleDateString(loc(), {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1>Today</h1>
          </header>
        )}
        {!OWN_HEADER.includes(selected) &&
          selected !== 'marketplace' &&
          !(selected === 'memberships' && isGarage) &&
          !(selected === 'customers' && data.customers?.length > 0) &&
          selected !== 'vehicles' && (
            <header className="md-page-head md-generic-head">
              <div>
                <h1>
                  {selected === 'overview'
                    ? `Hello, ${user.name.split(' ')[0]}.`
                    : nav.find((n) => n[0] === selected)?.[2] || 'No access'}
                </h1>
                <p>
                  {selected === 'overview'
                    ? isGarage
                      ? 'A clear view of your garage, and the people who trust it.'
                      : 'Your car care, clearly organised.'
                    : selected === 'bookings'
                      ? 'From your next appointment to the last repair.'
                      : selected === 'memberships'
                        ? 'Good things from a garage you know.'
                        : selected === 'invoices'
                          ? 'Your service costs, all in one place.'
                          : selected === 'reminders'
                            ? 'A little help remembering what’s next.'
                            : selected === 'notifications'
                              ? 'Every update that needs your attention, in one place.'
                              : selected === 'plan'
                                ? 'Free or Pro: pick what suits you.'
                                : selected === 'recommendations'
                                  ? 'What each of your cars needs next, and why.'
                                  : selected === 'inspections'
                                    ? 'Katsastus dates and reminders for your cars.'
                                    : selected === 'assistant'
                                      ? 'Quick answers about your car and MotoDoc, any time.'
                                      : selected === 'refer'
                                        ? 'Bring people you trust to MotoDoc.'
                                        : selected === 'fuel-day'
                                          ? 'Free fuel from MotoDoc at a partner station, one day only.'
                                          : selected === 'marketplace'
                                            ? 'Emergency help from nearby garages, with prices up front.'
                                            : selected === 'team'
                                              ? 'Who works with you, and what each person can see and do.'
                                              : selected === 'no-access'
                                                ? 'This part of the garage account isn’t shared with you.'
                                                : 'Keep the details that matter together.'}
                </p>
              </div>
            </header>
          )}
        {error && (
          <div role="alert" className="dash-error">
            {error}
            <button
              className="dash-text-button"
              onClick={() => reload().catch((e) => setError(e.message))}
            >
              Try again
            </button>
          </div>
        )}

        {selected === 'overview' && (
          <>
            {!isGarage && <SetupChecklist user={user} data={data} navigate={navigate} />}
            {isGarage && (
              <GarageHome
                data={data}
                allowed={allowed}
                navigate={navigate}
                feed={notificationFeed}
                onSchedule={scheduleForCustomer}
                onOpen={openDetails}
                top={
                  <>
                    <AvailabilityCard canEdit={allowed('bookings')} />
                    {!isStaff && <SetupChecklist user={user} data={data} navigate={navigate} />}
                  </>
                }
                news={garageNews}
              />
            )}
            {!isGarage &&
              (() => {
                // Driver home, laid out like the reference app: fuel banner, a rating prompt,
                // then Upcoming and Needs attention beside Your cars and Recent services.
                const offer = fuelOffer(data);
                const rate = data.bookings.find((b) => b.review_due);
                const upcoming = data.bookings
                  .filter(
                    (b) =>
                      ['pending', 'confirmed'].includes(b.status) &&
                      Date.parse(b.starts_at) > Date.now(),
                  )
                  .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
                const working = data.bookings.filter(
                  (b) =>
                    b.status === 'confirmed' &&
                    ['in_progress', 'finished', 'ready_for_pickup'].includes(b.stage),
                );
                const unpaid = (data.invoices || []).filter(
                  (i) => i.state === 'unpaid' || i.state === 'overdue',
                );
                const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
                const winter =
                  [10, 11].includes(
                    Number(
                      new Date().toLocaleDateString('en-CA', {
                        timeZone: 'Europe/Helsinki',
                        month: 'numeric',
                      }),
                    ),
                  ) && data.vehicles.length > 0;
                // [target, title, detail, tone]
                const items = [
                  ...(unpaid.length
                    ? [
                        [
                          'invoices',
                          `${unpaid.length} unpaid ${unpaid.length === 1 ? 'invoice' : 'invoices'}`,
                          euro(unpaid.reduce((s, i) => s + i.totals.total, 0)),
                          unpaid.some((i) => i.state === 'overdue') ? 'late' : 'soon',
                        ],
                      ]
                    : []),
                  ...data.vehicles.flatMap((v) =>
                    deadlinesOf(v)
                      .filter((d) => d.days <= 30)
                      .map((d) => [
                        'vehicles',
                        deadlineText(d),
                        `${v.make} ${v.model} · ${v.registration}`,
                        d.days < 0 ? 'late' : 'soon',
                      ]),
                  ),
                  ...data.reminders
                    .filter((r) => !r.done && r.due_date <= soon)
                    .slice(0, 3)
                    .map((r) => [
                      'reminders',
                      r.title,
                      [r.registration, date(r.due_date)].filter(Boolean).join(' · '),
                      r.due_date < new Date().toISOString().slice(0, 10) ? 'late' : 'soon',
                    ]),
                  ...(winter
                    ? [['garages', 'Winter tyre season', 'Book a tyre change', 'info']]
                    : []),
                ];
                const recent = (data['service-history'] || []).slice(0, 3);
                const head = (title, target, count = 0) => (
                  <div className="md-card-head">
                    <h2>
                      {title}
                      {count > 0 && <span className="md-count">{count}</span>}
                    </h2>
                    {target && <a href={`#${target}`}>View all</a>}
                  </div>
                );
                const empty = (text, action) => (
                  <div className="md-card-empty">
                    <p>{text}</p>
                    {action}
                  </div>
                );
                return (
                  <>
                    {offer && !offer.pass && (
                      <a className="md-fuel" href="#fuel-day">
                        <span className="md-fuel-icon">
                          <GasPumpIcon size={22} />
                        </span>
                        <span className="md-fuel-text">
                          <strong>
                            <span>Fuel Day</span>
                            {' · '}
                            <span>{`${euro(offer.day.amount_cents)} of fuel on us`}</span>
                          </strong>
                          <small>
                            {`${offer.day.station_name} · `}
                            <span>{`${offer.day.places_left} places left`}</span>
                          </small>
                        </span>
                        <span className="md-fuel-button">Get your pass</span>
                      </a>
                    )}
                    {working.slice(0, 2).map((b) => {
                      const step = STAGES.findIndex(([k]) => k === b.stage);
                      return (
                        <a className="dash-tile dash-tracker" href="#bookings" key={b.id}>
                          <span className="eyebrow">
                            {b.stage === 'ready_for_pickup'
                              ? 'Ready for pickup'
                              : b.stage === 'finished'
                                ? 'Work finished'
                                : 'Repair in progress'}
                          </span>
                          <strong>{`${b.service} · ${b.garage_name}`}</strong>
                          <div className="dash-tracker-bar" aria-hidden="true">
                            {STAGES.map(([k], i) => (
                              <span key={k} className={i <= step ? 'done' : ''} />
                            ))}
                          </div>
                          <small>
                            {b.stage === 'ready_for_pickup' && b.pickup_at
                              ? `Pick up from ${time(b.pickup_at)}`
                              : `${b.make} ${b.model} · ${b.registration}`}
                          </small>
                        </a>
                      );
                    })}
                    {rate && (
                      <section className="md-card md-rate">
                        {head('Rate your latest service')}
                        <ul className="md-list">
                          <li>
                            <span className="md-row-icon tone-amber">
                              <StarIcon size={16} />
                            </span>
                            <span className="md-row-text">
                              <strong>{rate.service}</strong>
                              <small>{`${rate.garage_name} · ${date(rate.starts_at)}`}</small>
                            </span>
                            <a className="md-rate-button" href="#bookings">
                              Rate
                            </a>
                          </li>
                        </ul>
                      </section>
                    )}
                    <div className="md-home-grid">
                      <section className="md-card md-span-2">
                        {head('Upcoming', 'bookings')}
                        {upcoming.length ? (
                          <ul className="md-list">
                            {upcoming.slice(0, 3).map((b) => (
                              <li key={b.id}>
                                <a href="#bookings">
                                  <span
                                    className={`md-row-icon${b.status === 'confirmed' ? ' tone-green' : ''}`}
                                  >
                                    <CalendarCheckIcon size={16} />
                                  </span>
                                  <span className="md-row-text">
                                    <strong>{b.service}</strong>
                                    <small>{`${b.garage_name} · ${time(b.starts_at)}`}</small>
                                  </span>
                                  <JobStatus booking={b} />
                                  <CaretRightIcon className="md-row-caret" size={16} />
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          empty(
                            'No upcoming bookings.',
                            <button className="button button-small" onClick={() => book()}>
                              Book a service <ArrowRightIcon size={16} />
                            </button>,
                          )
                        )}
                      </section>
                      <section className="md-card">
                        {head('Your cars', 'vehicles')}
                        {data.vehicles.length ? (
                          <ul className="md-list">
                            {data.vehicles.slice(0, 3).map((v) => (
                              <li key={v.id}>
                                <a href="#vehicles" onClick={() => setCarDetail(v.id)}>
                                  <span className="md-row-icon tone-green">
                                    <CarIcon size={16} />
                                  </span>
                                  <span className="md-row-text">
                                    <strong>{`${v.make} ${v.model}`}</strong>
                                    <small>
                                      {[v.year, v.registration].filter(Boolean).join(' · ')}
                                    </small>
                                  </span>
                                  <CaretRightIcon className="md-row-caret" size={16} />
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          empty(
                            'No cars yet.',
                            <button className="button button-small" onClick={() => changeVehicle()}>
                              Add your first vehicle
                            </button>,
                          )
                        )}
                      </section>
                      <section className="md-card md-span-2">
                        {head('Needs attention', '', items.length)}
                        {items.length ? (
                          <ul className="md-list">
                            {items.map(([target, title, detail, tone]) => (
                              <li key={`${target}-${title}-${detail}`}>
                                <a href={`#${target}`}>
                                  <span
                                    className={`md-row-icon tone-${tone === 'late' ? 'red' : tone === 'soon' ? 'amber' : 'green'}`}
                                  >
                                    {tone === 'info' ? (
                                      <SnowflakeIcon size={16} />
                                    ) : (
                                      <WarningCircleIcon size={16} />
                                    )}
                                  </span>
                                  <span className="md-row-text">
                                    <strong>{title}</strong>
                                    <small>{detail}</small>
                                  </span>
                                  {tone !== 'info' && (
                                    <span
                                      className={`md-row-tag tone-${tone === 'late' ? 'red' : 'amber'}`}
                                    >
                                      {tone === 'late' ? 'Overdue' : 'Soon'}
                                    </span>
                                  )}
                                  <CaretRightIcon className="md-row-caret" size={16} />
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          empty('Nothing needs your attention right now.')
                        )}
                      </section>
                      <section className="md-card">
                        {head('Recent services', 'history')}
                        {recent.length ? (
                          <ul className="md-list">
                            {recent.map((r) => (
                              <li key={r.id}>
                                <a href="#history">
                                  <span className="md-row-icon">
                                    <ClockCounterClockwiseIcon size={16} />
                                  </span>
                                  <span className="md-row-text">
                                    <strong>{r.service}</strong>
                                    <small>{`${r.garage_name} · ${date(r.performed_at)}`}</small>
                                  </span>
                                  {r.cost_cents != null && (
                                    <span className="md-row-value">{euro(r.cost_cents)}</span>
                                  )}
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          empty('No services yet.')
                        )}
                      </section>
                    </div>
                    {whatsNew}
                  </>
                );
              })()}
          </>
        )}

        {selected === 'vehicles' && data.vehicles.find((v) => v.id === carDetail) && (
          <CarDetail
            vehicle={data.vehicles.find((v) => v.id === carDetail)}
            history={data['service-history']}
            onBack={() => setCarDetail('')}
            onEdit={() => changeVehicle(data.vehicles.find((v) => v.id === carDetail))}
            onRemove={() => {
              const v = data.vehicles.find((x) => x.id === carDetail);
              open({
                title: 'Remove this vehicle?',
                note: `${v.make} ${v.model} · ${v.registration}. Its service history, bookings and invoices are kept. You’ll still find them in Service history.`,
                submit: 'Remove',
                save: async () => {
                  await act(`/vehicles/${v.id}`, {}, 'DELETE');
                  setCarDetail('');
                },
              });
            }}
          />
        )}
        {selected === 'vehicles' && !data.vehicles.find((v) => v.id === carDetail) && (
          <>
            <div className="md-page-head md-narrow">
              <div>
                <h1>My cars</h1>
              </div>
              <button type="button" className="md-primary" onClick={() => changeVehicle()}>
                <PlusIcon size={16} weight="bold" /> Add vehicle
              </button>
            </div>
            {data.vehicles.length ? (
              <ul className="md-cars">
                {data.vehicles.map((v) => {
                  const next = deadlinesOf(v)[0];
                  return (
                    <li key={v.id}>
                      <button
                        type="button"
                        className="md-car-main"
                        onClick={() => setCarDetail(v.id)}
                      >
                        <span className="md-car-icon">
                          <CarIcon size={24} />
                        </span>
                        <span className="md-car-text">
                          <strong>{`${v.make} ${v.model}`}</strong>
                          <span>{[v.year, v.registration].filter(Boolean).join(' • ')}</span>
                          <small>
                            {[`${v.mileage.toLocaleString(loc())} km`, FUEL[v.fuel_type]]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </span>
                        {next && (
                          <span
                            className={`md-car-due ${next.days < 0 ? 'late' : next.days <= 30 ? 'soon' : 'ok'}`}
                          >
                            {deadlineText(next)}
                          </span>
                        )}
                      </button>
                      <div className="md-car-actions">
                        <button
                          type="button"
                          aria-label="Details"
                          title="Details"
                          onClick={() => setCarDetail(v.id)}
                        >
                          <EyeIcon size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label="Edit"
                          title="Edit"
                          onClick={() => changeVehicle(v)}
                        >
                          <PencilSimpleIcon size={18} />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          aria-label="Remove"
                          title="Remove"
                          onClick={() =>
                            confirm(
                              'Remove this vehicle?',
                              `${v.make} ${v.model} · ${v.registration}. Its service history, bookings and invoices are kept. You’ll still find them in Service history.`,
                              `/vehicles/${v.id}`,
                              {},
                              'DELETE',
                            )
                          }
                        >
                          <TrashIcon size={18} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty
                icon={CarIcon}
                title="Your garage starts here"
                action={
                  <button className="button button-small" onClick={() => changeVehicle()}>
                    Add your first vehicle <ArrowRightIcon size={16} />
                  </button>
                }
              >
                Add your first car to keep its details and service records together.
              </Empty>
            )}
            {data.archivedVehicles?.length > 0 && (
              <>
                <div className="dash-section-heading">
                  <h2>Removed vehicles</h2>
                </div>
                <div className="dash-list">
                  {data.archivedVehicles.map((v) => (
                    <article className="dash-row" key={v.id}>
                      <div className="dash-row-body">
                        <div className="dash-row-title">
                          <h3>{`${v.make} ${v.model} · ${v.registration}`}</h3>
                          <span className="mem-pill">Vehicle removed</span>
                        </div>
                        <p>Its service history, bookings and invoices are kept.</p>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {selected === 'garages' &&
          (() => {
            const found = data.garages
              .filter(garageMatch)
              .sort((a, b) => (here?.point ? (kmTo(a) ?? Infinity) - (kmTo(b) ?? Infinity) : 0));
            const memberOf = (g) =>
              data.memberships?.some((m) => m.status === 'active' && m.garage_id === g.id);
            return (
              <div className="md-find">
                <header className="md-page-head">
                  <div>
                    <h1>Find a garage</h1>
                    <p>Browse trusted garages near you. Book a service or become a member.</p>
                  </div>
                </header>
                <div className="md-find-tools">
                  <label className="md-search md-find-search">
                    <MagnifyingGlassIcon size={16} aria-hidden="true" />
                    <input
                      type="search"
                      placeholder="Search for a service, garage or city"
                      aria-label="Search services and garages"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                <div className="md-chips md-scroll-x" role="group" aria-label="Filter garages">
                  <button
                    type="button"
                    className={here?.point ? 'active' : ''}
                    aria-pressed={!!here?.point}
                    onClick={() => (here?.point ? setHere(null) : nearMe())}
                  >
                    <MapPinIcon size={14} /> {here?.busy ? 'Finding you…' : 'Near me'}
                  </button>
                  <button
                    type="button"
                    className={garageFilter.open ? 'active' : ''}
                    aria-pressed={garageFilter.open}
                    onClick={() => setGarageFilter({ ...garageFilter, open: !garageFilter.open })}
                  >
                    Open now
                  </button>
                  {SPECIALIZATIONS.map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      className={garageFilter.spec === key ? 'active' : ''}
                      aria-pressed={garageFilter.spec === key}
                      onClick={() =>
                        setGarageFilter({
                          ...garageFilter,
                          spec: garageFilter.spec === key ? '' : key,
                        })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="md-muted md-find-count">
                  {`${found.length} ${found.length === 1 ? 'garage' : 'garages'}${here?.point ? ' · Nearest first' : ''}`}
                </p>
                {here?.error && <p className="mk-note">{here.error}</p>}
                {found.length ? (
                  <ul className="md-find-grid">
                    {found.map((g) => {
                      const term = search.trim().toLowerCase();
                      const hit = (x) => !!term && x.name.toLowerCase().includes(term);
                      // Services that match the search come first, so they aren't hidden under "+ more".
                      const services = [
                        ...(g.menu?.length ? g.menu : g.services.map((name) => ({ name }))),
                      ].sort((a, b) => hit(b) - hit(a));
                      return (
                        <li key={g.id} className="md-card md-find-card">
                          <button
                            type="button"
                            className="md-find-main"
                            onClick={() => showGarage(g)}
                          >
                            <span className="md-find-top">
                              <span className="md-find-name">
                                <strong>{g.name}</strong>
                                <small>
                                  <MapPinIcon size={12} />
                                  <span>
                                    {g.address && g.city && g.address.includes(g.city)
                                      ? g.address
                                      : [g.address, g.city].filter(Boolean).join(', ')}
                                  </span>
                                  {kmTo(g) != null && <span>{` · ${distanceText(kmTo(g))}`}</span>}
                                </small>
                              </span>
                              {memberOf(g) ? (
                                <span className="md-find-badge">
                                  <CheckCircleIcon size={12} /> Member
                                </span>
                              ) : (
                                g.verification === 'verified' && (
                                  <span className="md-find-badge is-soft">Verified</span>
                                )
                              )}
                            </span>
                            <span className="md-find-mid">
                              <span className="md-find-stars">
                                {[1, 2, 3, 4, 5].map((i) => (
                                  <StarIcon
                                    key={i}
                                    size={14}
                                    weight="fill"
                                    className={
                                      g.review_count > 0 && i <= Math.round(g.rating) ? 'on' : ''
                                    }
                                  />
                                ))}
                                <small>
                                  {g.review_count > 0
                                    ? `${g.rating.toFixed(1)} (${g.review_count})`
                                    : 'No reviews yet'}
                                </small>
                              </span>
                              <span
                                className={`md-find-open ${g.open_now && g.online ? 'is-open' : ''}`}
                              >
                                {!g.online
                                  ? 'Not taking bookings'
                                  : g.open_now
                                    ? 'Open now'
                                    : 'Closed now'}
                              </span>
                            </span>
                            {(g.hourly_rate || g.member_rate) && (
                              <span className="md-find-rates">
                                {g.hourly_rate && (
                                  <span className="md-find-rate">
                                    <span>Normal hourly</span>
                                    <span>{` · €${g.hourly_rate}/h`}</span>
                                  </span>
                                )}
                                {g.member_rate && (
                                  <span className="md-find-member">
                                    <span>Member hourly</span>
                                    <span>{` €${g.member_rate}/h`}</span>
                                  </span>
                                )}
                              </span>
                            )}
                            <span className="md-find-tags">
                              {services.slice(0, 4).map((x) => (
                                <span key={x.name}>{x.name}</span>
                              ))}
                              {services.length > 4 && (
                                <small>{`+${services.length - 4} more`}</small>
                              )}
                            </span>
                          </button>
                          <div className="md-find-actions">
                            <button className="md-primary md-small" onClick={() => book(g)}>
                              {data.vehicles.length ? 'Book a service' : 'Add a vehicle to book'}
                            </button>
                            <button className="md-ghost md-small" onClick={() => showGarage(g)}>
                              Details
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Empty
                    icon={StorefrontIcon}
                    title={search ? 'No matching garages' : 'No garages listed yet'}
                    action={
                      search && (
                        <button className="button button-small" onClick={() => setSearch('')}>
                          Show all garages
                        </button>
                      )
                    }
                  >
                    {search
                      ? 'Try a different name or service.'
                      : 'Garage owners can create an account and publish their profile in this local app.'}
                  </Empty>
                )}
              </div>
            );
          })()}

        {selected === 'services' && <ServicesPanel open={open} canEdit={allowed('services')} />}
        {selected === 'team' && <TeamPanel open={open} user={user} />}
        {selected === 'notifications' && (
          <NotificationsPage
            feed={notificationFeed}
            onSeen={() =>
              setNotificationFeed((current) => ({
                ...current,
                unread: 0,
                seen_at: new Date().toISOString(),
                counts: {},
              }))
            }
          />
        )}
        {selected === 'fuel-day' && <DriverFuelDay data={data} open={open} reload={reload} />}
        {selected === 'marketplace' &&
          (isGarage ? (
            <GarageMarketplace open={open} data={data} />
          ) : (
            <DriverMarketplace data={data} user={user} open={open} reload={reload} />
          ))}
        {selected === 'no-access' && <NoAccess />}

        {selected === 'analytics' && <AnalyticsPanel data={data} />}

        {selected === 'jobs' &&
          (() => {
            // Jobs, laid out like the reference app: four counts, then each stage as a card
            // of job rows with a progress bar, the stage, chat and the next step.
            const JOB_STAGES = [
              ['confirmed', 'Booked'],
              ['in_progress', 'Started'],
              ['finished', 'Finished'],
              ['ready', 'Ready for pickup'],
            ];
            const groups = JOB_STAGES.map(([state, label]) => [
              state,
              label,
              data.bookings
                .filter((b) => b.state === state)
                .sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1)),
            ]);
            const count = (state) => groups.find(([k]) => k === state)[2].length;
            const active = count('confirmed') + count('in_progress') + count('finished');
            return (
              <div className="md-jobs">
                <header className="md-page-head">
                  <div>
                    <h1>Jobs</h1>
                    <p>
                      Every approved appointment as a live job. Update progress and message the
                      customer.
                    </p>
                  </div>
                </header>
                <div className="md-gh-stats">
                  {[
                    [WrenchIcon, 'Active jobs', active],
                    [CheckCircleIcon, 'Finished', count('finished')],
                    [CalendarBlankIcon, 'Booked', count('confirmed')],
                    [CarIcon, 'Ready for pickup', count('ready')],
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
                {groups.some(([, , list]) => list.length) ? (
                  groups
                    .filter(([, , list]) => list.length)
                    .map(([state, label, list]) => {
                      const pct =
                        ((JOB_STAGES.findIndex(([k]) => k === state) + 1) / JOB_STAGES.length) *
                        100;
                      return (
                        <section key={state} className="md-jobs-group">
                          <h2 className="md-rem-label">{label}</h2>
                          <ul className="md-card md-jobs-list">
                            {list.map((b) => (
                              <li key={b.id}>
                                <div className="md-jobs-main">
                                  <p className="md-jobs-title">
                                    <strong>{b.service}</strong>
                                    <span>{` · ${b.driver_name} — ${b.make} ${b.model} · ${b.registration}`}</span>
                                  </p>
                                  <small>
                                    <ClockIcon size={12} />
                                    <span>{time(b.starts_at)}</span>
                                  </small>
                                  <span className="md-jobs-bar">
                                    <span style={{ width: `${pct}%` }} />
                                  </span>
                                </div>
                                <JobStatus booking={b} isGarage={isGarage} />
                                <div className="md-jobs-actions">
                                  <button
                                    type="button"
                                    className="md-icon-button md-jobs-chat"
                                    aria-label="Messages"
                                    title={
                                      b.chat_open
                                        ? 'Messages'
                                        : 'Chat closed 24 hours after the repair'
                                    }
                                    disabled={!b.chat_open}
                                    onClick={() => messageBooking(b)}
                                  >
                                    <ChatCircleIcon size={17} />
                                  </button>
                                  {jobActions(b, {
                                    isGarage,
                                    open,
                                    act,
                                    quick: quickAction,
                                    details: () => openDetails(b),
                                    rebook: () => navigate('garages'),
                                  }).map(([label, onClick, tone]) => (
                                    <button
                                      key={label}
                                      type="button"
                                      className={
                                        tone === 'primary'
                                          ? 'md-primary md-small'
                                          : tone === 'danger'
                                            ? 'md-link md-jobs-danger'
                                            : 'md-ghost md-small'
                                      }
                                      onClick={onClick}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </section>
                      );
                    })
                ) : (
                  <Empty
                    icon={ListChecksIcon}
                    title="No approved jobs yet"
                    action={go('bookings', 'Go to bookings')}
                  >
                    Approve a booking request to start one.
                  </Empty>
                )}
              </div>
            );
          })()}

        {selected === 'profile' &&
          (() => {
            // Workshop profile, laid out like the reference app: a details card, contact cards,
            // then services and rates.
            const g = data['garage/profile'];
            const place =
              g.city && !(g.address || '').includes(g.city)
                ? [g.address, g.city].filter(Boolean).join(', ')
                : g.address;
            const specs = [
              g.main_focus,
              ...(g.specializations || []).filter((k) => k !== g.main_focus),
            ].filter(Boolean);
            const fields = [
              ['Workshop name', g.name],
              ['Contact person', g.mechanic_name],
              ['Phone', g.phone],
              ['Address', place],
              ['Business ID (Y-tunnus)', g.business_id],
              [
                'Visibility',
                g.published ? 'Listed in this MotoDoc app' : 'Draft — only you can see it',
              ],
            ];
            return (
              <div className="md-prof">
                <header className="md-page-head">
                  <div>
                    <h1>Workshop profile</h1>
                    <p>How drivers see your workshop across MotoDoc.</p>
                  </div>
                  <button type="button" className="md-ghost" onClick={profile}>
                    <PencilSimpleIcon size={16} /> Edit profile
                  </button>
                </header>
                <section className="md-card md-prof-main">
                  <div className="md-prof-id">
                    <span className="md-prof-avatar">{(g.name || '?').charAt(0)}</span>
                    <div>
                      <strong>{g.name}</strong>
                      <small>
                        <StorefrontIcon size={12} /> Garage owner
                      </small>
                    </div>
                    <Status>{g.published ? 'listed' : 'draft'}</Status>
                  </div>
                  <dl className="md-prof-fields">
                    {fields.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value || '—'}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="md-prof-about">
                    <dt>About the workshop</dt>
                    <dd>{g.description || 'Tell drivers about your garage.'}</dd>
                  </div>
                </section>
                <div className="md-prof-contacts">
                  {[
                    [EnvelopeSimpleIcon, 'Email', user.email],
                    [PhoneIcon, 'Phone', g.phone],
                    [MapPinIcon, 'Address', place],
                  ].map(([Icon, label, value]) => (
                    <div key={label} className="md-card md-prof-contact">
                      <span>
                        <Icon size={16} /> {label}
                      </span>
                      <p>{value || '—'}</p>
                    </div>
                  ))}
                </div>
                <section className="md-card md-prof-rates">
                  <div className="md-prof-rates-head">
                    <h2>Services & rate</h2>
                    <div>
                      <button type="button" className="md-ghost md-small" onClick={workshop}>
                        Edit workshop details
                      </button>
                      <button type="button" className="md-ghost md-small" onClick={contact}>
                        Edit contact details
                      </button>
                    </div>
                  </div>
                  <dl className="md-prof-fields">
                    <div>
                      <dt>Hourly rate</dt>
                      <dd>{g.hourly_rate ? `${g.hourly_rate} €/h` : '—'}</dd>
                    </div>
                    <div>
                      <dt>Member hourly rate</dt>
                      <dd>{g.member_rate ? `${g.member_rate} €/h` : '—'}</dd>
                    </div>
                    <div>
                      <dt>Services offered</dt>
                      <dd className="md-prof-chips">
                        {g.services.map((x) => (
                          <span key={x}>{x}</span>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt>Specialisations</dt>
                      <dd className="md-prof-chips">
                        {specs.length ? specs.map((k) => <span key={k}>{specLabel(k)}</span>) : '—'}
                      </dd>
                    </div>
                  </dl>
                  <p className="md-prof-note">
                    Listing your profile makes it visible to drivers. They can book free hours
                    inside your opening hours, which you set on the Overview page.
                  </p>
                </section>
              </div>
            );
          })()}

        {selected === 'bookings' &&
          (() => {
            // Bookings, laid out like the reference app: a page title with the main action,
            // what needs you first, then every appointment with status filters and calendar views.
            const action = data.bookings.filter((b) =>
              isGarage ? b.state === 'waiting' : b.state === 'needs_approval' || b.review_due,
            );
            const rest = data.bookings
              .filter((b) => !action.includes(b))
              .sort((a, b) => {
                const open = (x) => ['pending', 'confirmed'].includes(x.status);
                if (open(a) !== open(b)) return open(a) ? -1 : 1;
                return open(a)
                  ? Date.parse(a.starts_at) - Date.parse(b.starts_at)
                  : Date.parse(b.starts_at) - Date.parse(a.starts_at);
              });
            const filters = [
              ['all', 'All'],
              ['pending', 'Pending'],
              ['confirmed', 'Confirmed'],
              ['completed', 'Completed'],
              ['cancelled', 'Cancelled'],
            ]
              .map(([key, label]) => [
                key,
                label,
                key === 'all' ? rest.length : rest.filter((b) => stateKind(b) === key).length,
              ])
              .filter(([key, , n]) => key !== 'pending' || n > 0);
            const shown =
              bookingFilter === 'all' ? rest : rest.filter((b) => stateKind(b) === bookingFilter);
            return (
              <div className="md-bookings">
                <div className="md-page-head">
                  <div>
                    <h1>{isGarage ? 'Bookings' : 'My bookings'}</h1>
                    <p>
                      {isGarage
                        ? 'Requests, appointments and your calendar in one place.'
                        : 'Track your requests, confirmed times and repair progress.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="md-primary"
                    onClick={() => (isGarage ? scheduleForCustomer() : book())}
                  >
                    <PlusIcon size={16} weight="bold" />
                    {isGarage ? 'Schedule appointment' : 'Book a service'}
                  </button>
                </div>
                {action.length > 0 && (
                  <section className="md-bk-section">
                    <h2>
                      {isGarage
                        ? `Incoming requests (${action.length})`
                        : `Needs your action (${action.length})`}
                    </h2>
                    {rows(action)}
                  </section>
                )}
                <section className="md-bk-section">
                  <div className="md-bk-head">
                    <h2>Appointments</h2>
                    <div className="md-seg" role="tablist" aria-label="Bookings view">
                      {[
                        ['list', 'List', ListBulletsIcon],
                        ['week', 'Week', CalendarBlankIcon],
                        ['month', 'Month', CalendarDotsIcon],
                      ].map(([key, label, Icon]) => (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={bookingView === key}
                          className={bookingView === key ? 'active' : ''}
                          onClick={() => setBookingView(key)}
                        >
                          <Icon size={14} />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {bookingView === 'week' ? (
                    <WeekView bookings={data.bookings} details={openDetails} />
                  ) : bookingView === 'month' ? (
                    <MonthView bookings={data.bookings} details={openDetails} />
                  ) : data.bookings.length ? (
                    <>
                      <div className="md-chips" role="group" aria-label="Filter appointments">
                        {filters.map(([key, label, n]) => (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={bookingFilter === key}
                            className={bookingFilter === key ? 'active' : ''}
                            onClick={() => setBookingFilter(key)}
                          >
                            {key === 'all' ? label : `${label} (${n})`}
                          </button>
                        ))}
                      </div>
                      {shown.length ? (
                        rows(shown)
                      ) : (
                        <p className="md-bk-none">No appointments here.</p>
                      )}
                    </>
                  ) : (
                    <Empty
                      icon={CalendarBlankIcon}
                      title="No bookings yet"
                      action={
                        isGarage
                          ? go('profile', 'Check your public profile')
                          : go('garages', 'Find a garage')
                      }
                    >
                      Your service requests and confirmations will appear here.
                    </Empty>
                  )}
                </section>
              </div>
            );
          })()}

        {selected === 'history' && (
          <HistoryPanel
            records={data['service-history']}
            isGarage={isGarage}
            action={
              isGarage &&
              allowed('records') &&
              data.customers?.length > 0 && (
                <button
                  className="md-primary"
                  onClick={() =>
                    recordDialog(open, data.customers, data['garage/profile']?.services || [])
                  }
                >
                  <PlusIcon size={16} weight="bold" /> New record
                </button>
              )
            }
            empty={
              <Empty
                icon={ClockCounterClockwiseIcon}
                title="Every service tells a story"
                action={
                  isGarage ? go('bookings', 'View bookings') : go('garages', 'Book a service')
                }
              >
                When a garage completes a booking, its service record appears here automatically.
              </Empty>
            }
          />
        )}

        {selected === 'customers' &&
          (data.customers.length ? (
            <CustomersPanel
              customers={data.customers}
              bookings={data.bookings}
              open={open}
              act={act}
              services={data['garage/profile']?.services || []}
              canRecord={allowed('records')}
              canInvite={allowed('memberships')}
            />
          ) : (
            <Empty
              icon={UsersIcon}
              title="Your customers, connected"
              action={go('profile', 'Check your public profile')}
            >
              Drivers who book with your garage will appear here.
            </Empty>
          ))}
        {selected === 'reviews' && <ReviewsPanel open={open} />}
        {selected === 'assistant' && (
          <AssistantPanel role={user.role} navigate={navigate} book={() => book()} />
        )}
        {selected === 'messages' && (
          <div className="md-page-head">
            <div>
              <h1>Messages</h1>
            </div>
          </div>
        )}
        {selected === 'messages' && (
          <MessagesPanel
            bookings={data.bookings}
            messages={data.messages}
            user={user}
            isGarage={isGarage}
            send={async (b, body) => {
              await act(`/bookings/${b.id}/messages`, { body });
              await reload();
            }}
          />
        )}
        {selected === 'mechanic' && (
          <MyMechanic
            data={data}
            book={book}
            chat={messageBooking}
            navigate={navigate}
            showGarage={showGarage}
          />
        )}

        {selected === 'memberships' &&
          (isGarage ? (
            <GarageMemberships data={data} open={open} user={user} />
          ) : (
            <DriverMemberships data={data} open={open} navigate={navigate} reload={reload} />
          ))}

        {selected === 'invoices' && (
          <InvoicesPanel
            invoices={data.invoices}
            bookings={data.bookings}
            isGarage={isGarage}
            reload={reload}
            payLater={<PayLaterCard invoices={data.invoices} />}
          />
        )}
        {selected === 'plan' && <PlanPanel open={open} />}
        {selected === 'recommendations' && <RecommendationsPanel navigate={navigate} />}
        {selected === 'inspections' && <InspectionsPanel open={open} />}
        {selected === 'refer' && <ReferPanel user={user} />}

        {selected === 'reminders' &&
          (() => {
            const addReminder = () =>
              open({
                title: 'Add a reminder',
                note: 'Reminders appear in your notifications a week before the date.',
                values: { type: 'other' },
                fields: [
                  {
                    name: 'title',
                    label: 'What would you like to remember?',
                    required: true,
                    maxLength: 160,
                  },
                  {
                    name: 'type',
                    label: 'Type',
                    required: true,
                    options: REMINDER_TYPES.map(([value, label]) => ({ value, label })),
                  },
                  { name: 'due_date', label: 'Date', type: 'date', required: true },
                  ...(!isGarage && data.vehicles?.length
                    ? [
                        {
                          name: 'vehicle_id',
                          label: 'Car (optional)',
                          options: data.vehicles.map((v) => ({
                            value: v.id,
                            label: `${v.make} ${v.model} · ${v.registration}`,
                          })),
                        },
                      ]
                    : []),
                  { name: 'note', label: 'Note (optional)', type: 'textarea', maxLength: 500 },
                ],
                save: (d) =>
                  act('/reminders', {
                    title: d.title,
                    type: d.type,
                    due_date: d.due_date,
                    note: d.note || '',
                    ...(d.vehicle_id ? { vehicle_id: d.vehicle_id } : {}),
                  }),
              });
            const today = new Date(new Date().toDateString());
            const upcoming = data.reminders.filter((r) => !r.done);
            const past = data.reminders.filter((r) => r.done);
            const remIcon = (type) =>
              type === 'inspection'
                ? CalendarCheckIcon
                : type === 'insurance'
                  ? ShieldCheckIcon
                  : type === 'tax'
                    ? ReceiptIcon
                    : type === 'oil' || type === 'tyres'
                      ? CarIcon
                      : BellIcon;
            const remove = (r) =>
              open({
                title: 'Delete this reminder?',
                note: r.title,
                submit: 'Delete',
                save: () => act(`/reminders/${r.id}`, {}, 'DELETE'),
              });
            return (
              <div className="md-narrow md-rem">
                <header className="md-page-head">
                  <div>
                    <h1>Reminders</h1>
                    <p>A little help remembering what’s next.</p>
                  </div>
                  <button className="md-primary" onClick={addReminder}>
                    <PlusIcon size={16} weight="bold" /> Add reminder
                  </button>
                </header>
                {!data.reminders.length ? (
                  <Empty icon={BellIcon} title="One less thing to remember">
                    Add inspection dates, insurance renewals, or your next tyre change.
                  </Empty>
                ) : (
                  <>
                    {upcoming.length > 0 && (
                      <section className="md-rem-section">
                        <h2 className="md-rem-label">Upcoming</h2>
                        <ul className="md-rem-list">
                          {upcoming.map((r) => {
                            const Icon = remIcon(r.type);
                            const late = new Date(r.due_date) < today;
                            return (
                              <li key={r.id} className="md-rem-card">
                                <span className="md-rem-icon">
                                  <Icon size={20} />
                                </span>
                                <div className="md-rem-body">
                                  <p className="md-rem-title">
                                    <strong>{r.title}</strong>
                                    <span className="md-rem-tag">
                                      {REMINDER_TYPES.find(([k]) => k === r.type)?.[1] || 'Other'}
                                    </span>
                                    {late && <span className="md-rem-tag is-late">Overdue</span>}
                                  </p>
                                  {r.note && <p className="md-rem-note">{r.note}</p>}
                                  <p className="md-rem-meta">
                                    <span>Due:</span> <span>{date(r.due_date)}</span>
                                    {r.registration && (
                                      <>
                                        <span> • </span>
                                        <span>{r.registration}</span>
                                      </>
                                    )}
                                  </p>
                                </div>
                                <div className="md-rem-actions">
                                  <button
                                    type="button"
                                    className="md-icon-button"
                                    aria-label="Mark done"
                                    title="Mark done"
                                    onClick={() =>
                                      confirm('Complete reminder', r.title, `/reminders/${r.id}`, {
                                        done: true,
                                      })
                                    }
                                  >
                                    <CheckIcon size={17} />
                                  </button>
                                  <button
                                    type="button"
                                    className="md-icon-button"
                                    aria-label="Delete"
                                    title="Delete"
                                    onClick={() => remove(r)}
                                  >
                                    <XIcon size={17} />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    )}
                    {past.length > 0 && (
                      <section className="md-rem-section">
                        <h2 className="md-rem-label">Past</h2>
                        <ul className="md-rem-list is-past">
                          {past.map((r) => (
                            <li key={r.id} className="md-rem-done">
                              <CheckIcon size={16} />
                              <span className="md-rem-done-title">{r.title}</span>
                              <span className="md-rem-done-date">{date(r.due_date)}</span>
                              <button
                                type="button"
                                className="md-link"
                                onClick={() =>
                                  confirm('Reopen reminder', r.title, `/reminders/${r.id}`, {
                                    done: false,
                                  })
                                }
                              >
                                Reopen
                              </button>
                              <button
                                type="button"
                                className="md-icon-button"
                                aria-label="Delete"
                                title="Delete"
                                onClick={() => remove(r)}
                              >
                                <XIcon size={15} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </>
                )}
              </div>
            );
          })()}
        {selected === 'account' && (
          <div className="md-acct">
            <header className="md-page-head">
              <div>
                <h1>{isGarage ? 'Garage settings' : 'Profile settings'}</h1>
                <p>Your account, sign-in and notifications.</p>
              </div>
            </header>
            <section className="md-card md-acct-card">
              <div className="md-acct-id">
                <span className="md-prof-avatar">{(user.name || '?').charAt(0)}</span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
              </div>
              <h3>{isGarage ? 'Garage photo or logo' : 'Profile photo'}</h3>
              <p className="set-hint">
                {isGarage
                  ? 'Shown to drivers on their workshop card and in messages.'
                  : 'Shown to garages you book with and in messages.'}
              </p>
              <PhotoUpload
                user={user}
                onChange={async (message) => {
                  const result = await api('/auth/me');
                  setUser(result.user);
                  await load(result.user);
                  setNotice(message);
                }}
              />
              <h3>Google Sign-In</h3>
              {user.googleLinked ? (
                <p className="set-hint">
                  Connected. You can use Google to sign in to this account.
                </p>
              ) : (
                <>
                  <p className="set-hint">
                    Connect the Google account with the same email address to use it for future
                    sign-ins.
                  </p>
                  <ConnectGoogle
                    onLinked={async () => {
                      const result = await api('/auth/me');
                      setUser(result.user);
                      setNotice('Google Sign-In connected to your account.');
                    }}
                  />
                </>
              )}
            </section>
            <AccountSettings
              user={user}
              onSaved={async () => {
                const result = await api('/auth/me');
                setUser(result.user);
              }}
            />
          </div>
        )}
      </main>
      <nav className="dash-bottom-nav" aria-label="Quick navigation">
        {nav
          .filter(([key]) => quick[key])
          .map(([key, Icon]) => (
            <a href={`#${key}`} aria-current={selected === key ? 'page' : undefined} key={key}>
              <Icon size={22} />
              <span>{quick[key]}</span>
              {notificationCount(key) > 0 && (
                <span className="dash-nav-badge">{Math.min(notificationCount(key), 99)}</span>
              )}
            </a>
          ))}
        <button
          aria-haspopup="dialog"
          aria-current={quick[selected] ? undefined : 'page'}
          onClick={() => setMore(true)}
        >
          <DotsThreeIcon size={22} weight="bold" />
          <span>More</span>
          {hiddenMobile.some(isNew) && <span className="dash-new-dot" aria-label="New" />}
        </button>
      </nav>
      {more && (
        <MoreSheet onClose={() => setMore(false)}>
          <div className="dash-more-groups">
            {grouped(moreKeys).map(([title, items]) => (
              <section key={title} className="dash-more-group">
                <h3>{title}</h3>
                {items.map((item) => navItem(item, 21))}
              </section>
            ))}
          </div>
          <div className="dash-more-footer">
            {!isGarage && (
              <a href="/dashboard">
                <GaugeIcon size={21} />
                Car dashboard
              </a>
            )}
            <button onClick={logout}>
              <SignOutIcon size={21} />
              Log out
            </button>
          </div>
        </MoreSheet>
      )}
      {tourOpen && !isStaff && (
        <GuidedTour
          role={user.role}
          member={isMember}
          onTarget={setTourTarget}
          onClose={() => {
            setTourOpen(false);
            history.replaceState(null, '', `${location.pathname}${location.hash}`);
          }}
        />
      )}
      {wizard && (
        <BookingWizard
          garages={data.garages}
          vehicles={data.vehicles}
          initialGarage={wizard.garage}
          navigate={navigate}
          onClose={() => setWizard(null)}
          onDone={reload}
        />
      )}
      {dialog && (
        <FormDialog
          config={dialog}
          onClose={() => setDialog(null)}
          onSave={async () => {
            await reload();
            if (!dialog.silent) setNotice('Saved to your MotoDoc account.');
          }}
        />
      )}
    </div>
  );
}
