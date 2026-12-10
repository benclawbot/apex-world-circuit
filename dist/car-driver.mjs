// Driver-relative racing glove rig: +X is the driver's left; -Z faces the driver.
// Fingers are modelled folded around the wheel cross-section, not painted over it.
import * as T from './vendor/three.module.min.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), tau=Math.PI*2;
let weave;const palette=new Map();
function fabric(){if(weave||typeof document==='undefined')return weave;const c=document.createElement('canvas');c.width=c.height=64;let ctx=c.getContext('2d');if(!ctx)return;let a=ctx.createImageData(64,64),seed=714219;for(let y=0;y<64;y++)for(let x=0;x<64;x++){seed=(seed*1664525+1013904223)>>>0;let n=189+((x+((y>>1)%2))%3===0?27:3)+(y%3===1?10:0)+(seed>>>28);let i=(y*64+x)*4;a.data.set([n,n,n,255],i)}ctx.putImageData(a,0,0);weave=new T.CanvasTexture(c);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(2.3,2.9);weave.colorSpace=T.SRGBColorSpace;return weave}
function finish(name,color,rough,tex=false){if(palette.has(name))return palette.get(name);let m=new T.MeshStandardMaterial({color,roughness:rough,metalness:0,side:T.DoubleSide});m.name=name;if(tex)m.map=fabric()||null;palette.set(name,m);return m}
function basket(){let bins=new Map();
 function put(mat,p,u,ix){let b=bins.get(mat);if(!b)bins.set(mat,b={p:[],u:[],ix:[]});let v=b.p.length/3;b.p.push(...p);b.u.push(...u);for(const i of ix)b.ix.push(v+i)}
 // Rings of an elliptical cross-section following a curve; endcaps and tapered ends.
 function cord(m,points,rx,rz,normal=V(0,0,1),N=9){let p=[],u=[],ix=[];for(let j=0;j<points.length;j++){let along=points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(j-1,0)]).normalize();let a=new T.Vector3().crossVectors(normal,along);if(a.lengthSq()<.002)a.crossVectors(V(0,1,0),along);a.normalize();let b=new T.Vector3().crossVectors(along,a).normalize();for(let i=0;i<N;i++){let ang=i*tau/N,r1=Array.isArray(rx)?rx[j]:rx,r2=Array.isArray(rz)?rz[j]:rz,pp=points[j].clone().addScaledVector(a,r1*Math.cos(ang)).addScaledVector(b,r2*Math.sin(ang));p.push(...pp.toArray());u.push(i/N,j/(points.length-1));if(j){let k=j*N+i,k2=j*N+(i+1)%N;ix.push(k-N,k2-N,k,k2-N,k2,k)}}}for(let i=1;i<N-1;i++){ix.push(0,i+1,i);let k=(points.length-1)*N;ix.push(k,k+i,k+i+1)}put(m,p,u,ix)}
 function tab(m,outline){let p=[],u=[],ix=[];for(let i=0;i<outline.length;i++){let [x,y,z]=outline[i];p.push(x,y,z);u.push(x*30,y*30);if(i>=2)ix.push(0,i-1,i)}put(m,p,u,ix)}
 function emit(g){for(let [m,b] of bins){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));geo.setIndex(b.ix);geo.computeVertexNormals();g.add(new T.Mesh(geo,m))}}return {cord,tab,emit}}
const ids=['f1','lmp','gt3'];
export function mountDriver(cabin,wheel,k){const id=ids[k]||'lmp',left=1,right=-1,slate=finish('slate aramid knit',0x47535a,.96,true),patch=finish('ash woven cuff flash',0xa6aba5,.96,true),knuckle=finish('smoke grey suede',0x606769,.98,true),leather=finish('graphite palm',0x2a3034,.91,true),seam=finish('flatlock thread',0xa9aaa0,.93),stripe=finish('copper stitch '+id,[0x9a4831,0xb47636,0x985837][k],.91),suit=finish('sleeve aramid',0x353a40,.85,true);
let arms=[];
for(let sign of [left,right]){
const hand=new T.Group();hand.name=sign===left?'Left glove · thumb inboard':'Right glove · thumb inboard';wheel.add(hand);
let center=k===2?.149:k===0?.147:.144,offset=k===2?.007:.005;
const P=(x,y,z)=>V(sign*(center+x),y+offset,z);
let b=basket(), ln=(m,pts,r,d=r,n=9)=>b.cord(m,pts.map(a=>P(...a)),r,d,V(0,0,-1),n);
let base=[[.045,-.073,-.049],[.035,-.053,-.044],[.021,-.032,-.046],[.009,-.012,-.050],[.005,.010,-.050],[.010,.026,-.047],[.018,.031,-.036]];
ln(leather,base,[.025,.033,.034,.035,.034,.026,.012],[.019,.020,.020,.019,.020,.016,.009],16);
// Asymmetric stitched back panel, flattened over the metacarpals.
ln(slate,[[.034,-.052,-.063],[.023,-.038,-.064],[.014,-.020,-.067],[.008,-.001,-.069],[.009,.015,-.067],[.015,.025,-.060]],[.016,.029,.029,.029,.025,.012],[.006,.007,.008,.008,.008,.005],14);
for(let j=0;j<4;j++){
 // index high and inboard; ring and little progressively shorter. Distinct folded
 // knuckles run over the outside rim, fingertips curling back onto its far side.
 let y=.026-j*.0141,reach=.039-j*.0026;
 ln(j%2===0?slate:knuckle,[[.002,y,-.060],[.018,y+.004,-.062],[.033,y+.003,-.049],[reach+.007,y+.002,-.034],[reach+.006,y,-.016],[reach-.001,y-.003,-.004],[.019,y-.004,.004]],[.007,.009,.009,.0085,.008,.007,.005],[.005,.007,.008,.008,.007,.006,.004],10);
 ln(leather,[[.031,y+.004,-.053],[.043-j*.002,y+.003,-.039],[.045-j*.002,y+.001,-.026]],[.007,.0075,.006],[.004,.005,.004]);
 ln(seam,[[.005,y+.005,-.066],[.018,y+.007,-.068],[.026,y+.005,-.062]],.0008,.0009,6);
}
// Thumb folds inward over the wheel spoke, separately from the four outer fingers.
ln(slate,[[.008,-.027,-.061],[-.008,-.018,-.061],[-.020,-.006,-.058],[-.030,.001,-.049],[-.036,.002,-.037],[-.033,.001,-.031]],[.014,.015,.013,.011,.009,.005],[.008,.011,.010,.009,.007,.004],12);
ln(knuckle,[[-.017,-.014,-.069],[-.024,-.008,-.064],[-.031,-.004,-.056]],[.005,.006,.004],[.003,.003,.0025]);
ln(stripe,[[.038,-.047,-.068],[.029,-.031,-.073],[.021,-.017,-.076],[.018,-.008,-.078]],.003,.0023,8);
ln(seam,[[.009,-.046,-.066],[.001,-.030,-.071],[-.008,-.013,-.072]],.0009,.0011,6);
// Protective gauntlet and continuous cuff detail.
ln(slate,[[.052,-.088,-.057],[.046,-.077,-.053],[.040,-.064,-.050],[.035,-.055,-.049]],[.032,.034,.035,.030],[.024,.025,.023,.019],16);
ln(leather,[[.052,-.087,-.057],[.050,-.083,-.055]],[.034,.034],[.026,.025],16);
ln(patch,[[.047,-.079,-.055],[.046,-.076,-.054]],[.035,.035],[.026,.026],16);
b.emit(hand);
// Sleeve extends from a driver-relative elbow to the rotating wrist. Its pose
// is independent of the rim, so right and left shoulders do not orbit the hub.
let arm=new T.Group();arm.name=sign===left?'Left forearm':'Right forearm';cabin.add(arm);let a=basket();let radii=[.052,.051,.047,.047,.043,.044,.040,.037,.034,.030],zs=[0,.12,.26,.39,.51,.58,.69,.80,.93,1],axis=zs.map(t=>V(0,t,0));a.cord(suit,axis,radii,radii.map(r=>r*.78),V(0,0,1),14);
for(let t of [.29,.52,.68,.81]){let r=.051-.016*t;let seamPath=[];for(let i=0;i<=12;i++){let an=i*tau/12;seamPath.push(V(Math.cos(an)*r,t+.009*Math.cos(an+.5),Math.sin(an)*r*.77))}a.cord(knuckle,seamPath,.0017,.002,V(0,1,0),5)}
a.cord(knuckle,[V(sign*.045,.27,-.020),V(sign*.044,.48,-.017),V(sign*.038,.68,-.017),V(sign*.034,.87,-.014)],[.007,.006,.005,.004],[.002,.002,.002,.002],V(0,0,1),6);a.emit(arm);
let wrist=P(.052,-.088,-.057),elbow=wheel.position.clone().add(V(sign*.242,-.245,-.215));
arms.push({arm,wrist,elbow,end:new T.Vector3(),dir:new T.Vector3()});
}
const axis=V(0,1,0);function update(){wheel.updateMatrix();for(const a of arms){a.end.copy(a.wrist).applyMatrix4(wheel.matrix);a.dir.copy(a.end).sub(a.elbow);let len=a.dir.length();a.arm.position.copy(a.elbow);a.arm.scale.set(1,len,1);a.arm.quaternion.setFromUnitVectors(axis,a.dir.multiplyScalar(1/Math.max(len,1e-5)))}}update();return update}
