import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const policies = new Set();
function packagedResources() {
    const resources = process.resourcesPath;
    if (!resources)
        return undefined;
    if (process.versions.electron) {
        const electron = require('electron');
        return electron.app?.isPackaged === true ? resources : undefined;
    }
    // A descendant must be running the actual fixed physical runtime closure
    // with the fixed preloader, not just possess an inherited path variable.
    const own = fileURLToPath(import.meta.url);
    const expected = join(resources, 'node-child', 'app', 'dist', 'main', 'src', 'runtime', 'node-child-runtime.js');
    const bootstrap = pathToFileURL(join(resources, 'node-child', 'bootstrap.mjs')).href;
    return resolve(own) === resolve(expected) && process.execArgv.some((arg, index) => arg === '--import' && process.execArgv[index + 1] === bootstrap) ? resources : undefined;
}
function policy(resources) {
    const app = process.versions.electron ? 'app.asar' : join('node-child', 'app');
    const loaded = require(join(resources, app, 'dist', 'main', 'desktop', 'electron', 'node-child-package.cjs'));
    policies.add(loaded);
    return loaded;
}
/** Launch configuration only. Original parent/IPC/source qualification is separate. */
export function resolveNodeChildRuntime(env = process.env, developmentOverride = false) {
    const resources = packagedResources();
    if (resources)
        return policy(resources).resolveNodeChildPackage(resources, env);
    const copy = Object.fromEntries(Object.entries(env).filter((item) => typeof item[1] === 'string'));
    const explicit = developmentOverride ? env.XIAOK_NODE_CMD?.trim() : undefined;
    return { command: explicit || process.execPath, argsPrefix: [], env: { ...copy, ...(!explicit && process.versions.electron ? { ELECTRON_RUN_AS_NODE: '1' } : {}) } };
}
export function nodeChildPath(entry) {
    const resources = packagedResources();
    return resources ? policy(resources).mapNodeChildPath(resources, entry) : entry;
}
export function nodeChildArgs(runtime, args) { return [...runtime.argsPrefix, ...args.map(nodeChildPath)]; }
/** A failed close stays unknown; shutdown must not certify that inventory closed. */
export function assertNodeChildRuntimeFilesKnown() { for (const loaded of policies)
    loaded.assertRuntimeFileReadsKnown(); }
