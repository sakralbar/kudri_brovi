#!/usr/bin/env node
/**
 * Dev-режим: сборка HTML + CSS в watch-режиме и локальный сервер.
 *
 *   npm run dev            # http://localhost:4173
 *   PORT=8080 npm run dev
 */

import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const tasks = [
  ['node', ['tools/build-html.mjs', '--watch']],
  ['node', ['tools/build-js.mjs', '--watch']],
  ['npx', ['@tailwindcss/cli', '-i', 'src/css/main.css', '-o', 'dist/css/main.css', '--watch']],
  ['node', ['tools/serve.mjs']],
];

const children = tasks.map(([command, args]) => {
  const child = spawn(command, args, { cwd: root, stdio: 'inherit' });
  child.on('exit', (code) => {
    if (code) console.error(`✗ ${command} ${args.join(' ')} → код ${code}`);
  });
  return child;
});

const stop = () => {
  children.forEach((child) => child.kill('SIGTERM'));
  process.exit(0);
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
