#!/usr/bin/env node
/**
 * Сборка HTML из src/html/pages/*.html → <root>/<page>.html
 *
 * Поддерживает включения (каждый блок — отдельный файл):
 *   <!-- include: partials/header.html -->
 *   <!-- include: blocks/hero.html -->
 *
 * Путь в include считается относительно файла, в котором он написан.
 * Работает рекурсивно, отступ у вставки сохраняется, циклы ловятся.
 * Зависимостей нет.
 *
 * После записи страниц проставляет к CSS и JS версии из содержимого
 * (tools/cache-bust.mjs) — ссылки получают ?v=<hash>, и браузер не берёт
 * старый файл из кеша.
 *
 *   node tools/build-html.mjs          # собрать один раз
 *   node tools/build-html.mjs --watch  # пересобирать при изменениях
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync, watch } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { bustCache } from './cache-bust.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'src', 'html');
const PAGES = join(SRC, 'pages');

const INCLUDE_RE = /^([ \t]*)<!--\s*include:\s*["']?([^"'\s]+)["']?\s*-->[ \t]*$/gm;

async function render(file, stack = []) {
  if (stack.includes(file)) {
    throw new Error(`циклический include: ${[...stack, file].map((f) => relative(root, f)).join(' → ')}`);
  }
  if (!existsSync(file)) {
    throw new Error(`не найден файл: ${relative(root, file)}`);
  }

  const html = await readFile(file, 'utf8');
  const regexp = new RegExp(INCLUDE_RE);
  const out = [];
  let last = 0;
  let match;

  while ((match = regexp.exec(html)) !== null) {
    out.push(html.slice(last, match.index));

    const indent = match[1];
    const target = resolve(dirname(file), match[2]);
    const chunk = await render(target, [...stack, file]);

    out.push(
      chunk
        .split('\n')
        .map((line) => (line === '' ? line : indent + line))
        .join('\n'),
    );

    last = match.index + match[0].length;
  }

  out.push(html.slice(last));
  return out.join('');
}

async function build() {
  const files = (await readdir(PAGES)).filter((f) => f.endsWith('.html')).sort();
  if (files.length === 0) {
    console.log('нет страниц в src/html/pages');
    return;
  }

  for (const name of files) {
    const html = await render(join(PAGES, name));
    const dest = join(root, name);
    await writeFile(dest, html, 'utf8');
    console.log(`✓ ${name}`);
  }

  await bustCache();
}

let timer = null;
function scheduleBuild() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    build().catch((error) => console.error('✗', error.message));
  }, 80);
}

if (process.argv.includes('--watch')) {
  await build();
  console.log('… ждём изменения в src/html');
  watch(SRC, { recursive: true }, scheduleBuild);
} else {
  await build().catch((error) => {
    console.error('✗', error.message);
    process.exit(1);
  });
}
