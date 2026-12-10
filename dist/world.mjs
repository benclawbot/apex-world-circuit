import * as T from './vendor/three.module.min.js';
import {makeCar,makeCockpit,drawCockpit2D} from './cars.mjs';
import {wheelRotation,cockpitPhotoLayout} from './cockpit-steering.mjs';
const TAU=Math.PI*2,cl=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mod=(v,n)=>(v%n+n)%n,hash=n=>{const x=Math.sin(n*78.233+11.19)*43914.112;return x-Math.floor(x)};
const url=n=>new URL('./track-'+n+'.webp',import.meta.url).href;
const nightFor=t=>!!(t.spec?.night||t.spec?.mood==='night');
const assetMood=(t)=>nightFor(t)?'night':({alpine:'alpine',coast:'coast',tropical:'coast',city:'city',desert:'desert'})[t.spec?.mood]||'forest';
const pos=(p,a)=>({x:p.x+p.dz*a,y:p.y,z:p.z-p.dx*a});
const photoType=id=>['lmp','lm','lemans'].includes(id)?'lmp':id||'f1';
const carType=id=>['lmp','lm','lemans'].includes(id)?'lemans':id||'f1';
const actorId=c=>c.id||c.carId;
const PI=Math.PI;
function palette(t){const m=t.spec?.mood||'forest',night=nightFor(t),sand=m==='desert',street=['city','night'].includes(m);return {m,night,sand,street,tree:sand||m==='tropical'||m==='coast'?'palm':m==='alpine'?'pine':'broadleaf',ground:night?'#37423c':sand?'#c0ac81':street?'#6f776c':'#79845e',sky:night?'#0e2038':sand?'#a0bcc8':'#75a5c6',air:night?'#273648':sand?'#ecddbc':'#d3dfe0',fog:night?0.00128:.00098};}
// Trackside objects use a clearance test against every nearby piece of the loop,
// not just their own segment: no trees, paddock buildings or walls on a hairpin.
export function planScenery(track){
 const {length:L,width}=track,theme=palette(track),map=new Map(),key=(x,z)=>Math.floor(x/30)+','+Math.floor(z/30);
 for(let j=0;j<track.samples.length;j+=3){const p=track.samples[j],k=key(p.x,p.z);if(!map.has(k))map.set(k,[]);map.get(k).push(p);}
 const clear=(x,z,r)=>{const bx=Math.floor(x/30),bz=Math.floor(z/30),k=Math.ceil(r/30);for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++)for(const p of map.get((bx+i)+','+(bz+j))||[])if((p.x-x)**2+(p.z-z)**2<r*r)return false;return true};
 const props=[],add=(type,s,side,off,length=1,height=1,seed=1)=>{const p=track.sampleAt(s),o=pos(p,side*off);if(!clear(o.x,o.z,width*.55+Math.min(6,length*.125)))return;props.push({...o,s:mod(s,L),type,side,yaw:p.yaw,length,height,seed});};
 for(let s=5,i=0;s<L;s+=13,i++){const p=track.sampleAt(s);
  for(const side of [-1,1]){
   const seed=i*31+side*13+29,z=hash(seed);if(s<190&&side===1)continue;
   if(theme.street){if(i%3===0)add('building',s,side,width/2+26+z*24,11+z*20,13+35*hash(seed+8),seed);}
   else if(z<(theme.sand?.34:.86)){add('tree',s,side,width*.5+17+hash(seed+4)*57,1,6.4+12*hash(seed+12),seed);
    if(z>.36&&!theme.sand)add('tree',s+3,side,width*.5+63+21*z,1,12+8*z,seed+1);}
   if(i%5===0&&(theme.night||theme.street||s<430))add('lamp',s,side,width*.5+8.3,1,10.8,seed);
   if(i%38===2&&Math.abs(p.curvature)<.013&&s>195)add('stand',s,side,width*.5+19,30+z*17,5.3+z*2,seed);
  }
 }
 // Start/finish infrastructure. The gantry and nearby pit building orient to the grid.
 const gate=Math.min(70,L*.028);for(const side of [-1,1])add('gantryPost',gate,side,width*.5+2.35,1,7,1);
 add('pits',86,1,width*.5+16,64,7.7,8);add('stand',95,-1,width*.5+20,57,8,7);
 for(let s=80;s<L-55;s+=52){const after=track.sampleAt(s+34),p=track.sampleAt(s);if(Math.abs(after.curvature)>.013&&Math.abs(p.curvature)<.006){
  const side=after.curvature>0?-1:1;add('board',s-40,side,width*.5+4.3,1,1.4,100);add('board',s+9,side,width*.5+4.3,1,1.4,50);s+=70;}}
 return {props,gate,theme,clear};
}
function textureMaps(){const loader=new T.TextureLoader(),cache=new Map();return {get(k,wrap=true){if(!cache.has(k)){
 const tex=loader.load(url(k));tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;tex.anisotropy=4;cache.set(k,tex);}return cache.get(k)},dispose(){for(const t of cache.values())t.dispose()}}}
const terrainVert=`varying vec2 vt;varying vec3 vp;varying float vz;void main(){vt=uv;vp=position;vec4 v=modelViewMatrix*vec4(position,1.);vz=-v.z;gl_Position=projectionMatrix*v;}`;
const roadFrag=`precision highp float;varying vec2 vt;varying vec3 vp;varying float vz;
 uniform sampler2D pavement;uniform vec3 haze;uniform float darkness;
 void main(){vec3 a=texture2D(pavement,vt).rgb;float u=vt.x;
 float tyre=exp(-pow((abs(u-.5)-.23)*16.,2.));a*=1.-.16*tyre;
 float fres=pow(1.-exp(-max(0.,vz)*.012),2.);a+=vec3(.014,.019,.024)*fres*(1.-darkness*.55);
 a*=1.-darkness*.64;float fog=1.-exp(-max(0.,vz)*.00087);a=mix(a,haze,fog);
 gl_FragColor=vec4(a,1.);
 #include <colorspace_fragment>
 }`;
const skyVert=`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFrag=`precision highp float;varying vec3 vDir;uniform vec3 high;uniform vec3 rim;uniform float night;uniform sampler2D vista;uniform float photo;
 float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 v){vec2 i=floor(v),u=fract(v);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
 void main(){vec3 d=normalize(vDir);float t=smoothstep(-.035,.7,d.y);vec3 col=mix(rim,high,t);vec3 sun=normalize(vec3(-.6,.41,.7));
 float mu=max(0.,dot(d,sun));col+=(1.-night)*vec3(1.,.72,.42)*(.24*pow(mu,22.)+.75*pow(mu,1100.));
 if(d.y>.005){vec2 p=d.xz/max(.12,d.y+.16)*2.;float cloud=n(p)*.57+n(p*2.1)*.27+n(p*5.)*.16;col=mix(col,vec3(.90,.90,.85),smoothstep(.56,.74,cloud)*.48*(1.-night));}
 if(photo>.5){float u=fract(.5+atan(d.x,d.z)/6.2831853);float lat=asin(clamp(d.y,-1.,1.));
  float y=lat/.74+.19;vec3 pix=texture2D(vista,vec2(u,clamp(y,.002,.998))).rgb;
  float edge=smoothstep(-.08,.04,y)*(1.-smoothstep(.76,.99,y));col=mix(col,pix,edge*.96);
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`;
function ribbon(track,edge1,edge2,lift,mat,space=3,cycle=22,rule=null,shade=null){
 const N=Math.ceil(track.length/space),vs=[],uv=[],cc=[],idx=[];for(let i=0;i<N;i++){
 const s=track.length*i/N,end=track.length*(i+1)/N,p=track.sampleAt(s),q=track.sampleAt(end);if(rule&&!rule(p,s))continue;
 const ids=[];
 for(const [v,ds] of [[p,s],[q,end]])for(const [side,dir] of [[edge1,0],[edge2,1]]){const x=typeof side==='function'?side(v):side,a=pos(v,x),h=typeof lift==='function'?lift(v,dir):lift;
  ids.push(vs.length/3);vs.push(a.x,a.y+h,a.z);uv.push(dir,ds/cycle);if(shade){const col=new T.Color(shade(s,v));cc.push(col.r,col.g,col.b);}}
 idx.push(ids[0],ids[2],ids[1],ids[1],ids[2],ids[3]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(shade)g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat);
}
function makeLabel(txt,bg='#132a39',fg='#f3f3ec',w=512,h=100){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='700 '+Math.floor(h*.55)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h*.51,w*.91);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;}
export function buildScene(track,layout,maps){
 const group=new T.Group(),{theme,gate,props}=layout,D=theme.night,hw=track.width*.5,ownedMats=[],ownedT=[];
 const std=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.84,metalness:.02,...extra});ownedMats.push(m);return m};
 const basic=(col,o={})=>{const m=new T.MeshBasicMaterial({color:col,...o});ownedMats.push(m);return m};
 const grit=std('#ffffff',{map:maps.get(theme.sand?'aggregate':'grass'),side:T.DoubleSide}),gravel=std('#e7d4b5',{map:maps.get('aggregate'),side:T.DoubleSide});
 const boolShade=basic('#ffffff',{vertexColors:true,side:T.DoubleSide});
 const white=std('#e3e1d4',{side:T.DoubleSide}),runoff=std('#626565',{side:T.DoubleSide});
 const index=new Map(),C=60;for(let i=0;i<track.samples.length;i+=4){const p=track.samples[i],k=Math.floor(p.x/C)+','+Math.floor(p.z/C);if(!index.has(k))index.set(k,[]);index.get(k).push(p);}
 const nearby=(x,z)=>{const bx=Math.floor(x/C),bz=Math.floor(z/C);let dist=1e12,y=0;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const p of index.get((bx+i)+','+(bz+j))||[]){const ds=(x-p.x)**2+(z-p.z)**2;if(ds<dist){dist=ds;y=p.y}}return y-2.15;};
 const b=track.bounds,ext=270,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,gW=b.maxX-b.minX+ext*2,gH=b.maxZ-b.minZ+ext*2;
 const floorGeo=new T.PlaneGeometry(gW,gH,Math.min(130,Math.ceil(gW/30)),Math.min(150,Math.ceil(gH/30)));floorGeo.rotateX(-PI/2);floorGeo.translate(cx,0,cz);
 const verts=floorGeo.attributes.position,uv=floorGeo.attributes.uv;for(let i=0;i<verts.count;i++){const x=verts.getX(i),z=verts.getZ(i);verts.setY(i,nearby(x,z));uv.setXY(i,x/20,z/20);}
 floorGeo.computeVertexNormals();group.add(new T.Mesh(floorGeo,grit));
 // Narrow, height-following embankment keeps grass under the road over crests.
 for(const side of [-1,1]){
  group.add(ribbon(track,side*(hw-.03),side*(hw+24),(_,d)=>d?-1.95:-.09,grit,6,16));
  const urban=theme.street||theme.sand;
  group.add(ribbon(track,side*hw,side*(hw+(urban?5.5:3.2)),.003,urban?runoff:gravel,5,17,(p)=>urban||p.curvature*side<-.0024));
  group.add(ribbon(track,side*(hw-.2),side*(hw-.04),.037,white,4,10));
  const kerb=(p,s)=>Math.abs(p.curvature)>.0019&&p.curvature*side>0||s<85;
  group.add(ribbon(track,side*(hw+.015),side*(hw+.83),(_,d)=>d?.039:.092,boolShade,2.05,4,kerb,s=>Math.floor(s/4.05)%2?'#dedfd7':(track.spec?.id==='yas-marina'?'#279db9':'#ac3937')));
 }
 const asphalt=new T.ShaderMaterial({uniforms:{pavement:{value:maps.get('pavement')},haze:{value:new T.Color(theme.air)},darkness:{value:D?1:0}},vertexShader:terrainVert,fragmentShader:roadFrag,side:T.DoubleSide});ownedMats.push(asphalt);
 group.add(ribbon(track,-hw,hw,.022,asphalt,3,18));
 // Per-supported-course paint: start gantry finish tiles, pit grid boxes and approach markings.
 const boxes=new Map(),tx=new T.Object3D(),V=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),Y=new T.Vector3(0,1,0);
 const batch=(k,mat,x,y,z,w,h,d,yaw=0,pitch=0)=>{if(!boxes.has(k))boxes.set(k,{mat,a:[]});tx.position.set(x,y,z);tx.rotation.set(pitch,yaw,0,'YXZ');tx.scale.set(w,h,d);tx.updateMatrix();boxes.get(k).a.push(tx.matrix.clone());};
 const matSteel=std('#afb8bb',{metalness:.48,roughness:.5}),metalDark=std('#45515a',{metalness:.44}),concrete=std('#a6a9a5'),pitRoof=std('#c2c2bb',{metalness:.27}),glass=std(D?'#bdad88':'#5b7680',{metalness:.46,roughness:.27}),dark=std('#354149'),warm=basic(D?'#ffc58a':'#bd9273'),lampMat=basic(D?'#fff6bd':'#e9e6d8'),paint=basic('#d3d6cb'),black=basic('#303338');
 const local=(o,lateral,y,fwd)=>({x:o.x+Math.cos(o.yaw)*lateral+Math.sin(o.yaw)*fwd,y:o.y+y,z:o.z-Math.sin(o.yaw)*lateral+Math.cos(o.yaw)*fwd});
 const block=(key,mat,o,l,y,f,w,h,d)=>{const p=local(o,l,y,f);batch(key,mat,p.x,p.y,p.z,w,h,d,o.yaw)};
 const atGate=track.sampleAt(gate);for(let i=0;i<20;i++)for(let row=0;row<2;row++){const a=pos(atGate,(i-9.5)*track.width/20);a.yaw=atGate.yaw;block((i+row)%2?'cheqW':'cheqB',(i+row)%2?paint:black,a,0,.047,row*.47,track.width/20,.012,.47);}
 for(let s=gate-6,i=0;i<23;i++,s-=8){const p=track.sampleAt(s),a=pos(p,(i%2?1:-1)*track.width*.25);a.yaw=p.yaw;block('grid',paint,a,0,.06,0,2.45,.014,.16);for(const d of [-1,1])block('grid',paint,a,d*1.15,.06,-.47,.13,.014,1.05);}
 const point=(o,d,h)=>{const p=pos(o,d);p.y+=h;return p};
 const beams=(key,mat,a,b,r,depth)=>{const delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),len=delta.length();if(len<.01)return;
  V.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);Q.setFromUnitVectors(Y,delta.normalize());S.set(r,len,depth||r);if(!boxes.has(key))boxes.set(key,{mat,a:[]});boxes.get(key).a.push(new T.Matrix4().compose(V,Q,S));};
 // Continuous Armco with two reflective corrugations and sparsely spaced catch fencing.
 const fenceSegments=[],barrier=theme.street?concrete:matSteel;
 for(const side of [-1,1]){const N=Math.ceil(track.length/9);for(let i=0;i<N;i++){
  const p=track.sampleAt(i*track.length/N),q=track.sampleAt((i+1)*track.length/N),off=side*(hw+7.1),a=point(p,off,.51),b=point(q,off,.51);
  if(!layout.clear(a.x,a.z,hw+1.4)||Math.hypot(a.x-b.x,a.z-b.z)>21)continue;
  beams('wall',barrier,a,b,theme.street?.43:.22,theme.street?.77:.58);
  if(!theme.street){beams('lip',metalDark,point(p,off,.32),point(q,off,.32),.16,.11);block('support',metalDark,{...a,yaw:p.yaw},0,-.1,0,.15,.86,.17);}
  if(theme.street||i%6<4&&i%2===0){const v=point(p,off+side*.22,2.85);beams('fencePosts',metalDark,point(p,off,.68),v,.084,.084);
   if(theme.street||i%6<2){const w=point(q,off+side*.22,2.85);
    for(let k=0;k<3;k++){const frac=k*.46,a=point(p,off+side*.17,1.1+1.6*frac),b=point(q,off+side*.17,1.1+1.6*frac);fenceSegments.push(a.x,a.y,a.z,b.x,b.y,b.z);}
    fenceSegments.push(v.x,v.y,v.z,w.x,w.y,w.z);
   }}
 }}
 if(fenceSegments.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(fenceSegments,3));const mat=new T.LineBasicMaterial({color:'#717c81',transparent:true,opacity:.49});ownedMats.push(mat);group.add(new T.LineSegments(g,mat));}
 const treeSet=[],roof=std('#aab5b3',{metalness:.34}),wallColors=[std('#647579'),std('#aa9c88'),std('#707c86')],seatColors=[std('#405c69'),std('#8b7772'),std('#667d79')];const label50=makeLabel('50','#ebeee8','#253340',128,64),label100=makeLabel('100','#ebeee8','#253340',128,64);ownedT.push(label50,label100);
 const boardMat={50:basic('#ffffff',{map:label50,side:T.DoubleSide}),100:basic('#ffffff',{map:label100,side:T.DoubleSide})};
 for(const o of props){
  if(o.type==='tree'){treeSet.push(o);continue}
  if(o.type==='board'){const g=new T.PlaneGeometry(1.68,.88),m=new T.Mesh(g,boardMat[o.seed]);m.position.set(o.x,o.y+1.05,o.z);m.rotation.y=o.yaw+PI;group.add(m);block('boardpost',metalDark,o,0,.47,0,.10,.8,.10);continue}
  if(o.type==='gantryPost'){block('gantry',metalDark,o,0,3.6,0,.46,7.25,.57);block('footings',concrete,o,0,.14,0,.8,.28,.92);continue}
  if(o.type==='lamp'){block('lampPost',matSteel,o,0,o.height*.5,0,.16,o.height,.16);block('lampArm',matSteel,o,-o.side*1.25,o.height-.1,0,2.6,.13,.13);block('lamps',lampMat,o,-o.side*2.32,o.height-.19,0,.86,.18,.83);continue}
  if(o.type==='building'){const width=11+hash(o.seed+1)*8;block('building'+o.seed%3,wallColors[mod(o.seed,3)],o,0,o.height*.5,0,width,o.height,o.length);block('buildingCaps',roof,o,0,o.height+.15,0,width+.55,.3,o.length+.5);
   const levels=Math.min(10,Math.floor(o.height/3.5));for(let k=1;k<=levels;k++){const ym=k*3.2;
    block('facade',glass,o,-o.side*(width/2+.04),ym,0,.09,.85,o.length*.89);
    if(D&&k%3===0)block('facadeLamps',warm,o,-o.side*(width/2+.10),ym, o.length*.22,.13,.58,o.length*.12);}
   continue}
  if(o.type==='pits'){block('pitBlock',concrete,o,0,o.height/2,0,9.0,o.height,o.length);block('pitCap',pitRoof,o,-o.side*.5,o.height+.18,0,11,.36,o.length+1.3);
   block('pitGlass',glass,o,-o.side*4.55,o.height*.73,0,.11,1.55,o.length*.98);
   for(let f=-o.length/2+3;f<o.length/2;f+=6){block('garage',dark,o,-o.side*4.57,1.58,f,.18,3.12,5);
    block('garageBeam',matSteel,o,-o.side*4.77,3.26,f,.39,.24,5.4);block('pitLight',lampMat,o,-o.side*4.84,3.12,f,.12,.1,2.4);}
   continue}
  if(o.type==='stand'){const rows=6,depth=8;for(let k=0;k<rows;k++){const level=1.1+k*.65;block('stands'+o.seed%3,seatColors[mod(o.seed,3)],o,o.side*(k*depth/rows-depth/2),level*.5,0,depth/rows+.04,level,o.length);}
   block('standCanopy',roof,o,0,o.height+1,0,depth+3,.28,o.length+1.5);for(const z of [-.42,0,.42]){block('canopyPost',matSteel,o,o.side*3.55,(o.height+1)/2,z*o.length,.24,o.height+1,.26);
    block('canopyRib',metalDark,o,0,o.height+.78,z*o.length,depth+2,.16,.18);}
   // Spectator strips: physical rows of color, no per-person draw calls.
   for(let i=0;i<Math.min(120,o.length*2.5);i++){const r=Math.floor(hash(i+o.seed)*6),f=(hash(i+o.seed+13)-.5)*o.length*.97,k=Math.floor(hash(i+o.seed+31)*3);
    block('crowd'+k,wallColors[k],o,o.side*(r*depth/rows-depth/2),1.24+r*.65,f,.30,.48,.34);}
  }
 }
 const sign=makeLabel((track.spec?.name||'APEX CIRCUIT').toUpperCase(),'#24353c','#f6f4e9',1024,112);ownedT.push(sign);
 const signMat=basic('#ffffff',{map:sign,side:T.DoubleSide}),gan=new T.Mesh(new T.PlaneGeometry(track.width+4.7,1.6),signMat);gan.position.set(atGate.x,atGate.y+7.12,atGate.z);gan.rotation.y=atGate.yaw+PI;group.add(gan);
 block('gantryCap',metalDark,atGate,0,7.96,0,track.width+4.9,.26,.89);block('startBox',dark,atGate,0,5.79,0,3.25,.68,.53);
 for(let i=-2;i<=2;i++)block('startLights',basicLamp(),atGate,i*.48,5.80,-.29,.26,.31,.08);
 function basicLamp(){return D?lampMat:warm}
 if(treeSet.length){const bark=maps.get('tree-'+theme.tree,false),tm=new T.MeshBasicMaterial({map:bark,transparent:false,alphaTest:.38,side:T.DoubleSide,color:D?'#748795':'#ffffff'});ownedMats.push(tm);const geom=new T.PlaneGeometry(1,1);geom.translate(0,.5,0);const im=new T.InstancedMesh(geom,tm,treeSet.length*2);let i=0;
 for(const o of treeSet){const hi=o.height,wd=hi*(theme.tree==='pine'?.62:theme.tree==='palm'?.83:.87);for(const rot of [0,PI/2]){tx.position.set(o.x,o.y-.41,o.z);tx.rotation.set(0,rot+o.seed*.641,0);tx.scale.set(wd,hi,1);tx.updateMatrix();im.setMatrixAt(i++,tx.matrix);}}im.computeBoundingSphere();group.add(im);}
 const cube=new T.BoxGeometry(1,1,1);for(const {mat,a} of boxes.values()){const im=new T.InstancedMesh(cube,mat,a.length);for(let i=0;i<a.length;i++)im.setMatrixAt(i,a[i]);im.computeBoundingSphere();group.add(im);}
 return {group,dispose(){const geos=new Set;group.traverse(o=>{if(o.geometry)geos.add(o.geometry)});for(const g of geos)g.dispose();for(const m of ownedMats)m.dispose();for(const t of ownedT)t.dispose();}};
}
function studioEnv(theme){
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,theme.night?'#273e61':'#a1c5e0');gr.addColorStop(.41,theme.night?'#5a7290':'#d0e2ea');gr.addColorStop(.485,theme.night?'#8f9b9e':'#e5e0d1');gr.addColorStop(.54,theme.night?'#222328':'#5b6261');gr.addColorStop(.68,theme.night?'#161b26':'#3b423d');gr.addColorStop(1,theme.night?'#142030':'#454a48');g.fillStyle=gr;g.fillRect(0,0,512,256);
 for(let i=0;i<10;i++){g.fillStyle=theme.night?'rgba(244,214,159,.79)':'rgba(255,252,234,.62)';let x=hash(i+37)*512;g.fillRect(x,63+hash(i+6)*41,4+hash(i)*29,4+hash(i+9)*11);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;return t;
}
function softShadow(){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.scale(1,2);const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(9,12,16,.85)');gr.addColorStop(.53,'rgba(10,14,16,.72)');gr.addColorStop(1,'rgba(7,10,12,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
function gpuEngine(canvas,context,library){
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.038,4800),maps=textureMaps(),obj=new Map(),shadow=softShadow();let track,layout,scenery,sky,env,cockpit,kind,night,backendOK=true,prev=-1,prevView='',W=1,H=1,dpr=1,guideMesh=null;
 const smat=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),sg=new T.PlaneGeometry(2.8,5.6).rotateX(-PI/2);
 const sun=new T.DirectionalLight('#fff1d9',2.15),ambient=new T.HemisphereLight('#cfdfef','#948773',1.75),rim=new T.DirectionalLight('#c8dfef',.51);scene.add(sun,ambient,rim,sun.target,rim.target);
 const v=new T.Vector3(),target=new T.Vector3(),eye=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),wanted=new T.Vector3(),direction=new T.Vector3(),look=new T.Vector3(),skyUV={high:{value:new T.Color()},rim:{value:new T.Color()},night:{value:0},vista:{value:null},photo:{value:0}};
 sky=new T.Mesh(new T.SphereGeometry(3300,40,24),new T.ShaderMaterial({vertexShader:skyVert,fragmentShader:skyFrag,uniforms:skyUV,side:T.BackSide,depthWrite:false}));sky.frustumCulled=false;sky.renderOrder=-99;scene.add(sky);
 const skyPhotos=new Map();function skyPhoto(theme){const m=assetMood(track);skyUV.photo.value=0;const ready=t=>{if(track&&assetMood(track)===m&&t){skyUV.vista.value=t;skyUV.photo.value=1;}};
  if(skyPhotos.has(m)){ready(skyPhotos.get(m));return}skyPhotos.set(m,null);library.image('horizon-'+m,img=>{if(!img)return;const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;skyPhotos.set(m,t);ready(t);});
 }
 function disposeCar(a){scene.remove(a.group);a.group.traverse(o=>{o.geometry?.dispose?.();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){if(m.map?.isCanvasTexture)m.map.dispose();m.dispose?.()}});}
 function clearCars(){for(const a of obj.values()){disposeCar(a);scene.remove(a.sh)}obj.clear();if(cockpit){disposeCar(cockpit);cockpit=null}}
 function load(t,id){track=t;kind=carType(id?.id||id);prev=-1;layout=planScenery(t);
  if(scenery){scene.remove(scenery.group);scenery.dispose();}
  clearCars();scenery=buildScene(track,layout,maps);scene.add(scenery.group);const p=layout.theme;night=p.night;
  scene.fog=new T.FogExp2(p.air,p.fog);scene.background=new T.Color(p.sky);env?.dispose();env=studioEnv(p);scene.environment=env;scene.environmentIntensity=night?.85:1.05;
  sun.color.set(night?'#bcd8fa':'#fff0d8');sun.intensity=night?1.03:2.17;ambient.color.set(night?'#a0b5d5':'#d0dfeb');ambient.groundColor.set(night?'#555764':'#a6967e');ambient.intensity=night?.84:1.57;
  skyUV.high.value.set(p.sky);skyUV.rim.value.set(p.air);skyUV.night.value=night?1:0;skyPhoto(p);
  cockpit=makeCockpit(kind);cockpit.group.visible=false;scene.add(cockpit.group);
  if(guideMesh){scene.remove(guideMesh);guideMesh.geometry.dispose();guideMesh.material.dispose();}
  const seg=[];for(let i=0;i<t.samples.length;i+=6){const a=t.samples[i],b=t.sampleAt(a.s+4.5);seg.push(a.x,a.y+.112,a.z,b.x,b.y+.112,b.z);}const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(seg,3));guideMesh=new T.LineSegments(gg,new T.LineBasicMaterial({color:'#71d9b8',opacity:.63,transparent:true}));scene.add(guideMesh);
 }
 function vehicle(c,player,i){const key=player?'player':actorId(c)+':'+i;if(!obj.has(key)){const a=makeCar(carType(c.carId||kind),{rival:!player,index:i});a.sh=new T.Mesh(sg,smat);scene.add(a.group,a.sh);obj.set(key,a);}return obj.get(key);}
 function render(s,mode,opts={}){
  if(!track||!backendOK)return;const p=s?.player;if(!p)return;const dt=cl(opts.dt||1/60,.001,.09),inside=mode==='cockpit';guideMesh.visible=!!opts.guide;
  forward.set(Math.sin(p.yaw),0,Math.cos(p.yaw));right.set(-forward.z,0,forward.x);
  const slope=track.sampleAt(p.s||0).grade||0,hp=p.y||0;
  let camFov=inside?73:62;if(H>W)camFov+=inside?9:8;camFov+=cl((p.speed||0)/95)*5.2;if(Math.abs(camera.fov-camFov)>.12){camera.fov=camFov;camera.updateProjectionMatrix();}
  const snap=prev<0||prevView!==mode||Math.hypot((p.x||0)-eye.x,(p.z||0)-eye.z)>48;
  if(inside){
   cockpit.group.position.set(p.x,hp+.025,p.z);cockpit.group.rotation.set(-Math.atan(slope),p.yaw,0,'YXZ');cockpit.group.visible=true;cockpit.update({...p,dt});cockpit.group.updateMatrixWorld(true);
   wanted.copy(cockpit.eye);cockpit.group.localToWorld(wanted);eye.copy(wanted);
   const steer=p.steer||0;target.copy(eye).addScaledVector(forward,30).addScaledVector(right,steer*1.1);target.y+=30*slope-.45;
   look.copy(target);camera.up.set(-forward.x*slope,1,-forward.z*slope);
  }else{
   cockpit.group.visible=false;const follow=H>W?8.4:7.35,height=H>W?3.55:2.95;
   wanted.set(p.x,hp+height,p.z).addScaledVector(forward,-follow-cl(p.speed/110)*.95);
   wanted.y-=slope*follow;const floor=track.sampleAt((p.s||0)-follow);wanted.y=Math.max(wanted.y,floor.y+1.3);
   target.set(p.x,hp+.92,p.z).addScaledVector(forward,5.2+cl(p.speed/85)*3);target.y+=slope*5;
   if(snap){eye.copy(wanted);look.copy(target);}else{eye.lerp(wanted,1-Math.exp(-dt*10));look.lerp(target,1-Math.exp(-dt*15));}camera.up.set(0,1,0);
  }
  camera.position.copy(eye);camera.lookAt(look);sky.position.copy(eye);
  sun.position.set(p.x-110,hp+94,p.z+130);sun.target.position.set(p.x,hp,p.z);rim.position.set(p.x+85,hp+45,p.z-120);rim.target.position.copy(sun.target.position);
  for(let i=-1;i<(s.opponents||[]).length;i++){const own=i<0,c=own?p:s.opponents[i],car=vehicle(c,own,i+1);const grade=own?slope:track.sampleAt(c.s||0).grade;
   car.group.visible=!(own&&inside);car.group.position.set(c.x,c.y+.06,c.z);car.group.rotation.set(-Math.atan(grade||0),c.yaw,cl((c.steer||0)*(c.speed||0)/130,-.04,.04),'YXZ');if(car.group.visible)car.update({...c,dt});
   car.sh.visible=car.group.visible;car.sh.position.set(c.x,c.y+.11,c.z);car.sh.rotation.set(-Math.atan(grade||0),c.yaw,0,'YXZ');
  }
  renderer.render(scene,camera);prev=s.time||0;prevView=mode;
 }
 return {load,render,resize(w,h,r){W=w;H=h;dpr=r;renderer.setPixelRatio(Math.min(w<720?1.7:1.5,r));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();},dispose(){backendOK=false;clearCars();scenery?.dispose();maps.dispose();env?.dispose();shadow.dispose();sg.dispose();smat.dispose();sky.geometry.dispose();sky.material.dispose();for(const t of skyPhotos.values())t?.dispose();guideMesh?.geometry?.dispose();guideMesh?.material?.dispose();renderer.dispose();}};
}
// Compatibility projection uses the same metre coordinates, grade, heading and track
// widths. No faux endless-road steering: the actual circuit bends under the player.
const poly=(c,v,co)=>{c.fillStyle=co;c.beginPath();for(let i=0;i<v.length;i++)i?c.lineTo(v[i][0],v[i][1]):c.moveTo(v[i][0],v[i][1]);c.closePath();c.fill();};
function strip(c,a,b,k,l,col){poly(c,[[a.x+a.w*k,a.y+.54],[a.x+a.w*l,a.y+.54],[b.x+b.w*l,b.y-.15],[b.x+b.w*k,b.y-.15]],col)}
function simpleCar(c,x,y,ww,carId,color,pose={}){
 const h=ww*.57;c.save();c.translate(x,y);c.scale(ww,h);
 const open=carType(carId)==='f1',proto=carType(carId)==='lemans',grad=c.createLinearGradient(0,-1,0,.06);
 grad.addColorStop(0,'#ced9dd');grad.addColorStop(.3,color);grad.addColorStop(.73,color);grad.addColorStop(1,'#24313b');
 c.fillStyle='rgba(6,11,17,.55)';c.beginPath();c.ellipse(0,-.04,.50,.135,0,0,TAU);c.fill();
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 for(const d of [-1,1]){rect(d*.37-.10,-.39,.20,.35,'#10151b');rect(d*.37-.087,-.385,.174,.07,'#454c50');rect(d*.37-.069,-.12,.139,.08,'#20252b');}
 if(open){poly(c,[[-.34,-.13],[-.29,-.50],[-.16,-.62],[-.09,-.81],[.09,-.81],[.16,-.62],[.29,-.50],[.34,-.13],[.18,-.07],[-.18,-.07]],grad);
  poly(c,[[-.11,-.54],[-.059,-.85],[.059,-.85],[.11,-.54]],'#293e4b');rect(-.053,-.78,.106,.085,'#e4ca84');
  for(const d of [-1,1]){rect(d*.17,-.50,.034,.27,'#303b42');}rect(-.40,-.57,.80,.11,color);rect(-.39,-.48,.79,.025,'#162633');
 }else{
  poly(c,[[-.47,-.18],[-.47,-.41],[-.31,-.59],[-.20,-.84],[.18,-.84],[.32,-.60],[.47,-.42],[.46,-.16],[.29,-.08],[-.30,-.08]],grad);
  poly(c,[[-.27,-.55],[-.17,-.78],[.15,-.78],[.26,-.55]],'#233b49');poly(c,[[-.22,-.60],[-.155,-.73],[.081,-.73],[.10,-.65]],'#668492');
  for(const d of [-1,1])rect(d*.28-.064,-.32,.128,.033,pose.brake?'#ff6147':'#bd3d33');rect(-.43,-.55,.86,.07,'#26353d');
 }
 poly(c,[[-.31,-.20],[.31,-.20],[.22,-.07],[-.22,-.07]],'#182026');rect(-.028,-.22,.056,.055,pose.brake?'#ff7c62':'#bb5e52');c.restore();
}
const rearLamps={
 f1:[[.50,.846,.035,.052]],lmp:[[.50,.695,.22,.014]],
 gt3:[[.20,.558,.087,.028],[.80,.558,.087,.028]]
};
function photoCar(c,im,x,y,w,pose={},tint='',id=photoType(pose.carId)){
 const h=w*im.height/im.width,d=Number(pose.steer)||0;
 c.save();c.translate(x,y);c.rotate(-d*.016);
 const shadow=c.createRadialGradient(0,0,.10*w,0,0,.54*w);
 shadow.addColorStop(0,'rgba(8,12,14,.66)');shadow.addColorStop(.66,'rgba(9,14,17,.34)');shadow.addColorStop(1,'rgba(8,12,17,0)');
 c.save();c.scale(1,.22);c.fillStyle=shadow;c.fillRect(-w*.58,-w*.58,w*1.16,w*1.16);c.restore();
 if(tint)c.filter=tint;c.drawImage(im,-w*.5,-h,w,h);c.filter='none';
 if(pose.brake>.08&&w>28){
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=Math.min(.81,pose.brake*.9);
   for(const [u,v,r,q] of rearLamps[id]||rearLamps.f1){
     c.save();c.translate((u-.5)*w,(v-1)*h);c.scale(r*w,q*h);
     const glow=c.createRadialGradient(0,0,0,0,0,1);glow.addColorStop(0,'#ffaf82');glow.addColorStop(.36,'#df432d');glow.addColorStop(1,'#cf201800');
     c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
   }c.restore();
 }
 c.restore();
}
export function photoDash(c,dash,rim,id,w,h,p){
 const spec=cockpitPhotoLayout[id];
 const [ox,oy]=spec.pivot,dh=Math.min(h*.375,w*.46),top=h-dh,scale=Math.min(w/dash.width,dh/dash.height)*.97;
 const pivotY=top+dh*oy/dash.height, sw=spec.width,sh=sw*.39;
 c.drawImage(dash,0,top,w,dh);
 c.save();c.translate(w*.5,pivotY);c.rotate(wheelRotation(p.steer,spec.angle));c.scale(scale,scale);
 c.drawImage(rim,-ox,-oy);
 c.translate(...spec.screen);
 c.fillStyle='#10191c';c.beginPath();c.roundRect(-sw*.55,-sh*.51,sw*1.1,sh*1.06,4);c.fill();
 c.strokeStyle='#596268';c.lineWidth=.85;c.stroke();
 const leds=cl((p.rpm||0)/({f1:15000,lmp:9000,gt3:8500}[id]||11000));
 for(let i=0;i<11;i++){c.fillStyle=(i+1)/12<=leds?(i<6?'#80d184':i<9?'#ebc96e':'#f88c70'):'#39484d';c.fillRect(-sw*.45+i*sw*.084,-sh*.39,sw*.058,sh*.10);}
 c.fillStyle='#ddede6';c.textAlign='center';c.textBaseline='middle';c.font='bold '+sh*.69+'px monospace';c.fillText(String(p.gear||'N'),-sw*.29,sh*.14);
 c.font='bold '+sh*.48+'px monospace';c.fillText(String(Math.round((p.speed||0)*3.6)),sw*.19,sh*.14);
 c.restore();
}
function canvasEngine(canvas,library){
 const c=canvas.getContext('2d',{alpha:false});let W=1,H=1,D=1,track,layout,kind;
 function load(t,k){track=t;kind=carType(k?.id||k);layout=planScenery(t);library.image('horizon-'+assetMood(t));library.image('tree-'+layout.theme.tree);library.image('pavement');library.image(layout.theme.sand?'aggregate':'grass');library.image('car-photo-rear-'+photoType(kind));library.image('car-photo-dash-'+photoType(kind));library.image('car-photo-wheel-'+photoType(kind));}
 function render(r,mode,opt={}){
  if(!track||!r?.player)return;const p=r.player,inside=mode==='cockpit',theme=layout.theme,night=theme.night,fo=inside?0:7.85,gr=track.sampleAt(p.s||0).grade||0;
  const yaw=p.yaw,dx=Math.sin(yaw),dz=Math.cos(yaw),camX=p.x-dx*fo,camZ=p.z-dz*fo,camY=p.y+(inside?1.02:3.25)-fo*gr,horizon=H*(inside?.467:.42),f=H*(inside?.69:.79),hw=track.width*.5;
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  const sk=c.createLinearGradient(0,0,0,H*.73);sk.addColorStop(0,theme.sky);sk.addColorStop(.70,theme.air);sk.addColorStop(1,theme.ground);c.fillStyle=sk;c.fillRect(0,0,W,H);
  const photo=library.image('horizon-'+assetMood(track));
  if(photo){const ph=Math.max(H*.70,W/photo.width*photo.height*.83),pw=ph*photo.width/photo.height,xx=mod(yaw/TAU*pw,pw)-pw;
   c.save();c.globalAlpha=.97;for(let x=xx;x<W;x+=pw)c.drawImage(photo,x,horizon-ph*.82,pw+1,ph);c.restore();}
  else{const seeds=theme.m==='alpine'?12:5;for(let layer=0;layer<2;layer++){const pts=[[0,horizon+15]];for(let i=0;i<60;i++){const x=i/59*W,a=yaw+(i/59-.5)*1.2;pts.push([x,horizon-9-Math.abs(Math.sin(a*seeds+layer)+.36*Math.sin(a*21))*H*(.043+.026*layer)]);}pts.push([W,horizon+18]);poly(c,pts,layer?theme.night?'#283841':'#7f9491':theme.night?'#34434d':'#a4b5b2');}}
  const farGround=c.createLinearGradient(0,horizon,0,H);farGround.addColorStop(0,night?'#38413e':theme.sand?'#bcac8c':'#879176');farGround.addColorStop(.34,theme.ground);farGround.addColorStop(1,night?'#2b3932':theme.sand?'#b3a077':'#647148');c.fillStyle=farGround;c.fillRect(0,horizon,W,H-horizon);
  const project=(x,y,z)=>{const X=x-camX,Z=z-camZ,d=X*dx+Z*dz;if(d<.72)return null;return {x:W*.5+(-X*dz+Z*dx)*f/d,y:horizon-(y-camY-d*gr)*f/d,w:hw*f/d,d,k:f/d}};
  const points=[];for(let s=1;s<470;){const q=track.sampleAt((p.s||0)-fo+s),v=project(q.x,q.y+.025,q.z);points.push(v?{...v,s:q.s}:null);s+=s<38?1.4:s<120?3.8:8.1;}
  const roadImage=library.image('pavement'),groundImage=library.image(theme.sand?'aggregate':'grass');
  // Scan-convert world-space UVs in short perspective spans; no faux horizon stripes.
  function roadTexture(a,b,im,k1,k2,times=1,alpha=1){
   if(!im||a.y<=b.y+.15||a.d>155)return;const top=Math.max(0,Math.floor(b.y)),bottom=Math.min(H,Math.floor(a.y)+1),step=a.d>55?3:2;
   if(bottom<=top)return;c.save();c.globalAlpha=alpha;
   for(let y=top;y<bottom;y+=step){const t=cl((y-b.y)/(a.y-b.y)),ww=b.w+(a.w-b.w)*t,xx=b.x+(a.x-b.x)*t,ds=mod(a.s-b.s+track.length*.5,track.length)-track.length*.5;
    const sourceY=Math.floor(mod((b.s+ds*t)/18,1)*im.height),dy=Math.min(step,bottom-y);
    for(let j=0;j<times;j++){const left=xx+ww*(k1+(k2-k1)*j/times),dw=ww*(k2-k1)/times;if(left+dw<0||left>W||dw<.2)continue;c.drawImage(im,0,sourceY,im.width,Math.min(2,im.height-sourceY),left,y,dw+.38,dy);}
   }c.restore();
  }
  const rails=[];for(let i=points.length-2;i>=0;i--){const a=points[i],b=points[i+1];if(!a||!b||a.y<b.y-.4)continue;
   if(a.y<-H*.1||b.y>H*1.18)continue;const alt=Math.floor(a.s/4)%2,far=cl(a.d/570),v=night?40:68;
   strip(c,a,b,-3.2,3.2,theme.sand?'#b7a37b':theme.street?'#8b8b82':Math.floor(a.s/21)%2?'#78825a':'#747f58');
   if(groundImage){roadTexture(a,b,groundImage,-4.3,-1.04,2,night?.33:.75);roadTexture(a,b,groundImage,1.04,4.3,2,night?.33:.75);}
   strip(c,a,b,-1.37,1.37,theme.street?'#686f70':theme.sand?'#a28f70':'#92927a');
   for(const side of [-1,1])strip(c,a,b,side*1.0,side*1.12,alt?'#d9d7ca':night?'#873d40':'#a74744');
   const val=Math.floor(v+far*27+hash(Math.floor(a.s/4))*2);strip(c,a,b,-1,1,'rgb('+val+','+(val+2)+','+(val+3)+')');
   roadTexture(a,b,roadImage,-1,1,1,night?.45:.96);if(night)strip(c,a,b,-1,1,'rgba(13,22,35,.27)');
   if(a.d<260)rails.push([a,b]);for(const sign of [-1,1]){strip(c,a,b,sign*.972,sign*.994,night?'#aaa9a7':'#deded4');}
   if(opt.guide&&Math.floor(a.s/9)%2)strip(c,a,b,-.014,.014,'#71bb9c');
   if(Math.abs(a.s-layout.gate)<1.8){for(let j=-5;j<5;j++)strip(c,a,b,j/5,(j+1)/5,j%2?'#e4e4da':'#34383b');}
   // Short aggregate flecks get finer with distance; fixed world coordinates avoid crawling.
   if(a.d<50&&a.w>8){for(let j=0;j<6;j++){const u=hash(j*9+Math.floor(a.s*1.7));c.fillStyle=j%2?'rgba(204,207,199,.10)':'rgba(13,20,25,.13)';c.fillRect(a.x+(u*1.9-.95)*a.w,a.y,Math.max(.6,a.k*.036),Math.max(.5,a.k*.01));}}
  }
  for(const [a,b] of rails){for(const d of [-1,1]){const k=(hw+7.1)/hw*d,x1=a.x+a.w*k,x2=b.x+b.w*k,y1=a.y,y2=b.y;
   if(Math.max(x1,x2)<-.05*W||Math.min(x1,x2)>W*1.05)continue;
   poly(c,[[x1,y1-a.k*.43],[x1,y1-a.k*.66],[x2,y2-b.k*.66],[x2,y2-b.k*.43]],theme.street?'#959d9b':'#a5adad');
   poly(c,[[x1,y1-a.k*.29],[x1,y1-a.k*.42],[x2,y2-b.k*.42],[x2,y2-b.k*.29]],'#58636a');
   if(Math.floor(b.s/8)!==Math.floor(a.s/8)){c.fillStyle='#6d767a';c.fillRect(x1,y1-a.k*.4,Math.max(.6,a.k*.10),a.k*.43);}
  }}
  // Trackside architecture is built in metres and projected face by face; a pit
  // garage foreshortens along the straight rather than facing the car as a flat box.
  function structure(o){
   const proj=(a,h,b)=>project(o.x+Math.cos(o.yaw)*a+Math.sin(o.yaw)*b,o.y+h,o.z-Math.sin(o.yaw)*a+Math.cos(o.yaw)*b);
   const face=(v,col)=>{const out=v.map(x=>proj(...x));if(out.every(Boolean))poly(c,out.map(p=>[p.x,p.y]),col);};
   const edge=(a,b,col,width=.1)=>{const A=proj(...a),B=proj(...b);if(!A||!B)return;c.strokeStyle=col;c.lineWidth=cl((A.k+B.k)*.5*width,.5,6);c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.stroke();};
   const side=-o.side,he=o.height,len=o.length,L=len*.5,fw=o.type==='pits'?4.5:o.type==='stand'?4.6:5.7+hash(o.seed)*3;
   const camLocalX=(camX-o.x)*Math.cos(o.yaw)-(camZ-o.z)*Math.sin(o.yaw);
   const camLocalZ=(camX-o.x)*Math.sin(o.yaw)+(camZ-o.z)*Math.cos(o.yaw),visible=Math.sign(camLocalX)||side,end=Math.sign(camLocalZ)||1;
   const sideFace=(a,y0,y1,z0,z1,co)=>face([[a,y0,z0],[a,y1,z0],[a,y1,z1],[a,y0,z1]],co);
   // Soft projected footprint gives sun-side sections a foothold in the scenery.
   face([[-fw,-.04,-L],[fw+2,-.04,-L+1],[fw+2,-.04,L+1],[-fw,-.04,L]],night?'rgba(16,22,27,.35)':'rgba(30,40,34,.16)');
   if(o.type==='stand'){
    for(let r=5;r>=0;r--){const a=side*(fw-r*1.45),h=1+r*.69;
     sideFace(a,0,h,-L,L,night?'#545e65':'#6a7a7e');face([[a,h,-L],[a-side*1.43,h,-L],[a-side*1.43,h,L],[a,h,L]],r%2?'#8a9997':'#7c8f93');
     if(proj(a,h,0)?.k>1.0){const n=Math.floor(len/1.16);for(let j=0;j<n;j++){const b=-L+.5+j*len/n,k=hash(o.seed+r*49+j*8);
       if(k<.16)continue;sideFace(a+.01*side,h-.02,h+.36,b,b+.30,k>.67?'#ac8c72':k>.34?'#455963':'#718e91');}}
    }
    for(let j=-1;j<=1;j++){const b=j*L*.88;edge([-side*fw,1,b],[-side*fw,he+1,b],'#697679',.23);edge([-side*fw,he+.6,b],[side*(fw+.8),he+1.14,b],'#8d9897',.22);}
    face([[-fw-1,he+1,-L-.7],[fw+1,he+1,-L-.7],[fw+1,he+1,L+.7],[-fw-1,he+1,L+.7]],night?'#8d9ba4':'#d0d1c5');
    edge([side*(fw+1),he+.85,-L-.7],[side*(fw+1),he+.85,L+.7],'#e7e7d9',.22);return;
   }
   const a=visible*fw;
   sideFace(a,0,he,-L,L,night?'#6c777d':o.type==='pits'?'#b8bab2':'#939c9b');
   face([[-fw,0,end*L],[-fw,he,end*L],[fw,he,end*L],[fw,0,end*L]],night?'#46535b':'#818d8e');
   face([[-fw,he,-L],[fw,he,-L],[fw,he,L],[-fw,he,L]],night?'#8c9aa2':'#c4c7bb');
   if(o.type==='pits'){
    const zz=end*(L+.02);face([[-fw*.85,he*.60,zz],[-fw*.85,he*.81,zz],[fw*.90,he*.81,zz],[fw*.90,he*.60,zz]],night?'#b4a487':'#56717e');
    for(let k=-2;k<=2;k++)edge([k*fw*.32,he*.59,zz],[k*fw*.32,he*.82,zz],'#a2afac',.13);
    face([[-fw*.74,.11,zz],[-fw*.74,2.51,zz],[-fw*.23,2.51,zz],[-fw*.23,.11,zz]],'#51656b');
    sideFace(a,he*.56,he*.85,-L+.3,L-.3,night?'#a18e72':'#577180');
    for(let b=-L+2.8,n=0;b<L-1;b+=5.7,n++){
      sideFace(a,0,3.34,b-2.32,b+2.32,night?'#34434a':'#465254');
      for(let j=0;j<3;j++)edge([a,1+j*.64,b-2.17],[a,1+j*.64,b+2.17],'#637374',.05);
      edge([a,0,b-2.47],[a,3.65,b-2.47],'#808f90',.23);
      sideFace(a,3.36,3.65,b-2.48,b+2.48,n%3===0?'#b16c52':'#345a67');
      edge([a,he*.57,b],[a,he*.85,b],'#bfc9c5',.12);
    }
    edge([a,he*.90,-L],[a,he*.90,L],night?'#d6c197':'#e6e4d7',.25);
   }else{
    for(let level=1;level<=Math.min(9,Math.floor(he/3.5));level++){
     const hh=level*3.2;sideFace(a,hh-.32,hh+.46,-L+.52,L-.52,night?'#9c9585':'#576e7a');if(level%2)for(let k=-L+3;k<L;k+=4.4)edge([a,hh-.36,k],[a,hh+.49,k],'#84918f',.14);
    }
    face([[-fw*.40,he+.02,-L*.25],[fw*.35,he+.02,-L*.25],[fw*.35,he+1.12,-L*.25],[-fw*.40,he+1.12,-L*.25]],'#747e83');
   }
  }
  const draw=[];for(const o of layout.props){const ds=mod(o.s-(p.s||0)+fo+15,track.length)-15;if(ds<0||ds>440)continue;const pr=project(o.x,o.y,o.z);if(pr&&pr.x>-W*.35&&pr.x<W*1.35)draw.push({...pr,o});}
  for(const a of r.opponents||[]){const pr=project(a.x,a.y+.04,a.z);if(pr&&pr.d<450)draw.push({...pr,car:a});}
  draw.sort((a,b)=>b.d-a.d);
  const treeImg=library.image('tree-'+theme.tree);
  for(const item of draw){const {x,y,k,o,car}=item;if(car){const rival=library.image('car-photo-rear-'+photoType(car.carId));if(rival){photoCar(c,rival,x,y,2.22*k,car,'saturate(.73) brightness(.88)');continue;}simpleCar(c,x,y,2.05*k,car.carId,['#e28a57','#76a5a9','#b2c2ce','#ac7895'][Math.abs(Number(String(car.id).replace(/\D/g,''))||0)%4],car);continue;}
   const hi=k*o.height,wid=k*(o.type==='tree'?o.height*.7:o.type==='building'?17:o.type==='pits'?15:o.type==='stand'?21:o.type==='board'?1.7:1);
   if(o.type==='tree'){if(treeImg)c.drawImage(treeImg,x-wid/2,y-hi,wid,hi);continue;}
   if(o.type==='lamp'||o.type==='gantryPost'){c.fillStyle='#637279';c.fillRect(x,y-hi,Math.max(.55,.15*k),hi);if(o.type==='lamp'){c.fillStyle=night?'#fff3ab':'#c7ccc9';c.fillRect(x-1.5*k,y-hi,1.9*k,Math.max(1,.2*k));}continue;}
   if(o.type==='board'){c.fillStyle='#ebede4';c.fillRect(x-wid*.5,y-hi,wid,k*.9);if(k>4){c.fillStyle='#263442';c.textAlign='center';c.font='bold '+k*.57+'px sans-serif';c.fillText(o.seed,x,y-hi+k*.68);}continue;}
   if(['stand','pits','building'].includes(o.type)){structure(o);continue;}
   const main=o.type==='building'?'#829095':o.type==='stand'?'#516672':'#a7adaa';c.fillStyle=main;c.fillRect(x-wid*.5,y-hi,wid,hi);poly(c,[[x+wid*.5,y],[x+wid*.68,y-hi*.12],[x+wid*.68,y-hi*1.05],[x+wid*.5,y-hi]],'#607175');
   c.fillStyle=o.type==='stand'?'#bcc6c4':'#d8d9cb';c.fillRect(x-wid*.55,y-hi,wid*1.10,Math.max(.75,hi*.07));c.fillStyle=night?'#bbae7f':'#536b76';
   const rows=o.type==='building'?Math.floor(o.height/3):o.type==='stand'?4:2;for(let i=1;i<=rows;i++)c.fillRect(x-wid*.45,y-hi+hi*i/(rows+1),wid*.88,Math.max(.8,hi/(rows+1)*.24));
  }
  const gate=track.sampleAt(layout.gate),gp=project(gate.x,gate.y+7,gate.z);if(gp&&gp.d<220){c.fillStyle='#263c45';c.fillRect(gp.x-gp.w*1.3,gp.y-.7*gp.k,gp.w*2.6,1.5*gp.k);if(gp.k>5){c.fillStyle='#e2e7df';c.font='bold '+Math.max(5,gp.k*.62)+'px sans-serif';c.textAlign='center';c.fillText(track.spec?.name||'APEX CIRCUIT',gp.x,gp.y+.35*gp.k,gp.w*2.3);}}
  if(inside){const id=photoType(kind),dash=library.image('car-photo-dash-'+id),rim=library.image('car-photo-wheel-'+id);if(dash&&rim)photoDash(c,dash,rim,id,W,H,p);else drawCockpit2D(c,kind,W,H,p);}
  else{const im=library.image('car-photo-rear-'+photoType(kind)),w=Math.min(W*.46,H*.52),cx=W*(.5-(p.steer||0)*.011);
   if(im)photoCar(c,im,cx,H*.885,w,p);else simpleCar(c,cx,H*.85,w*.88,kind,'#e3b86a',p);}
 }
 return {load,render,resize(w,h,d){W=w;H=h;D=Math.min(1.6,d);canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)},dispose(){}};
}
function imageLibrary(){const cache=new Map();return {image(key,callback){let e=cache.get(key);if(!e){e={image:null,done:false,subs:[]};cache.set(key,e);const im=new Image();im.onload=()=>{e.done=true;e.image=im;
   if(key.startsWith('horizon-')){const overlap=Math.round(im.width*.15),c=document.createElement('canvas');c.width=im.width-overlap;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
    // Circular feather once at decode time: longitude never reveals a jump in clouds.
    for(let i=0;i<overlap;i++){g.globalAlpha=1-i/(overlap-1);g.drawImage(im,c.width+i,0,1,c.height,i,0,1,c.height);}e.image=c;}
   e.subs.splice(0).forEach(f=>f(e.image));};im.onerror=()=>{e.done=true;e.subs.splice(0).forEach(f=>f(null));};im.src=key.startsWith('car-photo-')?new URL('./'+key+'.webp',import.meta.url).href:url(key);}
 if(callback){if(e.done)callback(e.image);else e.subs.push(callback);}return e.image;}};}
export function createWorld(container,{onError,forceCanvas=false}={}){
 let canvas,engine,backend='canvas',track,vehicle,dead=false;const library=imageLibrary();
 function surface(){const c=document.createElement('canvas');c.style.cssText='width:100%;height:100%;display:block;position:absolute;inset:0;pointer-events:none';c.setAttribute('aria-hidden','true');container.append(c);return c;}
 canvas=surface();function fallback(error){if(dead)return;try{engine?.dispose()}catch{}canvas.remove();canvas=surface();engine=canvasEngine(canvas,library);backend='canvas';resize();if(track)engine.load(track,vehicle);if(error)onError?.(error);}
 try{const gl=!forceCanvas&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(gl){engine=gpuEngine(canvas,gl,library);backend='three';canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback(new Error('WebGL context lost; switched to compatibility renderer.'));});}else fallback();}
 catch(e){fallback(e)}
 function resize(){if(!engine)return;const w=Math.max(1,container.clientWidth||globalThis.innerWidth||800),h=Math.max(1,container.clientHeight||globalThis.innerHeight||600);engine.resize(w,h,globalThis.devicePixelRatio||1);}
 const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;ro?.observe(container);globalThis.addEventListener?.('resize',resize);resize();
 return {get backend(){return backend},load(t,k){track=t;vehicle=k;try{engine.load(t,k)}catch(e){if(backend==='three')fallback(e);else throw e}},render(r,v='chase',o={}){try{engine.render(r,v,o)}catch(e){if(backend==='three'){fallback(e);engine.render(r,v,o)}else throw e}},resize,dispose(){dead=true;ro?.disconnect();globalThis.removeEventListener?.('resize',resize);engine.dispose();canvas.remove();}};
}
