import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const seq=[],pulses=[],audioImpacts=[],store=new Map(),els=new Map(),handlers={};
let frame,sim,enabled=false,t=0;
function el(id=''){
 if(id&&els.has(id))return els.get(id);
 let e={style:{},dataset:{},attrs:{},value:'',children:[],textContent:'',setAttribute(k,v){this.attrs[k]=v;},
 replaceChildren(...a){this.children=a;},append(o){this.children.push(o);o.parent=this;},focus(){},addEventListener(){},
 get lastElementChild(){return this.children.at(-1)},remove(){this.parent?.children.splice(this.parent.children.indexOf(this),1)},
 querySelector(){return this.label??=el();}};
 if(id)els.set(id,e);return e;
}
globalThis.document={getElementById:el,createElement:()=>el(),createElementNS:()=>el(),querySelectorAll:()=>[],addEventListener(){}};
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[]}});
globalThis.addEventListener=(k,f)=>handlers[k]=f;
globalThis.matchMedia=q=>({matches:q==='(pointer: coarse)'});
globalThis.performance={now:()=>t};globalThis.requestAnimationFrame=f=>frame=f;
globalThis.__feedbackWORLD={backend:'canvas',load(){seq.push('renderer loads');return Promise.resolve();},render(r){sim=r;}};
globalThis.__feedbackAUDIO={get enabled(){return enabled;},setEnabled(v){seq.push(v?'enable audio':'mute audio');enabled=v;return v;},set(r,on=true){if(!on)seq.push('silent during pause');},impact(n,kind){audioImpacts.push([kind,n]);}};
globalThis.__feedbackHAPTICS={supported:true,setEnabled(v){this.enabled=v;},stop(){seq.push('stop buzzing');},handle(e){assert(this.enabled);pulses.push(e);}};
const folder=new URL('../dist/',import.meta.url);
const src=(await readFile(new URL('apex.mjs',folder),'utf8'))
  .replace("import {createWorld} from './world.mjs';","const createWorld=()=>globalThis.__feedbackWORLD;")
  .replace("import {raceSound} from './apex-audio.mjs';","const raceSound=()=>globalThis.__feedbackAUDIO;")
  .replace("import {createImpactHaptics} from './apex-impact.mjs';","const createImpactHaptics=()=>globalThis.__feedbackHAPTICS;")
  .replace(/from '\.\/([\w-]+\.mjs)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,folder).href));
await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
assert.equal(el('sound').textContent,'Sound on');
assert.equal(el('impactVibration').textContent,'Vibration on');
assert.ok(!seq.includes('enable audio'),'does not autoplay in garage');
el('session').value='practice';el('session').onchange();
const loading=el('launch').onclick();
assert.deepEqual(seq.slice(0,3),['enable audio','stop buzzing','renderer loads'],'AudioContext enabled before first async gap');
await loading;
function tick(){t+=17;frame(t);}
tick();
sim.events.push({type:'barrier',impact:17});tick();
assert.deepEqual(audioImpacts,[['barrier',17]]);
for(let i=0;i<4;i++)tick();
assert.equal(el('raceNotice').textContent,'BARRIER CONTACT');
assert.equal(pulses[0].type,'barrier');
sim.events.push({type:'collision',impact:11,opponent:0},{type:'barrier',impact:3});tick();
assert.deepEqual(audioImpacts.at(-1),['collision',11]);
assert.equal(pulses[1].opponent,0);
el('pause').onclick();assert.equal(el('apex').dataset.mode,'paused');assert.ok(seq.includes('silent during pause'));
el('impactVibration').onclick();el('sound').onclick();
const pref=JSON.parse(store.get('apex-world-circuit-v1'));assert.deepEqual([pref.sound,pref.haptics],[false,false]);
el('resume').onclick();sim.events.push({type:'collision',impact:20,opponent:0});tick();
assert.equal(pulses.length,2);
el('garageBack').onclick();const enables=seq.filter(x=>x==='enable audio').length;await el('launch').onclick();
assert.equal(seq.filter(x=>x==='enable audio').length,enables,'next race honors mute preference');
console.log('Default sound activation, explicit mute, contact feedback routing and haptic settings passed.');
