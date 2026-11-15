#!/usr/bin/env node

const fs = require('fs');

const ROLE_AGENTS = [
  'Impact scout',
  'Copy scout',
  'Cold reviewer',
  'Design scout',
  'Design checker',
  'Spec writer',
  'Suite runner',
  'Screen walker',
  'Screen matcher',
  'Abuse walker',
  'Staff engineer',
  'Contract scout',
  'Cache scout',
  'Analytics scout',
  'A11y walker',
  'Perf scout',
  'SEO scout',
  'JS hardener',
  'Security scout',
  'Flaky test hunter',
  'Dep auditor',
  'Git archaeologist',
  'Doc syncer',
  'Finding verifier',
];

const LINE_CEILING = Number(process.env.CLAUDE_REPORT_CEILING) || 24;
const CODE_BLOCK_CEILING = 8;

function readInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
}

function entries(transcript) {
  return fs
    .readFileSync(transcript, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function textOf(entry) {
  const content = entry && entry.message && entry.message.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n');
}

function roleIn(all) {
  return ROLE_AGENTS.find((role) => all.includes(role)) || null;
}

function lastReport(parsed) {
  for (let index = parsed.length - 1; index >= 0; index -= 1) {
    if (parsed[index].type !== 'assistant') continue;
    const text = textOf(parsed[index]).trim();
    if (text) return text;
  }
  return null;
}

function longestCodeBlock(report) {
  let longest = 0;
  let current = null;
  for (const line of report.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      if (current === null) current = 0;
      else {
        longest = Math.max(longest, current);
        current = null;
      }
      continue;
    }
    if (current !== null) current += 1;
  }
  return Math.max(longest, current === null ? 0 : current);
}

function main() {
  const input = readInput();
  if (!input || input.stop_hook_active) return;

  const transcript = input.transcript_path;
  if (!transcript || !fs.existsSync(transcript)) return;

  let parsed;
  try {
    parsed = entries(transcript);
  } catch {
    return;
  }
  if (!parsed.length) return;

  const role = roleIn(parsed.map(textOf).join('\n'));
  if (!role) return;

  const report = lastReport(parsed);
  if (!report) return;

  const lines = report.split(/\r?\n/).filter((line) => line.trim()).length;
  const block = longestCodeBlock(report);
  const overLines = lines > LINE_CEILING;
  const overBlock = block > CODE_BLOCK_CEILING;
  if (!overLines && !overBlock) return;

  const reason = overLines
    ? `${lines} lines, and the ceiling is ${LINE_CEILING}`
    : `a ${block}-line code block, and the ceiling is ${CODE_BLOCK_CEILING}`;

  const named = role.toLowerCase();
  const article = /^[aeiou]/.test(named) ? 'an' : 'a';

  process.stderr.write(
    `This report is ${reason}.\n\n` +
      `You are ${article} ${named}, and your report is the only thing that ` +
      `reaches the main session — everything over the ceiling is dump that the ` +
      `user pays for twice. Send it again as conclusions: a table, one line per ` +
      `row, \`path:line\` references instead of the lines themselves, and no file ` +
      `contents. Anything that genuinely has to be kept goes in your dump file, ` +
      `named in a last line.\n`,
  );
  process.exit(2);
}

main();
