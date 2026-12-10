// Apex: fictional bespoke racing chassis. All dimensions in metres, +Z forward.
import * as T from './vendor/three.module.min.js';
import {wheelRotation} from './cockpit-steering.mjs';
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
const tire=cyl(spin,rubber,0,0,0,r,r,w,lite?16:28);tire.rotation.z=PI/2;
let side=s*(w/2+.001);function face(m,rr,off){let a=cyl(spin,m,side+s*off,0,0,rr,rr,.01,lite?16:28);a.rotation.z=PI/2}
face(black,r*.8,0);face(darkalloy,r*.67,.005);face(alloy,r*.43,.008);if(!lite){for(let i=0;i<10;i++){let a=i*TAU/10;bar(spin,alloy,side+s*.013,Math.cos(a)*r*.17,Math.sin(a)*r*.17,side+s*.014,Math.cos(a+.13)*r*.69,Math.sin(a+.13)*r*.69,.012)}face(black,r*.21,.019);face(mat(D.s),r*.09,.024)}return {spin,pivot,front:z>0}}
function steering(g,D,x,y,z,gt=false){let t=new T.Group();t.position.set(x,y,z);g.add(t);if(gt){let rim=mesh(t,new T.TorusGeometry(.156,.021,8,32),black);rim.scale.y=.87;bar(t,carbon,-.14,.035,0,.14,.035,0,.017);bar(t,carbon,0,-.01,0,0,-.128,0,.019)}else{for(let s of [-1,1]){bar(t,rubber,s*.14,-.075,0,s*.14,.077,0,.028);bar(t,carbon,s*.14,.065,0,s*.079,.09,0,.014);bar(t,carbon,s*.14,-.067,0,s*.071,-.081,0,.014)}}box(t,carbon,0,0,0,.216,.129,.045);box(t,glass,0,.012,-.027,.103,.058,.01);for(let i=0;i<7;i++)ball(t,i<4?lamp:red,(i-3)*.018,.056,-.026,.006,.004,.004);for(let s of [-1,1])for(let i=0;i<3;i++)ball(t,i===0?red:i===1?mat(D.s):alloy,s*.081,.027-i*.027,-.028,.008,.008,.008);return t}
function commonClosed(g,k,D,m,trim,lite){let proto=k===1,body=proto?[[-2.35,.84,.18,.48],[-2.12,.98,.14,.67],[-1.52,.99,.14,.72],[-.8,.91,.13,.58],[.4,.86,.13,.52],[1.48,.98,.14,.61],[2.14,.89,.16,.39],[2.38,.61,.19,.31]]:[[-2.18,.7,.24,.62],[-1.94,.94,.17,.73],[-1.23,.98,.15,.82],[-.65,.93,.15,.77],[.55,.91,.15,.71],[1.45,.96,.16,.72],[2.07,.85,.22,.49],[2.24,.65,.25,.45]];
hull(g,carbon,[[body[0][0]-.06,.89,.11,.17],[0,.98,.095,.15],[body.at(-1)[0]+.08,.92,.12,.16]]);
for(let s of [-1,1]){
let head=box(g,lamp,s*.72,proto?.495:.532,2.01,proto?.075:.27,.036,proto?.34:.11);head.rotation.y=s*.19;
box(g,red,s*.69,proto?.51:.59,proto?-2.25:-2.05,.39,.035,.05);box(g,carbon,s*.89,.21,-.06,.105,.16,1.38);mirror(g,m,s,proto?.77:.99,proto?.77:.89,.36);
if(!lite){for(let j=0;j<5;j++){box(g,black,s*.77,.734,1.11+j*.064,.14,.011,.021)}for(let j=0;j<3;j++)box(g,black,s*(.17+j*.073),.52,1.62,.031,.013,.24);bar(g,trim,s*.85,.47,-1.98,s*.93,.43,-.81,.024)}
box(g,carbon,s*.53,.58,-1.96,.045,.47,.17);box(g,m,s*.99,.80,-1.99,.038,.22,.46)}
wing(g,carbon,0,.83,-2.04,2.00,.36);wing(g,trim,0,.87,-2.19,1.99,.10);
// Rear fascia: inset vent, heat-shielded exhausts, class-specific position lights, diffuser vanes.
let back=proto?-2.355:-2.213,front=proto?2.342:2.226;
box(g,black,0,proto?.315:.355,back,proto?1.52:1.32,.19,.035);
for(let side of [-1,1]){
for(let i=0;i<5;i++)box(g,darkalloy,side*(.13+i*.111),.324,back-.022,.017,.13,.012);
let tail=box(g,red,side*(proto?.59:.50),proto?.429:.473,back-.025,proto?.42:.39,proto?.026:.031,.015);tail.rotation.z=side*(proto?.037:.088);
let x=side*(proto?.32:.48),yy=proto?.293:.26;
let tip=cyl(g,alloy,x,yy,back-.033,.060,.065,.10,14);tip.rotation.x=PI/2;
let hole=cyl(g,black,x,yy,back-.088,.047,.047,.012,14);hole.rotation.x=PI/2;
for(let i=0;i<3;i++)box(g,carbon,side*(.28+i*.17),.145,back+.11,.018,.16,.29);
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
function self(id,opt){let k=cls(id),D=def[k],r=!!opt.rival,group=new T.Group(),wheels=[];let col=r?['#bd4934','#176eaa','#b4a64e','#45766f','#a33359'][Math.abs(opt.index||0)%5]:D.h,m=mat(col,.42,.30),trim=mat(D.s,.37,.28);
shell(group,k,col,D.s,r?String(20+(opt.index||0)):['01','07','53'][k]);if(k)commonClosed(group,k,D,m,trim,r);else formula(group,D,m,trim,r);for(let z of D.ax)for(let s of [-1,1])wheels.push(wheel(group,s,z,D,r));batch(group);for(let w of wheels)batch(w.spin);return {group,wheels,update(p={}){const steer=Math.max(-1,Math.min(1,Number(p.steer)||0));for(let w of wheels){if(w.front)w.pivot.rotation.y=.38*steer;w.spin.rotation.x+=(Number(p.speed)||0)*(Number(p.dt)||0)/D.wheel}}}}
export function makeCar(id,opt={}){return self(id,opt)}
export function makeCockpit(id){let k=cls(id),D=def[k],group=new T.Group(),m=mat(D.h,.42,.30),trim=mat(D.s),eye=new T.Vector3(...D.eye);let [x,y,z]=D.eye;
const dashbox=box(group,carbon,x,y-.23,z+.43,k===0?.46:1.67,.17,.20);dashbox.rotation.x=-.11;let steer=steering(group,D,x,y-.212,z+.325,k===2);steer.rotation.x=-.20;
if(k===0){for(let s of [-1,1]){bar(group,m,s*.3,y-.16,z-.14,s*.34,y-.23,z+.63,.067);bar(group,carbon,s*.31,y+.076,z-.20,s*.288,y+.15,z+.25,.028);bar(group,carbon,s*.288,y+.15,z+.25,0,y+.105,z+.69,.029);mirror(group,m,s,.52,y-.025,z+.58);ball(group,rubber,s*.805,.35,1.58,.144,.345,.345)}bar(group,carbon,0,y+.105,z+.69,0,y-.17,z+.78,.028);hull(group,m,[[z+.49,.33,.24,.67],[1.53,.17,.23,.46],[2.39,.115,.22,.33]]);wing(group,carbon,0,.17,2.2,1.89,.29)}
else{for(let s of [-1,1]){bar(group,carbon,s*.81,.61,z+.69,s*.62,k===2?1.24:1.04,z+.15,.046);bar(group,k===2?alloy:carbon,s*.79,.52,z+.64,s*.63,k===2?1.25:1.06,z+.09,.027);bar(group,carbon,s*.63,k===2?1.25:1.06,z+.09,s*.68,k===2?1.25:1.07,z-.45,.057);
box(group,black,s*.76,.53,z-.02,.115,.24,.85);mirror(group,m,s,.89,.77,z+.49)}
bar(group,carbon,-.64,k===2?1.26:1.075,z+.07,.64,k===2?1.26:1.075,z+.07,.039);let hood=hull(group,m,[[z+.73,.77,.30,y-.27],[1.42,.88,.28,y-.34],[2.08,.76,.23,y-.47]]);
box(group,black,x+.33,y-.145,z+.49,.21,.102,.035);for(let i=0;i<5;i++)ball(group,i%2?red:trim,x+.26+i*.033,y-.146,z+.467,.011,.011,.01);if(k===2){bar(group,alloy,-.69,.42,z+.18,-.49,1.18,z-.19,.034);bar(group,alloy,-.7,.42,z+.36,-.43,1.15,z-.09,.024)}}
let disp=instrument(steer);batch(group);return {group,eye,update(p={}){if(disp)disp(p);steer.rotation.z=wheelRotation(p.steer,1.29)}}}
export function drawCockpit2D(c,id,w,h,p={}){let k=cls(id),D=def[k],line=(v,color,size)=>{c.strokeStyle=color;c.lineWidth=size;c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.stroke()},poly=(v,color)=>{c.fillStyle=color;c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.fill()};c.save();let grad=c.createLinearGradient(0,.7*h,0,h);grad.addColorStop(0,'#323b41');grad.addColorStop(.13,'#181d22');grad.addColorStop(.5,'#0d1015');grad.addColorStop(1,'#090b10');if(k===0){for(let s of [-1,1]){let xp=x=>.5+s*x;poly([[xp(.48),1],[xp(.34),.87],[xp(.18),.77],[xp(.15),.79],[xp(.22),1]],D.h);line([[xp(.54),.19],[xp(.28),.11],[.5,.165]],'#262a2c',Math.max(4,w*.017));line([[xp(.54),.181],[xp(.28),.102],[.5,.158]],'#677276',Math.max(1,w*.003))}line([[.5,.165],[.5,.34]],'#282d31',Math.max(3,w*.011));poly([[.45,.81],[.48,.71],[.52,.71],[.55,.81]],D.h)}
else{for(let s of [-1,1]){let xp=x=>.5+s*x;poly([[xp(.52),.66],[xp(.42),.2],[xp(.3),0],[xp(.36),0],[xp(.50),.28]],'#22272c');line([[xp(.5),.58],[xp(.39),.17],[xp(.30),0]],'#56616a',w*.005)}poly([[0,0],[1,0],[1,.052],[.69,.029],[.3,.045],[0,.088]],'#15191d')}
poly([[0,1],[0,.78],[.16,.762],[.34,.785],[.5,.769],[.67,.785],[.86,.752],[1,.785],[1,1]],grad);
c.translate(w*.5,h*.93);let q=Math.min(w*.276,h*.258);c.rotate(wheelRotation(p.steer,1.0));c.scale(q,q);c.lineJoin='round';c.strokeStyle='#393c40';c.lineWidth=.17;c.beginPath();if(k===2)c.ellipse(0,.11,.74,.69,0,0,TAU);else{c.moveTo(-.71,.36);c.lineTo(-.74,-.19);c.lineTo(-.48,-.36);c.lineTo(.48,-.36);c.lineTo(.74,-.19);c.lineTo(.71,.36);c.lineTo(.43,.51);c.lineTo(-.43,.51);c.closePath()}c.stroke();c.fillStyle='#212831';c.fillRect(-.49,-.28,.98,.62);c.fillStyle='#10191c';c.fillRect(-.28,-.23,.56,.43);c.fillStyle=D.accent;c.textAlign='center';c.font='bold 0.225px monospace';c.scale(.01,.01);c.font='bold 21px monospace';c.fillText(String(p.gear??'N'),0,-1);c.fillStyle='#d3dfe0';c.font='9px monospace';c.fillText(Math.round((p.speed||0)*3.6)+' KPH',0,13);for(let i=0;i<10;i++){c.fillStyle=i<6?'#49deae':i<8?'#f7b339':'#ed573b';c.fillRect(-25+i*5.3,-31,3.4,2.4)}for(let s of [-1,1])for(let i=0;i<3;i++){c.fillStyle=i===0?'#eb5945':i===1?D.s:'#7390a1';c.beginPath();c.arc(s*36,-14+i*11,3.2,0,TAU);c.fill()}c.restore()}
