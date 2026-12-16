import {CIRCUITS} from './circuits.mjs';
import {CAR_TYPES,DIFFICULTIES,buildTrack,createRace,stepRace} from './race.mjs';
import {createWorld} from './world.mjs';
import {raceSound} from './apex-audio.mjs';
import {createImpactHaptics} from './apex-impact.mjs';
import {bindPedals} from './apex-pedals.mjs';
import {createTilt,createImmersive} from './apex-mobile.mjs';
const $=id=>document.getElementById(id), root=$('apex');
const text=(id,v)=>{const n=$(id);if(n&&n.textContent!==String(v))n.textContent=String(v)};
const hide=(id,v)=>{const n=$(id);if(n&&n.hidden!==!!v)n.hidden=!!v};
const width=(id,n)=>{const e=$(id);if(e)e.style.width=100*Math.max(0,Math.min(1,n||0))+'%'};
const num=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'–';
const lap=t=>{if(t===null||t===undefined||!Number.isFinite(t)||t<0)return '–'; const ms=Math.floor(t*1000), m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60;return m+':'+String(s).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const KEY='apex-world-circuit-v1';let save={};try{save=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
let pref={track:CIRCUITS.some(t=>t.id===save.track)?save.track:(CIRCUITS.find(t=>t.id==='silverstone')?.id??CIRCUITS[0].id),car:CAR_TYPES[save.car]?save.car:'f1',difficulty:DIFFICULTIES[save.difficulty]?save.difficulty:'normal',mode:save.mode==='practice'?'practice':'race',laps:[1,3,5,10].includes(save.laps)?save.laps:3,view:save.view==='cockpit'?'cockpit':'chase',invertTilt:save.invertTilt===true,sound:save.sound!==false,haptics:save.haptics!==false};
const records=save.records&&typeof save.records==='object'&&!Array.isArray(save.records)?save.records:{};
function persist(){try{localStorage.setItem(KEY,JSON.stringify({...pref,records}));}catch{}}
const specs=()=>CIRCUITS.find(t=>t.id===pref.track)??CIRCUITS[0], recordKey=()=>[pref.track,pref.car,pref.difficulty].join(':');
function options(id,items){const el=$(id);el.replaceChildren(...items.map(([value,label])=>{const opt=document.createElement('option');opt.value=value;opt.textContent=label;return opt;}));}
options('track',CIRCUITS.map(t=>[t.id,t.name+' · '+t.country]));
options('difficulty',Object.values(DIFFICULTIES).map(d=>[d.id,d.name??d.label]));
$('track').value=pref.track;$('difficulty').value=pref.difficulty;$('session').value=pref.mode;$('lapCount').value=pref.laps;
const carButtons=Array.from(document.querySelectorAll('[data-car]'));
let track,race,world,mode='garage',busy=false,frameOld=performance.now(),acc=0,nextUI=0,oldCountdown=-1,events=[],notice='',noticeFor=0,resetButton=false,camera=pref.view;
const driverSound=raceSound(),haptics=createImpactHaptics(),keyboard=new Set(),pointers=new Map(),handheld=matchMedia('(pointer:coarse)').matches,touchUI=()=>handheld||matchMedia('(max-width:700px), (max-height:500px) and (max-width:1000px)').matches,MINI='http://www.w3.org/2000/svg';
let resultsDirty=false,calibratedUntil=0;
let mapFit,lapStored=null,allowPortrait=false,rotationWaiting=false,swipe=null,audioAttempted=false;
haptics.setEnabled(pref.haptics);
const deviceScreen=globalThis.screen, host=globalThis.window;
const tilted=createTilt(host,()=>deviceScreen?.orientation?.angle??host?.orientation??0);
const immersive=createImmersive(document,deviceScreen,root);
function checkRotation(){
 const wait=mode==='race'&&handheld&&!allowPortrait&&matchMedia('(orientation:portrait)').matches;
 if(rotationWaiting!==wait){rotationWaiting=wait;hide('rotatePrompt',!wait);acc=0;if(wait){clear();haptics.stop();driverSound.set(race,false)}if(!wait&&mode==='race'){tilted.reset();root.focus({preventScroll:true});}}
}
host?.addEventListener('resize',checkRotation,{passive:true});
deviceScreen?.orientation?.addEventListener?.('change',()=>{tilted.reset();checkRotation()});
$('retryFull').onclick=()=>{immersive.enter();if(handheld&&tilted.status!=='ready')tilted.start()};
$('keepPortrait').onclick=()=>{allowPortrait=true;checkRotation()};
$('invertTilt').setAttribute('aria-pressed',String(pref.invertTilt));
$('invertTilt').onclick=()=>{pref.invertTilt=!pref.invertTilt;$('invertTilt').setAttribute('aria-pressed',String(pref.invertTilt));persist()};
function tiltUI(){
 const status=tilted.status,ready=status==='ready';
 hide('tiltStatus',!touchUI());
 text('tiltStatus',swipe?'DRAG TO STEER':ready?'TILT TO STEER':
  status==='permission'?'ALLOW MOTION TO TILT':status==='denied'?'TILT BLOCKED · DRAG TO STEER':'DRAG THE ROAD TO STEER');
 if(mode!=='paused'||!touchUI())return;
 $('calibrate').disabled=status==='permission';
 text('calibrate',ready?'Recenter tilt':status==='permission'?'Requesting…':'Retry tilt');
 text('dialogInfo',ready?(performance.now()<calibratedUntil?'Tilt recentered.':'Tilt ready. Hold your phone level and tap Recenter tilt.'):
  status==='permission'?'Allow motion to steer by tilt, or drag the road.':
  status==='denied'?'Motion blocked. Allow motion in browser settings, then retry, or drag the road.':
  status==='unavailable'?'Motion is unavailable. Drag the road to steer.':
  'Waiting for motion. You can drag the road to steer.');
}
$('calibrate').onclick=()=>{
 if(tilted.status==='ready'){tilted.reset();calibratedUntil=performance.now()+1500;}
 else{calibratedUntil=0;tilted.start({retry:true}).then(tiltUI);}
 tiltUI();
};
function shape(points){
 let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(const [x,z] of points){xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z)}
 const midx=(xmin+xmax)/2,midz=(zmin+zmax)/2,k=Math.min(101/Math.max(1,xmax-xmin),65/Math.max(1,zmax-zmin));
 const f=(x,z)=>[60+(x-midx)*k,40-(z-midz)*k];
 return {fit:f,path:points.map(([x,z],i)=>(i?'L':'M')+f(x,z).map(n=>n.toFixed(1)).join(',')).join(' ')+' Z',start:f(...points[0])}
}
function dots(){
 if(!race||!mapFit)return;
 const [x,y]=mapFit(race.player.x,race.player.z);$('miniDot').setAttribute('cx',x);$('miniDot').setAttribute('cy',y);
 const group=$('miniRivals');
 while(group.children.length<race.opponents.length){const c=document.createElementNS(MINI,'circle');c.setAttribute('r','2.3');group.append(c)}
 while(group.children.length>race.opponents.length)group.lastElementChild.remove();
 race.opponents.forEach((p,i)=>{const [a,b]=mapFit(p.x,p.z),c=group.children[i];c.setAttribute('cx',a);c.setAttribute('cy',b)});
}
function setup(){
 const t=specs(), car=CAR_TYPES[pref.car],d=DIFFICULTIES[pref.difficulty],m=shape(t.points);
 $('trackGlow').setAttribute('d',m.path);$('trackLine').setAttribute('d',m.path);$('trackStart').setAttribute('cx',m.start[0]);$('trackStart').setAttribute('cy',m.start[1]);
 carButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.car===pref.car)));
 text('roster',CIRCUITS.length+' CIRCUITS');text('carNote',[car.about,car.spec].filter(Boolean).join('  /  '));
 text('trackMeta',[t.location,num(t.lengthKm,3)+' km',t.id==='le-mans'?'ENDURANCE':'GRAND PRIX'].filter(Boolean).join(' · '));
 text('assistNote',d.about);text('personal',lap(records[recordKey()]));$('lapCount').disabled=pref.mode==='practice';persist()
}
function change(id,key){$(id).onchange=()=>{pref[key]=id==='lapCount'?Number($(id).value):$(id).value;setup()}}
change('track','track');change('difficulty','difficulty');change('session','mode');change('lapCount','laps');
carButtons.forEach(b=>b.onclick=()=>{pref.car=b.dataset.car;setup()});setup();
function setMode(n){
 mode=n;root.dataset.mode=n;checkRotation();
 const garage=n==='garage',showRace=!garage;
 for(const id of ['driveMain','driving','camera','pause'])hide(id,!showRace);
 hide('garage',!garage);hide('dialog',n!=='paused'&&n!=='finished');hide('resume',n==='finished');
 if(garage){setup();tilted.stop();immersive.leave();}
 $('pause').disabled=n==='finished';hide('mobileOptions',!(touchUI()&&n==='paused'));
 if(n==='race')root.focus({preventScroll:true});
 if(n==='paused'||n==='finished'){
  const result=n==='finished';resultsDirty=result;calibratedUntil=0;text('panelEyebrow',result?(race.mode==='practice'?'PRACTICE COMPLETE':'CHEQUERED FLAG'):'APEX / CONTROL');
  text('dialogTitle',result?(race.position===1?'Race won':'Race finished'):'Paused');
  text('dialogInfo',result?'Position '+race.position+' / '+(race.opponents.length+1)+' · Best valid lap '+lap(race.bestLap):'Resume, restart, or return to the garage.');
  if(!result)tiltUI();
  $(result?'restart':'resume').focus({preventScroll:true});
 }
 if(n!=='race'){clear();haptics.stop();}
}
function makeWorld(){
 if(world)return world;
 world=createWorld($('stage'),{onResize:()=>{resultsDirty=true;},onError:e=>{console.warn('Renderer:',e)}});
 return world;
}
function view(v){
 if(mode==='finished'&&v!==camera)resultsDirty=true;
 camera=v;pref.view=v;persist();
 const b=$('camera'),label=b.querySelector('span');if(label)label.textContent=v==='cockpit'?'Cockpit':'Chase';
 b.setAttribute('aria-label','Switch camera, currently '+v);
}
function endSwipe(){if(swipe){swipe=null;tilted.reset();}}
function clear(){keyboard.clear();pointers.clear();resetButton=false;endSwipe();document.querySelectorAll('[data-control]').forEach(b=>delete b.dataset.active)}
function syncSound(){
 const active=pref.sound&&(!audioAttempted||driverSound.enabled);
 $('sound').setAttribute('aria-pressed',String(active));
 $('sound').setAttribute('aria-label',active?'Mute engine sound':'Enable engine sound');
 text('sound',active?'Sound on':pref.sound?'Sound unavailable':'Sound off');
}
function warmAudio(){
 if(pref.sound){audioAttempted=true;driverSound.setEnabled(true);}
 syncSound();
}
function soundToggle(){
 pref.sound=!(pref.sound&&(!audioAttempted||driverSound.enabled));
 if(pref.sound)warmAudio();else driverSound.setEnabled(false);
 if(mode==='race'&&!rotationWaiting&&race)driverSound.set(race,true);
 syncSound();persist();
}
function syncHaptics(){
 const available=!!haptics.supported;
 hide('impactVibration',!available);
 $('impactVibration').setAttribute('aria-pressed',String(pref.haptics&&available));
 text('impactVibration',pref.haptics?'Vibration on':'Vibration off');
}
$('impactVibration').onclick=()=>{pref.haptics=!pref.haptics;haptics.setEnabled(pref.haptics);syncHaptics();persist();};
syncSound();syncHaptics();
function announce(t,s=1.4){notice=t;noticeFor=s;}
async function launch(){
 if(busy)return;busy=true;$('launch').disabled=true;allowPortrait=false;
 try{
  // Unlock AudioContext inside the Drive gesture, before any fullscreen call
  // or asynchronous scene loading. The garage itself never autoplays.
  if(race)driverSound.set(race,false);warmAudio();haptics.stop();if(handheld){tilted.start();immersive.enter();}
  clear();const t=specs();track=buildTrack(t);
  race=createRace(track,{carId:pref.car,difficulty:pref.difficulty,mode:pref.mode,laps:pref.laps,opponentCount:7,countdown:pref.mode==='race'?3:0});
  hide('failure',true);const renderer=makeWorld();
  await renderer.load(track,race.type);
  hide('fallbackBadge',!['canvas','2d','canvas2d','compatibility'].includes(String(renderer.backend).toLowerCase()));
  const m=shape(track.samples.map(p=>[p.x,p.z]));mapFit=m.fit;$('miniGlow').setAttribute('d',m.path);$('miniLine').setAttribute('d',m.path);
  hide('osmCredit',!['le-mans','barcelona'].includes(t.id));text('trackHud',t.shortName||t.name);text('raceMode',pref.mode==='race'?pref.difficulty.toUpperCase()+' / GRID':'PRACTICE');
  acc=0;oldCountdown=-1;notice='';noticeFor=0;lapStored=null;events=[];
  setMode('race');hud();view(pref.view);frameOld=performance.now();
 }catch(e){console.error(e);text('failure','The track could not load. Try another circuit or update your browser.');hide('failure',false);setMode('garage');}
 finally{busy=false;$('launch').disabled=false;}
}
function pause(){if(mode==='race'){setMode('paused');driverSound.set(race,false)}else if(mode==='paused'){warmAudio();setMode('race');acc=0;frameOld=performance.now()}}
$('launch').onclick=launch;$('restart').onclick=launch;$('pause').onclick=pause;$('resume').onclick=pause;
$('recover').onclick=()=>{if(mode==='paused')pause();if(mode==='race')resetButton=true};
$('garageBack').onclick=()=>{driverSound.set(race,false);setMode('garage')};$('camera').onclick=()=>view(camera==='chase'?'cockpit':'chase');$('sound').onclick=soundToggle;
const keys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','KeyR']);
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;
 if(e.code==='KeyC'&&!e.repeat&&mode!=='garage'){e.preventDefault();view(camera==='chase'?'cockpit':'chase');return}
 if(e.code==='Escape'&&(mode==='race'||mode==='paused')){e.preventDefault();if(!e.repeat)pause();return}
 if(mode!=='race')return;
 if(keys.has(e.code)){e.preventDefault();if(e.code==='KeyR'){if(!e.repeat)resetButton=true;}else keyboard.add(e.code);}
});addEventListener('keyup',e=>keyboard.delete(e.code));
addEventListener('blur',()=>{if(mode==='race')pause();else clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='race')pause();});
bindPedals(document.querySelectorAll('[data-control]'),pointers,{
 isDriving:()=>mode==='race'&&!rotationWaiting,
 onPress:()=>{if(pref.sound)warmAudio();}
});
$('stage').addEventListener('pointerdown',e=>{
 if(!touchUI()||mode!=='race'||rotationWaiting||tilted.status==='ready'||swipe)return;
 e.preventDefault();$('stage').setPointerCapture?.(e.pointerId);swipe={id:e.pointerId,x:e.clientX,value:0};
});
$('stage').addEventListener('pointermove',e=>{
 if(swipe?.id!==e.pointerId)return;
 swipe.value=clamp((e.clientX-swipe.x)/78,-1,1);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('stage').addEventListener(type,e=>{if(swipe?.id===e.pointerId)endSwipe()});
const has=(...a)=>a.some(v=>keyboard.has(v)||[...pointers.values()].includes(v));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function control(){
 let steer=Number(has('KeyD','ArrowRight','right'))-Number(has('KeyA','ArrowLeft','left')),
 throttle=Number(has('KeyW','ArrowUp','gas')),brake=Number(has('KeyS','ArrowDown','brake')),handbrake=has('Space');
 if(!steer&&touchUI())steer=swipe?.value??(tilted.value*(pref.invertTilt?-1:1));
 const g=navigator.getGamepads?.()?.find(p=>p?.connected);
 if(g){const a=g.axes?.[0]||0;if(Math.abs(a)>.13)steer=Math.sign(a)*((Math.abs(a)-.13)/.87)**1.22;throttle=Math.max(throttle,g.buttons?.[7]?.value||0,Number(!!g.buttons?.[0]?.pressed));brake=Math.max(brake,g.buttons?.[6]?.value||0,Number(!!g.buttons?.[1]?.pressed));handbrake=handbrake||!!g.buttons?.[2]?.pressed;}
 return {steer:clamp(steer,-1,1),throttle:clamp(throttle,0,1),brake:clamp(brake,0,1),handbrake,reset:resetButton};
}
function consume(){
 let strongest=null;
 for(const ev of race.events??[]){
  if(ev.type==='lap'){
   if(ev.valid===false)announce('LAP NOT COUNTED',1.8);
   else announce('LAP '+lap(ev.time),1.45);
  }else if(ev.type==='reset')announce('RESET · LAP INVALID',1.5);
  else if(ev.type==='collision'||ev.type==='barrier'){
   if(!strongest||(ev.impact||0)>(strongest.impact||0))strongest=ev;
  }
 }
 if(strongest){
  const wall=strongest.type==='barrier';
  announce(wall?'BARRIER CONTACT':'CAR CONTACT',wall?.68:.55);
  driverSound.impact(strongest.impact,strongest.type);
  if(pref.haptics)haptics.handle(strongest);
 }
 if(race.events)race.events.length=0;
 if(Number.isFinite(race.bestLap)&&race.bestLap>0&&race.bestLap!==lapStored){
  lapStored=race.bestLap;const k=recordKey();if(!records[k]||race.bestLap<records[k]){records[k]=race.bestLap;persist();}
 }
}
function hud(){
 if(!race)return;const p=race.player;
 text('position',race.mode==='practice'?'–':race.position+' / '+(race.opponents.length+1));
 text('lapsHud',race.mode==='practice'?race.currentLap+' / ∞':Math.min(race.currentLap,race.laps)+' / '+race.laps);
 text('clockHud',lap(race.lapTime));text('speed',String(Math.round(Math.max(0,p.speed*3.6))).padStart(3,'0'));text('gear',p.gear||'N');
 width('rpm',p.rpm/race.type.redline);width('gasBar',p.throttle);width('brakeBar',p.brake);
 text('lastHud',race.lastLap==null?'LAST —':race.lastLapValid===false?'LAST INVALID':'LAST '+lap(race.lastLap));
 tiltUI();
 text('raceNotice',race.wrongWay?(touchUI()?'WRONG WAY · PAUSE → RESET CAR':'WRONG WAY · PRESS R'):noticeFor>0?notice:p.offroad?'OFF TRACK':race.lapInvalid?'LAP INVALID':'');dots();
}
function tick(now){
 requestAnimationFrame(tick);const dt=Math.min(.085,Math.max(0,(now-frameOld)/1000));frameOld=now;
 if(!race||mode==='garage'||busy||(mode==='finished'&&!resultsDirty))return;
 if(mode==='race'&&!rotationWaiting){
  acc+=dt;const input=control(),STEP=1/120;
  while(acc>=STEP&&!race.finished){stepRace(race,input,STEP);acc-=STEP;resetButton=false;input.reset=false;}
  consume();noticeFor=Math.max(0,noticeFor-dt);driverSound.set(race);
  const c=Math.ceil(race.countdown);
  if(c!==oldCountdown){if(c>0){text('raceSignal',c);}else if(oldCountdown>0){text('raceSignal','GO');}else text('raceSignal','');oldCountdown=c;}
  if(c===0&&race.time>1.15)text('raceSignal','');
  if(race.finished){text('raceSignal','');setMode('finished');driverSound.set(race,false);}
 }
 // Keep the last frame under the results panel. Resize and view changes
 // invalidate it; the RAF callback otherwise exits before any scene/HUD work.
 if(mode==='finished'){resultsDirty=false;nextUI=0;}
 if(mode==='race'||mode==='finished')world.render(race,camera,{dt,quality:touchUI()?'balanced':'high',guide:['easy','normal'].includes(race.difficulty)});
 nextUI-=dt;if(nextUI<=0){nextUI=.055;hud();}
}
requestAnimationFrame(tick);
