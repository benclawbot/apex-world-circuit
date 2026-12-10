// Flatten the real cockpit/steering meshes through the game's actual driver-eye camera.
// Rasterization is performed by world-native GLES, not a fabricated UI screenshot.
const fs=require('fs'),path=require('path'),{pathToFileURL,fileURLToPath}=require('url');
const {createCanvas,Image}=require('@napi-rs/canvas'),out=process.argv[2]||'/tmp/apex-eye';fs.mkdirSync(out,{recursive:true});
const dist=path.resolve(__dirname,'../dist'),pending=[];
global.document={createElement(t){return createCanvas(1,1)},createElementNS(ns,k){const im=new Image(),listeners={},d=Object.getOwnPropertyDescriptor(Image.prototype,'src');
 im.addEventListener=(k,fn)=>listeners[k]=fn;im.removeEventListener=k=>delete listeners[k];Object.defineProperty(im,'src',{set(s){pending.push(new Promise(resolve=>{im.onload=()=>{listeners.load?.call(im);resolve()};im.onerror=()=>{listeners.error?.call(im);resolve()};d.set.call(im,path.join(dist,path.basename(fileURLToPath(s))));}));}});return im;}};global.Image=Image;
(async()=>{const T=await import(pathToFileURL(dist+'/vendor/three.module.min.js'));
 const source=process.argv[3],mod=source?path.join(out,'baseline.mjs'):path.join(dist,'car-cabin.mjs');
 if(source){let s=fs.readFileSync(source,'utf8').replace(/from '([^']+)'/g,(_,n)=>"from '"+pathToFileURL(path.resolve(dist,n)).href+"'");fs.writeFileSync(mod,s);}
 const {cabin}=await import(pathToFileURL(mod));const texIds=new Map();
 function texture(t){if(!t||!t.image)return null;if(texIds.has(t))return texIds.get(t);const im=t.image;if(!im.width||!im.height)return null;const name='tex'+texIds.size+'.png';let cv=createCanvas(im.width,im.height);cv.getContext('2d').drawImage(im,0,0);fs.writeFileSync(path.join(out,name),cv.toBuffer('image/png'));texIds.set(t,name);return name;}
 for(const [k,id] of ['f1','lmp','gt3'].entries()){const inst=cabin(k,{eye:[[0,.91,-.3],[-.23,.84,.15],[.31,1.01,-.07]][k],h:'#e64125'});await Promise.all(pending);inst.update({speed:54,gear:5,rpm:7900,steer:0});inst.group.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(73,2048/925,.038,4800);camera.position.copy(inst.eye);camera.lookAt(inst.eye.clone().add(new T.Vector3(0,-.45,30)));camera.updateMatrixWorld(true);
 const mats=[],meshes=[],chunks=[],pv=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);let offset=0;
 inst.group.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry.attributes.position)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv,M=pv.clone().multiply(o.matrixWorld),N=new T.Matrix3().getNormalMatrix(o.matrixWorld),m=o.material;if(Array.isArray(m))return;
 const mat={color:m.color.toArray(),tex:texture(m.map),repeat:m.map?.repeat.toArray()||[1,1],em:m.emissiveIntensity||0,basic:m.isMeshBasicMaterial?1:0};
 const a=new Float32Array(p.count*9);for(let i=0;i<p.count;i++){const j=i*9,h=new T.Vector4(p.getX(i),p.getY(i),p.getZ(i),1).applyMatrix4(M);a.set([h.x,h.y,h.z,h.w],j);const v=n?new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(N).normalize():new T.Vector3(0,1,0);a.set(v.toArray(),j+4);a[j+7]=u?u.getX(i):0;a[j+8]=u?u.getY(i):0;}
 meshes.push({start:offset,count:p.count,...mat});offset+=p.count;chunks.push(Buffer.from(a.buffer));});
 fs.writeFileSync(path.join(out,id+'.bin'),Buffer.concat(chunks));fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(meshes));console.log(id,meshes.length+' drawables',offset/3+' triangles');}
})().catch(e=>{console.error(e);process.exit(1)});
