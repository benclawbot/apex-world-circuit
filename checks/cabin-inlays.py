"""Selective photograph overlays for sculpted trim; exclude independently modeled controls."""
from PIL import Image
import numpy as np
from pathlib import Path
d=Path(__file__).resolve().parents[1]/'dist'
for k in ['f1']:
 im=Image.open(d/f'car-photo-shell-v2-{k}.webp').convert('RGBA');arr=np.array(im);h,w=arr.shape[:2]
 y,x=np.mgrid[0:h,0:w];x=x/w;y=y/h
 sr=lambda a,b,t:np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
 if k=='lmp':
  mask=1-(sr(.15,.19,x)*(1-sr(.35,.39,x))*sr(.22,.50,y)) # separate dimensional controls on inboard panel
 elif k=='gt3':
  end=np.maximum(1-sr(.23,.29,x),sr(.67,.72,x))
  mask=1-end*sr(.28,.56,y) # preserve stitched top-rail; project modeled vents below
 else:mask=np.ones_like(x)
 if k=='lmp':mask*=sr(.60,.67,x)*(1-sr(.94,.995,x))*sr(.0,.21,y)*(1-sr(.61,.95,y))
 else:mask*=sr(0,.065,x)*(1-sr(.935,1,x))*sr(.0,.09,y)
 mask*=1-sr(.68,.97,y);arr[:,:,3]=(arr[:,:,3]*mask).astype('uint8');Image.fromarray(arr).save(d/f'cabin-inlay-{k}.webp',quality=96,method=6)
