import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../dist/vendor/three.module.min.js';
import {makeCockpit} from '../dist/cars.mjs';
import {handPose} from '../dist/driver-hands.mjs';
import {wheelRotation,cockpitPhotoLayout} from '../dist/cockpit-steering.mjs';

for(const id of ['f1','lmp','gt3']){
 test(id+' keeps both 3D grips attached and the elbows fixed through lock-to-lock steering',()=>{
  const {group,update}=makeCockpit(id);group.updateMatrixWorld(true);
  const rim=group.getObjectByName('Steering hub and rotating rim');assert.ok(rim);
  for(const side of ['Left','Right']){
   const hand=rim.children.find(x=>x.name.startsWith(side+' glove'));
   const arm=group.getObjectByName(side+' forearm');
   assert.ok(hand&&arm);
   const origin=arm.position.clone();
   const poses=[-1,-.6,0,.6,1].map(steer=>{
    update({steer,rpm:7800,gear:4,speed:42});group.updateMatrixWorld(true);
    assert.ok(origin.distanceTo(arm.position)<1e-8);
    assert.ok(arm.scale.y>.05&&arm.scale.y<.7);
    const wristEnd=new T.Vector3(0,1,0).applyMatrix4(arm.matrixWorld);
    return rim.worldToLocal(wristEnd);
   });
   for(const v of poses)assert.ok(v.distanceTo(poses[2])<1e-7,'wrist moves on the same rigid wheel frame');
  }
 });
 test(id+' independently animates both arms in landscape with no grip slip',()=>{
  for(const [w,h] of [[844,390],[896,405],[1280,590]]){
   const spec={id,w,h,cx:w*.5,cy:h*.79,scale:h/720};
   for(const sign of [-1,1]){
    const n=handPose({...spec,angle:0},sign);
    for(const steer of [-1,-.7,-.3,0,.3,.7,1]){
     const a=wheelRotation(steer,cockpitPhotoLayout[id].angle),p=handPose({...spec,angle:a},sign);
     const x=n.gx-spec.cx,y=n.gy-spec.cy;
     assert.ok(Math.abs(p.gx-(spec.cx+x*Math.cos(a)-y*Math.sin(a)))<1e-8);
     assert.ok(Math.abs(p.gy-(spec.cy+x*Math.sin(a)+y*Math.cos(a)))<1e-8);
     assert.equal(p.ax,n.ax);assert.equal(p.ay,n.ay);assert.ok(p.ay>=h);
    }
   }
  }
 });
}

test('the three photographic dashboards are distinct bundled transparent assets',()=>{
 const files=['f1','lmp','gt3'].map(id=>readFileSync(new URL('../dist/car-photo-shell-v2-'+id+'.webp',import.meta.url)));
 for(const b of files){
  assert.ok(b.length>22000&&b.length<90000,'optimized phone dashboard');
  assert.equal(b.toString('ascii',8,12),'WEBP');
  assert.ok(b.includes(Buffer.from('ALPH')),'dashboard cutout leaves the road visible');
 }
 assert.equal(new Set(files.map(b=>createHash('sha256').update(b).digest('hex'))).size,3);
});

test('3D switchgear is modelled per class and remains fixed when the wheel turns',()=>{
 for(const id of ['f1','lmp','gt3']){
  const c=makeCockpit(id),dashboard=c.group.getObjectByName('Independently moulded '+id+' cockpit');assert.ok(dashboard,id);
  c.group.updateMatrixWorld(true);const first=dashboard.matrixWorld.elements.slice();
  c.update({steer:1,rpm:7900,speed:37,gear:4});c.group.updateMatrixWorld(true);
  assert.deepEqual(dashboard.matrixWorld.elements,first,id+' dashboard must not move with gloves');
  let meshes=0;dashboard.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
  assert.ok(meshes>=5,id+' modeled hardware');
 }
});
