/* ═══════════════════════════════════════════════════════════════
   Просмотр фото крупно (Правки.pdf, п. 1.3).
   Точки вызова:
     • <a href="полный-файл" data-lightbox data-lightbox-group="works"
          data-lightbox-caption="AirTouch · Мария К.">фото</a>;
     • <button data-lightbox-open data-lightbox-placeholder="…"> —
       для сертификата, пока нет скана (показываем заглушку).
   Оверлей — нативный <dialog> (фокус-трап, Esc, ::backdrop без
   библиотек). Стрелки листают группу по кругу, клик мимо и Esc
   закрывают, фокус возвращается на инициатора.
   Без JS ссылки открывают файл в новой вкладке (обычный href).
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const dialog = document.querySelector('[data-lightbox-dialog]');
  if (!dialog) return;

  const img = dialog.querySelector('[data-lightbox-image]');
  const placeholder = dialog.querySelector('[data-lightbox-placeholder]');
  const placeholderText = dialog.querySelector('[data-lightbox-placeholder-text]');
  const caption = dialog.querySelector('[data-lightbox-caption]');
  const counter = dialog.querySelector('[data-lightbox-counter]');
  const prev = dialog.querySelector('[data-lightbox-prev]');
  const next = dialog.querySelector('[data-lightbox-next]');
  const closeButton = dialog.querySelector('[data-lightbox-close]');

  const links = Array.from(document.querySelectorAll('[data-lightbox]'));
  const openers = Array.from(document.querySelectorAll('[data-lightbox-open]'));

  let items = [];
  let index = 0;
  let lastFocused = null;

  const toItem = (el) => ({
    src: el.getAttribute('href') || el.dataset.lightboxSrc || '',
    alt: el.dataset.lightboxAlt || '',
    caption: el.dataset.lightboxCaption || '',
    placeholder: el.dataset.lightboxPlaceholder || '',
  });

  const render = () => {
    const item = items[index];
    if (!item) return;

    const hasImage = Boolean(item.src);

    if (img) {
      img.hidden = !hasImage;

      if (hasImage) {
        img.src = item.src;
        img.alt = item.alt;
      } else {
        img.removeAttribute('src');
      }
    }

    if (placeholder) {
      placeholder.hidden = hasImage;
      if (!hasImage && placeholderText) placeholderText.textContent = item.placeholder;
    }

    if (caption) caption.textContent = item.caption;

    const multiple = items.length > 1;

    if (counter) counter.textContent = multiple ? index + 1 + ' из ' + items.length : '';
    if (prev) prev.hidden = !multiple;
    if (next) next.hidden = !multiple;
  };

  const open = (list, start) => {
    items = list;
    index = start;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    render();

    document.documentElement.classList.add('is-scroll-locked');

    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };

  const unlock = () => {
    document.documentElement.classList.remove('is-scroll-locked');
    lastFocused?.focus({ preventScroll: true });
  };

  const step = (direction) => {
    if (items.length < 2) return;
    index = (index + direction + items.length) % items.length;
    render();
  };

  links.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();

      const group = link.dataset.lightboxGroup;
      const list = group
        ? links.filter((node) => node.dataset.lightboxGroup === group)
        : [link];
      const start = group ? list.indexOf(link) : 0;

      open(list.map(toItem), Math.max(0, start));
    });
  });

  openers.forEach((opener) => {
    opener.addEventListener('click', () => open([toItem(opener)], 0));
  });

  closeButton?.addEventListener('click', () => dialog.close());
  prev?.addEventListener('click', () => step(-1));
  next?.addEventListener('click', () => step(1));

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    }
  });

  dialog.addEventListener('close', unlock);
  dialog.addEventListener('cancel', unlock);
})();
