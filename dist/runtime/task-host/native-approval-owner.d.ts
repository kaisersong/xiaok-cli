import { z } from 'zod/v3';
export interface NativeApprovalOwnerMetadata {
    readonly schemaVersion: 1;
    readonly kind: 'codex_native_approval';
    readonly taskSessionId: string;
    readonly nativeIncarnation: string;
    readonly nativeSessionId: string;
    readonly nativeThreadId: string;
    readonly nativeTurnId: string;
    readonly nativeTurnGeneration: number;
    readonly approvalToken: string;
    readonly requestDigest: string;
}
/** Historical source metadata. Parsing never issues a Native frame or grant. */
export declare const nativeApprovalOwnerSchema: z.ZodEffects<z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    kind: z.ZodLiteral<"codex_native_approval">;
    taskSessionId: z.ZodString;
    nativeIncarnation: z.ZodString;
    nativeSessionId: z.ZodString;
    nativeThreadId: z.ZodString;
    nativeTurnId: z.ZodString;
    nativeTurnGeneration: z.ZodNumber;
    approvalToken: z.ZodString;
    requestDigest: z.ZodString;
}, "strict", z.ZodTypeAny, {
    schemaVersion: 1;
    kind: "codex_native_approval";
    taskSessionId: string;
    nativeIncarnation: string;
    nativeSessionId: string;
    nativeThreadId: string;
    nativeTurnId: string;
    nativeTurnGeneration: number;
    approvalToken: string;
    requestDigest: string;
}, {
    schemaVersion: 1;
    kind: "codex_native_approval";
    taskSessionId: string;
    nativeIncarnation: string;
    nativeSessionId: string;
    nativeThreadId: string;
    nativeTurnId: string;
    nativeTurnGeneration: number;
    approvalToken: string;
    requestDigest: string;
}>, {
    schemaVersion: 1;
    kind: "codex_native_approval";
    taskSessionId: string;
    nativeIncarnation: string;
    nativeSessionId: string;
    nativeThreadId: string;
    nativeTurnId: string;
    nativeTurnGeneration: number;
    approvalToken: string;
    requestDigest: string;
}, unknown>;
export declare function parseNativeApprovalOwner(value: unknown): NativeApprovalOwnerMetadata;
