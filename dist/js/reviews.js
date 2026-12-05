/* ═══════════════════════════════════════════════════════════════
   Блок 14. Отзывы — «Читать полностью» / «Свернуть».
   Разметка: карточка [data-review] (класс group), текст
   [data-review-text] с line-clamp, кнопка [data-review-toggle]
   с aria-expanded / aria-controls.
   Скрипт только переключает data-open у карточки: раскрытие
   текста и подписи кнопки описаны утилитами
   group-data-[open]:… — страница не прыгает, якорь не нужен.
   Без JS текст остаётся свёрнутым (как и раньше).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const buttons = document.querySelectorAll('[data-review-toggle]');
  if (!buttons.length) return;

  for (const button of buttons) {
    const card = button.closest('[data-review]');
    if (!card) continue;

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      card.toggleAttribute('data-open', open);
    });
  }
})();
