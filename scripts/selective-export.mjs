import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const idOK=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(s);
const themes=new Set(['bow','flower','flowers','gems','pearl','stationery','ribbon']);
const png=Buffer.from([137,80,78,71,13,10,26,10]);
// Trusted approvals must be maintained privately by the rights reviewer, not supplied by a browser.
export async function selectiveExport(entries,approvals,readBytes,{subjects=[]}={}){
 const seen=new Set(),files=new Map(),catalog=[];
 for(const e of entries){
  if(!idOK(e.id)||seen.has(e.id))throw Error('Invalid or duplicate ID');seen.add(e.id);
  const a=approvals.get(e.id);
  if(!a||a.status!=='approved'||e.source?.assetRights==='unverified'||e.assetRights==='unverified')continue;
  if(!['sticker','frame'].includes(e.type)||!Array.isArray(e.subject))continue;
  const tags=e.subject.filter(t=>themes.has(t));
  if(e.type==='sticker'&&(!tags.length||(subjects.length&&!tags.some(t=>subjects.includes(t)))))continue;
  if(typeof e.path!=='string'||!/^assets\/[A-Za-z0-9_-]+\.png$/.test(e.path))throw Error('Unsafe asset path');
  if(!/^[a-f0-9]{64}$/.test(a.sha256)||a.sha256!==e.sha256)throw Error('Approval hash mismatch');
  const bytes=Buffer.from(await readBytes(e.path));
  if(!bytes.subarray(0,8).equals(png)||hash(bytes)!==a.sha256)throw Error('Invalid asset bytes');
  const path='assets/'+e.id+'.png';files.set(path,bytes);
  catalog.push({id:e.id,type:e.type,subject:tags,path,sha256:a.sha256});
 }
 return {catalog,files};
}
