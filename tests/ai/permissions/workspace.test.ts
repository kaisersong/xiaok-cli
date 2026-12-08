import { describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep, basename } from 'node:path';
import { assertWorkspacePath } from '../../../src/ai/permissions/workspace.js';
import { createWriteTool } from '../../../src/ai/tools/write.js';

describe('workspace path guard', () => {
  it('rejects writes outside cwd by default', () => {
    expect(() =>
      assertWorkspacePath('D:/other/file.ts', 'D:/projects/workspace/xiaok-cli', 'write', false)
    ).toThrow(/outside workspace/i);
  });

  it('allows absolute artifact writes inside an explicit workspace cwd', async () => {
    const root = mkdtempSync(join(tmpdir(), 'xiaok-workspace-guard-'));
    try {
      const filePath = join(root, 'artifacts', 'report.md');
      const tool = createWriteTool({ cwd: root });

      await tool.execute({ file_path: filePath, content: '# Report' });

      expect(readFileSync(filePath, 'utf-8')).toBe('# Report');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  describe('normalization and symlink escapes (P0-4)', () => {
    function setup() {
      const ws = mkdtempSync(join(tmpdir(), 'xiaok-ws-'));
      const out = mkdtempSync(join(tmpdir(), 'xiaok-out-'));
      writeFileSync(join(out, 'secret.txt'), 'x');
      symlinkSync(out, join(ws, 'link'));
      mkdirSync(join(ws, 'src'));
      return { ws, out };
    }

    it('rejects parent traversal for read and write', () => {
      const { ws } = setup();
      expect(() => assertWorkspacePath(join(ws, 'src', '..', '..', 'x'), ws, 'read')).toThrow(/outside workspace/i);
      expect(() => assertWorkspacePath(`${ws}/./../x`, ws, 'write')).toThrow(/outside workspace/i);
    });

    it('rejects in-workspace symlinks pointing outside, for read as well as write', () => {
      const { ws } = setup();
      expect(() => assertWorkspacePath(join(ws, 'link', 'secret.txt'), ws, 'read')).toThrow(/symlink/i);
      expect(() => assertWorkspacePath(join(ws, 'link', 'new.txt'), ws, 'write')).toThrow(/symlink/i);
    });

    it('with allowOutsideCwd, routes outside and symlink-escaping paths through the guard', () => {
      const { ws, out } = setup();
      const seen: string[] = [];
      const deny = (p: string) => { seen.push(p); return { allowed: false, reason: 'path is outside allowlist' }; };
      expect(() => assertWorkspacePath(join(ws, 'link', 'secret.txt'), ws, 'read', true, deny)).toThrow(/denied by sandbox/i);
      expect(() => assertWorkspacePath(join(ws, '..', 'x'), ws, 'write', true, deny)).toThrow(/denied by sandbox/i);
      expect(seen).toHaveLength(2);

      const allow = () => ({ allowed: true });
      expect(assertWorkspacePath(join(out, 'secret.txt'), ws, 'read', true, allow)).toBe(join(out, 'secret.txt'));
    });

    it('keeps legitimate in-workspace paths working (with and without a guard)', () => {
      const { ws } = setup();
      const insideOnly = (p: string) => ({ allowed: p === ws || p.startsWith(`${ws}${sep}`) });
      expect(assertWorkspacePath(join(ws, 'src', 'a.ts'), ws, 'write', true, insideOnly)).toBe(join(ws, 'src', 'a.ts'));
      expect(assertWorkspacePath(`${ws}/src/../b.ts`, ws, 'read')).toBe(join(ws, 'b.ts'));
      expect(assertWorkspacePath(join(ws, 'new', 'deep', 'c.ts'), ws, 'write')).toBe(join(ws, 'new', 'deep', 'c.ts'));
    });

    it('in sandbox mode the guard also decides for in-workspace paths (denylist applies)', () => {
      const { ws } = setup();
      const denyEnv = (p: string) => ({ allowed: basename(p) !== '.env', reason: 'path is explicitly denied' });
      expect(() => assertWorkspacePath(join(ws, '.env'), ws, 'write', true, denyEnv)).toThrow(/denied by sandbox/i);
    });

    it('fails closed on symlink loops', () => {
      const { ws } = setup();
      symlinkSync(join(ws, 'loop-b'), join(ws, 'loop-a'));
      symlinkSync(join(ws, 'loop-a'), join(ws, 'loop-b'));
      expect(() => assertWorkspacePath(join(ws, 'loop-a', 'x'), ws, 'write')).toThrow();
    });
  });

  describe('relativeToWorkspace checkpoint path closure', () => {
    it('rejects absolute paths outside the workspace', () => {
      const ws = mkdtempSync(join(tmpdir(), 'xiaok-ws-rel-'));
      try {
        expect(() => assertWorkspacePath('/etc/passwd', ws, 'write', false, undefined, true))
          .toThrow(/outside workspace/i);
        expect(() => assertWorkspacePath(join(ws, '..', 'outside.txt'), ws, 'write', false, undefined, true))
          .toThrow(/outside workspace/i);
      } finally {
        rmSync(ws, { recursive: true, force: true });
      }
    });

    it('accepts relative and absolute paths that stay inside the workspace', () => {
      const ws = mkdtempSync(join(tmpdir(), 'xiaok-ws-rel-'));
      try {
        mkdirSync(join(ws, 'src'));
        expect(assertWorkspacePath('src/a.ts', ws, 'write', false, undefined, true))
          .toBe(join(ws, 'src', 'a.ts'));
        expect(assertWorkspacePath(join(ws, 'src', 'b.ts'), ws, 'write', false, undefined, true))
          .toBe(join(ws, 'src', 'b.ts'));
      } finally {
        rmSync(ws, { recursive: true, force: true });
      }
    });

    it('still rejects in-workspace symlinks that escape when relativeToWorkspace is set', () => {
      const ws = mkdtempSync(join(tmpdir(), 'xiaok-ws-rel-'));
      const out = mkdtempSync(join(tmpdir(), 'xiaok-out-rel-'));
      try {
        writeFileSync(join(out, 'secret.txt'), 'x');
        symlinkSync(out, join(ws, 'link'));
        expect(() => assertWorkspacePath('link/secret.txt', ws, 'write', false, undefined, true))
          .toThrow(/symlink/i);
        expect(() => assertWorkspacePath(join(ws, 'link', 'secret.txt'), ws, 'write', false, undefined, true))
          .toThrow(/symlink/i);
      } finally {
        rmSync(ws, { recursive: true, force: true });
        rmSync(out, { recursive: true, force: true });
      }
    });
  });
});
