import { types } from 'node:util';
import { loadOriginalMainResourceAuthority } from './original-main-native-loader.js';
const descriptor = Object.getOwnPropertyDescriptor, own = Object.hasOwn;
const apply = Reflect.apply, freeze = Object.freeze, isProxy = types.isProxy;
const NativeError = Error;
let binding;
function denied() { return new NativeError('ROOT_RESOURCE_ORIGINAL_SDK_BRIDGE_REQUIRED'); }
function method(object, name) {
    if (!object || typeof object !== 'object' || isProxy(object))
        throw denied();
    const row = descriptor(object, name);
    if (!row || !own(row, 'value') || typeof row.value !== 'function' || isProxy(row.value))
        throw denied();
    return row.value;
}
function ownershipLocal(row) { if (binding !== row)
    throw denied(); }
function local(row) { ownershipLocal(row); if (row.retired)
    throw denied(); }
function current(row) {
    local(row);
    try {
        const raw = apply(row.verify, row.api, [row.key, row.port]);
        if (raw !== undefined)
            throw raw;
    }
    catch (error) {
        row.retired = true;
        throw error;
    }
    local(row);
}
/** The Native key pins this exact port and original Main session. It is never
 * returned in a public port, DTO, or caller-supplied verifier registration. */
export function installOriginalMainSdkBridge(key, port) {
    const api = loadOriginalMainResourceAuthority();
    const info = apply(method(api, 'buildInfo'), api, []);
    if (!info || typeof info !== 'object' || isProxy(info) || descriptor(info, 'physicalAbi')?.value !== 'original_main_physical_v2_nofork_leaf')
        throw denied();
    const verify = method(api, 'assertOriginalModelSdkBridge');
    // This original Native function checks key membership before port attrs.
    const raw = apply(verify, api, [key, port]);
    if (raw !== undefined)
        throw raw;
    if (binding) {
        if (binding.key !== key || binding.port !== port)
            throw denied();
        current(binding);
        return;
    }
    const names = ['acquireModel', 'consumeModel', 'assertModelCurrent', 'assertModelLocal',
        'settleModel', 'cancelModel', 'acquireProcess', 'consumeProcess', 'settleProcess', 'cancelProcess', 'assertProcessCurrent', 'assertProcessLocal', 'readProcessSourceRequest', 'prepareReadonlyLeaf', 'waitReadonlyLeafReady', 'bindReadonlyLeaf', 'goReadonlyLeaf', 'cancelReadonlyLeaf', 'waitReadonlyLeafClosed'];
    const methods = [];
    for (let i = 0; i < names.length; i++)
        methods[i] = method(port, names[i]);
    const row = { key, port, api: api, verify, bridge: undefined, retired: false };
    function call(index, args) {
        // The final Source-local gate must remain entirely local. The fixed
        // original method checks the owner and permit's local state itself.
        // Retirement denies effects, never the attempt to return an already
        // owned resource. Exact captured Owner methods still validate their
        // private permit, original physical fate and one-time negative phase.
        if (index === 4 || index === 5 || index === 8 || index === 9 || index === 12 || index === 14 || index === 17 || index === 18)
            ownershipLocal(row);
        else if (index === 3 || index === 11)
            local(row);
        else
            current(row);
        return apply(methods[index], row.port, args);
    }
    row.bridge = freeze({ __proto__: null,
        acquireModel: (context, id, hash) => call(0, [context, id, hash]),
        consumeModel: (permit) => { call(1, [permit]); },
        assertModelCurrent: (permit) => { call(2, [permit]); },
        assertModelLocal: (permit) => { call(3, [permit]); },
        settleModel: (permit, receipt) => call(4, [permit, receipt]),
        cancelModel: (permit) => call(5, [permit]),
        acquireProcess: (context, id, hash) => call(6, [context, id, hash]),
        consumeProcess: (permit) => { call(7, [permit]); },
        settleProcess: (permit, receipt) => call(8, [permit, receipt]),
        cancelProcess: (permit) => call(9, [permit]),
        assertProcessCurrent: (permit) => { call(10, [permit]); },
        assertProcessLocal: (permit) => { call(11, [permit]); },
        readProcessSourceRequest: (ticket) => call(12, [ticket]),
        prepareReadonlyLeaf: (permit, spec) => call(13, [permit, spec]),
        waitReadonlyLeafReady: (permit) => call(14, [permit]),
        bindReadonlyLeaf: (permit, ready) => call(15, [permit, ready]),
        goReadonlyLeaf: (permit) => call(16, [permit]),
        cancelReadonlyLeaf: (permit) => call(17, [permit]),
        waitReadonlyLeafClosed: (permit) => call(18, [permit]),
    });
    binding = row;
    current(row);
}
/** Null means no genuine Main installation has occurred. An installed bridge
 * that loses its identity remains closed, including after attempted recovery. */
export function readOptionalOriginalMainSdkBridge() {
    if (!binding)
        return null;
    current(binding);
    return binding.bridge;
}
/** Pure installation fact for choosing the existing ordinary ABI. Retirement
 * stays installed: loss of identity must never revive the ordinary path. */
export function hasOriginalMainSdkBridgeInstallation() { return binding !== undefined; }
/** Passive membership lookup must precede any role SDK or candidate property.
 * Reading historical identity cannot revive retired positive M/P methods. */
export function readOptionalOriginalMainProcessSourceRequest(ticket) {
    if (!binding)
        return null;
    return binding.bridge.readProcessSourceRequest(ticket);
}
