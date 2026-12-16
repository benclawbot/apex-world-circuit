// Input and fullscreen adapters. No device samples leave the browser.
const rad=Math.PI/180,limit=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>((n+180)%360+360)%360-180;
export function screenRoll({angle=0,beta,gamma,gravityX,gravityY}){
 const a=angle*rad;
 if(Number.isFinite(gravityX)&&Number.isFinite(gravityY)){
  const x=gravityX*Math.cos(a)-gravityY*Math.sin(a);
  return Math.asin(limit(x/9.80665,-1,1))/rad;
 }
 if(!Number.isFinite(beta)||!Number.isFinite(gamma))return null;
 return wrap(gamma*Math.cos(a)+beta*Math.sin(a));
}
export function tiltValue(roll,center,{dead=2,range=23}={}){
 if(!Number.isFinite(roll)||!Number.isFinite(center))return 0;
 const d=wrap(roll-center),u=limit((Math.abs(d)-dead)/(range-dead),0,1);
 return Math.sign(d)*Math.pow(u,1.18);
}
export function createTilt(host,readAngle,now=()=>performance.now()){
 let value=0,center=null,angle=null,seen=-Infinity,active=false,eligible=false,settled=false,source='both',latest=null;
 let status='idle',pending=null;
 const feed=sample=>{
  if(!active||!eligible)return;
  const a=readAngle(),r=screenRoll({angle:a,...sample});
  if(r===null)return;
  if(a!==angle||center===null||now()-seen>1250){angle=a;center=r;value=0;}
  latest=r;seen=now();status='ready';value+=(tiltValue(r,center)-value)*.42;
 };
 let lastOrientation=-Infinity;
 const orient=e=>{if(source==='motion'||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;lastOrientation=now();feed({beta:e.beta,gamma:e.gamma});};
 const motion=e=>{if(source==='orientation'||(source==='both'&&now()-lastOrientation<300))return;const g=e.accelerationIncludingGravity;if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.y))return;feed({gravityX:g.x,gravityY:g.y});};
 function start({retry=false}={}){
  if(!host)return Promise.resolve(false);
  active=true;center=null;seen=-Infinity;latest=null;value=0;
  if(pending)return pending;
  if(settled&&(!retry||eligible)){
   if(eligible)status='waiting';
   return Promise.resolve(eligible);
  }
  const dm=host.DeviceMotionEvent,doe=host.DeviceOrientationEvent;
  if(!dm&&!doe){status='unavailable';settled=true;return Promise.resolve(false);}
  const ctor=typeof doe?.requestPermission==='function'?doe:typeof dm?.requestPermission==='function'?dm:null;
  source=ctor===dm&&ctor?'motion':ctor===doe&&ctor?'orientation':'both';
  if(!start.bound){host.addEventListener('devicemotion',motion,{passive:true});host.addEventListener('deviceorientation',orient,{passive:true});start.bound=true;}
  if(!ctor){eligible=true;status='waiting';settled=true;return Promise.resolve(true);}
  status='permission';
  const finish=result=>{
   eligible=result==='granted';settled=true;
   status=eligible?'waiting':'denied';
   return eligible;
  };
  // Invoke the browser API now, while the click still carries user activation.
  try{pending=Promise.resolve(ctor.requestPermission())
    .then(finish,()=>finish('denied')).finally(()=>{pending=null;});
   return pending;
  }catch{return Promise.resolve(finish('denied'));}
 }
 return {start,stop(){active=false;value=0},
  reset(){center=this.status==='ready'?latest:null;value=0;},
  get value(){return this.status==='ready'?value:0;},
  get status(){return active&&status==='ready'&&now()-seen>1250?'waiting':status;}};
}
export function createImmersive(doc,display,node){
 let owned=false;
 return {
  enter(){
   let p=Promise.resolve();
   try{
    if(!doc.fullscreenElement&&typeof node.requestFullscreen==='function')p=Promise.resolve(node.requestFullscreen({navigationUI:'hide'})).then(()=>{owned=doc.fullscreenElement===node});
   }catch{}
   return p.catch(()=>{}).then(async()=>{try{await display?.orientation?.lock?.('landscape');}catch{}});
  },
  leave(){
   try{display?.orientation?.unlock?.()}catch{}
   if(owned&&doc.fullscreenElement===node){try{Promise.resolve(doc.exitFullscreen?.()).catch(()=>{})}catch{}}
   owned=false;
  }
 };
}
