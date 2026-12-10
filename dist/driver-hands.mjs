// Original layered textile art. Windshield coordinates, independent of device pixel ratio.
const spec={f1:[158,-7],lmp:[151,-10],gt3:[149,-25]};
const clip=(x,l,h)=>Math.min(h,Math.max(l,x));
const cache=new Map();
export function handPose(o,side){
 const {w,h,cx,cy,scale,angle}=o,[rx,ry]=o.grip||spec[o.id]||spec.f1;
 const x=rx*side,y=ry,co=Math.cos(angle),si=Math.sin(angle);
 const gx=cx+scale*(x*co-y*si),gy=cy+scale*(x*si+y*co);
 const size=scale*(o.handSize||1),ax=cx+side*Math.min(w*.31,Math.max(115*size,w*.165)),ay=h+Math.min(40,48*size);
 // Keep knuckles on the rim, but let the cuff articulate towards the shoulder.
 const raw=Math.atan2(-(ax-gx),ay-gy),cuff=clip(raw,-1.04,1.04);
 return {gx,gy,ax,ay,size,cuff,wr:clip(.68*cuff+.32*angle,-1.12,1.12)};
}
const outline=(c,start,curves)=>{c.beginPath();c.moveTo(...start);for(const seg of curves)c.bezierCurveTo(...seg);c.closePath()};
function glove(){if(cache.has('g'))return cache.get('g');const cn=typeof OffscreenCanvas==='function'?new OffscreenCanvas(208,268):globalThis.document?.createElement?.('canvas');if(!cn)return null;cn.width=208;cn.height=268;const c=cn.getContext('2d');c.scale(2,2);c.translate(49,53);
 const fill=(start,curves,col)=>{outline(c,start,curves);c.fillStyle=col;c.fill()};
 const panel=(x,y,x2,y2,cs)=>{const t=c.createLinearGradient(x,y,x2,y2);cs.forEach(([s,v])=>t.addColorStop(s,v));return t};
 const back=panel(-33,-28,31,35,[[0,'#898e8f'],[.14,'#555c5e'],[.36,'#353c3f'],[.66,'#23292b'],[.87,'#171c1e'],[1,'#090e10']]);
 const body=[[-39,-22,-34,-39,-24,-43],[-16,-48,-5,-45,1,-41],[13,-42,23,-35,24,-24],[29,-14,28,-5,28,5],[27,18,21,30,16,39],[14,45,12,51,12,54],[3,60,-14,60,-21,55],[-25,48,-29,39,-32,32],[-38,22,-42,9,-39,-3],[-43,-13,-40,-20,-39,-22]];
 fill([-39,-22],body,back);
 c.save();outline(c,[-39,-22],body);c.clip();
 for(let i=0;i<3300;i++){const r=(i*347%3313)/3313,x=-44+(i*193%103),y=-49+(i*151%120);c.fillStyle=r>.52?'rgba(227,231,226,.10)':'rgba(5,8,8,.23)';c.fillRect(x,y,.35+r*.84,.7+r*.4);}
 c.restore();
 const line=(d,col,l)=>{c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.beginPath();c.moveTo(...d[0]);for(const seg of d.slice(1))c.bezierCurveTo(...seg);c.stroke()};
 // Bent fingers wrapping around the grip away from the driver, outside edge on left.
 for(let i=0;i<4;i++){let x=-31+i*13,y=-30-Math.sin((i+.35)*.79)*7;
 fill([x-8,y+5],[[x-10,y-3,x-4,y-10,x+2,y-10],[x+8,y-11,x+13,y-3,x+10,y+3],[x+9,y+7,x+2,y+12,x-5,y+11],[x-8,y+10,x-10,y+9,x-8,y+5]],panel(x,y-10,x+7,y+12,[[0,'#9a9d96'],[.18,'#727570'],[.43,'#45494a'],[.78,'#313536'],[1,'#171b1b']]));
 line([[x-6,y+6],[x-2,y+2,x+2,y-1,x+7,y-1]],'#979b90',.85);
 }
 fill([-28,-14],[[-19,-26,4,-29,16,-16],[23,-7,23,-1,20,4],[6,-5,-7,-7,-18,0],[-25,3,-31,-2,-28,-14]],panel(-20,-22,9,4,[[0,'#d1cfc2'],[.43,'#a3a499'],[.8,'#777d77'],[1,'#424949']]));
 for(let i=0;i<4;i++){const x=-22+i*10;line([[x,-10],[x+2,-15,x+3,-17,x+4,-18]],'#383f41',1.6)}
 // Thumb angles in toward the rim spoke; no thumb overlaps dashboard centre.
 fill([7,-4],[[12,-14,18,-23,27,-22],[33,-24,39,-17,36,-10],[36,-3,30,0,25,7],[21,14,17,18,12,20],[4,22,1,17,3,10],[4,4,5,0,7,-4]],panel(12,-16,26,12,[[0,'#7a807d'],[.39,'#575d5a'],[.72,'#3c4140'],[1,'#1c2224']]));
 line([[10,14],[18,9,22,-3,33,-10]],'#a1a396',.95);
 for(let i=0;i<3;i++)line([[-31,10+i*6],[-25,19+i*5,-19,24+i*4,-12,26+i*5]],i===0?'#afb0a4':'#696f6c',1.25);
 fill([-25,35],[[-14,42,5,45,19,37],[18,45,16,53,15,58],[1,65,-14,64,-24,59],[-26,51,-27,40,-25,35]],panel(-24,39,15,57,[[0,'#373d3e'],[.3,'#565b59'],[.55,'#2c3436'],[1,'#141a1b']]));
 line([[-24,40],[-10,47,5,48,17,41]],'#acae9e',1.7);
 c.setLineDash([1.8,2.3]);line([[-25,43],[-13,50,3,50,16,44]],'#585f5f',.8);c.setLineDash([]);
 cache.set('g',cn);return cn;
}
function forearm(c,p,side){const {gx,gy,ax,ay,size,wr}=p;const ex=gx-Math.sin(wr)*34*size,ey=gy+Math.cos(wr)*34*size;const l=Math.hypot(ax-ex,ay-ey)||1,nx=(ay-ey)/l,ny=-(ax-ex)/l;const sw=22*size,ew=40*size;const mx=(ax+ex)/2+side*9*size,my=(ay+ey)/2;const g=c.createLinearGradient(mx-nx*ew,my-ny*ew,mx+nx*ew,my+ny*ew);[[0,'#14191b'],[.22,'#262e31'],[.49,'#454b4c'],[.72,'#2e3536'],[1,'#121719']].forEach(([n,v])=>g.addColorStop(n,v));c.fillStyle=g;c.beginPath();c.moveTo(ex-nx*sw,ey-ny*sw);c.quadraticCurveTo(mx-nx*sw,my-ny*sw,ax-nx*ew,ay-ny*ew);c.lineTo(ax+nx*ew,ay+ny*ew);c.quadraticCurveTo(mx+nx*ew,my+ny*ew,ex+nx*sw,ey+ny*sw);c.closePath();c.fill();c.strokeStyle='#686e68';c.lineWidth=Math.max(.65,size*.95);c.beginPath();c.moveTo(ex+nx*sw*.62,ey+ny*sw*.62);c.quadraticCurveTo(mx+nx*sw*.8,my+ny*sw*.8,ax+nx*ew*.75,ay+ny*ew*.75);c.stroke();}
export function drawDriverHands(c,o){const img=glove();if(!img)return;for(const side of [-1,1]){const p=handPose(o,side);c.save();forearm(c,p,side);c.translate(p.gx,p.gy);c.rotate(p.wr);c.scale(-side*p.size,p.size);c.drawImage(img,-49,-53,104,134);c.restore()}}
