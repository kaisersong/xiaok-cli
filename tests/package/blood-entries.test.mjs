import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync, rmSync, symlinkSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const load = createRequire(import.meta.url);
const root = resolve('native/blood/payload');
const version = load('../../package.json').version;
const artifact = load('../../native/blood/payload/artifacts.json');
const stub = resolve('native/blood/compat.cjs');
const sha = b => createHash('sha256').update(b).digest('hex');
function fixture(t, key = 'darwin-arm64') {
  const dir = mkdtempSync(join(tmpdir(), 'xiaok-native-check-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  for (const file of ['artifacts.json',key+'.gz']) copyFileSync(join(root, file), join(dir, file));
  copyFileSync(stub, join(dir,'entry.exe'));
  return dir;
}
function install(dir,key,requested=version) {
  return load('../../native/blood/select.cjs').select(dir,key,requested);
}
test('native CLI binaries are bound to release version and architecture', t => {
  assert.equal(version, artifact.version);
  for (const [key, machine] of [['darwin-arm64',null],['win32-x64',0x8664],['win32-arm64',0xaa64]]) {
    const dir=fixture(t,key);
    install(dir,key);
    const app=join(dir,'entry.exe'),bytes=readFileSync(app);
    assert.equal(sha(bytes),artifact.artifacts[key].sha256);
    assert.deepEqual(bytes,gunzipSync(readFileSync(join(dir,key+'.gz'))));
    if (machine===null) {
      assert.equal(bytes.readUInt32LE(0),0xfeedfacf);
      assert.equal(bytes.readUInt32LE(4),0x0100000c);
    } else {
      const off=bytes.readUInt32LE(0x3c);
      assert.equal(bytes.toString('ascii',0,2),'MZ');
      assert.equal(bytes.readUInt32LE(off),0x4550);
      assert.equal(bytes.readUInt16LE(off+4),machine);
    }
    if(key===process.platform+'-'+process.arch) {
      assert.equal(execFileSync(app,['--version'],{cwd:dir,encoding:'utf8',env:{PATH:'',HOME:dir,SystemRoot:process.env.SystemRoot}}).trim(),version);
    }
    install(dir,key);
    assert.equal(sha(readFileSync(app)),artifact.artifacts[key].sha256);
  }
});
test('unavailable targets retain compatibility, tampering must fail closed',t=>{
  const dir=fixture(t),app=join(dir,'entry.exe'),key='darwin-arm64';
  const original=readFileSync(app);
  install(dir,'linux-x64');
  assert.deepEqual(readFileSync(app),original);
  assert.throws(()=>install(dir,key,'0.0.0'));
  writeFileSync(join(dir,key+'.gz'),Buffer.from('truncated'));
  assert.throws(()=>install(dir,key));
  assert.deepEqual(readFileSync(app),original);
  copyFileSync(join(root,'win32-x64.gz'),join(dir,key+'.gz'));
  assert.throws(()=>install(dir,key));
  assert.deepEqual(readFileSync(app),original);
  copyFileSync(join(root,key+'.gz'),join(dir,key+'.gz'));
  writeFileSync(app,'changed');
  assert.throws(()=>install(dir,key));
  assert.equal(readFileSync(app,'utf8'),'changed');
  if(process.platform!=='win32') {
    rmSync(app);
    const neighbor=join(dir,'neighbor');
    writeFileSync(neighbor,original);
    symlinkSync(neighbor,app);
    assert.throws(()=>install(dir,key));
    assert.deepEqual(readFileSync(neighbor),original);
  }
  assert.equal(readdirSync(dir).filter(f=>f.startsWith('.select-')).length,0);
});
