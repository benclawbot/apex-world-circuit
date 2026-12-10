// Screen-space photo composite surrounds. Separate windshield/halo silhouettes
// keep the road clear and make the car's profile legible in compatibility mode.
const shades={
 f1:{edge:'#171d20',dark:'#101215',high:'#4e5559',stitch:'#303b3e'},
 lmp:{edge:'#26292b',dark:'#141719',high:'#66676a',stitch:'#32383c'},
 gt3:{edge:'#252629',dark:'#17181a',high:'#5b5752',stitch:'#8e4b3c'}
};
export function drawCockpitAperture(c,id,w,h){
 const t=shades[id]||shades.f1;
 c.save();c.scale(w,h);
 const stroke=(co,size,path)=>{c.lineWidth=size;c.strokeStyle=co;c.lineJoin='round';c.lineCap='round';c.beginPath();path(c);c.stroke();};
 const base=c.createLinearGradient(0,.12,0,.71);base.addColorStop(0,t.high);base.addColorStop(.32,t.edge);base.addColorStop(.77,t.dark);base.addColorStop(1,t.high);
 const area=(path,fill=base)=>{c.beginPath();path(c);c.closePath();c.fillStyle=fill;c.fill();};
 if(id==='f1'){
  const halo=g=>{g.moveTo(-.025,.407);g.bezierCurveTo(.079,.325,.125,.281,.201,.272);
   g.bezierCurveTo(.320,.267,.383,.314,.5,.321);g.bezierCurveTo(.617,.314,.681,.267,.801,.272);g.bezierCurveTo(.875,.281,.921,.325,1.025,.407);};
  stroke('rgba(4,9,11,.58)',.021,halo);stroke(base,.014,halo);
  const post=g=>{g.moveTo(.5,.323);g.quadraticCurveTo(.5,.430,.501,.544);g.lineTo(.503,.700);};
  stroke(t.dark,.008,post);stroke(t.high,.0019,g=>{g.moveTo(.498,.334);g.lineTo(.5,.590);});
 }else{
  const gt=id==='gt3',l=gt?.073:.093;
  for(const side of [-1,1]){
   const xx=x=>side<0?x:1-x;
   area(g=>{g.moveTo(xx(0),gt?.090:.140);g.lineTo(xx(l*.63),0);g.lineTo(xx(l*1.63),0);
    g.bezierCurveTo(xx(l*.89),.15,xx(l*.45),.34,xx(l*.23),.49);
    g.bezierCurveTo(xx(l*.09),.565,xx(l*.08),.621,xx(l*.12),.674);g.lineTo(xx(0),.719);});
   stroke(t.dark,.010,g=>{g.moveTo(xx(l*1.57),0);g.bezierCurveTo(xx(l*.70),.241,xx(l*.17),.521,xx(l*.115),.664);});
   stroke(t.high,.003,g=>{g.moveTo(xx(l*1.46),.020);g.bezierCurveTo(xx(l*.68),.264,xx(l*.18),.532,xx(l*.12),.652);});
   if(gt)stroke(t.stitch,.002,g=>{g.moveTo(xx(l*1.18),.095);g.quadraticCurveTo(xx(l*.35),.355,xx(l*.146),.61);});
  }
  const brow=c.createLinearGradient(0,0,0,.10);brow.addColorStop(0,'rgba(13,16,17,.9)');brow.addColorStop(1,'rgba(13,16,17,.07)');
  area(g=>{g.moveTo(0,0);g.lineTo(1,0);g.lineTo(1,.074);g.bezierCurveTo(.843,.037,.774,.024,.5,.026);g.bezierCurveTo(.226,.024,.157,.037,0,.074);},brow);
  if(!gt){
    stroke('rgba(11,15,17,.88)',.007,g=>{g.moveTo(.37,.661);g.lineTo(.491,.646);g.quadraticCurveTo(.515,.642,.527,.608);g.lineTo(.565,.569);});
    stroke('rgba(103,111,112,.6)',.0016,g=>{g.moveTo(.522,.612);g.lineTo(.567,.568);});
  }
 }
 c.restore();
}
