import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.min.js';
import {makeCockpit,drawCockpit2D} from '../dist/cars.mjs';
import {photoDash} from '../dist/world.mjs';

for(const id of ['f1','lmp','gt3']) {
  test(id+' 3D rim top moves the same way the driver inputs',()=>{
    const {eye,group,update}=makeCockpit(id);
    update({steer:.5});
    const wheel=group.children.find(o=>Math.abs(o.rotation.z-.645)<1e-6);
    assert.ok(wheel,'animated steering group receives positive rotation');
    const camera=new T.PerspectiveCamera(73,2,.038,100);
    camera.position.copy(eye);
    camera.lookAt(eye.x,eye.y-.015,eye.z+30);
    camera.updateMatrixWorld(true);
    const top=()=>new T.Vector3(0,.10,0).applyMatrix4(wheel.matrixWorld).project(camera).x;
    const xs=[-1,0,1].map(steer=>{update({steer});group.updateMatrixWorld(true);return top();});
    assert.ok(xs[0]<xs[1]&&xs[1]<xs[2],String(xs));
  });
  test(id+' compatibility wheel is independent of dash and follows input',()=>{
    for(const render of ['photo','vector']){
      const calls=[],context=new Proxy({rotate(rad){calls.push(rad);},drawImage(img){calls.push(img);},createLinearGradient(){return {addColorStop(){}};}},{get(o,k){return o[k]||(()=>{});}});
      if(render==='photo'){
        for(const layer of ['wheel','dash'])assert.ok(readFileSync(new URL('../dist/car-photo-'+layer+'-'+id+'.webp',import.meta.url)).length>1000);
      }
      for(const sign of [-1,0,1]){
        const dash={width:684,height:260},rim={width:684,height:260},p={steer:sign,speed:15,rpm:8000};
        calls.length=0;
        if(render==='photo'){photoDash(context,dash,rim,id,844,390,p);assert.strictEqual(calls[0],dash);assert.strictEqual(calls[2],rim);}
        else drawCockpit2D(context,id,844,390,p);
        const angle=calls.find(x=>typeof x==='number');
        assert.equal(Math.sign(angle),sign);
      }
    }
  });
}

test('all three coachwork skins are continuous top meshes with finite UVs and outward normals',async()=>{
 const {shell}=await import('../dist/car-coachwork.mjs');
 for(let i=0;i<3;i++){
   const g=shell(new T.Group(),i,'#8f3318','#eeeedd',String(i+1)).geometry;
   const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
   assert.equal(p.count,u.count);
   assert.ok(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite)&&u.array.every(Number.isFinite));
   const center=45*31+15;assert.ok(n.getY(center)>.65,'bodywork faces upward');
   const parent=Array.from({length:p.count},(_,i)=>i);
   const root=x=>parent[x]===x?x:(parent[x]=root(parent[x]));
   for(let j=0;j<g.index.count;j+=3){let a=g.index.getX(j),b=g.index.getX(j+1),c=g.index.getX(j+2);parent[root(b)]=root(a);parent[root(c)]=root(a);}
   assert.equal(new Set(parent.map((_,i)=>root(i))).size,1,'bodywork is one connected mesh');
 }
});
