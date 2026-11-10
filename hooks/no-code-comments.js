#!/usr/bin/env node

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CODE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py', '.go', '.rs', '.java',
  '.c', '.h', '.cpp', '.hpp', '.cs', '.rb', '.php', '.swift', '.kt', '.scala',
  '.sh', '.css', '.scss', '.less', '.sql', '.vue', '.svelte',
]);

const HASH_COMMENT = new Set(['.py', '.sh', '.rb']);
const NO_SLASH_COMMENT = new Set(['.py', '.sh', '.rb', '.css', '.scss', '.less', '.sql']);

const ALLOWED = [
  /eslint-disable/, /eslint-enable/, /@ts-expect-error/, /@ts-ignore/,
  /@ts-check/, /@ts-nocheck/, /prettier-ignore/, /biome-ignore/, /noqa/,
  /type:\s*ignore/, /@jest-environment/, /@vitest-environment/, /@jsx/,
  /@generated/, /^#!/, /istanbul ignore/, /c8 ignore/, /v8 ignore/,
  /webpackChunkName/, /@license/, /@preserve/, /SPDX-/, /<reference\s/,
];

function readInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
}

function targetFile(input) {
  const response = input.tool_response || {};
  const toolInput = input.tool_input || {};
  return response.filePath || toolInput.file_path || null;
}

function addedLines(file) {
  const cwd = path.dirname(file);
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd, stdio: 'ignore' });
  } catch {
    return null;
  }
  let tracked = true;
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', file], { cwd, stdio: 'ignore' });
  } catch {
    tracked = false;
  }
  if (!tracked) {
    return fs.readFileSync(file, 'utf8').split(/\r?\n/);
  }
  const diff = execFileSync('git', ['diff', 'HEAD', '-U0', '--', file], { cwd, encoding: 'utf8' });
  return diff
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1));
}

function commentIn(raw, extension) {
  const line = raw.trim();
  if (!line) return null;
  if (ALLOWED.some((pattern) => pattern.test(line))) return null;

  if (line.startsWith('//') || line.startsWith('/*') || line.startsWith('<!--')) return line;
  if (/^\*\s/.test(line) || line === '*/') return line;
  if (HASH_COMMENT.has(extension) && line.startsWith('#')) return line;
  if (extension === '.sql' && line.startsWith('--')) return line;
  if (NO_SLASH_COMMENT.has(extension)) return null;

  if (/(^|[^:])\/\/(?!\/)\s*\S/.test(raw)) return raw.slice(raw.indexOf('//')).trim();
  if (raw.includes('/*')) return raw.slice(raw.indexOf('/*')).trim();
  return null;
}

function main() {
  const input = readInput();
  if (!input) return;

  const file = targetFile(input);
  if (!file || !fs.existsSync(file)) return;

  const extension = path.extname(file).toLowerCase();
  if (!CODE_EXTENSIONS.has(extension)) return;

  let lines;
  try {
    lines = addedLines(file);
  } catch {
    return;
  }
  if (!lines) return;

  const found = [];
  for (const line of lines) {
    const comment = commentIn(line, extension);
    if (comment) found.push(comment.slice(0, 120));
  }
  if (!found.length) return;

  const list = found.map((comment) => `  ${comment}`).join('\n');
  process.stderr.write(
    `Code comments were added to ${path.basename(file)}:\n${list}\n\n` +
      'This project does not allow code comments. Remove the lines above and make the ' +
      'code read without them: name things for what they are, and put anything that ' +
      'needs explaining in the commit message, the PR body or the docs. Directives ' +
      '(eslint-disable, @ts-expect-error, shebangs, licence headers) are allowed and ' +
      'are not flagged.\n',
  );
  process.exit(2);
}

main();
