#!/usr/bin/env node
/**
 * Проверка имён классов Tailwind в разметке src/html.
 *
 * Каждый класс из атрибутов class="…" прогоняется через
 * `canonicalizeCandidates` из `tailwindcss` (rem: 16 — та же логика,
 * что у Tailwind IntelliSense). Если Tailwind знает каноническую форму
 * и она отличается от написанной, скрипт печатает пару «было → стало»
 * и завершается с кодом 1.
 *
 * Почему это важно: утилита в неканоничной форме даёт лишнее правило
 * в dist/css/main.css и предупреждение в IntelliSense, а после
 * пересборки страницы легко забыть, что править надо src/html/blocks,
 * а не собранный HTML в корне.
 *
 *   node tools/check-classes.mjs              # проверить src/html
 *   node tools/check-classes.mjs путь/файл…   # проверить конкретные файлы/папки
 *
 * Зависимостей нет: используется `tailwindcss`, уже установленный для CLI.
 */

import { readFile, readdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { __unstable__loadDesignSystem } = require('tailwindcss');

const MAIN_CSS = join(root, 'src', 'css', 'main.css');

/** Рекурсивно собирает .html-файлы из путей (файл или папка). */
async function collect(dirOrFile, out = []) {
  if (!existsSync(dirOrFile)) return out;

  if (statSync(dirOrFile).isFile()) {
    if (extname(dirOrFile) === '.html') out.push(dirOrFile);
    return out;
  }

  const entries = await readdir(dirOrFile, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(dirOrFile, entry.name);
    if (entry.isDirectory()) {
      await collect(full, out);
    } else if (entry.isFile() && extname(entry.name) === '.html') {
      out.push(full);
    }
  }
  return out;
}

/** Загружает дизайн-систему Tailwind из src/css/main.css. */
async function loadDesignSystem() {
  const css = await readFile(MAIN_CSS, 'utf8');

  return __unstable__loadDesignSystem(css, {
    base: dirname(MAIN_CSS),
    from: MAIN_CSS,
    // @import "tailwindcss" и @import "./fonts.css" — без плагинов и бандлера.
    loadStylesheet: async (id, base) => {
      const file = id.startsWith('.')
        ? resolve(base, id)
        : require.resolve(`${id}/index.css`, { paths: [base] });
      return { base: dirname(file), content: await readFile(file, 'utf8') };
    },
  });
}

/** Достаёт классы из class="…" / class='…' (в том числе внутри шаблонов). */
function extractClasses(html) {
  const classes = [];
  for (const match of html.matchAll(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    for (const candidate of (match[1] ?? match[2]).split(/\s+/)) {
      if (candidate) classes.push(candidate);
    }
  }
  return classes;
}

async function main() {
  const args = process.argv.slice(2);
  const targets = args.length > 0 ? args.map((p) => resolve(process.cwd(), p)) : [join(root, 'src', 'html')];
  const files = [];

  for (const target of targets) await collect(target, files);
  if (files.length === 0) {
    console.log('нет HTML-файлов для проверки');
    return;
  }

  const ds = await loadDesignSystem();
  const canonical = new Map();
  const issues = new Map();

  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const lines = html.split('\n');
    const rel = relative(root, file);
    const display = rel.startsWith('..') ? file : rel;

    lines.forEach((line, index) => {
      for (const candidate of extractClasses(line)) {
        if (!canonical.has(candidate)) {
          const [result] = ds.canonicalizeCandidates([candidate], { rem: 16 });
          canonical.set(candidate, result ?? candidate);
        }

        const expected = canonical.get(candidate);
        if (expected === candidate) continue;

        if (!issues.has(candidate)) issues.set(candidate, { expected, hits: [] });
        issues.get(candidate).hits.push(`${display}:${index + 1}`);
      }
    });
  }

  if (issues.size === 0) {
    console.log(`✓ неканоничных классов нет (${files.length} файлов)`);
    return;
  }

  for (const [candidate, { expected, hits }] of issues) {
    console.log(`✗ ${candidate}  →  ${expected}`);
    console.log(`   ${[...new Set(hits)].join(', ')}`);
  }
  console.log(`\nнеканоничных классов: ${issues.size} (поправьте src/html и пересоберите CSS)`);
  process.exitCode = 1;
}

await main();
