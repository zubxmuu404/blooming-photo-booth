// Standalone geometry and photo assignment; no bundled private assets.
export function eligibleFrames(frames, count) {
  if (!Number.isInteger(count) || count < 1 || count > 6) return [];
  return frames.filter(f => f.photoCount === (count === 5 ? 4 : count) && (count !== 6 || f.id === 'F22'));
}
export function validateFrame(f) {
  const v = f.svgViewBox;
  if (!v || ![v.x,v.y,v.width,v.height].every(Number.isFinite) || v.width <= 0 || v.height <= 0 || ![1,2,3,4,6].includes(f.photoCount) || f.photoSlots?.length !== f.photoCount) throw new Error('Invalid frame');
  f.photoSlots.forEach((s,i) => {
    const b=s.bounds;
    if (s.index !== i+1 || !b || ![b.x,b.y,b.width,b.height].every(Number.isFinite) || b.width<=0 || b.height<=0 || !s.clipPath?.d || s.clipPath.coordinateSpace !== 'svgViewBox') throw new Error('Invalid slot');
  });
  return f;
}
export function createPlacement(photos, frame) {
  validateFrame(frame);
  if (!Array.isArray(photos) || photos.length<1 || photos.length>6 || new Set(photos).size!==photos.length || photos.some(p=>p==null)) throw new Error('Invalid photos');
  if (!eligibleFrames([frame],photos.length).length) throw new Error('Incompatible frame');
  return {tray:[...photos], slots:Array.from({length:frame.photoCount},(_,i)=>photos[i]??null)};
}
export function placePhoto(state, photo, target) {
  if (!state.tray.includes(photo) || !Number.isInteger(target) || target<0 || target>=state.slots.length) throw new Error('Invalid placement');
  const slots=[...state.slots], previous=slots.indexOf(photo);
  if(previous>=0 && previous!==target) slots[previous]=slots[target];
  slots[target]=photo;
  return {tray:[...state.tray],slots};
}
export function drawFrame(ctx, frame, artwork, photos, width, height) {
  validateFrame(frame);
  if (![width,height].every(n=>Number.isFinite(n)&&n>0)) throw new Error('Invalid output size');
  const v=frame.svgViewBox, scale=Math.min(width/v.width,height/v.height);
  ctx.save();
  try {
    ctx.translate((width-v.width*scale)/2,(height-v.height*scale)/2);
    ctx.scale(scale,scale); ctx.translate(-v.x,-v.y);
    frame.photoSlots.forEach((s,i)=>{
      const image=photos[i]; if(!image)return;
      const b=s.bounds, iw=image.naturalWidth||image.videoWidth||image.width, ih=image.naturalHeight||image.videoHeight||image.height;
      if(!(iw>0&&ih>0))throw new Error('Invalid image');
      const z=Math.max(b.width/iw,b.height/ih), sw=b.width/z,sh=b.height/z;
      ctx.save();
      try {ctx.clip(new Path2D(s.clipPath.d),s.clipPath.fillRule||'nonzero');ctx.drawImage(image,(iw-sw)/2,(ih-sh)/2,sw,sh,b.x,b.y,b.width,b.height);}
      finally {ctx.restore();}
    });
    ctx.drawImage(artwork,v.x,v.y,v.width,v.height);
  } finally {ctx.restore();}
}
