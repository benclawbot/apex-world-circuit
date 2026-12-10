"""Exercise the production road and sky fragment programs on real Mesa EGL/GLES.
No mock pixels: a 62-degree virtual camera views the sky dome and a 14m asphalt
straight. Pass an output dir to keep day/night frames. Not a hardware benchmark.
"""
from ctypes import *
from pathlib import Path
from PIL import Image,ImageStat
import numpy as np
import sys
here=Path(__file__).resolve().parent
# EGL context and compiler are shared with the geometry-stage compile test.
exec((here/'world-glsl.py').read_text().split('for vname,name')[0])
dist=here.parent/'dist'
def glcall(name,ret,arg,*v):return api(gl,name,ret,arg)(*v)
def gen(name):
 v=U();glcall(name,None,[I,POINTER(U)],1,byref(v));return v.value
def bind(name,typ,val):glcall(name,None,[U,U],typ,val)
def texImage(im,internal):
 w,h=im.size;data=im.tobytes()
 glcall('glTexImage2D',None,[U,I,I,I,I,I,U,U,P],0xde1,0,internal,w,h,0,0x1908,0x1401,c_char_p(data))
 for i,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x2901),(0x2803,0x812f)]:
  glcall('glTexParameteri',None,[U,U,I],0xde1,i,v)
def settex(key):
 b=gen('glGenTextures');bind('glBindTexture',0xde1,b)
 pic=Image.open(dist/f'track-{key}.webp').convert('RGBA')
 # App's imageLibrary circumferential feather for the horizon.
 if key.startswith('horizon'):
  ow,oh=pic.size;k=round(ow*.15);r=pic.crop((0,0,ow-k,oh))
  for i in range(k):
   col=Image.blend(pic.crop((i,0,i+1,oh)),pic.crop((ow-k+i,0,ow-k+i+1,oh)),1-i/(k-1))
   r.paste(col,(i,0))
  pic=r
 texImage(pic.transpose(Image.Transpose.FLIP_TOP_BOTTOM),0x8058 if key=='road-material' else 0x8c43)
 return b
W,H=760,440
fbo=gen('glGenFramebuffers');bind('glBindFramebuffer',0x8d40,fbo);target=gen('glGenTextures');bind('glBindTexture',0xde1,target)
texImage(Image.new('RGBA',(W,H)),0x8058)
glcall('glFramebufferTexture2D',None,[U,U,U,U,I],0x8d40,0x8ce0,0xde1,target,0)
assert glcall('glCheckFramebufferStatus',U,[U],0x8d40)==0x8cd5
glcall('glViewport',None,[I,I,I,I],0,0,W,H)
encode='vec3 srgb(vec3 p){return mix(12.92*p,1.055*pow(max(p,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),p));}'
def program(vertex,frag):
 ftxt=shaders[frag].replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','gl_FragColor.rgb=srgb(gl_FragColor.rgb);')
 v=compile(0x8b31,base+vertex);f=compile(0x8b30,base+fp+encode+ftxt);pid=glcall('glCreateProgram',U,[])
 for sh in [v,f]:glcall('glAttachShader',None,[U,U],pid,sh)
 glcall('glLinkProgram',None,[U],pid);res=I();glcall('glGetProgramiv',None,[U,U,POINTER(I)],pid,0x8b82,byref(res));assert res.value
 return pid
sky=program('out vec3 vDir;uniform float cs;uniform float sn;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);vec3 d=vec3(p.x*1.04,p.y*.60-.08,1.);vDir=vec3(d.x*cs+d.z*sn,d.y,d.z*cs-d.x*sn);}','skyFrag')
road=program("""out vec2 vt;out vec3 vp;out float vz;void main(){int idx[6]=int[6](0,1,2,2,1,3);int k=idx[gl_VertexID];float x=k%2==0?-7.:7.;float z=k<2?1.:600.;vp=vec3(x,0,z);vz=z;vt=vec2(x/14.+.50,z/18.);gl_Position=vec4(x/1.04,(-1.52+.08*z)/.60,0,z);}""",'roadFrag')
def uni(pid,name,v):
 loc=glcall('glGetUniformLocation',I,[U,S],pid,name.encode())
 if isinstance(v,tuple):glcall('glUniform3f',None,[I,c_float,c_float,c_float],loc,*v)
 elif isinstance(v,int):glcall('glUniform1i',None,[I,I],loc,v)
 else:glcall('glUniform1f',None,[I,c_float],loc,v)
def linear(rgb):
 return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in rgb)
roadTex=settex('pavement');grain=settex('road-material')
for mood,yaw,night in [('forest',.72,0.),('alpine',.26,0.),('night',1.1,1.)]:
 tx=settex('horizon-'+mood);glcall('glUseProgram',None,[U],sky);bind('glBindTexture',0xde1,tx)
 for n,v in [('vista',0),('photo',1.),('night',night),('high',linear((109,153,185) if not night else (14,32,56))),('rim',linear((213,225,225) if not night else (39,54,72))),('cs',float(np.cos(yaw))),('sn',float(np.sin(yaw)))]:uni(sky,n,v)
 glcall('glDrawArrays',None,[U,I,I],4,0,3)
 glcall('glUseProgram',None,[U],road);bind('glBindTexture',0xde1,roadTex)
 glcall('glActiveTexture',None,[U],0x84c1);bind('glBindTexture',0xde1,grain);glcall('glActiveTexture',None,[U],0x84c0)
 for n,v in [('pavement',0),('roadGrain',1),('darkness',night),('cameraPosition',(0.,1.52,0.)),('haze',linear((213,225,225) if not night else (39,54,72)))]:uni(road,n,v)
 glcall('glDrawArrays',None,[U,I,I],4,0,6)
 pixels=create_string_buffer(W*H*4);glcall('glReadPixels',None,[I,I,I,I,U,U,P],0,0,W,H,0x1908,0x1401,pixels)
 im=Image.frombytes('RGBA',(W,H),pixels.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
 assert max(ImageStat.Stat(im).stddev)>10 and max(ImageStat.Stat(im.crop((200,50,550,175))).stddev)>4,mood
 if len(sys.argv)>1:
  folder=Path(sys.argv[1]);folder.mkdir(parents=True,exist_ok=True);im.save(folder/f'lighting-{mood}.jpg',quality=91)
 print(mood,': sky + road program rasterized at',W,'x',H)
