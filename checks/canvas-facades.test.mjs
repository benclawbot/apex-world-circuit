import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {paintFacade} from '../dist/canvas-facades.mjs';
test('facade atlas triangles agree on the shared screen diagonal',()=>{
 const source={width:320,height:180},A={x:14,y:27},B={x:49,y:14},C={x:51,y:77},D={x:11,y:72};
 const matrices=[],painted=[];
 const ctx={save(){},restore(){},clip(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},transform(...v){matrices.push(v);},drawImage(img){painted.push(img);}};
 assert.ok(paintFacade(ctx,source,[A,B,C,D],.89));assert.equal(painted.length,2);
 const apply=([a,b,c,d,e,f],x,y)=>({x:a*x+c*y+e,y:b*x+d*y+f});
 const near=(p,q)=>assert.ok(Math.abs(p.x-q.x)<1e-9&&Math.abs(p.y-q.y)<1e-9);
 for(const m of matrices){near(apply(m,source.width,0),B);near(apply(m,0,source.height),D);}
 near(apply(matrices[0],0,0),A);near(apply(matrices[1],source.width,source.height),C);
 assert.equal(paintFacade(ctx,source,[A,null,C,D]),false);
});
test('original pit, canopy, city, and turf texture assets are bundled',()=>{
 for(const id of ['pit-facade','pit-end','tower-facade','stand-canopy','turf']){
  const b=readFileSync(new URL('../dist/track-'+id+'.webp',import.meta.url));
  assert.ok(b.length>1000&&b.length<180000,id);assert.equal(b.toString('ascii',8,12),'WEBP');
 }
});
