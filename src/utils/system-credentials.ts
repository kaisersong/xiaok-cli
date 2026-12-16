import {MacKeychainVault} from './mac-keychain-vault.js';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {CredentialStore,type CredentialStoreKind} from './credential-store.js';
import {loadFixedKeyringEntry} from './fixed-keyring-native.js';
export interface CredentialBackend {get(id:string):string|null;put(id:string,value:string):void}
/** OS backend remains explicit; no shell arguments carry credential values. */
function keychainCredentialBackend(service='com.xiaok.credentials.v1'):CredentialBackend {
  const entry=(id:string)=>{
    if((process as NodeJS.Process & {type?:string}).type==='browser')throw Error('credential_worker_required');
    try {const Entry=loadFixedKeyringEntry();return new Entry(service,id,{linux:{store:'secret-service'}});}
    catch {throw Error('credential_store_unavailable');}
  };
  return {get(id){try{return entry(id).getPassword();}catch{throw Error('credential_store_unavailable');}},put(id,value){try{entry(id).setPassword(value);}catch{throw Error('credential_store_unavailable');}}};
}

const master=keychainCredentialBackend('com.xiaok.credentials.master.v2');
const cliVault=process.platform==='darwin'?new MacKeychainVault(master,kind=>kind==='file'):undefined;
function store(vault=cliVault):CredentialStore{
  if((process as NodeJS.Process&{type?:string}).type==='browser')throw Error('credential_worker_required');
  return new CredentialStore(process.env.XIAOK_CONFIG_DIR??join(homedir(),'.xiaok'),keychainCredentialBackend(),vault);
}
/** CLI/credential worker: default file, optionally keychain. */
export function systemCredentialBackend():CredentialBackend{
  return {get:id=>store().get(id),put:(id,value)=>store().put(id,value)};
}
export function getCredentialStore():CredentialStoreKind{return store().kind();}
export function setCredentialStore(kind:CredentialStoreKind):void{store().select(kind);}

// Use a distinct session per worker, never the CLI's implicit legacy import policy.
export function sessionCredentials(allowLegacy:()=>boolean):CredentialBackend {
  return store(process.platform==='darwin'?new MacKeychainVault(master,allowLegacy):undefined);
}
