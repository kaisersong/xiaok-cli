import { types } from 'node:util';
import { spawn } from 'node:child_process';
import { Writable } from 'node:stream';
import { createHash } from 'node:crypto';
import { createRoomTurnCustody } from './original-sdk-custody.js';
import { decodeOriginalRootNmpLedger } from './original-root-nmp-ledger.js';
const write = Writable.prototype.write, end = Writable.prototype.end;
const attempts = new WeakMap(), retained = new Set(), LIMIT = 64 * 1024 ** 2;
export function prepareRootNmpCustodyAttempt() { if (arguments.length)
    throw Error('ROOT_NMP_CUSTODY_ARGUMENTS'); const token = Object.freeze({}), row = { entered: false }; attempts.set(token, row); return token; }
function attempt(token) { const row = attempts.get(token); if (!row)
    throw Error('ROOT_NMP_CUSTODY_ATTEMPT_REQUIRED'); return row; }
export async function closeRootNmpCustodyAttempt(token) { const row = attempt(token); if (row.close)
    await row.close(); }
export function readRootNmpCustodyAttemptFate(token) { const row = attempt(token); return Object.freeze({ assertPhysicalKnown() { if (row.entered) {
        if (!row.assert)
            throw Error('ROOT_NMP_CUSTODY_UNKNOWN');
        row.assert();
    } }, async waitPhysicalKnown() { if (row.entered) {
        if (!row.wait)
            throw Error('ROOT_NMP_CUSTODY_UNKNOWN');
        await row.wait();
    } } }); }
function fields(value, names) { if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join(',') !== [...names].sort().join(','))
    throw Error('ROOT_NMP_CUSTODY_FRAME'); }
/** The root broker alone supplies its deployment-bound helper. The child drops
 * to the reviewed UID and Native itself chooses the fixed existing namespace. */
export async function startRootNmpCustodyProcess(token, input) {
    const birth = attempt(token);
    if (birth.entered)
        throw Error('ROOT_NMP_CUSTODY_ATTEMPT_CONSUMED');
    const { signal, uid } = input;
    if (!Number.isSafeInteger(uid) || uid < 1 || !Number.isSafeInteger(input.maximumBytes) || input.maximumBytes < 1 || input.maximumBytes > 128 * 1024 ** 2)
        throw Error('ROOT_NMP_CUSTODY_ARGUMENTS');
    signal.throwIfAborted();
    const stock = createRoomTurnCustody(), negative = createRoomTurnCustody(), raws = [], ioFrames = [], ending = createRoomTurnCustody(), row = { stock, negative, raws, ioFrames, ending };
    birth.owned = row;
    retained.add(birth);
    let physicalClosed = false;
    let attached = false;
    let child, stopping = false, exited = false, exitCode = null, knownRefusal = false, closedAck = false, first, unknown = false, closing, busy = false, buffer = Buffer.alloc(0), stderrBytes = 0;
    let pending, initial, initialPresent = false;
    let resolveExit;
    const exit = new Promise(yes => resolveExit = yes);
    function remember(raw) { first ??= { raw }; raws.push(raw); negative.inventory(raw); }
    function poison(raw) { unknown = true; remember(raw); if (pending) {
        clearTimeout(pending.timer);
        pending.no(raw);
        pending = undefined;
    } }
    async function consumeStdin() { if (this !== child?.stdin)
        throw Error('ROOT_NMP_CUSTODY_MEMBER'); await exit; }
    async function consumeChild() { if (this !== child)
        throw Error('ROOT_NMP_CUSTODY_MEMBER'); await exit; }
    row.close = close;
    birth.close = close;
    birth.assert = () => { if (!physicalClosed || unknown)
        throw Error('ROOT_NMP_CUSTODY_UNKNOWN'); for (const s of [stock, negative, ending, ...ioFrames])
        s.assertPhysicalKnown(); };
    birth.wait = async () => { for (const s of [stock, negative, ending, ...ioFrames])
        await s.waitPhysicalKnown(); birth.assert(); };
    function attach(value) {
        if (attached) {
            if (child !== value)
                throw Error('ROOT_NMP_CUSTODY_MEMBER');
            return;
        }
        attached = true;
        child = value;
        row.child = value;
        value.on('error', poison);
        value.stdin.on('error', poison);
        value.stderr.on('data', (bytes) => { stderrBytes += bytes.length; if (stderrBytes > 4096)
            poison(Error('ROOT_NMP_CUSTODY_STDERR_LIMIT')); });
        value.stdout.on('data', onData);
        value.on('close', (code) => { exited = true; exitCode = code; if (pending) {
            const p = pending;
            pending = undefined;
            clearTimeout(p.timer);
            p.no(Error('ROOT_NMP_CUSTODY_EXITED'));
        } resolveExit(); });
    }
    try {
        birth.entered = true;
        child = await stock.sdk(spawn, undefined, [input.executable, [String(uid)], { cwd: '/', env: { PATH: '/usr/bin:/bin', LC_ALL: 'C' }, stdio: 'pipe' }], { accept(raw) { if (!raw || typeof raw !== 'object' || types.isProxy(raw))
                return false; attach(raw); return true; }, consumer: consumeChild });
    }
    catch (raw) {
        poison(raw);
        if (child)
            try {
                await close();
            }
            catch (error) {
                remember(error);
            }
        throw raw;
    }
    function onData(chunk) {
        if (buffer.length + chunk.length > 1024 ** 2) {
            poison(Error('ROOT_NMP_CUSTODY_FRAME_LIMIT'));
            return;
        }
        buffer = Buffer.concat([buffer, chunk]);
        for (;;) {
            const end = buffer.indexOf(10);
            if (end < 0)
                return;
            let value;
            try {
                value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, end)));
            }
            catch (raw) {
                poison(raw);
                return;
            }
            buffer = buffer.subarray(end + 1);
            if (pending) {
                const p = pending;
                pending = undefined;
                clearTimeout(p.timer);
                p.yes(value);
            }
            else if (!initialPresent) {
                initial = value;
                initialPresent = true;
            }
            else
                poison(Error('ROOT_NMP_CUSTODY_UNSOLICITED'));
        }
    }
    async function receive(command, negativeCommand = false) {
        if (!negativeCommand && (first || closing || stopping))
            throw first ? first.raw : Error('ROOT_NMP_CUSTODY_CLOSING');
        if (!child)
            throw first ? first.raw : Error('ROOT_NMP_CUSTODY_CONSTRUCTOR_UNKNOWN');
        if (exited)
            throw Error('ROOT_NMP_CUSTODY_EXITED');
        if (pending)
            throw Error('ROOT_NMP_CUSTODY_CONCURRENT');
        if (!command && initialPresent) {
            const value = initial;
            initial = undefined;
            return value;
        }
        const answer = new Promise((yes, no) => { const timer = setTimeout(() => { poison(Error('ROOT_NMP_CUSTODY_TIMEOUT')); }, 10000); pending = { yes, no, timer }; });
        if (command) {
            const io = createRoomTurnCustody();
            ioFrames.push(io);
            const raw = await io.sdk(write, child.stdin, [command + '\n']);
            if (typeof raw !== 'boolean')
                poison(Error('ROOT_NMP_CUSTODY_WRITE_RESULT'));
        }
        return answer;
    }
    async function close() {
        if (closing)
            return closing;
        let yes, no;
        closing = new Promise((resolve, reject) => { yes = resolve; no = reject; });
        const operation = (async () => {
            if (!child) {
                unknown = true;
                throw first ? first.raw : Error('ROOT_NMP_CUSTODY_CONSTRUCTOR_UNKNOWN');
            }
            if (!exited && !knownRefusal)
                try {
                    const response = await receive('CLOSE', true);
                    fields(response, ['state']);
                    if (response.state !== 'closed')
                        throw Error('ROOT_NMP_CUSTODY_CLOSE_UNCONFIRMED');
                    closedAck = true;
                }
                catch (raw) {
                    poison(raw);
                }
            // A watchdog can bound cleanup, never make missing Native CLOSE known.
            let timer, endedStdin = false;
            try {
                if (!exited) {
                    timer = setTimeout(() => { unknown = true; try {
                        child.kill('SIGKILL');
                    }
                    catch (raw) {
                        remember(raw);
                    } }, 1000);
                    endedStdin = true;
                    await ending.sdk(end, child.stdin, [], { accept(raw) { return raw === child.stdin; }, consumer: consumeStdin });
                }
                await stock.consumeResource(consumeChild, child, []);
                if (endedStdin)
                    await ending.consumeResource(consumeStdin, child.stdin, []);
            }
            catch (raw) {
                poison(raw);
            }
            finally {
                if (timer)
                    clearTimeout(timer);
            }
            if (buffer.length || !closedAck || exitCode !== (knownRefusal ? 78 : 0))
                poison(Error('ROOT_NMP_CUSTODY_CLOSE_UNCONFIRMED'));
            for (const s of [stock, negative, ending, ...ioFrames])
                try {
                    await s.waitPhysicalKnown();
                    s.assertPhysicalKnown();
                }
                catch (raw) {
                    poison(raw);
                }
            if (unknown)
                throw first ? first.raw : Error('ROOT_NMP_CUSTODY_UNKNOWN');
            physicalClosed = true;
            retained.delete(birth);
            if (first)
                throw first.raw;
        })();
        void operation.then(yes, no);
        return closing;
    }
    const abort = () => { stopping = true; negative.inventory(signal.reason); void close().catch(() => { }); };
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted)
        abort();
    try {
        const raw = await receive();
        if (raw?.state === 'refused') {
            fields(raw, ['state', 'reasonCode']);
            if (!['ROOT_LEDGER_ISSUER_BUSY', 'ROOT_LEDGER_SOURCE_MISSING', 'ROOT_LEDGER_RECOVERY_REQUIRED', 'ROOT_LEDGER_LIMIT'].includes(raw.reasonCode))
                throw Error('ROOT_NMP_CUSTODY_REFUSAL');
            knownRefusal = true;
            closedAck = true;
            const error = Error(raw.reasonCode);
            remember(error);
            throw error;
        }
        fields(raw, ['state', 'databaseBytes', 'pid', 'uid', 'directoryPath', 'byteCount', 'sha256', 'ledgerSha256', 'facts']);
        if (typeof raw.databaseBytes !== 'string' || !/^(0|[1-9][0-9]{0,19})$/.test(raw.databaseBytes) || BigInt(raw.databaseBytes) > BigInt(input.maximumBytes) || raw.state !== 'held' || raw.pid !== child.pid || raw.uid !== uid || typeof raw.directoryPath !== 'string' || !Number.isSafeInteger(raw.byteCount) || raw.byteCount < 1 || raw.byteCount > LIMIT || raw.byteCount > input.maximumBytes || !(/^[a-f0-9]{64}$/).test(raw.sha256) || !(/^[a-f0-9]{64}$/).test(raw.ledgerSha256))
            throw Error('ROOT_NMP_CUSTODY_HEADER');
        const header = raw;
        const owner = Object.freeze({ header, pid: child.pid, async checkCurrent() { if (busy)
                throw Error('ROOT_NMP_CUSTODY_CONCURRENT'); signal.throwIfAborted(); const value = await receive('CHECK'); fields(value, ['state']); if (value.state !== 'current')
                throw Error('ROOT_NMP_CUSTODY_CURRENT'); }, async read() {
                if (busy)
                    throw Error('ROOT_NMP_CUSTODY_CONCURRENT');
                busy = true;
                const bytes = Buffer.alloc(header.byteCount);
                try {
                    for (let offset = 0; offset < bytes.length;) {
                        signal.throwIfAborted();
                        const length = Math.min(256 * 1024, bytes.length - offset), value = await receive('PAGE ' + offset + ' ' + length);
                        fields(value, ['offset', 'bytes']);
                        if (value.offset !== offset || typeof value.bytes !== 'string')
                            throw Error('ROOT_NMP_CUSTODY_PAGE');
                        const page = Buffer.from(value.bytes, 'base64');
                        if (page.length !== length || page.toString('base64') !== value.bytes)
                            throw Error('ROOT_NMP_CUSTODY_PAGE');
                        page.copy(bytes, offset);
                        offset += length;
                    }
                    if (createHash('sha256').update(bytes).digest('hex') !== header.sha256)
                        throw Error('ROOT_NMP_CUSTODY_HASH');
                    const capture = JSON.parse(bytes.toString('utf8'));
                    decodeOriginalRootNmpLedger(capture);
                    return capture;
                }
                catch (raw) {
                    bytes.fill(0);
                    poison(raw);
                    throw raw;
                }
                finally {
                    bytes.fill(0);
                    busy = false;
                }
            }, async close() { try {
                await close();
            }
            finally {
                signal.removeEventListener('abort', abort);
            } } });
        return owner;
    }
    catch (raw) {
        remember(raw);
        try {
            await close();
        }
        catch (error) {
            remember(error);
            try {
                birth.assert();
            }
            catch {
                throw new AggregateError([raw, error], 'ROOT_NMP_CUSTODY_SETUP_UNKNOWN', { cause: raw });
            }
        }
        throw raw;
    }
}
