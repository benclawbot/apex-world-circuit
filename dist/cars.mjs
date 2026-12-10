import {drawDriverHands} from './driver-hands.mjs';
// Apex: fictional bespoke racing chassis. All dimensions in metres, +Z forward.
import * as T from './vendor/three.module.min.js';
import {wheelRotation} from './cockpit-steering.mjs';
import {cabin} from './car-cabin.mjs';
import {shell} from './car-coachwork.mjs';
const PI=Math.PI,TAU=PI*2;
const def=[
 {h:'#e64125',s:'#f7eee0',accent:'#77ecff',wheel:.345,track:1.63,ax:[-1.45,1.58],eye:[0,.91,-.3],name:'FORMULA 01'},
 {h:'#087a80',s:'#f2e6c7',accent:'#ffc934',wheel:.342,track:1.61,ax:[-1.42,1.45],eye:[-.23,.84,.15],name:'PROTOTYPE 07'},
 {h:'#36519d',s:'#f2b84b',accent:'#ff763b',wheel:.338,track:1.57,ax:[-1.3,1.36],eye:[.31,1.01,-.07],name:'GRAND TOUR 53'}];
function cls(id){id=String(id).toLowerCase();return /gt|tour/.test(id)?2:/le.?mans|lmp|proto|endurance|hyper|lmh/.test(id)?1:0}
const cache=new Map();
function mat(co,metal=.15,rough=.37,extra={}){const k=JSON.stringify([co,metal,rough,extra]);if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color:co,metalness:metal,roughness:rough,...extra}));return cache.get(k)}
const carbon=mat('#22272c',.38,.42), black=mat('#121418',.16,.55), rubber=mat('#242324',.04,.85),alloy=mat('#898c94',.78,.26),darkalloy=mat('#4f5359',.68,.34),seat=mat('#24272a',.06,.86),glass=mat('#19313d',.58,.17), lamp=mat('#dff8ff',.16,.14,{emissive:0xb3f3ff,emissiveIntensity:.88}),red=mat('#ca2018',.23,.18,{emissive:0xe92015,emissiveIntensity:.65});
// Small seamless material maps give the full 3D cockpit tactile detail.
function weave(m,tread=false){
 const N=64,bytes=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)*Math.PI/8,v=(y+.5)*Math.PI/8;
  const grain=((x*17+y*41+x*y*13)%23-11)/11;
  const a=tread?.08*Math.sin(v*2+u):.13*Math.sin(u)*Math.cos(v*.5);
  const b=tread?.18*Math.sin(v*2+u)+.07*grain:.13*Math.sin(v)*Math.cos(u*.5);
  const off=(y*N+x)*4;
  bytes[off]=128+Math.round(127*a);bytes[off+1]=128+Math.round(127*b);bytes[off+2]=Math.round(127+127*Math.sqrt(1-a*a-b*b));bytes[off+3]=255;
 }
 const t=new T.DataTexture(bytes,N,N,T.RGBAFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tread?8:6,tread?4:7);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
 m.normalMap=t;m.normalScale.setScalar(tread?.55:.49);
}
weave(carbon);weave(rubber,true);weave(seat,true);
const geo=new Map(), unitBox=new T.BoxGeometry(1,1,1), unitBall=new T.SphereGeometry(1,16,10);
function mesh(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
function box(g,m,x,y,z,w,h,l){let o=mesh(g,unitBox,m,x,y,z);o.scale.set(w,h,l);return o}
function ball(g,m,x,y,z,w,h,l){let o=mesh(g,unitBall,m,x,y,z);o.scale.set(w,h,l);return o}
function cyl(g,m,x,y,z,a,b,len,n=12){let k=[a,b,len,n].join();if(!geo.has(k))geo.set(k,new T.CylinderGeometry(a,b,len,n));return mesh(g,geo.get(k),m,x,y,z)}
function bar(g,m,ax,ay,az,bx,by,bz,r=.02){let v=new T.Vector3(bx-ax,by-ay,bz-az),o=cyl(g,m,(ax+bx)/2,(ay+by)/2,(az+bz)/2,r,r,v.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
// Sections [z, halfwidth, bottom y, top y]; eight longitudinal chine lines, beveled corners.
function hull(g,m,rows,shift=0){const p=[],ix=[],uv=[];for(const [z,w,b,t] of rows){let h=t-b;for(let [xx,yy] of [[-1,.23],[-.97,.58],[-.79,.93],[-.49,1],[.49,1],[.79,.93],[.97,.58],[1,.23],[.82,0],[-.82,0]]){p.push(shift+xx*w,b+yy*h,z);uv.push((xx+1)*.5,z*.38);}}
let n=10;for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){let a=(j-1)*n+i,b=(j-1)*n+(i+1)%n,c=b+n,d=a+n;ix.push(a,d,b,b,d,c)}
for(let i=1;i<n-1;i++){ix.push(0,i,i+1);let last=(rows.length-1)*n;ix.push(last,last+i+1,last+i)}
let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();return mesh(g,geom,m)}
function wing(g,m,x,y,z,w,l,pitch=0){let o=hull(g,m,[[z-l*.5,w*.48,y+.015,y+.031],[z-l*.29,w*.5,y,y+.052],[z+l*.5,w*.49,y+.024,y+.032]]);o.position.x=x;o.rotation.x=pitch;return o}
function mirror(g,m,s,x,y,z){bar(g,carbon,s*(x-.16),y-.09,z-.06,s*x,y,z,.018);ball(g,m,s*x,y,z,.092,.049,.085);box(g,alloy,s*x,y,z-.069,.112,.055,.013)}
function wheel(g,s,z,D,lite){let pivot=new T.Group();pivot.position.set(s*D.track/2,D.wheel,z);g.add(pivot);let spin=new T.Group();pivot.add(spin);let r=D.wheel,w=z<0?.325:.285;
// Lathed slick casing: rolled shoulders, subtly crowned contact patch and sidewall lips.
let prof=[[.64,-.99],[.82,-1.03],[.93,-.985],[.984,-.88],[1,-.68],[1.005,0],[1,.68],[.984,.88],[.93,.985],[.82,1.03],[.64,.99]];
let key='slick'+r+','+w+','+lite;if(!geo.has(key))geo.set(key,new T.LatheGeometry(prof.map(([rr,x])=>new T.Vector2(rr*r,x*w*.5)),lite?24:48));
mesh(spin,geo.get(key),rubber).rotation.z=PI/2;
if(!lite){for(let rr of [.805,.92]){let ring=mesh(spin,new T.TorusGeometry(r*rr,.0025,4,40),rubber,s*w*.514,0,0);ring.rotation.y=PI/2}
 for(let i=0;i<2;i++){let ring=mesh(spin,new T.TorusGeometry(r*.868,.0035,4,8,.38),darkalloy,s*w*.516,0,0);ring.rotation.order='YXZ';ring.rotation.y=PI/2;ring.rotation.z=i*PI+.4}}
let side=s*(w/2+.001);function face(m,rr,off){let a=cyl(spin,m,side+s*off,0,0,rr,rr,.01,lite?16:28);a.rotation.z=PI/2}
face(black,r*.8,0);face(darkalloy,r*.67,.005);face(alloy,r*.43,.008);if(!lite){for(let i=0;i<10;i++){let a=i*TAU/10;bar(spin,alloy,side+s*.013,Math.cos(a)*r*.17,Math.sin(a)*r*.17,side+s*.014,Math.cos(a+.13)*r*.69,Math.sin(a+.13)*r*.69,.012)}face(black,r*.21,.019);face(mat(D.s),r*.09,.024)}return {spin,pivot,front:z>0}}
function steering(g,D,x,y,z,gt=false){let t=new T.Group();t.position.set(x,y,z);g.add(t);if(gt){let rim=mesh(t,new T.TorusGeometry(.156,.021,8,32),black);rim.scale.y=.87;bar(t,carbon,-.14,.035,0,.14,.035,0,.017);bar(t,carbon,0,-.01,0,0,-.128,0,.019)}else{for(let s of [-1,1]){bar(t,rubber,s*.14,-.075,0,s*.14,.077,0,.028);bar(t,carbon,s*.14,.065,0,s*.079,.09,0,.014);bar(t,carbon,s*.14,-.067,0,s*.071,-.081,0,.014)}}box(t,carbon,0,0,0,.216,.129,.045);box(t,glass,0,.012,-.027,.103,.058,.01);for(let i=0;i<7;i++)ball(t,i<4?lamp:red,(i-3)*.018,.056,-.026,.006,.004,.004);for(let s of [-1,1])for(let i=0;i<3;i++)ball(t,i===0?red:i===1?mat(D.s):alloy,s*.081,.027-i*.027,-.028,.008,.008,.008);return t}
// Profiled panels use an actual side section, rather than boxes protruding through bodywork.
function sidePanel(g,m,x,pts,thick){let p=[],idx=[],n=pts.length;for(let h of [-1,1])for(let [z,y] of pts)p.push(x+h*thick*.5,y,z);
 const caps=T.ShapeUtils.triangulateShape(pts.map(([z,y])=>new T.Vector2(z,y)),[]);for(let [a,b,c] of caps)idx.push(a,b,c,n+c,n+b,n+a);
 for(let i=0;i<n;i++){let j=(i+1)%n;idx.push(i,j,n+j,i,n+j,n+i)}
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(idx);let flat=geom.toNonIndexed();flat.computeVertexNormals();return mesh(g,flat,m)}
function rearAssembly(g,proto,lite){const lens=red.clone();lens.name="rear brake lenses";g.userData.brakeLens=lens;const back=proto?-2.37:-2.223,yy=proto?.493:.50,end=proto?1:.985;
 const bladeY=proto?.875:.99,bladeZ=proto?-2.12:-2.03;wing(g,carbon,0,bladeY,bladeZ,2*end,.32);
 box(g,carbon,0,bladeY+.05,bladeZ-.154,2*end-.035,.024,.009);
 for(let d of [-1,1]){
 const x=d*end;
 sidePanel(g,carbon,x,[[bladeZ+.19,bladeY+.095],[bladeZ-.18,bladeY+.09],[bladeZ-.208,bladeY+.056],[bladeZ-.20,bladeY-.08],[bladeZ+.10,bladeY-.045],[bladeZ+.19,bladeY+.012]],.014);
 const sx=d*(proto?.55:.43);
 sidePanel(g,darkalloy,sx,[[bladeZ+.38,.62],[bladeZ+.055,.64],[bladeZ-.09,bladeY+.077],[bladeZ+.017,bladeY+.081],[bladeZ+.11,bladeY+.063],[bladeZ+.123,bladeY+.041],[bladeZ+.018,bladeY+.035],[bladeZ+.008,bladeY+.019],[bladeZ+.128,.77]],.025);
 for(let t of [0,.085]){let o=cyl(g,alloy,sx+d*.019,.68+t,bladeZ+.16-t,.01,.01,.016,8);o.rotation.z=PI/2}
 // Smoke-colored lens bezel follows the upper trailing shoulder; segmented lamps sit inside its outline.
 const middle=d*(proto?.58:.52),span=proto?.42:.46;
 let housing=box(g,black,middle,yy,back,span+.053,.063,.045);housing.rotation.z=d*.095;
 for(let i=0;i<(lite?4:9);i++){let N=lite?4:9,delta=((i+.5)/N-.5)*span;
 let led=box(g,lens,middle+delta,yy+delta*d*.095,back-.024,span/N*.86,.020,.008);led.rotation.z=d*.095}
 const ex=d*(proto?.34:.25),hy=proto?.307:.336;
 for(let [rr,len,z,m] of [[.066,.085,back-.004,darkalloy],[.058,.035,back-.053,alloy],[.047,.008,back-.073,black]]){let o=cyl(g,m,ex,hy,z,rr,rr,len,20);o.rotation.x=PI/2}
 }
 // Diffuser throat and progressively shorter outer strakes.
 hull(g,carbon,[[back-.03,.808,.119,.199],[back+.20,.84,.082,.148],[back+.64,.81,.076,.102]]);
 for(let j=-3;j<=3;j++){let t=Math.abs(j)/3;
 sidePanel(g,carbon,j*.221,[[back-.05+t*.06,.086],[back-.047+t*.06,.213-t*.015],[back+.18,.166],[back+.64-.2*t,.096],[back+.62-.2*t,.082]],.014)}
 box(g,black,0,.288,back-.023,.116,.078,.022);
 for(let row=0;row<2;row++)for(let j=-1;j<=1;j++)box(g,red,j*.026,.275+.026*row,back-.037,.016,.012,.006);
}
function racePaint(color){const key="clearcoat:"+color;if(!cache.has(key)){let m=new T.MeshPhysicalMaterial({color,metalness:.46,roughness:.30,clearcoat:1,clearcoatRoughness:.18});cache.set(key,m)}return cache.get(key)}
function commonClosed(g,k,D,m,trim,lite){let proto=k===1,body=proto?[[-2.35,.84,.18,.48],[-2.12,.98,.14,.67],[-1.52,.99,.14,.72],[-.8,.91,.13,.58],[.4,.86,.13,.52],[1.48,.98,.14,.61],[2.14,.89,.16,.39],[2.38,.61,.19,.31]]:[[-2.18,.7,.24,.62],[-1.94,.94,.17,.73],[-1.23,.98,.15,.82],[-.65,.93,.15,.77],[.55,.91,.15,.71],[1.45,.96,.16,.72],[2.07,.85,.22,.49],[2.24,.65,.25,.45]];
hull(g,carbon,[[body[0][0]-.06,.89,.11,.17],[0,.98,.095,.15],[body.at(-1)[0]+.08,.92,.12,.16]]);
for(let s of [-1,1]){
let head=box(g,lamp,s*.72,proto?.495:.532,2.01,proto?.075:.27,.036,proto?.34:.11);head.rotation.y=s*.19;
box(g,carbon,s*.89,.21,-.06,.105,.16,1.38);mirror(g,m,s,proto?.77:.99,proto?.77:.89,.36);
if(!lite){for(let j=0;j<5;j++){box(g,black,s*.77,.734,1.11+j*.064,.14,.011,.021)}for(let j=0;j<3;j++)box(g,black,s*(.17+j*.073),.52,1.62,.031,.013,.24);bar(g,trim,s*.85,.47,-1.98,s*.93,.43,-.81,.024)}
}
rearAssembly(g,proto,lite);
let front=proto?2.342:2.226;
for(let side of [-1,1]){
let low=box(g,black,side*(proto?.53:.51),proto?.273:.332,front,.31,.071,.037);
let lens=box(g,lamp,side*(proto?.58:.48),proto?.308:.387,front+.006,proto?.125:.27,.024,.021);lens.rotation.z=side*.09;}
if(proto){hull(g,m,[[-1.92,.024,.55,.79],[-1.22,.027,.62,1.02],[-.4,.025,.86,1.08]])}
else{box(g,black,0,.345,2.19,1.14,.12,.047)}
}
function formula(g,D,m,trim,lite){hull(g,carbon,[[-2.1,.61,.1,.18],[-1.41,.97,.083,.15],[.49,.98,.083,.15],[1.21,.34,.09,.15]]);box(g,carbon,0,.63,-.31,.57,.07,.75);ball(g,black,0,.664,-.29,.26,.045,.36);
ball(g,black,0,.89,-.62,.14,.086,.05);
for(let s of [-1,1]){box(g,black,s*.56,.435,.405,.24,.12,.025);
bar(g,carbon,0,.70,.22,s*.28,.86,-.18,.033);bar(g,carbon,s*.28,.86,-.18,s*.29,.75,-.60,.036);mirror(g,m,s,.54,.7,.15);
for(let z of D.ax){for(let a of [-.25,.30]){bar(g,carbon,s*.23,.27,z+a,s*.78,.31,z,.025);if(!lite)bar(g,carbon,s*.29,.54,z+a*.65,s*.79,.42,z,.02)}}
box(g,m,s*.94,.29,2.07,.042,.25,.57);box(g,m,s*.91,.78,-1.98,.057,.51,.56);bar(g,black,s*.21,.37,-1.68,s*.27,.81,-2.02,.041)}
bar(g,black,0,.65,.30,0,.795,.11,.035);
for(let j=0;j<3;j++)wing(g,j===1?trim:carbon,0,.116+j*.045,2.23-j*.118,1.9-.05*j,.21);
wing(g,m,0,.90,-2.03,1.84,.35);wing(g,trim,0,.96,-2.18,1.82,.13);let helmet=ball(g,mat('#f2bc58'),0,.73,-.40,.15,.155,.158);ball(g,glass,0,.75,-.282,.13,.053,.064)}
// Batch static meshes by finish. Rival and player wheels remain independently animated.
function batch(g){const bins=new Map();for(const o of [...g.children]){if(!o.isMesh||!o.geometry.attributes.normal)continue;
o.updateMatrix();let a=bins.get(o.material);if(!a)bins.set(o.material,a={p:[],n:[],u:[],i:[]});let geo=o.geometry,pp=geo.attributes.position,nn=geo.attributes.normal,uu=geo.attributes.uv,base=a.p.length/3,v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrix);
for(let j=0;j<pp.count;j++){v.fromBufferAttribute(pp,j).applyMatrix4(o.matrix);a.p.push(v.x,v.y,v.z);v.fromBufferAttribute(nn,j).applyMatrix3(nm).normalize();a.n.push(v.x,v.y,v.z);a.u.push(uu?uu.getX(j):0,uu?uu.getY(j):0)}if(geo.index){for(let j=0;j<geo.index.count;j++)a.i.push(base+geo.index.getX(j))}else for(let j=0;j<pp.count;j++)a.i.push(base+j);g.remove(o)}
for(const [m,a] of bins){let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(a.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(a.u,2));b.setIndex(a.i);mesh(g,b,m)}}
function instrument(parent){if(typeof document==='undefined')return null;let cv=document.createElement('canvas');cv.width=192;cv.height=96;let c=cv.getContext('2d');if(!c)return null;let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;let material=new T.MeshBasicMaterial({map:tex,toneMapped:false}),o=mesh(parent,new T.PlaneGeometry(.101,.055),material,0,.012,-.034);o.rotation.y=PI;let lastKey;
return p=>{let km=Math.round((p.speed||0)*3.6),gear=p.gear??'N',key=km+' '+gear;if(key===lastKey)return;lastKey=key;c.fillStyle='#081319';c.fillRect(0,0,192,96);c.fillStyle='#6ceacb';c.font='bold 61px monospace';c.textAlign='left';c.fillText(String(gear),7,63);c.fillStyle='#e3eff2';c.font='bold 34px monospace';c.textAlign='right';c.fillText(String(km).padStart(3,'0'),185,46);c.fillStyle='#8fb2c3';c.font='15px monospace';c.fillText('KM/H',185,68);c.fillRect(11,79,170,2);tex.needsUpdate=true}}
function self(id,opt){let k=cls(id),D=def[k],r=!!opt.rival,group=new T.Group(),wheels=[];let col=r?['#bd4934','#176eaa','#b4a64e','#45766f','#a33359'][Math.abs(opt.index||0)%5]:D.h,m=racePaint(col),trim=mat(D.s,.37,.28);
shell(group,k,col,D.s,r?String(20+(opt.index||0)):['01','07','53'][k]);if(k)commonClosed(group,k,D,m,trim,r);else formula(group,D,m,trim,r);for(let z of D.ax)for(let s of [-1,1])wheels.push(wheel(group,s,z,D,r));batch(group);for(let w of wheels)batch(w.spin);return {group,wheels,update(p={}){const steer=Math.max(-1,Math.min(1,Number(p.steer)||0));if(group.userData.brakeLens)group.userData.brakeLens.emissiveIntensity=.56+2.35*Math.min(1,Math.max(0,Number(p.brake)||0));for(let w of wheels){if(w.front)w.pivot.rotation.y=.38*steer;w.spin.rotation.x+=(Number(p.speed)||0)*(Number(p.dt)||0)/D.wheel}}}}
export function makeCar(id,opt={}){return self(id,opt)}
export function makeCockpit(id){let k=cls(id);return cabin(k,def[k])}
export function drawCockpit2D(c,id,w,h,p={}){let k=cls(id),D=def[k],line=(v,color,size)=>{c.strokeStyle=color;c.lineWidth=size;c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.stroke()},poly=(v,color)=>{c.fillStyle=color;c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.fill()};c.save();let grad=c.createLinearGradient(0,.7*h,0,h);grad.addColorStop(0,'#323b41');grad.addColorStop(.13,'#181d22');grad.addColorStop(.5,'#0d1015');grad.addColorStop(1,'#090b10');if(k===0){for(let s of [-1,1]){let xp=x=>.5+s*x;poly([[xp(.48),1],[xp(.34),.87],[xp(.18),.77],[xp(.15),.79],[xp(.22),1]],D.h);line([[xp(.54),.19],[xp(.28),.11],[.5,.165]],'#262a2c',Math.max(4,w*.017));line([[xp(.54),.181],[xp(.28),.102],[.5,.158]],'#677276',Math.max(1,w*.003))}line([[.5,.165],[.5,.34]],'#282d31',Math.max(3,w*.011));poly([[.45,.81],[.48,.71],[.52,.71],[.55,.81]],D.h)}
else{for(let s of [-1,1]){let xp=x=>.5+s*x;poly([[xp(.52),.66],[xp(.42),.2],[xp(.3),0],[xp(.36),0],[xp(.50),.28]],'#22272c');line([[xp(.5),.58],[xp(.39),.17],[xp(.30),0]],'#56616a',w*.005)}poly([[0,0],[1,0],[1,.052],[.69,.029],[.3,.045],[0,.088]],'#15191d')}
poly([[0,1],[0,.78],[.16,.762],[.34,.785],[.5,.769],[.67,.785],[.86,.752],[1,.785],[1,1]],grad);
c.translate(w*.5,h*.93);let q=Math.min(w*.276,h*.258);c.rotate(wheelRotation(p.steer,1.0));c.scale(q,q);c.lineJoin='round';c.strokeStyle='#393c40';c.lineWidth=.17;c.beginPath();if(k===2)c.ellipse(0,.11,.74,.69,0,0,TAU);else{c.moveTo(-.71,.36);c.lineTo(-.74,-.19);c.lineTo(-.48,-.36);c.lineTo(.48,-.36);c.lineTo(.74,-.19);c.lineTo(.71,.36);c.lineTo(.43,.51);c.lineTo(-.43,.51);c.closePath()}c.stroke();c.fillStyle='#212831';c.fillRect(-.49,-.28,.98,.62);c.fillStyle='#10191c';c.fillRect(-.28,-.23,.56,.43);c.fillStyle=D.accent;c.textAlign='center';c.font='bold 0.225px monospace';c.scale(.01,.01);c.font='bold 21px monospace';c.fillText(String(p.gear??'N'),0,-1);c.fillStyle='#d3dfe0';c.font='9px monospace';c.fillText(Math.round((p.speed||0)*3.6)+' KPH',0,13);for(let i=0;i<10;i++){c.fillStyle=i<6?'#49deae':i<8?'#f7b339':'#ed573b';c.fillRect(-25+i*5.3,-31,3.4,2.4)}for(let s of [-1,1])for(let i=0;i<3;i++){c.fillStyle=i===0?'#eb5945':i===1?D.s:'#7390a1';c.beginPath();c.arc(s*36,-14+i*11,3.2,0,TAU);c.fill()}c.restore();drawDriverHands(c,{id:['f1','lmp','gt3'][k],w,h,cx:w*.5,cy:h*.93,scale:q/170,grip:[k===2?124:121,k===2?0:-8],angle:wheelRotation(p.steer,1)});}
