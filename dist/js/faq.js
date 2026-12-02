/* ═══════════════════════════════════════════════════════════════
   Аккордеон FAQ (блок 16).
   Разметка: элемент [data-faq-item] с data-open, кнопка
   [data-faq-toggle] с aria-expanded / aria-controls и панель
   [data-faq-panel]. Скрипт только переключает data-open и
   aria-атрибуты — раскрытие (grid-rows 0fr → 1fr) описано
   утилитами group-data-[open=true]:…, поэтому ответы всегда
   остаются в DOM, а анимация — на CSS (300 ms).
   Без JS первый вопрос остаётся открытым, остальные свёрнуты.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const buttons = document.querySelectorAll('[data-faq-toggle]');
  if (!buttons.length) return;

  for (const button of buttons) {
    const item = button.closest('[data-faq-item]');
    if (!item) continue;

    const panel = item.querySelector('[data-faq-panel]');

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      item.dataset.open = String(open);
      if (panel) panel.setAttribute('aria-hidden', String(!open));
    });
  }
})();
