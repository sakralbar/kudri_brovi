/* ═══════════════════════════════════════════════════════════════
   Блоки 11, 13, 14 и 22. Один скрипт на все слайдеры страницы:
   «Результат: фото до и после» (11), «Кто проводит процедуру» (13),
   «Отзывы о HydraFacial» (14) и «Наши работы» (22).
   Разметка: любой контейнер [data-result-slider] (их может быть
   несколько), внутри — трек [data-result-track] (обычный
   scroll-snap-контейнер), кнопки [data-result-prev] /
   [data-result-next], необязательные счётчик [data-result-counter]
   и точки-пагинация [data-result-dots].
   Скрипт листает трек на страницу (столько карточек, сколько видно),
   обновляет подпись «1–2 из N», включает/выключает стрелки на краях
   и подсвечивает активную точку (сами точки создаются по числу
   карточек, если контейнер [data-result-dots] есть в разметке).
   Фильтр работ (src/js/works-filter.js) присылает событие
   result-slider:refresh: точки пересобираются по видимым карточкам
   (hidden), обработчики повторно не навешиваются.
   Без JS трек скроллится пальцем/колесом и клавиатурой (tabindex).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const roots = document.querySelectorAll('[data-result-slider]');
  if (!roots.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  const init = (root) => {
    const track = root.querySelector('[data-result-track]');
    if (!track) return;

    const state =
      root.__resultSlider ||
      (root.__resultSlider = { bound: false, dots: [], frame: 0 });

    const prev = root.querySelector('[data-result-prev]');
    const next = root.querySelector('[data-result-next]');
    const counter = root.querySelector('[data-result-counter]');
    const dotsBox = root.querySelector('[data-result-dots]');

    // после фильтра часть карточек скрыта (hidden) — считаем только видимые
    state.slides = Array.from(track.children).filter((slide) => !slide.hidden);
    if (!state.slides.length) return;

    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = () => state.slides[0].getBoundingClientRect().width + gap();
    const perView = () =>
      Math.max(1, Math.round((track.clientWidth + gap()) / step()));
    const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const index = () =>
      Math.min(
        state.slides.length - 1,
        Math.max(0, Math.round(track.scrollLeft / step())),
      );

    state.goTo = (i) => {
      track.scrollTo({ left: i * step(), behavior: behavior() });
    };

    state.go = (direction) => {
      track.scrollBy({
        left: direction * perView() * step(),
        behavior: behavior(),
      });
    };

    state.update = () => {
      state.frame = 0;

      const total = state.slides.length;
      const size = step() || 1;
      const first = Math.min(total, Math.round(track.scrollLeft / size) + 1);
      const last = Math.min(total, first + perView() - 1);

      if (counter) {
        counter.textContent =
          last > first
            ? `${first}–${last} из ${total}`
            : `${first} из ${total}`;
      }

      if (prev) prev.disabled = track.scrollLeft <= 1;
      if (next) next.disabled = track.scrollLeft >= maxScroll() - 1;

      if (state.dots.length) {
        const active = index();

        state.dots.forEach(({ dot, mark }, i) => {
          const isActive = i === active;

          mark.classList.toggle('w-5.5', isActive);
          mark.classList.toggle('bg-accent', isActive);
          mark.classList.toggle('w-2', !isActive);
          mark.classList.toggle('bg-dot-idle', !isActive);

          if (isActive) dot.setAttribute('aria-current', 'true');
          else dot.removeAttribute('aria-current');
        });
      }
    };

    state.scheduleUpdate = () => {
      if (!state.frame) {
        state.frame = requestAnimationFrame(() => state.update());
      }
    };

    if (dotsBox) {
      dotsBox.replaceChildren();
      state.dots = [];

      /* одна карточка — листать нечего: пагинация не нужна и скрывается
         (у блока специалистов одна карточка — это штатное состояние) */
      const hasPages = state.slides.length > 1;
      dotsBox.hidden = !hasPages;

      const label = dotsBox.dataset.resultDotsLabel || 'элементу';

      if (hasPages) {
        state.slides.forEach((slide, i) => {
          const dot = document.createElement('button');
          const mark = document.createElement('span');

          dot.type = 'button';
          /* область нажатия 44 px, видимая точка — 8 px (Правки.pdf, п. 5.1) */
          dot.className =
            '-mx-2.5 flex size-11 items-center justify-center rounded-pill';
          dot.setAttribute('aria-label', `Перейти к ${label} ${i + 1}`);

          mark.className =
            'h-2 w-2 rounded-pill bg-dot-idle transition-[width,background-color]';

          dot.append(mark);
          dot.addEventListener('click', () =>
            root.__resultSlider?.goTo(i),
          );

          dotsBox.append(dot);
          state.dots.push({ dot, mark });
        });
      }
    }

    if (!state.bound) {
      state.bound = true;

      prev?.addEventListener('click', () => root.__resultSlider?.go(-1));
      next?.addEventListener('click', () => root.__resultSlider?.go(1));

      track.addEventListener(
        'scroll',
        () => root.__resultSlider?.scheduleUpdate(),
        { passive: true },
      );
      window.addEventListener('resize', () =>
        root.__resultSlider?.scheduleUpdate(),
      );
    }

    state.update();
  };

  // пересчёт после фильтра работ: точки пересобираются по видимым карточкам
  document.addEventListener('result-slider:refresh', (event) => {
    const root =
      event.target instanceof Element
        ? event.target.closest('[data-result-slider]')
        : null;
    if (!root) return;

    const track = root.querySelector('[data-result-track]');
    if (track) track.scrollLeft = 0;

    init(root);
  });

  roots.forEach(init);
})();
