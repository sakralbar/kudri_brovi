/* ═══════════════════════════════════════════════════════════════
   Блок 4. Page nav — подсветка активного пункта при прокрутке.

   • Активным считается последняя секция, чей верх поднялся выше
     нижней кромки липкой навигации. Пока не дошли до первой
     секции — активного пункта нет (в разметке aria-current не
     проставлен, скрипт его не добавляет).
   • На телефоне список пилюль подкручивается по горизонтали,
     чтобы активный пункт не уходил за край экрана.
   • Пересчёт при прокрутке, ресайзе и смене состояния шапки
     (site-header.js шлёт событие site-header:change).
   Без JS якоря работают, подсветки нет.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const nav = document.querySelector('[data-page-nav]');
  if (!nav) return;

  const list = nav.querySelector('ul');
  const links = Array.from(nav.querySelectorAll('[data-page-nav-link]'));
  const items = links
    .map((link) => ({
      link,
      section: document.querySelector(link.getAttribute('href')),
    }))
    .filter((item) => item.section);

  if (!items.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let frame = 0;

  /* активный пункт не должен уходить за край прокручиваемого списка */
  const revealLink = (link) => {
    if (!list) return;

    const linkRect = link.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    const pad = 16;
    let delta = 0;

    if (linkRect.left < listRect.left + pad) {
      delta = linkRect.left - listRect.left - pad;
    } else if (linkRect.right > listRect.right - pad) {
      delta = linkRect.right - listRect.right + pad;
    }

    if (!delta) return;

    list.scrollTo({
      left: list.scrollLeft + delta,
      behavior: reduceMotion.matches ? 'auto' : 'smooth',
    });
  };

  const setActive = (item) => {
    if (item === active) return;
    active = item;

    links.forEach((link) => {
      if (item && link === item.link) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (item) revealLink(item.link);
  };

  const update = () => {
    frame = 0;

    /* линия «секция достигнута»: высота шапки и навигации + запас.
       Считаем от постоянных высот, а не от scroll-padding: когда шапка
       прячется, отступ меняется, а положение секции — нет. Пока
       навигация в потоке (до первого экрана), линия выше всех секций —
       активного пункта нет. */
    const header = document.querySelector('[data-site-header]');
    const headerHeight = header ? header.offsetHeight : 0;
    const line = headerHeight + nav.offsetHeight + 28;
    let current = null;

    for (const item of items) {
      const top = item.section.getBoundingClientRect().top;
      if (top > line) break;
      current = item;
    }

    setActive(current);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  document.addEventListener('site-header:change', schedule);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule);
  } else {
    schedule();
  }
})();
