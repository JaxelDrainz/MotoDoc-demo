// Landing page, matching the tidy-pixel-lab reference design (Nov 2026).
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  Car,
  ClipboardList,
  CreditCard,
  Globe,
  History,
  Menu,
  MessageCircle,
  PlayCircle,
  Send,
  Shield,
  Smartphone,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { demoRoles, enterDemo, TRY } from './Demo.jsx';
import { toast } from './Toasts.jsx';
import './tw.css';

const go = (path) => () => window.location.assign(path);

// Fades content in as it scrolls into view (the reference uses framer-motion's whileInView).
function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) return node.classList.add('is-in');
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-in');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -50px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}s` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const Fade = ({ delay, className = '', children }) => (
  <div className={`animate-fade-in ${className}`} style={{ animationDelay: `${delay}s` }}>
    {children}
  </div>
);

function Navbar() {
  const [open, setOpen] = useState(false);
  const links = [
    ['#features', 'Features'],
    ['#membership', 'Membership'],
    ['#how-it-works', 'Simple by Design'],
    ['#demo', 'Try the demo'],
  ];
  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-border bg-white/95 px-6 py-4 backdrop-blur-md lg:px-12">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between">
        <a
          href="#top"
          className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-foreground"
        >
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-accent text-[11px] font-extrabold text-accent-foreground">
            MD
          </span>
          MotoDoc
        </a>
        <div className="hidden items-center gap-1 lg:flex">
          {links.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className={`px-4 py-2 text-sm font-medium transition-colors hover:text-foreground ${
                href === '#demo'
                  ? 'inline-flex items-center gap-1.5 text-accent'
                  : 'text-muted-foreground'
              }`}
            >
              {href === '#demo' && <PlayCircle className="h-4 w-4" aria-hidden="true" />}
              {label}
            </a>
          ))}
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <span data-lang-switch />
          <a
            href="/login"
            className="inline-flex h-10 items-center rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Login
          </a>
          <a
            href="/signup?role=garage"
            className="inline-flex h-10 items-center rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            For Garages
          </a>
          <a
            href="/signup"
            className="inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/15 transition-opacity hover:opacity-90"
          >
            Get started
          </a>
        </div>
        <button
          type="button"
          className="text-foreground lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="mt-3 animate-fade-in rounded-2xl border border-border bg-background p-6 shadow-xl lg:hidden">
          <div className="flex flex-col gap-3">
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="py-2 text-base font-medium text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => setOpen(false)}
              >
                {label}
              </a>
            ))}
            <a
              href="/login"
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg border border-border text-base font-medium"
            >
              Login
            </a>
            <a
              href="/signup"
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-accent text-base font-semibold text-accent-foreground"
            >
              Get started
            </a>
            <div className="mt-3">
              <span data-lang-switch />
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-36 text-center lg:pt-40"
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl" />
      <Fade delay={0.1} className="mb-8">
        <span className="relative inline-flex items-center gap-2 rounded-full border border-accent/15 bg-emerald-light px-4 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          #1 Digital Car Care Platform
        </span>
      </Fade>
      <Fade delay={0.2}>
        <h1 className="relative mx-auto max-w-4xl text-balance font-display text-[clamp(2.6rem,5.5vw,4.5rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground">
          Your car. Your mechanic.
          <br />
          <span className="text-accent">All car-related needs</span> in one app.
        </h1>
      </Fade>
      <Fade delay={0.35}>
        <p className="relative mx-auto mt-6 max-w-[580px] text-balance text-[1.05rem] leading-7 text-muted-foreground">
          Find your trusted garage, book services, track maintenance, unlock exclusive benefits
          &amp; discounts from your mechanic, and keep car-related bills and reminders in one
          place.
        </p>
      </Fade>
      <Fade delay={0.5} className="relative mt-8 flex flex-wrap justify-center gap-2.5">
        {['📅 Smart Bookings', '💰 Membership Benefits', '💳 Bills & Payments', '🔔 Reminders'].map(
          (item) => (
            <span
              key={item}
              className="rounded-full border-[1.5px] border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              {item}
            </span>
          ),
        )}
      </Fade>
      <Fade delay={0.58} className="relative mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={go('/signup')}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-accent px-7 text-base font-semibold text-accent-foreground shadow-xl shadow-accent/20 transition-opacity hover:opacity-90"
        >
          <ArrowDown className="h-4 w-4" />
          Get started free
        </button>
        <a
          href="#demo"
          className="inline-flex h-12 items-center gap-2 rounded-lg border border-border bg-background px-7 text-base font-semibold text-foreground transition-colors hover:border-accent/40"
        >
          <PlayCircle className="h-4 w-4 text-accent" />
          Try the demo
        </a>
      </Fade>
      <Fade delay={0.65} className="relative mt-14 w-full max-w-3xl">
        <div className="overflow-hidden rounded-[22px] border border-border bg-background shadow-2xl shadow-foreground/10">
          <img
            src="/assets/driver-hero.webp"
            alt="Driver using MotoDoc beside her car"
            className="aspect-video w-full object-cover"
            width="1376"
            height="768"
          />
        </div>
        <div className="absolute -bottom-44 left-1/2 w-[min(320px,80%)] -translate-x-1/2 rounded-2xl border border-border bg-background p-4 text-left shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-display text-sm font-bold text-foreground">My Car Dashboard</span>
            <span className="rounded-full bg-emerald-light px-2 py-1 text-[10px] font-bold text-accent">
              All good ✓
            </span>
          </div>
          <div className="rounded-xl border border-border p-3">
            <p className="text-sm font-semibold text-foreground">Oil Change Booked</p>
            <p className="mt-1 text-xs text-muted-foreground">AutoFix Tampere · Mon 10:00</p>
          </div>
        </div>
      </Fade>
    </section>
  );
}

const highlights = [
  [Smartphone, 'Find. Connect. Save.', 'Your car care, simplified.'],
  [Shield, 'Trusted garages', 'Discover nearby garages you can rely on.'],
  [Zap, 'Smart reminders', 'Stay on top of inspections and appointments.'],
  [Globe, 'One app', 'Car care, bills, and reminders in one place.'],
];

function FeaturesHighlight() {
  return (
    <section id="features" className="bg-surface px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {highlights.map(([Icon, title, desc], i) => (
            <Reveal key={title} delay={i * 0.1} className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-background">
                <Icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-1 font-display font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const driverFeatures = [
  [Car, 'Find your trusted garage', 'Discover trusted garages near you and stay connected to your mechanic.'],
  [CalendarCheck, 'Book appointments', 'Book with trusted garages directly — no calls needed.'],
  [History, 'Service history', 'Track every repair and service in one place.'],
  [Bell, 'Membership benefits', 'Unlock discounts and perks from your mechanic.'],
  [MessageCircle, 'Bills & payments', 'Pay service invoices online or keep payment records together.'],
  [CreditCard, 'Smart reminders', 'Get timely alerts for inspections and appointments.'],
];
const garageFeatures = [
  [Building2, 'Garage profile', 'Create a public profile with your services, hours, and photos.'],
  [Users, 'Customer CRM', 'Manage customers, tags, notes, and segments all in one dashboard.'],
  [Award, 'Membership programs', 'Create plans with custom pricing, discounts, and priority booking.'],
  [ClipboardList, 'Booking management', 'Calendar view, staff assignment, and confirmations.'],
  [BarChart3, 'Analytics dashboard', 'Track revenue, retention, popular services, and customers.'],
  [Send, 'Invoicing & comms', 'Send digital invoices, message customers, and record payments.'],
];

function FeatureCard({ icon: Icon, title, desc, index }) {
  return (
    <Reveal
      delay={index * 0.08}
      className="group rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-light transition-transform group-hover:scale-110">
        <Icon className="h-6 w-6 text-accent" />
      </div>
      <h3 className="mb-2 font-display text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </Reveal>
  );
}

function SectionHead({ badge, title, text }) {
  return (
    <Reveal className="mb-16 text-center">
      {badge}
      <h2 className="font-display text-4xl font-bold uppercase tracking-tight text-foreground md:text-5xl">
        {title}
      </h2>
      {text && <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{text}</p>}
    </Reveal>
  );
}

function DualFeatures() {
  return (
    <>
      <section id="drivers" className="px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHead
            badge={
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-light px-4 py-1.5 text-sm font-semibold text-accent">
                <Car className="h-4 w-4" />
                For Drivers
              </span>
            }
            title="Everything your car needs, in one place."
            text="Find your trusted garage, book services, track maintenance, unlock exclusive benefits & discounts from your mechanic, and keep bills and reminders together."
          />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {driverFeatures.map(([icon, title, desc], i) => (
              <FeatureCard key={title} icon={icon} title={title} desc={desc} index={i} />
            ))}
          </div>
        </div>
      </section>
      <section id="garages" className="bg-surface px-6 py-24">
        <div className="mx-auto max-w-6xl" id="membership">
          <SectionHead
            badge={
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">
                <Building2 className="h-4 w-4" />
                For Garages
              </span>
            }
            title="Your garage, fully connected"
            text="Manage bookings, memberships, service records, and communication in one place — built for modern car care."
          />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {garageFeatures.map(([icon, title, desc], i) => (
              <FeatureCard key={title} icon={icon} title={title} desc={desc} index={i} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

const steps = [
  ['01', 'Add your car', 'Register your vehicle in seconds. All info in one profile.'],
  ['02', 'Choose your mechanic', 'Find trusted garages near you and connect.'],
  ['03', 'Book & unlock benefits', 'Book services, track history, and activate perks.'],
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHead title="Simple by Design" text="Up and running in 3 steps." />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {steps.map(([num, title, desc], i) => (
            <Reveal key={num} delay={i * 0.15} className="text-center">
              <div className="mb-4 select-none font-display text-7xl font-bold text-border md:text-8xl">
                {num}
              </div>
              <h3 className="mb-2 font-display text-xl font-bold text-foreground">{title}</h3>
              <p className="text-base text-muted-foreground">{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function DemoSection() {
  const [busy, setBusy] = useState('');
  return (
    <section id="demo" className="bg-surface px-6 py-24" aria-labelledby="demo-heading">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mb-12 text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-light px-4 py-1.5 text-sm font-semibold text-accent">
            <PlayCircle className="h-4 w-4" />
            Try it now
          </span>
          <h2
            id="demo-heading"
            className="font-display text-4xl font-bold uppercase tracking-tight text-foreground md:text-5xl"
          >
            See MotoDoc from every side.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Open a demo account with one tap. Sample data, nothing to sign up for, and it resets
            after a day.
          </p>
        </Reveal>
        <div className="landing-demo-grid grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {demoRoles.map(([persona, , label], i) => (
            <Reveal key={persona} delay={i * 0.06}>
              <button
                type="button"
                disabled={!!busy}
                aria-busy={busy === persona}
                onClick={async () => {
                  setBusy(persona);
                  try {
                    await enterDemo(persona);
                  } catch (error) {
                    toast(error.message, 'error');
                    setBusy('');
                  }
                }}
                className="group flex h-full w-full flex-col items-start rounded-2xl border border-border bg-background p-6 text-left transition-all duration-300 hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5 disabled:opacity-60"
              >
                <span className="mb-3 inline-flex items-center gap-2 font-display text-lg font-semibold text-foreground">
                  {busy === persona ? 'Opening…' : label}
                  <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-1" />
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">{TRY[persona]}</span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="bg-primary px-6 py-24">
      <Reveal className="mx-auto max-w-4xl text-center">
        <h2 className="font-display text-4xl font-bold uppercase tracking-tight text-primary-foreground md:text-6xl">
          Car care made easy. Your mechanic, your service.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg text-primary-foreground/70">
          Find a garage you can trust. Book services, track maintenance, and unlock member benefits
          — all in one app.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <button
            type="button"
            onClick={go('/signup')}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-white/15 px-8 py-3 text-base font-semibold text-primary-foreground ring-1 ring-white/30 transition-opacity hover:opacity-90"
          >
            Get Early Access
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={go('/signup?role=garage')}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-primary-foreground px-8 py-3 text-base font-semibold text-primary transition-opacity hover:opacity-90"
          >
            Register Your Garage
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  const col = (title, items, href) => (
    <div>
      <h4 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-foreground">
        {title}
      </h4>
      <ul className="space-y-2.5">
        {items.map(([label, to]) => (
          <li key={label}>
            <a
              href={to || href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="bg-surface px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <span className="font-display text-2xl font-bold text-foreground">
              Moto<span className="text-accent">Doc</span>
            </span>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              The platform that connects drivers and garages. Digital car care, simplified.
            </p>
            <a href="mailto:info@motodoc.app" className="mt-4 block text-xs text-muted-foreground">
              info@motodoc.app
            </a>
          </div>
          {col(
            'For Drivers',
            [['Vehicle Management'], ['Service Booking'], ['Service History'], ['Reminders']],
            '#drivers',
          )}
          {col(
            'For Garages',
            [['Customer CRM'], ['Booking Management'], ['Memberships'], ['Analytics']],
            '#garages',
          )}
          {col(
            'Company',
            [
              ['About', '#features'],
              ['Contact', 'mailto:info@motodoc.app'],
              ['Privacy Policy', '/privacy'],
              ['Terms of Service', '/terms'],
            ],
            '#',
          )}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-xs text-muted-foreground">© 2026 MotoDoc. All rights reserved.</p>
          <p className="text-xs text-muted-foreground">Made in Finland 🇫🇮</p>
        </div>
      </div>
    </footer>
  );
}

export function Landing() {
  useEffect(() => {
    document.title = 'MotoDoc — Your car. Your mechanic.';
  }, []);
  return (
    <div className="tw tw-light">
      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <Hero />
          <FeaturesHighlight />
          <DualFeatures />
          <HowItWorks />
          <DemoSection />
          <CTASection />
        </main>
        <Footer />
      </div>
    </div>
  );
}
