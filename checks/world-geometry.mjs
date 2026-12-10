import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../dist/vendor/three.module.min.js';
import {buildScene,planScenery} from '../dist/world.mjs';import {CIRCUITS} from '../dist/circuits.mjs';import {buildTrack} from '../dist/race.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');globalThis.document={createElement:()=>createCanvas(8,8)};
for(const spec of CIRCUITS){const track=buildTrack(spec),set=buildScene(track,planScenery(track),{get(){return new T.Texture}});let triangles=0,batches=0;
set.group.traverse(o=>{if(!o.isMesh)return;batches++;const p=o.geometry.attributes.position;if(o.isInstancedMesh){assert(o.count>0);assert(o.instanceMatrix.array.every(Number.isFinite));}else assert(p.array.every(Number.isFinite));triangles+=(o.geometry.index?.count||p.count)/3;});assert(batches>20&&triangles>5000,spec.name);set.dispose();}
console.log('Complete Three scenery model builds with finite geometry, ribbons and instances on all 24 circuits.');
