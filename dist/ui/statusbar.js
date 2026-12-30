import { dim, boldCyan, dimCyan } from "./render.js";
import { stripVTControlCharacters } from 'node:util';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, sep } from 'node:path';
import { computeCost, getContextTokens } from '../ai/runtime/usage.js';
import { getInstalledVersion } from '../utils/version-info.js';
import { DEFAULT_STATUSLINE_FIELDS, loadStatuslineConfiguration, normalizeStatuslineFields } from './statusline-preferences.js';
const LIVE_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const LIVE_RENDER_DELAY_MS = 600;
/**
 * Inline status bar — prints a status line after input prompt.
 * No ANSI scroll regions, no absolute cursor positioning.
 */
export class StatusBar {
    model = "";
    sessionId = "";
    mode = "default";
    usage = { inputTokens: 0, outputTokens: 0 };
    contextLimit = 200_000; // Default to 200K, updated based on model
    fields = [...DEFAULT_STATUSLINE_FIELDS];
    legacyFields = false;
    enabled;
    cwd = "";
    branch = "";
    activity = null;
    constructor() {
        this.enabled = true; // 始终启用状态栏
    }
    init(model, sessionId, cwd, mode, options) {
        this.model = model;
        this.sessionId = sessionId;
        this.cwd = cwd;
        const configuration = loadStatuslineConfiguration(cwd);
        this.fields = configuration.fields;
        this.legacyFields = configuration.legacy;
        if (mode)
            this.mode = mode;
        if (options?.contextLimit)
            this.contextLimit = options.contextLimit;
        // 根据模型名称自动推断 context limit
        if (!options?.contextLimit) {
            this.contextLimit = inferContextLimitFromModel(model);
        }
    }
    update(usage) {
        this.usage = usage;
    }
    updateModel(model, resolvedContextLimit) {
        this.model = model;
        // 优先使用 adapter 已解析的策略；旧调用方未传入时保留模型名推断。
        this.contextLimit = resolvedContextLimit ?? inferContextLimitFromModel(model);
    }
    updateMode(mode) {
        this.mode = mode;
    }
    updateBranch(branch) {
        this.branch = branch;
    }
    setFields(fields) {
        this.fields = normalizeStatuslineFields(fields);
        this.legacyFields = false;
    }
    getFields() { return [...this.fields]; }
    getEditableFields() {
        const groups = this.fields.map(field => this.legacyFields && this.contextLimit > 0 && field === 'tokens' && !this.fields.includes('cost')
            ? ['tokens', 'cost'] : [field]);
        if (this.legacyFields && !this.fields.includes('branch')) {
            if (!this.fields.includes('mode'))
                groups.push(['branch']);
            else if (this.fields.includes('session')) {
                let visible = 0;
                let index = 0;
                for (; index < groups.length; index++) {
                    if (this.getStatusText([this.fields[index]], false))
                        visible++;
                    if (visible === 2) {
                        index++;
                        break;
                    }
                }
                groups.splice(index, 0, ['branch']);
            }
        }
        return normalizeStatuslineFields(groups.flat());
    }
    getStatusLineForFields(fields) {
        const text = this.getStatusText(normalizeStatuslineFields(fields), false);
        return text ? dim(text) : '';
    }
    beginActivity(label, startedAt = Date.now()) {
        if (!this.activity) {
            this.activity = { label, startedAt };
            return;
        }
        this.activity.label = label;
    }
    updateActivity(label) {
        if (!this.activity) {
            this.beginActivity(label);
            return;
        }
        this.activity.label = label;
    }
    endActivity() {
        this.activity = null;
    }
    getActivityLabel() {
        return this.activity?.label ?? '';
    }
    getActivitySnapshot() {
        if (!this.activity) {
            return null;
        }
        return {
            label: this.activity.label,
            startedAt: this.activity.startedAt,
        };
    }
    /** Build the status string (no newline). */
    getStatusLine() {
        if (!this.enabled)
            return "";
        const text = this.getStatusText();
        return text ? dim(text) : "";
    }
    getLiveStatusLine(now = Date.now(), frameIndex = 0) {
        if (!this.enabled || !this.activity)
            return "";
        const elapsedMs = Math.max(0, now - this.activity.startedAt);
        if (elapsedMs < LIVE_RENDER_DELAY_MS) {
            return "";
        }
        const frame = LIVE_FRAMES[frameIndex % LIVE_FRAMES.length] ?? LIVE_FRAMES[0];
        const elapsed = formatElapsed(elapsedMs);
        const statusText = this.getStatusText();
        const label = this.activity.label;
        const parts = [`${dimCyan(frame)} ${boldCyan(label)}`, dim(elapsed)];
        if (statusText) {
            parts.push(dim(statusText));
        }
        return parts.join(dim(' · '));
    }
    getActivityLine(now = Date.now(), frameIndex = 0) {
        if (!this.enabled || !this.activity)
            return "";
        const elapsedMs = Math.max(0, now - this.activity.startedAt);
        const frame = LIVE_FRAMES[frameIndex % LIVE_FRAMES.length] ?? LIVE_FRAMES[0];
        const elapsed = formatElapsed(elapsedMs);
        const label = this.activity.label;
        return [`${dimCyan(frame)} ${boldCyan(label)}`, dim(elapsed)].join(dim(' · '));
    }
    renderLive(now = Date.now(), frameIndex = 0) {
        const line = this.getLiveStatusLine(now, frameIndex);
        if (!line)
            return;
        process.stderr.write(`\r\x1b[2K${line}`);
    }
    clearLive() {
        // Scroll-region mode owns live activity rendering and clears it via
        // absolute cursor positioning. Relative stderr clears here can corrupt
        // streamed transcript rows in real tmux sessions.
    }
    getStatusText(fields = this.fields, legacyFields = this.legacyFields) {
        const parts = [];
        const normalizedCwd = this.cwd.replace(/[\\/]+$/, '');
        const projectName = normalizedCwd.split(/[\\/]/).filter(Boolean).pop() || 'xiaok';
        for (const field of fields) {
            if ((field === "session" || field === 'project') && projectName) {
                parts.push(projectName);
            }
            if (field === "model" && this.model) {
                parts.push(this.model);
            }
            if (field === "mode" && this.mode && this.mode !== "default") {
                parts.push(this.mode);
            }
            if (field === "tokens" && this.contextLimit > 0) {
                const total = getContextTokens(this.usage);
                const pct = Math.round((total / this.contextLimit) * 100);
                const cost = legacyFields && !fields.includes('cost') ? computeCost(this.usage, this.model) : 0;
                parts.push(cost > 0 ? `${pct}% · ${formatCost(cost)}` : `${pct}%`);
            }
            if (field === 'cost') {
                const cost = computeCost(this.usage, this.model);
                if (cost > 0)
                    parts.push(formatCost(cost));
            }
            if (field === 'branch' && this.branch)
                parts.push(this.branch);
            if (field === 'session-id' && this.sessionId)
                parts.push(this.sessionId);
            if (field === 'version')
                parts.push(`v${getInstalledVersion()}`);
            if (field === 'cwd' && this.cwd) {
                const fromHome = relative(homedir(), this.cwd);
                const withinHome = !isAbsolute(fromHome) && fromHome !== '..' && !fromHome.startsWith(`..${sep}`);
                parts.push(withinHome ? join('~', fromHome) : this.cwd);
            }
        }
        if (legacyFields && this.branch && !fields.includes('branch')) {
            if (!fields.includes('mode'))
                parts.push(this.branch);
            else if (fields.includes('session'))
                parts.splice(Math.min(parts.length, 2), 0, this.branch);
        }
        return stripVTControlCharacters(parts.join(' · ')).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
    }
    /** Print the status bar as simple text (no ANSI positioning). */
    render() {
        if (!this.enabled)
            return;
        const statusLine = this.getStatusLine();
        if (!statusLine)
            return;
        // 简单输出，不使用 ANSI 定位，避免干扰输入框
        process.stdout.write(statusLine + '\n');
    }
    /** No-op — no terminal state to restore in inline mode. */
    destroy() { }
}
function formatElapsed(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
        return `${hours}h ${String(minutes).padStart(2, '0')}m`;
    }
    if (minutes > 0) {
        return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
    }
    return `${seconds}s`;
}
function formatCost(cost) {
    return `$${cost < 0.01 ? cost.toFixed(4) : cost.toFixed(2)}`;
}
/**
 * Infer context limit from model name.
 * Matches the logic in resolveModelCapabilities from model-capabilities.ts.
 */
function inferContextLimitFromModel(modelName) {
    if (/^claude-opus/i.test(modelName)) {
        return 1_000_000; // Claude Opus 4.5/4.6 has 1M context
    }
    if (/^claude-.*(sonnet|haiku)/i.test(modelName)) {
        return 200_000; // Claude Sonnet/Haiku has 200K context
    }
    if (/^(gpt-|o[1-9]|chatgpt)/i.test(modelName)) {
        return 128_000; // GPT-4 family has 128K context
    }
    return 200_000; // Default fallback
}
