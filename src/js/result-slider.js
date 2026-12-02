/* ═══════════════════════════════════════════════════════════════
   Блок 11. Слайдер «Результат: фото до и после».
   Разметка: контейнер [data-result-slider], трек [data-result-track]
   (обычный scroll-snap-контейнер), кнопки [data-result-prev] /
   [data-result-next], счётчик [data-result-counter].
   Скрипт ничего не рендерит: он только листает трек на страницу
   (столько карточек, сколько видно), обновляет подпись «1–2 из N»
   и включает/выключает стрелки на краях. Без JS трек скроллится
   пальцем/колесом и клавиатурой (tabindex на треке).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const root = document.querySelector('[data-result-slider]');
  if (!root) return;

  const track = root.querySelector('[data-result-track]');
  const slides = track ? Array.from(track.children) : [];
  const prev = root.querySelector('[data-result-prev]');
  const next = root.querySelector('[data-result-next]');
  const counter = root.querySelector('[data-result-counter]');

  if (!track || slides.length < 2) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
  const step = () => slides[0].getBoundingClientRect().width + gap();
  const perView = () => Math.max(1, Math.round((track.clientWidth + gap()) / step()));
  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);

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
  };

  const scheduleUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const go = (direction) => {
    track.scrollBy({
      left: direction * perView() * step(),
      behavior: reduceMotion.matches ? 'auto' : 'smooth',
    });
  };

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));

  track.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);

  update();
})();
