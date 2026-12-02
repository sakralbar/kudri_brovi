/* ═══════════════════════════════════════════════════════════════
   Блоки 11, 13 и 14. Один скрипт на все слайдеры страницы:
   «Результат: фото до и после» (11), «Кто проводит процедуру» (13)
   и «Отзывы о HydraFacial» (14).
   Разметка: любой контейнер [data-result-slider] (их может быть
   несколько), внутри — трек [data-result-track] (обычный
   scroll-snap-контейнер), кнопки [data-result-prev] /
   [data-result-next], необязательные счётчик [data-result-counter]
   и точки-пагинация [data-result-dots].
   Скрипт листает трек на страницу (столько карточек, сколько видно),
   обновляет подпись «1–2 из N», включает/выключает стрелки на краях
   и подсвечивает активную точку (сами точки создаются по числу
   карточек, если контейнер [data-result-dots] есть в разметке).
   Без JS трек скроллится пальцем/колесом и клавиатурой (tabindex).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const roots = document.querySelectorAll('[data-result-slider]');
  if (!roots.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  for (const root of roots) {
    const track = root.querySelector('[data-result-track]');
    const slides = track ? Array.from(track.children) : [];
    if (!track || slides.length < 2) continue;

    const prev = root.querySelector('[data-result-prev]');
    const next = root.querySelector('[data-result-next]');
    const counter = root.querySelector('[data-result-counter]');
    const dotsBox = root.querySelector('[data-result-dots]');
    const dots = [];

    let frame = 0;

    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = () => slides[0].getBoundingClientRect().width + gap();
    const perView = () => Math.max(1, Math.round((track.clientWidth + gap()) / step()));
    const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const index = () =>
      Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / step())));

    const goTo = (i) => {
      track.scrollTo({ left: i * step(), behavior: behavior() });
    };

    const go = (direction) => {
      track.scrollBy({ left: direction * perView() * step(), behavior: behavior() });
    };

    const update = () => {
      frame = 0;

      const first = Math.min(slides.length, Math.round(track.scrollLeft / step()) + 1);
      const last = Math.min(slides.length, first + perView() - 1);

      if (counter) {
        counter.textContent =
          last > first
            ? `${first}–${last} из ${slides.length}`
            : `${first} из ${slides.length}`;
      }

      if (prev) prev.disabled = track.scrollLeft <= 1;
      if (next) next.disabled = track.scrollLeft >= maxScroll() - 1;

      if (dots.length) {
        const active = index();

        dots.forEach((dot, i) => {
          const isActive = i === active;

          dot.classList.toggle('w-[22px]', isActive);
          dot.classList.toggle('bg-accent', isActive);
          dot.classList.toggle('w-2', !isActive);
          dot.classList.toggle('bg-dot-idle', !isActive);

          if (isActive) dot.setAttribute('aria-current', 'true');
          else dot.removeAttribute('aria-current');
        });
      }
    };

    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    if (dotsBox) {
      const label = dotsBox.dataset.resultDotsLabel || 'элементу';

      slides.forEach((slide, i) => {
        const dot = document.createElement('button');

        dot.type = 'button';
        dot.className = 'h-2 w-2 rounded-pill bg-dot-idle transition-[width,background-color]';
        dot.setAttribute('aria-label', `Перейти к ${label} ${i + 1}`);
        dot.addEventListener('click', () => goTo(i));

        dotsBox.append(dot);
        dots.push(dot);
      });
    }

    prev?.addEventListener('click', () => go(-1));
    next?.addEventListener('click', () => go(1));

    track.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    update();
  }
})();
