import type { NativeAttentionReference } from './native-attention-source.js';
/** Public data identities only; neither hash is a Native answer capability. */
export declare function nativeQuestionReference(anchorId: string, canonicalInputId: string): string;
export declare function nativeQuestionExpectedDigest(reference: NativeAttentionReference, question: Readonly<{
    token: string;
    requestDigest: string;
    method: string;
    description: string;
    expiresAt: number;
}>): string;
