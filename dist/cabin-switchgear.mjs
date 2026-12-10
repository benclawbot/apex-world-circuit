// Original driver-eye components, in metres. Artist coordinates +x to screen right.
// 3 distinct static assemblies; the car's steering rack and gloves live separately.
import * as T from './vendor/three.module.min.js';
const pi=Math.PI, cache=new Map();
const std=(name,color,roughness,metalness=0)=>{if(!cache.has(name))cache.set(name,new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide}));return cache.get(name)};
const black=std('switchgear/oxide',0x1c2022,.62,.27),edge=std('machined lips',0x7d8486,.32,.73),recess=std('vent shadow',0x080b0d,.94),gun=std('graphite',0x383d41,.50,.50),red=std('pull tab / vermilion',0xba382c,.48),amber=std('amber polymer',0xb98431,.52),teal=std('sea-glass',0x42858e,.48),ivory=std('nacre',0xd7d0b4,.53);
function fabric(kind){const key='cloth:'+kind;if(cache.has(key))return cache.get(key);const m=std(key,0xbfc2c0,kind==='carbon'?.43:.91,kind==='carbon'?.25:0);
 if(typeof document!=='undefined'&&typeof Image!=='undefined'){for(const [p,t] of [['map',''],['normalMap','-normal']]){const a=new T.TextureLoader().load(new URL('./cabin-'+kind+t+'.webp',import.meta.url).href);a.colorSpace=t?T.NoColorSpace:T.SRGBColorSpace;a.wrapS=a.wrapT=T.RepeatWrapping;a.anisotropy=8;m[p]=a;}m.normalScale=new T.Vector2(kind==='carbon'?.48:.68,kind==='carbon'?.48:.68);}
 else m.color.setHex(kind==='carbon'?0x292c2d:0x383b3c);return m;}
function add(g,geo,material,x=0,y=0,z=0,label=''){const o=new T.Mesh(geo,material);o.name=label;g.add(o);o.position.set(x,y,z);return o;}
const boxGeo=new T.BoxGeometry(),diskGeo=new T.CylinderGeometry(1,1,1,18),boltGeo=new T.CylinderGeometry(1,1,1,6);
function box(g,m,x,y,z,a,b,d,label=''){const o=add(g,boxGeo,m,x,y,z,label);o.scale.set(a,b,d);return o;}
function puck(g,m,x,y,z,rx,ry,depth,g0=diskGeo){const o=add(g,g0,m,x,y,z);o.rotation.x=pi/2;o.scale.set(rx,depth,ry);return o;}
function tube(g,m,points,r){const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));return add(g,new T.TubeGeometry(path,Math.max(8,points.length*4),r,6,false),m);}
function circle(g,m,x,y,z,rad,thick){return add(g,new T.TorusGeometry(rad,thick,6,36),m,x,y,z);}
function bolt(g,x,y,z){puck(g,edge,x,y,z,.004,.004,.002,boltGeo);box(g,recess,x,y,z-.002,.0046,.001,.0006);}
function print(g,x,y,z,w,h,lines,{bg='#222a2b',fg='#d5d6c5',accent='#b7a26f',font=22}={}){
 if(typeof document==='undefined')return;const k='panel:'+JSON.stringify([lines,bg,fg,accent,font,w/h]);let m=cache.get(k);
 if(!m){const cv=document.createElement('canvas');cv.width=768;cv.height=Math.max(100,Math.round(768*h/w));const c=cv.getContext('2d');if(!c)return;
 c.fillStyle=bg;c.fillRect(0,0,cv.width,cv.height);const left=17;c.fillStyle=accent;c.fillRect(left,13,cv.width-2*left,3);
 const max=lines.length;for(let i=0;i<max;i++){const title=i===0;c.font=(title?'bold ':'')+Math.min(title?font*1.2:font,(cv.height-18)/max*.73)+'px monospace';c.fillStyle=title?fg:'#b4bbb0';c.textBaseline='middle';c.fillText(lines[i],left,19+(i+.48)*(cv.height-29)/max,cv.width-2*left);}
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;m=new T.MeshStandardMaterial({map:tx,roughness:.72,metalness:.12,side:T.DoubleSide,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.12});cache.set(k,m);}
 const o=add(g,new T.PlaneGeometry(w,h),m,x,y,z,'screen printed panel');return o;
}
function fascia(g,kind,a,b,profile){
 const verts=[],uv=[],idx=[],steps=36;let side=0;
 for(let j=0;j<=steps;j++){const x=a+(b-a)*j/steps,row=profile(x);
  side=row.length;let travel=0;for(let n=0;n<side;n++){const [y,z]=row[n];if(n)travel+=Math.hypot(y-row[n-1][0],z-row[n-1][1]);verts.push(x,y,z);uv.push((x-a)*4.25,travel*4.25);if(j&&n){const k=j*side+n;idx.push(k-side-1,k-side,k,k-side-1,k,k-1);}}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return add(g,geo,fabric(kind),0,0,0,'sculpted '+kind+' fascia');
}
function vents(g,x,y,z,r){puck(g,black,x,y,z,r,r,.016);circle(g,edge,x,y,z-.010,r*.92,.0029);puck(g,recess,x,y,z-.013,r*.86,r*.86,.003);
 for(let i=-2;i<=2;i++){const yy=i*r*.24,ww=Math.sqrt(Math.max(0,(r*.78)**2-yy**2))*2;const vane=box(g,gun,x,y+yy,z-.017,ww,.004,.010);vane.rotation.x=-.33;}
 tube(g,black,[[x,y-r*.70,z-.023],[x+.002,y,z-.024],[x,y+r*.70,z-.023]],.0033);}
function knob(g,x,y,z,c,r=.012){puck(g,black,x,y,z,r*1.33,r*1.33,.006);const kn=puck(g,c,x,y,z-.009,r,r,.017,boltGeo);kn.rotation.y=.3;box(g,ivory,x+.003,y+r*.45,z-.019,.002,r*.8,.0012);}
function toggle(g,x,y,z,m){puck(g,edge,x,y,z,.008,.008,.003,boltGeo);tube(g,edge,[[x,y,z-.002],[x,y+.008,z-.012],[x,y+.015,z-.017]],.0025);puck(g,m,x,y+.015,z-.017,.0035,.004,.006);}
function stitch(g,arr){const v=[];for(let i=1;i<arr.length;i++){const a=new T.Vector3(...arr[i-1]),b=new T.Vector3(...arr[i]),count=Math.ceil(a.distanceTo(b)/.006);
 for(let j=0;j<count;j++){const l=a.clone().lerp(b,j/count),r=a.clone().lerp(b,(j+.54)/count);v.push(l.x,l.y,l.z,r.x,r.y,r.z);}}
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));g.add(new T.LineSegments(q,new T.LineBasicMaterial({color:0x928d78})));}
// A shallow curved laminate inset. Its perspective is computed in metres at the
// driver eye; the light-facing lip, real switches, vents and sidewalls remain 3D.
function trimPhoto(g,id){
 if(typeof Image==='undefined'||typeof document==='undefined')return;
 const key='photo inset:'+id;let m=cache.get(key);if(!m){const tx=new T.TextureLoader().load(new URL('./cabin-inlay-'+id+'.webp',import.meta.url).href);
 tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;m=new T.MeshStandardMaterial({color:0xcacccb,map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.40,
 roughness:.72,metalness:.10,transparent:true,depthWrite:false,alphaTest:.025,side:T.DoubleSide});cache.set(key,m);}
 // Use a duplicate of the actual mould as a decal receiver: no separate strip
 // extends beyond its sides, regardless of aspect ratio or seat offset.
 const shell=g.children.find(o=>o.isMesh&&o.name.startsWith('sculpted '));if(!shell||id==='gt3')return;
 const q=shell.geometry.clone(),positions=q.attributes.position,norm=q.attributes.normal,u=[];
 const w=id==='f1'?.83:1.64,top=id==='f1'?-.287:-.252,angularH=2*w*141/1440;
 for(let i=0;i<positions.count;i++){const px=positions.getX(i),py=positions.getY(i),pz=positions.getZ(i);
   const uu=.5+px/pz/(2*w),vv=1-(top-py/pz)/angularH;u.push(uu,vv);positions.setXYZ(i,px,py+.0007,pz-.0013);}
 q.setAttribute('uv',new T.Float32BufferAttribute(u,2));m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2;
 add(g,q,m,0,0,0,'trim bonded to mould');
}
export function pillarMaterial(){const key='pillars / micro-twill';if(cache.has(key))return cache.get(key);const m=fabric('carbon').clone();if(m.map){m.map=m.map.clone();m.map.repeat.set(.8,4.9);m.map.needsUpdate=true;}if(m.normalMap){m.normalMap=m.normalMap.clone();m.normalMap.repeat.set(.8,4.9);m.normalMap.needsUpdate=true;}if(m.normalScale)m.normalScale.set(.22,.22);m.roughness=.60;cache.set(key,m);return m;}
// Geometry and controls are physically in the car, not screen-space. +z looks forward.
export function mountDashboard(group,id,eye){const g=new T.Group();g.name='Independently moulded '+id+' cockpit';g.position.copy(eye);g.scale.x=-1;group.add(g);
 const center=eye.x;
 if(id==='f1'){
  fascia(g,'carbon',-.345,.345,x=>{const a=Math.abs(x)/.345;return [[-.36,.43],[-.245+a*.057,.46],[-.232+a*.064,.50],[-.236+a*.060,.65],[-.215,.76]]});
  for(const s of [-1,1]){const pod=new T.Group();pod.position.set(.265*s,-.185,.48);pod.rotation.y=s*.23;g.add(pod);
   box(pod,gun,0,0,0,.107,.038,.025);print(pod,0,.017,-.014,.099,.016,[s<0?'BAL  /  REGEN':'PIT  /  COMMS'],{accent:'#91c6c5',font:72});knob(pod,-.022,-.006,-.014,s<0?teal:ivory,.009);toggle(pod,.022,-.006,-.014,s<0?ivory:red);}
  for(const s of [-1,1])tube(g,black,[[.30*s,-.17,.42],[.31*s,-.16,.57],[.22*s,-.18,.74]],.009);
 }else if(id==='lmp'){
  fascia(g,'suede',center-.79,center+.79,x=>{const hood=.039*Math.exp(-((x/.245)**2)),a=(x-center)/.8;return [[-.48,.43],[-.26,.50],[-.185+hood+.018*a*a,.55],[-.166+hood*.65,.615],[-.16+hood*.25,.72],[-.148,.87],[-.149,.94]];});
  // Inboard endurance panel is angled towards the right-hand driver. Real guarded
  // toggles, six-segment rotary collars, class-specific hazard lamp and riveted seal.
  const bank=new T.Group();bank.position.set(-.416,-.255,.495);bank.rotation.y=-.28;bank.rotation.x=-.11;g.add(bank);
  box(bank,black,0,0,0,.356,.173,.030,'service console');box(bank,gun,0,.001,-.016,.344,.157,.004);
  print(bank,0,.049,-.019,.312,.045,['ENDURANCE   //   CAR 07','FUEL MIX     HYBRID MAP     WIPER'],{accent:'#73b6a5',font:40});
  for(const [i,m] of [amber,teal,ivory].entries())knob(bank,-.103+i*.099,.003,-.020,m,.017);
  print(bank,0,-.043,-.020,.306,.029,['PUMP A      PUMP B      FAN      RADIO'],{font:40});
  for(let i=0;i<4;i++)toggle(bank,-.108+i*.071,-.064,-.019,i===0?red:ivory);
  for(const x of [-.160,.160])for(const y of [-.066,.066])bolt(bank,x,y,-.020);
  vents(g,.281,-.203,.537,.048);tube(g,black,[[.39,-.24,.52],[.43,-.21,.58],[.45,-.19,.68]],.019);
  const tag=print(g,.35,-.195,.575,.10,.023,['PROTOTYPE   07'],{accent:'#e9a454',font:84});if(tag)tag.rotation.y=.22;
  for(let i=0;i<8;i++)box(g,black,.20+i*.015,-.152,.808,.009,.005,.041);
 }else{
  fascia(g,'hide',center-.835,center+.835,x=>{const instrument=.071*Math.exp(-((x/.212)**4)),a=(x-center)/.83;return [[-.48,.42],[-.315,.426],[-.261+instrument*.24,.464],[-.210+instrument*.84,.514],[-.184+instrument,.577],[-.172+instrument*.78,.646],[-.158+instrument*.21,.76],[-.148+.018*a*a,.87]];});
  const seam=[];for(let i=0;i<=50;i++){const x=center-.808+1.616*i/50,h=.071*Math.exp(-((x/.212)**4));seam.push([x,-.205+h*.84,.513]);}stitch(g,seam);
  const hood=new T.Group();hood.position.set(0,-.149,.598);g.add(hood);print(hood,0,-.006,-.0001,.225,.066,['GT  /  TOURING                 53','OIL   94°       WATER   82°'],{bg:'#151d20',accent:'#e2ab52',font:52});
  for(const [xx,r] of [[-.334,.061],[.350,.061],[.494,.055]])vents(g,xx,-.234,.480,r);
  const stack=new T.Group();stack.position.set(.37,-.339,.442);stack.rotation.y=.26;g.add(stack);box(stack,black,0,0,0,.216,.097,.020);
  print(stack,0,.024,-.012,.196,.033,['GT3   /   AUXILIARY'],{accent:'#b99a64',font:59});
  for(let i=0;i<3;i++)knob(stack,-.065+i*.065,-.014,-.012,[black,red,gun][i],.013);
  const strap=tube(g,red,[[.397,-.332,.54],[.430,-.364,.48],[.464,-.327,.525]],.0065);strap.name='passenger pull strap';
 }
 if(id==='f1')trimPhoto(g,id);
 // Consolidate stationary controls by material. Decorative bolts and switchgear do
 // not need individual GPU submissions; authored parts remain physically modeled.
 g.updateMatrixWorld(true);const inverse=g.matrixWorld.clone().invert(),sets=new Map();
 g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!sets.has(m))sets.set(m,[]);sets.get(m).push(o);});
 for(const [m,items] of sets){if(items.length<2)continue;const v=[],norm=[],uv=[],ix=[];
  for(const o of items){const q=o.geometry,mat=inverse.clone().multiply(o.matrixWorld),nmat=new T.Matrix3().getNormalMatrix(mat);const pos=q.attributes.position,n=q.attributes.normal,u=q.attributes.uv,shift=v.length/3,temp=new T.Vector3();
   for(let i=0;i<pos.count;i++){temp.fromBufferAttribute(pos,i).applyMatrix4(mat);v.push(temp.x,temp.y,temp.z);if(n)temp.fromBufferAttribute(n,i).applyMatrix3(nmat).normalize();else temp.set(0,0,-1);norm.push(temp.x,temp.y,temp.z);uv.push(u?u.getX(i):0,u?u.getY(i):0);}
   if(q.index){for(let i=0;i<q.index.count;i++)ix.push(shift+q.index.getX(i));}else for(let i=0;i<pos.count;i++)ix.push(shift+i);o.parent.remove(o);
  }const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));q.setAttribute('normal',new T.Float32BufferAttribute(norm,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(ix);add(g,q,m,0,0,0,'batched class switchgear');}
 return g;
}
