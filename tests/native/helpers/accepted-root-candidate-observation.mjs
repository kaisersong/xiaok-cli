import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
// Reviewed 1.6.4 fixed-Node launches and credential pre-probe update the file.
// Prior source 64b1365c59a30d781f898f5abc5be58e406cdfb3286b8485bf401ba998cffb65; both observed candidate functions are byte-identical.
// Reviewed 1.6.5 inventory-only startup change; both target functions remain byte-identical.
// Equivalence: handoff/desktop-history-candidate-source-equivalence.json; prior pin retained there.
// Reviewed local archive wiring; both observed target functions are byte-identical to dd510154.
// GLM catalog filtering changes the model snapshot. Both observed candidate functions remain byte-identical.
// Reviewed 1.6.11 integrate: assistant readonly continuation / GLM catalog; both observed candidate functions remain byte-identical to 66c12f59.
// Reviewed #285 desktop prompt disclosure: system prompt built per run and readonly material manifest; both observed candidate functions remain byte-identical to 9be601dc.
// Flash 1214 model snapshot update. Both observed functions are byte-identical to 32a23da5.
// KSwarm runtime text task wait now wakes on task settlement instead of a fixed 500ms sleep. Both observed candidate functions remain byte-identical to 8ab371ba.
// Simplification Phase 1 removes render_ui preview handling. Both observed candidate functions remain byte-identical to 82c0616c.
export const ORIGINAL_SERVICES_CANDIDATE_SOURCE_SHA256='4b954102977581ec5262650b164f20e5d248ed520fd16bd17d02808c9298ad05';
const alias='__fixedOriginalCandidateObservation';
const targets=[['runKSwarmHandoffTask','kswarm_direct'],['runWorkspaceProjectTask','room_project']];
function prefix(url){
 if(basename(fileURLToPath(url))!=='accepted-root-candidate-observation.mjs')throw Error('FIXTURE_CANDIDATE_COMPANION');
 return `import {recordOriginalCandidate as ${alias}} from ${JSON.stringify(url)};\n`;
}
function insertion(kind){return `\n${alias}(${JSON.stringify(kind)},originalRootCandidate);\n`;}
export function restoreOriginalCandidateServices(contents,url){
 let source=contents;const header=prefix(url);
 if(!source.startsWith(header))throw Error('FIXTURE_CANDIDATE_INVERSE');source=source.slice(header.length);
 for(const [,kind] of targets){const value=insertion(kind),at=source.indexOf(value);if(at<0||source.indexOf(value,at+1)>=0)throw Error('FIXTURE_CANDIDATE_INVERSE');source=source.slice(0,at)+source.slice(at+value.length);}
 return Buffer.from(source,'utf8');
}
export function instrumentOriginalCandidateServices(bytes,url){
 if(!Buffer.isBuffer(bytes))throw Error('FIXTURE_CANDIDATE_SOURCE_BYTES');
 const sha=createHash('sha256').update(bytes).digest('hex');if(sha!==ORIGINAL_SERVICES_CANDIDATE_SOURCE_SHA256)throw Error('FIXTURE_CANDIDATE_SOURCE_SHA');
 const raw=bytes.toString('utf8');if(!Buffer.from(raw).equals(bytes)||raw.includes(alias))throw Error('FIXTURE_CANDIDATE_SOURCE_ENCODING');
 const parsed=ts.createSourceFile('desktop-services.ts',raw,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS),edits=[];
 if(parsed.parseDiagnostics.length)throw Error('FIXTURE_CANDIDATE_SOURCE_PARSE');
 for(const [name,kind] of targets){
  const found=[];function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text===name)found.push(node);ts.forEachChild(node,visit);}visit(parsed);
  if(found.length!==1)throw Error('FIXTURE_CANDIDATE_AST_UNIQUE');const fn=found[0];
  if(!fn.body||!fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)||fn.parameters.length!==1||!ts.isObjectBindingPattern(fn.parameters[0].name)||fn.parameters[0].name.elements.filter(e=>ts.isIdentifier(e.name)&&e.name.text==='originalRootCandidate').length!==1)throw Error('FIXTURE_CANDIDATE_AST_SHAPE');
  edits.push({at:fn.body.getStart(parsed)+1,text:insertion(kind)});
 }
 let contents=raw;for(const edit of edits.sort((a,b)=>b.at-a.at))contents=contents.slice(0,edit.at)+edit.text+contents.slice(edit.at);contents=prefix(url)+contents;
 if(ts.createSourceFile('observed.ts',contents,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS).parseDiagnostics.length||!restoreOriginalCandidateServices(contents,url).equals(bytes))throw Error('FIXTURE_CANDIDATE_INVERSE');
 return {contents,targets:edits.length,originalSha256:sha};
}
export function originalCandidateObservationPlugin(repo,companionUrl){
 const source=resolve(repo,'desktop/electron/desktop-services.ts');
 return {name:'original-candidate-fixture-observation',setup(build){build.onLoad({filter:/desktop-services\.ts$/},args=>{if(resolve(args.path)!==source)return;const transformed=instrumentOriginalCandidateServices(readFileSync(source),companionUrl);return {contents:transformed.contents,loader:'ts',resolveDir:dirname(source)};});}};
}
