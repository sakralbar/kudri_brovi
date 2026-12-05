/**
 * Блок 1. Header — поведение.
 *
 *  • десктоп (≥1280): второй уровень открывается по наведению и по фокусу,
 *    синхронизирует aria-expanded, закрывается по Esc и по клику вне шапки;
 *  • мобайл (<1280): бургер открывает меню, аккордеоны «Услуги» / «О студии»,
 *    блокировка прокрутки страницы, Esc закрывает меню.
 *
 * Без JS вёрстка остаётся рабочей: второй уровень показывается по :hover/:focus-within
 * (CSS), пункты меню — обычные ссылки.
 */

(() => {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;

  /* ═══ Текущий раздел: body[data-current-section] → aria-current ═
     Пилюли «Услуги» размечены data-section; без JS остаётся состояние
     по умолчанию (страница услуги — «Косметология»). */
  const currentSection = document.body.dataset.currentSection;
  if (currentSection) {
    const pills = [...header.querySelectorAll('[data-section]')];
    const matches = pills.filter((pill) => pill.dataset.section === currentSection);
    if (matches.length) {
      pills.forEach((pill) => matches.includes(pill) || pill.removeAttribute('aria-current'));
      matches.forEach((pill) => pill.setAttribute('aria-current', 'true'));
    }
  }

  const DESKTOP = '(min-width: 1280px)';
  const HOVER_NONE = '(hover: none)';

  /* ═══ Мобайл: шапка прячется при прокрутке вниз ══════════════
     После первого экрана шапка уезжает вверх при прокрутке вниз и
     возвращается при прокрутке вверх. Навигация и панель записи
     не прячутся. Открытое меню и десктоп шапку не прячут. */
  const desktopQuery = window.matchMedia(DESKTOP);
  const hero = document.querySelector('[data-booking-start]');
  let lastScrollY = window.scrollY;
  let headerHidden = false;
  let scrollFrame = 0;

  const setHeaderHidden = (next) => {
    if (next === headerHidden) return;
    headerHidden = next;
    header.toggleAttribute('data-hidden', next);
    document.documentElement.classList.toggle('is-header-hidden', next);
    document.dispatchEvent(new CustomEvent('site-header:change'));
  };

  const syncHeader = () => {
    scrollFrame = 0;

    if (desktopQuery.matches || header.hasAttribute('data-menu-open')) {
      setHeaderHidden(false);
      lastScrollY = window.scrollY;
      return;
    }

    const y = window.scrollY;
    const delta = y - lastScrollY;
    lastScrollY = y;

    if (y <= 8) {
      setHeaderHidden(false);
      return;
    }

    if (Math.abs(delta) < 6) return;

    const heroEnded = !hero || hero.getBoundingClientRect().bottom <= header.offsetHeight + 1;
    if (!heroEnded) {
      setHeaderHidden(false);
      return;
    }

    setHeaderHidden(delta > 0);
  };

  const requestSync = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(syncHeader);
  };

  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync);

  /* ═══ Десктоп: второй уровень ═════════════════════════════════ */

  const navItems = [...header.querySelectorAll('[data-nav-item]')];

  const setNavOpen = (item, open) => {
    item.toggleAttribute('data-open', open);
    item.querySelector('[data-nav-trigger]')?.setAttribute('aria-expanded', String(open));
    header.toggleAttribute('data-nav-open', navItems.some((node) => node.hasAttribute('data-open')));
  };

  const closeAllNav = () => navItems.forEach((item) => setNavOpen(item, false));

  navItems.forEach((item) => {
    const trigger = item.querySelector('[data-nav-trigger]');
    let timer = 0;

    const open = () => {
      window.clearTimeout(timer);
      // после Esc ждём, пока курсор/фокус уйдут с пункта (флаг снимается там же)
      if (item.hasAttribute('data-dismissed')) return;
      setNavOpen(item, true);
    };

    const close = (delay = 140) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setNavOpen(item, false), delay);
    };

    item.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') open();
    });

    item.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      item.removeAttribute('data-dismissed');
      close();
    });

    item.addEventListener('focusin', open);

    item.addEventListener('focusout', (event) => {
      if (item.contains(event.relatedTarget)) return;
      item.removeAttribute('data-dismissed');
      close(0);
    });

    // Esc: закрыть и вернуть фокус на пункт; hover снова заработает после ухода курсора
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !item.hasAttribute('data-open')) return;
      setNavOpen(item, false);
      item.dataset.dismissed = 'true';
      trigger?.focus();
    });

    // на устройствах без hover (тач) пункт-ссылка переключает панель
    trigger?.addEventListener('click', (event) => {
      if (!window.matchMedia(HOVER_NONE).matches) return;
      event.preventDefault();
      const willOpen = !item.hasAttribute('data-open');
      navItems.forEach((node) => node !== item && setNavOpen(node, false));
      setNavOpen(item, willOpen);
    });
  });

  document.addEventListener('pointerdown', (event) => {
    if (!header.contains(event.target)) closeAllNav();
  });

  /* ═══ Мобайл: меню и аккордеоны ═══════════════════════════════ */

  const toggle = header.querySelector('[data-menu-toggle]');
  const menu = header.querySelector('[data-mobile-menu]');
  const mmItems = [...header.querySelectorAll('[data-mm-item]')];

  const setMmOpen = (item, open) => {
    item.toggleAttribute('data-open', open);
    item.querySelector('[data-mm-trigger]')?.setAttribute('aria-expanded', String(open));
  };

  const closeAllMm = () => mmItems.forEach((item) => setMmOpen(item, false));

  const setMenuOpen = (open) => {
    if (open) setHeaderHidden(false);
    header.toggleAttribute('data-menu-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.documentElement.classList.toggle('is-scroll-locked', open);
    document.dispatchEvent(new CustomEvent('site-header:change'));
    if (!open) closeAllMm();
    else window.setTimeout(() => menu?.querySelector('a, button')?.focus({ preventScroll: true }), 60);
  };

  toggle?.addEventListener('click', () => {
    setMenuOpen(!header.hasAttribute('data-menu-open'));
  });

  mmItems.forEach((item) => {
    item.querySelector('[data-mm-trigger]')?.addEventListener('click', () => {
      const willOpen = !item.hasAttribute('data-open');
      mmItems.forEach((node) => node !== item && setMmOpen(node, false));
      setMmOpen(item, willOpen);
    });
  });

  // переход по ссылке внутри меню — закрываем панель
  menu?.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) setMenuOpen(false);
  });

  /* ═══ Общее: Esc и смена раскладки ════════════════════════════ */

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (header.hasAttribute('data-menu-open')) {
      setMenuOpen(false);
      toggle?.focus();
    }
    closeAllNav();
  });

  desktopQuery.addEventListener('change', (event) => {
    if (event.matches) {
      setMenuOpen(false);
      closeAllNav();
    }
  });
})();
