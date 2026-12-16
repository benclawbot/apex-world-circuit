import assert from 'node:assert/strict';
import {screenRoll,tiltValue,createTilt,createImmersive} from '../dist/apex-mobile.mjs';
assert.equal(screenRoll({angle:0,beta:45,gamma:15}),15);
assert(Math.abs(screenRoll({angle:90,beta:19,gamma:8})-19)<.01);
assert(Math.abs(screenRoll({angle:270,beta:19,gamma:8})+19)<.01);
assert(Math.abs(screenRoll({angle:90,gravityX:0,gravityY:-4.903325})-30)<.01);
assert.equal(tiltValue(15,14),0);assert.equal(tiltValue(45,0),1);assert.equal(tiltValue(-45,0),-1);
let t=0, angle=0, asked=0;
const listeners={},host={addEventListener(k,f){listeners[k]=f},DeviceOrientationEvent:{requestPermission(){asked++;return Promise.resolve('granted')}}};
const tilt=createTilt(host,()=>angle,()=>t);assert.equal(await tilt.start(),true);assert.equal(asked,1);
listeners.deviceorientation({beta:46,gamma:5});assert.equal(tilt.status,'ready');assert.equal(tilt.value,0);
listeners.deviceorientation({beta:46,gamma:17});assert(tilt.value>.1);
tilt.reset();listeners.deviceorientation({beta:46,gamma:17});assert.equal(tilt.value,0);
angle=90;listeners.deviceorientation({beta:46,gamma:17});assert.equal(tilt.value,0);
listeners.deviceorientation({beta:33,gamma:17});assert(tilt.value<-.1);
t=2000;assert.equal(tilt.status,'waiting');assert.equal(tilt.value,0);
assert.equal(await createTilt({DeviceMotionEvent:{requestPermission:async()=> 'denied'},addEventListener(){}},()=>0).start(),false);
let calls=[];const doc={fullscreenElement:null,exitFullscreen(){calls.push('exit');return Promise.resolve()}};
const node={requestFullscreen(){calls.push('fullscreen');doc.fullscreenElement=node;return Promise.resolve()}},screen={orientation:{lock(v){calls.push(v);return Promise.resolve()},unlock(){calls.push('unlock')}}};
const mobile=createImmersive(doc,screen,node);await mobile.enter();mobile.leave();assert.deepEqual(calls,['fullscreen','landscape','unlock','exit']);
await createImmersive({}, {orientation:{lock(){return Promise.reject(Error('unavailable'))}}}, {}).enter();
console.log('Portrait/landscape roll, permission handling, recentering, stale-sensor fallback and fullscreen orientation tests passed.');

for(const result of ['denied','throw','reject']){
 const events={};let tries=0;
 const phone={
  addEventListener(k,f){events[k]=f},
  DeviceMotionEvent:{requestPermission(){
   if(++tries>1)return Promise.resolve('granted');
   if(result==='throw')throw new Error('blocked');
   if(result==='reject')return Promise.reject(Error('blocked'));
   return Promise.resolve(result);
  }}
 };
 const sample=x=>events.devicemotion({accelerationIncludingGravity:{x,y:5}});
 const attempt=createTilt(phone,()=>0,()=>t);
 assert.equal(await attempt.start(),false);
 assert.equal(attempt.status,'denied');
 sample(2);assert.equal(attempt.status,'denied');
 assert.equal(await attempt.start(),false);assert.equal(tries,1,'no automatic prompt');
 assert.equal(attempt.status,'denied');
 const retry=attempt.start({retry:true});
 assert.equal(tries,2);assert.equal(attempt.start({retry:true}),retry);
 assert.equal(await retry,true);assert.equal(attempt.status,'waiting');
 sample(2);assert.equal(attempt.status,'ready');assert.equal(attempt.value,0);
 sample(4);assert(attempt.value>0);
 t+=1500;sample(-1);assert.equal(attempt.value,0,'stale motion recenters');
}
console.log('Denied, thrown and rejected motion permissions can be retried explicitly.');
