import {eligibleFrames,createPlacement} from './frame-geometry.mjs';
export const MAX_PHOTOS=6;
// Original payloads are retained by reference in memory, never uploaded or recompressed.
export function createCaptureSession(){
 let photos=[],next=1;
 const valid=p=>{if(p==null)throw new Error('Missing photo');};
 const index=id=>{const i=photos.findIndex(p=>p.id===id);if(i<0)throw new Error('Unknown photo');return i;};
 const append=(payloads,source)=>{
   if(!Array.isArray(payloads)||!payloads.length)throw new Error('No photos');
   if(photos.length+payloads.length>MAX_PHOTOS)throw new Error('Photo limit exceeded');
   payloads.forEach(valid);
   const entries=payloads.map(original=>({id:'photo-'+next++,original,source}));
   photos.push(...entries);return entries.map(p=>p.id);
 };
 return {
   snapshot:()=>({photos:photos.map(p=>({...p})),canContinue:photos.length>0,remaining:MAX_PHOTOS-photos.length}),
   capture:original=>append([original],'camera')[0],
   importGallery:originals=>append(originals,'gallery'),
   retake(id,original){const i=index(id);valid(original);photos[i]={id,original,source:'camera'};},
   remove(id){photos.splice(index(id),1);},
   eligibleFrames:frames=>eligibleFrames(frames,photos.length),
   continueToEditor(frame){return createPlacement(photos.map(p=>({...p})),frame);}
 };
}
