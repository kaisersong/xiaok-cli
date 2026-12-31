import { configHex, configScope, sameConfigScope, configNonce, configPathSame } from './source-supervisor-config-data.js';
import type { ConfigRetirement, ConfigTarget, ConfigSupervisor, CanonicalDesktopConfigEndpoint, ActivityManagedSource, SourceReceipt } from './source-supervisor-types.js';
export type * from './source-supervisor-types.js';
import type { ActivityOwnerConfig } from './owner-runtime.js';
import { type CanonicalSupervisedBusinessPort } from './canonical-dispatch-business.js';
declare function configOwner(supervisor: object): ConfigSupervisor | undefined;
declare function retireConfigTarget(owner: ConfigSupervisor, target: ConfigTarget): ConfigRetirement | undefined;
export declare function revokeSupervisedKSwarmConfigTarget(supervisor: object): void;
export declare function bindOriginalSupervisedBusinessEndpoint(supervisor: object, endpoint: object): CanonicalSupervisedBusinessPort;
export declare function mintCanonicalDesktopConfigBirth(): object | undefined;
export declare function observeCanonicalDesktopConfigClose(endpoint: object, settled: (error?: unknown) => void): void;
export declare function bindCanonicalDesktopConfigBirth(birth: object, supervisor: ActivitySourceSupervisor, configFile: string, config: ActivityOwnerConfig): CanonicalDesktopConfigEndpoint;
export declare const SOURCE_START_DEADLINE_MS = 10000;
export declare function readProcessBirth(pid: number, timeoutMs?: number): Promise<string>;
export declare class ActivitySourceSupervisor {
    private readonly root;
    readonly ownerEpoch: string;
    private readonly children;
    private readonly receipts;
    private readonly pending;
    private closing;
    private shutdown?;
    private readonly stopping;
    private readonly childCloses;
    private trackChildClose;
    sealAndDrainSpawned(): Promise<void>;
    constructor(root: string, ownerEpoch: string);
    private save;
    private readonly connectionFailures;
    private healthy;
    private alive;
    ensure(source: ActivityManagedSource): Promise<SourceReceipt>;
    private ensureSource;
    private reapUnstarted;
    protectedPid(pid: number): Promise<boolean>;
    stopOwned(name: string, expectedOwnerEpoch: string): Promise<void>;
    private stopOwnedSource;
}
declare const supervisedBusinessContextValue: {
    configPromise: PromiseConstructor;
    configThen: <TResult1 = any, TResult2 = never>(onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null | undefined, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null | undefined) => Promise<TResult1 | TResult2>;
    configApply: typeof Reflect.apply;
    configFreeze: {
        <T extends Function>(f: T): T;
        <T extends {
            [idx: string]: U | null | undefined | object;
        }, U extends string | bigint | number | boolean | symbol>(o: T): Readonly<T>;
        <T>(o: T): Readonly<T>;
    };
    configCreate: {
        (o: object | null): any;
        (o: object | null, properties: PropertyDescriptorMap & ThisType<any>): any;
    };
    configDefine: <T>(o: T, p: PropertyKey, attributes: PropertyDescriptor & ThisType<any>) => T;
    ConfigWeakMap: WeakMapConstructor;
    configWeakGet: (key: object) => any;
    configWeakSet: (key: object, value: any) => WeakMap<object, any>;
    configPrototype: (o: any) => any;
    configSetPrototype: (o: any, proto: object | null) => any;
    configJson: {
        (value: any, replacer?: (this: any, key: string, value: any) => any, space?: string | number): string;
        (value: any, replacer?: (number | string)[] | null, space?: string | number): string;
    };
    configOwn: (o: object, v: PropertyKey) => boolean;
    sameConfigScope: typeof sameConfigScope;
    configOwner: typeof configOwner;
};
export type supervisedBusinessContext = typeof supervisedBusinessContextValue;
declare const canonicalConfigContextValue: {
    configPromise: PromiseConstructor;
    configThen: <TResult1 = any, TResult2 = never>(onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null | undefined, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null | undefined) => Promise<TResult1 | TResult2>;
    configApply: typeof Reflect.apply;
    configFreeze: {
        <T extends Function>(f: T): T;
        <T extends {
            [idx: string]: U | null | undefined | object;
        }, U extends string | bigint | number | boolean | symbol>(o: T): Readonly<T>;
        <T>(o: T): Readonly<T>;
    };
    configCreate: {
        (o: object | null): any;
        (o: object | null, properties: PropertyDescriptorMap & ThisType<any>): any;
    };
    configDefine: <T>(o: T, p: PropertyKey, attributes: PropertyDescriptor & ThisType<any>) => T;
    configWeakGet: (key: object) => any;
    configWeakSet: (key: object, value: any) => WeakMap<object, any>;
    configPrototype: (o: any) => any;
    configQueue: typeof queueMicrotask;
    configRemove: <K>(eventName: string | symbol, listener: (...args: any[]) => void) => NodeJS.Process;
    configBirths: WeakMap<object, {
        configFile: string;
        channel: object;
        send: NonNullable<NodeJS.Process["send"]>;
        used: boolean;
    }>;
    configObjectKeys: {
        (o: object): string[];
        (o: {}): string[];
    };
    configOwn: (o: object, v: PropertyKey) => boolean;
    configDescriptors: <T>(o: T) => { [P in keyof T]: TypedPropertyDescriptor<T[P]>; } & {
        [x: string]: PropertyDescriptor;
    };
    configHex: typeof configHex;
    configScope: typeof configScope;
    sameConfigScope: typeof sameConfigScope;
    configOwner: typeof configOwner;
    retireConfigTarget: typeof retireConfigTarget;
    configProtocol: string;
    configNonce: typeof configNonce;
    configPathSame: typeof configPathSame;
    configCloseCustody: WeakMap<object, (settled: (error?: unknown) => void) => void>;
};
export type canonicalConfigContext = typeof canonicalConfigContextValue;
declare const processBirthContextValue: {
    BIRTH_LOOKUP_TIMEOUT_MS: number;
};
export type processBirthContext = typeof processBirthContextValue;
declare const configBirthContextValue: {
    configPathSame: typeof configPathSame;
    configPrototype: (o: any) => any;
    configAsyncPrototype: any;
    configFreeze: {
        <T extends Function>(f: T): T;
        <T extends {
            [idx: string]: U | null | undefined | object;
        }, U extends string | bigint | number | boolean | symbol>(o: T): Readonly<T>;
        <T>(o: T): Readonly<T>;
    };
    configCreate: {
        (o: object | null): any;
        (o: object | null, properties: PropertyDescriptorMap & ThisType<any>): any;
    };
    configApply: typeof Reflect.apply;
    configWeakSet: (key: object, value: any) => WeakMap<object, any>;
    configBirths: WeakMap<object, {
        configFile: string;
        channel: object;
        send: NonNullable<NodeJS.Process["send"]>;
        used: boolean;
    }>;
};
export type configBirthContext = typeof configBirthContextValue;
export declare function assertOriginalSupervisorImplementationContext(value: unknown, kind: 'business' | 'config' | 'birth' | 'process'): void;
