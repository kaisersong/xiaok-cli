#!/usr/bin/env node
// A prompt section keeps one body. PR #289 (91078e7b) left a concise
// "# Using your tools" copy beside the original full copy.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const HEADING = /^#{1,6} \S.*$/;
const SECTION_DIR = 'src/ai/prompts/sections';

function stringLiterals(source) {
  const values = [];
  for (let i = 0; i < source.length; i += 1) {
    const quote = source[i];
    if (quote !== '"' && quote !== "'" && quote !== '`') continue;
    let value = '';
    let closed = false;
    let j = i + 1;
    for (; j < source.length; j += 1) {
      if (source[j] === '\\') {
        value += source[j + 1] ?? '';
        j += 1;
        continue;
      }
      if (quote === '`' && source[j] === '$' && source[j + 1] === '{') break;
      if (source[j] === quote) {
        closed = true;
        j += 1;
        break;
      }
      value += source[j];
    }
    if (closed && HEADING.test(value)) values.push(value);
    i = j - 1;
  }
  return values;
}

export function duplicateHeadingErrors(file, source) {
  const counts = new Map();
  for (const heading of stringLiterals(source)) counts.set(heading, (counts.get(heading) ?? 0) + 1);
  return [...counts].filter(([, count]) => count > 1).map(([heading, count]) =>
    `${file} 把 "${heading}" 写了 ${count} 次。修正：只留一份段落正文。要缩短提示，就在 assembler 里去掉整段，或从这一份正文里删可选句，不要在原文旁边再放一份精简副本。`);
}

function sectionFiles(root) {
  const dir = join(root, SECTION_DIR);
  return readdirSync(dir).filter(name => name.endsWith('.ts')).sort().map(name => join(SECTION_DIR, name));
}

export function checkPromptSections(root, files = sectionFiles(root)) {
  const errors = [];
  for (const file of files) {
    const path = file.startsWith('/') || /^[A-Za-z]:/.test(file) ? file : join(root, file);
    const text = readFileSync(path, 'utf8');
    const label = relative(root, path).replaceAll('\\', '/') || file;
    errors.push(...duplicateHeadingErrors(label, text));
  }
  return errors;
}

function parseArgs(argv) {
  const rootIndex = argv.indexOf('--root');
  const fileIndex = argv.indexOf('--file');
  const root = rootIndex === -1 ? process.cwd() : argv[rootIndex + 1];
  const file = fileIndex === -1 ? null : argv[fileIndex + 1];
  if ((rootIndex !== -1 && !root) || (fileIndex !== -1 && !file)) {
    throw new Error('Usage: check-prompt-section-copies.mjs [--root <dir>] [--file <path>]');
  }
  return { root, file };
}

export function main(argv = process.argv.slice(2)) {
  try {
    const { root, file } = parseArgs(argv);
    const errors = file ? duplicateHeadingErrors(file, readFileSync(file, 'utf8')) : checkPromptSections(root);
    if (errors.length) {
      for (const error of errors) console.error(error);
      return 1;
    }
    console.log(file ? `prompt section ${file} has one copy of each heading` : 'prompt sections have one copy of each heading');
    return 0;
  } catch (error) {
    console.error(`无法核对提示段落：${error.message}。修正：只保留一份段落正文，不要并列两份。`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main();
