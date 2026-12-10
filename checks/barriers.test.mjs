import assert from 'node:assert/strict';
import {CIRCUITS} from '../dist/circuits.mjs';
import {buildTrack,barrierLoops,createRace,stepRace} from '../dist/race.mjs';
import {BODY,sweepCar} from '../dist/barriers.mjs';
const along=(x,z,a)=>x*a.tx+z*a.tz, dist=(x,z,a)=>(x-a.x)*a.nx+(z-a.z)*a.nz;
let trials=0;
for(const spec of CIRCUITS){
 const t=buildTrack(spec),loops=barrierLoops(t);
 for(const path of loops){assert.equal(path.length,t.samples.length);for(const a of path){assert(a.len>0&&a.len<16);assert(Math.abs(a.nx*a.tx+a.nz*a.tz)<1e-8);}
  const ids=[0,path.length-1,Math.floor(path.length*.333),Math.floor(path.length*.55),Math.floor(path.length*.78)];for(const i of ids){
   const a=path[i],p=t.samples[i];if(Math.abs(p.curvature)>.035)continue;
   for(const yawOffset of [0,.5,Math.PI/2])for(const carId of ['f1','lmp','gt3']){
    const yaw=Math.atan2(a.tx,a.tz)+yawOffset,fx=Math.sin(yaw),fz=Math.cos(yaw),[w,h]=BODY[carId];
    const support=Math.abs(fx*a.nx+fz*a.nz)*h+Math.abs(fz*a.nx-fx*a.nz)*w;
    const c={x:a.x+a.tx*a.len*.5+a.nx*(support+1.7),z:a.z+a.tz*a.len*.5+a.nz*(support+1.7),s:a.s,y:a.y,carId,yaw};
    assert(sweepCar(t,c,-a.nx*70,-a.nz*70),spec.id+' detects high-speed sweep');
    // Finite face vs oriented footprint, checked independently by clipping each nearby
    // segment against an inset rectangle. Curved faces can deflect a long sweep sideways.
    for(let q=-24;q<=24;q++){const e=path[(i+q+path.length)%path.length];let lo=0,hi=1;
     for(const [ax,az,rad] of [[fx,fz,h-.025],[fz,-fx,w-.025]]){const u=(e.x-c.x)*ax+(e.z-c.z)*az,v=e.len*(e.tx*ax+e.tz*az);
      if(Math.abs(v)<1e-9){if(Math.abs(u)>rad){hi=-1;break;}}else{const t1=(-rad-u)/v,t2=(rad-u)/v;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}}
     assert(lo>hi,spec.id+' no steel intersects body');}
    const nearest=t.project(c.x,c.z,a.s);assert(Math.abs(nearest.offset)<t.width*.5+7.12,spec.id+' remained inside');trials++;
   }}}
}
const t=buildTrack(CIRCUITS.find(v=>v.id==='le-mans')),r=createRace(t,{countdown:0,opponentCount:0}),a=t.barriers.left[0],p=t.samples[0],c=r.player;
Object.assign(c,{x:a.x+a.nx*4,z:a.z+a.nz*4,y:a.y,yaw:Math.atan2(-a.nx,-a.nz),heading:Math.atan2(-a.nx,-a.nz),s:0,speed:92,offroad:true});
for(let i=0;i<6;i++)stepRace(r,{throttle:1},.12);
assert(r.events.some(e=>e.type==='barrier'&&e.impact>30),'phone-sized frame spike produces impact');assert(c.speed<25,'head-on impact scrubs speed');assert(r.lapInvalid);assert.equal(r.checkpoint,1);
stepRace(r,{reset:true},.02);assert(!c.offroad&&Math.abs(c.offset)<1);for(let i=0;i<200;i++)stepRace(r,{throttle:1});assert(c.speed>12,'recover and drive');
console.log(trials+' steer-dependent swept car/barrier contacts across 24 circuits, wrap, rail ends, 70m tunnelling and Le Mans impact recovery passed.');
