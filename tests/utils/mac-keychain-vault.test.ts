import {afterEach,expect,it,vi} from 'vitest';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {CredentialStore} from '../../src/utils/credential-store.js';
import {MacKeychainVault} from '../../src/utils/mac-keychain-vault.js';

const roots:string[]=[];
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true});});
function fixture(){
  const root=mkdtempSync(join(tmpdir(),'xiaok-vault-'));roots.push(root);
  function native(){
    const data=new Map<string,string>();
    return {data,get:vi.fn((id:string)=>data.get(id)??null),put:vi.fn((id:string,value:string)=>{data.set(id,value);})};
  }
  const master=native(),legacy=native();
  const open=(allow=false)=>new CredentialStore(root,legacy,new MacKeychainVault(master,()=>allow));
  const file=join(root,'credentials','store.json');
  return {master,legacy,file,open};
}
it('imports 18 legacy items only on consent and unlocks them with one native read on a fresh launch',()=>{
  const {master,legacy,file,open}=fixture();
  const ids=Array.from({length:18},()=>randomUUID());
  new CredentialStore(join(file,'../..'),legacy).select('keychain');
  ids.forEach((id,i)=>legacy.data.set(id,'fixture-secret-'+i));
  expect(()=>open().get(ids[0]!)).toThrow('credential_migration_required');
  expect(legacy.get).not.toHaveBeenCalled();
  const migration=open(true);
  for(const id of ids)expect(migration.get(id)).toBe(legacy.data.get(id));
  expect(legacy.get).toHaveBeenCalledTimes(18);
  expect(master.put).toHaveBeenCalledTimes(1);
  expect(readFileSync(file,'utf8')).not.toContain('fixture-secret');
  master.get.mockClear();legacy.get.mockClear();
  const fresh=open();
  for(const id of ids)expect(fresh.get(id)).toBe(legacy.data.get(id));
  expect(master.get).toHaveBeenCalledTimes(1);
  expect(legacy.get).not.toHaveBeenCalled();
});
it('keeps the source on failure, resumes after partial migration and refuses a missing master or modified ciphertext',()=>{
  const {master,legacy,file,open}=fixture(),id=randomUUID(),second=randomUUID();
  const store=open(true);store.put(id,'fixture');store.select('keychain');
  const before=readFileSync(file,'utf8');
  legacy.get.mockImplementationOnce(()=>{throw Error('locked')});
  expect(()=>store.get(second)).toThrow();expect(readFileSync(file,'utf8')).toBe(before);
  const parsed=JSON.parse(before);parsed.sealed=parsed.sealed.slice(0,-8)+'AAAAAAAA';
  writeFileSync(file,JSON.stringify(parsed));expect(()=>open(true).get(id)).toThrow();
  writeFileSync(file,before);master.get.mockReturnValueOnce(null);
  expect(()=>open(true).get(id)).toThrow();expect(legacy.get).toHaveBeenCalledTimes(1);
  legacy.data.set(second,'fixture2');expect(open(true).get(second)).toBe('fixture2');
  open().select('file');expect(open().get(id)).toBe('fixture');expect(open().get(second)).toBe('fixture2');
});
