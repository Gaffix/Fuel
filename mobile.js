/**
 * mobile.js — Progressive Web App & mobile polish layer for Fuel
 * Loaded after app.js; pairs with polish.css without modifying app.js.
 */
;(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const primaryViews = ['today', 'plan', 'quests', 'progress', 'profile'];
  const allViews = ['today', 'plan', 'quests', 'progress', 'profile', 'settings'];

  const LOGO_SVG = `
    <svg viewBox="0 0 32 32" width="38" height="38" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#181c16" stroke="currentColor" stroke-opacity="0.24" stroke-width="1"/>
      <path d="M 11.9 26.1 L 12.8 14 C 13.1 9, 16.2 5.9, 22.2 5.6 C 19.8 8.1, 18.4 10.1, 17.9 13.2 L 16.1 26.1 Z" fill="currentColor"/>
      <path d="M 9.2 16 L 20.6 14.1 L 19.8 17.3 L 8.7 19.1 Z" fill="currentColor"/>
      <path d="M 17.4 26.1 C 21 23.9, 23.1 20.6, 22.8 16.8 C 21.5 18.6, 20.1 19.8, 18.5 20.1 C 19.2 22.1, 18.6 24.2, 17.4 26.1 Z" fill="currentColor" opacity="0.78"/>
    </svg>`;

  const isNative = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  const CapPlugins = (window.Capacitor && window.Capacitor.Plugins) || {};

  /* ───────────────────────────────────────────
   *  1. Service Worker registration (web/PWA only)
   * ─────────────────────────────────────────── */
  if (!isNative && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* ───────────────────────────────────────────
   *  2. Haptic Feedback (Capacitor Native + Vibration API)
   * ─────────────────────────────────────────── */
  function haptic(ms) {
    if (isNative && CapPlugins.Haptics) {
      try {
        if ((ms || 10) >= 30 && CapPlugins.Haptics.notification) {
          CapPlugins.Haptics.notification({ type: 'SUCCESS' });
        } else if (CapPlugins.Haptics.impact) {
          CapPlugins.Haptics.impact({ style: (ms || 10) >= 20 ? 'MEDIUM' : 'LIGHT' });
        }
        return;
      } catch {}
    }
    if (navigator.vibrate) {
      try { navigator.vibrate(ms || 10); } catch {}
    }
  }
  window.haptic = haptic;

  document.addEventListener('click', (e) => {
    if (e.target.closest('button, a.brand, a.mobile-brand')) haptic(10);
  }, { passive: true });

  /* ───────────────────────────────────────────
   *  3. PWA Install Prompt Banner
   * ─────────────────────────────────────────── */
  let deferredInstallPrompt = null;

  function removeBanner(banner) {
    if (!banner || banner.classList.contains('dismiss')) return;
    banner.classList.add('dismiss');
    setTimeout(() => banner.remove(), 360);
  }

  function createInstallBanner() {
    if ($('.install-banner')) return;
    const banner = document.createElement('div');
    banner.className = 'install-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Install Fuel app');
    banner.innerHTML = `
      <div class="install-banner-inner">
        <div class="install-banner-icon">${LOGO_SVG}</div>
        <div class="install-banner-text">
          <strong>Install Fuel</strong>
          <span>Add to your home screen for offline tracking & quick launch.</span>
        </div>
        <div class="install-banner-actions">
          <button type="button" class="btn-install">Install</button>
          <button type="button" class="btn-dismiss" aria-label="Dismiss install banner">×</button>
        </div>
      </div>`;

    document.body.appendChild(banner);

    const installBtn = banner.querySelector('.btn-install');
    const dismissBtn = banner.querySelector('.btn-dismiss');

    installBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') haptic(30);
        deferredInstallPrompt = null;
      }
      removeBanner(banner);
    });

    dismissBtn.addEventListener('click', () => {
      localStorage.setItem('fuel-install-dismiss', String(Date.now()));
      removeBanner(banner);
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const dismissed = Number(localStorage.getItem('fuel-install-dismiss') || 0);
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - dismissed < sevenDays) return;
    setTimeout(createInstallBanner, 1400);
  });

  window.addEventListener('appinstalled', () => {
    const banner = $('.install-banner');
    if (banner) removeBanner(banner);
    if (typeof window.showToast === 'function') {
      window.showToast('Fuel installed to your home screen.');
    }
  });

  /* ───────────────────────────────────────────
   *  4. Mobile Bottom Navigation
   * ─────────────────────────────────────────── */
  function currentView() {
    for (const v of allViews) {
      const el = document.getElementById('view-' + v);
      if (el && !el.classList.contains('hidden')) return v;
    }
    return 'today';
  }

  function syncNavUI(active) {
    $$('.bottom-tab').forEach((btn) => {
      const isActive = btn.dataset.nav === active;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });
    const topSettings = $('#topSettings');
    if (topSettings) {
      topSettings.classList.toggle('active', active === 'settings');
    }
  }

  function createBottomNav() {
    if ($('.bottom-nav')) return;
    const tabs = [
      { view: 'today',    icon: '◉', label: 'Today' },
      { view: 'plan',     icon: '▤', label: 'Plan' },
      { view: 'quests',   icon: '✳', label: 'Quests' },
      { view: 'progress', icon: '↗', label: 'Stats' },
      { view: 'profile',  icon: '◌', label: 'Profile' }
    ];

    const nav = document.createElement('nav');
    nav.className = 'bottom-nav';
    nav.setAttribute('aria-label', 'Mobile navigation');

    const inner = document.createElement('div');
    inner.className = 'bottom-nav-inner';

    tabs.forEach(({ view, icon, label }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bottom-tab';
      btn.dataset.nav = view;
      btn.setAttribute('aria-label', label);
      btn.innerHTML = `<span class="bottom-tab-icon">${icon}</span><span class="bottom-tab-label">${label}</span>`;
      btn.addEventListener('click', () => {
        if (typeof navigate === 'function') navigate(view);
      });
      inner.appendChild(btn);
    });

    nav.appendChild(inner);
    document.body.appendChild(nav);
    syncNavUI(currentView());
  }

  /* ───────────────────────────────────────────
   *  5. Splash Screen (uses polish.css classes)
   * ─────────────────────────────────────────── */
  function showSplash() {
    // Skip splash if already shown in this tab session
    if (sessionStorage.getItem('fuel-splash-shown')) return;
    sessionStorage.setItem('fuel-splash-shown', '1');

    const splash = document.createElement('div');
    splash.className = 'splash-screen';
    splash.setAttribute('aria-hidden', 'true');
    splash.innerHTML = `
      <div class="splash-logo">
        <div class="brand-mark brand-mark--svg" style="color:var(--lime)">${LOGO_SVG.replace('width="38" height="38"', 'width="64" height="64"')}</div>
        <span>fuel<b style="color:var(--lime)">.</b></span>
      </div>`;
    document.body.appendChild(splash);

    setTimeout(() => {
      splash.classList.add('fade-out');
      setTimeout(() => splash.remove(), 520);
    }, 850);
  }

  /* ───────────────────────────────────────────
   *  6. Page Transitions, Hash Sync & Plan Today Tag
   * ─────────────────────────────────────────── */
  function animatePageEnter(viewId) {
    const el = document.getElementById('view-' + viewId);
    if (!el) return;
    el.classList.remove('page-enter');
    void el.offsetWidth;
    el.classList.add('page-enter');
    setTimeout(() => el.classList.remove('page-enter'), 420);
  }

  function highlightTodayInPlan() {
    const cards = $$('#planDays .day-card');
    if (!cards.length) return;
    const todayIdx = (new Date().getDay() + 6) % 7;
    cards.forEach((card, i) => {
      card.classList.toggle('is-today', i === todayIdx);
      const h3 = card.querySelector('h3');
      if (h3 && i === todayIdx && !h3.querySelector('.today-pill')) {
        h3.insertAdjacentHTML('beforeend', ' <span class="today-pill">TODAY</span>');
      }
    });
  }

  const _origNavigate = window.navigate;
  if (typeof _origNavigate === 'function') {
    window.navigate = function (view) {
      _origNavigate(view);
      animatePageEnter(view);
      syncNavUI(view);
      if (view === 'plan') highlightTodayInPlan();
      if (location.hash !== '#' + view) {
        history.replaceState(null, '', '#' + view);
      }
    };
  }

  // Ensure clicks on .brand / .mobile-brand prevent jump scroll
  $$('.brand, .mobile-brand').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof navigate === 'function') navigate('today');
    });
  });

  /* ───────────────────────────────────────────
   *  7. Scroll-based Sticky Header
   * ─────────────────────────────────────────── */
  function initScrollHeader() {
    const topbar = $('.topbar');
    if (!topbar) return;
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        topbar.classList.toggle('scrolled', window.scrollY > 18);
        ticking = false;
      });
    }, { passive: true });
  }

  /* ───────────────────────────────────────────
   *  8. Swipe Navigation & Pull-to-Refresh (mobile)
   * ─────────────────────────────────────────── */
  function initTouchGestures() {
    let startX = 0, startY = 0, trackingSwipe = false, trackingPtr = false;
    const ptr = $('#ptrIndicator');

    document.addEventListener('touchstart', (e) => {
      if (window.innerWidth > 800) return;
      const modal = $('#workoutModal');
      if (modal && !modal.classList.contains('hidden')) return;
      if (e.target.closest('input, select, textarea, .nav-list')) return;

      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      trackingSwipe = true;
      trackingPtr = window.scrollY <= 0;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!trackingPtr || !ptr) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 24 && window.scrollY <= 0) {
        ptr.classList.remove('releasing');
        ptr.classList.add('pulling');
      }
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      if (trackingPtr && ptr && ptr.classList.contains('pulling')) {
        const dy = e.changedTouches[0].clientY - startY;
        ptr.classList.remove('pulling');
        if (dy > 80) {
          ptr.classList.add('refreshing');
          haptic(15);
          if (typeof render === 'function') render();
          setTimeout(() => {
            ptr.classList.remove('refreshing');
            ptr.classList.add('releasing');
          }, 550);
        } else {
          ptr.classList.add('releasing');
        }
      }
      trackingPtr = false;

      if (!trackingSwipe || window.innerWidth > 800) return;
      trackingSwipe = false;

      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.75) return;

      const cur = currentView();
      const idx = primaryViews.indexOf(cur);
      if (idx === -1) return;

      let next;
      if (dx < 0 && idx < primaryViews.length - 1) next = primaryViews[idx + 1];
      if (dx > 0 && idx > 0) next = primaryViews[idx - 1];

      if (next && typeof navigate === 'function') {
        haptic(10);
        navigate(next);
      }
    }, { passive: true });
  }

  /* ───────────────────────────────────────────
   *  9. Confetti / Celebration & Level-Up Effects
   * ─────────────────────────────────────────── */
  function celebrate() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cs = getComputedStyle(document.body);
    const lime = cs.getPropertyValue('--lime').trim() || '#cbf36a';
    const orange = cs.getPropertyValue('--orange').trim() || '#ff986e';
    const blue = cs.getPropertyValue('--blue').trim() || '#88c9ff';
    const colors = [lime, orange, blue, '#ffffff'];

    const count = 40;
    const container = document.createElement('div');
    Object.assign(container.style, {
      position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '90000', overflow: 'hidden'
    });
    document.body.appendChild(container);

    const particles = [];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      const size = 4 + Math.random() * 6;
      Object.assign(p.style, {
        position: 'absolute',
        width: size + 'px', height: size + 'px',
        borderRadius: '50%',
        background: colors[Math.floor(Math.random() * colors.length)],
        left: '50%', bottom: '18%',
        opacity: '1', pointerEvents: 'none'
      });
      container.appendChild(p);
      particles.push({
        el: p,
        x: 0,
        y: 0,
        vx: (Math.random() - 0.5) * 12,
        vy: -(8 + Math.random() * 12),
        gravity: 0.36,
        life: 0,
        maxLife: 75 + Math.random() * 35
      });
    }

    let raf;
    function tick() {
      let alive = false;
      for (const p of particles) {
        if (p.life >= p.maxLife) continue;
        alive = true;
        p.life++;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        p.el.style.opacity = String(Math.max(0, 1 - p.life / p.maxLife));
      }
      if (alive) raf = requestAnimationFrame(tick);
      else container.remove();
    }
    raf = requestAnimationFrame(tick);
    setTimeout(() => { cancelAnimationFrame(raf); container.remove(); }, 2400);
  }
  window.celebrate = celebrate;

  // Detect level-ups & streak increases via render() hook
  let lastLevel = null;
  let lastStreak = null;
  const _origRender = window.render;
  if (typeof _origRender === 'function') {
    window.render = function () {
      _origRender();
      highlightTodayInPlan();

      const levelText = $('#sideLevel')?.textContent;
      const streakText = $('#streakValue')?.textContent;
      const curLevel = levelText ? Number(levelText) : null;
      const curStreak = streakText ? Number(streakText) : null;

      if (lastLevel !== null && curLevel !== null && curLevel > lastLevel) {
        const levelCard = $('.level-card');
        const rankChip = $('.rank-chip');
        [levelCard, rankChip].forEach((el) => {
          if (!el) return;
          el.classList.remove('level-up-glow');
          void el.offsetWidth;
          el.classList.add('level-up-glow');
        });
        celebrate();
        haptic(40);
      }
      if (lastStreak !== null && curStreak !== null && curStreak > lastStreak) {
        const streakEl = $('#streakValue');
        if (streakEl) {
          streakEl.classList.remove('pulse');
          void streakEl.offsetWidth;
          streakEl.classList.add('pulse');
        }
      }
      lastLevel = curLevel;
      lastStreak = curStreak;
    };
  }

  function hookCelebrations() {
    const finishBtn = $('#finishWorkout');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        haptic(35);
        setTimeout(celebrate, 160);
      });
    }

    const cardioBtn = $('#cardioComplete');
    if (cardioBtn) {
      cardioBtn.addEventListener('click', () => {
        haptic(30);
        setTimeout(celebrate, 160);
      });
    }

    document.addEventListener('click', (e) => {
      const checkBtn = e.target.closest('[data-task]');
      if (!checkBtn) return;
      const task = checkBtn.dataset.task;
      if (task === 'workout' || task === 'mobility') {
        setTimeout(() => {
          const row = checkBtn.closest('.check-row');
          if (row && row.classList.contains('done')) {
            haptic(25);
            celebrate();
          }
        }, 50);
      }
    }, { passive: true });
  }

  /* ───────────────────────────────────────────
   *  10. Interactive Workout Rest Timer
   * ─────────────────────────────────────────── */
  function initRestTimer() {
    const bar = $('#restTimerBar');
    const display = $('#restTimerDisplay');
    const toggleBtn = $('#restToggle');
    const add15Btn = $('#restAdd15');
    const resetBtn = $('#restReset');
    if (!bar || !display || !toggleBtn || !add15Btn || !resetBtn) return;

    const DEFAULT_SECONDS = 90;
    let remaining = DEFAULT_SECONDS;
    let intervalId = null;

    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function updateDisplay() {
      display.textContent = formatTime(remaining);
      bar.classList.toggle('running', intervalId !== null);
      toggleBtn.textContent = intervalId !== null ? 'Pause' : (remaining < DEFAULT_SECONDS && remaining > 0 ? 'Resume' : 'Start');
    }

    function stopTimer() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      updateDisplay();
    }

    toggleBtn.addEventListener('click', () => {
      if (intervalId !== null) {
        stopTimer();
        return;
      }
      if (remaining <= 0) remaining = DEFAULT_SECONDS;
      intervalId = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
          remaining = 0;
          stopTimer();
          haptic(40);
          if (typeof window.showToast === 'function') {
            window.showToast('Rest complete — next set ready.');
          }
          remaining = DEFAULT_SECONDS;
          updateDisplay();
        } else {
          updateDisplay();
        }
      }, 1000);
      updateDisplay();
    });

    add15Btn.addEventListener('click', () => {
      remaining = Math.min(remaining + 15, 300);
      updateDisplay();
    });

    resetBtn.addEventListener('click', () => {
      remaining = DEFAULT_SECONDS;
      stopTimer();
    });

    // Reset timer whenever modal closes
    const closeBtn = $('#closeModal');
    const modal = $('#workoutModal');
    if (closeBtn) closeBtn.addEventListener('click', () => { remaining = DEFAULT_SECONDS; stopTimer(); });
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) { remaining = DEFAULT_SECONDS; stopTimer(); } });
    const finishBtn = $('#finishWorkout');
    if (finishBtn) finishBtn.addEventListener('click', () => { remaining = DEFAULT_SECONDS; stopTimer(); });

    updateDisplay();
  }

  /* ───────────────────────────────────────────
   *  11. Dynamic Theme-Color & Native StatusBar Sync
   * ─────────────────────────────────────────── */
  function syncThemeColor() {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    const bg = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#111310';
    meta.content = bg;

    if (isNative && CapPlugins.StatusBar) {
      try {
        const hex = bg === '#000' ? '#000000' : bg;
        CapPlugins.StatusBar.setBackgroundColor({ color: hex });
        CapPlugins.StatusBar.setStyle({ style: 'DARK' });
      } catch {}
    }
  }

  /* ───────────────────────────────────────────
   *  11b. Native Local Notifications (Capacitor)
   * ─────────────────────────────────────────── */
  function initNativeReminders() {
    if (!isNative || !CapPlugins.LocalNotifications) return;
    const btn = $('#enableNotifications');
    if (!btn) return;

    // Replace web-only handler by intercepting in capture phase
    btn.addEventListener('click', async (e) => {
      e.stopImmediatePropagation();
      try {
        const perm = await CapPlugins.LocalNotifications.requestPermissions();
        if (perm.display === 'granted') {
          const [hour, minute] = ($('#reminderTime')?.value || '18:00').split(':').map(Number);
          await CapPlugins.LocalNotifications.cancel({ notifications: [{ id: 1001 }] });
          await CapPlugins.LocalNotifications.schedule({
            notifications: [{
              id: 1001,
              title: 'Fuel check-in',
              body: 'Your daily workout & cardio challenge are waiting.',
              schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
              smallIcon: 'ic_stat_fuel',
              iconColor: '#CBF36A'
            }]
          });
          if (typeof window.showToast === 'function') {
            window.showToast(`Daily reminder set for ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}.`);
          }
        } else if (typeof window.showToast === 'function') {
          window.showToast('Notification permission was not granted.');
        }
      } catch {
        if (typeof window.showToast === 'function') {
          window.showToast('Unable to schedule native reminder.');
        }
      }
    }, true);
  }

  new MutationObserver(syncThemeColor).observe(document.body, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  /* ───────────────────────────────────────────
   *  12. Enhanced Toast
   * ─────────────────────────────────────────── */
  if (typeof window.showToast === 'function') {
    const _origToast = window.showToast;
    window.showToast = function (message) {
      let icon = '✓';
      const lower = message.toLowerCase();
      if (lower.includes('streak')) icon = '♨';
      else if (lower.includes('rest')) icon = '◷';
      else if (lower.includes('reset') || lower.includes('unchecked')) icon = '↩';
      else if (lower.includes('saved') || lower.includes('profile') || lower.includes('setup')) icon = '⚙';

      haptic(10);
      _origToast(message);
      const el = $('#toast');
      if (el) el.textContent = icon + '  ' + message;
    };
  }

  /* ───────────────────────────────────────────
   *  13. Keyboard Shortcuts (desktop)
   * ─────────────────────────────────────────── */
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable) return;

    const key = e.key;
    if (key >= '1' && key <= '5') {
      e.preventDefault();
      const view = primaryViews[Number(key) - 1];
      if (view && typeof navigate === 'function') navigate(view);
      return;
    }

    if ((key === 's' || key === 'S') && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const btn = $('#startWorkout');
      if (btn) btn.click();
      return;
    }

    if (key === 'Escape') {
      const modal = $('#workoutModal');
      if (modal && !modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
      }
      const banner = $('.install-banner');
      if (banner) removeBanner(banner);
    }
  });

  /* ───────────────────────────────────────────
   *  Initialization
   * ─────────────────────────────────────────── */
  function init() {
    if (isNative && CapPlugins.SplashScreen) {
      try { CapPlugins.SplashScreen.hide(); } catch {}
    } else {
      showSplash();
    }
    createBottomNav();
    initScrollHeader();
    initTouchGestures();
    hookCelebrations();
    initRestTimer();
    initNativeReminders();
    syncThemeColor();
    highlightTodayInPlan();

    // Respect initial URL hash (e.g. PWA shortcuts)
    const hashView = location.hash.replace('#', '');
    if (allViews.includes(hashView) && hashView !== 'today' && typeof navigate === 'function') {
      navigate(hashView);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
