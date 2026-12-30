import type { Config, ModelAdapter } from '../../types.js';
/** Resolve the existing stateless provider path only after text eligibility. */
export declare function resolveMemoryCompactionLLM(config: Config, mainAdapter?: ModelAdapter): ((prompt: string, signal?: AbortSignal) => Promise<string>) | undefined;
