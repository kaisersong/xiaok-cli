import type { ActivityOwnerConfig } from './owner-runtime.js';
import type { canonicalConfigContext, ActivitySourceSupervisor, CanonicalDesktopConfigEndpoint } from './source-supervisor.js';
export declare function bindCanonicalDesktopConfigBirth(birth: object, supervisor: ActivitySourceSupervisor, configFile: string, config: ActivityOwnerConfig, context: canonicalConfigContext): CanonicalDesktopConfigEndpoint;
