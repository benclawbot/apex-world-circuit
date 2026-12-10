// Continuous steel faces. Geometry, contact tests and drawing all use these metre-space vertices.
const wrap=(n,m)=>(n%m+m)%m;
export const BODY={f1:[1.05,2.58],lmp:[1.03,2.48],gt3:[1.03,2.36]}; // half-width, half-length including wings
export function makeBarriers(track){
 const {samples,width,spacing}=track,n=samples.length,out={};
 for(const side of [1,-1]){
  const base=width/2+7.1,offset=samples.map(p=>side*p.curvature>0?Math.max(width/2+.7,Math.min(base,.80/Math.max(.000001,side*p.curvature))):base);
  // Taper into tight inside bends instead of letting an offset curve fold through itself.
  for(let j=0;j<2*n;j++){let i=j%n;offset[i]=Math.min(offset[i],offset[wrap(i-1,n)]+.36*spacing);}
  for(let j=2*n-1;j>=0;j--){let i=j%n;offset[i]=Math.min(offset[i],offset[(i+1)%n]+.36*spacing);}
  const path=samples.map((p,i)=>({x:p.x+side*p.dz*offset[i],y:p.y,z:p.z-side*p.dx*offset[i],s:p.s,side}));
  for(let i=0;i<n;i++){const a=path[i],b=path[(i+1)%n],len=Math.hypot(b.x-a.x,b.z-a.z)||1;a.tx=(b.x-a.x)/len;a.tz=(b.z-a.z)/len;a.nx=side*-a.tz;a.nz=side*a.tx;a.len=len;}
  out[side===1?'left':'right']=path;
 }
 return out;
}
export const barrierLoops=t=>[t.barriers.left,t.barriers.right];
// Continuous SAT of the full car rectangle swept against one finite rail segment.
// Three axes suffice for a rectangle/segment pair; segment endpoints participate in all tests.
function hit(a,x,z,vx,vz,fx,fz,w,h,pad){
 if((x-a.x)*a.nx+(z-a.z)*a.nz < -1.5)return null;
 if(Math.abs(x-a.x)>Math.abs(vx)+a.len+h+w+1||Math.abs(z-a.z)>Math.abs(vz)+a.len+h+w+1)return null;
 const rx=fz,rz=-fx;let enter=0,exit=1,depth=0;
 for(let k=0;k<3;k++){const ax=k===0?a.nx:k===1?fx:rx,az=k===0?a.nz:k===1?fz:rz;
  const d=(x-a.x)*ax+(z-a.z)*az,step=vx*ax+vz*az,end=(a.tx*ax+a.tz*az)*a.len,rad=h*Math.abs(fx*ax+fz*az)+w*Math.abs(rx*ax+rz*az)+pad;
  const lo=Math.min(0,end)-rad,hi=Math.max(0,end)+rad;if(k===0)depth=Math.max(0,rad-d);
  if(Math.abs(step)<1e-10){if(d<lo||d>hi)return null;continue;}
  const u=(lo-d)/step,v=(hi-d)/step;enter=Math.max(enter,Math.min(u,v));exit=Math.min(exit,Math.max(u,v));if(enter>exit)return null;
 }
 if(enter<=1e-9&&depth<.001&&vx*a.nx+vz*a.nz>=0)return null;
 return {time:enter,depth:enter<=1e-9?depth:0,a};
}
export function sweepCar(t,c,dx,dz,oldYaw=c.yaw){
 const [w,h]=BODY[c.carId]||BODY.f1,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
 const rot=Math.abs(Math.atan2(Math.sin(c.yaw-oldYaw),Math.cos(c.yaw-oldYaw)));
 const pad=.025+Math.hypot(w,h)*Math.min(rot,1),index=Math.round(c.s/t.spacing),n=t.samples.length;
 const range=Math.min(Math.floor(n/2),Math.ceil((Math.hypot(dx,dz)+t.width+12)/t.spacing)+2);
 let x=c.x,z=c.z,first=null;
 for(let pass=0;pass<4;pass++){let best=null;
  for(let side=0;side<2;side++){const path=side?t.barriers.right:t.barriers.left;
   for(let j=-range;j<=range;j++){const a=path[wrap(index+j,n)];if(Math.abs(a.y-c.y)>4.6)continue;
    const r=hit(a,x,z,dx,dz,fx,fz,w,h,pad);if(r&&(!best||r.time<best.time-1e-8||Math.abs(r.time-best.time)<1e-8&&r.depth>best.depth))best=r;
   }}
  if(!best){x+=dx;z+=dz;break;}
  const {a,time,depth}=best;if(!first)first=a;
  x+=dx*time+a.nx*(depth+.003);z+=dz*time+a.nz*(depth+.003);
  dx*=1-time;dz*=1-time;const out=dx*a.nx+dz*a.nz;if(out<0){dx-=out*a.nx;dz-=out*a.nz;}
 }
 c.x=x;c.z=z;return first;
}
