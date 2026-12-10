"""Original, locally drawn PBR albedo facade plates. No external photography or fonts required."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
r=np.random.default_rng(5451);out=Path(__file__).resolve().parent.parent/'dist'
def plate(W,H,base):
 n=r.normal(size=(H,W)); low=gaussian_filter(n,8); low/=low.std()
 lines=gaussian_filter(r.normal(size=(H,W)),(17,1.3));lines/=lines.std()
 y,x=np.mgrid[:H,:W]; tone=n*2.4+low*1.2+lines*np.maximum(0,1-y/H)*1.5-3*(y/H)**8
 return Image.fromarray((np.array(base)[None,None]+tone[:,:,None]).clip(0,255).astype('uint8'))
def font(size):
 try:return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',size)
 except:return ImageFont.load_default(size=size)
def label(d,x,y,text,size,fill):d.text((x,y),text,font=font(size),fill=fill,stroke_width=0)
def panel(d,x0,y0,x1,y1,step):
 for y in range(y0,y1,step):d.line((x0,y,x1,y),fill=(115,119,119));d.line((x0,y+1,x1,y+1),fill=(193,194,186))
def glass(im,xx,yy,ww,hh,seed):
 d=ImageDraw.Draw(im); rr=np.random.default_rng(seed);d.rectangle((xx-3,yy-4,xx+ww+2,yy+hh+3),fill=(42,49,53))
 arr=np.zeros((hh,ww,3),dtype=float);y,x=np.mgrid[:hh,:ww];v=y/hh;u=x/ww
 t=np.clip(v*1.7,0,1); sky=np.array([143,174,185]); low=np.array([68,89,96]);arr[:]=sky*(1-t[:,:,None])+low*t[:,:,None]
 horizon=.55+.07*np.sin(u*18+seed)+.04*np.sin(u*73)+.02*np.cos(u*181)
 arr[v>horizon]*=.68
 band=np.maximum(0,1-np.abs(v-(.21+.67*u))/.11)
 arr+=band[:,:,None]*12+rr.normal(0,1.7,(hh,ww,1))
 for x0 in range(0,ww,38):
  arr[:,x0:x0+38]+=rr.uniform(-8,8)
 im.paste(Image.fromarray(arr.clip(0,255).astype('uint8')),(xx,yy))
 for x0 in range(xx+36,xx+ww,38):
  d.rectangle((x0,yy,x0+2,yy+hh),fill=(40,49,52));d.line((x0+3,yy,x0+3,yy+hh),fill=(167,173,168))
 d.line((xx,yy+hh*.7,xx+ww,yy+hh*.7),fill=(60,68,69),width=2)
def door(d,x,y,w,h):
 d.rectangle((x,y,x+w,y+h),fill=(59,69,73),outline=(36,43,47),width=4);d.rectangle((x+5,y+8,x+w-6,y+h*.48),fill=(84,106,113));d.rectangle((x+w-14,y+h*.57,x+w-5,y+h*.57+3),fill=(196,198,186))
def save(im,tag):im.save(out/('track-'+tag+'.webp'),quality=87,method=6)
im=plate(1024,512,(177,179,173));d=ImageDraw.Draw(im)
panel(d,0,0,1023,75,7)
d.rectangle((0,63,1024,78),fill=(52,65,69));d.line((0,78,1024,78),fill=(199,196,175),width=3)
for x in (5,515):glass(im,x,95,502,97,31+x)
for y,c in [(200,(87,92,89)),(204,(223,221,205)),(215,(117,117,106)),(225,(56,65,64)),(229,(48,54,53))]:d.line((0,y,1024,y),fill=c,width=5)
for i,x in enumerate((0,512)):
 # Recessed roll-up bay, side door and scuffed kickplate.
 d.rectangle((x+21,260,x+398,484),fill=(33,37,36));d.rectangle((x+29,272,x+390,480),fill=(91,99,98))
 for y in range(275,480,8):
  a=int(8*np.cos(y*.04));d.line((x+30,y,x+390,y),fill=(73+a,80+a,78+a),width=2);d.line((x+30,y+2,x+390,y+2),fill=(125+a,130+a,122+a))
 for j in range(5): d.rounded_rectangle((x+48+j*69,316,x+101+j*69,338),radius=4,fill=(44,57,59),outline=(151,152,142),width=2)
 door(d,x+418,306,68,174);d.rectangle((x+433,282,x+470,296),fill=(58,91,69));d.line((x+441,289,x+461,289),fill=(214,221,192),width=2)
 for xx in (x+13,x+405):d.rectangle((xx,247,xx+4,482),fill=(112,110,102))
 d.rectangle((x+31,239,x+250,245),fill=(184,141,87));label(d,x+276,231,'PIT LANE',12,(54,57,55))
d.rectangle((0,483,1024,511),fill=(107,105,96));d.line((0,485,1024,485),fill=(66,71,69),width=3);save(im,'pit-facade')
im=plate(512,480,(176,178,172));d=ImageDraw.Draw(im);panel(d,0,0,511,132,7)
d.rectangle((0,56,512,112),fill=(41,57,65));label(d,26,62,'RACE CONTROL',33,(231,230,213));d.rectangle((0,111,512,118),fill=(179,110,66))
glass(im,21,143,467,79,65);door(d,52,300,81,157)
for y in range(278,366,7):d.line((289,y,458,y),fill=(73,81,82),width=4)
for x in (13,258,493):
 d.line((x,235,x,479),fill=(126,131,123),width=2)
 for y in (254,425):d.ellipse((x+5,y,x+8,y+3),fill=(135,138,126))
d.rectangle((0,458,512,479), fill=(100,102,93));save(im,'pit-end')
im=plate(512,384,(141,147,148));d=ImageDraw.Draw(im)
for j in range(3):
 y=j*128
 d.rectangle((0,y,512,y+14),fill=(67,77,82));d.rectangle((0,y+15,512,y+20),fill=(196,195,182))
 for i in range(4):glass(im,5+i*128,y+28,117,75,130+i+j*3)
 panel(d,0,y+111,511,y+126,5)
save(im,'tower-facade')
# A three-metre roll-formed steel sheet: standing seams, bead ribs, zinc variation,
# lap-joint rivets and oxide runout. Tiles both axes without a broad colour jump.
im=plate(384,256,(142,149,147));d=ImageDraw.Draw(im)
for x in range(0,384,48):
 d.rectangle((x,0,x+2,256),fill=(91,100,100));d.line((x+3,0,x+3,256),fill=(190,192,181),width=2)
 for y in (45,168):d.ellipse((x+6,y,x+9,y+3),fill=(97,102,99))
for y in (0,127):d.line((0,y,384,y),fill=(130,134,129))
save(im,'stand-canopy')
