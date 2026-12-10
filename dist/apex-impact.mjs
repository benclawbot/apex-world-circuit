// Phone vibration is duration-only. Scale the thud duration with *normal* impact
// velocity (m/s), not speedometer speed, which would turn every scrape into a crash.
export function impactPulse(event){
 const wall=event?.type==='barrier',car=event?.type==='collision'||event?.type==='opponent';
 if((!wall&&!car)||event.player===false)return null;
 const v=event.impact??event.impulse;
 if(typeof v!=='number'||!Number.isFinite(v)||v<(wall?2:1.4))return null;
 const f=Math.min(1,Math.max(0,(v-1.4)/21)),ms=Math.round((wall?12:10)+44*Math.sqrt(f));
 return wall&&v>=13?[ms,27,Math.round(ms*.41)]:ms;
}
export function createImpactHaptics(env=globalThis){
 const nav=env.navigator,match=q=>env.matchMedia?.(q)?.matches===true,now=()=>env.performance?.now?.()??Date.now();
 let enabled=true,last=-Infinity,lastWall=-Infinity,ends=-Infinity,lastWallSeen=-Infinity,lastWallStrength=0;
 const supported=()=>typeof nav?.vibrate==='function'&&(Number(nav.maxTouchPoints)>0)&&(typeof env.matchMedia!=='function'||match('(pointer: coarse)')||nav.userAgentData?.mobile===true);
 function stop(){if(ends>now()){try{nav?.vibrate?.(0)}catch{}}ends=-Infinity;last=lastWall=lastWallSeen=-Infinity;lastWallStrength=0;}
 return {get supported(){return supported()},get enabled(){return enabled},setEnabled(v){enabled=!!v;if(!enabled)stop()},stop,handle(e){
   const pulse=impactPulse(e);
   if(!pulse||!enabled||!supported()||match('(prefers-reduced-motion: reduce)')||env.document?.hidden||nav.userActivation?.hasBeenActive===false)return false;
   const t=now(),wall=e.type==='barrier',strength=e.impact??e.impulse;
   if(wall){const scraping=t-lastWallSeen<360,harder=strength>Math.max(10,lastWallStrength*1.7);lastWallSeen=t;
     if((scraping&&!harder)||t-lastWall<250)return false;}
   if(t-last<125)return false;
   try{if(nav.vibrate(pulse)===false)return false;}catch{return false}
   last=t;if(wall){lastWall=t;lastWallStrength=strength;}ends=t+(Array.isArray(pulse)?pulse.reduce((a,b)=>a+b,0):pulse);return true;
 }};
}
