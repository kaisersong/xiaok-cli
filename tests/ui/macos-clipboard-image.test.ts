import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasImageInClipboard, saveClipboardImageToTemp } from '../../src/utils/clipboard.js';

describe.skipIf(process.platform !== 'darwin')('macOS clipboard image import', () => {
  let fixtureDir: string;

  beforeEach(() => {
    fixtureDir = mkdtempSync(join(tmpdir(), 'xiaok-macos-clipboard-test-'));
    // Use the system AppleScript interpreter with file-backed clipboard data.
    // Keep the script's output, errors and subprocess buffering intact.
    writeFileSync(join(fixtureDir, 'osascript'), `#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const fixture = process.env.XIAOK_TEST_CLIPBOARD_PNG;
if (!fixture) process.exit(1);
const args = process.argv.slice(2).map((arg) => arg.replace(
  'the clipboard as «class PNGf»',
  () => 'read POSIX file ' + JSON.stringify(fixture) + ' as «class PNGf»',
));
const result = spawnSync('/usr/bin/osascript', args, { stdio: 'inherit' });
process.exit(result.status ?? 1);
`, { mode: 0o700 });
    vi.stubEnv('PATH', [fixtureDir, process.env.PATH].join(delimiter));
    vi.stubEnv('TMPDIR', fixtureDir);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(fixtureDir, { recursive: true, force: true });
  });

  it.each([
    ['small', 'tests/fixtures/images/read-image.png'],
    ['large', 'desktop/build/icon.png'],
  ])('detects and imports a %s PNG without altering the bytes', (size, file) => {
    const fixture = resolve(file);
    const expected = readFileSync(fixture);
    if (size === 'large') expect(expected.length).toBeGreaterThan(512 * 1024);
    vi.stubEnv('XIAOK_TEST_CLIPBOARD_PNG', fixture);

    expect(hasImageInClipboard()).toBe(true);
    const pastedImage = saveClipboardImageToTemp();
    expect(pastedImage).not.toBeNull();
    expect(readFileSync(pastedImage!)).toEqual(expected);
  });

  it('leaves a non-image clipboard empty', () => {
    vi.stubEnv('XIAOK_TEST_CLIPBOARD_PNG', join(fixtureDir, 'missing.png'));
    expect(hasImageInClipboard()).toBe(false);
    expect(saveClipboardImageToTemp()).toBeNull();
  });
});
