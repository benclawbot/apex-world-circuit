// Pedals are held controls rather than links or text. Independent pointer IDs
// let a phone sustain brake and throttle together without starting selection.
export function bindPedals(buttons,pointers,{isDriving,onPress=()=>{}}={}){
 for(const button of buttons){
  const control=button.dataset.control,keyboardId='pedal-key:'+control;
  const down=id=>{pointers.set(id,control);button.dataset.active='true';onPress(control);};
  const up=id=>{
   if(pointers.get(id)!==control)return;
   pointers.delete(id);
   if(![...pointers.values()].includes(control))delete button.dataset.active;
  };
  const prevent=e=>{if(e.cancelable!==false)e.preventDefault();};
  button.addEventListener('pointerdown',e=>{
   if(!isDriving()||(e.button!=null&&e.button!==0))return;
   prevent(e);e.stopPropagation?.();
   try{button.setPointerCapture?.(e.pointerId);}catch{}
   down(e.pointerId);
  },{passive:false});
  for(const t of ['pointerup','pointercancel','lostpointercapture']){
   button.addEventListener(t,e=>{prevent(e);up(e.pointerId);},{passive:false});
  }
  for(const t of ['selectstart','dragstart','contextmenu','touchstart']){
   // Pointer events still handle the actual pedal. Canceling Android's default
   // touch action separately also suppresses native long-press text handles.
   button.addEventListener(t,prevent,{passive:false});
  }
  const key=e=>e.code==='Enter'||e.code==='Space'||e.key===' '||e.key==='Enter';
  button.addEventListener('keydown',e=>{if(key(e)&&isDriving()){prevent(e);e.stopPropagation?.();if(!e.repeat)down(keyboardId);}});
  button.addEventListener('keyup',e=>{if(key(e)){prevent(e);e.stopPropagation?.();up(keyboardId);}});
  button.addEventListener('blur',()=>up(keyboardId));
 }
}
