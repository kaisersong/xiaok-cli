import type { CapturedGroupsRow } from "./captured-sqlite-groups-row.js";
import type { CapturedGroupsReference } from "./captured-sqlite-groups-references.js";
/** Exact typed history references. The source bytes and hashes remain intact;
 * this declaration stream never rewrites or re-signs a restored authority. */
export declare function declareCapturedDshAuthorityRow(row: CapturedGroupsRow): Readonly<{
    references: readonly CapturedGroupsReference[];
    unmapped: readonly string[];
    observationDeclarations: readonly never[];
}>;
