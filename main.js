/**
 * main.js — Yasa Christian Portfolio
 * Plain vanilla JS, no external dependencies, zero build step.
 */

/* =========================================================
   HELPERS & ACCESSIBILITY
   ========================================================= */

/** Returns true when the visitor prefers reduced motion */
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll behaviour respecting visitor motion preference */
const getScrollBehavior = () => (prefersReducedMotion() ? 'instant' : 'smooth');

/* =========================================================
   1. THEME TOGGLE (Day / Night with LocalStorage & OS Sync)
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
      btn.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark mode' : 'Switch to light mode'
      );
    }
  }

  // Initial theme resolution
  if (stored) {
    applyTheme(stored);
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? null : 'light');
  }

  // Listen to live OS preference changes (if user hasn't explicitly set a preference)
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('theme')) {
      applyTheme(e.matches ? null : 'light');
    }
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
   2. ACTIVE NAV LINK TRACKING (IntersectionObserver)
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

  // rootMargin offset accounts for fixed navbar (64px) + comfortable reading zone
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      Object.values(linkMap).forEach(a => a.classList.remove('active'));
      const activeLink = linkMap[entry.target.id];
      if (activeLink) activeLink.classList.add('active');
    });
  }, {
    rootMargin: '-80px 0px -70% 0px',
    threshold: 0
  });

  sectionIds.forEach(id => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

/* =========================================================
   3. HERO SCROLL INDICATOR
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
   4. MOBILE NAVIGATION (Hamburger & Focus Trap)
   ========================================================= */
function initMobileNav() {
  const nav    = document.getElementById('nav');
  const toggle = document.getElementById('nav-toggle');
  if (!nav || !toggle) return;

  function getFocusable() {
    return Array.from(nav.querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])'
    )).filter(el => !el.disabled && el.offsetParent !== null);
  }

  function openNav() {
    nav.classList.add('nav-open');
    toggle.setAttribute('aria-expanded', 'true');
  }

  function closeNav() {
    nav.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    nav.classList.contains('nav-open') ? closeNav() : openNav();
  });

  // Close when clicking any nav link
  nav.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', closeNav);
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (nav.classList.contains('nav-open') && !nav.contains(e.target)) {
      closeNav();
    }
  });

  // Keyboard navigation & accessibility trap
  nav.addEventListener('keydown', e => {
    if (!nav.classList.contains('nav-open')) return;

    if (e.key === 'Escape') {
      closeNav();
      toggle.focus();
      return;
    }

    if (e.key === 'Tab') {
      const focusable = getFocusable();
      if (!focusable.length) return;
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

/* =========================================================
   5. SMOOTH SCROLL FOR IN-PAGE ANCHORS
   ========================================================= */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (href === '#' || href === '') return;
      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({
        behavior: getScrollBehavior(),
        block: 'start'
      });

      // Update URL hash without jumping
      if (history.pushState) {
        history.pushState(null, '', href);
      }
    });
  });
}

/* =========================================================
   6. LIGHTBOX FOR CASE STUDY IMAGES & DIAGRAMS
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
    document.body.style.overflow = 'hidden'; // lock scroll
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    modal.setAttribute('hidden', '');
    modalImg.src = '';
    modalImg.alt = '';
    document.body.style.overflow = '';
    if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
    }
  }

  // Attach to case study images & diagrams
  document.querySelectorAll('.cs-media img, .diagram-figure img').forEach(img => {
    img.style.cursor = 'zoom-in';
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `Zoom: ${img.alt || 'project image'}`);

    img.addEventListener('click', () => openLightbox(img.src, img.alt));
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(img.src, img.alt);
      }
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeLightbox);
  }

  // Click outside image closes lightbox
  modal.addEventListener('click', e => {
    if (e.target === modal) {
      closeLightbox();
    }
  });

  // Escape key closes lightbox
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) {
      closeLightbox();
    }
  });
}

/* =========================================================
   7. SCROLL REVEAL ANIMATIONS
   ========================================================= */
function initScrollReveal() {
  const revealElements = Array.from(document.querySelectorAll('.reveal'));
  if (!revealElements.length) return;

  if (prefersReducedMotion()) {
    revealElements.forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  revealElements.forEach(el => observer.observe(el));
}

/* =========================================================
   8. FOOTER DYNAMIC YEAR
   ========================================================= */
function initFooterYear() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* =========================================================
   APPLICATION BOOTSTRAP
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initActiveNav();
  initScrollIndicator();
  initMobileNav();
  initSmoothScroll();
  initLightbox();
  initScrollReveal();
  initFooterYear();
});
