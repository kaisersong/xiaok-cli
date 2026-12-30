import { type AssistantDigestEnvelope, type AssistantDigestFacts } from './notification-policy.js';
/** Read-only facts in the fixed Desktop data root. No caller-selected SQL/path. */
export declare function readAssistantDigestFacts(dataRoot: string, raw: AssistantDigestEnvelope, qualification?: () => {
    qualityDigest: string;
    analysisContract: string;
} | undefined): AssistantDigestFacts | undefined;
