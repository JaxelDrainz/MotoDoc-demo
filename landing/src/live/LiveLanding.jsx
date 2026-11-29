// The driver landing page (/) and the garage page (/garages), rebuilt from the live MotoDoc
// site. The markup is static HTML (pages.js); this file mounts it and adds the behaviour:
// the hero slideshow, menus, phone notification bubbles and the EN / FI switch.
import { useEffect, useRef } from 'react';
import '@fontsource/anton/400.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/dm-sans/800.css';
import { customerHtml, garageHtml } from './pages.js';

const currentLang = () => (window.MotoDocI18n?.lang === 'en' ? 'en' : 'fi');

function listen(cleanups, target, type, fn, opts) {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
}

function mountCustomer(root, toggleLang) {
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const off = [];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const st = { slide: 0, paused: reduced.matches, timer: 0 };
  const slides = $$('.slide');
  const dots = $$('.dot');
  const video = $('#campaign-video');
  const pause = $('#pause');

  const showPause = () => {
    pause.textContent = st.paused ? '▶' : '❚❚';
    pause.setAttribute('aria-label', st.paused ? 'Play slideshow' : 'Pause slideshow');
  };
  const schedule = () => {
    clearTimeout(st.timer);
    video.pause();
    if (st.paused || document.hidden) return;
    if (st.slide === 0) video.play().catch(() => {});
    st.timer = setTimeout(
      () => go(st.slide + 1),
      st.slide === 0 ? Math.max(1000, (8.4 - video.currentTime) * 1000) : 8000,
    );
  };
  const go = (n) => {
    const t = (n + slides.length) % slides.length;
    if (t === 0 && st.slide !== 0) video.currentTime = 0;
    st.slide = t;
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === t);
      s.inert = i !== t;
      s.setAttribute('aria-hidden', String(i !== t));
    });
    dots.forEach((d, i) => {
      d.classList.toggle('active', i === t);
      if (i === t) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    $('#slide-count').textContent = `${String(t + 1).padStart(2, '0')} / 03`;
    schedule();
  };
  const pick = (n) => {
    st.paused = true;
    showPause();
    go(n);
  };
  dots.forEach((d) => listen(off, d, 'click', () => pick(Number(d.dataset.slide))));
  listen(off, $('#previous'), 'click', () => pick(st.slide - 1));
  listen(off, $('#next'), 'click', () => pick(st.slide + 1));
  listen(off, pause, 'click', () => {
    st.paused = !st.paused;
    showPause();
    schedule();
  });
  listen(off, $('.hero'), 'focusin', (e) => {
    if (e.target.id === 'pause') return;
    st.paused = true;
    showPause();
    schedule();
  });
  listen(off, document, 'visibilitychange', schedule);

  // Swipe between stories on touch screens.
  let sx = 0;
  let sy = 0;
  const strip = $('.slides');
  listen(off, strip, 'touchstart', (e) => {
    sx = e.changedTouches[0].screenX;
    sy = e.changedTouches[0].screenY;
  }, { passive: true });
  listen(off, strip, 'touchend', (e) => {
    const dx = e.changedTouches[0].screenX - sx;
    const dy = e.changedTouches[0].screenY - sy;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy)) pick(st.slide + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // Keep the driver in frame on phones as the hero video pans.
  const frameVideo = () => {
    const t = video.currentTime;
    video.style.objectPosition = matchMedia('(max-width:700px)').matches
      ? t < 1.7 ? '38% center' : t < 3.4 ? '25% center' : t < 5.7 ? '70% center' : '52% center'
      : '50% center';
  };
  listen(off, video, 'timeupdate', frameVideo);
  listen(off, window, 'resize', frameVideo);

  // Mobile menu
  const menu = $('#menu');
  const nav = $('#mobile-nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    nav.inert = true;
    menu.textContent = '☰';
    menu.setAttribute('aria-expanded', 'false');
    const t = $('#mobile-promo-toggle');
    const l = $('#mobile-promo-list');
    if (t && l) {
      t.setAttribute('aria-expanded', 'false');
      l.hidden = true;
    }
  };
  listen(off, menu, 'click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    nav.inert = !open;
    menu.textContent = open ? '×' : '☰';
    menu.setAttribute('aria-expanded', String(open));
  });
  $$('#mobile-nav a').forEach((a) => listen(off, a, 'click', closeMenu));
  const mToggle = $('#mobile-promo-toggle');
  const mList = $('#mobile-promo-list');
  if (mToggle && mList)
    listen(off, mToggle, 'click', () => {
      const open = mToggle.getAttribute('aria-expanded') !== 'true';
      mToggle.setAttribute('aria-expanded', String(open));
      mList.hidden = !open;
    });

  // Promotions dropdown
  const promo = $('#promo-toggle');
  const setPromo = (open) => {
    promo.parentElement.classList.toggle('open', open);
    promo.setAttribute('aria-expanded', String(open));
  };
  if (promo) {
    listen(off, promo, 'click', (e) => {
      e.stopPropagation();
      setPromo(promo.getAttribute('aria-expanded') !== 'true');
    });
    listen(off, document, 'click', (e) => {
      if (!promo.parentElement.contains(e.target)) setPromo(false);
    });
  }
  listen(off, document, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeMenu();
    if (promo) setPromo(false);
  });
  listen(off, $('#language'), 'click', () => {
    toggleLang();
    closeMenu();
  });
  listen(off, reduced, 'change', (e) => {
    if (!e.matches) return;
    st.paused = true;
    showPause();
    schedule();
  });

  // Phone notifications slide in when their picture is on screen.
  const alertSlides = slides.filter((s) => s.querySelector('.phone-alert'));
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('alert-visible', e.isIntersecting)),
    { threshold: 0.35 },
  );
  [...$$('.care-reminder,.care-emergency'), ...alertSlides].forEach((el) => {
    el.classList.add('alert-ready');
    io.observe(el);
  });
  off.push(() => io.disconnect());
  alertSlides.forEach((s) => {
    const mo = new MutationObserver(() => s.classList.toggle('alert-visible', s.classList.contains('active')));
    mo.observe(s, { attributes: true, attributeFilter: ['aria-hidden'] });
    off.push(() => mo.disconnect());
  });

  // Place the little "thought bubbles" between the phone in the photo and the notification.
  const placeBubbles = (slide) => {
    const img = slide.querySelector('.campaign-image img');
    const alert = slide.querySelector('.phone-alert');
    if (!img?.naturalWidth || !alert) return;
    const b = img.getBoundingClientRect();
    const a = alert.getBoundingClientRect();
    const scale = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
    const pos = getComputedStyle(img)
      .objectPosition.split(' ')
      .map((v) =>
        v === 'center' ? 0.5 : v === 'top' || v === 'left' ? 0 : v === 'bottom' || v === 'right' ? 1 : parseFloat(v) / 100,
      );
    const phone = matchMedia('(max-width:700px)').matches;
    const fx = Number(phone && img.dataset.phoneXM ? img.dataset.phoneXM : img.dataset.phoneX) || 0.55;
    const fy = Number(phone && img.dataset.phoneYM ? img.dataset.phoneYM : img.dataset.phoneY) || (phone ? 0.39 : 0.44);
    const px = b.left + (b.width - img.naturalWidth * scale) * pos[0] + img.naturalWidth * scale * fx;
    const py = b.top + (b.height - img.naturalHeight * scale) * pos[1] + img.naturalHeight * scale * fy;
    const clamp = (v, lo, hi) => (v < lo ? lo - 8 : v > hi ? hi + 8 : v);
    const exact = !!img.dataset.phoneX;
    const tx = exact ? clamp(px, a.left, a.right) : phone ? a.left + a.width * 0.55 : a.left - 8;
    const ty = exact ? clamp(py, a.top, a.bottom) : phone ? a.top - 8 : a.top + a.height * 0.48;
    const bubbles = [...slide.querySelectorAll('.phone-bubbles i')];
    const put = (el, x, y, size) => {
      el.style.left = `${x - a.left - size / 2}px`;
      el.style.top = `${y - a.top - size / 2}px`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
    };
    if (!exact) {
      bubbles.forEach((el, i) => {
        const f = (i + 1) / 4;
        put(el, px + (tx - px) * f, py + (ty - py) * f, 6 + i * 4);
      });
      return;
    }
    const dx = tx - px;
    const dy = ty - py;
    const len = Math.hypot(dx, dy) || 1;
    const room = len - 14 - 4;
    let sizes = [6, 10, 14];
    const total = sizes.reduce((s, v) => s + v, 0);
    const k = room >= total + 12 ? 1 : Math.max(0.55, (room - 12) / total);
    sizes = sizes.map((v) => Math.round(v * k));
    const gap = Math.max(3, (room - sizes.reduce((s, v) => s + v, 0)) / 3);
    let d = 14;
    bubbles.forEach((el, i) => {
      d += (i ? gap : 0) + sizes[i] / 2 + (i ? sizes[i - 1] / 2 : 0);
      put(el, px + (dx / len) * d, py + (dy / len) * d, sizes[i]);
    });
  };
  const placeAll = () => alertSlides.forEach(placeBubbles);
  alertSlides.forEach((s) => {
    const img = s.querySelector('.campaign-image img');
    if (img) listen(off, img, 'load', placeAll);
  });
  const ro = new ResizeObserver(placeAll);
  ro.observe(strip);
  off.push(() => ro.disconnect());

  frameVideo();
  showPause();
  go(0);
  placeAll();
  return {
    setLang(lang) {
      document.documentElement.classList.toggle('finnish', lang === 'fi');
      $$('[data-screen]').forEach((img) => {
        img.src = `/landing/assets/journey/${lang}/${img.dataset.screen}`;
      });
    },
    destroy() {
      clearTimeout(st.timer);
      video.pause();
      off.forEach((f) => f());
      document.documentElement.classList.remove('finnish');
    },
  };
}

function mountGarage(root, toggleLang) {
  const off = [];
  listen(off, root.querySelector('#language'), 'click', toggleLang);
  const tabs = [...root.querySelectorAll('[data-tab]')];
  const select = (tab) =>
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      root.querySelector(`#${t.getAttribute('aria-controls')}`).hidden = !on;
      root.querySelector(`[data-description="${t.dataset.tab}"]`).hidden = !on;
    });
  tabs.forEach((t, i) => {
    listen(off, t, 'click', () => select(t));
    listen(off, t, 'keydown', (e) => {
      let n;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i + tabs.length - 1) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n === undefined) return;
      e.preventDefault();
      select(tabs[n]);
      tabs[n].focus();
    });
  });
  return { setLang() {}, destroy: () => off.forEach((f) => f()) };
}

const PAGES = {
  customer: {
    html: customerHtml,
    scope: 'mdl-customer',
    mount: mountCustomer,
    title: 'MotoDoc — Car Care Made Easy',
  },
  garage: {
    html: garageHtml,
    scope: 'mdl-garage',
    mount: mountGarage,
    title: 'MotoDoc for Garages — Your craft. More customers.',
  },
};

function applyLang(root, lang) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-en][data-fi]').forEach((el) => {
    el.innerHTML = el.dataset[lang] ?? '';
  });
  const button = root.querySelector('#language');
  if (button) {
    button.innerHTML = lang === 'en' ? 'EN <span>/ FI</span>' : '<span>EN /</span> FI';
    button.setAttribute('aria-label', lang === 'en' ? 'Vaihda suomeksi' : 'Switch to English');
  }
}

export function LiveLanding({ page = 'customer' }) {
  const ref = useRef(null);
  const cfg = PAGES[page];

  useEffect(() => {
    const root = ref.current;
    const html = document.documentElement;
    const before = document.title;
    html.classList.add(`${cfg.scope}-on`);
    document.title = cfg.title;
    // public/i18n.js owns the saved language; this page follows it.
    const toggle = () => window.MotoDocI18n?.switchTo(currentLang() === 'en' ? 'fi' : 'en');
    const view = cfg.mount(root, toggle);
    const sync = () => {
      applyLang(root, currentLang());
      view.setLang(currentLang());
    };
    sync();
    window.addEventListener('motodoc-lang', sync);
    if (location.hash) root.querySelector(location.hash.replace(/[^#\w-]/g, ''))?.scrollIntoView();
    return () => {
      window.removeEventListener('motodoc-lang', sync);
      view.destroy();
      html.classList.remove(`${cfg.scope}-on`);
      document.title = before;
    };
  }, [cfg]);

  return <div ref={ref} className={cfg.scope} translate="no" dangerouslySetInnerHTML={{ __html: cfg.html }} />;
}
