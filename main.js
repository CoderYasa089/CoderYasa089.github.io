/**
 * main.js — Yasa Christian Portfolio
 * Plain vanilla JS, no external dependencies (Lenis loaded via ESM module in HTML).
 * Features: Theme toggle, Lenis scroll-lock helpers, page loader, full-screen nav overlay,
 * live clock, staggered scroll reveals, spring hover, contact modal, count-up stats,
 * lightbox, active nav tracking, scroll indicator, footer year.
 */

/* =========================================================
   HELPERS & ACCESSIBILITY
   ========================================================= */

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll-lock helpers — delegates to Lenis when available, falls back to overflow */
function scrollLock() {
  if (window.lenisStop) window.lenisStop();
  document.body.style.overflow = 'hidden';
}
function scrollUnlock() {
  if (window.lenisStart) window.lenisStart();
  document.body.style.overflow = '';
}

/* =========================================================
   1. PAGE INTRO LOADER (000 → 100 counter, slides up)
   ========================================================= */
function initLoader() {
  const loader  = document.getElementById('page-loader');
  const counter = document.getElementById('loader-counter');
  const bar     = document.getElementById('loader-bar');
  if (!loader) return;

  // Lock scroll while loading
  scrollLock();

  if (prefersReducedMotion()) {
    loader.classList.add('loader-out');
    loader.addEventListener('transitionend', () => loader.remove(), { once: true });
    scrollUnlock();
    return;
  }

  let count = 0;
  const duration = 1400; // ms total
  const interval = duration / 100;

  const tick = setInterval(() => {
    count++;
    counter.textContent = String(count).padStart(3, '0');
    if (bar) bar.style.width = count + '%';

    if (count >= 100) {
      clearInterval(tick);
      // slight pause then slide out
      setTimeout(() => {
        loader.classList.add('loader-out');
        scrollUnlock();
        loader.addEventListener('transitionend', () => {
          loader.setAttribute('hidden', '');
        }, { once: true });
      }, 180);
    }
  }, interval);
}

/* =========================================================
   2. THEME TOGGLE (Day / Night with LocalStorage & OS Sync)
   ========================================================= */
function initTheme() {
  const html   = document.documentElement;
  const btn    = document.getElementById('theme-toggle');
  const stored = localStorage.getItem('theme');

  function applyTheme(theme) {
    if (theme === 'light') {
      html.setAttribute('data-theme', 'light');
    } else {
      html.removeAttribute('data-theme');
    }
    if (btn) {
      const isLight = theme === 'light';
      btn.classList.toggle('is-light', isLight);
      btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    }
  }

  if (stored) {
    applyTheme(stored);
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? null : 'light');
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('theme')) applyTheme(e.matches ? null : 'light');
  });

  if (!btn) return;
  btn.addEventListener('click', () => {
    const currentlyLight = html.getAttribute('data-theme') === 'light';
    const next = currentlyLight ? null : 'light';
    applyTheme(next);
    localStorage.setItem('theme', next === 'light' ? 'light' : 'dark');
  });
}

/* =========================================================
   3. LIVE CLOCK CHIP
   ========================================================= */
function initClock() {
  const el = document.getElementById('nav-clock');
  if (!el) return;

  function update() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    el.textContent = `${h}:${m}`;
  }

  update();
  setInterval(update, 10000); // refresh every 10s
}

/* =========================================================
   4. ACTIVE NAV LINK TRACKING (IntersectionObserver)
   ========================================================= */
function initActiveNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;

  const sectionIds = [
    'hero', 'featured', 'projects', 'experience',
    'skills', 'education', 'about', 'contact'
  ];

  const linkMap = {};
  sectionIds.forEach(id => {
    const link = nav.querySelector(`.nav-links a[href="#${id}"]`);
    if (link) linkMap[id] = link;
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      Object.values(linkMap).forEach(a => a.classList.remove('active'));
      const activeLink = linkMap[entry.target.id];
      if (activeLink) activeLink.classList.add('active');
    });
  }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 });

  sectionIds.forEach(id => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

/* =========================================================
   5. HERO SCROLL INDICATOR
   ========================================================= */
function initScrollIndicator() {
  const indicator = document.querySelector('.scroll-indicator');
  if (!indicator) return;

  function update() {
    indicator.classList.toggle('hidden', window.scrollY > 80);
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* =========================================================
   6. FULL-SCREEN NAV OVERLAY
   ========================================================= */
function initNavOverlay() {
  const toggle   = document.getElementById('nav-toggle');
  const overlay  = document.getElementById('nav-overlay');
  const closeBtn = document.getElementById('overlay-close');
  if (!toggle || !overlay) return;

  let isOpen = false;

  function openOverlay() {
    isOpen = true;
    overlay.removeAttribute('hidden');
    // rAF ensures hidden removal is painted before transition starts
    requestAnimationFrame(() => {
      overlay.classList.add('overlay-open');
    });
    toggle.setAttribute('aria-expanded', 'true');
    scrollLock();
    // Focus first link
    const firstLink = overlay.querySelector('a, button');
    if (firstLink) setTimeout(() => firstLink.focus(), 320);
  }

  function closeOverlay() {
    isOpen = false;
    overlay.classList.remove('overlay-open');
    toggle.setAttribute('aria-expanded', 'false');
    scrollUnlock();
    overlay.addEventListener('transitionend', () => {
      if (!isOpen) overlay.setAttribute('hidden', '');
    }, { once: true });
    toggle.focus();
  }

  toggle.addEventListener('click', () => isOpen ? closeOverlay() : openOverlay());
  if (closeBtn) closeBtn.addEventListener('click', closeOverlay);

  // Close on overlay link click
  overlay.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      closeOverlay();
    });
  });

  // Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) closeOverlay();
  });

  // Focus trap inside overlay
  overlay.addEventListener('keydown', e => {
    if (!isOpen || e.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])')).filter(el => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
}

/* =========================================================
   7. SMOOTH SCROLL FOR IN-PAGE ANCHORS (via Lenis / native)
   ========================================================= */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (href === '#' || href === '') return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;

      e.preventDefault();

      if (window.__lenis__) {
        window.__lenis__.scrollTo(target, { offset: -80 });
      } else {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' });
      }

      if (history.pushState) history.pushState(null, '', href);
    });
  });
}

/* =========================================================
   8. CONTACT MODAL
   ========================================================= */
function initContactModal() {
  const modal      = document.getElementById('contact-modal');
  const openBtn    = document.getElementById('open-contact-modal');
  const closeBtn   = document.getElementById('modal-close');
  const form       = document.getElementById('contact-form');
  const successEl  = document.getElementById('modal-success');
  const successClose = document.getElementById('modal-success-close');
  if (!modal) return;

  let lastActive = null;

  function openModal() {
    lastActive = document.activeElement;
    modal.removeAttribute('hidden');
    requestAnimationFrame(() => modal.classList.add('modal-open'));
    scrollLock();
    setTimeout(() => {
      const first = modal.querySelector('input, textarea, button');
      if (first) first.focus();
    }, 300);
  }

  function closeModal() {
    modal.classList.remove('modal-open');
    scrollUnlock();
    // Reset form state
    if (form) form.reset();
    if (successEl) successEl.classList.remove('visible');
    const formWrap = document.getElementById('modal-form-wrap');
    if (formWrap) formWrap.style.display = '';
    modal.addEventListener('transitionend', () => modal.setAttribute('hidden', ''), { once: true });
    if (lastActive && typeof lastActive.focus === 'function') lastActive.focus();
  }

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (successClose) successClose.addEventListener('click', closeModal);

  // Click outside modal card
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });

  // Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('modal-open')) closeModal();
  });

  // Form submit — copy message to clipboard + show success
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name    = form.querySelector('[name="name"]')?.value.trim() || '';
      const email   = form.querySelector('[name="email"]')?.value.trim() || '';
      const message = form.querySelector('[name="message"]')?.value.trim() || '';
      const text = `Name: ${name}\nEmail: ${email}\nMessage:\n${message}`;

      navigator.clipboard?.writeText(text).catch(() => {});

      const formWrap = document.getElementById('modal-form-wrap');
      if (formWrap) formWrap.style.display = 'none';
      if (successEl) successEl.classList.add('visible');
      if (successClose) successClose.focus();
    });
  }
}

/* =========================================================
   9. LIGHTBOX FOR CASE STUDY IMAGES & DIAGRAMS
   ========================================================= */
function initLightbox() {
  const modal    = document.getElementById('lightbox');
  const modalImg = document.getElementById('lightbox-img');
  const closeBtn = modal ? modal.querySelector('.lightbox-close') : null;
  let lastActiveElement = null;

  if (!modal || !modalImg) return;

  function openLightbox(src, alt) {
    lastActiveElement = document.activeElement;
    modalImg.src = src;
    modalImg.alt = alt || 'Enlarged project view';
    modal.removeAttribute('hidden');
    scrollLock();
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    modal.setAttribute('hidden', '');
    modalImg.src = '';
    modalImg.alt = '';
    scrollUnlock();
    if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
    }
  }

  document.querySelectorAll('.cs-media img, .diagram-figure img').forEach(img => {
    img.style.cursor = 'zoom-in';
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `Zoom: ${img.alt || 'project image'}`);
    img.addEventListener('click', () => openLightbox(img.src, img.alt));
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(img.src, img.alt); }
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  modal.addEventListener('click', e => { if (e.target === modal) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeLightbox();
  });
}

/* =========================================================
   10. SCROLL REVEAL — staggered fade-up on enter
   ========================================================= */
function initScrollReveal() {
  const revealElements = Array.from(document.querySelectorAll('.reveal'));
  if (!revealElements.length) return;

  if (prefersReducedMotion()) {
    revealElements.forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // Stagger siblings inside same parent
        const siblings = Array.from(entry.target.parentElement?.querySelectorAll(':scope > .reveal') || []);
        const idx = siblings.indexOf(entry.target);
        const delay = Math.min(idx * 60, 240);
        setTimeout(() => entry.target.classList.add('revealed'), delay);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  revealElements.forEach(el => observer.observe(el));
}

/* =========================================================
   11. COUNT-UP STATS
   ========================================================= */
function initCountUp() {
  const statNumbers = Array.from(document.querySelectorAll('.stat-number[data-target]'));
  if (!statNumbers.length) return;

  if (prefersReducedMotion()) {
    statNumbers.forEach(el => {
      const suffix = el.dataset.suffix || '';
      el.textContent = el.dataset.target + suffix;
    });
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.target, 10);
      const suffix = el.dataset.suffix || '';
      const duration = 1000;
      const start = performance.now();

      function update(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        // ease-out quad
        const eased = 1 - (1 - progress) * (1 - progress);
        const current = Math.round(eased * target);
        el.textContent = current + suffix;
        if (progress < 1) requestAnimationFrame(update);
      }

      requestAnimationFrame(update);
      observer.unobserve(el);
    });
  }, { threshold: 0.4 });

  statNumbers.forEach(el => observer.observe(el));
}

/* =========================================================
   12. SPRING HOVER ON CARDS & BUTTONS
   ========================================================= */
function initSpringHover() {
  if (prefersReducedMotion()) return;

  // A tiny spring integrator: tension / friction -> smooth hover lift
  function makeSpring(el, options = {}) {
    const {
      tension = 320,
      friction = 24,
      maxY = -6,
      maxScale = 1.03
    } = options;

    let y = 0, vy = 0;
    let targetY = 0;
    let rafId = null;

    function step() {
      const ay = tension * (targetY - y) - friction * vy;
      vy += ay / 60;
      y  += vy / 60;

      el.style.transform = `translateY(${y.toFixed(3)}px)`;

      if (Math.abs(targetY - y) > 0.001 || Math.abs(vy) > 0.001) {
        rafId = requestAnimationFrame(step);
      } else {
        y = targetY; vy = 0;
        el.style.transform = `translateY(${y.toFixed(3)}px)`;
        rafId = null;
      }
    }

    function start() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(step);
    }

    return {
      enter() { targetY = maxY; start(); },
      leave()  { targetY = 0;    start(); }
    };
  }

  // Apply to project cards
  document.querySelectorAll('.project-card').forEach(card => {
    const sp = makeSpring(card, { tension: 280, friction: 22, maxY: -6 });
    card.addEventListener('mouseenter', () => sp.enter());
    card.addEventListener('mouseleave', () => sp.leave());
  });

  // Apply to skill groups
  document.querySelectorAll('.skill-group').forEach(el => {
    const sp = makeSpring(el, { tension: 300, friction: 24, maxY: -4 });
    el.addEventListener('mouseenter', () => sp.enter());
    el.addEventListener('mouseleave', () => sp.leave());
  });

  // Apply to cert items
  document.querySelectorAll('.cert-item').forEach(el => {
    const sp = makeSpring(el, { tension: 300, friction: 24, maxY: -3 });
    el.addEventListener('mouseenter', () => sp.enter());
    el.addEventListener('mouseleave', () => sp.leave());
  });
}

/* =========================================================
   13. FOOTER DYNAMIC YEAR
   ========================================================= */
function initFooterYear() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

/* =========================================================
   APPLICATION BOOTSTRAP
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initTheme();
  initClock();
  initActiveNav();
  initScrollIndicator();
  initNavOverlay();
  initSmoothScroll();
  initContactModal();
  initLightbox();
  initScrollReveal();
  initCountUp();
  initSpringHover();
  initFooterYear();
});
