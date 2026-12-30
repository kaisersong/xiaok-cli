export declare const BROKER_ROOM_TABLES: readonly ["context_syncs", "events", "inbox_entries", "intent_receipts", "participant_cursors", "participant_roles", "room_admission_baselines", "room_admission_heads", "room_admission_receipts", "room_disclosure_leases", "room_disclosure_mutations", "room_execution_audit", "room_history_read_audit_meta", "room_history_read_audits", "room_members", "room_membership_leases", "room_message_deliveries", "room_messages", "room_recipient_cursors", "room_schema_version", "room_sequences", "room_source_identity", "room_workspace_records", "rooms", "sqlite_sequence"];
export type BrokerRoomTable = typeof BROKER_ROOM_TABLES[number];
export type BrokerRoomQueryId = `brokerRoom:${BrokerRoomTable}`;
export declare const BROKER_ROOM_COLUMNS: Readonly<{
    [x: string]: readonly import("./broker-room-source-types.js").BrokerRoomColumn[];
}>;
export declare const BROKER_ROOM_LAYOUTS: readonly [{
    readonly version: 8;
    readonly schema: readonly import("./broker-room-source-types.js").BrokerRoomSchemaRow[];
    readonly tables: ("context_syncs" | "room_message_deliveries" | "room_execution_audit" | "room_history_read_audits" | "room_messages" | "room_disclosure_leases" | "room_workspace_records" | "events" | "inbox_entries" | "participant_cursors" | "participant_roles" | "room_disclosure_mutations" | "room_history_read_audit_meta" | "room_members" | "room_membership_leases" | "room_recipient_cursors" | "room_sequences" | "rooms" | "intent_receipts" | "room_schema_version" | "room_source_identity" | "sqlite_sequence" | "room_admission_baselines" | "room_admission_heads" | "room_admission_receipts")[];
}, {
    readonly version: 9;
    readonly schema: import("./broker-room-source-types.js").BrokerRoomSchemaRow[];
    readonly tables: readonly ["context_syncs", "events", "inbox_entries", "intent_receipts", "participant_cursors", "participant_roles", "room_admission_baselines", "room_admission_heads", "room_admission_receipts", "room_disclosure_leases", "room_disclosure_mutations", "room_execution_audit", "room_history_read_audit_meta", "room_history_read_audits", "room_members", "room_membership_leases", "room_message_deliveries", "room_messages", "room_recipient_cursors", "room_schema_version", "room_sequences", "room_source_identity", "room_workspace_records", "rooms", "sqlite_sequence"];
}];
export declare const BROKER_ROOM_QUERIES: Readonly<Record<"brokerRoom:context_syncs" | "brokerRoom:room_message_deliveries" | "brokerRoom:room_execution_audit" | "brokerRoom:room_history_read_audits" | "brokerRoom:room_messages" | "brokerRoom:room_disclosure_leases" | "brokerRoom:room_workspace_records" | "brokerRoom:events" | "brokerRoom:inbox_entries" | "brokerRoom:participant_cursors" | "brokerRoom:participant_roles" | "brokerRoom:room_disclosure_mutations" | "brokerRoom:room_history_read_audit_meta" | "brokerRoom:room_members" | "brokerRoom:room_membership_leases" | "brokerRoom:room_recipient_cursors" | "brokerRoom:room_sequences" | "brokerRoom:rooms" | "brokerRoom:intent_receipts" | "brokerRoom:room_schema_version" | "brokerRoom:room_source_identity" | "brokerRoom:sqlite_sequence" | "brokerRoom:room_admission_baselines" | "brokerRoom:room_admission_heads" | "brokerRoom:room_admission_receipts", {
    table: BrokerRoomTable;
    columns: readonly string[];
}>>;
