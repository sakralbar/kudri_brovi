#!/usr/bin/env node
/**
 * Кеш-бастинг собранных страниц: дописывает ?v=<hash> к CSS и JS.
 *
 * Хеш — первые 10 символов SHA-256 от содержимого файла, поэтому:
 *   • пересборка без изменений оставляет URL прежним (кеш не сбрасывается зря);
 *   • любое изменение main.css или dist/js/*.js меняет URL, и браузер
 *     загружает файл заново.
 *
 * Скрипт идемпотентен: повторный запуск не плодит ?v=…, а заменяет его.
 * Вызывается из tools/build-html.mjs после записи страниц, вручную —
 * `npm run cache:bust`.
 *
 * Шрифты и картинки не версионируются: их URL зашиты в CSS/HTML
 * (`url("../../fonts/…")`) и меняются вместе с содержимым редко.
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = join(root, 'src', 'html', 'pages');
const CSS = 'dist/css/main.css';
const JS_DIR = join(root, 'dist', 'js');
const HASH_LENGTH = 10;

function shortHash(buffer) {
  return createHash('sha256').update(buffer).digest('hex').slice(0, HASH_LENGTH);
}

/** Относительный путь → короткий хеш содержимого. */
async function collectAssets() {
  const assets = new Map();

  const css = join(root, CSS);
  if (existsSync(css)) {
    assets.set(CSS, shortHash(await readFile(css)));
  } else {
    console.warn(`… ${CSS} не найден — сначала npm run css:build`);
  }

  if (existsSync(JS_DIR)) {
    const scripts = (await readdir(JS_DIR)).filter((name) => name.endsWith('.js')).sort();
    for (const name of scripts) {
      const rel = `dist/js/${name}`;
      assets.set(rel, shortHash(await readFile(join(JS_DIR, name))));
    }
  }

  return assets;
}

/** Регулярка на ссылку в атрибуте: уже проставленный ?v=… заменится, а не задвоится. */
function referencePattern(asset) {
  const escaped = asset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(["'])${escaped}(?:\\?v=[^"']*)?\\1`, 'g');
}

export async function bustCache() {
  const assets = await collectAssets();
  if (assets.size === 0) return;

  let pages = [];
  try {
    pages = (await readdir(PAGES)).filter((name) => name.endsWith('.html')).sort();
  } catch {
    console.warn('… нет папки src/html/pages — пропускаю кеш-бастинг');
    return;
  }

  let touched = 0;

  for (const page of pages) {
    const file = join(root, page);
    if (!existsSync(file)) {
      console.warn(`… ${page} ещё не собран — пропускаю`);
      continue;
    }

    const html = await readFile(file, 'utf8');
    let next = html;

    for (const [asset, hash] of assets) {
      next = next.replace(referencePattern(asset), (_, quote) => `${quote}${asset}?v=${hash}${quote}`);
    }

    if (next === html) continue;

    await writeFile(file, next, 'utf8');
    touched += 1;
  }

  const cssHash = assets.get(CSS);
  const jsCount = assets.size - (cssHash ? 1 : 0);

  if (touched > 0) {
    const files = touched === 1 ? 'файл' : 'файлов';
    console.log(
      `✓ кеш-бастинг: ${touched} ${files} · main.css${cssHash ? ` → ${cssHash}` : ''} · js: ${jsCount}`,
    );
  } else {
    console.log('✓ кеш-бастинг: версии уже актуальны');
  }
}

const isCli = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  await bustCache().catch((error) => {
    console.error('✗', error.message);
    process.exit(1);
  });
}
