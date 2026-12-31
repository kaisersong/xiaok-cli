import { describe, expect, it } from 'vitest';
import { homedir } from 'node:os';
import { buildDesktopSystemPrompt, VISUAL_PDF_EXPORT_GUIDANCE } from '../../electron/desktop-system-prompt.js';

describe('Desktop system prompt contract', () => {
  it('does not advertise removed render_ui tool while keeping plain-text delivery rules', () => {
    const prompt = buildDesktopSystemPrompt();
    // render_ui / a2ui 已在简化 Phase 1 裁撤，提示词不得再引导模型调用它。
    expect(prompt).not.toContain('render_ui');
    expect(prompt).toContain('普通问答');
    expect(prompt).toContain('纯文本');
    expect(prompt).toContain('全部产物完成后再交付');
  });

  it('keeps the base policy compact and uses runtime environment paths', () => {
    const prompt = buildDesktopSystemPrompt();
    expect(Buffer.byteLength(prompt)).toBeLessThan(7400);
    expect(prompt).toContain(homedir());
    expect(prompt).toContain(process.cwd());
    expect(prompt).toContain('<currentDate>');
    expect(prompt).not.toContain('你有以下工具可用');
  });

  it('keeps the readonly prompt focused on permitted evidence', () => {
    const prompt = buildDesktopSystemPrompt({ nativeReadonlyOnly: true });
    expect(prompt).toContain('只读审查');
    expect(prompt).toContain('拒绝后不得');
    expect(prompt).not.toMatch(/report_progress|create_project|scheduled_task_create|render_ui/);
    expect(Buffer.byteLength(prompt)).toBeLessThan(1800);
  });

  it('does not turn action bias into blanket authorization or denial bypass', () => {
    const prompt = buildDesktopSystemPrompt();
    expect(prompt).not.toContain('用户已经授权你使用所有工具');
    expect(prompt).toMatch(/授权.*范围|范围.*授权/);
    expect(prompt).toMatch(/拒绝.*(?:绕过|改用)|(?:绕过|改用).*拒绝/);
    expect(prompt).toContain('user-owned');
    expect(prompt).toContain('assistant-owned');
    expect(prompt).toContain('interval');
    expect(prompt).toMatch(/SubAgent.*(?:不代表|不等于).*项目/);
  });

  it('preserves source, knowledge, material and multi-deliverable rules', () => {
    const prompt = buildDesktopSystemPrompt();
    for (const rule of ['notebook_read', 'kb_search', 'read_material', 'materialId', 'Skill content:', 'report_progress', '每个交付物']) {
      expect(prompt).toContain(rule);
    }
    expect(prompt).toMatch(/未验证|未能验证/);
    expect(prompt).toMatch(/通知.*自动执行|自动执行.*通知/);
  });

  it('preserves workflow repair fences and visual delivery over default chat formatting', () => {
    const prompt = buildDesktopSystemPrompt();
    for (const rule of ['executionMode="workflow"', 'parallel(', 'waitForCompletion=false',
      'ambiguous_project', 'expectedTaskUpdatedAt', 'expectedPrimaryTaskId', 'needs_conversation',
      'recovery_budget_exceeded', 'repair_project_task_from_file', 'resumeWorkflowRunId',
      '不要传 script', 'gateDecision', 'HTML']) {
      expect(prompt).toContain(rule);
    }
    expect(prompt).toContain(VISUAL_PDF_EXPORT_GUIDANCE);
    expect(prompt).toMatch(/(?:用户|技能).*格式.*优先|优先.*(?:用户|技能).*格式/);
    expect(prompt).not.toContain('只在用户明确要求"生成网页"');
  });
});
