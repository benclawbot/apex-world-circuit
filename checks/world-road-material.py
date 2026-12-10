"""Bake a periodic original crushed-aggregate height field into RG tangent normal + B roughness."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur
from PIL import Image
r=np.random.default_rng(935733);shape=(512,512)
def field(scale):
 a=blur(r.normal(size=shape),scale,mode='wrap');return (a-a.mean())/a.std()
coarse=field(2.35);fine=field(.6);chippings=np.maximum(coarse-.13,0.)**.73
pores=np.maximum(-fine-1.06,0.);height=.35*chippings+.105*fine-.135*pores
dx=(np.roll(height,-1,1)-np.roll(height,1,1))*.5
dy=(np.roll(height,-1,0)-np.roll(height,1,0))*.5
normal=np.dstack((-dx,-dy,np.full(shape,.50)));normal/=np.sqrt((normal**2).sum(axis=2))[:,:,None]
rough=np.clip(.83-.064*chippings+.051*pores+.041*field(14),.61,.98)
packed=np.uint8(np.round(np.clip(np.dstack((normal[:,:,0]*.5+.5,normal[:,:,1]*.5+.5,rough)),0,1)*255))
Image.fromarray(packed).save(Path(__file__).resolve().parents[1]/'dist'/'track-road-material.webp',quality=88,method=6)
