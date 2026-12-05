/* ═══════════════════════════════════════════════════════════════
   Плашка cookies (Правки.pdf, п. 1.2).
   Согласие хранится в localStorage['kb-cookie-consent']:
   { v: 1, choice: 'all' | 'necessary', ts }. Пока выбора нет —
   плашка видна; «Принять» / «Только необходимые» / крестик
   записывают выбор и скрывают её. Плашка не модальная: прокрутку
   не блокирует. Событие cookies:decided — для будущих счётчиков.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  const banner = document.querySelector('[data-cookie-banner]');
  if (!banner) return;

  const KEY = 'kb-cookie-consent';

  const read = () => {
    try {
      return JSON.parse(window.localStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  };

  const save = (choice) => {
    try {
      window.localStorage.setItem(
        KEY,
        JSON.stringify({ v: 1, choice, ts: Date.now() }),
      );
    } catch {
      /* приватный режим: согласие живёт до перезагрузки */
    }
  };

  if (read()) return;

  banner.hidden = false;

  banner.addEventListener('click', (event) => {
    const accept = event.target.closest('[data-cookie-accept]');
    const necessary = event.target.closest('[data-cookie-necessary]');
    const close = event.target.closest('[data-cookie-close]');

    if (!accept && !necessary && !close) return;

    const choice = accept ? 'all' : 'necessary';

    save(choice);
    banner.hidden = true;
    banner.dispatchEvent(
      new CustomEvent('cookies:decided', { bubbles: true, detail: { choice } }),
    );
  });
})();
