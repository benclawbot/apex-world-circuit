import {makeBarriers,sweepCar,BODY} from './barriers.mjs';
export {barrierLoops} from './barriers.mjs';
// SI units throughout: +z along yaw zero, positive steer turns toward +x.
const TAU=Math.PI*2,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(x,m)=>(x%m+m)%m,ang=x=>mod(x+Math.PI,TAU)-Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const cubic=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
export const CAR_TYPES={
 f1:{id:'f1',name:'Formula One',about:'Single-seater · maximum aero load and braking.',spec:'800 kg · 8 speeds',mass:800,gears:8,topSpeed:352,accel:15.8,braking:38,grip:15.5,aero:.0027,redline:15000},
 lmp:{id:'lmp',name:'Le Mans Prototype',about:'Endurance prototype · stable aero platform and long gearing.',spec:'1,030 kg · 7 speeds',mass:1030,gears:7,topSpeed:335,accel:12.5,braking:29,grip:14.1,aero:.00165,redline:9000},
 gt3:{id:'gt3',name:'GT3',about:'Grand tourer · mechanical grip, slower weight transfer and earlier braking.',spec:'1,310 kg · 6 speeds',mass:1310,gears:6,topSpeed:289,accel:9.8,braking:21,grip:12.6,aero:.00086,redline:8500}
};
export const DIFFICULTIES=Object.fromEntries([
 ['easy','Easy','Strong stability assist; forgiving competition.',.74,.92],
 ['normal','Normal','Balanced assist and club-racing pace.',.84,.67],
 ['hard','Hard','Reduced stability assist; fast rivals.',.93,.37],
 ['expert','Expert','Minimal stability assist; qualifying pace.',.99,.12]
].map(([id,name,about,pace,assist])=>[id,{id,name,label:name,about,spec:about,pace,assist}]));
export function buildTrack(spec){
 const pts=[];for(const p of spec.points){if(!pts.length||Math.hypot(p[0]-pts.at(-1)[0],p[1]-pts.at(-1)[1])>.000001)pts.push(p);}
 if(pts.length>1&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<.000001)pts.pop();
 if(pts.length<3)throw Error('A closed circuit requires at least three distinct points');
 const dense=[],cum=[0];let len=0;
 for(let i=0;i<pts.length;i++){const [a,b,c,d]=[-1,0,1,2].map(o=>pts[mod(i+o,pts.length)]);for(let j=0;j<8;j++){const p=[0,1].map(k=>cubic(a[k],b[k],c[k],d[k],j/8));if(dense.length){len+=Math.hypot(p[0]-dense.at(-1)[0],p[1]-dense.at(-1)[1]);cum.push(len);}dense.push(p);}}
 dense.push(dense[0]);len+=Math.hypot(dense.at(-2)[0]-dense[0][0],dense.at(-2)[1]-dense[0][1]);cum.push(len);
 const length=spec.lengthKm*1000||len,scale=length/len,N=Math.max(120,Math.ceil(length/3)),spacing=length/N,width=spec.width||14;
 const elevation=[...(spec.elevation||[])].filter(p=>Array.isArray(p)&&p.length>=2).sort((a,b)=>a[0]-b[0]);
 function elev(t){if(elevation.length<2)return elevation[0]?.[1]||0;let i=elevation.findIndex(p=>p[0]>t);if(i<0)i=0;let [t0,h0]=elevation[mod(i-1,elevation.length)],[t1,h1]=elevation[i];if(t1<=t0)t1+=1;if(t<t0)t+=1;const q=cl((t-t0)/(t1-t0||1),0,1);return lerp(h0,h1,q*q*(3-2*q));}
 const samples=[];let j=0;const bounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 for(let i=0;i<N;i++){const v=i/N*len;while(j+1<cum.length-1&&cum[j+1]<v)j++;const t=(v-cum[j])/(cum[j+1]-cum[j]||1),x=(lerp(dense[j][0],dense[j+1][0],t)-dense[0][0])*scale,z=(lerp(dense[j][1],dense[j+1][1],t)-dense[0][1])*scale;
 samples.push({x,z,y:elev(i/N),s:i*spacing});bounds.minX=Math.min(bounds.minX,x);bounds.maxX=Math.max(bounds.maxX,x);bounds.minZ=Math.min(bounds.minZ,z);bounds.maxZ=Math.max(bounds.maxZ,z);}
 for(let i=0;i<N;i++){const a=samples[mod(i-1,N)],b=samples[mod(i+1,N)],p=samples[i];p.yaw=Math.atan2(b.x-a.x,b.z-a.z);p.dx=Math.sin(p.yaw);p.dz=Math.cos(p.yaw);p.grade=(b.y-a.y)/(2*spacing);}
 for(let i=0;i<N;i++)samples[i].curvature=ang(samples[mod(i+1,N)].yaw-samples[mod(i-1,N)].yaw)/(2*spacing);
 function sampleAt(s){s=mod(s,length);const idx=s/spacing,i=Math.min(N-1,Math.floor(idx)),a=samples[i],b=samples[(i+1)%N],t=idx-i,yaw=a.yaw+ang(b.yaw-a.yaw)*t;
 return {s,x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(a.y,b.y,t),yaw,dx:Math.sin(yaw),dz:Math.cos(yaw),curvature:lerp(a.curvature,b.curvature,t),grade:lerp(a.grade,b.grade,t)};}
 // Project locally so close hairpins and overpasses cannot jump between sectors.
 function project(x,z,hint){const index=Math.round(mod(hint,length)/spacing);let best=Infinity,ans=0;
 for(let o=-9;o<=9;o++){const i=mod(index+o,N),a=samples[i],b=samples[(i+1)%N],dx=b.x-a.x,dz=b.z-a.z,t=cl(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),r=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2;if(r<best){best=r;ans=(i+t)*spacing;}}
 const p=sampleAt(ans);p.offset=(x-p.x)*p.dz-(z-p.z)*p.dx;return p;}
 const track={...spec,spec,width,length,bounds,samples,spacing,sampleAt,project};track.barriers=makeBarriers(track);return track;
}
function place(c,t,s,offset){const p=t.sampleAt(s);Object.assign(c,{s:mod(s,t.length),x:p.x+p.dz*offset,y:p.y,z:p.z-p.dx*offset,yaw:p.yaw,heading:p.yaw,offset,offroad:false});}
function actor(t,id,s,offset,carId){const c={id,carId,speed:0,steer:0,throttle:0,brake:0,gear:1,rpm:CAR_TYPES[carId].redline*.18,slip:0,travel:s,resetCooldown:0,offTime:0};place(c,t,s,offset);return c;}
export function createRace(track,{carId='f1',difficulty='normal',mode='race',laps=3,seed=1,opponentCount=5,countdown=3}={}){
 if(!CAR_TYPES[carId])carId='f1';if(!DIFFICULTIES[difficulty])difficulty='normal';const race=mode!=='practice',n=race?cl(Math.trunc(opponentCount),0,12):0;
 const player=actor(track,'player',0,race?track.width*.16:0,carId),opponents=[];for(let i=0;i<n;i++){const s=(n-i)*9,side=(i%2?1:-1)*track.width*.18,c=actor(track,i,s,side,carId);c.lane=side;c.phase=mod((seed+i*437)*.618,TAU);opponents.push(c);}
 return {track,carId,type:CAR_TYPES[carId],difficulty,mode:race?'race':'practice',player,opponents,time:0,lapTime:0,currentLap:1,laps:cl(Math.trunc(laps)||3,1,99),lastLap:null,bestLap:null,position:n+1,countdown:Math.max(0,countdown),finished:false,lapInvalid:false,invalidLap:false,wrongWay:false,checkpoint:1,lapStart:0,finishTime:null,sector:1,events:[],resetHeld:false,lastLapValid:null,lastSector:null,sectorStart:0};
}
function motor(c,t){const v=c.speed,V=t.topSpeed/3.6;
 const bands=({6:[0,.18,.31,.46,.63,.80,1.03],7:[0,.16,.27,.39,.52,.66,.82,1.03],8:[0,.15,.24,.34,.45,.57,.71,.85,1.03]})[t.gears];
 let g=c.gear||1;while(g<t.gears&&v>V*bands[g])g++;while(g>1&&v<V*bands[g-1]*.92)g--;if(g>c.gear)c.shiftTime=.11;c.gear=g;c.rpm=Math.round(t.redline*cl(g===1?.19+.79*v/(V*bands[g]):.72+.26*(v/V-bands[g-1])/(bands[g]-bands[g-1]),.18,1));}
function evt(r,type,extra={}){r.events.push({type,...extra});if(r.events.length>48)r.events.shift();}
// Resolve the two oriented car bodies on their common piece of road. Gate by local lap
// distance (not race order, so lapped rivals work) and by height at figure-eight crossings.
function opponentContact(r,c,ai,avx,avz){
 const t=r.track,dx=c.x-ai.x,dz=c.z-ai.z,ds=Math.abs(mod(c.s-ai.s+t.length/2,t.length)-t.length/2);
 if(ds>11||Math.abs(c.y-ai.y)>2.5||dx*dx+dz*dz>66){ai.inContact=false;return;}
 const py=Math.sin(c.yaw),pz=Math.cos(c.yaw),ay=Math.sin(ai.yaw),az=Math.cos(ai.yaw);
 const [pw,pl]=BODY[c.carId]||BODY.f1,[aw,al]=BODY[ai.carId]||BODY.f1;
 let best=Infinity,nx=0,nz=0;
 for(const [x,z] of [[py,pz],[pz,-py],[ay,az],[az,-ay]]){
  const signed=dx*x+dz*z;
  const pen=pl*Math.abs(py*x+pz*z)+pw*Math.abs(pz*x-py*z)+al*Math.abs(ay*x+az*z)+aw*Math.abs(az*x-ay*z)-Math.abs(signed);
  if(pen<best){best=pen;const dir=signed>=0?1:-1;nx=x*dir;nz=z*dir;}
 }
 if(best<-.35){ai.inContact=false;return;}if(best<0)return;
 const vx=Math.sin(c.heading)*c.speed,vz=Math.cos(c.heading)*c.speed;
 const closing=Math.max(0,(avx-vx)*nx+(avz-vz)*nz);
 if(closing>1.35&&!ai.inContact&&r.time>=(ai.nextContact||0)){evt(r,'collision',{impact:closing,opponent:ai.id});ai.inContact=true;ai.nextContact=r.time+.32;}
 // Apply a bounded, mostly inelastic equal-mass impulse. AI retains its traffic controller.
 if(closing>.03){const impulse=Math.min(22,closing*.51),ux=vx+impulse*nx,uz=vz+impulse*nz;
  c.speed=Math.min(r.type.topSpeed/3.6*1.02,Math.hypot(ux,uz));if(c.speed>.35)c.heading=Math.atan2(ux,uz);
  ai.speed=cl(ai.speed-impulse*(ay*nx+az*nz),0,r.type.topSpeed/3.6);}
 // Split penetration and sweep both bodies through the same walls used in ordinary driving.
 const push=Math.min(1.05,best+.012),px=c.x,pz0=c.z;
 sweepCar(t,c,nx*push*.50,nz*push*.50);const used=(c.x-px)*nx+(c.z-pz0)*nz;
 sweepCar(t,ai,-nx*(push-used),-nz*(push-used));
 for(const car of [c,ai]){const q=t.project(car.x,car.z,car.s),dist=mod(q.s-car.s+t.length/2,t.length)-t.length/2;car.s=q.s;car.travel+=dist;car.y=q.y;car.offset=q.offset;car.offroad=Math.abs(q.offset)>t.width*.5;}
}
function tick(r,input,dt){
 if(r.finished)return;if(r.countdown>0){r.countdown=Math.max(0,r.countdown-dt);return;}
 const c=r.player,t=r.track,car=r.type,skill=DIFFICULTIES[r.difficulty],before=c.travel;
 r.time+=dt;r.lapTime=r.time-r.lapStart;c.resetCooldown=Math.max(0,c.resetCooldown-dt);
 if(input.reset&&!r.resetHeld&&c.resetCooldown<=0){place(c,t,c.s,0);c.speed=0;c.slip=0;c.steer=0;c.resetCooldown=1;r.lapInvalid=true;evt(r,'reset');}r.resetHeld=!!input.reset;
 c.throttle=cl(Number(input.throttle)||0,0,1);c.brake=cl(Number(input.brake)||0,0,1);const steer=cl(Number(input.steer)||0,-1,1);
 c.steer+=(steer-c.steer)*(1-Math.exp(-dt*(car.id==='gt3'?6.5:8.5)));const v=c.speed,vmax=car.topSpeed/3.6,trackInfo=t.sampleAt(c.s),off=c.offroad;
 c.shiftTime=Math.max(0,(c.shiftTime||0)-dt);const traction=off?.43:1,limit=(car.grip+car.aero*v*v)*traction,accel=car.accel*c.throttle*(c.shiftTime>0?.32:1)*(1-.67*cl(v/vmax,0,1))*traction;
 // Novice lift/brake assist looks into the turn; hard/expert never override the brakes.
 if((r.difficulty==='easy'||r.difficulty==='normal')&&v>12&&!off){const preview=t.sampleAt(c.s+v*(r.difficulty==='easy'?1.1:.7)),cornerSpeed=Math.sqrt(limit/Math.max(.0001,Math.abs(preview.curvature))),extra=v-cornerSpeed*(r.difficulty==='easy'?1.02:1.16);
  if(extra>0)c.brake=Math.max(c.brake,cl(extra*.055,0,r.difficulty==='easy'?.48:.13));}
 const braking=c.brake*Math.min(car.braking,car.grip*1.15+v*v*car.aero*1.85)*(off?.60:1)+(input.handbrake?7:0);
 c.speed=cl(v+(accel-braking-.23-(car.accel*.33-.23)*(v/vmax)**2-(off?1.3+.005*v*v:0)-9.81*trackInfo.grade)*dt,0,vmax*1.02);
 const demand=Math.tan(c.steer*.56/(1+v*.026))*v*v/3.1, budget=limit*(1-.34*c.brake)*(input.handbrake?.63:1),lat=cl(demand,-budget,budget);
 const oldYaw=c.yaw;c.yaw=ang(c.yaw-lat/Math.max(v,1.4)*dt*(input.handbrake?1.33:1));
 const excess=cl((Math.abs(demand)-budget)/Math.max(budget,1),0,1);
 c.slip+=(cl(excess*(.48-.20*skill.assist)+(input.handbrake?.44:0),0,.95)-c.slip)*(1-Math.exp(-6*dt));
 c.heading=ang(c.heading+ang(c.yaw-c.heading)*(1-Math.exp(-dt*(8+skill.assist*5)*(1-.72*c.slip))));
 const vx=Math.sin(c.heading)*c.speed,vz=Math.cos(c.heading)*c.speed;
 const rail=sweepCar(t,c,vx*dt,vz*dt,oldYaw);
 if(rail){const vn=vx*rail.nx+vz*rail.nz;if(vn<0){const impact=-vn,along=vx*rail.tx+vz*rail.tz,dir=Math.abs(along)>1?Math.sign(along):Math.cos(c.yaw)*rail.tz+Math.sin(c.yaw)*rail.tx>=0?1:-1;
  c.speed=Math.abs(along)*Math.max(.70,.993-impact*.004);c.heading=Math.atan2(rail.tx*dir,rail.tz*dir);c.yaw=ang(c.yaw+ang(c.heading-c.yaw)*(impact>3?.46:.12));sweepCar(t,c,0,0);if(impact>2)evt(r,'barrier',{impact,side:rail.side});}
 }
 const pr=t.project(c.x,c.z,c.s),ds=mod(pr.s-c.s+t.length/2,t.length)-t.length/2;c.s=pr.s;c.travel+=ds;c.offset=pr.offset;c.y=pr.y;c.offroad=Math.abs(pr.offset)>t.width*.5;
 c.offTime=c.offroad?c.offTime+dt:0;if(c.offTime>.75||Math.abs(pr.offset)>t.width*.61)r.lapInvalid=true;
 motor(c,car);r.wrongWay=c.speed>3&&Math.cos(ang(c.heading-pr.yaw))<-.42;r.invalidLap=r.lapInvalid;
 for(const ai of r.opponents){
  const a=t.sampleAt(ai.s),v=ai.speed,pace=skill.pace*(.985+.018*Math.sin(ai.phase)),grip=(car.grip+car.aero*v*v)*pace,brakes=car.braking*.66*pace;
  let target=vmax*pace;for(let i=0;i<=5;i++){const look=5+i*(6+.25*v),q=t.sampleAt(ai.s+look),corner=Math.sqrt(grip/Math.max(.0005,Math.abs(q.curvature)));target=Math.min(target,Math.sqrt(corner*corner+2*brakes*Math.max(0,look-5)));}
  const gap=ai.travel-c.travel;target*=1+cl(-gap/7000,-.025,.025);ai.throttle=target>v?1:0;ai.brake=target<v-.4?1:0;
  ai.speed=cl(v+cl(target-v,-brakes*dt,car.accel*(1-.75*v/vmax)*dt),0,vmax);
  let lane=ai.lane*.65+Math.sin(ai.s*.007+ai.phase)*t.width*.07-Math.sign(a.curvature)*Math.min(Math.abs(a.curvature)*35,1)*t.width*.12;
  // Give a leading vehicle room. Chase a free lane, or lift if alongside traffic boxes it in.
  let lead=null,headway=19;for(const other of [c,...r.opponents]){if(other===ai)continue;const delta=other.travel-ai.travel;if(delta>0&&delta<headway&&Math.abs(other.offset-ai.offset)<2.7){lead=other;headway=delta;}}
  if(lead&&ai.speed>=lead.speed-.5){const avoid=(lead.offset>0?-1:1)*t.width*.28;
   const clear=!r.opponents.some(o=>o!==ai&&o!==lead&&Math.abs(o.travel-ai.travel)<7&&Math.abs(o.offset-avoid)<2.2);
   if(clear)lane=avoid;if((!clear||headway<5)&&ai.speed>lead.speed){ai.speed=Math.max(lead.speed,ai.speed-brakes*dt);ai.brake=1;ai.throttle=0;}}
  lane=cl(lane,-t.width*.3,t.width*.3);
  const oldX=ai.x,oldZ=ai.z,delta=ai.speed*dt;ai.travel+=delta;place(ai,t,ai.s+delta,lerp(ai.offset,lane,Math.min(1,dt*1.8)));ai.steer=cl(-a.curvature*12,-1,1);motor(ai,car);
  opponentContact(r,c,ai,(ai.x-oldX)/dt,(ai.z-oldZ)/dt);
 }
 r.position=1+r.opponents.filter(o=>o.travel>c.travel).length;
 const target=r.checkpoint*t.length/4;if(c.travel>=target&&before<target){const crossed=r.time-dt*(c.travel-target)/(c.travel-before||1);r.lastSector=crossed-r.sectorStart;r.sectorStart=crossed;evt(r,'sector',{sector:r.sector,time:r.lastSector});r.checkpoint++;
 if((r.checkpoint-1)%4===0){const now=r.time-dt*(c.travel-target)/(c.travel-before||1);const lap=now-r.lapStart;r.lastLap=lap;r.lastLapValid=!r.lapInvalid;
 if(!r.lapInvalid&&(!r.bestLap||lap<r.bestLap))r.bestLap=lap;evt(r,'lap',{lap:r.currentLap,time:lap,valid:!r.lapInvalid});r.lapStart=now;r.lapTime=r.time-now;r.lapInvalid=false;r.invalidLap=false;
 if(r.mode==='race'&&r.currentLap>=r.laps){r.finished=true;r.finishTime=now;evt(r,'finish',{position:r.position});}else r.currentLap++;
 }}r.sector=(r.checkpoint-1)%4+1;
}
export function stepRace(r,input={},dt=1/120){if(!Number.isFinite(dt)||dt<=0)return r;dt=Math.min(.12,dt);const steps=Math.ceil(dt/(1/120)-1e-9);for(let i=0;i<steps;i++)tick(r,input,dt/steps);return r;}
