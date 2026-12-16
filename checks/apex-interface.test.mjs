import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const events={},clock={now:0},box=new Map(),saved=new Map(),renders=[];let frame,latest,desiredPad=[];
function el(id=''){
 if(box.has(id)&&id)return box.get(id);
 const q={id,tagName:'DIV',children:[],style:{},dataset:{},attrs:{},textContent:'',value:'',hidden:false,disabled:false,
 setAttribute(k,v){this.attrs[k]=v;}, append(e){this.children.push(e);e.parent=this;}, replaceChildren(...a){this.children=a;},
 get lastElementChild(){return this.children.at(-1)},remove(){this.parent?.children.splice(this.parent.children.indexOf(this),1)},
 listeners:{},addEventListener(k,fn){this.listeners[k]=fn;},querySelector(){return this.label??=(el())},focus(){}};
 if(id)box.set(id,q);return q;
}
const cars=['f1','lmp','gt3'].map(id=>Object.assign(el(),{dataset:{car:id}})),touch=['left','right','brake','gas'].map(id=>Object.assign(el(),{dataset:{control:id}}));
globalThis.document={getElementById:el,createElement:()=>el(),createElementNS:()=>el(),querySelectorAll:s=>s.includes('car')?cars:touch,addEventListener(){}};
globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>desiredPad}});
globalThis.performance={now:()=>clock.now};
globalThis.addEventListener=(k,f)=>events[k]=f;globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=f=>frame=f;
let draws=0;
globalThis.__world={backend:'canvas',async load(){},render(r,v){draws++;latest=r;if(renders.at(-1)!==v)renders.push(v);}};
const root=new URL('../dist/',import.meta.url);
const source=(await readFile(new URL('apex.mjs',root),'utf-8')).replace("import {createWorld} from './world.mjs';","const createWorld=(_,o)=>{globalThis.onResize=o.onResize;return globalThis.__world};").replace(/from '\.\/([\w-]+\.mjs)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,root).href));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const run=()=>{clock.now+=1000/60;frame(clock.now)};
const fire=(code,release=false)=>events[release?'keyup':'keydown']({code,preventDefault(){},target:el('apex')});
const select=(id,value)=>{el(id).value=value;el(id).onchange()};
assert.equal(el('track').children.length,24);assert.equal(el('difficulty').children.length,4);
select('track','monza');select('session','practice');select('difficulty','normal');
await el('launch').onclick();run();assert.equal(latest.mode,'practice');assert.equal(latest.carId,'f1');assert.equal(el('apex').dataset.mode,'race');
fire('ArrowUp');for(let i=0;i<80;i++)run();fire('ArrowUp',true);assert(latest.player.speed>10);
fire('Escape');const time=latest.time;for(let i=0;i<25;i++)run();assert.equal(latest.time,time);fire('Escape');run();assert(latest.time>time);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
function pilot(r){const p=r.player,t=r.track,q=t.sampleAt(p.s+4.5+p.speed*.22),err=angle(Math.atan2(q.x-p.x,q.z-p.z)-p.yaw);
 let goal=50;for(let d=0;d<=112;d+=3){const k=Math.abs(t.sampleAt(p.s+d).curvature);goal=Math.min(goal,Math.sqrt(6/Math.max(.00001,k)+11*Math.max(d-10,0)));}
 const s=cl(-err*(2+p.speed*.025),-1,1);return {connected:true,axes:[Math.sign(s)*(.13+.87*Math.abs(s)**(1/1.22))],buttons:Array.from({length:8},(_,i)=>({value:i===7?+(p.speed<goal):i===6&&p.speed>goal+1?.65:0}))};
}
for(let i=0;i<60*300&&latest.currentLap<2;i++){desiredPad=[pilot(latest)];run();}
assert(latest.currentLap>=2);assert.equal(latest.lastLapValid,true);assert(latest.bestLap>0);
fire('KeyC');run();assert.equal(renders.at(-1),'cockpit');
for(let i=0;i<60*300&&latest.currentLap<3;i++){desiredPad=[pilot(latest)];run();}
assert(latest.currentLap>=3);assert.equal(latest.lastLapValid,true);
assert(renders.includes('chase')&&renders.includes('cockpit'));
assert(JSON.parse(saved.get('apex-world-circuit-v1')).records['monza:f1:normal']>0);
desiredPad=[];el('recover').onclick();run();assert(latest.lapInvalid);
el('garageBack').onclick();cars.find(c=>c.dataset.car==='gt3').onclick();select('session','race');select('difficulty','expert');select('lapCount','1');await el('launch').onclick();run();
assert.equal(latest.carId,'gt3');assert.equal(latest.difficulty,'expert');assert.equal(latest.mode,'race');assert.equal(latest.opponents.length,7);
console.log('Browser-controller integration passed: title and controls, clean Monza laps in both cameras, pause, reset, and GT3 Expert grid.');

function frames(count=12){for(let i=0;i<count;i++)run()}
latest.wrongWay=true;frames();
assert.equal(el('raceNotice').textContent,'WRONG WAY · PRESS R');
const initial=draws;
latest.finished=true;frames(90);
assert.equal(el('apex').dataset.mode,'finished');assert.equal(draws,initial+1);
globalThis.onResize();frames(20);assert.equal(draws,initial+2);
fire('KeyC');frames(20);assert.equal(draws,initial+3);
await el('restart').onclick();frames(10);assert.equal(draws,initial+13);

let attempts=0;
globalThis.window={
 addEventListener:(k,f)=>events[k]=f,
 DeviceOrientationEvent:{requestPermission(){return Promise.resolve(++attempts===1?'denied':'granted')}}
};
globalThis.matchMedia=q=>({matches:q==='(pointer:coarse)'});
await import('data:text/javascript;base64,'+Buffer.from(source+'\n// phone').toString('base64'));
select('session','practice');await el('launch').onclick();frames();
assert.match(el('tiltStatus').textContent,/BLOCKED/);
el('pause').onclick();assert.match(el('dialogInfo').textContent,/browser settings/);
assert.equal(el('calibrate').textContent,'Retry tilt');
el('calibrate').onclick();await new Promise(resolve=>setImmediate(resolve));frames();
assert.equal(attempts,2);assert.match(el('dialogInfo').textContent,/Waiting/);
el('resume').onclick();
const swipe=(type,id=1,x=100)=>el('stage').listeners[type]({pointerId:id,clientX:x,preventDefault(){}});
const roll=gamma=>events.deviceorientation({beta:0,gamma});
for(const ending of ['pointerup','pointercancel','lostpointercapture']){
 frames(80);
 swipe('pointerdown');swipe('pointermove',1,190);
 roll(0);roll(-40);swipe('pointerup',2);frames(24);
 assert(latest.player.steer>.9,'drag wins over newly arrived opposite tilt');
 assert.equal(el('tiltStatus').textContent,'DRAG TO STEER');
 swipe(ending);roll(-40);frames(38);
 assert(Math.abs(latest.player.steer)<.02,'release recenters returning tilt');
 roll(-65);frames(12);assert(latest.player.steer<-.2);
}
latest.player.speed=5;
latest.player.heading=latest.player.yaw=latest.track.sampleAt(latest.player.s).yaw+Math.PI;
frames();assert.equal(el('raceNotice').textContent,'WRONG WAY · PAUSE → RESET CAR');
const beforeFinish=draws;latest.finished=true;frames(120);assert.equal(draws,beforeFinish+1);
console.log('Mobile: denied/retry/wait, drag ownership and release/cancel/capture, reset hint, and just one results draw in 120 frames.');
