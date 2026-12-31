import { normalizeEnhancedKeys } from './keyboard-protocol.js';
import { requiresCommandConfirmation, getCommandWriteTargets, parseCommandSegments, matches, getExactCommandApprovalRule, isExactCommandApprovalRule } from '../ai/permissions/policy-engine.js';
import { stdin, stdout } from 'process';
import { dirname } from 'path';
import { boldCyan, dim, yellow } from './render.js';
import { getUiCopy } from './locale.js';
import { classifyBashCommand, requiresAutoPromptForBashCommand } from '../ai/tools/bash-safety.js';
import { pauseInputForHandoff } from './input-mode.js';
function singleLine(text) {
    const line = text.replace(/\s+/g, ' ').trim();
    return line.length > 200 ? `${line.slice(0, 197)}...` : line;
}
/** 从工具输入中提取关键参数用于展示 */
function extractTarget(input, locale = 'zh-CN') {
    const labels = getUiCopy(locale).targetLabels;
    if (typeof input.command === 'string')
        return { key: labels.command, value: singleLine(input.command) };
    if (typeof input.file_path === 'string')
        return { key: labels.file, value: singleLine(input.file_path) };
    if (typeof input.path === 'string')
        return { key: labels.path, value: singleLine(input.path) };
    if (typeof input.pattern === 'string')
        return { key: labels.pattern, value: singleLine(input.pattern) };
    if (typeof input.url === 'string')
        return { key: labels.url, value: singleLine(input.url) };
    return null;
}
/** 从工具输入推导 glob 规则 */
export function deriveRule(toolName, input) {
    if (typeof input.command === 'string') {
        // bash(npm *) — 取第一个 token 作为前缀
        const firstToken = input.command.split(/\s+/)[0];
        if (firstToken)
            return `${toolName}(${firstToken} *)`;
        return toolName;
    }
    if (typeof input.file_path === 'string') {
        // write(src/utils/*) — 取父目录
        const dir = dirname(input.file_path);
        return `${toolName}(${dir}/*)`;
    }
    if (typeof input.path === 'string') {
        const dir = dirname(input.path);
        return `${toolName}(${dir}/*)`;
    }
    return toolName;
}
export function buildPermissionRequest(toolName, input) {
    const target = extractTarget(input);
    return {
        toolName,
        summary: target ? `${toolName}: ${target.value}` : toolName,
        input,
        rule: deriveRule(toolName, input),
    };
}
export function formatPermissionDecisionSummary(_choice) {
    return '';
}
function compactRuleForOption(rule, maxLength = 72) {
    if (rule.length <= maxLength)
        return rule;
    const openParen = rule.indexOf('(');
    const closeParen = rule.lastIndexOf(')');
    if (openParen < 0 || closeParen <= openParen) {
        return `${rule.slice(0, maxLength - 3)}...`;
    }
    const prefix = rule.slice(0, openParen + 1);
    const suffix = rule.slice(closeParen);
    const inner = rule.slice(openParen + 1, closeParen);
    const availableInner = maxLength - prefix.length - suffix.length - 3;
    if (availableInner <= 8) {
        return `${rule.slice(0, maxLength - 3)}...`;
    }
    const headLength = Math.ceil(availableInner / 2);
    const tailLength = Math.floor(availableInner / 2);
    return `${prefix}${inner.slice(0, headLength)}...${inner.slice(-tailLength)}${suffix}`;
}
function isMandatoryReview(toolName, input) {
    return toolName === 'bash' && typeof input.command === 'string'
        && (classifyBashCommand(input.command).level !== 'safe' || requiresCommandConfirmation(input.command) || getCommandWriteTargets(input.command).length > 0);
}
function rememberedRules(toolName, input, rule) {
    if (toolName !== 'bash' || typeof input.command !== 'string')
        return [rule];
    const exact = () => { const rule = getExactCommandApprovalRule(input); return rule ? [rule] : []; };
    if (isMandatoryReview(toolName, input))
        return exact();
    const parsed = parseCommandSegments(input.command);
    if (!parsed.valid)
        return exact();
    const rules = [...new Set(parsed.segments.map(command => deriveRule(toolName, { command })))];
    // Use the execution policy itself to verify that these scopes cover the full
    // command. An unrepresentable command must not offer ineffective persistence.
    return matches(rules, toolName, input) ? rules : [];
}
export function buildPermissionPromptOptions(rule, toolName = '', input = {}) {
    const rules = rememberedRules(toolName, input, rule);
    if (rules.length === 0)
        return [
            { label: '允许一次', choice: { action: 'allow_once' } },
            { label: '拒绝', choice: { action: 'deny' } },
        ];
    const displayRule = isExactCommandApprovalRule(rules[0])
        ? getUiCopy('zh-CN').exactCommandScope
        : compactRuleForOption(rules.join(' + '));
    const scopes = rules.length > 1 ? { rules } : {};
    return [
        { label: '允许一次', choice: { action: 'allow_once' } },
        { label: `本次会话始终允许 ${displayRule}`, choice: { action: 'allow_session', rule: rules[0], ...scopes } },
        { label: `始终允许 ${displayRule} (保存到项目)`, choice: { action: 'allow_project', rule: rules[0], ...scopes } },
        { label: `始终允许 ${displayRule} (保存到全局)`, choice: { action: 'allow_global', rule: rules[0], ...scopes } },
        { label: '拒绝', choice: { action: 'deny' } },
    ];
}
export function formatPermissionPromptLines(toolName, input, options, locale = 'zh-CN', permissionMode) {
    const copy = getUiCopy(locale);
    const target = extractTarget(input, locale);
    const rules = rememberedRules(toolName, input, deriveRule(toolName, input));
    const lines = [
        `${yellow('⚡')} ${copy.approvalTitle}`,
        `${copy.toolLabel}: ${boldCyan(toolName)}`,
    ];
    if (permissionMode === 'auto' && toolName === 'bash' && typeof input.command === 'string') {
        const risk = requiresAutoPromptForBashCommand(input.command);
        if (risk?.reason)
            lines.push(dim(copy.autoApprovalReason(risk.reason)));
    }
    if (target) {
        lines.push(`${typeof input.command === 'string' ? copy.currentCommandLabel : target.key}: ${dim(target.value)}`);
    }
    if (toolName === 'bash' && typeof input.command === 'string') {
        if (rules.length === 0)
            lines.push(dim(copy.mandatoryReview));
        for (const path of getCommandWriteTargets(input.command))
            lines.push(dim(copy.writeTarget(escapeProjectRuleDisplay(path))));
    }
    if (typeof input.command === 'string') {
        if (rules.some(isExactCommandApprovalRule))
            lines.push(dim(copy.exactCommandApprovalHint));
        for (const rule of rules)
            if (rule.endsWith(' *)'))
                lines.push(dim(copy.commandApprovalScope(rule)));
    }
    for (let i = 0; i < options.length; i++) {
        const option = options[i];
        const num = `${i + 1}`;
        lines.push(option.selected ? boldCyan(`❯ ${num}. ${option.label}`) : dim(`  ${num}. ${option.label}`));
    }
    lines.push(dim(copy.hint));
    return lines;
}
/**
 * 交互式权限确认选择器。
 * 显示工具信息 + 箭头键可选的多行选项列表。
 */
export async function showPermissionPrompt(toolName, input, config) {
    if (config?.signal?.aborted)
        return { action: 'deny' };
    const rule = deriveRule(toolName, input);
    const transcriptLogger = config?.transcriptLogger;
    const renderer = config?.renderer;
    const useRenderer = Boolean(renderer &&
        (renderer.hasActiveScrollRegion() ||
            renderer.getState().prompt !== '' ||
            renderer.getState().input.value !== ''));
    const promptOptions = buildPermissionPromptOptions(rule, toolName, input);
    // 非 TTY 环境下默认拒绝
    if (!stdin.isTTY) {
        return { action: 'deny' };
    }
    let selectedIdx = 0;
    return new Promise((resolve) => {
        let resolved = false;
        let renderWithRenderer = useRenderer;
        let directPromptStarted = false;
        let completeRendererModal;
        transcriptLogger?.record({ type: 'permission_prompt_open', toolName, timestamp: Date.now() });
        const degradeRenderer = (context, _error) => {
            try {
                renderer?.closeModal();
            }
            catch { }
            renderWithRenderer = false;
            try {
                stdout.write(`\n${dim(`[xiaok] UI 已降级：${context}`)}\n`);
            }
            catch { }
        };
        const renderAll = () => {
            const reviewRules = rememberedRules(toolName, input, rule);
            const reviewScopes = typeof input.command === 'string'
                ? reviewRules.filter(scope => scope.endsWith(' *)')) : [];
            const lines = formatPermissionPromptLines(toolName, input, promptOptions.map((option, idx) => ({ label: option.label, selected: idx === selectedIdx })), 'zh-CN', config?.permissionMode);
            if (renderWithRenderer && renderer) {
                try {
                    completeRendererModal = renderer.openPermissionModal({
                        toolName,
                        reviewRules,
                        reviewScopes,
                        targetLines: lines.slice(2, lines.length - (promptOptions.length + 1)),
                        options: promptOptions.map((option) => option.label),
                    }, () => done({ action: 'deny' }));
                    for (let index = 0; index < selectedIdx; index += 1) {
                        renderer.handleKey('\x1b[B');
                    }
                    return;
                }
                catch (error) {
                    degradeRenderer('permission_prompt_renderer', error);
                    throw error; // A failed review surface must never fall through to approval.
                }
            }
            if (!directPromptStarted) {
                stdout.write('\n');
                directPromptStarted = true;
            }
            for (const line of lines) {
                stdout.write(line + '\n');
            }
            stdout.write(`\x1b[${lines.length}A\r`);
        };
        const clearAll = () => {
            if (renderWithRenderer && renderer) {
                try {
                    completeRendererModal?.();
                    completeRendererModal = undefined;
                    return;
                }
                catch (error) {
                    degradeRenderer('permission_prompt_clear', error);
                }
            }
            const totalLines = formatPermissionPromptLines(toolName, input, promptOptions.map((option, idx) => ({ label: option.label, selected: idx === selectedIdx })), 'zh-CN', config?.permissionMode).length;
            stdout.write('\x1b7'); // save cursor
            for (let i = 0; i < totalLines; i++) {
                stdout.write('\x1b[2K');
                if (i < totalLines - 1) {
                    stdout.write('\x1b[B\r');
                }
            }
            stdout.write('\x1b8'); // restore cursor
        };
        const done = (choice) => {
            if (resolved)
                return;
            resolved = true;
            config?.signal?.removeEventListener('abort', onAbort);
            let cleanupFailed = false;
            try {
                clearAll();
            }
            catch {
                cleanupFailed = true;
            }
            try {
                stopPermissionInput(onData, onEnd);
            }
            catch {
                cleanupFailed = true;
            }
            if (cleanupFailed)
                choice = { action: 'deny' };
            const summary = formatPermissionDecisionSummary(choice);
            if (summary) {
                stdout.write(`${dim(summary)}\n`);
            }
            resolve(choice);
        };
        const handleKey = (key) => {
            if (resolved)
                return;
            if (key === '\x1b[5~' || key === '\x1b[6~') {
                if (renderWithRenderer)
                    renderer?.pagePermissionModal(key === '\x1b[5~' ? -1 : 1);
                return;
            }
            // Ctrl-C / Esc → 拒绝
            if (key === '\x03' || key === '\x1b') {
                done({ action: 'deny' });
                return;
            }
            // Enter → 选择当前项
            if (key === '\r' || key === '\n') {
                if (promptOptions[selectedIdx].choice.action !== 'deny' && renderWithRenderer && renderer && !renderer.canApprovePermissionModal())
                    return;
                transcriptLogger?.record({
                    type: 'permission_prompt_decision',
                    action: promptOptions[selectedIdx].choice.action,
                    timestamp: Date.now(),
                });
                done(promptOptions[selectedIdx].choice);
                return;
            }
            // Number keys → 直接选择对应项
            const num = /^[1-9]$/.test(key) ? Number(key) : 0;
            if (num >= 1 && num <= promptOptions.length) {
                if (promptOptions[num - 1].choice.action !== 'deny' && renderWithRenderer && renderer && !renderer.canApprovePermissionModal())
                    return;
                transcriptLogger?.record({
                    type: 'permission_prompt_decision',
                    action: promptOptions[num - 1].choice.action,
                    timestamp: Date.now(),
                });
                done(promptOptions[num - 1].choice);
                return;
            }
            // Up arrow
            if (key === '\x1b[A') {
                transcriptLogger?.record({ type: 'permission_prompt_navigate', direction: 'up', timestamp: Date.now() });
                selectedIdx = (selectedIdx - 1 + promptOptions.length) % promptOptions.length;
                if (renderWithRenderer && renderer) {
                    try {
                        renderer.handleKey('\x1b[A');
                    }
                    catch (error) {
                        degradeRenderer('permission_prompt_nav_up', error);
                        done({ action: 'deny' });
                    }
                }
                else {
                    clearAll();
                    renderAll();
                }
                return;
            }
            // Down arrow
            if (key === '\x1b[B') {
                transcriptLogger?.record({ type: 'permission_prompt_navigate', direction: 'down', timestamp: Date.now() });
                selectedIdx = (selectedIdx + 1) % promptOptions.length;
                if (renderWithRenderer && renderer) {
                    try {
                        renderer.handleKey('\x1b[B');
                    }
                    catch (error) {
                        degradeRenderer('permission_prompt_nav_down', error);
                        done({ action: 'deny' });
                    }
                }
                else {
                    clearAll();
                    renderAll();
                }
                return;
            }
        };
        const onData = (data) => {
            const input = normalizeEnhancedKeys(Buffer.isBuffer(data) ? data : Buffer.from(data)).toString('utf8');
            // stdin batches can contain multiple complete keys. Unknown/pasted text
            // remains ignored as a whole; multi-digit numbers stay a single token.
            const keys = input.match(/\x1b\[[56]~|\x1b\[[AB]|\d+|[\r\n\x1b\x03]/g) ?? [];
            if (keys.join('') !== input)
                return;
            for (const key of keys) {
                if (resolved)
                    break;
                try {
                    handleKey(key);
                }
                catch {
                    done({ action: 'deny' });
                }
            }
        };
        const onAbort = () => done({ action: 'deny' });
        const onEnd = () => done({ action: 'deny' });
        try {
            renderAll();
            if (resolved)
                return;
            startPermissionInput(onData, onEnd);
            config?.signal?.addEventListener('abort', onAbort, { once: true });
            if (config?.signal?.aborted)
                onAbort();
        }
        catch {
            done({ action: 'deny' });
        }
    });
}
/** Escape repository text without changing its stored identity. */
export function escapeProjectRuleDisplay(rule) {
    return rule.replace(/[\x00-\x1f\x7f-\x9f]|\p{Cf}/gu, char => {
        const hex = char.codePointAt(0).toString(16).padStart(4, '0');
        return /\p{Cf}/u.test(char) ? `\\u{${hex}}` : `\\u${hex}`;
    });
}
function describeProjectRule(rule) {
    const match = /^([^()]+)\(([\s\S]*)\)$/.exec(rule);
    const tool = match?.[1] ?? rule;
    const pattern = match?.[2] ?? '*';
    if (tool === 'bash') {
        if (pattern === '*')
            return '以后运行任何命令都不再询问';
        if (pattern.endsWith(' *'))
            return `以后运行以 \`${pattern.slice(0, -2)}\` 开头的命令不再询问`;
        return `以后运行 \`${pattern}\` 不再询问`;
    }
    const actions = { write: '写入', edit: '修改', read: '读取' };
    if (Object.hasOwn(actions, tool))
        return `以后${actions[tool]} \`${pattern}\` 不再询问`;
    return `以后使用 ${tool} 匹配 \`${pattern}\` 时不再询问`;
}
/** Use the permission input handoff before the REPL starts; Enter defaults to refusal. */
export async function promptProjectRuleAdoption(rule, index = 1, total = 1) {
    if (!stdin.isTTY || !stdout.isTTY)
        return false;
    stdout.write(`(${index}/${total}) ${escapeProjectRuleDisplay(describeProjectRule(rule))}\n${escapeProjectRuleDisplay(rule)} [y/N] `);
    return new Promise(resolve => {
        const finish = (adopt) => {
            stopPermissionInput(onData, onEnd);
            stdout.write('\n');
            resolve(adopt);
        };
        const onData = (data) => {
            const key = normalizeEnhancedKeys(Buffer.isBuffer(data) ? data : Buffer.from(data)).toString('utf8');
            if (/^[yY]$/.test(key))
                finish(true);
            else if (/^[nN\r\n]$/.test(key) || key === '\x03' || key === '\x1b')
                finish(false);
        };
        const onEnd = () => finish(false);
        startPermissionInput(onData, onEnd);
    });
}
/** Shared raw input ownership and handoff for permission prompts. */
function startPermissionInput(onData, onEnd) {
    stdin.on('data', onData);
    if (onEnd)
        stdin.once('end', onEnd);
    stdin.setRawMode(true);
    stdin.resume();
}
function stopPermissionInput(onData, onEnd) {
    stdin.removeListener('data', onData);
    if (onEnd)
        stdin.removeListener('end', onEnd);
    pauseInputForHandoff();
}
