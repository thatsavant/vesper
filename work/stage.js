import * as T from 'three'
const pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
function studio(){
 const w=768,h=w/2,data=new Float32Array(w*h*4)
 // soft boxes and the deep purple window reflected in the metal
 const panels=[
 [-.85,.84,.42,.196, 15,12.6,9.6],[-1.82,.23,.11,.46, 7,4.4,2.4],
 [-2.25,.75,.67,.23, 8,4.9,2.1],[.33,1.14,1.1,.085, 13,10,8],
 [1.02,.49,.18,.61,2.6,1.35,5.4],[2.03,.12,.29,.87, 4.6,.7,11],[.65,-.47,.48,.13,1.7,.15,4.7],
 [2.68,.69,.53,.17, 5.7,3,4.6],[.025,-.43,.54,.06,1.2,.61,.45],
 [-1.01,-.18,.045,.46, 4,2.5,1.45],[-.48,.4,.11,.33,.49,.36,.25],[.58,-.18,.03,.46,2,1.1,.8]]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=pi-(i/w)*2*pi,b=(j/h-.5)*pi,k=(j*w+i)*4
   let sky=.022+.012*Math.cos(b*3.5)+.012*Math.sin(b*7)
   data[k]=sky+.016;data[k+1]=sky*.68+.009;data[k+2]=sky*.9+.025;data[k+3]=1
   for(const [x,y,s,t,r,g,l] of panels){
    const u=Math.min(Math.abs(a-x),2*pi-Math.abs(a-x))/s,v=Math.abs(b-y)/t
    if(u>2||v>2)continue
    const f=1/(1+u**12+v**12)
    data[k]+=f*r;data[k+1]+=f*g;data[k+2]+=f*l
   }
 }
 let tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;return tex
}
function addFloor(scene){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{power:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 p;uniform float power;
 void main(){
 vec2 s=abs(p);
 float r=length(max(s-vec2(2.01,1.51),0.));
 float feet=length(s-vec2(2.13,1.63));
 float shadow=max(1.16*exp(-r*r*2.42),1.37*exp(-feet*feet*10.));
 float side=min(length(vec2((s.x-2.13)*1.4,p.y)),length(vec2(p.x,(s.y-1.63)*1.45)));
 float glow=exp(-side*side*.85);
 float airy=exp(-side*side*.36);
 vec3 light=vec3(.34,.001,.92)*(glow*.91+airy*.11)*(1.+power*.9);
 light+=vec3(.184,.056,.013)*exp(-feet*feet*3.);
 shadow=min(1.,shadow);float a=max(shadow,.73*airy);
 gl_FragColor=vec4(light*(1.-shadow*.96)+.0009,a);
 }`})
 let floor=new T.Mesh(new T.PlaneGeometry(18,18),m);floor.rotation.x=-pi/2;floor.renderOrder=-10;scene.add(floor);return floor
}
function dust(scene){
 let g=new T.BufferGeometry(),pos=[],sizes=[],n=310
 for(let i=0;i<n;i++){pos.push(Math.random()*13-6.5,Math.random()*7,Math.random()*7-3.1);sizes.push(Math.random())}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
 let m=new T.ShaderMaterial({uniforms:{time:{value:0},scale:{value:1}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 vertexShader:`uniform float time,scale;attribute float size;varying float a;void main(){
 vec3 p=position;p.y=mod(p.y+time*(.02+.054*size),7.);p.x+=.13*sin(time*.35+size*50.);
 vec4 pos=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*pos;
 gl_PointSize=clamp((.9+5.8*size*size)*scale*10./-pos.z,1.,12.);
 a=smoothstep(0.,1.,p.y)*(.16+.8*pow(.5+.5*sin(size*230.+time*(.5+size)),4.))*(.4+.6*size);}`,
 fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.59,.19,a*(.8*exp(-7.*d*d)+.12*exp(-3.*d*d)));}`})
 const pts=new T.Points(g,m);pts.renderOrder=9;scene.add(pts);return m.uniforms
}
const finalFS=`
varying vec2 v;
uniform sampler2D src,dep,soft,wide;
uniform vec2 px;
uniform float near,far,unit,time,fade;
float lum(vec3 c){return dot(c,vec3(.25,.6,.15));}
float zAt(vec2 u){return near*far/(far-texture2D(dep,u).r*(far-near));}
float noise(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
vec3 film(vec3 c){return clamp((c*(2.15*c+.09))/(c*(2.01*c+.77)+.24),0.,1.);}
void main(){
 vec3 c=texture2D(src,v).rgb;
 float z=zAt(v);
 float seed=noise(gl_FragCoord.xy);
 if(z<far*.96){
  // depth comparisons in camera units, including opposed samples to reject slopes
  float occ=0.;float rad=unit/z;
  float ang=seed*3.14;
  vec2 dir=vec2(cos(ang),sin(ang));
  for(int i=0;i<10;i++){
   float l=(float(i)+.44+seed*.48)*.010;
   vec2 stepUV=dir*px*max(l*rad,1.1);
   vec2 d=z-vec2(zAt(v+stepUV),zAt(v-stepUV));
   vec2 n=smoothstep(vec2(.05),vec2(.99),d/l)*(1.-smoothstep(vec2(.062),vec2(.36),d));
   occ+=max(0.,n.x+n.y-.75*smoothstep(.0,.8,(-min(d.x,d.y))/l));
   dir=mat2(-.737,-.676,.676,-.737)*dir;
  }
  c*=max(.19,1.-occ*.153);
 }
 vec3 glow=texture2D(soft,v).rgb*.069+texture2D(wide,v).rgb*.054;
 c+=glow;
 c=film(max(vec3(0.),c*.79));
 c=mix(vec3(lum(c)),c,1.024);
 c*=1.-.42*smoothstep(.295,.73,length(v-.5));
 c=pow(max(vec3(.0),c),vec3(.4545));
 c+=vec3(.012,.006,.02)+(seed-.5)*.024;
 gl_FragColor=vec4(c*fade,1.);
}`
export function stage(canvas,bg){
 const r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 r.autoClear=true
 const camera=new T.PerspectiveCamera(28,1,.25,46)
 const scene=new T.Scene(),texture=new T.Texture(bg)
 texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;scene.background=texture
 let gen=new T.PMREMGenerator(r),env=studio(),envRT=gen.fromEquirectangular(env);scene.environment=envRT.texture;scene.environmentIntensity=.63;env.dispose();gen.dispose()
 const floor=addFloor(scene),glints=dust(scene)
 function lamp(color,i,x,y,z){let l=new T.DirectionalLight(color,i);l.position.set(x,y,z);scene.add(l);return l}
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 const key=lamp(0xffebca,2.78,-5,8,5)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{top:4.6,bottom:-3.3,left:-3.95,right:3.95,near:.1,far:21})
 key.shadow.radius=3.25;key.shadow.bias=-.00023;key.shadow.normalBias=.008
 lamp(0xffac50,2.4,-4,3,-5);lamp(0x9c52ff,4.0,5,1.3,-.85)
 scene.add(new T.HemisphereLight(0xffe6dd,0xcca2ff,.19))
 const hdr=r.extensions.has('EXT_color_buffer_float'), opts={type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false}
 const rt=new T.WebGLRenderTarget(1,1,{...opts,depthBuffer:true,samples:Math.min(4,r.capabilities.maxSamples),depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const targets=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,opts))
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false;screen.add(quad)
 const pass=(fs,values)=>new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}])),vertexShader:vert,fragmentShader:fs,depthTest:false,depthWrite:false})
 const blur=pass(`varying vec2 v;uniform sampler2D src;uniform vec2 d;uniform float threshold;void main(){
 vec3 a=texture2D(src,v).rgb*.227027;
 a+=.316216*(texture2D(src,v+d*1.3846).rgb+texture2D(src,v-d*1.3846).rgb);
 a+=.07027*(texture2D(src,v+d*3.2308).rgb+texture2D(src,v-d*3.2308).rgb);
 a=clamp(a,0.,7.);
 a*=mix(1.,smoothstep(1.42,3.05,max(a.x,max(a.y,a.z))),threshold);
 gl_FragColor=vec4(a,1.);}`,{src:null,d:new T.Vector2(),threshold:0})
 let comp=pass(finalFS,{src:rt.texture,dep:rt.depthTexture,soft:targets[2].texture,wide:targets[4].texture,px:new T.Vector2(),near:camera.near,far:camera.far,unit:1,time:0,fade:1})
 function resize(factor=1){
  let w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2,Math.sqrt(3440000/(w*h)))*factor
  const a=w/h,b=bg.naturalWidth/bg.naturalHeight
  camera.aspect=a;camera.updateProjectionMatrix()
  texture.repeat.set(Math.min(1,Math.max(.826,a/b)),Math.min(1,b/a))
  texture.offset.set((1-texture.repeat.x)/2,(1-texture.repeat.y)/2)
  w=Math.round(w*dpr);h=Math.round(h*dpr);r.setSize(w,h,false)
  rt.setSize(w,h);targets.forEach((s,i)=>s.setSize(Math.ceil(w/(i<3?4:12)),Math.ceil(h/(i<3?4:12))))
  comp.uniforms.px.value.set(1/w,1/h);glints.scale.value=h/920
 }
 resize()
 function blit(m,target){quad.material=m;r.setRenderTarget(target);r.render(screen,eye)}
 function draw(t,yaw,open=0){
  key.intensity=2.78+.085*Math.sin(13*t+Math.sin(t*5))+.15*Math.sin(3.8*t);glints.time.value=t;floor.rotation.order='YXZ';floor.rotation.y=yaw;floor.material.uniforms.power.value=open
  r.setRenderTarget(rt);r.render(scene,camera)
  for(let i=0;i<5;i++){
   const src=i?targets[i-1]:rt
   blur.uniforms.src.value=src.texture;blur.uniforms.threshold.value=i?0:1
   const a=i<3?1.12:1.35
   blur.uniforms.d.value.set(i===0?.9/rt.width:(i%2?a/targets[i].width:0),i===0?.9/rt.height:(i%2?0:a/targets[i].height))
   blit(blur,targets[i])
  }
  comp.uniforms.unit.value=rt.height*.5*camera.projectionMatrix.elements[5]
  blit(comp,null)
 }
 return {scene,camera,draw,resize,r}
}
