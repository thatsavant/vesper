import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const PI=Math.PI,tau=PI*2
let rand=55124
const rng=()=>((rand=Math.imul(rand,16807)>>>0)/4294967296)
export function art(w,h,draw,space=true){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);if(space)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const grit=art(512,512,(c,w,h)=>{
 let a=c.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=(x+y*w)*4,t=rng()*80+117
  a.data.set([t,t,t,255],i)
 }
 c.putImageData(a,0,0)
 for(let i=0;i<3800;i++){
 let x=rng()*w,y=rng()*h,l=rng()**5*135,a=rng()*6
 c.strokeStyle=rng()<.5?'#19131072':'#efeded46';c.lineWidth=.2+.85*rng();c.beginPath();c.moveTo(x,y)
 c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));c.stroke()
 }
},false)
grit.wrapS=grit.wrapT=T.RepeatWrapping
function metal(hex,m,r,wear=1){
 let mat=new T.MeshStandardMaterial({color:hex,metalness:m,roughness:r})
 mat.onBeforeCompile=s=>{
  s.uniforms.stipple={value:grit};s.uniforms.worn={value:wear}
  s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;')
  s.fragmentShader='varying vec3 localP;uniform sampler2D stipple;uniform float worn;\n'+s.fragmentShader
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 st=vec2(localP.x+.56*localP.z,localP.y-.71*localP.z);
    float grit=(texture2D(stipple, st*1.14).r-.62)*worn;
    float old=(texture2D(stipple, st*.17).r-.62)*worn;
    roughnessFactor=clamp(roughnessFactor+grit*.32+old*.25,.065,.88);
    diffuseColor.rgb*=1.+grit*.46+old*.37;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3(grit,old,grit*old)*.121);`)
   .replace('#include <opaque_fragment>',`\n#if NUM_DIR_LIGHT_SHADOWS > 0 && defined(USE_SHADOWMAP)\nDirectionalLightShadow s=directionalLightShadows[0];\nfloat penumbra=getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,s.shadowBias,s.shadowRadius,vDirectionalShadowCoord[0]);\noutgoingLight*=mix(vec3(.285,.235,.37),vec3(1.),penumbra);\n#endif\n#include <opaque_fragment>`)
 }
 return mat
}
export const gold=metal(0xd69a54,.94,.23),light=metal(0xffd58b,.95,.169,.65),bronze=metal(0x79462d,.89,.317,1.2),dark=metal(0x311a1d,.81,.35,1.45),purple=metal(0x370e56,.67,.21),blue=metal(0x161021,.69,.30),shadow=metal(0x100814,.52,.45),copper=metal(0xc87951,.9,.27),silver=metal(0xf3d6ab,.82,.205)
export const matSet={gold,light,bronze,dark,purple}
export function lit(c,k=1){return new T.MeshStandardMaterial({color:0x10061e,emissive:c,emissiveIntensity:k,metalness:.51,roughness:.19})}
export const neon=lit(0xb41aff,2.25),fire=lit(0xff9239,2.5),ice=lit(0x59ffee,2.2)
export function group(p,x=0,y=0,z=0,dyn=false){let a=new T.Group();p.add(a);a.position.set(x,y,z);a.userData.dyn=dyn;return a}
let cache=new Map()
function geom(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key)}
export function part(p,g,m,x=0,y=0,z=0){let a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a}
export function box(p,m,x,y,z,w,h,d,r=.012){
 r=Math.min(r,w/2,h/2,d/2)
 return part(p,geom('b'+[w,h,d,r],()=> r>0?new RoundedBoxGeometry(w,h,d,r>.065?3:1,r):new T.BoxGeometry(w,h,d)),m,x,y,z)
}
export function bead(p,m,x,y,z,r,h=r,d=r,seg=r>.1?24:10){
 const s=part(p,geom('s'+seg,()=>new T.SphereGeometry(1,seg,Math.ceil(seg*.6))),m,x,y,z)
 s.scale.set(r,h,d);return s
}
export function disk(p,m,x,y,z,r,h=.028,seg=r>.36?80:r>.09?44:16){
 const a=part(p,geom('c'+seg,()=>new T.CylinderGeometry(1,1,1,seg).rotateX(PI/2)),m,x,y,z)
 a.scale.set(r,r,h);return a
}
export function ring(p,m,x,y,z,r,d=.016,n=r>.6?96:r>.14?56:22,sec=d>.03?10:6){
 return part(p,geom('t'+[r,d,n,sec],()=>new T.TorusGeometry(r,d,sec,n)),m,x,y,z)
}
export function lathe(p,m,x,y,z,pairs,n=48){
 return part(p,geom('l'+[pairs,n],()=>new T.LatheGeometry(Array.from({length:pairs.length/2},(_,i)=>new T.Vector2(pairs[2*i],pairs[2*i+1])),n)),m,x,y,z)
}
export function wire(p,m,pts,r=.014,n=22,seg=6){
 let v=pts.map(a=>new T.Vector3(...a))
 return part(p,new T.TubeGeometry(new T.CatmullRomCurve3(v),n,r,seg,false),m)
}
export function shape(p,m,points,z,d,b=.006){
 let s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath()
 return part(p,new T.ExtrudeGeometry(s,{depth:d,bevelSegments:1,bevelSize:b,bevelThickness:b,bevelEnabled:b>0}),m,0,0,z)
}
export function screw(p,x,y,z,r=.046){
 disk(p,dark,x,y,z,r*1.3,r*.45)
 bead(p,gold,x,y,z+.008,r,r,r*.55,12)
 box(p,dark,x,y,z+.008+r*.52,r*1.45,r*.22,.004,0).rotation.z=rng()*PI
}
export function repeat(n,fn,start=0){for(let i=0;i<n;i++){let a=start+tau*i/n;fn(Math.sin(a),Math.cos(a),a,i)}}
export function clockFace(p,m,z,r,hole=0){
 const g=geom('face'+[r,hole],()=>new T.RingGeometry(hole,r,128))
 return part(p,g,m,0,0,z)
}
export function cog(p,x,y,z,r,n=24,m=gold,spokes=6,moves=false){
 const a=group(p,x,y,z,moves)
 const g=geom('gear'+[r,n],()=>{
   let s=new T.Shape(),v=r*.91
   for(let i=0;i<n;i++)for(const [j,rad] of [[0,v],[.18,v],[.25,r],[.60,r],[.68,v]]){
    let u=(i+j)*tau/n;s[i||j?'lineTo':'moveTo'](Math.cos(u)*rad,Math.sin(u)*rad)
   }
   s.closePath();let hole=new T.Path();hole.absarc(0,0,r*.73,0,tau,true);s.holes.push(hole)
   return new T.ExtrudeGeometry(s,{depth:.025,bevelSegments:1,bevelThickness:.004,bevelSize:Math.min(.005,r/n*.23),curveSegments:32})
 })
 part(a,g,m)
 ring(a,light,0,0,.025,r*.787,r*.017)
 ring(a,bronze,0,0,.025,r*.878,r*.01)
 repeat(spokes,(s,c,theta)=>{box(a,m,r*.465*s,r*.465*c,.012,r*.115,r*.66,.03,.006).rotation.z=-theta})
 disk(a,m,0,0,.01,r*.259,.04);ring(a,light,0,0,.034,r*.202,r*.023)
 disk(a,shadow,0,0,.036,r*.134,.02)
 return a
}
export function flower(p,x,y,z,r,m=gold,n=8){
 let a=group(p,x,y,z)
 repeat(n,(s,c,t)=>{bead(a,m,r*.55*s,r*.55*c,0,r*.185,r*.492,r*.147,10).rotation.z=-t})
 bead(a,light,0,0,.015,r*.27,r*.27,r*.24)
 return a
}
export function curl(p,x,y,z,scale,angle=0,m=gold){
 const a=group(p,x,y,z);a.rotation.z=angle;a.scale.setScalar(scale)
 const pts=[[0,0,0],[.18,.12,.022],[.29,.425,0],[.55,.65,.02],[.85,.565,.03],[.95,.32,0],[.81,.134,.021],[.598,.172,.014],[.565,.342,.023],[.693,.405,.023],[.74,.32,.034]]
 wire(a,bronze,pts,.056,32)
 wire(a,m,pts.map(([x,y,z])=>[x,y,z+.03]),.038,32)
 bead(a,light,.74,.32,.05,.073)
 bead(a,m,.268,.344,.039,.078,.19,.046).rotation.z=-.49
 bead(a,m,.155,.28,.039,.052,.15,.036).rotation.z=.39
 return a
}
// Raised glass cabochon with a luminous star cut and an interior radial caustic.
export function gem(p,x,y,z,r,color=0xad0aff,power=1,stretch=1){
 const mat=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)},power:{value:power}},
 vertexShader:`varying vec3 n,pos;varying vec2 q;
 void main(){q=position.xy;n=normalize(normalMatrix*normal);vec4 eye=modelViewMatrix*vec4(position,1.);pos=-eye.xyz;gl_Position=projectionMatrix*eye;}`,
 fragmentShader:`varying vec3 n,pos;varying vec2 q;uniform vec3 tint;uniform float power;
 void main(){vec3 normal=normalize(n);vec3 V=normalize(pos);vec3 refl=reflect(-V,normal);
 float facing=abs(dot(normal,V));
 float r=length(q);float a=atan(q.y,q.x);
 float cuts=abs(fract(a*1.90986+.5)-.5);
 float rad=r+.045*cuts;
 float line=1.-smoothstep(.0,.03,abs(rad-.78));
 float facet=pow(max(0.,cos(12.*a+r*7.)),8.);
 float heart=exp(-7.*dot(q+.19*V.xy,q+.19*V.xy));
 float caustic=pow(max(0.,dot(normal,normalize(vec3(.36,-.72,.6)))),7.);
 vec3 light=tint*(.06+.6*pow(r,4.)+.77*line+facet*.48+.3*sin(r*21.+a*3.)*r*r+heart*1.9+caustic*1.85);
 vec3 c=light*(.037+power)+(.06+power)*pow(1.-facing,3.)*vec3(.9,.64,1.4);
 c+=vec3(1.,.79,.5)*4.*pow(max(0.,dot(refl,normalize(vec3(-.53,.74,.33)))),33.);
 c+=vec3(.97,.51,1.44)*1.75*pow(max(0.,dot(refl,normalize(vec3(.8,.2,.33)))),66.);
 c+=power*vec3(.8,.5,1.)*(pow(heart,4.)*.57+caustic*caustic*.74);
 gl_FragColor=vec4(c,1.);}`})
 let root=group(p,x,y,z);root.scale.y=stretch
 disk(root,dark,0,0,-.02,r*1.23,.05)
 ring(root,gold,0,0,0,r*1.09,r*.135)
 ring(root,light,0,0,.015,r*.985,r*.035)
 let j=bead(root,mat,0,0,.008,r,r,r*.58,32)
 j.userData.dyn=true
 return {root,mat,set(v){mat.uniforms.power.value=v}}
}
// Merge fixed ornaments in each moving assembly.
export function batch(root){
 const inv=root.matrixWorld.clone().invert(),groups=new Map(),trash=[]
 function collect(a){
  for(let m of a.children){
   if(m.userData.dyn){if(!m.isMesh)batch(m);continue}
   if(!m.isMesh){collect(m);continue}
   const list=groups.get(m.material)||[];list.push(m);groups.set(m.material,list)
  }
 }
 collect(root)
 for(let [mat,items] of groups){
  if(items.length<=1)continue
  let gs=[]
  for(let m of items){
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    const tr=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)
    g.applyMatrix4(tr)
    if(tr.determinant()<0)for(let a of Object.values(g.attributes)){
      let ar=a.array,d=a.itemSize
      for(let k=0;k<ar.length;k+=d*3)for(let j=0;j<d;j++){const tmp=ar[k+j];ar[k+j]=ar[k+j+d];ar[k+j+d]=tmp}
    }
    gs.push(g)
    trash.push(m)
  }
  const g=mergeGeometries(gs,false)
  if(g)part(root,g,mat)
 }
 for(let m of trash)m.removeFromParent()
}
