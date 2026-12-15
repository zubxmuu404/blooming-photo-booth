// Coordinates: center x/y relative to canvas width/height; width relative to canvas width.
const finite=(...v)=>v.every(Number.isFinite);
export function createStickerEngine(){
 let objects=[],selected=null,next=1;
 const get=id=>{const o=objects.find(o=>o.id===id);if(!o)throw Error('Unknown sticker');return o;};
 return {
 snapshot:()=>({objects:objects.map(o=>({...o})),selected}),
 add(assetId,aspect=1){if(typeof assetId!=='string'||!assetId||!finite(aspect)||aspect<=0)throw Error('Invalid asset');const id='sticker-'+next++;objects.push({id,assetId,aspect,x:.5,y:.5,width:.2,rotation:0});selected=id;return id;},
 select(id){if(id!==null)get(id);selected=id;},
 remove(id){get(id);objects=objects.filter(o=>o.id!==id);if(selected===id)selected=null;},
 transform(id,patch){const o=get(id);const p={x:patch.x??o.x,y:patch.y??o.y,width:patch.width??o.width,rotation:patch.rotation??o.rotation};if(!finite(p.x,p.y,p.width,p.rotation)||p.width<=0)throw Error('Invalid transform');Object.assign(o,p);}
 };
}
export function stickerRect(o,w,h){if(!finite(w,h)||w<=0||h<=0)throw Error('Invalid canvas');return {x:o.x*w,y:o.y*h,width:o.width*w,height:o.width*w/o.aspect,rotation:o.rotation};}
export function drawStickers(ctx,objects,resolveImage,w,h){for(const o of objects){const r=stickerRect(o,w,h),img=resolveImage(o.assetId);if(!img)throw Error('Missing sticker image');ctx.save();try{ctx.translate(r.x,r.y);ctx.rotate(r.rotation);ctx.drawImage(img,-r.width/2,-r.height/2,r.width,r.height);}finally{ctx.restore();}}}
// Pointer events unify mouse, pen and touch. Caller supplies handle hit-testing.
export function bindStickerPointers(element,engine,hitTest){
 let active=null;
 const point=e=>{const r=element.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height};};
 const down=e=>{if(active||e.button!==0)return;const p=point(e);if(!p.w||!p.h)return;const hit=hitTest(p,engine.snapshot());if(!hit){engine.select(null);return;}engine.select(hit.id);const o=engine.snapshot().objects.find(o=>o.id===hit.id);const r=stickerRect(o,p.w,p.h);const dx=p.x-r.x,dy=p.y-r.y;active={id:e.pointerId,o,p,r,mode:hit.mode||'drag',distance:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)};element.setPointerCapture(e.pointerId);e.preventDefault();};
 const move=e=>{if(active?.id!==e.pointerId)return;const a=active,p=point(e),dx=p.x-a.r.x,dy=p.y-a.r.y; if(a.mode==='resize'&&a.distance>0)engine.transform(a.o.id,{width:Math.max(.01,a.o.width*Math.hypot(dx,dy)/a.distance)});else if(a.mode==='rotate')engine.transform(a.o.id,{rotation:a.o.rotation+Math.atan2(dy,dx)-a.angle});else if(a.mode==='drag')engine.transform(a.o.id,{x:a.o.x+(p.x-a.p.x)/a.p.w,y:a.o.y+(p.y-a.p.y)/a.p.h});e.preventDefault();};
 const end=e=>{if(active?.id===e.pointerId){active=null;if(element.hasPointerCapture(e.pointerId))element.releasePointerCapture(e.pointerId);}};
 const listeners={pointerdown:down,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end};const previous=element.style.touchAction;element.style.touchAction='none';for(const [k,v] of Object.entries(listeners))element.addEventListener(k,v);
 return ()=>{if(active&&element.hasPointerCapture(active.id))element.releasePointerCapture(active.id);active=null;for(const [k,v] of Object.entries(listeners))element.removeEventListener(k,v);element.style.touchAction=previous;};
}
