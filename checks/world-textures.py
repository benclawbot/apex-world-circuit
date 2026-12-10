"""Original seamless racing-surface materials, generated offline to keep mobile frame time low."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path
D=Path(__file__).resolve().parents[1]/'dist'
r=np.random.default_rng(4903)
w=h=512
y,x=np.mgrid[:h,:w];u=x/w;v=y/h
def layer(s):
 a=gaussian_filter(r.normal(size=(h,w)),s,mode='wrap');return a/(a.std()+1e-8)
def save(name,col):
 Image.fromarray(np.uint8(np.clip(col,0,255))).save(D/f'track-{name}.webp',quality=87,method=6)
f=layer(.48);m=layer(2.6);l=layer(15);cloud=layer(44)
aggregate=5.5*f+1.7*m+1.8*l+cloud*1.6
# The rubbered line is laid in two ribbons, including fine streaks and tar patches.
drift=.021*np.sin(v*np.pi*2)+.008*np.sin(v*np.pi*6)
wear=np.exp(-((u-(.37+drift))/.058)**2)+np.exp(-((u-(.64+drift))/.063)**2)
lines=gaussian_filter(r.normal(size=(h,w)),(34,.65),mode='wrap');lines/=lines.std()
a=aggregate-12*wear-3*np.abs(lines)*wear+2.2*lines
save('pavement',np.array([74,76,78])+a[:,:,None])
g=5.5*f+3.1*m+6*l+2.6*cloud+3*np.sin(2*np.pi*y/h*4)
save('grass',np.array([92,106,63])+g[:,:,None]*np.array([.97,1,.72]))
gr=10*f+7*m+4*l
save('aggregate',np.array([154,141,119])+gr[:,:,None])
# Tall tree cutouts with overlapping fractal crown clusters and visible branches.
from PIL import ImageDraw
for sp in ('broadleaf','pine','palm'):
 W,H=248,320;im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
 def line(p,q,w,col):d.line((p,q),fill=col,width=max(1,int(w)))
 def branch(x,y,ang,length,width,depth):
  from math import sin,cos
  xx=x+cos(ang)*length; yy=y+sin(ang)*length
  line((x+1,y),(xx+1,yy),width,(53,52,45,255));line((x-width*.22,y),(xx-width*.22,yy),width*.3,(103,98,80,255))
  if depth<1:
   for i in range(65):
    cx=xx+r.normal(0,7);cy=yy+r.normal(0,5.9);rr=r.uniform(1.4,6.2);val=(1-(cy-yy+10)/24)*22+r.normal(0,6)
    col=tuple(int(np.clip(base+val,0,255)) for base in (40,61,41))+(int(r.integers(175,255)),)
    d.ellipse((cx-rr,cy-rr*.75,cx+rr,cy+rr*.75),fill=col)
  else:
   for k in (-1,0,1):
    branch(xx,yy,ang+k*r.uniform(.36,.65)+r.uniform(-.14,.14),length*r.uniform(.56,.70),width*.60,depth-1)
 if sp=='broadleaf':
  # Clustered leaf volumes: lit upper-left crowns, recessed olive lower branches.
  from math import sin,cos,sqrt
  branch(119,317,-1.56,67,12,4)
  clumps=[]
  for z in range(29):
   v=r.random()**.6;a=r.uniform(0,2*np.pi);xx=120+v*cos(a)*70;yy=131+v*sin(a)*63
   scale=r.uniform(.82,1.23);clumps.append((xx,yy,scale))
  clumps.sort(key=lambda o:o[1])
  for cx,cy,sz in clumps:
   rw,rh=38*sz,32*sz
   for j in range(820):
    dx,dy=r.uniform(-1,1,2);norm=dx*dx+dy*dy
    if norm>1:continue
    nz=sqrt(1-norm);illum=np.clip((-dx*.55-dy*.66+nz*.20)*.60+.43,0,1)
    shade=r.uniform(-5,5)+illum*37+np.clip((160-cy)*.13,-6,8)
    rr=r.uniform(1,2.9);x0=cx+dx*rw;y0=cy+dy*rh
    d.ellipse((x0-rr,y0-rr*.74,x0+rr,y0+rr*.74),fill=tuple(int(v+shade) for v in (35,55,37))+(int(r.integers(200,255)),))

 if sp=='pine':
  line((125,313),(124,28),7,(72,64,49,255))
  for z in range(15):
   yy=266-z*16;half=77*(1-z/16);top=yy-53
   for j in range(85):
    v=r.random();dx=r.uniform(-1,1)*v*half;cy=top+v*55+r.normal(0,4);k=r.integers(-8,15)-dx*.13
    d.polygon([(124+dx,cy-7),(124+dx-9,cy+5),(124+dx+7,cy+2)],fill=tuple(int(i+k) for i in [44,69,58])+(245,))
 if sp=='palm':
  line((113,316),(119,177),9,(94,81,60,255));line((119,177),(113,103),7,(114,99,69,255))
  for j in range(16):
   a=j*np.pi*2/16;dx=np.cos(a)*97;dy=np.sin(a)*35
   pts=[]
   for k in np.linspace(0,1,28):
    px=113+dx*k;py=103+dy*k-46*np.sin(k*np.pi)+20*k*k
    pts.append((px,py));ext=16*np.sin(k*np.pi)
    for sl in (-1,1):line((px,py),(px+sl*ext*.56,py+ext+5),2,(59+j%4*5,87+j%4*6,55,244))
   d.line(pts,fill=(87,102,58,255),width=2)
 bbox=im.getbbox();im=im.crop((max(0,bbox[0]-3),max(0,bbox[1]-3),min(W,bbox[2]+3),H));im.save(D/f'track-tree-{sp}.webp',quality=90,method=6)
