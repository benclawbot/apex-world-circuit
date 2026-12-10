/* Real native Canvas, all circuits/three car classes/both cameras. */
const {createCanvas,Image}=require('@napi-rs/canvas'),fs=require('fs'),{fileURLToPath}=require('url'),assert=require('node:assert/strict'),crypto=require('crypto');
const descriptor=Object.getOwnPropertyDescriptor(Image.prototype,'src'),pending=[];
global.Image=class extends Image{set src(s){const ok=this.onload,no=this.onerror;pending.push(new Promise((resolve,reject)=>{this.onload=()=>{ok?.();resolve()};this.onerror=e=>{no?.(e);reject(Error('Texture missing: '+s))}}));descriptor.set.call(this,fileURLToPath(s));}get src(){return descriptor.get.call(this)}};
global.document={createElement(){const v=createCanvas(8,8);v.style={};v.setAttribute=v.remove=()=>{};return v}};global.devicePixelRatio=1;
let surface,w=720,h=400;const root={get clientWidth(){return w},get clientHeight(){return h},append(x){surface=x}};
(async()=>{const {planScenery,createWorld}=await import('../dist/world.mjs'),{CIRCUITS}=await import('../dist/circuits.mjs'),{buildTrack,createRace}=await import('../dist/race.mjs');
const world=createWorld(root,{forceCanvas:true});assert.equal(world.backend,'canvas');const hashes=new Set();const dir=process.argv[2];if(dir)fs.mkdirSync(dir,{recursive:true});
for(const [i,spec] of CIRCUITS.entries()){const track=buildTrack(spec),id=['f1','lmp','gt3'][i%3],race=createRace(track,{carId:id}),sc=planScenery(track);
 assert(sc.props.length>20,spec.id+': scenery');world.load(track,race.type);await Promise.all(pending);
 for(const view of ['chase','cockpit']){world.render(race,view,{dt:.016,guide:true});const data=surface.getContext('2d').getImageData(0,0,w,h).data;
  const values=new Set();for(let j=0;j<data.length;j+=83*4)values.add((data[j]<<16)|(data[j+1]<<8)|data[j+2]);assert(values.size>100,spec.id+' has textured scenery and cars');hashes.add(crypto.createHash('sha256').update(data).digest('hex'));
  if(dir&&['silverstone','spa','singapore','le-mans','melbourne','suzuka'].includes(spec.id))fs.writeFileSync(dir+'/'+spec.id+'-'+view+'.png',surface.toBuffer('image/png'));
 }
}
assert.equal(hashes.size,48);
const featured=buildTrack(CIRCUITS.find(c=>c.id==='spa')),classes=new Set;
for(const id of ['f1','lmp','gt3']){const r=createRace(featured,{carId:id});world.load(featured,r.type);await Promise.all(pending);
 for(const v of ['chase','cockpit']){world.render(r,v);const data=surface.getContext('2d').getImageData(w*.15,h*.62,w*.70,h*.36).data;classes.add(crypto.createHash('sha256').update(data).digest('hex'));
 if(dir)fs.writeFileSync(dir+'/class-'+id+'-'+v+'.png',surface.toBuffer('image/png'));}}
assert.equal(classes.size,6,'six distinct photo cockpit and rear renders on the same grid');
w=390;h=844;world.resize();const t=buildTrack(CIRCUITS[0]),r=createRace(t,{});world.load(t,'f1');world.render(r,'cockpit');assert.equal(surface.height,844);if(dir)fs.writeFileSync(dir+'/mobile-cockpit.png',surface.toBuffer('image/png'));world.dispose();console.log('World compatibility: 24 real tracks × two cameras; three classes, six horizon maps and mobile projection pass');})().catch(e=>{console.error(e);process.exit(1)});
