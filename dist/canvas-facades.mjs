// Project the texture onto the two screen triangles of an actual building face.
// Only nearby faces use the atlas; distant buildings retain the inexpensive sweep.
export function paintFacade(ctx,image,corners,opacity=1){
 if(!image?.width||!image?.height||corners.length!==4||corners.some(v=>!v))return false;
 const [a,b,c,d]=corners,dx=Math.hypot(a.x-b.x,a.y-b.y)+Math.hypot(a.x-d.x,a.y-d.y);
 if(dx<9)return false;
 const w=image.width,h=image.height;
 ctx.save();ctx.globalAlpha=opacity;
 function triangle(base,across,down,opposite=false){
  ctx.save();ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(across.x,across.y);ctx.lineTo(down.x,down.y);ctx.closePath();ctx.clip();
  const sx=opposite?-1:1,dy=opposite?-1:1;
  const m=(across.x-base.x)*sx/w,n=(across.y-base.y)*sx/w;
  const q=(down.x-base.x)*dy/h,r=(down.y-base.y)*dy/h;
  ctx.transform(m,n,q,r,base.x-(opposite?m*w+q*h:0),base.y-(opposite?n*w+r*h:0));
  ctx.drawImage(image,0,0);ctx.restore();
 }
 triangle(a,b,d);triangle(c,d,b,true);ctx.restore();return true;
}
