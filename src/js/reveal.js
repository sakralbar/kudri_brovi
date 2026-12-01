/* ═══════════════════════════════════════════════════════════════
   Универсальный «показать ещё» для свёрнутых списков на мобайле.
   Разметка: контейнер [data-reveal] + кнопка [data-reveal-toggle]
   с aria-expanded / aria-controls. Скрипт только переключает
   data-revealed="true|false" на контейнере — показ элементов и
   подписи кнопки описаны утилитами group-data-[revealed=true]:…
   Без JS контент остаётся в DOM (просто свёрнут на мобайле).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const toggles = document.querySelectorAll('[data-reveal-toggle]');
  if (!toggles.length) return;

  for (const button of toggles) {
    const card = button.closest('[data-reveal]');
    if (!card) continue;

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      card.dataset.revealed = String(open);
    });
  }
})();
