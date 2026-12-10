// Meridian coachworks: continuous wheel-arch-to-wheel-arch skins and unwrapped team paint.
import * as T from './vendor/three.module.min.js';
const skins=new Map(),geoms=new Map(), clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
// z, shoulder width, spine elevation, outer shoulder elevation. Suspension hardpoints are shared with cars.mjs.
const spec=[
[[-2.13,.16,.39,.24],[-1.8,.27,.56,.31],[-1.43,.39,.79,.34],[-1.1,.58,.94,.42],[-.83,.70,1.00,.46],[-.63,.74,.85,.51],[-.54,.77,.68,.52],[-.22,.78,.65,.53],[.17,.75,.66,.54],[.35,.73,.65,.54],[.48,.54,.63,.49],[.67,.34,.59,.44],[1.15,.24,.51,.39],[1.68,.165,.40,.32],[2.18,.138,.32,.26],[2.44,.105,.27,.235]],
[[-2.34,.83,.48,.47],[-2.19,.94,.62,.66],[-1.8,.98,.67,.71],[-1.42,.99,.65,.78],[-1.0,.94,.75,.64],[-.64,.91,.98,.57],[-.27,.90,1.08,.54],[.14,.89,1.055,.54],[.55,.89,.86,.55],[.87,.92,.63,.64],[1.19,.98,.54,.76],[1.45,.99,.515,.805],[1.72,.98,.48,.72],[2.05,.92,.405,.55],[2.34,.75,.315,.355]],
[[-2.2,.74,.57,.55],[-2.05,.88,.69,.66],[-1.65,.96,.74,.74],[-1.30,.99,.79,.81],[-1.11,.97,.91,.78],[-.82,.945,1.12,.75],[-.52,.93,1.275,.74],[-.27,.92,1.32,.728],[.10,.92,1.29,.72],[.38,.925,1.16,.73],[.77,.95,.84,.74],[1.03,.97,.72,.77],[1.36,.995,.68,.81],[1.64,.98,.63,.76],[1.96,.90,.52,.60],[2.22,.72,.435,.45]]];
function sample(rows,z){let i=1;while(i<rows.length-1 && rows[i][0]<z)i++;const a=rows[i-1],b=rows[i],p=rows[Math.max(0,i-2)],n=rows[Math.min(rows.length-1,i+1)],d=b[0]-a[0],t=(z-a[0])/d;return a.slice(1).map((v,j)=>{let f=j+1;return (2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*(b[f]-p[f])/(b[0]-p[0])*d+(-2*t*t*t+3*t*t)*b[f]+(t*t*t-t*t)*(n[f]-a[f])/(n[0]-a[0])*d})}
const gauss=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
function locus(k,z,a){const rows=spec[k],[w,sp,sh]=sample(rows,z),ax=k===1?[-1.42,1.45]:[-1.30,1.36],aa=Math.abs(a),u=aa/.75,s=Math.sign(a);let x,y;
const az=Math.min(...ax.map(p=>Math.abs(z-p))),arches=clamp(1-az/.63),archCrown=arches*arches*(3-2*arches);
if(u<=1){
x=w*Math.sin(u*Math.PI/2);
if(k===2){
// Full shoulders over a strongly tucked waist, unlike a cylindrical loft. Canted
// quarter glass drops onto a broad haunch before the lip turns sharply inboard.
let fall=smooth((u-.22)/.46),wide=gauss(u,.73,.19),roof=gauss(z,-.18,.92);
y=sp+(sh-sp)*fall +.072*wide*(.28+.72*archCrown) - .048*smooth((u-.83)/.17);
y+=.034*roof*(1-u*u)-.054*gauss(u,.55,.10)*gauss(z,-1.42,.62);
y-=.031*gauss(u,.46,.14)*gauss(z,1.36,.52);
x+=.035*gauss(u,.76,.20)*archCrown-.028*gauss(z,-.05,.61)*u*u;
}else if(k===1){
let canopy=smooth((u-.11)/.40),hump=gauss(u,.71,.17);
y=sp+(sh-sp)*canopy+.073*hump*(.45+.55*archCrown)-.045*smooth((u-.86)/.14);
y-=.16*gauss(u,.46,.15)*(gauss(z,1.05,.87)+.78*gauss(z,-1.37,.72));
x+=.033*hump*archCrown-.058*gauss(z,-.12,.53)*u*u;
}else{
let f=smooth((u-.055)/.52);y=sp+(sh-sp)*f+.045*gauss(u,.77,.18)*gauss(z,-.28,.91);
y-=.19*gauss(u,.39,.21)*gauss(z,-1.18,.62);
y+=.027*gauss(u,.10,.095)*gauss(z,-1.06,.74);y-=.036*smooth((u-.82)/.18);
x-=.042*gauss(z,-1.07,.44)*u;
}
}else{let t=(aa-.75)/.25,arch=k&&az<.38?.333+Math.sqrt(Math.max(0,.38*.38-az*az)):0;
let top=locus(k,z,Math.sign(a)*.75),low=Math.max(k?.16:.18,arch),lip=k?.023*archCrown:0;
x=Math.abs(top[0])+(lip*Math.sin(Math.PI*t)-.075*t*t)-(!k?.093*gauss(z,-.38,.7)*Math.sin(pi*t):.043*gauss(z,-.06,.60)*Math.sin(pi*t));y=top[1]*(1-t)+low*t;}
let tail=rows[0][0],nose=rows.at(-1)[0],dz=(k?.115:.040)*smooth((aa-.31)/.65)*(gauss(z,tail,.31)-.68*gauss(z,nose,.31));
return [s*x,y,z+dz]}
const pi=Math.PI;
function body(k){if(geoms.has(k))return geoms.get(k);let data=spec[k],nx=30,nz=90,pos=[],uv=[],ind=[],start=data[0][0],end=data.at(-1)[0];for(let i=0;i<=nz;i++){let v=i/nz,z=start+v*(end-start);for(let j=0;j<=nx;j++){pos.push(...locus(k,z,2*j/nx-1));uv.push(j/nx,.25+.75*v);if(j&&i){let b=i*(nx+1)+j;ind.push(b-1,b,b-(nx+1),b-1,b-(nx+1),b-(nx+2))}}}
// Sculpted fascia: a rounded break, reverse return, inset tail centre. The last
// ring terminates at the floor, instead of triangulating a broad flat billboard.
for(const i of [0,nz]){let row=i*(nx+1),last=row;const front=!!i,sg=front?1:-1;
for(let level=1;level<=3;level++){let v=level/4,next=pos.length/3;for(let j=0;j<=nx;j++){let idx=3*(row+j),xx=pos[idx],yy=pos[idx+1],zz=pos[idx+2];
pos.push(xx*(1-v*.055),yy*(1-v)+(.175+.022*Math.abs(xx))*v,zz+sg*(.013*Math.sin(v*pi*2)-.060*v*v));uv.push(j/nx,front?1:.25*(1-v));
if(j){let a=last+j-1,b=last+j,c=next+j,d=next+j-1;ind.push(...(front?[a,b,c,a,c,d]:[a,c,b,a,d,c]))}}last=next}
let center=pos.length/3;pos.push(0,.155,front?end-.067:start+.067);uv.push(.5,front?1:0);
for(let j=0;j<nx;j++)ind.push(...(front?[center,last+j+1,last+j]:[center,last+j,last+j+1]));}
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();geoms.set(k,geo);return geo}
const teams=['VELA CORSE','SILLAGE SPORT','ASTER MOTORWORKS'];
function livery(k,col,accent,number){let key=[k,col,number].join();if(skins.has(key))return skins.get(key);let m=new T.MeshPhysicalMaterial({color:col,metalness:.33,roughness:.29,clearcoat:.84,clearcoatRoughness:.16,envMapIntensity:1.02});if(typeof document==='undefined')return m;let cv=document.createElement('canvas');cv.width=512;cv.height=1024;let c=cv.getContext('2d');if(!c)return m;const W=512,H=1024,range=spec[k],zo=range[0][0],ze=range.at(-1)[0],Y=z=>(ze-z)/(ze-zo)*H;
c.fillStyle=col;c.fillRect(0,0,W,H);let grad=c.createLinearGradient(0,0,W,0);for(let [p,color] of [[0,'#06091155'],[.17,'#dae7ed0b'],[.32,'#ffffff00'],[.47,'#f2feff11'],[.61,'#ffffff00'],[.84,'#dae7ed0b'],[1,'#06081155']])grad.addColorStop(p,color);c.fillStyle=grad;c.fillRect(0,0,W,H);
function poly(p,col,stroke=false,l=1){c.beginPath();p.forEach(([x,z],i)=>i?c.lineTo(x,Y(z)):c.moveTo(x,Y(z)));if(!stroke)c.closePath();c.fillStyle=c.strokeStyle=col;c.lineWidth=l;stroke?c.stroke():c.fill()}
function txt(str,x,z,size,color,rot=0){c.save();c.translate(x,Y(z));c.rotate(rot);c.fillStyle=color;c.textAlign='center';c.font='italic 900 '+size+'px sans-serif';c.fillText(str,0,0);c.restore()}
for(let s of [-1,1]){let X=d=>256+s*d;let ps=(a,color,stroke=false,l=1)=>poly(a.map(([d,z])=>[X(d),z]),color,stroke,l);
ps([[39,ze],[51,ze],[77,1.12],[125,.54],[171,.13],[178,-.44],[140,-1.19],[96,-1.77],[98,zo],[68,zo],[88,-1.66],[131,-1.01],[148,-.40],[145,.16],[112,.58],[61,1.15]],accent);
ps([[51,ze],[54,ze],[80,1.11],[128,.53],[175,.13],[182,-.45],[145,-1.21],[100,-1.78],[102,zo]],'#171e29',true,2.8);
ps([[223,ze],[256,ze],[256,zo],[215,zo],[172,-1.33],[192,-.70],[205,.25],[180,1.14]],'#21282c');
for(let i=0;i<8;i++)ps([[170+i*2.7,-1.56],[190+i*2.7,-1.29]],i%2?'#73878a':'#bdd1c7',true,1.4);
for(let z of [-1.76,.61,1.57])ps([[89,z],[137,z-.035],[195,z-.15]],'#101921b0',true,1.45);
if(k!==0){let end=k===2?.85:.76;let glassShade=c.createLinearGradient(X(30),Y(.7),X(121),Y(-.85));glassShade.addColorStop(0,'#203a49');glassShade.addColorStop(.39,'#507283');glassShade.addColorStop(.60,'#253c4b');glassShade.addColorStop(1,'#101d28');
ps([[0,end],[k===2?74:41,end-.065],[k===2?100:67,.51],[k===2?85:53,.20],[k===2?62:35,.24],[0,.29]],glassShade);
ps([[k===2?85:52,.18],[k===2?109:76,.45],[k===2?125:79,.12],[k===2?127:81,-.64],[k===2?107:69,-.93],[k===2?82:49,-.63]],glassShade);
ps([[0,-.66],[k===2?77:46,-.67],[k===2?93:63,-1.06],[k===2?74:47,-1.24],[0,-1.24]],glassShade);
ps([[k===2?120:80,-.42],[k===2?86:53,-.40]],'#1b2027',true,6)}
for(let i=0;i<7;i++)ps([[112,1.68-i*.053],[144,1.66-i*.053],[139,1.64-i*.053],[112,1.65-i*.053]],'#1c292e');
c.save();c.translate(X(194),Y(-.15));c.rotate(s*Math.PI/2);c.fillStyle='#f6efdd';c.fillRect(-34,-22,68,44);c.fillStyle='#17202a';c.font='italic 900 40px sans-serif';c.textAlign='center';c.fillText(number,0,14);c.restore();txt(teams[k],X(159),-.74,12,'#faf6e3',s*Math.PI/2);
for(let j=0;j<10;j++){let x=X(169+2*Math.sin(j)),y=Y(-1.74+j*.32);c.fillStyle='#111a21';c.fillRect(x,y,2,3);c.fillStyle='#c6c8bd';c.fillRect(x+.5,y+.4,1,1)}}
if(k){ // rear engine-cover clamshell: dark inset louvers, chamfered metal edges.
const y0=k===2?-1.41:-1.54,span=k===2?77:54;
for(let i=0;i<(k===2?9:5);i++){let z=y0-i*.042,w=span+i*.8;poly([[256-w,z+.005],[256+w,z+.005],[256+w-2,z-.027],[256-w+2,z-.027]],'#17232a');poly([[258-w,z+.006],[254+w,z+.006]],'#82908c',true,1.05)}
for(let sign of [-1,1]){let x=256+sign*142;poly([[x,-1.15],[x+sign*13,-1.42],[x+sign*9,-1.76]],'#263642',true,1.7)}}txt(number,256,k===0?1.24:1.16,k===0?61:53,'#f8f3e3');txt(teams[k],256,k===0?1.08:1.00,11,'#f8f3e3');txt('APEX  /  MOTORSPORT',256,-1.65,12,'#f7eedd');
// Reserve the bottom atlas quarter for the rear surface: it used to borrow
// one single horizontal row of roof paint, which visibly stretched the stripes.
const paint=document.createElement('canvas');paint.width=W;paint.height=H;let a=paint.getContext('2d');
a.drawImage(cv,0,0,W,H*.75);a.save();a.translate(0,H*.75);a.scale(1,H*.25/256);
let fade=a.createLinearGradient(0,0,0,256);fade.addColorStop(0,col);fade.addColorStop(.37,col);fade.addColorStop(.86,'#2a3136');fade.addColorStop(1,'#161b1e');a.fillStyle=fade;a.fillRect(0,0,W,256);
function grille(x,y,w,h){const r=Math.min(12,h*.28);a.fillStyle='#1a2227';a.beginPath();a.roundRect(x-2,y-2,w+4,h+4,r+2);a.fill();a.fillStyle='#384349';a.beginPath();a.roundRect(x,y,w,h,r);a.fill();a.save();a.beginPath();a.roundRect(x+3,y+3,w-6,h-6,r-2);a.clip();a.fillStyle='#182027';a.fillRect(x,y,w,h);a.strokeStyle='#546065';a.lineWidth=.9;for(let yy=y;yy<y+h+4;yy+=6)for(let xx=x;xx<x+w+7;xx+=9){let off=Math.floor((yy-y)/6)%2*4.5;a.beginPath();a.moveTo(xx+off,yy+1);a.lineTo(xx+off+2,yy-1);a.lineTo(xx+off+6,yy-1);a.lineTo(xx+off+8,yy+1);a.lineTo(xx+off+6,yy+4);a.lineTo(xx+off+2,yy+4);a.closePath();a.stroke()}a.restore()}
if(k===2){grille(111,36,290,53);grille(102,125,308,78);a.fillStyle='#192126';a.font='bold 16px sans-serif';a.textAlign='center';a.fillText('A S T E R',256,112)}
if(k===1){grille(78,63,127,105);grille(307,63,127,105);grille(222,130,68,71);a.fillStyle='#d1d8cd';a.font='italic bold 16px sans-serif';a.textAlign='center';a.fillText('SILLAGE',256,54)}
if(!k){grille(139,34,234,150)}
a.strokeStyle='#02090b80';a.lineWidth=3;a.beginPath();a.moveTo(8,41);a.bezierCurveTo(103,13,402,13,503,42);a.stroke();
for(let x of [83,109,402,428])for(let y of [27,191]){a.fillStyle='#1d2428';a.beginPath();a.arc(x,y,2.5,0,Math.PI*2);a.fill();a.fillStyle='#a1a49d';a.fillRect(x-1.4,y-.6,2.8,1)}a.restore();
let tex=new T.CanvasTexture(paint);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;m.color.set('white');m.map=tex;m.name=teams[k]+' UV livery';skins.set(key,m);return m}
// Distinct optical finish on the glazing. The bespoke texture includes ceramic
// printed borders and faint cage diagonals seen through the rear polycarbonate;
// true clearcoat/environment reflections move independently of these details.
const paneCache=new Map();
function paneFinish(zone,k){let key=zone+':'+k;if(paneCache.has(key))return paneCache.get(key);
let m=new T.MeshPhysicalMaterial({color:0x233440,metalness:.16,roughness:.145,clearcoat:1,clearcoatRoughness:.065,envMapIntensity:1.16,side:T.DoubleSide});
m.name='Glazed '+zone;
if(typeof document!=='undefined'){let c=document.createElement('canvas');c.width=384;c.height=256;let g=c.getContext('2d');if(g){const W=384,H=256;let gr=g.createLinearGradient(36,0,264,H);gr.addColorStop(0,'#263641');gr.addColorStop(.42,'#455663');gr.addColorStop(.53,'#344651');gr.addColorStop(1,'#14252c');g.fillStyle=gr;g.fillRect(0,0,W,H);
const line=(x,y,x2,y2,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()};
if(zone==='rear'&&k===2){for(let a of [[46,245,295,23],[338,245,95,23]]){line(...a,'#101b23',9);line(...a,'#65717a',3)}for(let j=1;j<10;j++)line(7,j*24,377,j*24,'#8c80632b',1)}
if(zone==='side'){line(260,0,222,256,'#14212a',10);line(262,0,224,256,'#60707b',2)}
g.strokeStyle='#11191e';g.lineWidth=13;g.strokeRect(0,0,W,H);g.strokeStyle='#6f7e81';g.lineWidth=1;g.strokeRect(6,6,W-12,H-12);
let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;m.map=tx;m.color.set(0xffffff)}}paneCache.set(key,m);return m}
function glazing(group,k,zone,sign=0){let cacheKey=k+':'+zone+':'+sign,geom=geoms.get(cacheKey);if(!geom){let rows=k===2?{
 rear:[[-1.39,.395],[-1.27,.425],[-.90,.387],[-.635,.331]],front:[[.25,.305],[.33,.37],[.72,.462],[.90,.412]],
 side:[[-1.044,.447,.479],[-.88,.376,.555],[-.62,.348,.578],[-.19,.350,.603],[.19,.346,.56],[.49,.456,.49]]
}:{
 rear:[[-1.16,.219],[-.97,.261],[-.82,.254],[-.62,.213]],front:[[.18,.167],[.27,.244],[.49,.287],[.76,.232]],
 side:[[-.81,.243,.286],[-.62,.219,.374],[-.09,.223,.397],[.18,.237,.378],[.42,.30,.32]]};
let r=rows[zone],p=[],uv=[],ix=[],nz=16,nx=22;
for(let i=0;i<=nz;i++){let f=i/nz,z=r[0][0]+(r.at(-1)[0]-r[0][0])*f,[a,b]=sample(r,z);for(let j=0;j<=nx;j++){let t=j/nx,u=zone==='side'?(a+(b-a)*t)*sign:(t*2-1)*a;let dz=zone==='side'?0:((k===2?.055:.065)*(1-(2*t-1)**2)*(zone==='rear'?-1:1));let v=locus(k,z+dz,u);v[1]+=.009;v[0]+=.003*Math.sign(u);p.push(...v);uv.push(t,f);if(i&&j){let q=i*(nx+1)+j;ix.push(q-1,q,q-nx-1,q-1,q-nx-1,q-nx-2)}}}
geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();if(zone==='side'&&sign<0){let n=geom.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));let a=geom.index.array;for(let i=0;i<a.length;i+=3){let t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}}geoms.set(cacheKey,geom)}
let m=new T.Mesh(geom,paneFinish(zone,k));m.name='Flush '+zone+' glazing';group.add(m)}
// Deck cooling hardware follows the hatch curvature; each louver has an upper
// lip and a shadowed return rather than drawing lines onto the deck texture.
let hardware=new Map();function deckFittings(group,k){let geom=hardware.get(k);if(!geom){let ps=[],col=[],ix=[],dark=[.014,.022,.028],edge=[.092,.112,.119],deep=[.006,.009,.012];
function strip(u0,u1,z0,z1,h0,h1,clr){let n=12;for(let j=0;j<n;j++){let a=u0+(u1-u0)*j/n,b=u0+(u1-u0)*(j+1)/n,i=ps.length/3;for(let [u,z,h] of [[a,z0,h0],[b,z0,h0],[b,z1,h1],[a,z1,h1]]){let p=locus(k,z,u);ps.push(p[0],p[1]+h,p[2]);col.push(...clr)}ix.push(i,i+2,i+1,i,i+3,i+2)}}
for(let sg of [-1,1]){let a=k===2?.028:k===1?.37:.28,b=k===2?.268:k===1?.52:.48;let z0=k===2?-2.13:k===1?-2.18:-1.49,z1=k===0?-1.01:-1.48;
strip(sg*a,sg*b,z0,z1,.012,.012,deep);let count=k===2?10:k===1?7:5;for(let j=0;j<count;j++){let z=z0+.011+(z1-z0-.03)*j/count,ex=(z1-z0)/count;strip(sg*(a+.006),sg*(b-.006),z,z+ex*.25,.016,.029,dark);strip(sg*(a+.006),sg*(b-.006),z+ex*.25,z+ex*.33,.029,.028,edge);strip(sg*(a+.006),sg*(b-.006),z+ex*.33,z+ex*.72,.028,.016,dark)}}
geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(ps,3));geom.setAttribute('color',new T.Float32BufferAttribute(col,3));geom.setIndex(ix);geom.computeVertexNormals();let geos=[[],[],[]];for(let t=0;t<ix.length;t+=3){let val=col[ix[t]*3],slot=val<.01?0:val<.05?1:2;geos[slot].push(ix[t],ix[t+1],ix[t+2])}geom=geos.map(list=>{let g=new T.BufferGeometry();g.setAttribute('position',geom.attributes.position);g.setAttribute('normal',geom.attributes.normal);g.setIndex(list);return g});hardware.set(k,geom)}
if(!hardware.has('mats'))hardware.set('mats',[0x10191e,0x243039,0x556068].map(color=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.39,side:T.DoubleSide})));geom.forEach((g,i)=>{let o=new T.Mesh(g,hardware.get('mats')[i]);o.name='Rear lid cooling shutters';group.add(o)})}
export function shell(group,k,color,accent,number){let mesh=new T.Mesh(body(k),livery(k,color,accent,number));mesh.name='Continuous coachwork';group.add(mesh);deckFittings(group,k);if(k){glazing(group,k,'front');glazing(group,k,'rear');glazing(group,k,'side',1);glazing(group,k,'side',-1)}return mesh}
