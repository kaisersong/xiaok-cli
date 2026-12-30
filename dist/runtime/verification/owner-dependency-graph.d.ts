import type { Database } from '../../utils/builtin-sqlite.js';
/** Private same-database graph; serialized edges confer no authority. */
export declare function createOwnerDependencyGraph(db: Database): Readonly<{
    descendants: (key: string) => string[];
    ancestors: (key: string) => string[];
}>;
