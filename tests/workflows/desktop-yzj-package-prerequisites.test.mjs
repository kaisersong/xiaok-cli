import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../../.github/workflows/'+name,import.meta.url),'utf8');
const workflow=read('desktop-cross-platform.yml');
const release=read('desktop-release.yml');
function job(id,source=workflow){
 const lines=source.split(/\r?\n/),start=lines.findIndex(line=>line==='  '+id+':');assert.notEqual(start,-1,'missing job '+id);
 let end=start+1;while(end<lines.length&&!/^  [a-zA-Z0-9_-]+:/.test(lines[end]))end++;
 return lines.slice(start,end).join('\n');
}
function assertDoesNotPrepareBundledYzj(body){
 assert.equal(body.includes('node scripts/prepare-packaged-yzj-cli.cjs'),false,'packaging must not download or prepare a bundled yzj-cli binary');
 assert.equal(body.includes('prepare-packaged-yzj-cli.test.mjs'),false,'packaging must not run the bundled yzj-cli prepare lifecycle test');
 assert.equal(body.includes('www.yunzhijia.com'),false,'packaging must not download yzj-cli from yunzhijia.com');
}
test('path tests keep the exact declared CLI minimum Node',()=>{
 assert.match(job('cross-platform-tests'),/node-version: ['"]22\.24\.0['"]/);
});
test('packaging uses a fixed supported build toolchain without lowering the KSwarm floor',()=>{
 assert.match(job('windows-kimi-packaged-smoke'),/node-version: ['"]24\.24\.0['"]/);
});
test('packaged smoke does not require a build-time bundled Yunzhijia binary',()=>{
 const body=job('windows-kimi-packaged-smoke');
 assert.match(body,/npm ci --ignore-scripts/);
 assert.match(body,/name: Build desktop/);
 assert.match(body,/name: Package Windows Kimi smoke app/);
 assertDoesNotPrepareBundledYzj(body);
});
test('release macOS build does not require a build-time bundled Yunzhijia binary',()=>{
 const body=job('build-mac',release);
 assert.match(body,/name: Build desktop/);
 assert.match(body,/name: Package signed macOS app/);
 assertDoesNotPrepareBundledYzj(body);
});
test('release Windows build does not require a build-time bundled Yunzhijia binary',()=>{
 const body=job('build-windows',release);
 assert.match(body,/name: Build desktop/);
 assert.match(body,/name: Package Windows installer/);
 assertDoesNotPrepareBundledYzj(body);
});
