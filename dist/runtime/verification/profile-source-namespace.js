import { posix, win32 } from 'node:path';
import { isWriterLockSourceName } from './writer-lock-source-name.js';
function paths(path) { return /^[A-Za-z]:/.test(path) || path.startsWith('\\\\') ? win32 : posix; }
/** Fixed original producer namespaces. This validates semantics only; it never
 * proves inventory completeness, physical identity, custody or approval. */
export function assertProfileSourceNamespace(source) {
    const path = paths(source.directory.canonicalPath);
    if (source.kind !== 'sqlite-db') {
        if (path.basename(source.directory.canonicalPath) === '.canonical-session-aliases' && source.kind !== 'session-alias-holder')
            throw Error('profile_source_namespace');
    }
    else {
        const base = source.database.basename;
        if (source.snapshotFormat === 'root-nmp-ledger-v1' && base !== 'root-resource-v1.sqlite' || /^root-resource-v1\.sqlite(?:-journal|-wal|-shm)?$/.test(base) && source.snapshotFormat !== 'root-nmp-ledger-v1')
            throw Error('profile_source_namespace');
        const main = base.replace(/-(?:journal|wal|shm)$/, '');
        if (main !== base && isWriterLockSourceName(source.directory.canonicalPath, main))
            throw Error('profile_source_namespace');
        if (isWriterLockSourceName(source.directory.canonicalPath, base) && source.snapshotFormat !== 'writer-lock-sqlite-v1')
            throw Error('profile_source_namespace');
    }
}
/** Declared descendants cannot replace original fixed producer namespaces. */
export function assertProfileReferenceNamespace(parent, relativePath, target, physicalSuffix) {
    assertProfileSourceNamespace(target);
    if (target.kind === 'sqlite-db') {
        const path = paths(parent.directory.canonicalPath);
        if (!['', '-journal', '-wal', '-shm'].includes(physicalSuffix ?? 'invalid') || path.join(parent.directory.canonicalPath, ...relativePath.split('/')) !== path.join(target.directory.canonicalPath, target.database.basename + physicalSuffix))
            throw Error('profile_source_namespace');
        if (parent.kind === 'goal-file-root' && /^goals\.sqlite(?:-journal|-wal|-shm)?$/.test(relativePath) && (target.snapshotFormat !== 'goal-sqlite-v1' || target.database.basename !== 'goals.sqlite'))
            throw Error('profile_source_namespace');
        const base = path.basename(relativePath), main = base.replace(/-(?:journal|wal|shm)$/, ''), directory = path.dirname(path.join(parent.directory.canonicalPath, ...relativePath.split('/')));
        if (isWriterLockSourceName(directory, main) && (target.database.basename !== main || target.snapshotFormat !== 'writer-lock-sqlite-v1'))
            throw Error('profile_source_namespace');
        return;
    }
    if (parent.kind === 'task-root' && relativePath === 'protected-observation-sessions' && target.kind !== 'session-root')
        throw Error('profile_source_namespace');
    if (parent.kind === 'task-root' && relativePath === 'snapshots' || parent.kind === 'session-root' && ['.migrations', '.deletions', '.session-execution'].includes(relativePath))
        throw Error('profile_source_namespace');
}
