import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const events={},clock={now:0},box=new Map(),saved=new Map(),renders=[];let frame,latest,desiredPad=[];
function el(id=''){
 if(box.has(id)&&id)return box.get(id);
 const q={id,tagName:'DIV',children:[],style:{},dataset:{},attrs:{},textContent:'',value:'',hidden:false,disabled:false,
 setAttribute(k,v){this.attrs[k]=v;}, append(e){this.children.push(e);e.parent=this;}, replaceChildren(...a){this.children=a;},
 get lastElementChild(){return this.children.at(-1)},remove(){this.parent?.children.splice(this.parent.children.indexOf(this),1)},
 addEventListener(){},querySelector(){return this.label??=(el())},focus(){}};
 if(id)box.set(id,q);return q;
}
const cars=['f1','lmp','gt3'].map(id=>Object.assign(el(),{dataset:{car:id}})),touch=['left','right','brake','gas'].map(id=>Object.assign(el(),{dataset:{control:id}}));
globalThis.document={getElementById:el,createElement:()=>el(),createElementNS:()=>el(),querySelectorAll:s=>s.includes('car')?cars:touch,addEventListener(){}};
globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>desiredPad}});
globalThis.performance={now:()=>clock.now};
globalThis.addEventListener=(k,f)=>events[k]=f;globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=f=>frame=f;
globalThis.__world={backend:'canvas',async load(){},render(r,v){latest=r;if(renders.at(-1)!==v)renders.push(v);}};
const root=new URL('../dist/',import.meta.url);
const source=(await readFile(new URL('apex.mjs',root),'utf-8')).replace("import {createWorld} from './world.mjs';","const createWorld=()=>globalThis.__world;").replace(/from '\.\/([\w-]+\.mjs)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,root).href));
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
