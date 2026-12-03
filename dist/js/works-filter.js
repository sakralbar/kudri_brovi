/* ═══════════════════════════════════════════════════════════════
   Блок 22. «Наши работы» — фильтр по технике окрашивания.
   Разметка: группа чипов [data-works-filter] с кнопками
   [data-work-filter="all|airtouch|…"], список [data-works-list],
   карточки — прямые дети списка с [data-service].
   Скрипт переключает aria-pressed у чипов и hidden у карточек,
   затем просит слайдер (src/js/result-slider.js) пересчитать точки —
   событие result-slider:refresh. Без JS видны все карточки,
   чипы остаются обычными кнопками без действия.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const group = document.querySelector('[data-works-filter]');
  const list = document.querySelector('[data-works-list]');
  if (!group || !list) return;

  const chips = [...group.querySelectorAll('[data-work-filter]')];
  const cards = [...list.querySelectorAll('[data-service]')];
  if (!chips.length || !cards.length) return;

  const apply = (filter) => {
    chips.forEach((chip) => {
      chip.setAttribute(
        'aria-pressed',
        String(chip.dataset.workFilter === filter),
      );
    });

    cards.forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.service !== filter;
    });

    // пересчёт карусели: точки и прокрутка строятся по видимым карточкам
    list.dispatchEvent(
      new CustomEvent('result-slider:refresh', { bubbles: true }),
    );
  };

  group.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-work-filter]');
    if (!chip || !group.contains(chip)) return;

    apply(chip.dataset.workFilter);
  });
})();
