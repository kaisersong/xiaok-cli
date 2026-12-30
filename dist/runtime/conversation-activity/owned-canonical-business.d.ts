import type { ChildProcess } from 'node:child_process';
/** Same original client/Work identity; no Source callback and no new Work. */
export declare function readOwnedCanonicalPreparationWorkBinding(client: object, source: object, admission: CanonicalPreparationAdmission, work: unknown): Readonly<{
    scope: BusinessScope;
    assertCurrent(): void;
    waitKnown(): Promise<void>;
    assertKnown(): void;
}>;
/** Data projection only: a copied Error or caller SDK hint cannot assert the
 * original remote endpoint's durable outcome. No local Native brand is minted. */
export declare function readOwnedCanonicalBusinessRemoteError(error: unknown): Readonly<Record<string, unknown>> | undefined;
export interface BusinessScope {
    readonly profileId: string;
    readonly workspaceId: string;
}
export type CanonicalBusinessOperation = 'read_plan' | 'capture_default_dispatch' | 'read_operation';
export interface CanonicalBusinessContext {
    requestSource: 'user' | 'agent' | 'scheduler';
    admission: object;
    signal: AbortSignal;
}
export interface CanonicalBusinessAudience {
    readonly operation: CanonicalBusinessOperation;
    readonly scope: BusinessScope;
    readonly projectId: string;
    readonly serviceOwner: object;
    /** Immutable outgoing data. Final binders must bind capture to their private
     * original A command, never grant arbitrary facts with a project user proof. */
    readonly input: unknown;
}
export type CanonicalBusinessAdmission = (proof: object, audience: CanonicalBusinessAudience) => unknown;
export interface CanonicalBusinessHello {
    readonly scope: BusinessScope;
    readonly boot: string;
}
export interface CanonicalPreparationContext {
    readonly requestSource: 'scheduler';
    readonly preparationProof: object;
    readonly signal: AbortSignal;
}
export interface CanonicalPreparationAudience {
    readonly operation: string;
    readonly scope: BusinessScope;
    readonly serviceOwner: object;
    readonly projectId: string;
    readonly input: unknown;
    readonly workId?: string;
    readonly sourceIncarnation?: string;
}
export interface CanonicalPreparationSource {
    resolveWork(proof: object, audience: CanonicalPreparationAudience): {
        readonly workId: string;
        readonly sourceIncarnation: string;
        readonly custody: object;
    };
    observeWork(custody: object, observer: (cut: unknown) => void): void;
    sealWork(custody: object): void;
}
export type CanonicalPreparationAdmission = (proof: object, audience: CanonicalPreparationAudience) => unknown;
/** Fixed original custody reader. Data is never an effect or Native grant. */
export interface CanonicalHostSettlementSource {
    resolveRegistration(custody: object, audience: CanonicalPreparationAudience): unknown;
    resolveNoEffectSettlement(custody: object, audience: CanonicalPreparationAudience): unknown;
}
export interface CanonicalPreparationWork {
    readBasis(): Promise<unknown>;
    prepareIntent(input: unknown): Promise<unknown>;
    admitSend(input: unknown): Promise<unknown>;
    readCall(input: unknown): Promise<unknown>;
    acknowledge(input: unknown): Promise<unknown>;
    registerHost(): Promise<unknown>;
    finishHostNoEffect(): Promise<unknown>;
}
export interface CanonicalPreparationFacet {
    openWork(projectId: string, lookup: {
        childKey: string;
        payloadHash: string;
    }, context: CanonicalPreparationContext): CanonicalPreparationWork;
}
interface Options {
    child: ChildProcess;
    scope: BusinessScope;
    serviceOwner: object;
    mainLaunchNonce: string;
    ownerEpoch: string;
    isCurrent: () => boolean;
    admit?: CanonicalBusinessAdmission;
    preparationSource?: CanonicalPreparationSource;
    preparationAdmission?: CanonicalPreparationAdmission;
    hostSettlementSource?: CanonicalHostSettlementSource;
}
export declare function readOwnedCanonicalPreparationFacet(client: object, source: object, admission: CanonicalPreparationAdmission): CanonicalPreparationFacet;
export declare function observeOwnedCanonicalBusinessClose(client: object, done: (error?: unknown) => void): void;
export declare function readOwnedCanonicalBusinessRetirement(client: object): Readonly<{
    revision: number;
    known: boolean;
}>;
/** Fixed normal-seal current read; this cannot mint a work or bypass its Source. */
export declare function assertOwnedCanonicalPreparationHelloCurrent(client: object, source: object, admission: CanonicalPreparationAdmission, hello: object): void;
export declare function prepareOwnedCanonicalBusinessHello(client: object): Promise<CanonicalBusinessHello>;
export declare function assertOwnedCanonicalBusinessHelloCurrent(client: object, value: object): void;
/** Private factory birth association, used only to route the fixed sibling
 * tag. No supplied property is read and it grants no business admission. */
export declare function hasOwnedCanonicalBusinessSibling(child: object, scope: BusinessScope): boolean;
/** Fixed canonical-daemon dialect; this low hop carries no NativeMain grant.
 * No SDK calls at construction. The original service stores this facade
 * before any prepare/call starts its owned setup future. No HTTP fallback. */
export declare function createOwnedCanonicalBusiness(options: Options): Readonly<{
    readPlan: (projectId: string, context: CanonicalBusinessContext) => Promise<unknown>;
    captureDefaultDispatch: (projectId: string, input: unknown, context: CanonicalBusinessContext) => Promise<unknown>;
    readOperation: (projectId: string, input: unknown, context: CanonicalBusinessContext) => Promise<unknown>;
    seal: () => void;
    sealAndDrainPrefix: () => Promise<void>;
}>;
export {};
