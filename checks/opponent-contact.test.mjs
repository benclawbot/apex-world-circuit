import assert from 'node:assert/strict';
import {buildTrack,createRace,stepRace} from '../dist/race.mjs';
import {CIRCUITS} from '../dist/circuits.mjs';
import {BODY} from '../dist/barriers.mjs';
const track=buildTrack({points:[[0,0],[0,100],[0,300],[0,600],[0,800],[25,850],[100,850],[160,800],[160,400],[160,0],[100,-80],[40,-80]],width:14});
const fresh=(t=track)=>createRace(t,{opponentCount:1,difficulty:'expert',countdown:0});
function place(c,t,s,l,speed,yaw=0){const p=t.sampleAt(s);Object.assign(c,{s,travel:s,lane:l,offset:l,y:p.y,x:p.x+p.dz*l,z:p.z-p.dx*l,heading:p.yaw+yaw,yaw:p.yaw+yaw,speed});}
function configure(pS,pL,pV,oS,oL,oV,angle=0){const r=fresh();place(r.player,track,pS,pL,pV,angle);place(r.opponents[0],track,oS,oL,oV);return r;}
const hits=r=>r.events.filter(x=>x.type==='collision');
const rear=configure(200,0,29,205.26,0,8);for(let i=0;i<30;i++)stepRace(rear,{});assert.equal(hits(rear).length,1);assert.equal(hits(rear)[0].opponent,0);assert.ok(hits(rear)[0].impact>17);assert.ok(rear.player.speed<27);assert.ok(rear.opponents[0].speed>12);assert.equal(rear.checkpoint,1);
const side=configure(200,-2.35,32,200,0,28,.18);for(let i=0;i<12;i++)stepRace(side,{});assert.equal(hits(side).length,1);assert.ok(hits(side)[0].impact>1.35&&hits(side)[0].impact<14);
const distant=configure(200,-4,35,200,4,35);for(let i=0;i<20;i++)stepRace(distant,{});assert.equal(hits(distant).length,0);
const far=configure(200,0,35,260,0,10);for(let i=0;i<12;i++)stepRace(far,{});assert.equal(hits(far).length,0);
const wall=configure(200,12.48,18,200,10.46,28);for(let i=0;i<36;i++)stepRace(wall,{});for(const c of [wall.player,wall.opponents[0]])assert.ok(c.offset+BODY.f1[0]<14.15,'car not pushed through rail');
const suz=buildTrack(CIRCUITS.find(x=>x.id==='suzuka')),cross=fresh(suz);
place(cross.player,suz,.39982*suz.length,0,28);place(cross.opponents[0],suz,.80784*suz.length,0,35);
for(let i=0;i<20;i++)stepRace(cross,{});assert.equal(hits(cross).length,0,'no contact on separated crossover');
const lapped=configure(200,0,30,205.26,0,7);lapped.opponents[0].travel+=track.length;stepRace(lapped,{});assert.equal(hits(lapped).length,1,'lap count does not disable physical contact');
console.log('Opponent contacts: rear and side impulses, debounce, lapped racers, distant/non-overlapping cars, wall confinement and Suzuka flyover passed.');
