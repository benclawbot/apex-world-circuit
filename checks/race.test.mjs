import assert from 'node:assert/strict';
import {buildTrack,createRace,stepRace,CAR_TYPES,DIFFICULTIES} from '../dist/race.mjs';
const oval=buildTrack({id:'fixture',name:'Test Ring',points:Array.from({length:80},(_,i)=>[108*Math.cos(i*2*Math.PI/80),80*Math.sin(i*2*Math.PI/80)]),lengthKm:.6,width:15,elevation:[[0,0],[.3,3],[.7,-2],[1,0]]});
assert(Math.hypot(oval.sampleAt(0).x-oval.sampleAt(600).x,oval.sampleAt(0).z-oval.sampleAt(600).z)<1e-6);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
function pilot(r){const c=r.player,t=r.track,q=t.sampleAt(c.s+4.5+c.speed*.22);const target=Math.atan2(q.x-c.x,q.z-c.z),e=angle(target-c.yaw);
 let goal=50;for(let d=0;d<=112;d+=3){const k=Math.abs(t.sampleAt(c.s+d).curvature);goal=Math.min(goal,Math.sqrt(6/Math.max(.00001,k)+11*Math.max(d-10,0)));}
 return {steer:cl(-e*(2+c.speed*.025),-1,1),throttle:c.speed<goal?1:0,brake:c.speed>goal+1?.65:0};}
function drive(t,opts={}){const r=createRace(t,{mode:'race',opponentCount:0,countdown:0,laps:1,...opts});for(let n=0;n<120*600&&!r.finished;n++){stepRace(r,pilot(r),1/120);}return r;}
const a=drive(oval),b=drive(oval);assert(a.finished);assert.equal(a.bestLap,b.bestLap);assert(a.lastLapValid);assert(a.bestLap>4);assert.equal(a.checkpoint,5);console.log('Clean closed-loop lap:',a.bestLap.toFixed(3),'s.');
const straight=buildTrack({points:[[0,0],[0,1000],[1000,1000],[1000,0]],lengthKm:4,width:14});
for(const id of Object.keys(CAR_TYPES)){const r=createRace(straight,{carId:id,mode:'practice',countdown:0});for(let i=0;i<180;i++)stepRace(r,{throttle:1});const initial=r.player.speed;
for(let i=0;i<100;i++)stepRace(r,{brake:1});assert(r.player.speed<initial);assert(r.player.rpm>0);}
const grid= createRace(oval,{countdown:.1});for(let i=0;i<6;i++)stepRace(grid,{throttle:1});assert.equal(grid.player.speed,0);assert.equal(grid.time,0);assert(grid.opponents.length);
const p=createRace(oval,{mode:'practice',countdown:0});stepRace(p,{reset:true});assert(p.lapInvalid);assert(!p.opponents.length);assert.equal(Object.keys(DIFFICULTIES).length,4);
const reverse=createRace(oval,{mode:'practice',countdown:0});reverse.player.heading=reverse.player.yaw+=Math.PI;reverse.player.speed=15;stepRace(reverse,{});assert(reverse.wrongWay);assert.equal(reverse.checkpoint,1);
const dirty=createRace(oval,{opponentCount:0,countdown:0,laps:1});stepRace(dirty,{reset:true});for(let i=0;!dirty.finished&&i<120*100;i++)stepRace(dirty,pilot(dirty));assert(dirty.finished);assert.equal(dirty.bestLap,null);assert.equal(dirty.lastLapValid,false);
const right=createRace(oval,{mode:'practice',countdown:0});right.player.speed=20;const yaw=right.player.yaw;for(let j=0;j<30;j++)stepRace(right,{steer:1});assert(angle(right.player.yaw-yaw)<0,'physical right agrees with cockpit right');
const easy=createRace(oval,{difficulty:'easy',countdown:0}),hard=createRace(oval,{difficulty:'expert',countdown:0});for(let j=0;j<750;j++){stepRace(easy,{});stepRace(hard,{})}assert(hard.opponents[0].travel>easy.opponents[0].travel);
const {CIRCUITS}=await import('../dist/circuits.mjs');const testCircuits=process.env.RACE_ALL_CIRCUITS==='1'?CIRCUITS:[CIRCUITS.find(c=>c.id==='monza')||CIRCUITS[0]];
for(const spec of testCircuits){const real=drive(buildTrack(spec));assert(real.finished,'autopilot finishes '+spec.name);assert(real.bestLap,spec.name+' lap should be clean');console.log(spec.name+' clean lap:',real.bestLap.toFixed(2),'s.');}
console.log('Determinism, grid countdown, class drivetrains, wrong-way, reset validity, checkpoint timing and practice/race verified.');
const speeds=[];
for(const id of ['f1','lmp','gt3']){const r=createRace(straight,{carId:id,mode:'practice',countdown:0});for(let i=0;i<120;i++)stepRace(r,{throttle:1});speeds.push(r.player.speed);}
assert(speeds[0]>speeds[1]&&speeds[1]>speeds[2]);
const surface=createRace(oval,{mode:'practice',countdown:0});const sp=oval.sampleAt(0);
surface.player.x+=sp.dz*oval.width*.7;surface.player.z-=sp.dx*oval.width*.7;stepRace(surface,{throttle:1});assert(surface.player.offroad&&surface.lapInvalid);stepRace(surface,{reset:true});assert(!surface.player.offroad);
const neverCut=createRace(oval,{mode:'practice',countdown:0});const across=oval.sampleAt(oval.length*.52);neverCut.player.x=across.x;neverCut.player.z=across.z;for(let i=0;i<100;i++)stepRace(neverCut,{});assert.equal(neverCut.currentLap,1);assert.equal(neverCut.bestLap,null);
console.log('Class acceleration ordering, track limits, anti-shortcut and reset recovery verified.');
