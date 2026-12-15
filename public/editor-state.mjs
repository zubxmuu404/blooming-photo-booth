import {createPlacement,placePhoto,drawFrame} from './frame-geometry.mjs';
import {createStickerEngine,drawStickers} from './sticker-transform.mjs';
export function createEditorState(capture,initialFrame){
 const initial=capture.continueToEditor(initialFrame),tray=initial.tray;
 const stickers=createStickerEngine();
 let state={frame:structuredClone(initialFrame),slots:initial.slots.map(p=>p.id),objects:[],selected:null},past=[],future=[];
 const copy=s=>structuredClone(s);
 const commit=next=>{past.push(copy(state));state=next;future=[];};
 // Sticker engine remains the validator; restore its state by replaying objects with a private ID map.
 const mutateSticker=(fn)=>{const engine=createStickerEngine(),map=new Map();for(const o of state.objects){const id=engine.add(o.assetId,o.aspect);engine.transform(id,o);map.set(o.id,id);}engine.select(state.selected===null?null:map.get(state.selected));const result=fn(engine,map);const snap=engine.snapshot(),reverse=new Map([...map].map(([a,b])=>[b,a]));const objects=snap.objects.map(o=>({...o,id:reverse.get(o.id)??result}));commit({...state,objects,selected:snap.selected===null?null:reverse.get(snap.selected)??result});};
 let serial=1;
 const snapshot=()=>({...copy(state),tray:tray.map(p=>({...p})),canUndo:past.length>0,canRedo:future.length>0});
 return {
 snapshot,
 switchFrame(frame){const p=createPlacement(tray,frame);const ids=state.slots.filter(Boolean);for(const photo of tray)if(!ids.includes(photo.id))ids.push(photo.id);commit({...state,frame:structuredClone(frame),slots:ids.slice(0,p.slots.length)});},
 assign(photoId,target){const p=placePhoto({tray:tray.map(p=>p.id),slots:state.slots},photoId,target);commit({...state,slots:p.slots});},
 addSticker(assetId,aspect=1){const id='editor-sticker-'+serial++;mutateSticker(e=>{e.add(assetId,aspect);return id;});return id;},
 transformSticker(id,patch){mutateSticker((e,m)=>e.transform(m.get(id),patch));},
 removeSticker(id){mutateSticker((e,m)=>e.remove(m.get(id)));},
 selectSticker(id){if(id!==null&&!state.objects.some(o=>o.id===id))throw Error('Unknown sticker');state={...state,selected:id};},
 undo(){if(!past.length)return false;future.push(copy(state));state=past.pop();return true;},
 redo(){if(!future.length)return false;past.push(copy(state));state=future.pop();return true;},
 handoff(){const s=snapshot();return {frame:s.frame,slots:s.slots,objects:s.objects,tray:s.tray};}
 };
}
export function renderEditor(ctx,document,{artwork,resolvePhoto,resolveSticker,width,height}){
 const v=document.frame.svgViewBox;
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||Math.abs(width/height-v.width/v.height)>1e-3)throw Error('Output aspect mismatch');
 const photos=document.slots.map(id=>{const p=document.tray.find(p=>p.id===id);if(!p)throw Error('Missing photo');const image=resolvePhoto(p.original);if(!image)throw Error('Missing decoded photo');return image;});
 ctx.clearRect(0,0,width,height);
 drawFrame(ctx,document.frame,artwork,photos,width,height);
 drawStickers(ctx,document.objects,resolveSticker,width,height);
}
