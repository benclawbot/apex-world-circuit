"""Original tileable automotive upholstery/albedo and tangent-space micro-normal maps."""
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter
import numpy as np
p=Path(__file__).resolve().parents[1]/'dist';y,x=np.mgrid[:512,:512];r=np.random.default_rng(7654)
def n(s):
 a=gaussian_filter(r.normal(size=x.shape),s,mode='wrap');return a/(a.std()+1e-9)
for typ in ['carbon','suede','hide']:
 if typ=='carbon':
  # 2x2 twill: fibre direction and highlights switch at each interlocking tow.
  u=(x+y)*.5;v=(x-y)*.5;mask=((np.floor(u/8)+np.floor(v/8))%4)<2
  centre=lambda a:.5-.5*np.cos(2*np.pi*a/8)
  tow=np.where(mask,centre(v),centre(u));fibre=np.where(mask,np.sin(v*np.pi),np.sin(u*np.pi))
  height=tow*.95+fibre*.12+n(.45)*.035;col=np.array([37,40,41])+((tow-.5)*15+fibre*2+n(2)*1.6)[:,:,None]
 elif typ=='suede':
  height=n(1.2)*.16+n(4)*.11+n(.4)*.20;col=np.array([38,40,41])+(n(.5)*3.1+n(3)*1.5+n(18)*1.7)[:,:,None]
 else:
  grain=n(3.4);folds=np.exp(-np.abs(grain)*8);height=-folds*.65+n(.48)*.11
  col=np.array([47,48,46])+(n(1.4)*2.6+n(8)*1.7-folds*8)[:,:,None]
 dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*.37;dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*.37
 xyz=np.dstack((-dx,-dy,np.ones_like(dx)));xyz/=np.linalg.norm(xyz,axis=-1)[:,:,None]
 for tag,pix in [('',col),('-normal',(xyz*.5+.5)*255)]:
  Image.fromarray(np.uint8(np.clip(pix,0,255))).save(p/f'cabin-{typ}{tag}.webp',quality=92,method=6)
