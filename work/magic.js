// All glints, streaks, comet wakes and shock waves share one instanced quad.
// Values are linear HDR. The stage performs its own bloom and tone mapping.
export function makeMagic(T,root,faces){
  const capacity=1280, g=new T.InstancedBufferGeometry(), v3=()=>new T.Vector3()
  const viewport=new T.Vector4()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(capacity*13),13).setUsage(T.DynamicDrawUsage)
  for(const [key,n,start] of [['origin',3,0],['delta',3,3],['tint',3,6],['params',4,9]])
    g.setAttribute(key,new T.InterleavedBufferAttribute(stream,n,start))
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{height:{value:900}},
    vertexShader:`
      uniform float height;
      attribute vec3 origin,delta,tint;
      attribute vec4 params;
      varying vec2 p;
      varying vec3 color;
      varying float kind,tail,angle;
      void main(){
        kind=params.x;angle=params.w;color=tint*params.z;
        vec4 v=modelViewMatrix*vec4(origin,1.);
        vec3 direction=mat3(modelViewMatrix)*delta;
        float scale=params.y;
        float pixel=-2.*v.z/(projectionMatrix[1][1]*height);
        tail=0.;
        p=position.xy;
        if(kind<.5){
          // A hot point at the head, fading along its projected velocity.
          scale=max(scale,3.85*pixel);
          float len=length(direction.xy);
          vec2 dx=len>.00001?direction.xy/len:vec2(1.,0.);
          tail=len/scale;
          p.x-=(1.-p.x)*.5*tail;
          v.xy+=(dx*p.x+vec2(-dx.y,dx.x)*p.y)*scale;
          v.z-=direction.z*clamp(-p.x/(tail+.0001),0.,1.);
        }else if(kind<2.5){
          float ca=cos(angle),sa=sin(angle);
          if(kind<1.5)scale=max(scale,6.5*pixel);
          v.xy+=mat2(ca,sa,-sa,ca)*p*scale;
        }else if(kind<3.5){
          vec3 u=normalize(cross(abs(direction.y)>.98?vec3(0.,0.,1.):vec3(0.,1.,0.),direction));
          v.xyz+=scale*(p.x*u+p.y*cross(direction,u));
        }else v.xy+=p*scale;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec3 color;
      varying float kind,tail,angle;
      void main(){
        float core=0.,a=0.;
        float r=length(p);
        if(kind<.5){
          float f=clamp(-p.x/(tail+.0001),0.,1.);
          vec2 q=vec2(p.x+tail*f,p.y);
          float d=dot(q,q);
          float power=mix(1.,1.-f*.84,smoothstep(0.,.75,tail));
          float h=power*power;
          core=exp(-48.*d/max(.2,power))*h;
          a=core*3.+(.55*exp(-13.*d)+.079*exp(-4.5*d))*power;
        }else if(kind<2.5){
          float d=dot(p,p);
          float crosslight=exp(-82.*min(abs(p.x),abs(p.y)))*exp(-4.3*r);
          float rays=exp(-135.*abs(abs(p.x)-abs(p.y)))*exp(-8.*r);
          core=exp(-295.*d);
          a=core*5.+crosslight*2.7+rays*.95+exp(-25.*d)*.33+exp(-5.*d)*.067;
          if(kind>1.5){
            core=exp(-370.*d);
            a=core*4.+exp(-135.*abs(p.y)-3.25*r)*1.3+
              crosslight*.44+exp(-48.*d)*.6+exp(-6.2*d)*.37;
          }
          a*=1.-smoothstep(.78,1.,r);
        }else if(kind<3.5){
          float d=r-.87;
          float arc=pow(.5+.5*cos(4.*atan(p.y,p.x)+angle),4.);
          float w=max(.0037,.57*fwidth(r));
          float rim=exp(-d*d/(w*w));
          a=(.24+arc*.76)*(rim*1.42+.19*exp(-46.*abs(d))+.28*exp(-280.*abs(d+.044)));
        }else{
          a=exp(-5.9*r*r)*(1.-smoothstep(.78,1.,r));
        }
        gl_FragColor=vec4(color*a+.36*core*max(color.r,max(color.g,color.b)),1.);
      }`
  })
  shader.forceSinglePass=true
  const mesh=new T.Mesh(g,shader)
  mesh.frustumCulled=false;mesh.renderOrder=11;mesh.visible=false;mesh.userData.dyn=true
  mesh.onBeforeRender=renderer=>{shader.uniforms.height.value=renderer.getCurrentViewport(viewport).w}
  root.add(mesh)
  const {sin,cos,exp,PI}=Math,TAU=2*PI,rand=Math.random
  const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x))
  const gold=new T.Color(0xffa94a),sun=new T.Color(0xffdf8e),purple=new T.Color(0xc67bff),pink=new T.Color(0xff63c4)
  let count=0
  function glow(x,y,z,kind,color,radius,gain,a=0,dx=0,dy=0,dz=0){
    if(count>=capacity||gain<.003||radius<.0001)return
    const offset=count++*13,s=stream.array
    s[offset]=x;s[offset+1]=y;s[offset+2]=z
    s[offset+3]=dx;s[offset+4]=dy;s[offset+5]=dz
    s[offset+6]=color.r;s[offset+7]=color.g;s[offset+8]=color.b
    s[offset+9]=kind;s[offset+10]=radius;s[offset+11]=gain;s[offset+12]=a
  }
  const bursts=[],basis=new T.Matrix4()
  function pulse(faceIndex,x,y,z,color=0xffb254,strength=1){
    if(!faces[faceIndex]||strength<=0)return
    const face=faces[faceIndex]
    face.updateWorldMatrix(true,false)
    basis.copy(root.matrixWorld).invert().multiply(face.matrixWorld)
    const origin=new T.Vector3(x,y,z+.055).applyMatrix4(basis)
    const normal=new T.Vector3(0,0,1).transformDirection(basis)
    const hue=new T.Color(color),bits=[]
    const small=strength<.55,large=strength>1.65
    const n=small?3:large?68:21,scale=small?.53:large?1.82:1
    const fall=small?1.1:large?4.25:3.4
    for(let i=0;i<n;i++){
      const angle=TAU*(i+rand())/n
      const speed=(.46+rand()**1.35*1.53)*scale
      const dir=new T.Vector3(cos(angle),sin(angle),.19+rand()*.91).transformDirection(basis)
      dir.multiplyScalar(speed)
      dir.y+=scale*(.15+rand()*.62)
      dir.z+=normal.z*.12
      bits.push({dir,delay:rand()*(large?.24:.037),life:(.29+rand()*.42)*(small?.52:large?1.78:1),
        radius:(.021+rand()*.032)*(large?1.21:small?.65:1.19),tint:i%5<2?hue:i%5===2?sun:i%5===3?gold:purple,
        phase:rand()*TAU,shimmer:i%6===0})
    }
    bursts.push({origin,normal,hue,small,large,fall,scale,bits,t:0})
    if(bursts.length>19)bursts.shift()
  }
  function impact(b){
    const {origin:{x,y,z},normal,hue,small,large,fall,scale,bits,t}=b
    const flash=t/(large?.76:small?.28:.49)
    if(flash<1){
      const f=(1-flash)**2.1,bright=small?.44:large?2.6:1.38
      glow(x,y,z,2,hue,scale*(.41+.24*flash),f*bright,.075-.09*flash)
      glow(x,y,z,1,sun,scale*(.24+.21*flash),f*bright*.87,.52+.45*flash)
    }
    if(!small){
      for(let i=0;i<(large?2:1);i++){
        const u=(t-i*.145)/(large?.85:.49)
        if(u<0||u>1)continue
        const r=(large?1.58:.53)*(.17+.83*(1-(1-u)**2))
        glow(x,y,z,3,i?purple:hue,r,(large?1.26:.85)*(1-u)**1.7,4.7*u+i*1.57,normal.x,normal.y,normal.z)
      }
    }
    for(const bit of bits){
      const u=t-bit.delay,f=u/bit.life
      if(f<=0||f>1)continue
      const {dir,radius,tint,phase}=bit
      const drag=exp(-1.35*u),d=(1-drag)/1.35,h=fall*u*u*.5
      const px=x+dir.x*d,py=y+dir.y*d-h,pz=z+dir.z*d
      const gain=(small?.55:large?1.81:1.72)*(1-smooth((f-.54)/.46))*(.75+.25*sin(22*u+phase))
      const w=Math.min(u,.018+.02*f)
      glow(px,py,pz,0,tint,radius*(1-.3*f),gain,0,w*dir.x*drag,w*(dir.y*drag-fall*u),w*dir.z*drag)
      if(bit.shimmer)glow(px,py,pz,1,tint,radius*2.6,gain*.69,phase+u*2.1)
    }
  }
  // Three brief helices rise ahead of the moth. Each tail is sampled at
  // earlier points on the same curve, independent of the display frame rate.
  const a=v3(),b=v3()
  function helix(p,t,i){
    const travel=smooth(t/1.78),drift=smooth((t-1.58)/2.7)
    const theta=i*TAU/3+t*4.72-1.02*drift+.21*sin(t*4+i)
    const r=.32+1.31*travel+.34*drift+.092*cos(4*t+i)
    const tilt=.28*sin(theta+1.7*i)
    return p.set(r*cos(theta),1.78+2.62*travel+tilt+.39*sin(t*3.45+i*2.42)+drift*(i-1)*.92,.38+r*.68*sin(theta))
  }
  const fireflies=[]
  let age=-1
  function release(on=true){
    age=on?0:-1
    fireflies.length=0
    if(!on){bursts.length=0;mesh.visible=false;return}
    for(let i=0;i<324;i++){
      const permanent=i<92
      const color=i%9<5?gold:i%9<7?sun:i%9===7?purple:pink
      fireflies.push({permanent,color,theta:rand()*TAU,spin:permanent?.34+rand()*.64:1.2+rand()*2.34,
        radius:permanent?1.04+rand()*1.64:.83+rand()*1.46,phase:rand()*TAU,rate:2.7+rand()*3.8,
        offset:permanent?rand()*2.86-1.43:rand()*1.94-.97,
        size:.026+rand()**2*.049,start:rand()*(permanent?2.74:1.47),
        span:permanent?1:2.19+rand()*2.59,star:i%4===0})
    }
  }
  function glitter(t){
    const ember=smooth(t/2.63)*(.74+.26*cos(2.8*t))
    glow(0,2.51,.77,4,purple,1.64,.41*ember)
    glow(0,2.66,.76,4,pink,1.12,.115*ember)
    if(t<5.9){
      const rise=smooth(t/1.69),f=smooth(t/.42)*(1-smooth((t-2.91)/2.98))
      glow(0,2.97,.34,4,purple,2.58,f*.47)
      glow(0,1.61+rise*2.89,-.26,4,gold,2.64,f*.37)
      glow(0,1.57+rise*2.89,-.18,4,purple,2.07,f*.56)
      glow(0,2.92,.71,2,sun,1.88,1.04*exp(-8*(t-.62)**2),.035)
    }
    if(t<4.98)for(let i=0;i<3;i++){
      const u=t-i*.073
      if(u<0)continue
      const color=i===1?purple:i===2?gold:sun
      const e=smooth(u/.43)*(1-smooth((u-2.51)/1.96))
      helix(a,u,i)
      glow(a.x,a.y,a.z,1,color,.37,2.22*e,.7*u+i)
      glow(a.x,a.y,a.z,4,color,.263,.44*e)
      for(let k=0;k<65;k++){
        const v=u-(k+1)*.0066
        if(v<0)break
        helix(b,v,i)
        const d=k/65
        const gain=e*(1-d)**2
        glow(a.x,a.y,a.z,0,color,.069-d*.031,gain*.97,0,a.x-b.x,a.y-b.y,a.z-b.z)
        if(k%2===0)glow(a.x,a.y,a.z,4,color,.188,.052*gain)
        a.copy(b)
      }
    }
    for(const q of fireflies){
      const u=t-q.start
      if(u<0||!q.permanent&&u>=q.span)continue
      const h=u/q.span,k=q.permanent?smooth(u/2.1):smooth(h*1.81)
      const orbit=q.theta+u*q.spin
      const r=.28+(q.radius-.28)*k+.13*sin(q.phase+u*2.4)
      const x=r*cos(orbit),z=.38+sin(orbit)*r*.71
      let y=1.92+2.53*k+k*q.offset+.21*sin(1.81*u+q.phase)
      if(!q.permanent)y+=1.65*h-.51
      const pulse=.5+.5*sin(q.rate*u+q.phase)
      const gain=q.permanent?(.31+1.24*pulse**3)*k:(.49+.91*pulse**2)*(1-smooth((h-.57)/.43))*smooth(h/.17)
      const tail=q.permanent?.016:.022
      glow(x,y,z,0,q.color,q.size*(q.permanent?1.16:1),gain,0,-tail*r*sin(orbit)*q.spin,tail*(1-k),tail*r*.71*cos(orbit)*q.spin)
      if(q.star)glow(x,y,z,1,q.color,q.size*2.86,gain*pulse*.93,q.phase+u*.75)
    }
  }
  function update(t,dt){
    const step=Math.max(0,dt||0)
    count=0
    if(age>=0){glitter(age);age+=step}
    for(let i=bursts.length-1;i>=0;i--){
      const q=bursts[i]
      impact(q);q.t+=step
      if(q.t>(q.large?1.53:q.small?.43:.8))bursts.splice(i,1)
    }
    g.instanceCount=count;mesh.visible=!!count
    if(count){
      stream.clearUpdateRanges();stream.addUpdateRange(0,count*13);stream.needsUpdate=true
    }
  }
  function clear(){release(false);g.instanceCount=0}
  return {pulse,release,update,clear}
}
