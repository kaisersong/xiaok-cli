/** Routing expectations only. These values never grant a Source/Native read. */
export interface ActivityOwnerQualification {
    readonly profileId: string;
    readonly configDigest: string;
    readonly generation: number;
}
export declare function hasCanonicalActivityProfile(root: string): boolean;
export declare function readProtectedOwnerQualification(root: string): ActivityOwnerQualification | undefined;
