export interface ProfileDomainCensus {
    domains: string[];
    migrated: boolean;
}
export declare const PROFILE_DOMAIN_PROBE_PROGRAM: string;
/** Metadata census only, never an execution, source or Native qualification. */
export declare function readProfileDomainCensus(dataRoot: string): ProfileDomainCensus;
