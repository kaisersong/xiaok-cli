import { loadConfig, saveConfig } from '../../utils/config.js';
import { KimDecisionClient } from './client.js';
import { applyKimDecisionPatch, resolveKimDecisionConfig, kimConfigView } from './config.js';
export class KimDecisionRuntime {
    deps;
    generation = 0;
    writing = Promise.resolve();
    client;
    constructor(deps) {
        this.deps = deps;
        this.client = deps.client ?? new KimDecisionClient();
    }
    async begin() { await this.writing.catch(() => { }); const config = resolveKimDecisionConfig(await this.deps.load()); return { config, generation: this.generation }; }
    async view() { return kimConfigView((await this.begin()).config); }
    async save(patch, source) {
        if (source !== 'user')
            throw Error('kim_config_user_required');
        const previous = this.writing;
        const operation = (async () => { await previous.catch(() => { }); const c = await this.deps.load(); applyKimDecisionPatch(c, patch); await this.deps.save(c); this.generation++; return kimConfigView(resolveKimDecisionConfig(c)); })();
        this.writing = operation;
        return operation;
    }
    async current(lease) { const current = await this.begin(); return this.currentSync(lease) && JSON.stringify(current.config) === JSON.stringify(lease.config); }
    currentSync(lease) { return lease.generation === this.generation; }
    async judge(windows, signal, lease) { const bound = lease ?? await this.begin(); if (!bound.config.enabled)
        throw Error('kim_disabled'); const result = await this.client.judge(windows, bound.config.baseUrl, signal); signal.throwIfAborted(); if (!await this.current(bound))
        throw Error('kim_config_changed'); signal.throwIfAborted(); return result; }
    async health(signal = new AbortController().signal) { const { config } = await this.begin(); try {
        return await this.client.health(config.baseUrl, signal);
    }
    catch (e) {
        return { available: false, model: 'Songkai/K-IM-Deiction', errorCode: e instanceof Error && /^kim_[a-z0-9_]+$/.test(e.message) ? e.message : 'kim_unavailable' };
    } }
}
export const defaultKimDecisionRuntime = new KimDecisionRuntime({ load: loadConfig, save: saveConfig });
