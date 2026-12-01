#!/usr/bin/env node
/**
 * Сборка JS: src/js/*.js → dist/js/*.js (копирование, без бандлинга).
 *
 *   node tools/build-js.mjs          # собрать один раз
 *   node tools/build-js.mjs --watch  # пересобирать при изменениях
 *
 * Скрипты подключаются на страницах как <script src="dist/js/<файл>" defer></script>.
 */

import { readdir, mkdir, copyFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'src', 'js');
const DEST = join(root, 'dist', 'js');

async function build() {
  let files = [];
  try {
    files = (await readdir(SRC)).filter((file) => file.endsWith('.js')).sort();
  } catch {
    console.log('нет папки src/js');
    return;
  }

  if (files.length === 0) {
    console.log('нет скриптов в src/js');
    return;
  }

  await mkdir(DEST, { recursive: true });

  for (const name of files) {
    await copyFile(join(SRC, name), join(DEST, name));
    const { size } = await stat(join(DEST, name));
    console.log(`✓ dist/js/${name} (${size} Б)`);
  }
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
  console.log('… ждём изменения в src/js');
  watch(SRC, { recursive: true }, scheduleBuild);
} else {
  await build().catch((error) => {
    console.error('✗', error.message);
    process.exit(1);
  });
}
