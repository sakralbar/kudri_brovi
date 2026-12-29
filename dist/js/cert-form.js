/**
 * Страница «Подарочные сертификаты» — блок 28 «Оформление сертификата».
 *
 * Состояния макета: 316:444 (ничего не выбрано), 316:987 (выбраны сумма и
 * оформление), 316:1589 (мне на почту), 316:1961 (ошибка в поле),
 * 316:2337 (без шага «Оформление» и «Другой суммы»), 317:1696 (календарь),
 * 317:1980 (липкая панель оплаты).
 *
 * Что делает: плитки суммы и оформления (aria-pressed), «Другая сумма» →
 * поле цифр, «Мне на почту» → одно поле «Имя на сертификате», «Сейчас» →
 * скрывает «Дата»/«Время», валидация, календарь (месяц/год), живое превью,
 * строка «Итога», кнопки оплаты, липкая панель оплаты на мобиле.
 * Флаги на форме: data-cert-no-design / data-cert-no-custom-amount.
 * Без JS страница статична: кнопки оплаты выключены (aria-disabled),
 * панель оплаты скрыта (hidden), календарь не раскрыт.
 */

(() => {
  const form = document.querySelector('[data-cert-form]');
  if (!form) return;

  const q = (sel) => form.querySelector(sel);
  const qa = (sel) => [...form.querySelectorAll(sel)];

  const MONTHS = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];
  const MONTHS_NOM = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
  ];
  // оформление → градиент и узор (--gradient-cert-* в main.css)
  const DESIGNS = {
    basic: { gradient: 'bg-(image:--gradient-cert-basic)', pattern: 'assets/cert-pattern-basic.svg' },
    birthday: { gradient: 'bg-(image:--gradient-cert-birthday)', pattern: 'assets/cert-pattern-birthday.svg' },
    newyear: { gradient: 'bg-(image:--gradient-cert-newyear)', pattern: 'assets/cert-pattern-newyear.svg' },
    march8: { gradient: 'bg-(image:--gradient-cert-march8)', pattern: 'assets/cert-pattern-march8.svg' },
    feb14: { gradient: 'bg-(image:--gradient-cert-feb14)', pattern: 'assets/cert-pattern-feb14.svg' },
    mothersday: { gradient: 'bg-(image:--gradient-cert-mothersday)', pattern: 'assets/cert-pattern-mothersday.svg' },
  };

  const state = {
    amount: 0,
    custom: false,
    design: '',
    recipientMode: 'to-recipient', // | 'to-me'
    whenMode: 'later', // | 'now'
    greeting: '',
    date: null,
    time: '',
    calOpen: false,
    calView: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    anonymous: false,
    consent: false,
    submitAttempted: false,
  };

  // демо-текст превью, пока поля не заполнены — как в главном фрейме макета
  // (314:161 / 318:2434): «Для Анны» и поздравление
  const SAMPLE_RECIPIENT = 'Для Анны';
  const SAMPLE_GREETING = 'С днём рождения! Пусть этот день будет только для тебя';

  const money = (value) => `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽`;
  const digits = (value) => (value.match(/\d+/g) || []).join('');
  const formatDate = (date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i;
  // «Для Анны»: простое склонение имён на -а/-я (остальные — как ввели)
  const ofName = (name) => {
    const last = name.slice(-1).toLowerCase();
    const prev = name.slice(-2, -1).toLowerCase();
    if (last === 'а') return name.slice(0, -1) + ('гкхжшчщц'.includes(prev) ? 'и' : 'ы');
    if (last === 'я') return name.slice(0, -1) + 'и';
    return name;
  };

  /* ── Флаги скрытия шага и плитки ──────────────────────────── */
  const stepDesign = q('[data-cert-step="design"]');
  const tileCustom = q('[data-cert-amount-custom]');
  if (form.hasAttribute('data-cert-no-design') && stepDesign) stepDesign.hidden = true;
  if (form.hasAttribute('data-cert-no-custom-amount') && tileCustom) tileCustom.hidden = true;

  const syncSteps = () => {
    const steps = qa('[data-cert-step]').filter((step) => !step.hidden);
    steps.forEach((step, i) => {
      const num = step.querySelector('[data-cert-step-number]');
      if (num) num.textContent = String(i + 1);
    });
    const subtitle = q('[data-cert-subtitle]');
    if (subtitle) {
      const words = ['', 'Один', 'Два', 'Три', 'Четыре', 'Пять', 'Шесть'];
      const word = words[steps.length] || String(steps.length);
      subtitle.textContent = `${word} ${steps.length === 1 ? 'шаг' : 'шага'}, около двух минут. Картинка ниже меняется по мере заполнения — так её увидит получатель.`;
    }
  };
  syncSteps();

  /* ── Поля и блоки формы ───────────────────────────────────── */
  const fields = {
    'recipient-name': q('[data-cert-recipient-name]'),
    'recipient-email': q('[data-cert-recipient-email]'),
    'self-name': q('[data-cert-self-name]'),
    'sender-name': q('[data-cert-sender-name]'),
    'sender-email': q('[data-cert-sender-email]'),
    'sender-phone': q('[data-cert-sender-phone]'),
    'date': q('[data-cert-date]'),
    'time': q('[data-cert-time]'),
  };
  const customInput = q('[data-cert-amount-input]');
  const customWrap = q('[data-cert-custom-wrap]');
  const greeting = q('[data-cert-greeting]');
  const counter = q('[data-cert-counter]');
  const greetingHint = q('[data-cert-greeting-hint]');
  const recipientFields = q('[data-cert-recipient-fields]');
  const selfNameWrap = q('[data-cert-self-name-wrap]');
  const whenFields = q('[data-cert-when-fields]');
  const calendar = q('[data-cert-calendar]');
  const calLabel = q('[data-cert-cal-label]');
  const calDays = q('[data-cert-cal-days]');
  const slots = qa('[data-cert-slot]');
  const summary = q('[data-cert-summary]');
  const payButtons = [q('[data-cert-pay]'), q('[data-cert-pay-bar]')].filter(Boolean);
  const paybar = q('[data-cert-paybar]');
  const paybarAmount = q('[data-cert-paybar-amount]');
  const previews = qa('[data-cert-preview]');

  const setError = (key, on) => {
    const error = q(`[data-cert-error="${key}"]`);
    if (error) error.classList.toggle('hidden', !on);
    const field = fields[key];
    if (field) field.setAttribute('aria-invalid', on ? 'true' : 'false');
  };

  /* ── Проверка полей ───────────────────────────────────────── */
  const isRecipientEmail = () => state.recipientMode === 'to-recipient';

  const checks = {
    'recipient-name': () => !isRecipientEmail() || fields['recipient-name'].value.trim() !== '',
    'recipient-email': () => !isRecipientEmail() || EMAIL_RE.test(fields['recipient-email'].value.trim()),
    'self-name': () => isRecipientEmail() || fields['self-name'].value.trim() !== '',
    'sender-name': () => fields['sender-name'].value.trim() !== '',
    'sender-email': () => EMAIL_RE.test(fields['sender-email'].value.trim()),
    'sender-phone': () => digits(fields['sender-phone'].value).length >= 11,
    'date': () => state.whenMode === 'now' || Boolean(state.date),
    'time': () => state.whenMode === 'now' || state.time !== '',
    'consent': () => state.consent,
  };

  const fieldErrors = (force) => {
    const failed = [];
    Object.keys(checks).forEach((key) => {
      const ok = checks[key]();
      if (!ok) failed.push(key);
      const show = !ok && (force || state.submitAttempted || key.includes('email'));
      setError(key, show);
    });
    return failed;
  };

  /* ── Сумма ────────────────────────────────────────────────── */
  const amountTiles = qa('[data-cert-amount]');
  const setAmount = (value) => {
    state.amount = value;
    amountTiles.forEach((tile) => {
      tile.setAttribute('aria-pressed', String(!state.custom && Number(tile.dataset.certAmount) === value));
    });
    if (tileCustom) tileCustom.setAttribute('aria-pressed', String(state.custom));
    render();
  };

  amountTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      state.custom = false;
      if (customWrap) customWrap.classList.add('hidden');
      if (customInput) customInput.value = '';
      setAmount(Number(tile.dataset.certAmount));
    });
  });

  if (tileCustom && customWrap && customInput) {
    tileCustom.addEventListener('click', () => {
      state.custom = true;
      amountTiles.forEach((tile) => tile.setAttribute('aria-pressed', 'false'));
      tileCustom.setAttribute('aria-pressed', 'true');
      customWrap.classList.remove('hidden');
      customInput.focus();
    });

    customInput.addEventListener('input', () => {
      const clean = digits(customInput.value);
      if (clean !== customInput.value) customInput.value = clean;
      const value = clean ? Number(clean) : 0;
      state.amount = value;
      const error = q('[data-cert-custom-error]');
      if (error) error.classList.toggle('hidden', value > 0 || clean === '');
      render();
    });

    customInput.addEventListener('blur', () => {
      if (customInput.value) return;
      state.custom = false;
      state.amount = 0;
      customWrap.classList.add('hidden');
      tileCustom.setAttribute('aria-pressed', 'false');
      render();
    });
  }


  /* ── Оформление ───────────────────────────────────────────── */
  const designTiles = qa('[data-cert-design-btn]');
  designTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      state.design = tile.dataset.certDesignBtn;
      designTiles.forEach((other) => other.setAttribute('aria-pressed', String(other === tile)));
      render();
    });
  });

  /* ── «Кому дарим» и «Когда отправить» ─────────────────────── */
  const recipientModes = qa('[data-cert-recipient-mode]');
  recipientModes.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.recipientMode = btn.dataset.certRecipientMode;
      recipientModes.forEach((other) => other.setAttribute('aria-checked', String(other === btn)));
      const toMe = state.recipientMode === 'to-me';
      if (recipientFields) recipientFields.classList.toggle('hidden', toMe);
      if (selfNameWrap) {
        selfNameWrap.classList.toggle('hidden', !toMe);
        selfNameWrap.classList.toggle('flex', toMe);
      }
      render();
    });
  });

  const whenModes = qa('[data-cert-when-mode]');
  whenModes.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.whenMode = btn.dataset.certWhenMode;
      whenModes.forEach((other) => other.setAttribute('aria-checked', String(other === btn)));
      const now = state.whenMode === 'now';
      if (whenFields) whenFields.classList.toggle('hidden', now);
      if (now) state.calOpen = false;
      renderCalendar();
      render();
    });
  });

  /* ── Поздравление и чекбоксы ──────────────────────────────── */
  if (greeting) {
    const syncGreeting = () => {
      state.greeting = greeting.value.trim();
      if (counter) counter.textContent = `${greeting.value.length} / 200`;
      if (greetingHint) {
        greetingHint.textContent = greeting.value.length >= 200
          ? 'На сертификате поместятся две строки, полностью текст придёт в письме'
          : 'До 200 знаков';
      }
      render();
    };
    greeting.addEventListener('input', syncGreeting);
    syncGreeting();
  }

  const anonymous = q('[data-cert-anonymous]');
  if (anonymous) {
    anonymous.addEventListener('click', () => {
      state.anonymous = !state.anonymous;
      anonymous.setAttribute('aria-checked', String(state.anonymous));
    });
  }

  const consent = q('[data-cert-consent]');
  if (consent) {
    consent.addEventListener('click', () => {
      state.consent = !state.consent;
      consent.setAttribute('aria-checked', String(state.consent));
      if (state.consent) setError('consent', false);
      render();
    });
  }

  /* ── Календарь ────────────────────────────────────────────── */
  const dayClass = 'flex h-11 items-center justify-center rounded-pill text-[16px]/[20px] text-ink transition-colors hover:bg-surface-soft aria-pressed:bg-accent aria-pressed:text-surface disabled:cursor-not-allowed disabled:text-muted/40 disabled:hover:bg-transparent';

  const renderCalendar = () => {
    if (!calendar) return;
    calendar.classList.toggle('hidden', !state.calOpen);
    calendar.classList.toggle('flex', state.calOpen);
    if (!state.calOpen) return;

    const year = state.calView.getFullYear();
    const month = state.calView.getMonth();
    if (calLabel) calLabel.textContent = `${MONTHS_NOM[month]} ${year}`;
    if (!calDays) return;

    const offset = (new Date(year, month, 1).getDay() + 6) % 7; // Пн — первый столбец
    const total = new Date(year, month + 1, 0).getDate();
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    calDays.innerHTML = '';
    for (let i = 0; i < offset; i += 1) {
      const empty = document.createElement('span');
      empty.setAttribute('aria-hidden', 'true');
      calDays.append(empty);
    }
    for (let day = 1; day <= total; day += 1) {
      const date = new Date(year, month, day);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = dayClass;
      btn.textContent = String(day);
      btn.setAttribute('aria-pressed', String(Boolean(state.date) && state.date.toDateString() === date.toDateString()));
      btn.setAttribute('aria-label', formatDate(date));
      btn.disabled = date < todayStart;
      btn.addEventListener('click', () => {
        state.date = date;
        if (fields.date) fields.date.value = formatDate(date);
        state.time = '';
        if (fields.time) fields.time.value = '';
        slots.forEach((slot) => slot.setAttribute('aria-pressed', 'false'));
        setError('date', false);
        setError('time', false);
        renderCalendar();
        render();
      });
      calDays.append(btn);
    }
  };

  if (fields.date) {
    fields.date.addEventListener('click', () => {
      state.calOpen = !state.calOpen;
      renderCalendar();
    });
  }
  const calPrev = q('[data-cert-cal-prev]');
  const calNext = q('[data-cert-cal-next]');
  const shiftMonth = (delta) => {
    state.calView = new Date(state.calView.getFullYear(), state.calView.getMonth() + delta, 1);
    renderCalendar();
  };
  if (calPrev) calPrev.addEventListener('click', () => shiftMonth(-1));
  if (calNext) calNext.addEventListener('click', () => shiftMonth(1));

  slots.forEach((slot) => {
    slot.addEventListener('click', () => {
      state.time = slot.dataset.certSlot;
      if (fields.time) fields.time.value = state.time;
      slots.forEach((other) => other.setAttribute('aria-pressed', String(other === slot)));
      setError('time', false);
      render();
    });
  });


  /* ── Валидация при вводе и blur ───────────────────────────── */
  Object.keys(fields).forEach((key) => {
    const field = fields[key];
    if (!field) return;
    field.addEventListener('blur', () => {
      if (state.submitAttempted || field.value.trim() !== '' || key.includes('email')) {
        setError(key, !checks[key]());
      }
    });
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') setError(key, !checks[key]());
      if (state.submitAttempted) setError(key, !checks[key]());
      render();
    });
  });

  /* ── Кнопки оплаты ────────────────────────────────────────── */
  // объявлена функцией: render() вызывается раньше по коду (см. syncGreeting)
  function canPay() {
    return state.amount > 0 && state.design !== '' && fieldErrors(false).length === 0;
  }

  const handlePay = (event) => {
    // заглушка: оплата подключается на бэкенде, пока только проверяем форму
    event.preventDefault();
    if (canPay()) return;
    state.submitAttempted = true;
    fieldErrors(true);
    render();
  };
  payButtons.forEach((btn) => btn.addEventListener('click', handlePay));

  /* ── Превью, «Итог», кнопки ───────────────────────────────── */
  function render() {
    const hasAmount = state.amount > 0;
    const recipientName = isRecipientEmail()
      ? fields['recipient-name'].value.trim()
      : fields['self-name'].value.trim();

    previews.forEach((preview) => {
      const design = DESIGNS[state.design];
      if (design) {
        Object.values(DESIGNS).forEach(({ gradient }) => preview.classList.remove(gradient));
        preview.classList.add(design.gradient);
        preview.dataset.certDesign = state.design;
        const pattern = preview.querySelector('[data-cert-pattern]');
        if (pattern) pattern.src = design.pattern;
      }
      const amount = preview.querySelector('[data-cert-preview-amount]');
      if (amount) amount.textContent = hasAmount ? money(state.amount) : '5 000 ₽';
      const recipient = preview.querySelector('[data-cert-preview-recipient]');
      if (recipient) recipient.textContent = recipientName ? `Для ${ofName(recipientName)}` : SAMPLE_RECIPIENT;
      const note = preview.querySelector('[data-cert-preview-greeting]');
      if (note) note.textContent = state.greeting || SAMPLE_GREETING;
    });

    // миниатюры в шаге «Оформление»: та же сумма, имя и поздравление, что в превью
    designTiles.forEach((tile) => {
      const thumbAmount = tile.querySelector('[data-cert-thumb-amount]');
      if (thumbAmount) thumbAmount.textContent = hasAmount ? money(state.amount) : '5 000 ₽';
      const thumbRecipient = tile.querySelector('[data-cert-thumb-recipient]');
      if (thumbRecipient) thumbRecipient.textContent = recipientName ? `Для ${ofName(recipientName)}` : SAMPLE_RECIPIENT;
      const thumbGreeting = tile.querySelector('[data-cert-thumb-greeting]');
      if (thumbGreeting) thumbGreeting.textContent = state.greeting || SAMPLE_GREETING;
    });

    if (paybarAmount) paybarAmount.textContent = money(state.amount || 0);
    if (paybar) paybar.hidden = !hasAmount;

    if (summary) {
      const failed = state.submitAttempted ? fieldErrors(false) : [];
      if (state.submitAttempted && failed.length > 0) {
        const one = failed.length === 1;
        const mod10 = failed.length % 10;
        const mod100 = failed.length % 100;
        const word = one ? 'поле' : (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'поля' : 'полей');
        summary.textContent = `Исправьте ${failed.length} ${word} выше — ${one ? 'оно отмечено' : 'они отмечены'} красным`;
      } else if (!hasAmount) {
        summary.textContent = 'Выберите сумму — дальше покажем итог';
      } else if (isRecipientEmail() && !recipientName) {
        summary.textContent = `Сертификат на ${money(state.amount)} · заполните, кому дарим`;
      } else if (state.whenMode === 'now') {
        const verb = isRecipientEmail() ? 'отправим' : 'пришлём вам';
        summary.textContent = `Сертификат на ${money(state.amount)} · ${verb} сразу после оплаты`;
      } else {
        const verb = isRecipientEmail() ? 'отправим' : 'пришлём вам';
        const when = state.date && state.time
          ? `${formatDate(state.date)} в ${state.time}`
          : 'в выбранный день и час';
        summary.textContent = `Сертификат на ${money(state.amount)} · ${verb} ${when}`;
      }
    }

    const ready = canPay();
    payButtons.forEach((btn) => btn.setAttribute('aria-disabled', String(!ready)));
  }

  render();
  renderCalendar();
})();

