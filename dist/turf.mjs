// World-metres on both the trackside ribbon and underlying hillside. The artist's
// blade/thatch map uses normal derivative LOD with hardware anisotropic filtering.
export function dressTurf(mat,track){
 const dry=(track.id||track.spec?.id)==='austin'?'1.0':'0.27';
 mat.bumpMap=null;mat.roughness=.97;
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vTurfPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTurfPos = position;');
  shader.fragmentShader='varying vec3 vTurfPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   { vec2 wp=vTurfPos.xz;
   mat2 spin=mat2(.8,.6,-.6,.8);
   vec2 u=wp*.53;
   vec3 blade=texture2D(map,u).rgb;
   vec3 crosscut=texture2D(map,spin*u*.771+vec2(.23,.51)).rgb;
   // An independently rotated tile suppresses repeat silhouettes and grain direction.
   vec3 base=mix(blade,crosscut,.32);
   vec2 wide=spin*wp;
   float f1=sin(wide.x*.047+sin(wide.y*.066)*.83);
   float f2=sin(wide.y*.084+sin(wide.x*.035)*1.18);
   float swale=sin(dot(wp,vec2(.111,.078))+1.48*f1);
   float turfPatch=smoothstep(.06,1.65,f1*.76+f2*.66+swale*.43);
   float parched=turfPatch*(.32+.54*${dry});
   // Grey olive live turf mixes with warm khaki straw in drier catchments.
   base*=mix(vec3(.79,.99,.82),vec3(1.51,1.13,1.04),parched);
   float d=dot(wp,vec2(.834,.552))*.74+.20*swale;
   float mowing=sin(d)*(1.-smoothstep(.33,1.8,fwidth(d)));
   base*=1.+mowing*.047+(f1*.38+f2*.34+swale*.28)*.073;
   diffuseColor.rgb*=base; }
  `);
 };
 mat.customProgramCacheKey=()=>'apex-world-turf-v1-'+dry;
 return mat;
}
