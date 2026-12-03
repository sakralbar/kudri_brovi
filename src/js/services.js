/* ═══════════════════════════════════════════════════════════════
   Блок 19. «Услуги» — «Показать ещё» / «Свернуть».
   Разметка: список [data-services-list], карточки сверх видимых —
   [data-service-extra] (в исходнике hidden), кнопка [data-services-toggle]
   с aria-expanded / aria-controls и подписью [data-services-toggle-label].
   Скрипт только переключает hidden у карточек и подпись кнопки.
   Состояния из макета: 2 карточки — extras нет, кнопка скрывается;
   12 карточек — extras без hidden, кнопка сразу «Свернуть».
   Без JS контент остаётся в DOM (свёрнутые карточки просто скрыты).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const list = document.querySelector('[data-services-list]');
  const toggle = document.querySelector('[data-services-toggle]');
  if (!list || !toggle) return;

  const moreWrap = toggle.closest('[data-services-more]') ?? toggle;
  const extra = [...list.querySelectorAll('[data-service-extra]')];
  if (!extra.length) {
    moreWrap.hidden = true;
    return;
  }

  const label = toggle.querySelector('[data-services-toggle-label]');

  const setExpanded = (expanded) => {
    extra.forEach((card) => {
      card.hidden = !expanded;
    });
    toggle.setAttribute('aria-expanded', String(expanded));
    if (label) label.textContent = expanded ? 'Свернуть' : 'Показать ещё';
  };

  // поддержка состояния «12 карточек»: extras без hidden считаем раскрытыми
  setExpanded(extra.some((card) => !card.hidden));

  toggle.addEventListener('click', () => {
    setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
  });
})();