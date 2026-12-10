import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bindPedals} from '../dist/apex-pedals.mjs';

function fixture(){
 const calls=[],pointers=new Map(),ctx={driving:true};
 function make(control){
  const handlers={},captured=[],attrs={};
  const b={dataset:{control},captured,attrs,handlers,setPointerCapture(id){captured.push(id);},
   addEventListener(n,f,opt){handlers[n]=f;attrs[n]=opt}};
  b.fire=(n,p={})=>{let state={prevented:false,stopped:false,preventDefault(){state.prevented=true;},stopPropagation(){state.stopped=true;},...p};handlers[n](state);return state;};
  return b;
 }
 const gas=make('gas'),brake=make('brake');
 bindPedals([gas,brake],pointers,{isDriving:()=>ctx.driving,onPress:c=>calls.push(c)});
 return {gas,brake,pointers,ctx,calls};
}
test('pedals have only native accessible labels, painted on the button itself',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 for(const [id,name] of [['gas','Throttle'],['brake','Brake']]){
  const re=new RegExp('<button[^>]+data-control="'+id+'"[^>]*aria-label="'+name+'"[^>]*>\\s*</button>');
  assert.match(html,re);
 }
 const css=readFileSync(new URL('../dist/apex.css',import.meta.url),'utf8');
 assert.match(css,/\.touch button::before\s*{[^}]*content:attr\(aria-label\)/s);
 assert.match(css,/-webkit-touch-callout:none/);assert.match(css,/user-select:none/);
});
test('a long hold and simultaneous pedals stay live without native menu, drag or text selection',()=>{
 const {gas,brake,pointers,calls}=fixture();
 assert(gas.fire('pointerdown',{pointerId:11,button:0,pointerType:'touch'}).prevented);
 for(const n of ['touchstart','contextmenu','selectstart','dragstart']){
  assert.equal(gas.attrs[n].passive,false);assert(gas.fire(n).prevented);assert.equal(gas.dataset.active,'true');
 }
 assert.equal(pointers.get(11),'gas');
 brake.fire('pointerdown',{pointerId:12,pointerType:'touch'});
 assert.deepEqual(calls,['gas','brake']);assert.deepEqual(gas.captured,[11]);assert.deepEqual(brake.captured,[12]);
 gas.fire('pointercancel',{pointerId:11});assert.equal(gas.dataset.active,undefined);assert.equal(brake.dataset.active,'true');assert.equal(pointers.size,1);
 brake.fire('lostpointercapture',{pointerId:12});assert.equal(pointers.size,0);
});
test('no pedal after release or while paused; focused button keyboard activation is isolated',()=>{
 const {gas,ctx,pointers}=fixture();
 assert.equal(gas.fire('keydown',{code:'Space'}).stopped,true);assert.equal(pointers.size,1);
 gas.fire('keydown',{code:'Space',repeat:true});assert.equal(pointers.size,1);
 gas.fire('blur');assert.equal(pointers.size,0);
 gas.fire('pointerdown',{pointerId:3,button:2});assert.equal(pointers.size,0);
 ctx.driving=false;gas.fire('pointerdown',{pointerId:4,button:0});assert.equal(pointers.size,0);
});
