import { z } from 'zod/v3';
import { type ParsedProjectActivityPage } from './project-delivery-data.js';
declare const audienceSchema: z.ZodObject<{
    profileId: z.ZodString;
    workspaceId: z.ZodString;
} & {
    projectId: z.ZodString;
    sourceDataEpoch: z.ZodString;
    after: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    profileId: string;
    projectId: string;
    workspaceId: string;
    after: number;
    sourceDataEpoch: string;
}, {
    profileId: string;
    projectId: string;
    workspaceId: string;
    after: number;
    sourceDataEpoch: string;
}>;
declare const envelopeSchema: z.ZodObject<{
    ok: z.ZodLiteral<true>;
    protocol: z.ZodLiteral<"scoped_project_activity_v1">;
    projectId: z.ZodString;
    scope: z.ZodObject<{
        profileId: z.ZodString;
        workspaceId: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        profileId: string;
        workspaceId: string;
    }, {
        profileId: string;
        workspaceId: string;
    }>;
    bindingDigest: z.ZodString;
    page: z.ZodUnknown;
}, "strict", z.ZodTypeAny, {
    projectId: string;
    scope: {
        profileId: string;
        workspaceId: string;
    };
    ok: true;
    protocol: "scoped_project_activity_v1";
    bindingDigest: string;
    page?: unknown;
}, {
    projectId: string;
    scope: {
        profileId: string;
        workspaceId: string;
    };
    ok: true;
    protocol: "scoped_project_activity_v1";
    bindingDigest: string;
    page?: unknown;
}>;
export type ScopedProjectActivityAudience = z.infer<typeof audienceSchema>;
export type ParsedScopedProjectActivityPage = Omit<z.infer<typeof envelopeSchema>, 'page'> & {
    page: ParsedProjectActivityPage;
};
export declare function captureScopedProjectActivityAudience(raw: unknown): ScopedProjectActivityAudience;
/** Transport data only. Matching audience and hashes never mint a private
 * source frame, permission, database witness or execution admission. */
export declare function parseScopedProjectActivityPage(raw: unknown, expected: ScopedProjectActivityAudience): ParsedScopedProjectActivityPage;
export {};
