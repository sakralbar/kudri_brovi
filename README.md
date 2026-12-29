# Kudri Brovi — вёрстка

Статическая вёрстка редизайна сайта студии красоты Kudri Brovi (Екатеринбург): HTML + CSS +
**Tailwind CSS v4** (CSS-first, токены в `@theme`), без WordPress. Дизайн взят из
`макеты/maket_kudri-brovi.fig` (фреймы с пометкой **v2**).

Подробный план вёрстки, токены, состав блоков и прогресс — в **[PLAN-hydrafacial.md](PLAN-hydrafacial.md)**.
План страницы раздела «Окрашивание волос» (переиспользование блоков и новые секции) — в **[PLAN-okrashivanie-volos.md](PLAN-okrashivanie-volos.md)**.
План доработок по правкам заказчика (панель записи, cookies, лайтбокс, WhatsApp, шапка на телефоне и семантика) — в **[PLAN-pravki.md](PLAN-pravki.md)**.
План страницы «Подарочные сертификаты» (форма оформления с состояниями, страницы оплаты) — в **[plans/PLAN-sertifikaty.md](plans/PLAN-sertifikaty.md)**.

## Правила вёрстки (коротко)

- **Утилиты Tailwind — по умолчанию.** Раскладка, цвета, отступы, сетки, состояния пишутся прямо в HTML.
- **Свои классы — исключение:** только примитивы дизайн-системы (`.container-page`, `.h1… .price`, `.btn`, `.chip`, `.pill`) и эффекты, которые утилитами не собрать (псевдоэлементы с `:has`, `allow-discrete`, `@starting-style`, морфинг SVG). Хуки — `data-*`, не БЭМ.
- **Без дублей:** если свойство выражается утилитой, в `main.css` его быть не должно. Подробнее — п. 3 и п. 7 плана.
- **Классы — в канонической форме Tailwind:** если значение совпадает с токеном или шкалой, пишем именованную/числовую утилиту (`rounded-2xl`, а не `rounded-[28px]`; `w-75`, а не `w-[300px]`). Проверка — `npm run classes:check` (`canonicalizeCandidates` из `tailwindcss` с `rem: 16` — та же логика, что у Tailwind IntelliSense).
- **Вложенность в CSS — нативная (CSS Nesting),** без Sass: `&`, вложенные `@media`, модификаторы через `&.class`.
- **`cursor: pointer` у кастомных контролов** — общее правило в `@layer base`: Tailwind v4 в preflight
  вернул кнопкам браузерный курсор, поэтому в `main.css` один раз задано `cursor: pointer` для
  `button:not(:disabled)`, `[role="checkbox"|"radio"|"button"|"tab"]`, `summary`, `label[for]`,
  `select`. `cursor` наследуется, так что текст внутри плиток сумм, карточек оформлений и чекбоксов
  тоже получает указатель. В разметке `cursor-pointer` не дописываем; выключенные состояния
  (`:disabled`, `aria-disabled="true"`, `disabled:cursor-not-allowed`) остаются как объявлены.

## Канонические имена классов Tailwind

Правило про каноничную форму проверяется автоматически:

```bash
npm run classes:check   # node tools/check-classes.mjs: src/html → canonicalizeCandidates
```

Скрипт читает атрибуты `class="…"` в `src/html`, сравнивает каждый класс с тем, что
вернул бы сам Tailwind, и печатает пару «было → стало». Если расхождения есть, команда
завершается с кодом 1 — это удобно вставлять в проверку перед коммитом. Проверять нужно
**исходники** (`src/html/blocks`, `src/html/pages`): корневые `index.html`,
`okrashivanie-volos.html` и `styleguide.html` пересобираются `npm run html:build`.

Что Tailwind считает неканоничным и как писать правильно:

| Неканонично | Канонично | Почему |
|---|---|---|
| `group-data-[open]:hidden` | `group-data-open:hidden` | у `data-*`-варианта есть короткая форма без скобок |
| `z-[45]` | `z-45` | произвольное значение совпало со шкалой z-index |
| `md:w-[420px]` | `md:w-105` | 420 px = 105 × 0,25 rem; значение выражается шкалой |
| `xl:max-w-[416px]` | `xl:max-w-104` | 416 px = 104 × 0,25 rem |
| `h-15` | `h-header` | 60 px совпало с токеном `--spacing-header` |
| `w-15` | `w-header` | то же значение 60 px, но предпочтительнее именованный токен |

Общие ориентиры:

- сначала именованный токен (`h-header`, `rounded-2xl`, `text-body-s`), затем числовая
  шкала (`w-105`, `gap-2.5`), и только если ни то, ни другое не подходит — arbitrary
  значение (`w-[calc((100%-24px)/2)]`, `bottom-[calc(var(--booking-bar-h,0px)+10px)]`);
- data- и aria-варианты пишем коротко: `data-open:`, `group-data-open:`,
  `aria-expanded:` (скобочная форма `data-[open]:` остаётся только для значений:
  `data-[state=open]:`);
- Tailwind сканирует не только разметку, но и `src/js` — поэтому устаревшие имена
  классов в JS-комментариях тоже надо обновлять, иначе они попадут в собранный CSS.

### Брейкпоинты: `sm:` не используем

В `@theme` заданы только `md 768`, `lg 1024`, `xl 1280` (в px), а `sm` остаётся
дефолтным `40rem`. В собранном CSS блок `@media (width >= 40rem)` встаёт **после**
`@media (width >= 1280px)`, поэтому `sm:`-утилита перебивает `xl:`-утилиту того же
свойства (`sm:grid-cols-4` ломает `xl:grid-cols-6`). Пишем `md:` / `lg:` / `xl:`, а
если нужно ровно 1440 — `min-[1440px]:` (как в блоках 22 / 23).

### Радиусы: своя шкала, она сдвинута относительно Tailwind по умолчанию

В `@theme` переопределены все радиусы, поэтому имя утилиты ≠ привычный px из документации
Tailwind:

| Класс | Значение в проекте | В Tailwind по умолчанию |
|---|---|---|
| `rounded-xs` | 6 px | 2 px |
| `rounded-sm` | 12 px | 4 px |
| `rounded-md` | **16 px** | 6 px |
| `rounded-lg` | 20 px | 8 px |
| `rounded-xl` | 24 px | 12 px |
| `rounded-2xl` | **28 px** | 16 px |
| `rounded-3xl` | 36 px | 24 px |
| `rounded-pill` | 999 px | — |

Отсюда типовая ошибка: `rounded-2xl` там, где по макету 16 px (плитки сумм, варианты выбора,
миниатюры оформления — в макете `r=16`), и `rounded-3xl` там, где 24 или 28. Сверяйтесь с
макетом (`cornerRadius` узла через `figlens nodes`) и пишите по шкале выше: 16 → `rounded-md`,
24 → `rounded-xl`, 28 → `rounded-2xl`. Для промежуточных значений — `rounded-[Npx]`
(например, `rounded-[14px]` у полей, `rounded-[22px]` у карточек шагов на мобиле).

## Кнопки: один тип — одни состояния

Все кнопки проекта — это `.btn` с модификатором типа (`--primary`, `--secondary`, `--ghost`,
`--icon`, `--outline`, `--light`), размера (`--sm`, `--lg`) и формы (`--cta` — иконка в белом круге справа).
Состояния заданы **один раз в `src/css/main.css`**, в разметке не дублируются (никаких
`hover:`/`disabled:` утилит на кнопках) — иначе один и тот же тип кнопки на разных страницах
выглядел бы по-разному.

| Состояние | `.btn--primary` | Остальные типы |
|---|---|---|
| `:hover` | `filter: brightness(1.08)` + `--shadow-hover` | `--secondary` — фон `surface-peach`, текст `ink`; `--ghost` — фон `surface-soft`, обводка `chip-line`; `--icon` — фон `surface-soft` |
| `:active` | `brightness(0.97)` + сдвиг `translateY(1px)` | сдвиг `translateY(1px)` |
| `:focus-visible` | глобальное кольцо фокуса из `@layer base` | то же |
| `:disabled`, `[aria-disabled="true"]` | `opacity 0.4`, `pointer-events: none` — тип кнопки (градиент/фон) не меняется, hover не срабатывает | то же |

Правила:

- выключенная кнопка **не перекрашивается** — только `opacity 0.4` (как у стрелок слайдеров
  в блоках 11 / 14 / 26); в разметке ставим `disabled` у `<button>` или `aria-disabled="true"` у `<a>`;
- новая кнопка = существующий модификатор. Если в макете кнопка без нарисованных состояний
  (например, «Перейти к оплате» на странице сертификатов) — это обычная `.btn--primary`
  (с иконкой — `.btn--primary.btn--cta`), отдельные состояния для неё не рисуем;
- кнопка без своего типа (не подходит ни один модификатор) — повод завести модификатор
  в `main.css`, а не набор утилит в конкретном блоке.

### Кнопка с иконкой в круге (`.btn--cta`)

Геометрия целиком в `main.css`, в разметке — только модификаторы:

| Модификатор | Высота | Отступы (слева / справа) | Зазор | Круг иконки |
|---|---|---|---|---|
| `.btn--cta` | 56 | 24 / 6 | 16 | 44 |
| `.btn--cta.btn--sm` | 48 | 22 / 5 | 10 | 38 |
| `.btn--cta.btn--lg` | 56 → 60 с 1280 | 24 / 6 → 30 / 8 с 1280 | 16 | 44 |

- иконка **всегда прижата к правому краю** (`margin-inline-start: auto` у `.btn__icon`): у
  кнопки на всю ширину свободное место уходит в этот автоотступ, у кнопки по контенту
  свободного места нет и работает `gap`. Поэтому в разметке не нужны ни `justify-between`,
  ни `ms-auto` у `.btn__icon`;
- отступы, зазоры и выравнивание кнопки **не переопределяем утилитами** (`pl-*`, `pr-*`,
  `gap-*`, `justify-*`) — если в макете другая геометрия, это новый размер/модификатор;
- исключение — переменная `[--btn-icon:40px]` для мелкой иконки (блоки 7, 13, 23) и
  текстовые размеры (`text-[16px]/[16px]` и т. п.) там, где макет рисует кнопку меньше;
- пример: «Купить ещё один» (`btn btn--primary btn--cta w-full xl:flex-1`), «Перейти к оплате»
  (`btn btn--primary btn--cta w-full`), CTA в hero (`btn btn--primary btn--cta btn--lg w-full xl:w-auto`).

### Кнопка на всю ширину на мобиле: текст слева

В макетах вторичные кнопки на всю ширину (`--secondary`, `--outline`) на мобиле набраны
**по левому краю** (`align=LEFT`, паддинг 24), а с `lg` — по центру. Поэтому у таких кнопок
пишем `justify-start lg:justify-center`:

```html
<a class="btn btn--secondary justify-start lg:justify-center w-full xl:w-auto xl:px-7.5 xl:[--btn-h:60px]">Задать вопрос</a>
```

Так уже сделано в блоках 3, 16 (все три копии FAQ), 17 (карта) и 27 (hero сертификатов).
Исключение — «На главную» на странице «Сертификат оплачен»: в макете `322:2656` она
`align=CENT` и на мобиле, поэтому без `justify-start`.

## Быстрый старт

```bash
npm ci                 # зависимости (tailwind CLI, шрифты, figlens)
npm run dev            # watch CSS + watch HTML + сервер → http://localhost:4173
```

Другие команды:

```bash
npm run build          # один раз: dist/css/main.css + dist/js/* + все страницы из src/html/pages
npm run css:build      # только CSS
npm run js:build       # только JS (копирование src/js → dist/js)
npm run html:build     # только HTML (src/html/pages → корень) + версии ?v=<hash>
npm run cache:bust     # только проставить ?v=<hash> к CSS/JS в собранных HTML
npm run classes:check  # проверить канонические имена классов Tailwind в src/html
npm run serve          # только статический сервер (порт 4173)
```

## Кеш браузера

После записи страниц `tools/build-html.mjs` вызывает `tools/cache-bust.mjs`: ссылки на
`dist/css/main.css` и `dist/js/*.js` получают `?v=<10 символов sha256>` от содержимого файла.

- пересборка без изменений оставляет версии прежними — лишнего сброса кеша нет;
- изменился CSS или скрипт — меняется версия, и браузер загружает новую копию;
- скрипт идемпотентен: существующий `?v=…` заменяется, а не дописывается повторно;
- шрифты и картинки не версионируются: их URL зашиты в CSS/HTML и меняются редко;
- `npm run dev` отдаёт файлы с `Cache-Control: no-store`, поэтому версии важны только
  для продакшена (GitHub Pages).

В собранном HTML это выглядит так:

```html
<link rel="stylesheet" href="dist/css/main.css?v=71678a862d">
<script src="dist/js/faq.js?v=6ddd5d011b" defer></script>
```

## Структура

| Путь | Что там |
|---|---|
| `src/css/main.css` | токены `@theme static` + `@layer base` + примитивы (`.container-page`, типографика, `.btn`, `.chip`, `.pill`) + CSS-хуки сложных эффектов на `data-*` |
| `src/css/fonts.css` | `@font-face` для локальных woff2 |
| `src/js/` | ванильные скрипты блоков (`site-header.js` — блок 1, `page-nav.js` — блок 4, `reveal.js` — «Показать ещё» в блоке 8, `services.js` — блок 19, `works-filter.js` — фильтр блока 22, `result-slider.js` — слайдеры блоков 11/13/14/22/23, `faq.js` — аккордеон блока 16, `cert-form.js` — форма «Оформление сертификата» и панель оплаты) |
| `src/html/pages/` | страницы-источники (`index.html` — услуга HydraFacial, `okrashivanie-volos.html` — раздел «Окрашивание волос», `sertifikaty.html` — «Подарочные сертификаты», `sertifikaty-oplachen.html` и `sertifikaty-oshibka.html` — экраны после оплаты, `styleguide.html`) |
| `src/html/blocks/` | блоки по одному, подключаются через `<!-- include: ../blocks/03-hero.html -->` |
| `assets/` | статичные картинки вёрстки (`logo.svg` собран из векторных слоёв макета) |
| `assets/icons/` | 97 иконок страниц, выгруженных **из `.fig`** (`tools/figma-icons.py`): `currentColor`, `viewBox` без сдвига, без `width/height` |
| `src/html/includes/icons-sprite.svg` | спрайт `<symbol id="i-…">` из тех же иконок; вставляется в страницу один раз (`<!-- include: … -->`), чтобы `<use href="#i-…">` работал и по `file://` |
| `fonts/` | локальные вариативные шрифты Jost и Manrope (woff2, без Google Fonts CDN) |
| `dist/css/main.css`, `dist/js/` | собранные CSS и JS — **коммитятся**, чтобы страница работала без сборки |
| `index.html`, `okrashivanie-volos.html`, `sertifikaty.html`, `sertifikaty-oplachen.html`, `sertifikaty-oshibka.html`, `styleguide.html` | результаты сборки, лежат в корне (нужны для GitHub Pages) |
| `tools/` | сборка HTML/JS, кеш-бастинг (`cache-bust.mjs`), dev-сервер, выжимка токенов из макета, проверка каноничных классов (`check-classes.mjs`) |
| `макеты/` | `.fig` и артефакты figlens (артефакты в `.gitignore`) |

`styleguide.html` — dev-витрина основания (типографика, кнопки, чипы, пилюли, карточки, палитра),
в продакшн не идёт (`noindex`).

## Иконки — только из макета

Иконки не рисуются руками и не экспортируются через UI Figma: они выгружаются **из `.fig`**
через figlens (это ровно та геометрия, что рисует рендерер макета).

```bash
python3 tools/figma-icons.py          # пересобрать assets/icons/*.svg + спрайт
python3 tools/figma-icons.py --check  # проверить, что узлы манифеста на месте
```

- список иконок и их узлы — `tools/icons.manifest.json` (`{ name, node, section, note }`);
- карта замен в блоках (`файл:строка имя`) — `tools/icons.map.txt`, применяется
  утилитой `python3 tools/apply-icons.py` (разовая: подменяет содержимое `<svg>` на `<use>`,
  сохраняя классы и `data-*`);
- в разметке — `<svg class="size-5 text-accent" aria-hidden="true"><use href="#i-clock-18"/></svg>`,
  цвет задаётся `currentColor` (классы Tailwind), размер — классом или `width/height`;
- спрайт инлайн (149 КБ, ~40 КБ gzip) — поэтому страница работает и без сервера, и по `file://`.

Бургер в шапке (`01-header.html`) остаётся собран руками: скрипт морфит его линии в крестик.


## Публикация на GitHub Pages

Репозиторий: `sakralbar/kudri_brovi`. Страница лежит в корне ветки `main`, поэтому сборка на
стороне GitHub не нужна. Подключение Pages делается один раз:

1. GitHub → репозиторий → **Settings** → **Pages** (вкладка слева).
2. **Source**: `Deploy from a branch`.
3. **Branch**: `main`, папка **`/ (root)`** → **Save**.
4. Через 1–2 минуты сайт откроется по адресу
   **https://sakralbar.github.io/kudri_brovi/**

То же самое из терминала (нужен авторизованный `gh`):

```bash
gh auth login
gh api --method POST repos/sakralbar/kudri_brovi/pages \
  -f "source[branch]=main" -f "source[path]=/"
gh api repos/sakralbar/kudri_brovi/pages     # проверить статус и URL
```

**Обновление сайта** — обычный пуш: `npm run build` → `git commit` → `git push`.
Pages пересобирается автоматически (~1 минута).

Технические детали, которые уже учтены:

- все пути относительные (`dist/css/main.css`, `fonts/…`, `favicon.svg`, `styleguide.html`),
  поэтому сайт корректно работает из подпапки `/kudri_brovi/`;
- `fonts` в CSS подключены как `../../fonts/…` от `dist/css/main.css` — проверить локально
  из подпапки можно так: положить проект в `/tmp/pages/kudri_brovi` и запустить сервер из `/tmp/pages`;
- файл `.nojekyll` отключает обработку Jekyll — статика отдаётся как есть;
- **в репозитории не должно быть симлинков.** `actions/upload-pages-artifact` пакует всё дерево
  `tar --dereference` и падает, если ссылка ведёт на путь, которого нет на раннере (git хранит в
  симлинке абсолютный путь с машины разработчика). Шаг «Upload artifact» → `failure`, задача
  `deploy` → skipped, и Pages молча продолжает отдавать прошлую сборку — новые страницы отдают
  404. Так сломалось в `7b5e4ca` из-за `.clinerules/README.md → /home/…/README.md`; чинить —
  обычным файлом (проверка: `git ls-files -s | awk '$1==120000'` должно быть пусто);
- репозиторий должен быть публичным (Pages для приватных репозиториев требует платный план);
- в перспективе можно привязать домен `studio.kudri-brovi.ru` (Settings → Pages → Custom domain) —
  тогда ассеты продолжат работать, так как пути относительные.

## Фоны секций страницы раздела

Фон страницы «Окрашивание волос» — не один общий слой, а срезы четырёх слоёв макета:
desktop — `Background / Hero`, `/ Procedure`, `/ FAQ`; mobile — `Background / Hero`,
`/ Indications`, `/ Masters`, `/ Map`. Поэтому у каждой секции свой токен в `@theme`
(`--gradient-services`, `--gradient-price-section`, `--gradient-works`, `--gradient-masters-desktop`,
`--gradient-reviews-section`, `--gradient-faq-section` и их `-desktop`-варианты; у `works` — только
мобильный токен, на десктопе фон плоский). Отзывы и FAQ подключены копиями (`14-reviews-section.html`,
`16-faq-section.html`), потому что у базовых блоков другой фон.

Блики заданы в px относительно верхней/нижней кромки секции (центр x — %, радиус rx — % ширины,
ry — px, гашение на 72 %), поэтому шов между секциями не зависит от числа карточек или длины
таблицы цен. Мастера на мобайле и карта используют готовые `--gradient-specialists` и
`--gradient-result`. Подробности и карта слоёв — в `PLAN-okrashivanie-volos.md` (п. 3.2 и Этап D).

## Статус

- Этап A (каркас, токены, шрифты, базовые компоненты, заготовка страницы) — готов.
- Страница услуги HydraFacial (`index.html`, блоки 1–18) — собрана.
- Страница раздела «Окрашивание волос» (`okrashivanie-volos.html`) — собрана: крошки, hero,
  page nav, «Услуги», «Не знаете, что выбрать?», цены, короткие блоки, «Наши работы», «Мастера»,
  отзывы, FAQ, карта и подвал; фоны секций сверены с макетом, состояния (2/6/12 карточек,
  3/9/20 строк, разное число мастеров и работ, скрытие блоков) проверены на 375 / 1280 / 1366 / 1440.
- Страница «Подарочные сертификаты» (`sertifikaty.html`, блоки 2c, 16c, 27–33, 17s) — собрана:
  hero, форма «Оформление сертификата» с состояниями (`cert-form.js`), «Как это работает»,
  «На что хватит сертификата», «О студии», «Условия», «Сертификаты для компаний», FAQ, карта;
  плюс отдельные страницы `sertifikaty-oplachen.html` и `sertifikaty-oshibka.html`.
  Расхождения с макетом и что уточняется — в `plans/PLAN-sertifikaty.md` (п. 5 и 6).
- Прогресс по блокам — в разделе «Прогресс вёрстки» плана страницы раздела.
