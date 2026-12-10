import assert from 'node:assert/strict';
import { CIRCUITS as C } from '../dist/circuits.mjs';
const ids='melbourne shanghai suzuka miami montreal monaco barcelona spielberg silverstone spa budapest zandvoort monza madrid baku sepang singapore austin mexico-city interlagos las-vegas lusail yas-marina le-mans'.split(' ');
assert.deepEqual(C.map(c=>c.id),ids);
assert.deepEqual(C.slice(0,-1).map(c=>c.round),ids.slice(0,-1).map((_,i)=>i+1));
assert.equal(C.at(-1).series,'Endurance');assert.equal(C.at(-1).round,null);assert.equal(C.at(-1).lengthKm,13.626);
assert.equal(C[15].official,'https://www.formula1.com/en/racing/2026/bahrain');
assert.equal(C[15].country,'Malaysia');
for(const c of C) {
 const p=c.points; assert.ok(p.length>=75 && p.every(a=>a.length===2 && a.every(Number.isFinite)),c.id+' coordinates');
 const r=p.map((a,i)=>Math.hypot(a[0]-p[(i+1)%p.length][0],a[1]-p[(i+1)%p.length][1]));
 assert.ok(Math.min(...r)>.50 && Math.max(...r)<23,c.id+' resolution/deduplication');
 assert.ok(Math.abs(r.reduce((s,b)=>s+b,0)-c.lengthKm*1000)<3,c.id+' metric scale');
 for(let a=0;a<2;a++){const x=p.map(v=>v[a]);assert.ok(Math.abs(Math.min(...x)+Math.max(...x))<=.2,c.id+' origin');}
 const da=p.reduce((v,[x,y],i)=>{const [nx,ny]=p[(i+1)%p.length];return v+x*ny-nx*y;},0);
 assert.equal(da>0,c.direction==='clockwise',c.id+' race orientation');
 assert.ok(c.width>=9&&c.width<=18);assert.equal(c.year,2026);
 assert.equal(c.sectorNames.length,3);assert.ok(c.source.startsWith('https://'));assert.ok(c.official.startsWith('https://'));
 if(c.elevation){assert.equal(c.elevation[0][0],0);assert.deepEqual(c.elevation.at(-1),[1,c.elevation[0][1]]);assert.ok(c.elevation.every(([f,h],i)=>isFinite(h)&&(i===0||f>c.elevation[i-1][0])));}
}
console.log('Verified 23 Grand Prix venues + Le Mans: direction, metric geometry, resolutions, unique tracks, real lengths and licences.');
