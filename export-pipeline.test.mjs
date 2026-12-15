import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,symlink,rm,readFile,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {validatePNG,adaptFrame,exportPipeline} from './scripts/export-pipeline.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
function chunk(t,d){const b=Buffer.concat([Buffer.from(t),d]);let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}const h=Buffer.alloc(4),tail=Buffer.alloc(4);h.writeUInt32BE(d.length);tail.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([h,b,tail]);}
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(1,0);hdr.writeUInt32BE(1,4);hdr[8]=8;hdr[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(Buffer.alloc(5))),chunk('IEND',Buffer.alloc(0))]);
const frame=(id,n)=>({schemaVersion:1,id,photoCount:n,source:{designApproval:'approved',assetRights:'approved'},png:{sha256:sha(png)},svgViewBox:{x:0,y:0,width:100,height:100},photoSlots:Array.from({length:n},(_,i)=>({index:i+1,bounds:{x:0,y:0,width:10,height:10},clipPath:{d:'M0 0H10V10H0Z',fillRule:'evenodd',coordinateSpace:'svgViewBox'}}))});
test('PNG CRC and decompressed scanlines',()=>{assert.deepEqual(validatePNG(png),{width:1,height:1});assert.throws(()=>validatePNG(png.subarray(0,-1)));const bad=Buffer.from(png);bad[30]^=1;assert.throws(()=>validatePNG(bad));});
test('synthetic 22 frame inventory has 49 slots',()=>{const counts=[1,1,4,1,4,1,3,1,2,1,1,1,4,2,2,4,1,1,1,4,3,6];assert.equal(counts.map((n,i)=>adaptFrame(frame('F'+String(i+1).padStart(2,'0'),n))).reduce((a,f)=>a+f.photoSlots.length,0),49);});
test('offline export gates bytes and geometry, rejects symlinks and existing output',async()=>{const root=await realpath(await mkdtemp(join(tmpdir(),'export-')));try{const f=frame('F01',1),raw=JSON.stringify(f);await writeFile(join(root,'f.png'),png);await writeFile(join(root,'f.json'),raw);await symlink(join(root,'f.png'),join(root,'link.png'));const e={id:'F01',type:'frame',path:'f.png',geometryPath:'f.json'},a=new Map([['F01',{status:'approved',sha256:sha(png),geometrySha256:sha(raw)}]]);const opts={root,entries:[e],approvals:a,output:join(root,'out')};assert.equal((await exportPipeline(opts)).length,1);assert.equal(JSON.parse(await readFile(join(root,'out','F01.json'),'utf8')).source,undefined);await assert.rejects(exportPipeline(opts));await assert.rejects(exportPipeline({...opts,output:join(root,'bad'),entries:[{...e,path:'link.png'}]}));assert.equal((await exportPipeline({...opts,output:join(root,'empty'),approvals:new Map()})).length,0);}finally{await rm(root,{recursive:true,force:true});}});
