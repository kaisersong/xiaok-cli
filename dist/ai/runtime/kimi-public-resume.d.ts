import type { Message, ModelAdapter } from '../../types.js';
import type { AgentSessionState } from './session.js';
/** A provider view, never a replacement canonical history or execution grant. */
export declare class KimiPublicResumeHistory {
    private readonly session;
    private readonly adapter;
    private prefix;
    constructor(session: AgentSessionState, adapter: () => ModelAdapter);
    get active(): boolean;
    captureRestored(): boolean;
    project(messages: Message[], compoundActive: boolean): Message[];
}
