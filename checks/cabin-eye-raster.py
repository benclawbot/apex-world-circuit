"""Photographic-driver-eye material check, real perspective triangles and depth on Mesa GLES."""
from ctypes import *
from pathlib import Path
import sys,json
from PIL import Image
here=Path(__file__).resolve().parent
exec((here/'world-glsl.py').read_text().split('for vname,name')[0])
def call(fn,r,a,*v):return api(gl,fn,r,a)(*v)
def gen(name):
 x=U();call(name,None,[I,POINTER(U)],1,byref(x));return x.value
def bind(name,ty,i):call(name,None,[U,U],ty,i)
def tex(im):
 t=gen('glGenTextures');bind('glBindTexture',0xde1,t);im=im.convert('RGBA');w,h=im.size
 call('glTexImage2D',None,[U,I,I,I,I,I,U,U,P],0xde1,0,0x8058,w,h,0,0x1908,0x1401,c_char_p(im.tobytes()))
 for param,v in [(0x2800,0x2601),(0x2801,0x2703),(0x2802,0x2901),(0x2803,0x2901)]:call('glTexParameteri',None,[U,U,I],0xde1,param,v)
 call('glGenerateMipmap',None,[U],0xde1);return t
folder=Path(sys.argv[1]);W,H=1024,463
fbo=gen('glGenFramebuffers');bind('glBindFramebuffer',0x8d40,fbo);target=tex(Image.new('RGBA',(W,H)))
call('glFramebufferTexture2D',None,[U,U,U,U,I],0x8d40,0x8ce0,0xde1,target,0)
depth=gen('glGenRenderbuffers');bind('glBindRenderbuffer',0x8d41,depth);call('glRenderbufferStorage',None,[U,U,I,I],0x8d41,0x81a6,W,H);call('glFramebufferRenderbuffer',None,[U,U,U,U],0x8d40,0x8d00,0x8d41,depth)
assert call('glCheckFramebufferStatus',U,[U],0x8d40)==0x8cd5
v=compile(0x8b31,base+'layout(location=0) in vec4 clip; layout(location=1) in vec3 n; layout(location=2) in vec2 uv;out vec3 N;out vec2 t;void main(){gl_Position=clip;N=n;t=uv;}')
f=compile(0x8b30,base+'''in vec3 N;in vec2 t;uniform sampler2D im;uniform vec3 color;uniform vec2 rep;uniform float unlit;uniform float em;out vec4 frag;
void main(){vec4 a=texture(im,t*rep);if(a.a<.4)discard;vec3 n=normalize(N);float direct=max(0.,dot(n,normalize(vec3(-.62,.79,-.53))));float light=mix(.45+.38*(n.y*.5+.5)+.84*direct,1.,unlit);
vec3 rgb=pow(max(a.rgb,vec3(.001)),vec3(2.2))*(color*light+vec3(em*.45));frag=vec4(pow(rgb,vec3(1./2.2)),1.);}''')
prog=call('glCreateProgram',U,[])
for sh in [v,f]:call('glAttachShader',None,[U,U],prog,sh)
call('glLinkProgram',None,[U],prog);call('glUseProgram',None,[U],prog)
loc=lambda name:call('glGetUniformLocation',I,[U,S],prog,name.encode())
call('glViewport',None,[I,I,I,I],0,0,W,H);call('glEnable',None,[U],0xb71)
white=tex(Image.new('RGBA',(2,2),'white'));textures={}
for k in ['f1','lmp','gt3']:
 data=(folder/(k+'.bin')).read_bytes();buf=gen('glGenBuffers');bind('glBindBuffer',0x8892,buf);call('glBufferData',None,[U,c_ssize_t,P,U],0x8892,len(data),c_char_p(data),0x88e4)
 for i,dim,off in [(0,4,0),(1,3,16),(2,2,28)]:
  call('glEnableVertexAttribArray',None,[U],i);call('glVertexAttribPointer',None,[U,I,U,c_ubyte,I,P],i,dim,0x1406,0,36,P(off))
 call('glClearColor',None,[c_float]*4,.41,.51,.53,0);call('glClear',None,[U],0x4100)
 for m in json.loads((folder/(k+'.json')).read_text()):
  key=m['tex'];t=white
  if key:
   if key not in textures:textures[key]=tex(Image.open(folder/key).transpose(Image.Transpose.FLIP_TOP_BOTTOM))
   t=textures[key]
  bind('glBindTexture',0xde1,t)
  call('glUniform3f',None,[I,c_float,c_float,c_float],loc('color'),*m['color']);call('glUniform2f',None,[I,c_float,c_float],loc('rep'),*m['repeat'])
  call('glUniform1f',None,[I,c_float],loc('em'),m['em'] if key else 0);call('glUniform1f',None,[I,c_float],loc('unlit'),m['basic']);call('glDrawArrays',None,[U,I,I],4,m['start'],m['count'])
 pixels=create_string_buffer(W*H*4);call('glReadPixels',None,[I,I,I,I,U,U,P],0,0,W,H,0x1908,0x1401,pixels)
 im=Image.frombytes('RGBA',(W,H),pixels.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM);im.save(folder/(k+'.png'));print(k,'driver eye:',W,H)
