// Run against emitted Desktop code with a synthetic native module. No OS credentials.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs';

test('macOS Desktop worker: consent, legacy migration, concurrent reads, cold unlock and denial',
  {skip:process.platform!=='darwin'},()=>{
  const dir=realpathSync(mkdtempSync(join(tmpdir(),'xiaok-mac-session-')));
  try{
    for(const name of ['utils','shared','credentials'])mkdirSync(join(dir,name),{mode:0o700});
    writeFileSync(join(dir,'package.json'),'{"type":"module"}');
    for(const name of ['credential-worker','mac-credential-session','protected-json-async','protected-json','credential-store','system-credentials','mac-keychain-vault','fixed-keyring-native','../shared/credential-fields']){
      const file=join('utils',name+'.js');
      copyFileSync(join('desktop/dist/main/src',file),join(dir,file));
    }
    const core=join(dir,'node_modules/@napi-rs/keyring'),binding=core+'-darwin-'+process.arch;
    for(const path of [core,binding]){
      mkdirSync(path,{recursive:true});
      writeFileSync(join(path,'package.json'),'{"version":"2.1.2","main":"fixture.cjs"}');
    }
    writeFileSync(join(binding,'fixture.cjs'),`
      const fs=require('node:fs');
      exports.Entry=class {
        constructor(service,id){this.key=service.endsWith('.v2')?'master':id;}
        getPassword(){
          fs.appendFileSync('calls',this.key+'\\n');
          if(process.env.DENY==='1')throw Error('locked');
          return fs.readFileSync(this.key,'utf8');
        }
        setPassword(v){fs.writeFileSync(this.key,v);}
      }`);
    writeFileSync(join(dir,'credentials/store.json'),JSON.stringify({version:1,backend:'keychain',entries:{}}));
    for(let i=0;i<3;i++){
      const file=join(dir,i+'.json'),entries=[];
      for(let j=0;j<6;j++){
        const id=randomUUID(),path=['providers','p'+j,'apiKey'];
        entries.push({path,ref:'xiaok-secret:v1:'+id});
        writeFileSync(join(dir,id),JSON.stringify({path,owner:createHash('sha256').update(file).digest('hex'),value:'fixture-secret'}));
      }
      writeFileSync(file,JSON.stringify({$xiaokCredentials:{version:1,entries},providers:Object.fromEntries(entries.map(e=>[e.path[1],{}]))}));
    }
    writeFileSync(join(dir,'run.mjs'),`
      import {registerCredentialMigrationPrompt,retryCredentialUnlock} from './utils/mac-credential-session.js';
      import {readProtectedJson} from './utils/protected-json-async.js';
      Object.defineProperty(process,'type',{value:'browser'});
      let prompts=0;
      registerCredentialMigrationPrompt(async()=>{prompts++;return process.env.OK==='1'});
      const result=await Promise.allSettled([0,1,2].map(i=>readProtectedJson(process.cwd()+'/'+i+'.json')));
      if(process.env.DENY==='1'){
        process.env.DENY='0';
        await retryCredentialUnlock();
        const value=await readProtectedJson(process.cwd()+'/0.json');
        if(value.providers.p5.apiKey!=='fixture-secret')throw Error('retry failed');
      }
      console.log(JSON.stringify({prompts,success:result.filter(r=>r.value?.providers.p5.apiKey==='fixture-secret').length}));
    `);
    function run(ok,deny=false){
      writeFileSync(join(dir,'calls'),'');
      const child=spawnSync(process.execPath,['run.mjs'],{cwd:dir,encoding:'utf8',timeout:15000,
        env:{HOME:dir,XIAOK_CONFIG_DIR:dir,OK:String(+ok),DENY:String(+deny)}});
      assert.equal(child.status,0,child.stderr);
      return {...JSON.parse(child.stdout),calls:readFileSync(join(dir,'calls'),'utf8').split('\n').filter(Boolean).length};
    }
    assert.deepEqual(run(false),{prompts:1,success:0,calls:0});
    assert.deepEqual(run(true),{prompts:1,success:3,calls:19});
    assert.deepEqual(run(false),{prompts:0,success:3,calls:1});
    assert.deepEqual(run(false,true),{prompts:0,success:0,calls:2}); // one denial and one explicit retry
  }finally{rmSync(dir,{recursive:true,force:true});}
});
