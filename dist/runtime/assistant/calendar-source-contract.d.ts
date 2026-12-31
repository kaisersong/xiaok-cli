import { z } from 'zod';
export declare const ASSISTANT_CALENDAR_OBSERVATION_EVENT_SCHEMA: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    start: z.ZodNumber;
    end: z.ZodNumber;
    timeZone: z.ZodNullable<z.ZodString>;
    allDay: z.ZodLiteral<"unknown">;
    cancelled: z.ZodLiteral<"unknown">;
    observationRevision: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ASSISTANT_CALENDAR_SNAPSHOT_SCHEMA: z.ZodObject<{
    status: z.ZodEnum<{
        unavailable: "unavailable";
        partial: "partial";
        disabled: "disabled";
    }>;
    epoch: z.ZodNumber;
    collectedAt: z.ZodNullable<z.ZodNumber>;
    from: z.ZodNullable<z.ZodNumber>;
    to: z.ZodNullable<z.ZodNumber>;
    errorCode: z.ZodNullable<z.ZodEnum<{
        source_unavailable: "source_unavailable";
        completeness_unknown: "completeness_unknown";
        event_semantics_unknown: "event_semantics_unknown";
        grant_changed: "grant_changed";
    }>>;
    observation: z.ZodOptional<z.ZodObject<{
        identity: z.ZodLiteral<"provider_record">;
        window: z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>;
        observedAt: z.ZodNumber;
        records: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            observationRevision: z.ZodString;
        }, z.core.$strict>>;
        enumeration: z.ZodEnum<{
            unknown: "unknown";
            complete: "complete";
            partial: "partial";
        }>;
        added: z.ZodArray<z.ZodString>;
        changed: z.ZodArray<z.ZodString>;
        missingUnconfirmed: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    recordCount: z.ZodOptional<z.ZodNumber>;
    events: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        start: z.ZodNumber;
        end: z.ZodNumber;
        timeZone: z.ZodNullable<z.ZodString>;
        allDay: z.ZodLiteral<"unknown">;
        cancelled: z.ZodLiteral<"unknown">;
        observationRevision: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ASSISTANT_CALENDAR_STATUS_SCHEMA: z.ZodObject<{
    enabled: z.ZodBoolean;
    epoch: z.ZodNumber;
    lastCompleteWatermark: z.ZodNull;
    snapshot: z.ZodObject<{
        status: z.ZodEnum<{
            unavailable: "unavailable";
            partial: "partial";
            disabled: "disabled";
        }>;
        epoch: z.ZodNumber;
        collectedAt: z.ZodNullable<z.ZodNumber>;
        from: z.ZodNullable<z.ZodNumber>;
        to: z.ZodNullable<z.ZodNumber>;
        errorCode: z.ZodNullable<z.ZodEnum<{
            source_unavailable: "source_unavailable";
            completeness_unknown: "completeness_unknown";
            event_semantics_unknown: "event_semantics_unknown";
            grant_changed: "grant_changed";
        }>>;
        observation: z.ZodOptional<z.ZodObject<{
            identity: z.ZodLiteral<"provider_record">;
            window: z.ZodObject<{
                from: z.ZodNumber;
                to: z.ZodNumber;
            }, z.core.$strict>;
            observedAt: z.ZodNumber;
            records: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                observationRevision: z.ZodString;
            }, z.core.$strict>>;
            enumeration: z.ZodEnum<{
                unknown: "unknown";
                complete: "complete";
                partial: "partial";
            }>;
            added: z.ZodArray<z.ZodString>;
            changed: z.ZodArray<z.ZodString>;
            missingUnconfirmed: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        recordCount: z.ZodOptional<z.ZodNumber>;
        events: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            start: z.ZodNumber;
            end: z.ZodNumber;
            timeZone: z.ZodNullable<z.ZodString>;
            allDay: z.ZodLiteral<"unknown">;
            cancelled: z.ZodLiteral<"unknown">;
            observationRevision: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type AssistantCalendarSnapshot = z.infer<typeof ASSISTANT_CALENDAR_SNAPSHOT_SCHEMA>;
export type AssistantCalendarStatus = z.infer<typeof ASSISTANT_CALENDAR_STATUS_SCHEMA>;
