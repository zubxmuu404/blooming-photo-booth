import {readFile} from 'node:fs/promises';
import {exportPipeline} from './export-pipeline.mjs';
const [root,manifest,approvalFile,output]=process.argv.slice(2);
if(!root||!manifest||!approvalFile||!output)throw Error('Usage: node scripts/export-cli.mjs ROOT MANIFEST APPROVALS NEW_OUTPUT');
const entries=JSON.parse(await readFile(manifest,'utf8')).assets;
const rows=JSON.parse(await readFile(approvalFile,'utf8')).assets;
const approvals=new Map();for(const a of rows){if(approvals.has(a.id))throw Error('Duplicate approval');approvals.set(a.id,a);}
const catalog=await exportPipeline({root,output,entries,approvals});
console.log('Exported '+catalog.length+' approved assets');
