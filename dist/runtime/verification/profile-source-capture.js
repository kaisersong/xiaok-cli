import { hasSqliteSourceParser, openSqliteSourceReader, closeSqliteSourceReader, readSqliteSourceReaderSchema, readSqliteSourceReaderUserVersion, iterateSqliteSourceReaderRows, iterateSqliteSourceReaderRelation } from './source-sqlite-process.js';
import { assertProfileSourceNamespace, assertProfileReferenceNamespace } from './profile-source-namespace.js';
import { assertInstalledRootBrokerClient } from './root-broker-client.js';
import { lstatSync } from 'node:fs';
import { join, normalize, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalVerificationJson as json } from './protocol.js';
import { PROFILE_DIRECTORY_SOURCE_FORMATS } from './profile-source-descriptor.js';
import { startDirectorySourceCustody, readDirectorySourceCapture, readDirectorySourceFile, readDirectorySourceFileRange, readDirectorySourceMetadataBytes } from './source-directory-process.js';
import { startSqliteSourceCustody, readSqliteSourceCapture, readSqliteSourcePhysicalFiles, readSqliteSourceSchema, readSqliteSourceRows, readSqliteSourcePage, captureInstalledSqliteSource, assertSqliteSessionFtsIntegrity } from './source-sqlite-process.js';
import { assertSqliteSourceIntegrity, readSqliteSourceLosslessRows } from './source-sqlite-process.js';
const owners = new WeakMap(), captures = new WeakMap(), LIMIT = 128 * 1024 ** 2;
const physicalObservations = new WeakMap();
const hash = (value) => createHash('sha256').update(json(value)).digest('hex');
/** Actual all-leaf capture owner. This is facts, not an approval, full historical
 * inventory, native-effect drain or capacity issuer. No caller callback can
 * substitute for a child. The root broker must separately bind original review,
 * principal, deadline, full registry membership and writer drain. */
export async function startProfileSourceCapture(input) {
    if (input.sources.some(s => s.kind === 'sqlite-db' && s.snapshotFormat === 'root-nmp-ledger-v1'))
        throw Error('profile_capture_root_nmp_specialized_required');
    const { uid, directoryHelper, sqliteHelper, signal } = input;
    const captureLimit = input.maximumCaptureBytes ?? LIMIT;
    const metadataLimit = input.maximumMetadataBytes ?? LIMIT;
    if (!Number.isSafeInteger(metadataLimit) || metadataLimit < 0 || metadataLimit > LIMIT)
        throw Error('profile_capture_metadata_limit');
    if (!Number.isSafeInteger(captureLimit) || captureLimit < 1 || captureLimit > LIMIT)
        throw Error('profile_capture_limit');
    if (!Number.isSafeInteger(uid) || uid < 1 || !Array.isArray(input.sources) || !input.sources.length)
        throw Error('profile_capture_arguments');
    const sources = structuredClone(input.sources).sort((a, b) => a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0), identities = new Set(), namespaces = new Set(), directoryPaths = new Set(), ids = new Set();
    for (const s of sources) {
        if (s.kind !== 'sqlite-db') {
            if (!Object.hasOwn(PROFILE_DIRECTORY_SOURCE_FORMATS, s.kind) || s.snapshotFormat !== PROFILE_DIRECTORY_SOURCE_FORMATS[s.kind])
                throw Error('profile_capture_format');
            if (directoryPaths.has(s.directory?.canonicalPath))
                throw Error('profile_capture_alias');
            directoryPaths.add(s.directory?.canonicalPath);
        }
        if (typeof s.sourceId !== 'string' || !s.sourceId || Buffer.byteLength(s.sourceId) > 160 || ids.has(s.sourceId) || !s.directory || typeof s.directory.canonicalPath !== 'string' || normalize(s.directory.canonicalPath) !== s.directory.canonicalPath)
            throw Error('profile_capture_source');
        ids.add(s.sourceId);
        const key = s.kind === 'sqlite-db' ? json(['sqlite-db', s.database.device, s.database.inode]) : json(['directory', s.directory.device, s.directory.inode]);
        if (identities.has(key))
            throw Error('profile_capture_alias');
        identities.add(key);
        if (s.kind === 'sqlite-db') {
            for (const suffix of ['', '-journal', '-wal', '-shm']) {
                const name = join(s.directory.canonicalPath, s.database.basename + suffix);
                if (namespaces.has(name))
                    throw Error('profile_capture_namespace');
                namespaces.add(name);
            }
        }
        else if (!['profile-registry', 'session-root', 'task-root', 'goal-file-root', 'session-alias-holder'].includes(s.kind))
            throw Error('profile_capture_source');
        assertProfileSourceNamespace(s);
        Object.freeze(s.directory);
        if (s.kind === 'sqlite-db')
            Object.freeze(s.database);
        Object.freeze(s);
    }
    const directories = sources.filter((s) => s.kind !== 'sqlite-db'), databases = sources.filter((s) => s.kind === 'sqlite-db');
    const controller = new AbortController(), abort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted)
        abort();
    const dirBatches = [], sqlBatches = [];
    let assertCaptures;
    let failure, closing = false, busy = false, physicalBusy = false, consumed = false, closePromise;
    function current() { if (failure)
        throw failure; if (closing)
        throw Error('profile_capture_closed'); controller.signal.throwIfAborted(); if (assertCaptures)
        try {
            assertCaptures();
        }
        catch (error) {
            failure = error instanceof Error ? error : Error('profile_capture_child');
            controller.abort(failure);
            throw failure;
        } }
    function publicCurrent() { if (physicalBusy)
        throw Error('profile_capture_physical_active'); current(); }
    async function close() { if (closePromise)
        return closePromise; closing = true; signal.removeEventListener('abort', abort); closePromise = (async () => { const results = await Promise.allSettled([...sqlBatches.map(b => b.owner.close()), ...dirBatches.map(b => b.owner.close())]); const errors = results.filter((r) => r.status === 'rejected').map(r => r.reason); if (errors.length)
        throw new AggregateError(errors, 'profile_capture_close_unknown'); })(); return closePromise; }
    async function reject(error) { failure = error instanceof Error ? error : Error('profile_capture_failed'); controller.abort(failure); try {
        await close();
    }
    catch (closeError) {
        throw new AggregateError([failure, closeError], 'profile_capture_failed_unknown');
    } throw failure; }
    let referenceMetadataBytes = 0;
    function directoryReferences(batch) { const result = []; for (let sourceIndex = 0; sourceIndex < batch.length; sourceIndex++)
        for (const target of directories) {
            const source = batch[sourceIndex], path = relative(source.directory.canonicalPath, target.directory.canonicalPath);
            if (!path || isAbsolute(path) || path === '..' || path.startsWith('../'))
                continue;
            const value = { sourceIndex, path, device: target.directory.device, inode: target.directory.inode }, cost = Buffer.byteLength(json(value));
            if (cost > metadataLimit - referenceMetadataBytes)
                throw Error('profile_capture_reference_metadata_limit');
            referenceMetadataBytes += cost;
            result.push(value);
        } return result; }
    try {
        for (let i = 0; i < directories.length; i += 64) {
            current();
            const batch = directories.slice(i, i + 64), owner = await startDirectorySourceCustody({ executable: directoryHelper, uid, sources: batch.map(s => ({ kind: s.kind, directory: s.directory })), references: directoryReferences(batch), signal: controller.signal });
            dirBatches.push({ sources: batch, owner });
        }
        for (let i = 0; i < databases.length; i += 32) {
            current();
            const batch = databases.slice(i, i + 32), arguments_ = batch.map(s => { const side = (suffix) => { try {
                const st = lstatSync(join(s.directory.canonicalPath, s.database.basename + suffix), { bigint: true });
                if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1n || st.uid !== BigInt(uid))
                    throw Error('profile_capture_sidecar');
                return String(st.dev) + ':' + String(st.ino);
            }
            catch (error) {
                if (error.code === 'ENOENT')
                    return 'absent';
                throw error;
            } }; return { snapshotFormat: s.snapshotFormat, directory: s.directory, database: s.database, sidecars: { journal: side('-journal'), wal: side('-wal'), shm: side('-shm') } }; });
            const owner = await startSqliteSourceCustody({ executable: sqliteHelper, uid, sources: arguments_, signal: controller.signal });
            sqlBatches.push({ sources: batch, owner });
        }
    }
    catch (error) {
        return reject(error);
    }
    async function check() { current(); for (const batch of dirBatches)
        await batch.owner.checkCurrent(); for (const batch of sqlBatches)
        await batch.owner.checkCurrent(); current(); }
    const owner = Object.freeze({
        async checkCurrent() { if (physicalBusy)
            throw Error('profile_capture_concurrent'); current(); if (busy)
            throw Error('profile_capture_concurrent'); busy = true; try {
            await check();
        }
        catch (error) {
            return reject(error);
        }
        finally {
            busy = false;
        } },
        async capture() {
            publicCurrent();
            if (busy || consumed)
                throw Error('profile_capture_consumed');
            busy = true;
            consumed = true;
            try {
                const records = new Map(), physical = new Map();
                let bytes = 0, metadataBytes = 0;
                const charge = (device, inode, size) => { const key = json([device, inode]), old = physical.get(key); if (old !== undefined && old !== size)
                    throw Error('profile_capture_physical_changed'); physical.set(key, size); };
                for (const b of dirBatches) {
                    const token = await b.owner.capture(captureLimit - bytes, metadataLimit - metadataBytes), entries = readDirectorySourceCapture(b.owner, token);
                    metadataBytes += readDirectorySourceMetadataBytes(b.owner, token);
                    for (let index = 0; index < b.sources.length; index++) {
                        const source = b.sources[index], indices = entries.flatMap((e, i) => e.sourceIndex === index ? [i] : []), selected = Object.freeze(indices.map(i => entries[i]));
                        for (const e of selected) {
                            bytes += e.byteLength;
                            if ((e.mode & 0o170000) === 0o100000)
                                charge(e.device, e.inode, e.physicalSize);
                        }
                        records.set(source.sourceId, { source, snapshotHash: hash({ format: source.snapshotFormat, directory: source.directory, entries: selected.map(({ sourceIndex, ...entry }) => entry) }), directory: { owner: b.owner, token, indices: Object.freeze(indices), entries: selected } });
                    }
                }
                for (const b of sqlBatches) {
                    const token = await b.owner.capture(captureLimit - bytes), facts = readSqliteSourceCapture(b.owner, token);
                    for (let index = 0; index < b.sources.length; index++) {
                        const source = b.sources[index], fact = facts[index];
                        bytes += fact.byteLength;
                        for (const file of fact.physicalFiles)
                            charge(file.device, file.inode, file.byteLength);
                        records.set(source.sourceId, { source, snapshotHash: hash({ format: source.snapshotFormat, pagerHash: fact.sha256, directory: source.directory, database: source.database }), sqlite: { owner: b.owner, token, index, facts: fact } });
                    }
                }
                const fileTargets = new Map(), directoryTargets = new Map();
                for (const r of records.values())
                    if (r.sqlite && r.source.kind === 'sqlite-db') {
                        for (const f of r.sqlite.facts.physicalFiles)
                            fileTargets.set(join(r.source.directory.canonicalPath, r.source.database.basename + f.suffix), { device: f.device, inode: f.inode, size: f.byteLength, sourceId: r.source.sourceId, suffix: f.suffix, logicalSnapshotHash: r.snapshotHash, snapshotFormat: r.source.snapshotFormat });
                    }
                    else if (r.directory)
                        directoryTargets.set(r.source.directory.canonicalPath, r.source);
                for (const r of records.values())
                    if (r.directory)
                        for (const e of r.directory.entries)
                            if (e.kind === 'source-reference') {
                                const path = join(r.source.directory.canonicalPath, ...e.path.split('/'));
                                if ((e.mode & 0o170000) === 0o040000) {
                                    const target = directoryTargets.get(path);
                                    if (!target || target.directory.device !== e.device || target.directory.inode !== e.inode)
                                        throw Error('profile_capture_reference');
                                    assertProfileReferenceNamespace(r.source, e.path, target);
                                }
                                else {
                                    const target = fileTargets.get(path);
                                    if (!target || target.device !== e.device || target.inode !== e.inode || target.size !== e.physicalSize || r.source.kind === 'goal-file-root' && /^goals\.sqlite(?:-wal|-shm|-journal)?$/.test(e.path) && target.snapshotFormat !== 'goal-sqlite-v1')
                                        throw Error('profile_capture_reference');
                                    assertProfileReferenceNamespace(r.source, e.path, records.get(target.sourceId).source, target.suffix);
                                }
                            }
                // Normalize only after every physical reference matched the actual held
                // source. Physical entries stay unchanged for census/current checks.
                for (const r of [...records.values()].sort((a, b) => b.source.directory.canonicalPath.split('/').length - a.source.directory.canonicalPath.split('/').length))
                    if (r.directory)
                        r.snapshotHash = hash({ format: r.source.snapshotFormat, directory: r.source.directory, entries: r.directory.entries.map(({ sourceIndex, ...entry }) => { if (entry.kind !== 'source-reference')
                                return entry; if ((entry.mode & 0o170000) === 0o040000) {
                                const target = directoryTargets.get(join(r.source.directory.canonicalPath, ...entry.path.split('/')));
                                return { kind: entry.kind, path: entry.path, sourceId: target.sourceId, logicalSnapshotHash: records.get(target.sourceId).snapshotHash };
                            } const target = fileTargets.get(join(r.source.directory.canonicalPath, ...entry.path.split('/'))); return { kind: entry.kind, path: entry.path, sourceId: target.sourceId, suffix: target.suffix, logicalSnapshotHash: target.logicalSnapshotHash }; }) });
                const physicalFileBytes = [...physical.values()].reduce((sum, value) => sum + BigInt(value), 0n);
                if (physicalFileBytes > BigInt(LIMIT))
                    throw Error('profile_capture_control_limit');
                await check();
                const token = Object.freeze({}), facts = Object.freeze({ uid, capturedBytes: bytes, physicalFileBytes: String(physicalFileBytes), sources: Object.freeze(sources.map(source => Object.freeze({ source, snapshotHash: records.get(source.sourceId).snapshotHash }))) });
                captures.set(token, { owner, facts, records, metadataBytes });
                assertCaptures = () => { for (const record of records.values()) {
                    if (record.directory)
                        readDirectorySourceCapture(record.directory.owner, record.directory.token);
                    if (record.sqlite)
                        readSqliteSourceCapture(record.sqlite.owner, record.sqlite.token);
                } };
                current();
                return token;
            }
            catch (error) {
                return reject(error);
            }
            finally {
                busy = false;
            }
        },
        /** Local held-file observations only: no writer, target or installed authority. */
        async capturePhysicalSqliteFiles(captureToken, maximumPhysicalBytes = LIMIT) {
            publicCurrent();
            if (arguments.length < 1 || arguments.length > 2)
                throw Error('profile_capture_physical_arguments');
            const capture = captures.get(captureToken);
            if (!capture || capture.owner !== owner)
                throw Error('profile_capture_brand');
            if (busy)
                throw Error('profile_capture_concurrent');
            // Check every lower parser before starting the first batch. A valid reader
            // in the last batch must never be poisoned by partially admitted RAW work.
            if (capture.readerActive || [...capture.records.values()].some(r => r.sqlite && hasSqliteSourceParser(r.sqlite.owner, r.sqlite.token)))
                throw Error('profile_capture_reader_busy');
            if (!Number.isSafeInteger(maximumPhysicalBytes) || maximumPhysicalBytes < 0 || maximumPhysicalBytes > LIMIT || BigInt(capture.facts.physicalFileBytes) > BigInt(maximumPhysicalBytes))
                throw Error('profile_capture_physical_limit');
            const physical = new Map();
            let reserved = 0n;
            const reserve = (device, inode, size) => { const key = json([device, inode]), old = physical.get(key); if (old !== undefined) {
                if (old !== size)
                    throw Error('profile_capture_physical_changed');
                return;
            } reserved += BigInt(size); if (reserved > BigInt(maximumPhysicalBytes))
                throw Error('profile_capture_physical_limit'); physical.set(key, size); };
            for (const r of capture.records.values())
                if (r.directory)
                    for (const e of r.directory.entries)
                        if ((e.mode & 0o170000) === 0o100000)
                            reserve(e.device, e.inode, e.physicalSize);
            // Reserve the original union once, retaining overlapping directory refs.
            // Each lower receives its exact manifest envelope, never a fresh 128 MiB.
            const plans = sqlBatches.map(batch => { let bytes = 0n; const expected = batch.sources.flatMap((source, index) => { const r = capture.records.get(source.sourceId); if (!r.sqlite || r.sqlite.owner !== batch.owner || r.sqlite.index !== index)
                throw Error('profile_capture_physical_mapping'); return r.sqlite.facts.physicalFiles.map(file => { reserve(file.device, file.inode, file.byteLength); bytes += BigInt(file.byteLength); return { ...file, index }; }); }); if (bytes > BigInt(LIMIT))
                throw Error('profile_capture_physical_limit'); return { batch, expected, bytes: Number(bytes) }; });
            if (reserved !== BigInt(capture.facts.physicalFileBytes))
                throw Error('profile_capture_physical_manifest');
            physicalBusy = true;
            busy = true;
            try {
                const files = [], observedHashes = new Map();
                for (const { batch, expected, bytes } of plans) {
                    current();
                    const token = await batch.owner.capturePhysicalFiles(bytes), observed = readSqliteSourcePhysicalFiles(batch.owner, token);
                    if (observed.length !== expected.length)
                        throw Error('profile_capture_physical_mapping');
                    for (let i = 0; i < observed.length; i++) {
                        const row = observed[i], { sha256, ...identity } = row;
                        if (json(identity) !== json(expected[i]))
                            throw Error('profile_capture_physical_mapping');
                        const key = json([row.device, row.inode]), old = observedHashes.get(key);
                        if (old !== undefined && old !== sha256)
                            throw Error('profile_capture_physical_changed');
                        observedHashes.set(key, sha256);
                        files.push(Object.freeze({ sourceId: batch.sources[row.index].sourceId, suffix: row.suffix, device: row.device, inode: row.inode, byteLength: row.byteLength, sha256 }));
                    }
                    current();
                }
                await check();
                current();
                const token = Object.freeze({});
                physicalObservations.set(token, { owner, capture: captureToken, files: Object.freeze(files) });
                return token;
            }
            catch (error) {
                return reject(error);
            }
            finally {
                physicalBusy = false;
                busy = false;
            }
        }, close,
    });
    owners.set(owner, { current: publicCurrent, check: owner.checkCurrent.bind(owner) });
    return owner;
}
export function readProfileSqlitePhysicalFiles(owner, token) { if (arguments.length !== 2)
    throw Error('profile_capture_physical_arguments'); const value = physicalObservations.get(token); if (!value || value.owner !== owner)
    throw Error('profile_capture_physical_brand'); captured(owner, value.capture); return value.files; }
function captured(owner, token) { const original = owners.get(owner), value = captures.get(token); if (!original || !value || value.owner !== owner)
    throw Error('profile_capture_brand'); original.current(); return value; }
export function readProfileSourceCapture(owner, token) { return captured(owner, token).facts; }
/** Original factory CHECK only. JSON and caller methods cannot supply currentness. */
export async function checkProfileSourceCapture(owner, token) {
    captured(owner, token);
    const original = owners.get(owner);
    await original.check();
    captured(owner, token);
}
function record(owner, token, sourceId) { const value = captured(owner, token).records.get(sourceId); if (!value)
    throw Error('profile_capture_source'); return value; }
export function readProfileDirectoryEntries(owner, token, sourceId) { const r = record(owner, token, sourceId); if (r.remoteDirectory)
    return r.remoteDirectory.entries; if (!r.directory)
    throw Error('profile_capture_kind'); readDirectorySourceCapture(r.directory.owner, r.directory.token); return r.directory.entries; }
export function readProfileDirectoryFile(owner, token, sourceId, entryIndex) { const r = record(owner, token, sourceId); if (r.remoteDirectory) {
    if (!Number.isSafeInteger(entryIndex) || entryIndex < 0 || entryIndex >= r.remoteDirectory.bodies.length || !r.remoteDirectory.bodies[entryIndex])
        throw Error('profile_capture_file');
    return Buffer.from(r.remoteDirectory.bodies[entryIndex]);
} if (!r.directory || !Number.isSafeInteger(entryIndex) || entryIndex < 0 || entryIndex >= r.directory.indices.length)
    throw Error('profile_capture_file'); return readDirectorySourceFile(r.directory.owner, r.directory.token, r.directory.indices[entryIndex]); }
export function readProfileDirectoryFileRange(owner, token, sourceId, entryIndex, offset, length) {
    const r = record(owner, token, sourceId);
    if (!Number.isSafeInteger(entryIndex) || entryIndex < 0 || !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length) || length < 1 || length > 256 * 1024)
        throw Error('profile_capture_range');
    if (r.remoteDirectory) {
        const body = r.remoteDirectory.bodies[entryIndex];
        if (!body || offset > body.length)
            throw Error('profile_capture_range');
        return Buffer.from(body.subarray(offset, offset + length));
    }
    if (!r.directory || entryIndex >= r.directory.indices.length)
        throw Error('profile_capture_file');
    return readDirectorySourceFileRange(r.directory.owner, r.directory.token, r.directory.indices[entryIndex], offset, length);
}
function parserLease(owner, token) { const capture = captured(owner, token); if (capture.readerActive)
    throw Error('profile_capture_reader_busy'); capture.readerActive = true; return () => { for (const record of capture.records.values())
    if (record.sqlite && hasSqliteSourceParser(record.sqlite.owner, record.sqlite.token))
        return; capture.readerActive = false; }; }
export function readProfileSqliteSchema(owner, token, sourceId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    return readSqliteSourceSchema(r.sqlite.owner, r.sqlite.token, r.sqlite.index);
}
finally {
    release();
} }
export function assertProfileSqliteIntegrity(owner, token, sourceId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    assertSqliteSourceIntegrity(r.sqlite.owner, r.sqlite.token, r.sqlite.index);
    captured(owner, token);
}
finally {
    release();
} }
export function* readProfileSqliteLosslessRows(owner, token, sourceId, queryId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    for (const row of readSqliteSourceLosslessRows(r.sqlite.owner, r.sqlite.token, r.sqlite.index, queryId)) {
        captured(owner, token);
        yield row;
    }
    captured(owner, token);
}
finally {
    release();
} }
export function* readProfileSqliteRows(owner, token, sourceId, queryId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    for (const row of readSqliteSourceRows(r.sqlite.owner, r.sqlite.token, r.sqlite.index, queryId)) {
        captured(owner, token);
        yield row;
    }
    captured(owner, token);
}
finally {
    release();
} }
export function assertProfileSessionFtsIntegrity(owner, token, sourceId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    assertSqliteSessionFtsIntegrity(r.sqlite.owner, r.sqlite.token, r.sqlite.index);
    captured(owner, token);
}
finally {
    release();
} }
export function readProfileSqliteCapture(owner, token, sourceId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); readSqliteSourceCapture(r.sqlite.owner, r.sqlite.token); return r.sqlite.facts; }
export function readProfileSqlitePage(owner, token, sourceId, pageNo) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); return readSqliteSourcePage(r.sqlite.owner, r.sqlite.token, r.sqlite.index, pageNo); }
const installedProfileImports = new WeakSet();
const installedProfileOwners = new WeakMap();
/** Production remote importer: actual installed lifetime/client/opaque handle
 * only. Plain captured bytes or a callback cannot populate the private brands. */
export async function startInstalledProfileSourceCapture(lifetime, broker, handle, signal) {
    assertInstalledRootBrokerClient(broker, lifetime);
    broker.describeProfileCapture(handle);
    if (installedProfileImports.has(handle))
        throw Error('profile_capture_remote_consumed');
    installedProfileImports.add(handle);
    const records = new Map(), bodies = [];
    let failure;
    let closing = false, consumed = false, checking = false, physicalActive = false, physicalWork, token, closePromise;
    function current() { if (failure)
        throw failure; if (closing)
        throw Error('profile_capture_closed'); signal.throwIfAborted(); assertInstalledRootBrokerClient(broker, lifetime); broker.describeProfileCapture(handle); for (const r of records.values())
        if (r.sqlite)
            readSqliteSourceCapture(r.sqlite.owner, r.sqlite.token); }
    function publicCurrent() { current(); if (physicalActive)
        throw Error('profile_capture_physical_active'); }
    async function checkBase() { current(); await broker.checkProfileCapture(handle, signal); current(); }
    const owner = Object.freeze({
        async checkCurrent() { if (physicalActive || checking)
            throw Error('profile_capture_concurrent'); checking = true; try {
            publicCurrent();
            await checkBase();
            publicCurrent();
        }
        catch (error) {
            failure = error;
            throw error;
        }
        finally {
            checking = false;
        } },
        async capture() { publicCurrent(); if (checking)
            throw Error('profile_capture_concurrent'); if (consumed || !token)
            throw Error('profile_capture_consumed'); consumed = true; await owner.checkCurrent(); return token; },
        async capturePhysicalSqliteFiles(captureToken, maximumPhysicalBytes = LIMIT) {
            publicCurrent();
            if (arguments.length < 1 || arguments.length > 2)
                throw Error('profile_capture_physical_arguments');
            const capture = captured(owner, captureToken), installed = installedProfileOwners.get(owner);
            if (!installed || installed.lifetime !== lifetime || installed.broker !== broker || installed.handle !== handle)
                throw Error('profile_capture_installed_brand');
            if (checking || physicalActive)
                throw Error('profile_capture_concurrent');
            if (capture.readerActive || [...capture.records.values()].some(r => r.sqlite && hasSqliteSourceParser(r.sqlite.owner, r.sqlite.token)))
                throw Error('profile_capture_reader_busy');
            if (!Number.isSafeInteger(maximumPhysicalBytes) || maximumPhysicalBytes < 0 || maximumPhysicalBytes > LIMIT || BigInt(capture.facts.physicalFileBytes) > BigInt(maximumPhysicalBytes))
                throw Error('profile_capture_physical_limit');
            const expected = [...capture.records.values()].filter(r => r.sqlite).flatMap(r => r.sqlite.facts.physicalFiles.map(f => ({ sourceId: r.source.sourceId, ...f })));
            physicalActive = true;
            const work = (async () => { try {
                await checkBase();
                const observed = await installed.broker.observeProfilePhysicalSqliteFiles(installed.handle, signal), files = installed.broker.readProfilePhysicalSqliteFiles(observed);
                current();
                if (files.length !== expected.length)
                    throw Error('profile_capture_physical_mapping');
                const mapped = files.map((file, index) => { const original = expected[index], { sha256, ...identity } = file; if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || json(identity) !== json(original))
                    throw Error('profile_capture_physical_mapping'); return Object.freeze({ ...original, sha256 }); });
                await checkBase();
                current();
                const result = Object.freeze({});
                physicalObservations.set(result, { owner, capture: captureToken, files: Object.freeze(mapped) });
                return result;
            }
            catch (error) {
                failure = error;
                throw error;
            } })();
            physicalWork = work;
            try {
                return await work;
            }
            finally {
                physicalActive = false;
                if (physicalWork === work)
                    physicalWork = undefined;
            }
        },
        close() { if (closePromise)
            return closePromise; closing = true; return closePromise = (async () => { if (physicalWork)
            await Promise.allSettled([physicalWork]); const results = await Promise.allSettled([...records.values()].flatMap(r => r.sqlite ? [r.sqlite.owner.close()] : [])); for (const bytes of bodies)
            bytes.fill(0); bodies.length = 0; let error; try {
            if (!broker.isProfileCaptureReleased(handle))
                await broker.releaseProfileCapture(handle);
        }
        catch (reason) {
            error = reason;
        } const errors = results.filter((r) => r.status === 'rejected').map(r => r.reason); if (error)
            errors.push(error); if (errors.length)
            throw new AggregateError(errors, 'profile_capture_remote_close_unknown'); })(); }
    });
    try {
        current();
        const manifest = await broker.loadProfileCaptureManifest(handle, signal);
        for (const fact of manifest.facts.sources) {
            current();
            const source = fact.source;
            if (source.kind === 'sqlite-db') {
                const captured = await captureInstalledSqliteSource(lifetime, broker, handle, source.sourceId, signal);
                records.set(source.sourceId, { source, snapshotHash: fact.snapshotHash, sqlite: { owner: captured.owner, token: captured.token, index: 0, facts: manifest.databases.find(row => row.sourceId === source.sourceId).capture } });
            }
            else {
                const entries = manifest.directories.find(row => row.sourceId === source.sourceId).entries, files = [];
                for (let index = 0; index < entries.length; index++) {
                    const entry = entries[index];
                    if (entry.kind !== 'file') {
                        files.push(undefined);
                        continue;
                    }
                    const bytes = Buffer.alloc(entry.byteLength);
                    bodies.push(bytes);
                    for (let offset = 0; offset < bytes.length; offset += 256 * 1024) {
                        const length = Math.min(256 * 1024, bytes.length - offset), part = await broker.readProfileFile(handle, source.sourceId, index, offset, length, signal);
                        try {
                            current();
                            if (part.length !== length)
                                throw Error('profile_capture_remote_file');
                            part.copy(bytes, offset);
                        }
                        finally {
                            part.fill(0);
                        }
                    }
                    if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256)
                        throw Error('profile_capture_remote_hash');
                    files.push(bytes);
                }
                records.set(source.sourceId, { source, snapshotHash: fact.snapshotHash, remoteDirectory: { entries, bodies: Object.freeze(files) } });
            }
        }
        await owner.checkCurrent();
        token = Object.freeze({});
        owners.set(owner, { current: publicCurrent, check: owner.checkCurrent.bind(owner) });
        captures.set(token, { owner, facts: manifest.facts, records });
        installedProfileOwners.set(owner, { lifetime, broker, handle });
        return owner;
    }
    catch (error) {
        try {
            await owner.close();
        }
        catch (closeError) {
            throw new AggregateError([error, closeError], 'profile_capture_remote_unknown');
        }
        throw error;
    }
}
export function readProfileCaptureMetadataBytes(owner, token) { const value = captured(owner, token); if (value.metadataBytes === undefined)
    throw Error('profile_capture_metadata_local'); return value.metadataBytes; }
const profileSqliteReaders = new WeakMap();
function profileSqliteReader(reader) { const found = profileSqliteReaders.get(reader); if (!found)
    throw Error('profile_capture_reader_brand'); if (found.closed)
    throw Error('profile_capture_reader_closed'); captured(found.owner, found.token); return found; }
export function openProfileSqliteReader(owner, token, sourceId) { const r = record(owner, token, sourceId); if (!r.sqlite)
    throw Error('profile_capture_kind'); const release = parserLease(owner, token); try {
    const inner = openSqliteSourceReader(r.sqlite.owner, r.sqlite.token, r.sqlite.index), reader = Object.freeze({});
    profileSqliteReaders.set(reader, { owner, token, inner, release, closed: false });
    return reader;
}
catch (error) {
    release();
    throw error;
} }
export function closeProfileSqliteReader(reader) { const found = profileSqliteReaders.get(reader); if (!found)
    throw Error('profile_capture_reader_brand'); if (found.closed) {
    if (found.failure)
        throw found.failure;
    return;
} found.closed = true; try {
    closeSqliteSourceReader(found.inner);
    found.release();
}
catch (error) {
    found.failure = error;
    throw error;
} }
export function readProfileSqliteReaderUserVersion(reader) { const found = profileSqliteReader(reader), version = readSqliteSourceReaderUserVersion(found.inner); profileSqliteReader(reader); return version; }
export function readProfileSqliteReaderSchema(reader) { const found = profileSqliteReader(reader), schema = readSqliteSourceReaderSchema(found.inner); profileSqliteReader(reader); return schema; }
export function* iterateProfileSqliteReaderRows(reader, queryId) { const found = profileSqliteReader(reader); for (const row of iterateSqliteSourceReaderRows(found.inner, queryId)) {
    profileSqliteReader(reader);
    yield row;
    profileSqliteReader(reader);
} profileSqliteReader(reader); }
export function* iterateProfileSqliteReaderRelation(reader, relationId, boundKeys) { const found = profileSqliteReader(reader); for (const row of iterateSqliteSourceReaderRelation(found.inner, relationId, boundKeys)) {
    profileSqliteReader(reader);
    yield row;
    profileSqliteReader(reader);
} profileSqliteReader(reader); }
/** Installed provenance facts only. This is never a capacity, write, drain,
 * migration or retirement approval. A synchronous read cannot replace the
 * actual async broker check before and after physical operations. */
export function readInstalledProfileSourceCapture(lifetime, owner, token) {
    if (arguments.length !== 3)
        throw Error('profile_capture_installed_arguments');
    const original = installedProfileOwners.get(owner), value = captures.get(token);
    if (!original || original.lifetime !== lifetime || !value || value.owner !== owner)
        throw Error('profile_capture_installed_brand');
    const facts = captured(owner, token).facts;
    assertInstalledRootBrokerClient(original.broker, lifetime);
    const description = original.broker.describeProfileCapture(original.handle);
    return Object.freeze({ ...description, facts });
}
/** Checks the original handle and deadline, without recapture or renewal. */
export async function checkInstalledProfileSourceCapture(lifetime, owner, token) {
    if (arguments.length !== 3)
        throw Error('profile_capture_installed_arguments');
    readInstalledProfileSourceCapture(lifetime, owner, token);
    await checkProfileSourceCapture(owner, token);
    readInstalledProfileSourceCapture(lifetime, owner, token);
}
