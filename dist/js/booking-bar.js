/* ═══════════════════════════════════════════════════════════════
   Панель записи на телефоне (Правки.pdf, п. 1.1).
   Разметка: [data-booking-bar] (изначально hidden), hero с хуком
   [data-booking-start], блок «Как записаться…» — [data-booking-stop]
   (или #contacts).
   Панель показывается после первого экрана и прячется, когда дошли
   до блока карты; на десктопе и при открытом меню её нет.
   Высота панели пишется в --booking-bar-h: от неё считается низ
   плашки cookies (25-cookies.html).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const bar = document.querySelector('[data-booking-bar]');
  if (!bar) return;

  const header = document.querySelector('[data-site-header]');
  const hero = document.querySelector('[data-booking-start]');
  const stop = document.querySelector('[data-booking-stop]') || document.querySelector('#contacts');
  const desktop = window.matchMedia('(min-width: 1280px)');

  let heroPassed = !hero;
  let stopReached = false;

  const sync = () => {
    const menuOpen = Boolean(header && header.hasAttribute('data-menu-open'));
    const visible = !desktop.matches && heroPassed && !stopReached && !menuOpen;

    bar.hidden = !visible;

    document.documentElement.style.setProperty(
      '--booking-bar-h',
      visible ? bar.offsetHeight + 'px' : '0px',
    );
  };

  if (hero) {
    new IntersectionObserver((entries) => {
      const entry = entries[0];
      heroPassed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      sync();
    }).observe(hero);
  }

  if (stop) {
    new IntersectionObserver((entries) => {
      const entry = entries[0];
      /* скрыта и когда блок карты в зоне видимости, и когда уже пройден */
      stopReached = entry.isIntersecting || entry.boundingClientRect.top < 0;
      sync();
    }).observe(stop);
  }

  window.addEventListener('resize', sync);
  desktop.addEventListener('change', sync);
  document.addEventListener('site-header:change', sync);

  sync();
})();
