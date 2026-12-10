// Render profiles derived from the exact physics boundary loops. The contact-facing
// ridge sits at offset zero; the corrugations and backing posts extend outward.
import * as T from './vendor/three.module.min.js';

const ARMCO=[[-.51,.13],[-.44,.035],[-.35,0],[-.29,.035],[-.20,.16],[-.11,.08],[-.035,0],[.05,.022],[.14,.16],[.23,.073],[.31,0],[.39,.025],[.47,.12]].map(([y,d])=>[y+.36,d]);
const JERSEY=[[-.62,0],[-.27,0],[-.08,.047],[.21,.162],[.79,.19],[.84,.23],[.84,.47],[.76,.50],[-.65,.59]];
const mix=(a,b,t)=>a+(b-a)*t;
const sat=n=>Math.max(0,Math.min(1,n));
const pseudo=(x,y)=>((Math.imul(x+177,86549)^Math.imul(y+369,147343)^Math.imul(x+y+415,63789))>>>0)%1024/1024;
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

function coating(street){
 const w=256,h=128,pix=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const t=y/(h-1),rough=pseudo(x,y)-.5, flakes=pseudo(x>>2,y>>2)-.5;
   const streak=Math.pow(pseudo(x,177),7)*Math.max(0,1-t)*18;
   const seam=x<3?18:0,blade=Math.cos(t*19)*11,glint=street?0:blade;
   const tone=(street?149:157)+17*t+(street?21:14)*rough+flakes*14-streak-seam+glint;
   const row=(y*w+x)*4;pix[row]=tone+(street?9:-3);pix[row+1]=tone+(street?5:2);pix[row+2]=tone+(street?1:5);pix[row+3]=255;
   const hole=Math.min(Math.hypot((x-16)*.58,y-43),Math.hypot((x-16)*.58,y-84),Math.hypot((x-239)*.58,y-43),Math.hypot((x-239)*.58,y-84));
   if(!street&&hole<3.7){const b=hole>2.0?101:185;pix.set([b,b+3,b+6,255],row);}
 }
 const texture=new T.DataTexture(pix,w,h,T.RGBAFormat);
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;
 return texture;
}

export function buildSafetyBarriers(loops,{street=false,night=false}={}){
 const group=new T.Group(),map=coating(street),profile=street?JERSEY:ARMCO;
 const mat=new T.MeshStandardMaterial({map,color:street?'#c8c9c3':'#adb6bc',metalness:street?.04:.51,roughness:street?.89:.59,side:T.DoubleSide,vertexColors:true});
 const hardware=new T.MeshStandardMaterial({color:'#4b565b',metalness:.45,roughness:.67});
 const wire=new T.LineBasicMaterial({color:night?'#424d53':'#5a6769',transparent:true,opacity:night?.32:.43,depthWrite:false});
 const post=new T.BoxGeometry(1,1,1),pts=[],uv=[],color=[],faces=[],wires=[],posts=[];
 const runLength=street?7:4.4;
 for(const loop of loops){
  const n=loop.length;if(n<3)continue;
  const total=loop.reduce((m,a,i)=>m+length(a,loop[(i+1)%n]),0);
  const repeats=Math.max(1,Math.round(total/runLength)),base=pts.length/3,row=profile.length;
  let ds=0,priorPost=-20;
  for(let i=0;i<=n;i++){
   const k=i%n,a=loop[k],b=loop[(k+1)%n],prev=loop[(k+n-1)%n],den=Math.max(.01,length(prev,b));
   const outX=(b.z-prev.z)/den*a.side,outZ=(prev.x-b.x)/den*a.side;
   for(let j=0;j<row;j++){
    const [y,depth]=profile[j];pts.push(a.x+outX*depth,a.y+y,a.z+outZ*depth);uv.push(ds/total*repeats,j/(row-1));
    const shade=mix(.62,1,sat((y+.55)/1.32))*(.95+.05*Math.sin(ds*.29));
    color.push(shade,shade,shade);
   }
   if(i<n&&ds-priorPost>(street?12:5.9)){
    priorPost=ds;
    const fence=street||Math.floor(a.s/110)%4===1||a.s<175;
    if(!street)posts.push([a.x+outX*.23,a.y+.10,a.z+outZ*.23,.102,1.05,.20,Math.atan2(-outZ,outX)]);
    if(fence){
     const x=a.x+outX*.46,z=a.z+outZ*.46;
     posts.push([x,a.y+1.06,z,.071,2.55,.093,Math.atan2(-outZ,outX)]);
    }
   }
   if(i<n&&(street||Math.floor(a.s/110)%4===1||a.s<175)){
    // Subtle tension strands and diagonal mesh. The steel rail remains continuous.
    for(const h of [1.18,1.52,1.87,2.23])wires.push(a.x+outX*.45,a.y+h,a.z+outZ*.45,b.x+outX*.45,b.y+h,b.z+outZ*.45);
    for(let d=0;d<Math.min(10,Math.ceil(length(a,b)));d++){
     const u=d/Math.max(1,Math.ceil(length(a,b))),v=Math.min(1,u+.20);
     for(const [t,y] of [[u,.91],[v,2.22],[v,.91],[u,2.22]])wires.push(mix(a.x,b.x,t)+outX*.45,mix(a.y,b.y,t)+y,mix(a.z,b.z,t)+outZ*.45);
    }
   }
   if(i<n)ds+=length(a,b);
   if(i===n)continue;
   for(let j=0;j<row-1;j++){
    const A=base+i*row+j,B=A+row;faces.push(A,A+1,B,A+1,B+1,B);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(faces);geo.computeVertexNormals();
 const rail=new T.Mesh(geo,mat);rail.name='Physical circuit limits';group.add(rail);
 if(posts.length){
  const postBatch=new T.InstancedMesh(post,hardware,posts.length),o=new T.Object3D();
  posts.forEach(([x,y,z,sx,sy,sz,yaw],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=yaw;o.updateMatrix();postBatch.setMatrixAt(i,o.matrix);});
  group.add(postBatch);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wires,3));
 if(wires.length)group.add(new T.LineSegments(g,wire));
 return {group,dispose(){geo.dispose();g.dispose();post.dispose();map.dispose();mat.dispose();hardware.dispose();wire.dispose();}};
}

export function drawSafetyBarriers(c,loops,{camX,camZ,dx,dz,project,w,night,street}){
 const pieces=[],depth=p=>(p.x-camX)*dx+(p.z-camZ)*dz,near=.78;
 for(const loop of loops)for(let i=0;i<loop.length;i++){
  let a=loop[i],b=loop[(i+1)%loop.length],ad=depth(a),bd=depth(b);
  if(Math.max(ad,bd)<near||Math.min(ad,bd)>245)continue;
  if(Math.abs(a.x-camX)>330||Math.abs(a.z-camZ)>330)continue;
  if(ad<near||bd<near){
   const t=(near-ad)/(bd-ad),clip={x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),s:mix(a.s,b.s,t)};
   if(ad<near){a=clip;ad=near;}else{b=clip;bd=near;}
  }
  const A=project(a.x,a.y,a.z),B=project(b.x,b.y,b.z);if(!A||!B)continue;
  if(Math.max(A.x,B.x)<-15||Math.min(A.x,B.x)>w+15)continue;
  pieces.push({A,B,depth:(ad+bd)*.5,s:a.s});
 }
 pieces.sort((a,b)=>b.depth-a.depth);
 for(const {A,B,depth,s} of pieces){
  const band=(lo,hi,paint)=>{
   c.fillStyle=paint;c.beginPath();c.moveTo(A.x,A.y-A.k*lo);c.lineTo(A.x,A.y-A.k*hi);
   c.lineTo(B.x,B.y-B.k*hi);c.lineTo(B.x,B.y-B.k*lo);c.closePath();c.fill();
  };
  const far=Math.min(25,depth*.11),n=night?-38:0,jitter=Math.cos(s*.187)*6;
  const tone=(g)=>{const x=Math.round(g+far+n+jitter);return 'rgb('+x+','+(x+3)+','+(x+4)+')';};
  if(street){band(-.62,-.23,tone(113));band(-.23,.79,tone(137));band(.79,.84,tone(175));}
  else{
   if(depth<115){c.fillStyle=tone(61);c.fillRect(A.x-Math.max(.45,A.k*.045),A.y-A.k*.55,Math.max(.9,A.k*.09),A.k*.95);}
   band(-.15,.085,tone(110));band(.085,.29,tone(142));band(.29,.41,tone(101));
   band(.41,.58,tone(161));band(.58,.64,tone(104));band(.64,.77,tone(151));band(.77,.83,tone(176));
  }
  if(depth<110&&(street||Math.floor(s/110)%4===1||s<175)){
   c.strokeStyle=night?'#424c52a0':'#54656d90';c.lineWidth=Math.max(.55,Math.min(1.35,A.k*.031));
   c.beginPath();c.moveTo(A.x,A.y-A.k*.80);c.lineTo(A.x,A.y-A.k*2.25);
   for(const h of [1.05,1.37,1.68,2.22]){c.moveTo(A.x,A.y-A.k*h);c.lineTo(B.x,B.y-B.k*h);}c.stroke();
  }
 }
}

export function keepCameraInside(loops,anchorX,anchorZ,desired,clearance=.62){
 const vx=desired.x-anchorX,vz=desired.z-anchorZ,d=Math.hypot(vx,vz);
 if(d<.001)return desired;
 const loX=Math.min(anchorX,desired.x),hiX=Math.max(anchorX,desired.x),loZ=Math.min(anchorZ,desired.z),hiZ=Math.max(anchorZ,desired.z);
 let hit=Infinity;
 for(const loop of loops)for(let i=0;i<loop.length;i++){
  const a=loop[i],b=loop[(i+1)%loop.length];
  if(Math.max(a.x,b.x)<loX||Math.min(a.x,b.x)>hiX||Math.max(a.z,b.z)<loZ||Math.min(a.z,b.z)>hiZ)continue;
  const ux=b.x-a.x,uz=b.z-a.z,den=vx*uz-vz*ux;if(Math.abs(den)<1e-8)continue;
  const px=a.x-anchorX,pz=a.z-anchorZ,t=(px*uz-pz*ux)/den,u=(px*vz-pz*vx)/den;
  if(t>0&&t<=1&&u>=0&&u<=1)hit=Math.min(hit,t);
 }
 if(hit!==Infinity){
  const t=Math.max(.03,hit-clearance/d);
  desired.x=anchorX+vx*t;desired.z=anchorZ+vz*t;
 }
 return desired;
}
