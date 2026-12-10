import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSafetyBarriers,keepCameraInside,drawSafetyBarriers} from '../dist/track-barriers.mjs';
import {buildTrack,barrierLoops} from '../dist/race.mjs';
import {CIRCUITS} from '../dist/circuits.mjs';

test('drawn Armco and concrete inner contours use every physics vertex, including both closed seams',()=>{
 for(const id of ['le-mans','monaco','suzuka']){
  const t=buildTrack(CIRCUITS.find(x=>x.id===id)),loops=barrierLoops(t);
  for(const street of [false,true]){
   const {group,dispose}=buildSafetyBarriers(loops,{street});
   const mesh=group.children.find(x=>x.name==='Physical circuit limits');
   const p=mesh.geometry.getAttribute('position'),row=street?9:13;
   assert.equal(p.count,loops.reduce((n,loop)=>n+(loop.length+1)*row,0));
   let start=0;for(const loop of loops){
    for(let i=0;i<=loop.length;i++){
     const a=loop[i%loop.length],ix=(start+i)*row+(street?0:2);
     assert.ok(Math.hypot(a.x-p.getX(ix),a.z-p.getZ(ix))<.003,id+' visible contact ridge');
    }
    start+=loop.length+1;
   }
   dispose();
  }
 }
});
test('both chase renderers can keep chase eye inside a wall and don’t clip when clear',()=>{
 const wall=[{x:-3,y:0,z:1,s:0},{x:3,y:0,z:1,s:5},{x:3,y:0,z:9,s:10},{x:-3,y:0,z:9,s:15}];
 let v=keepCameraInside([wall],0,3,{x:0,z:-5});
 assert.ok(v.z>1.5&&v.z<2,v.z);
 assert.deepEqual(keepCameraInside([wall],0,3,{x:0,z:7}),{x:0,z:7});
 const paths=[],ctx={beginPath(){},moveTo(...p){paths.push(p)},lineTo(...p){paths.push(p)},closePath(){},fill(){},fillRect(){},stroke(){}};
 drawSafetyBarriers(ctx,[wall],{camX:0,camZ:0,dx:0,dz:1,w:896,project:(x,y,z)=>({x:448+x/z*280,y:190-y/z*280,k:280/z}),night:false,street:false});
 assert.ok(paths.length>0&&paths.flat().every(Number.isFinite));
});
