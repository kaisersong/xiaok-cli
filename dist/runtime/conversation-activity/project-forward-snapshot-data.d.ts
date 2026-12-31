import { z } from 'zod/v3';
export declare function captureProjectForwardData(raw: unknown): unknown;
export declare function projectForwardDigest(raw: unknown): string;
declare const stampSchema: z.ZodObject<{
    protocol: z.ZodLiteral<1>;
    watchId: z.ZodString;
    demandId: z.ZodString;
    stateDigest: z.ZodString;
    viewDigest: z.ZodString;
}, "strict", z.ZodTypeAny, {
    protocol: 1;
    watchId: string;
    demandId: string;
    stateDigest: string;
    viewDigest: string;
}, {
    protocol: 1;
    watchId: string;
    demandId: string;
    stateDigest: string;
    viewDigest: string;
}>;
export type ProjectForwardStamp = Readonly<z.infer<typeof stampSchema>>;
export declare function parseProjectForwardStamp(raw: unknown): ProjectForwardStamp;
export {};
