import { z } from 'zod';
/** Plain bounded data. A parsed record or hash does not confer source authority. */
export declare const ASSISTANT_DERIVED_LINEAGE_SCHEMA: z.ZodObject<{
    version: z.ZodLiteral<1>;
    profileId: z.ZodString;
    profileRevision: z.ZodString;
    parents: z.ZodArray<z.ZodObject<{
        runId: z.ZodString;
        lineageHash: z.ZodString;
        external: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    calendar: z.ZodOptional<z.ZodObject<{
        epoch: z.ZodNumber;
        observationRevision: z.ZodString;
        events: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            observationRevision: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    memory: z.ZodOptional<z.ZodObject<{
        ownerId: z.ZodString;
        consentRevision: z.ZodNumber;
        records: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            contentHash: z.ZodString;
            candidateId: z.ZodString;
            confirmationRevision: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AssistantDerivedLineage = z.infer<typeof ASSISTANT_DERIVED_LINEAGE_SCHEMA>;
