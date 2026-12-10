"""Original closely cut turf. Periodic blade clusters, blade folds, exposed soil and dry thatch; no outside inputs."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter
from math import sin,cos
N=512;r=np.random.default_rng(728146)
def noise(s):
 v=gaussian_filter(r.standard_normal((N,N)),s,mode='wrap');return v/(v.std()+1e-9)
mat=noise(18);soil=noise(10)+mat*.65;fine=noise(.45);speck=noise(2)
shade=7*mat+4*fine+3*speck;dirt=np.clip((soil-.45)*.64,0,1)
col=np.stack([72+shade*.84+dirt*11,77+shade-dirt*11,47+shade*.6-dirt*1],axis=-1)
im=Image.fromarray(np.uint8(np.clip(col,0,255)));d=ImageDraw.Draw(im)
def poly(ps,c):
 xs=[p[0] for p in ps];ys=[p[1] for p in ps]
 for dx in ([0,N] if min(xs)<0 else [0,-N] if max(xs)>=N else [0]):
  for dy in ([0,N] if min(ys)<0 else [0,-N] if max(ys)>=N else [0]):
   d.polygon([(round(x+dx),round(y+dy)) for x,y in ps],fill=c)
for i in range(35000):
 x,y=r.integers(0,N,2);si=soil[y,x];cl=mat[y,x]
 if si>1 and r.random()<min(.82,(si-1)*.3):continue
 a=1.2+.45*cl+r.normal(0,.48);v=r.uniform(2,8)*(1+.08*cl);dx=v*cos(a);dy=v*sin(a);bw=r.uniform(.45,1.45)
 dry=r.random()<np.clip(.11+.18*si,.03,.68);br=r.normal(0,9)+cl*5
 base=np.array([133,119,73] if dry else [91,104,54])+br
 mix=lambda b:tuple(int(e) for e in np.clip(base+b,0,255))
 tip=(x+dx,y+dy);mid=(x+dx*.43,y+dy*.44)
 poly([(x-dy/v*bw*.6,y+dx/v*bw*.6),(mid[0]-dy/v*bw,mid[1]+dx/v*bw),tip,(mid[0]+dy/v*bw*.8,mid[1]-dx/v*bw*.8)],mix(-11))
 poly([(x,y),(mid[0]-.4*dy/v,mid[1]+.4*dx/v),tip,mid],mix(13))
im.save(Path(__file__).resolve().parents[1]/'dist'/'track-turf.webp',quality=89,method=5)
