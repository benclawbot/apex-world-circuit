// Meridian coachworks: continuous wheel-arch-to-wheel-arch skins and unwrapped team paint.
import * as T from './vendor/three.module.min.js';
const skins=new Map(),geoms=new Map(), clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
// z, shoulder width, spine elevation, outer shoulder elevation. Suspension hardpoints are shared with cars.mjs.
const spec=[
[[-2.13,.16,.39,.24],[-1.8,.27,.56,.31],[-1.43,.39,.79,.34],[-1.1,.58,.94,.42],[-.83,.70,1.00,.46],[-.63,.74,.85,.51],[-.54,.77,.68,.52],[-.22,.78,.65,.53],[.17,.75,.66,.54],[.35,.73,.65,.54],[.48,.54,.63,.49],[.67,.34,.59,.44],[1.15,.24,.51,.39],[1.68,.165,.40,.32],[2.18,.138,.32,.26],[2.44,.105,.27,.235]],
[[-2.34,.83,.48,.47],[-2.19,.94,.62,.66],[-1.8,.98,.67,.71],[-1.42,.99,.65,.78],[-1.0,.94,.75,.64],[-.64,.91,.98,.57],[-.27,.90,1.08,.54],[.14,.89,1.055,.54],[.55,.89,.86,.55],[.87,.92,.63,.64],[1.19,.98,.54,.76],[1.45,.99,.515,.805],[1.72,.98,.48,.72],[2.05,.92,.405,.55],[2.34,.75,.315,.355]],
[[-2.2,.74,.57,.55],[-2.05,.88,.69,.66],[-1.65,.96,.74,.74],[-1.30,.99,.79,.81],[-1.11,.97,.91,.78],[-.82,.945,1.12,.75],[-.52,.93,1.275,.74],[-.27,.92,1.32,.728],[.10,.92,1.29,.72],[.38,.925,1.16,.73],[.77,.95,.84,.74],[1.03,.97,.72,.77],[1.36,.995,.68,.81],[1.64,.98,.63,.76],[1.96,.90,.52,.60],[2.22,.72,.435,.45]]];
function sample(rows,z){let i=1;while(i<rows.length-1 && rows[i][0]<z)i++;const a=rows[i-1],b=rows[i],p=rows[Math.max(0,i-2)],n=rows[Math.min(rows.length-1,i+1)],d=b[0]-a[0],t=(z-a[0])/d;return a.slice(1).map((v,j)=>{let f=j+1;return (2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*(b[f]-p[f])/(b[0]-p[0])*d+(-2*t*t*t+3*t*t)*b[f]+(t*t*t-t*t)*(n[f]-a[f])/(n[0]-a[0])*d})}
function body(k){if(geoms.has(k))return geoms.get(k);let data=spec[k],nx=30,nz=90,pos=[],uv=[],ind=[],start=data[0][0],end=data.at(-1)[0];for(let i=0;i<=nz;i++){let v=i/nz,z=start+v*(end-start),[w,c,f]=sample(data,z),ax=k===1?[-1.42,1.45]:[-1.30,1.36];for(let j=0;j<=nx;j++){let a=(j/nx-.5)*2,aa=Math.abs(a),sg=Math.sign(a),u=aa/.75,x,y;if(u<=1){x=w*Math.sin(u*Math.PI/2);let side=smooth((u-(k===0?.12:k===1?.09:.26))/(k===2?.48:.46));y=c+(f-c)*side+.022*Math.sin(Math.PI*u)-.055*smooth((u-.80)/.2);
if(k===1)y-=.095*Math.exp(-((u-.49)**2)/.012)*Math.exp(-((z-.95)**2)/.66);
if(k===0)y-=.17*Math.exp(-((u-.37)**2)/.03)*Math.exp(-((z+1)**2)/.55);
}else{let t=(aa-.75)/.25,xarc=Math.min(...ax.map(b=>Math.abs(z-b))),arch=k&&xarc<.37?.336+Math.sqrt(Math.max(0,.37*.37-xarc*xarc)):0;let low=Math.max(k?.155:.185,arch);x=w*(1-.049*t*t);y=(f-.055)*(1-t)+low*t}
pos.push(sg*x,y,z);uv.push(j/nx,v);if(j&&i){let b=i*(nx+1)+j;ind.push(b-1,b,b-(nx+1),b-1,b-(nx+1),b-(nx+2))}}}
for(let i of [0,nz]){let ring=i*(nx+1),center=pos.length/3;pos.push(0,k?.205:.19,i?end:start);uv.push(.5,i?1:0);for(let j=0;j<nx;j++)ind.push(...(i?[center,ring+j+1,ring+j]:[center,ring+j,ring+j+1]))}
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();geoms.set(k,geo);return geo}
const teams=['VELA CORSE','SILLAGE SPORT','ASTER MOTORWORKS'];
function livery(k,col,accent,number){let key=[k,col,number].join();if(skins.has(key))return skins.get(key);let m=new T.MeshStandardMaterial({color:col,metalness:.44,roughness:.29});if(typeof document==='undefined')return m;let cv=document.createElement('canvas');cv.width=512;cv.height=1024;let c=cv.getContext('2d');if(!c)return m;const W=512,H=1024,range=spec[k],zo=range[0][0],ze=range.at(-1)[0],Y=z=>(ze-z)/(ze-zo)*H;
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
txt(number,256,k===0?1.24:1.16,k===0?61:53,'#f8f3e3');txt(teams[k],256,k===0?1.08:1.00,11,'#f8f3e3');txt('APEX  /  MOTORSPORT',256,-1.65,12,'#f7eedd');
let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;m.color.set('white');m.map=tex;m.name=teams[k]+' UV livery';skins.set(key,m);return m}
export function shell(group,k,color,accent,number){let mesh=new T.Mesh(body(k),livery(k,color,accent,number));mesh.name='Continuous coachwork';group.add(mesh);return mesh}
