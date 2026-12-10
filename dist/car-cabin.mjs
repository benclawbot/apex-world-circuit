// Driver-eye cabins. Real silhouette relief, not a HUD: rim, dash, column and
// aperture have separate positions and occlude each other as the eye moves.
import * as T from './vendor/three.module.min.js';
import {wheelRotation,cockpitPhotoLayout} from './cockpit-steering.mjs';
import {mountDriver} from './car-driver.mjs';
import {mountDashboard,pillarMaterial} from './cabin-switchgear.mjs';
import molds from './car-cabin-molds.mjs';
const classes=['f1','lmp','gt3'],pi=Math.PI,geoCache=new Map(),paintCache=new Map();
const mat=(color,roughness=.66,metalness=.18)=>new T.MeshStandardMaterial({color,roughness,metalness});
const seal=mat(0x171a1c,.83),edge=mat(0x555951,.45,.46),hidden=mat(0x121418,.78),alum=mat(0x6a6c68,.37,.69);
function carbon(){if(paintCache.has('carbon'))return paintCache.get('carbon');let m=mat(0x272b2d,.49,.25);
if(typeof document!=='undefined'){let cv=document.createElement('canvas');cv.width=cv.height=64;let c=cv.getContext('2d');if(c){let a=c.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){let flip=((x>>3)+(y>>2))%4<2,v=(flip?x:y)%4,light=43+[0,12,19,5][v]+Math.round(3*Math.sin((flip?y:x)*pi/8));let i=(x+y*64)*4;a.data.set([light,light+2,light+3,255],i)}c.putImageData(a,0,0);let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,9);t.anisotropy=4;m.color.set(0xc0c3c1);m.map=t}}paintCache.set('carbon',m);return m}
function skinMaterial(id,layer){let key=id+layer;if(paintCache.has(key))return paintCache.get(key);let m=mat(0x484746,.7,.10);if(typeof document!=='undefined'&&typeof Image!=='undefined'){let tx=new T.TextureLoader().load(new URL('./car-photo-'+layer+'-'+id+'.webp',import.meta.url).href);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;m.color.set(0xc8c9c7);m.emissive.set(0xffffff);m.emissiveMap=tx;m.emissiveIntensity=.42;m.map=tx;m.alphaTest=.28;m.side=T.DoubleSide}paintCache.set(key,m);return m}
function relief(id,layer){let key=id+layer;if(geoCache.has(key))return geoCache.get(key);
let [iw,ih,l,t,r,b,nx,ny,encoded]=molds[key],raw=atob(encoded),depth=Uint8Array.from(raw,x=>x.charCodeAt(0)),ws=layer==='wheel',gt=id==='gt3',f=id==='f1',sp=cockpitPhotoLayout[id], width=ws?(gt?.352:.345):(f?.89:1.62),height=ws?width*(b-t)/(r-l):(f?.34:.41),pvx=ws?sp.pivot[0]:(l+r)/2,pvy=ws?sp.pivot[1]:(b+t)/2;
let v=[],u=[],idx=[],wallV=[],wallI=[],ids=new Map();let on=(x,y)=>x>=0&&x<nx&&y>=0&&y<ny&&depth[y*nx+x]>0;
function vp(x,y){let px=l+(r-l)*x/nx,py=t+(b-t)*y/ny,fx=(px-pvx)/(r-l),fy=(py-pvy)/(b-t),ds=0;for(let a of [-1,0])for(let b of [-1,0])if(on(x+a,y+b))ds+=depth[(y+b)*nx+x+a]/12;
let zz=ws?-.013*Math.min(1,ds/3)-.018*Math.exp(-Math.pow((Math.abs(fx)-.365)/.106,2))+.008*fy*fy: .13*(1-Math.min(1,(2*fx)**2))+.14*Math.pow(Math.max(0,.40-fy),2);
return [-fx*width,-fy*height,zz,(px/iw),1-py/ih]}
function vertex(x,y){let key=y*(nx+1)+x;if(ids.has(key))return ids.get(key);let h=vp(x,y),i=v.length/3;v.push(...h.slice(0,3));u.push(...h.slice(3));ids.set(key,i);return i}
function wall(ax,ay,bx,by){let a=vp(ax,ay),b=vp(bx,by),d=ws?.036:.11,n=wallV.length/3;wallV.push(...a.slice(0,3),...b.slice(0,3),b[0]*.98,b[1]*.98,b[2]+d,a[0]*.98,a[1]*.98,a[2]+d);wallI.push(n,n+1,n+2,n,n+2,n+3)}
for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(on(x,y)){let a=vertex(x,y),b=vertex(x+1,y),c=vertex(x+1,y+1),d=vertex(x,y+1);idx.push(a,c,b,a,d,c);if(!on(x-1,y))wall(x,y,x,y+1);if(!on(x+1,y))wall(x+1,y+1,x+1,y);if(!on(x,y-1))wall(x+1,y,x,y);if(!on(x,y+1))wall(x,y+1,x+1,y+1)}
function geom(v,i,u){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));if(u)g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeVertexNormals();return g}let pair=[geom(v,idx,u),geom(wallV,wallI),{width,height,box:[l,t,r,b]}];geoCache.set(key,pair);return pair}
function mount(g,id,layer){let [front,rim,dim]=relief(id,layer),o=new T.Mesh(front,skinMaterial(id,layer));o.name=layer+' / upholstery and switchgear';g.add(o);let side=new T.Mesh(rim,hidden);side.material.side=T.DoubleSide;g.add(side);return dim}
function sweep(g,m,st,rad=.03){let pts=st.map(a=>new T.Vector3(...a)),curve=new T.CatmullRomCurve3(pts),o=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,st.length*5),rad,8,false),m);g.add(o);return o}
// Closed, profiled laminations; outer structural beam, inner channel and gasket
// follow the windshield instead of approximating the aperture with straight pipes.
function rail(g,m,st){let ps=[],uv=[],ix=[];const ring=[[-1,0],[-.94,-.47],[-.63,-.93],[.45,-1],[.94,-.56],[1,.36],[.63,.88],[-.65,.94]];
for(let i=0;i<st.length;i++){let [x,y,z,w,h]=st[i];for(let j=0;j<8;j++){let [a,b]=ring[j];ps.push(x+a*w,y+b*h*.42,z+b*h);uv.push(j/7,i/(st.length-1));let q=i*8+j,jj=i*8+(j+1)%8;if(i)ix.push(q-8,jj,q,jj-8,jj,q-8)}}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();let o=new T.Mesh(geo,m);o.material.side=T.DoubleSide;g.add(o)}
function telemetry(g,id,dim){if(typeof document==='undefined')return ()=>{};let cv=document.createElement('canvas');cv.width=256;cv.height=112;let c=cv.getContext('2d');if(!c)return ()=>{};let tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;let sp=cockpitPhotoLayout[id],fac=dim.width/(dim.box[2]-dim.box[0]),wid=sp.width*fac;let screen=new T.Mesh(new T.PlaneGeometry(wid,wid*.42),new T.MeshBasicMaterial({map:tx,toneMapped:false}));screen.rotation.y=pi;screen.position.set(-sp.screen[0]*fac,-sp.screen[1]*fac,-.021);g.add(screen);if(id==='gt3'){
 const host=g.parent;g.remove(screen);host.add(screen);const center=g.position;
 screen.position.set(center.x,center.y+.060,center.z+.057);screen.scale.set(2.36,1.25,1);screen.name='Fixed GT3 instrument binnacle';
 }
 let old='';return p=>{const km=Math.round((p.speed||0)*3.6),gear=p.gear||'N',rpm=Math.round((p.rpm||0)/100),key=km+'/'+gear+'/'+rpm;if(old===key)return;old=key;
 c.fillStyle='#091114';c.fillRect(0,0,256,112);c.textAlign='left';c.textBaseline='alphabetic';const ratio=Math.min(1,rpm/(id==='f1'?150:id==='lmp'?90:85));const word=(txt,x,y,size,col,align='left')=>{c.fillStyle=col;c.font='bold '+size+'px monospace';c.textAlign=align;c.fillText(String(txt),x,y);};
 if(id==='f1'){for(let i=0;i<18;i++){c.fillStyle=(i+1)/18<=ratio?(i<9?'#62cc9a':i<14?'#f9ca65':'#ff6661'):'#213038';c.fillRect(7+i*13.5,5,10.3,10);}
 word(gear,128,87,75,'#f3f5d3','center');word(km,67,68,28,'#c5deda','right');word('KM/H',67,85,11,'#83aca6','right');word('ERS',185,62,13,'#86bdad');word('READY',185,82,14,'#eac46c');}
 else if(id==='lmp'){word('PROTO 07  /  RACE',8,19,16,'#72c4b5');c.fillStyle='#416865';c.fillRect(8,23,238,2);word(gear,13,86,59,'#f5e6b4');word(km,240,77,49,'#e3eddc','right');word('KM/H',240,99,13,'#88aaa7','right');word('MAP 2',7,103,13,'#dfb865');for(let i=0;i<12;i++){c.fillStyle=(i+1)/12<=ratio?'#caaf69':'#26323a';c.fillRect(78+i*10,90,7,6);}}
 else{word('GT 53',7,20,14,'#c3c9bd');c.lineWidth=6;c.strokeStyle='#26353e';c.beginPath();c.arc(62,76,38,pi*.88,pi*2.16);c.stroke();c.strokeStyle='#f4b257';c.beginPath();c.arc(62,76,38,pi*.88,pi*(.88+1.28*ratio));c.stroke();word(gear,62,85,33,'#f6e4bd','center');word(km,241,76,48,'#e7eede','right');word('KM/H',241,99,13,'#a8b8b6','right');}
 tx.needsUpdate=true}}
export function cabin(k,D){let id=classes[k],group=new T.Group(),eye=new T.Vector3(...D.eye),[x,y,z]=D.eye,cf=pillarMaterial();let rack=new T.Group();rack.position.set(x,y-(k===0?.295:.30),z+.51);group.add(rack);mountDashboard(group,id,eye);
let steer=new T.Group();steer.name='Steering hub and rotating rim';steer.position.set(x,y-(k===0?.155:.165),z+.405);steer.rotation.x=-.08;group.add(steer);let dim=mount(steer,id,'wheel'),display=telemetry(steer,id,dim);const poseDriver=mountDriver(group,steer,k);
sweep(group,alum,[[x,y-.165,z+.429],[x,y-.19,z+.52],[x,y-.242,z+.69]],.039);
let sides=[-1,1];if(k){for(let s of sides){let top=k===1?.263:.30;let path=[[s*.86,y-.26,z+.78,.087,.07],[s*.83,y-.195,z+.75,.071,.07],[s*.78,y-.065,z+.60,.056,.065],[s*.73,y+.078,z+.46,.051,.061],[s*.67,y+.178,z+.33,.06,.057],[s*.58,y+top,z+.215,.080,.049],[s*.49,y+top+.027,z+.14,.08,.046]];
path=path.map(([px,py,pz,w,h])=>[px+s*.065,py,pz,w*(k===1?.54:.61),h*.65]);rail(group,cf,path);sweep(group,seal,path.map(([px,py,pz,w])=>[px-s*w*.91,py-.008,pz-.018]),.011);
rail(group,hidden,[[s*.68,y-.355,z-.18,.087,.08],[s*.76,y-.32,z+.24,.083,.10],[s*.80,y-.25,z+.62,.09,.10],[s*.84,y-.225,z+.76,.092,.10]]);
}let brow=k===1?.327:.362;rail(group,cf,[[-.58,y+brow,z+.19,.075,.048],[-.31,y+brow+.025,z+.17,.075,.045],[0,y+brow+.033,z+.185,.075,.044],[.31,y+brow+.025,z+.17,.075,.045],[.58,y+brow,z+.19,.075,.048]]);sweep(group,seal,[[-.73,y-.16,z+.78],[-.38,y-.132,z+.88],[0,y-.131,z+.92],[.38,y-.132,z+.88],[.73,y-.16,z+.78]],.014);
let bx=x+.31;sweep(group,hidden,[[bx,y-.135,z+.85],[bx+.045,y-.105,z+.90],[x+.205,y-.074,z+.96],[x+.091,y-.048,z+1.0]],.008);
}else{for(let s of sides){rail(group,cf,[[s*.34,y-.17,z-.08,.064,.079],[s*.33,y-.20,z+.23,.064,.082],[s*.33,y-.19,z+.56,.066,.085],[s*.25,y-.18,z+.70,.07,.078]]);sweep(group,cf,[[s*.32,y+.16,z-.12],[s*.34,y+.165,z+.11],[s*.29,y+.16,z+.31],[s*.17,y+.125,z+.53],[0,y+.100,z+.67]],.025)}
rail(group,cf,[[0,y+.105,z+.67,.028,.028],[0,y+.04,z+.72,.024,.025],[0,y-.075,z+.77,.018,.027],[0,y-.18,z+.81,.028,.04]])}
if(!k){const enamel=mat(D.h,.29,.52),tread=mat(0x292a2c,.83,.08);
rail(group,enamel,[[0,y-.215,z+.70,.25,.065],[0,y-.257,z+.95,.24,.063],[0,y-.33,z+1.50,.16,.061],[0,y-.43,z+2.32,.091,.042]]);
for(let sign of [-1,1]){let tire=new T.Mesh(new T.CylinderGeometry(.342,.342,.27,32),tread);tire.rotation.z=pi/2;tire.position.set(sign*.81,.342,1.58);group.add(tire);
sweep(group,cf,[[sign*.34,y-.14,z+.33],[sign*.43,y-.082,z+.41],[sign*.52,y-.045,z+.46]],.014);
let mirror=new T.Mesh(new T.SphereGeometry(1,16,8),enamel);mirror.position.set(sign*.53,y-.052,z+.46);mirror.scale.set(.093,.045,.058);group.add(mirror);let glazed=new T.Mesh(new T.CircleGeometry(1,24),mat(0x71828a,.20,.62));glazed.rotation.y=pi;glazed.position.set(sign*.53,y-.05,z+.407);glazed.scale.set(.074,.028,1);group.add(glazed)}
let liner=new T.Mesh(new T.SphereGeometry(1,20,10),hidden);liner.position.set(x,y-.43,z+.27);liner.scale.set(.34,.105,.39);group.add(liner)}
return {group,eye,update(p={}){steer.rotation.z=wheelRotation(p.steer,1.29);poseDriver();display(p)}}}
