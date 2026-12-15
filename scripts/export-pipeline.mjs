import {readFile,lstat,realpath,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {validateFrame} from '../public/frame-geometry.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const safe=s=>typeof s==='string'&&/^[A-Za-z0-9_-]+$/.test(s);
const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
export function validatePNG(b){
 if(b.length>32*1024*1024||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('PNG signature');
 let p=8,w,h,channels,ended=false,parts=[];
 while(p+12<=b.length){const n=b.readUInt32BE(p),end=p+12+n;if(end>b.length)throw Error('PNG truncated');const t=b.toString('ascii',p+4,p+8),d=b.subarray(p+8,p+8+n);if(crc(b.subarray(p+4,p+8+n))!==b.readUInt32BE(p+8+n))throw Error('PNG CRC');
 if(p===8&&t!=='IHDR')throw Error('PNG header');
 if(t==='IHDR'){if(p!==8||n!==13)throw Error('PNG header');w=d.readUInt32BE(0);h=d.readUInt32BE(4);channels=d[9]===6?4:d[9]===2?3:0;if(!w||!h||w*h>16000000||d[8]!==8||!channels||d[10]||d[11]||d[12])throw Error('Unsupported PNG');}
 else if(t==='IDAT')parts.push(d);
 else if(t==='IEND'){if(n||end!==b.length)throw Error('PNG end');ended=true;break;}
 else if(!['sRGB','gAMA','pHYs','cHRM'].includes(t))throw Error('PNG ancillary or unsupported chunk');
 p=end;}
 if(!ended||!parts.length)throw Error('PNG incomplete');const stride=w*channels+1,raw=inflateSync(Buffer.concat(parts),{maxOutputLength:stride*h});if(raw.length!==stride*h)throw Error('PNG scanlines');for(let i=0;i<raw.length;i+=stride)if(raw[i]>4)throw Error('PNG filter');return {width:w,height:h};
}
export function adaptFrame(f){if(f.schemaVersion!==1||!/^F(0[1-9]|1[0-9]|2[0-2])$/.test(f.id))throw Error('Frame schema');const rect=b=>({x:b.x,y:b.y,width:b.width,height:b.height});return validateFrame({id:f.id,photoCount:f.photoCount,svgViewBox:rect(f.svgViewBox),photoSlots:f.photoSlots.map(s=>{if(typeof s.clipPath.d!=='string'||!/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(s.clipPath.d)||!['evenodd','nonzero'].includes(s.clipPath.fillRule))throw Error('Clip path');return {index:s.index,bounds:rect(s.bounds),clipPath:{d:s.clipPath.d,fillRule:s.clipPath.fillRule,coordinateSpace:s.clipPath.coordinateSpace}};})});}
async function checked(path){const abs=resolve(path);if(await realpath(abs)!==abs)throw Error('Symlink path');return abs;}
async function read(root,relative){if(typeof relative!=='string'||!relative.split('/').every(s=>/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?$/.test(s)))throw Error('Unsafe path');let p=root;for(const part of relative.split('/')){p=join(p,part);if((await lstat(p)).isSymbolicLink())throw Error('Symlink');}if(!(await lstat(p)).isFile())throw Error('Not file');return readFile(p);}
export async function exportPipeline({root,output,entries,approvals}){
 root=await checked(root);const files=new Map(),catalog=[],seen=new Set();
 for(const e of entries){if(!safe(e.id)||seen.has(e.id))throw Error('Invalid ID');seen.add(e.id);const a=approvals.get(e.id);if(!a||a.status!=='approved'||e.assetRights==='unverified')continue;
 if(!['frame','sticker'].includes(e.type))continue;
 let geometry;if(e.type==='frame'){const raw=await read(root,e.geometryPath);if(sha(raw)!==a.geometrySha256)throw Error('Geometry hash');const f=JSON.parse(raw);if(f.source?.assetRights==='unverified'||f.source?.designApproval!=='approved')continue;if(f.id!==e.id||f.png.sha256!==a.sha256)throw Error('Frame binding');geometry=adaptFrame(f);}
 const b=await read(root,e.path);if(sha(b)!==a.sha256)throw Error('PNG hash');const dimensions=validatePNG(b);const path=e.id+'.png';files.set(path,b);const row={id:e.id,type:e.type,path,sha256:a.sha256,...dimensions};if(geometry){row.geometry=e.id+'.json';files.set(row.geometry,JSON.stringify(geometry));}catalog.push(row);}
 const parent=await checked(dirname(resolve(output)));const dest=join(parent,resolve(output).split('/').pop());await mkdir(dest);for(const [name,b] of files)await writeFile(join(dest,name),b,{flag:'wx'});await writeFile(join(dest,'catalog.json'),JSON.stringify({assets:catalog},null,2),{flag:'wx'});return catalog;
}
