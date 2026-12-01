/* ═══════════════════════════════════════════════════════════════
   Блок 4. Page nav — подсветка активного пункта при прокрутке.
   Без JS якоря работают; скрипт только переключает .pill--active.
   Если целевых секций на странице ещё нет — ничего не делает.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const nav = document.querySelector('[data-page-nav]');
  if (!nav) return;

  const links = Array.from(nav.querySelectorAll('[data-page-nav-link]'));
  const items = links
    .map((link) => ({ link, section: document.querySelector(link.getAttribute('href')) }))
    .filter((item) => item.section);

  if (!items.length) return;

  const setActive = (active) => {
    links.forEach((link) => {
      const isActive = link === active;
      link.classList.toggle('pill--active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };

  /* верхняя граница «рабочей» зоны: шапка + липкая навигация */
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (!visible.length) return;

      const current = items.find((item) => item.section === visible[0].target);
      if (current) setActive(current.link);
    },
    { rootMargin: '-170px 0px -55% 0px', threshold: 0 },
  );

  items.forEach((item) => observer.observe(item.section));
})();
