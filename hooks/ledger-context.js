#!/usr/bin/env node

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SECTIONS = ['plan', 'decided', 'open'];
const MAX_LINES = 60;
const MAX_CHARS = 4000;

function readInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
}

function branchOf(cwd) {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function ticketIn(text) {
  const match = /([A-Z][A-Z0-9]{1,9}-\d+)/.exec(text || '');
  return match ? match[1] : null;
}

function ledgerFor(cwd, key) {
  const file = path.join(cwd, '.claude', 'ledger', `${key}.md`);
  return fs.existsSync(file) ? file : null;
}

function smartZone(markdown) {
  const lines = markdown.split(/\r?\n/);
  const kept = [];
  let keeping = false;

  for (const line of lines) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const name = heading[1].toLowerCase();
      keeping = SECTIONS.some((section) => name === section || name.startsWith(`${section} `));
      if (keeping) kept.push(line);
      continue;
    }
    if (line.startsWith('# ')) {
      kept.push(line);
      keeping = false;
      continue;
    }
    if (keeping) kept.push(line);
  }

  const trimmed = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!trimmed) return null;

  const capped = trimmed.split(/\r?\n/).slice(0, MAX_LINES).join('\n');
  return capped.length > MAX_CHARS ? `${capped.slice(0, MAX_CHARS)}\n…` : capped;
}

function main() {
  const input = readInput();
  const cwd = input.cwd || process.cwd();

  const branch = branchOf(cwd);
  if (!branch) return;

  const key = ticketIn(branch);
  if (!key) return;

  const file = ledgerFor(cwd, key);
  if (!file) return;

  let zone;
  try {
    zone = smartZone(fs.readFileSync(file, 'utf8'));
  } catch {
    return;
  }
  if (!zone) return;

  const context =
    `Ledger for ${key}, from .claude/ledger/${key}.md — the plan, what has been ` +
    `decided and what is still assumed on this branch. It is the record of earlier ` +
    `sessions on this ticket: trust it over your own recollection, don't re-derive ` +
    `what it already answers, and append to it as stages clear rather than ` +
    `rewriting it. The stage dumps beside it hold the detail; read a slice only if a ` +
    `question comes up that this cannot answer.\n\n${zone}`;

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: context,
      },
    }),
  );
}

main();
