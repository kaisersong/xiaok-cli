import type { ChildProcess } from 'node:child_process';
export interface KSwarmDshReplyView {
    readonly kind: 'kswarm_dsh_reply_v1';
    readonly scope: BusinessScope;
    readonly operation: KSwarmDshOperation;
    readonly input: unknown;
    readonly output: unknown;
    readonly instance: string;
    assertCurrent(): void;
    assertKnown(): void;
    waitKnown(): Promise<void>;
}
/** Actual same-client response membership and SDK fate, not a B validity or
 * Native grant. Copies and user/preparation replies have no membership. */
export declare function readOwnedKSwarmDshReply(client: unknown, admission: unknown, reply: unknown): KSwarmDshReplyView;
/** Same original client/Work identity; no Source callback and no new Work. */
export declare function readOwnedKSwarmPreparationWorkBinding(client: object, source: object, admission: KSwarmPreparationAdmission, work: unknown): Readonly<{
    scope: BusinessScope;
    assertCurrent(): void;
    waitKnown(): Promise<void>;
    assertKnown(): void;
}>;
/** Data projection only: a copied Error or caller SDK hint cannot assert the
 * original remote endpoint's durable outcome. No local Native brand is minted. */
export declare function readOwnedKSwarmBusinessRemoteError(error: unknown): Readonly<Record<string, unknown>> | undefined;
export interface BusinessScope {
    readonly profileId: string;
    readonly workspaceId: string;
}
export type KSwarmDshOperation = 'prepare_dsh_owner' | 'read_dsh_domain' | 'apply_dsh_control' | 'apply_dsh_command' | 'prepare_dsh_slot' | 'read_dsh_basis' | 'read_dsh_work' | 'read_dsh_slot' | 'stage_dsh_draft' | 'commit_dsh_draft' | 'read_dsh_draft';
export interface KSwarmDshContext {
    readonly requestSource: 'scheduler';
    readonly admission: object;
    readonly signal: AbortSignal;
}
export interface KSwarmDshAudience {
    readonly operation: KSwarmDshOperation;
    readonly scope: BusinessScope;
    readonly serviceOwner: object;
    readonly projectId: '@dsh-domain';
    readonly input: unknown;
    readonly sessionNonce: string;
    readonly instance: string | null;
}
export type KSwarmDshAdmission = (proof: object, audience: KSwarmDshAudience) => unknown;
export interface KSwarmDshFacet {
    prepareOwner(context: KSwarmDshContext): Promise<unknown>;
    readDomain(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    applyControl(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    applyCommand(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    prepareSlot(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    readBasis(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    readWork(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    readSlot(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    stageDraft(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    commitDraft(input: unknown, context: KSwarmDshContext): Promise<unknown>;
    readDraft(input: unknown, context: KSwarmDshContext): Promise<unknown>;
}
export type KSwarmBusinessOperation = 'read_plan' | 'capture_default_dispatch' | 'read_operation';
export interface KSwarmBusinessContext {
    requestSource: 'user' | 'agent' | 'scheduler';
    admission: object;
    signal: AbortSignal;
}
export interface KSwarmBusinessAudience {
    readonly operation: KSwarmBusinessOperation;
    readonly scope: BusinessScope;
    readonly projectId: string;
    readonly serviceOwner: object;
    /** Immutable outgoing data. Final binders must bind capture to their private
     * original A command, never grant arbitrary facts with a project user proof. */
    readonly input: unknown;
}
export type KSwarmBusinessAdmission = (proof: object, audience: KSwarmBusinessAudience) => unknown;
export interface KSwarmBusinessHello {
    readonly scope: BusinessScope;
    readonly boot: string;
}
export interface KSwarmPreparationContext {
    readonly requestSource: 'scheduler';
    readonly preparationProof: object;
    readonly signal: AbortSignal;
}
export interface KSwarmPreparationAudience {
    readonly operation: string;
    readonly scope: BusinessScope;
    readonly serviceOwner: object;
    readonly projectId: string;
    readonly input: unknown;
    readonly workId?: string;
    readonly sourceIncarnation?: string;
}
export interface KSwarmPreparationSource {
    resolveWork(proof: object, audience: KSwarmPreparationAudience): {
        readonly workId: string;
        readonly sourceIncarnation: string;
        readonly custody: object;
    };
    observeWork(custody: object, observer: (cut: unknown) => void): void;
    sealWork(custody: object): void;
}
export type KSwarmPreparationAdmission = (proof: object, audience: KSwarmPreparationAudience) => unknown;
/** Fixed original custody reader. Data is never an effect or Native grant. */
export interface KSwarmHostSettlementSource {
    resolveRegistration(custody: object, audience: KSwarmPreparationAudience): unknown;
    resolveNoEffectSettlement(custody: object, audience: KSwarmPreparationAudience): unknown;
}
export interface KSwarmPreparationWork {
    readBasis(): Promise<unknown>;
    prepareIntent(input: unknown): Promise<unknown>;
    admitSend(input: unknown): Promise<unknown>;
    readCall(input: unknown): Promise<unknown>;
    acknowledge(input: unknown): Promise<unknown>;
    registerHost(): Promise<unknown>;
    finishHostNoEffect(): Promise<unknown>;
}
export interface KSwarmPreparationFacet {
    openWork(projectId: string, lookup: {
        childKey: string;
        payloadHash: string;
    }, context: KSwarmPreparationContext): KSwarmPreparationWork;
}
interface Options {
    child: ChildProcess;
    scope: BusinessScope;
    serviceOwner: object;
    isCurrent: () => boolean;
    admit?: KSwarmBusinessAdmission;
    preparationSource?: KSwarmPreparationSource;
    preparationAdmission?: KSwarmPreparationAdmission;
    hostSettlementSource?: KSwarmHostSettlementSource;
    dshAdmission?: KSwarmDshAdmission;
}
export declare function readOwnedKSwarmPreparationFacet(client: object, source: object, admission: KSwarmPreparationAdmission): KSwarmPreparationFacet;
/** Exact constructor admission identity only, never a user/preparation grant. */
export declare function readOwnedKSwarmDshFacet(client: object, admission: KSwarmDshAdmission): KSwarmDshFacet;
/** Fixed normal-seal current read; this cannot mint a work or bypass its Source. */
export declare function assertOwnedKSwarmPreparationHelloCurrent(client: object, source: object, admission: KSwarmPreparationAdmission, hello: object): void;
export declare function prepareOwnedKSwarmBusinessHello(client: object): Promise<KSwarmBusinessHello>;
export declare function assertOwnedKSwarmBusinessHelloCurrent(client: object, value: object): void;
/** Private factory birth association, used only to route the fixed sibling
 * tag. No supplied property is read and it grants no business admission. */
export declare function hasOwnedKSwarmBusinessSibling(child: object, scope: BusinessScope): boolean;
/** No SDK calls at construction. The original service stores this facade
 * before any prepare/call starts its owned setup future. No HTTP fallback. */
export declare function createOwnedKSwarmBusiness(options: Options): Readonly<{
    readPlan: (projectId: string, context: KSwarmBusinessContext) => Promise<unknown>;
    captureDefaultDispatch: (projectId: string, input: unknown, context: KSwarmBusinessContext) => Promise<unknown>;
    readOperation: (projectId: string, input: unknown, context: KSwarmBusinessContext) => Promise<unknown>;
    seal: () => void;
    sealAndDrainPrefix: () => Promise<void>;
}>;
export {};
