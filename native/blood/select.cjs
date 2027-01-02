// npm runs preinstall before creating Windows command shims. Never fetch code here.
'use strict';
const fs = require('node:fs');
const {join} = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function select(dir, key, version) {
  if (!['darwin-arm64','win32-x64','win32-arm64'].includes(key)) return;
  if (!fs.lstatSync(dir).isDirectory()) throw Error('Unexpected CLI directory');
  const read = file => {
    const path = join(dir,file);
    if (!fs.lstatSync(path).isFile()) throw Error('Unexpected CLI file');
    return fs.readFileSync(path);
  };
  const manifest = JSON.parse(read('artifacts.json'));
  const item = manifest.artifacts[key];
  if (!item || manifest.version !== version) throw Error('CLI version mismatch');
  const before = digest(read('entry.exe'));
  if (before === item.sha256) return;
  if (before !== manifest.compatSHA256) throw Error('Unexpected CLI entry');
  const program = gunzipSync(read(key+'.gz'), {maxOutputLength: 16*1024*1024});
  if (program.length !== item.size || digest(program) !== item.sha256) throw Error('Native CLI integrity mismatch');
  const pending = join(dir,'.select-'+randomUUID());
  const fd = fs.openSync(pending,'wx',0o755);
  try {
    try { fs.writeFileSync(fd,program); } finally { fs.closeSync(fd); }
    if (digest(read('entry.exe')) !== before) throw Error('CLI entry changed during install');
    fs.renameSync(pending,join(dir,'entry.exe'));
  } finally {
    fs.rmSync(pending,{force:true});
  }
}

module.exports = {select};
if (require.main === module) {
  const pkg = require('../package.json');
  if (pkg.name !== 'xiaokcode') throw Error('Unexpected CLI package');
  select(__dirname,process.platform+'-'+process.arch,pkg.version);
}
