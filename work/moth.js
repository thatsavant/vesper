// A jointed automaton. Each hinged part has its own batched meshes.
export function makeMoth(T,materials) {
  const {gold,light,bronze,dark,purple}=materials
  const root=new T.Group(), TAU=Math.PI*2, {cos,sin,hypot}=Math
  let seed=36974
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const sky=new T.MeshStandardMaterial({color:0x70faff,emissive:0x1bdffc,emissiveIntensity:1.9,roughness:.15,metalness:.24,flatShading:true})
  const rose=new T.MeshStandardMaterial({color:0xff9ed8,emissive:0xff1f82,emissiveIntensity:2.15,roughness:.15,metalness:.25,flatShading:true})
  const amethyst=new T.MeshStandardMaterial({color:0xab53ff,emissive:0x7d19fa,emissiveIntensity:.92,roughness:.1,metalness:.29,flatShading:true})
  const sphere=new T.SphereGeometry(1,13,8)
  const pearl=new T.SphereGeometry(1,8,5)
  const cut=new T.DodecahedronGeometry(1,1)
  const axis=new T.Vector3(0,0,1)
  function part(){
    const pivot=new T.Group(),batches=new Map()
    function batch(m){
      if(!batches.has(m)) batches.set(m,{p:[],n:[],i:[]})
      return batches.get(m)
    }
    function bead(m,x,y,z,sx,sy=sx,sz=sx,rot=0){
      const geo=(m===sky||m===rose||m===amethyst)?cut:Math.max(sx,sy,sz)<.034?pearl:sphere
      const {p,n,i}=batch(m),start=p.length/3,P=geo.attributes.position.array,N=geo.attributes.normal.array
      const c=cos(rot),s=sin(rot)
      for(let j=0;j<P.length;j+=3){
        const u=sx*P[j],v=sy*P[j+1],a=N[j]/sx,b=N[j+1]/sy,h=N[j+2]/sz,d=1/hypot(a,b,h)
        p.push(x+c*u-s*v,y+s*u+c*v,z+sz*P[j+2])
        n.push((c*a-s*b)*d,(s*a+c*b)*d,h*d)
      }
      if(geo.index){for(const k of geo.index.array)i.push(k+start)}
      else for(let k=0;k<P.length/3;k++)i.push(k+start)
    }
    // Curved gold wire with a tapered cross section.
    function wire(m,points,r,ends=1,sides=6){
      const {p,n,i}=batch(m)
      let prev=new T.Vector3(...points[0]),cur=prev
      for(let j=0;j<points.length;j++){
        const next=new T.Vector3(...points[Math.min(j+1,points.length-1)])
        const tangent=next.clone().sub(prev).normalize()
        const right=new T.Vector3().crossVectors(tangent,axis).normalize()
        const up=new T.Vector3().crossVectors(right,tangent).normalize()
        const v=r*(1-(1-ends)*Math.pow(j/(points.length-1),1.4))
        const off=p.length/3
        for(let k=0;k<sides;k++){
          const a=k*TAU/sides
          const normal=right.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a))
          p.push(cur.x+v*normal.x,cur.y+v*normal.y,cur.z+v*normal.z)
          n.push(normal.x,normal.y,normal.z)
          if(j){const x=off+k,y=off+(k+1)%sides
            i.push(x-sides,x,y, x-sides,y,y-sides)
          }
        }
        prev=cur;cur=next
      }
    }
    function ring(m,x,y,z,rx,ry,r,ang=0,start=0,sweep=TAU){
      const pts=[],N=Math.max(13,Math.round((13+rx*140)*sweep/TAU))
      for(let j=0;j<=N;j++){
        const a=start+sweep*j/N,u=rx*cos(a),v=ry*sin(a)
        pts.push([x+u*cos(ang)-v*sin(ang),y+u*sin(ang)+v*cos(ang),z])
      }
      wire(m,pts,r)
    }
    function finish(){
      for(const [m,{p,n,i}] of batches) {
        const g=new T.BufferGeometry()
        g.setIndex(i)
        g.setAttribute('position',new T.Float32BufferAttribute(p,3))
        g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
        g.setAttribute('uv',new T.Float32BufferAttribute(Array.from({length:p.length/3*2},(_,j)=>p[Math.floor(j/2)*3+j%2]*2),2))
        pivot.add(new T.Mesh(g,m))
      }
      batches.clear()
      return pivot
    }
    return {pivot,bead,ring,wire,finish}
  }
  // Coordinates in the insect's plane. Each segment is a cubic Bézier.
  function sample(path,count=16){
    const pts=[path.slice(0,2)]
    for(let j=2;j<path.length;j+=6){
      const [x,y]=pts[pts.length-1]
      const [a,b,c,d,e,f]=path.slice(j,j+6)
      const div=count||Math.min(16,Math.max(6,Math.ceil(4+16*(hypot(x-a,y-b)+hypot(a-c,b-d)+hypot(c-e,d-f)))))
      for(let n=1;n<=div;n++) {
        const u=n/div,v=1-u
        pts.push([v*v*v*x+3*v*u*(v*a+u*c)+u*u*u*e,v*v*v*y+3*v*u*(v*b+u*d)+u*u*u*f])
      }
    }
    return pts
  }
  const fore=[0,.081,.217,.23,.435,.506,.91,.598,1.185,.66,1.342,.719,1.392,.78,
    1.424,.642,1.362,.506,1.31,.447,1.312,.41,1.27,.313,1.204,.283,
    1.203,.221,1.142,.149,1.06,.138,1.047,.078,.969,.003,.882,.014,
    .835,-.066,.721,-.081,.655,-.047,.579,-.1,.446,-.126,.366,-.074,
    .217,-.071,.079,-.025,0,.02,0,.046,0,.066,0,.081]
  const hind=[0,.085,.406,.128,.69,.068,.856,-.08,
    .875,-.162,.839,-.246,.774,-.274,.776,-.344,.71,-.422,.654,-.423,
    .635,-.5,.59,-.528,.553,-.549,.495,-.628,.495,-.702,.575,-.838,
    .619,-.912,.637,-.994,.587,-1.061,.565,-1.020,.514,-.982,.477,-.916,
    .424,-.814,.433,-.676,.34,-.601,.258,-.592,.229,-.529,.215,-.477,
    .164,-.464,.128,-.395,.127,-.335,.067,-.276,.058,-.139,0,-.014,
    0,.006,0,.05,0,.085]
  const mainFore=[
    [.02,.082,.36,.245,.47,.46,.71,.493,.95,.526,1.216,.65,1.39,.775],
    [.027,.064,.25,.155,.415,.346,.62,.415,.876,.498,1.208,.54,1.392,.78],
    [.514,.379,.74,.377,.937,.296,1.31,.447],
    [.173,.146,.468,.302,.639,.392,.779,.303,.871,.242,1.067,.266,1.204,.283],
    [.77,.304,.83,.249,.928,.179,1.06,.138],
    [.03,.05,.258,.121,.411,.16,.511,.204],
    [.511,.204,.577,.035,.712,.067,.882,.014],
    [.11,.068,.297,.149,.534,.076,.655,-.047],
    [.038,.047,.177,.069,.336,-.002,.366,-.074],
    [.211,.079,.528,.137,.675,.244,.815,.169,.937,.102,1.245,.326,1.352,.594],
    [.52,.187,.574,.336,.698,.39,.739,.24,.758,.169,.786,.098,.948,.077]
  ]
  const mainHind=[
    [.036,.032,.184,-.066,.329,-.051,.46,-.115,.551,-.159,.646,-.248,.774,-.274],
    [.125,-.009,.391,-.043,.664,-.074,.856,-.08],
    [.045,.012,.222,-.116,.332,-.202,.477,-.142,.657,-.068,.784,-.139,.819,-.225],
    [.488,-.128,.579,-.192,.524,-.378,.654,-.423],
    [.253,-.134,.279,-.217,.184,-.362,.34,-.601],
    [.093,-.026,.182,-.166,.137,-.359,.215,-.477],
    [.255,-.158,.275,-.296,.272,-.384,.397,-.465,.536,-.554,.454,-.747,.568,-.879],
    [.499,-.375,.496,-.446,.484,-.511,.553,-.549],
    [.57,-.332,.552,-.413,.449,-.432,.476,-.562,.508,-.711,.452,-.874,.586,-1.043]
  ]
  // Stained glass fired with colored flecks, darker leaded seams, and etched scrolls.
  function glass(front,lines,eye){
    const W=front?1.45:.92,H=front?.96:1.27,bottom=front?-.14:-1.1
    const canvas=document.createElement('canvas'),q=canvas.getContext('2d')
    canvas.width=Math.round(W*745);canvas.height=Math.round(H*745)
    q.setTransform(canvas.width/W,0,0,-canvas.height/H,0,canvas.height*(1+bottom/H))
    const field=q.createLinearGradient(0,0,front?1.327:.606,front?.41:-.95)
    const cols=front?['#290c46','#8e1475','#d031cd','#4821a8','#16084b','#49136a','#7ddfff']:['#1e0c48','#252082','#6d20c4','#d42bb3','#470c53','#133e75','#61fff8']
    cols.forEach((v,i)=>field.addColorStop(i/(cols.length-1),v))
    q.fillStyle=field;q.fillRect(0,bottom,W,H)
    function aura(x,y,r,c,a=1) {
      const grad=q.createRadialGradient(x,y,0,x,y,r)
      grad.addColorStop(0,c);grad.addColorStop(1,c+'00')
      q.fillStyle=grad;q.globalAlpha=a;q.fillRect(x-r,y-r,r*2,r*2);q.globalAlpha=1
    }
    if(front){
      aura(.69,.41,.26,'#ff57bd',.81);aura(1.04,.26,.221,'#00c4dd',.95)
      aura(.44,.044,.165,'#7400ef');aura(.81,.014,.172,'#290347')
      aura(1.16,.58,.236,'#a82dff',.95);aura(.175,.075,.14,'#e348ac',.8)
    }else{
      aura(.646,-.14,.26,'#079caf');aura(.225,-.367,.21,'#22a4d8')
      aura(.324,-.165,.146,'#fa42b8');aura(.54,-.382,.21,'#9e10c0')
      aura(.411,-.581,.134,'#ff60a0',.86)
    }
    function draw(path,color,width,alpha){
      q.globalAlpha=alpha;q.beginPath();q.moveTo(path[0],path[1])
      for(let i=2;i<path.length;i+=6)q.bezierCurveTo(...path.slice(i,i+6))
      q.strokeStyle=color;q.lineWidth=width;q.stroke();q.globalAlpha=1
    }
    const outline=front?fore:hind
    draw(outline,'#120320',.14,.76);draw(outline,'#ffd895',.136,.93)
    draw(outline,'#3e0d64',.13,.93);draw(outline,'#140632',.102,.96)
    draw(outline,'#d48e63',.076,.95);draw(outline,'#2c0e40',.068,.92)
    for(const l of lines){
      draw(l,'#160225',.046,.23);draw(l,'#1f0728',.023,.57)
      draw(l,'#fec181',.019,.52);draw(l,'#100421',.015,.98)
    }
    const [ex,ey,r]=eye
    aura(ex,ey,r*1.66,'#10042f',.9)
    for(let j=0;j<3;j++){
      for(let k=0;k<78;k++){
        const a=k*TAU/78,v=(j===0?1.17:j===1?1.33:1.43)*r
        const s=j===1?.004:.0018
        q.globalAlpha=(j===1?.48:.69)+.25*random()
        q.beginPath();q.arc(ex+cos(a)*v,ey+sin(a)*v,s,0,TAU)
        q.fillStyle=k%4?'#f9d0aa':'#ffffff';q.fill()
      }
    }
    // Radial striations and mineral pigment suspended in the enamel.
    q.globalCompositeOperation='screen'
    for(let j=0;j<520;j++){
      const x=random()*W,y=bottom+random()*H
      const s=.022+.11*random()
      q.strokeStyle=j%2?'#b9adeb':'#72043c';q.globalAlpha=random()*.33
      q.lineWidth=.0006+random()*.001
      q.beginPath();q.moveTo(x,y);q.lineTo(x+x*s,y+y*s);q.stroke()
    }
    for(let j=0;j<12800;j++){
      q.globalAlpha=random()*.64
      q.fillStyle=j%2?'#c69155':'#f9e2ff'
      const s=.0006+random()**6*.003
      q.fillRect(random()*W,bottom+random()*H,s,s)
    }
    for(let j=0;j<47;j++)aura(random()*W,bottom+random()*H,.008+random()*.021,'#fccec5',.33)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const material=new T.MeshStandardMaterial({color:0xffffff,map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.88,
      metalness:.29,roughness:.211,envMapIntensity:.59,side:T.DoubleSide})
    return {material,uv:(x,y)=>[x/W,(y-bottom)/H]}
  }
  function makeWing(front){
    const {pivot,wire,bead,ring,finish}=part()
    const outline=front?fore:hind,veins=front?mainFore:mainHind
    const eye=front?[.637,.217,.111]:[.403,-.277,.116]
    const [x0,y0,r]=eye
    const {material,uv}=glass(front,veins,eye)
    const bow=(x,y)=>front?.029+.057*sin(x*2.37)*cos(y*2.3)-.055*y*y:-.058-.042*sin(x*4.3)+.068*sin(-y*4.6)
    function ribbon(path,m,width,end=1,z=0) {
      wire(m,sample(path,0).map(([x,y])=>[x,y,bow(x,y)+z]),width,end,width<.005?5:6)
    }
    const outer=sample(outline,10)
    outer.pop()
    const path=outer.map(([x,y])=>new T.Vector2(x,y))
    const geometry=new T.BufferGeometry(),pos=[],norm=[],tex=[],indices=[],midpoints=new Map()
    function middle(a,b) {
      const key=a<b?a*65536+b:b*65536+a
      if(midpoints.has(key))return midpoints.get(key)
      const t=path.length
      path.push(path[a].clone().lerp(path[b],.5));midpoints.set(key,t)
      return t
    }
    // Split very long triangles so the glass follows the curvature of its metal frame.
    function subdivide(a,b,c,depth){
      const la=path[a].distanceToSquared(path[b]),lb=path[b].distanceToSquared(path[c]),lc=path[c].distanceToSquared(path[a])
      if(Math.max(la,lb,lc)<.0081||depth>10){indices.push(a,b,c);return}
      if(lb>la&&lb>=lc){[a,b,c]=[b,c,a]}
      else if(lc>la&&lc>lb){[a,b,c]=[c,a,b]}
      const k=middle(a,b)
      subdivide(a,k,c,depth+1);subdivide(k,b,c,depth+1)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(path,[]))subdivide(a,b,c,0)
    for(const {x,y} of path){
      const z=bow(x,y),v=new T.Vector3(z-bow(x+.001,y),z-bow(x,y+.001),.001).normalize()
      pos.push(x,y,z);norm.push(v.x,v.y,v.z);tex.push(...uv(x,y))
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    geometry.setIndex(indices)
    pivot.add(new T.Mesh(geometry,material))
    ribbon(outline,bronze,.013)
    ribbon(outline,light,.006,1,.011)
    for(let n=0;n<veins.length;n++){
      const l=veins[n]
      ribbon(l,n===0?gold:bronze,n===0?.012:.007,.78,.001)
      ribbon(l,n===0?light:gold,n===0?.005:.0035,.63,.007)
      const x=l.at(-2),y=l.at(-1)
      bead(gold,x,y,bow(x,y)+.006,.0145)
    }
    const filigree=front?[
      [.361,.305,.54,.49,.903,.58,1.02,.614],
      [.184,.116,.291,.149,.541,.414,.56,.351,.57,.313,.523,.311,.54,.344],
      [.212,.043,.291,.005,.394,.095,.444,.021,.466,-.007,.414,-.025,.412,.006],
      [.606,.391,.738,.469,.91,.418,.906,.467,.904,.497,.853,.478,.879,.46],
      [.85,.519,1,.53,1.206,.651,1.266,.661],
      [.693,.389,.845,.398,1.131,.334,1.158,.424,1.173,.484,1.07,.457,1.117,.419],
      [.829,.296,.943,.318,1.034,.278,1.05,.321,1.066,.354,1.011,.368,1.021,.33],
      [.748,.131,.78,.063,.885,.072,.871,.122,.865,.15,.835,.121,.85,.115],
      [.752,.015,.654,.016,.567,.09,.526,.055,.5,.035,.538,.004,.546,.033],
      [1.31,.45,1.345,.551,1.291,.61,1.356,.675],
      [.031,.036,.19,.009,.232,-.043,.324,-.026]
    ]:[
      [.132,-.021,.205,-.08,.421,-.02,.476,-.059,.508,-.085,.448,-.114,.449,-.077],
      [.132,-.08,.207,-.177,.181,-.34,.23,-.338,.263,-.333,.231,-.284,.221,-.312],
      [.494,-.147,.565,-.148,.666,-.141,.679,-.183,.705,-.249,.594,-.213,.649,-.184],
      [.55,-.18,.561,-.289,.703,-.316,.639,-.331,.611,-.337,.618,-.302,.633,-.316],
      [.298,-.325,.266,-.404,.328,-.507,.365,-.499,.4,-.495,.368,-.457,.353,-.475],
      [.255,-.169,.249,-.332,.314,-.564,.411,-.595,.505,-.625,.405,-.473,.459,-.472],
      [.493,-.408,.434,-.466,.494,-.646,.43,-.549,.408,-.512,.45,-.508,.436,-.536],
      [.487,-.651,.464,-.792,.51,-.847,.55,-.851,.588,-.853,.556,-.8,.539,-.83],
      [.587,-1.051,.53,-.955,.567,-.838,.478,-.829]
    ]
    for(const l of filigree){
      ribbon(l,light,.004,.38,.005)
      const x=l.at(-2),y=l.at(-1)
      bead(gold,x,y,bow(x,y)+.006,.007)
    }
    const edge=front?[
      [1.313,.558,.95,.023,.053],[1.212,.385,.81,.021,.047],
      [1.088,.236,.64,.022,.048],[.956,.119,.56,.024,.046],
      [.775,.019,.23,.022,.043],[.506,-.038,.05,.019,.041]
    ]:[
      [.793,-.166,-1.34,.021,.046],[.699,-.307,-1.10,.022,.041],
      [.562,-.441,-1.03,.021,.041],[.315,-.511,-.94,.017,.038],
      [.204,-.391,-1.22,.015,.041],[.545,-.914,-2,.031,.068]
    ]
    for(const [x,y,a,b,l] of edge){
      const z=bow(x,y)+.013
      bead(bronze,x,y,z,l+.008,b+.006,.009,a)
      ring(gold,x,y,z+.009,l,b,.0045,a)
      bead(front?sky:rose,x,y,z+.011,l*.72,b*.67,.012,a)
      for(const d of [-1,1]) {
        const dx=x+(l+.013)*cos(a)*d,dy=y+(l+.013)*sin(a)*d
        bead(light,dx,dy,bow(dx,dy)+.009,.007)
      }
    }
    const z0=bow(x0,y0)+.016
    bead(dark,x0,y0,z0,r*1.07,r*1.07,.033)
    ring(bronze,x0,y0,z0+.006,r,r,.016)
    ring(light,x0,y0,z0+.022,r,r,.005)
    ring(gold,x0,y0,z0+.035,r*.602,r*.602,.0105)
    for(let k=0;k<24;k++){
      const a=k*TAU/24,d=r*.81
      bead(k%3?bronze:light,x0+d*cos(a),y0+d*sin(a),z0+.029,.012,.005,.005,a)
    }
    const iris=front?sky:rose
    ring(iris,x0,y0,z0+.04,r*.511,r*.511,.0048)
    bead(amethyst,x0,y0,z0+.041,r*.453,r*.453,.031)
    bead(iris,x0,y0,z0+.069,.015,.039,.013,front?-.52:.42)
    const tip=front?[1.382,.747]:[.582,-1.039]
    bead(gold,...tip,bow(...tip),.021,.045,.016,front?-.41:.44)
    return finish()
  }
  function torso(){
    const {wire,ring,bead,finish}=part()
    // Jointed legs recede behind the wings.
    for(const side of [-1,1]){
      for(const [x,y,bend] of [[.163,.235,.13],[.228,-.13,.044],[.135,-.339,-.071]]){
        const p=sample([.037,.011,.095,.002,x*.98,bend,x,bend*.78,x*1.22,bend*.82,x*.86,y*.91,x,y])
        wire(bronze,p.map(([u,v],j)=>[u*side,v,-.025-j*.004]),.011,.19)
        bead(gold,x*side,bend*.78,-.089,.014)
      }
    }
    // Tapered, overlapping lacquered abdominal plates.
    bead(dark,0,-.228,.015,.067,.234,.063)
    for(let j=6;j>=0;j--){
      const y=-.116-j*.052,r=.081-j*.0075,z=.036-j*.004
      bead(gold,0,y,z,r,.078-j*.004,r*.83)
      bead(purple,0,y+.014,z+.017,r*.895,.071-j*.003,r*.76)
      const pts=[]
      for(let k=0;k<=20;k++){
        const a=(k/20-.5)*Math.PI
        pts.push([r*.97*sin(a),y-.035*cos(a),z+r*.8*cos(a)+.012])
      }
      wire(light,pts,.0042)
      bead(j%2?rose:amethyst,0,y-.012,z+r*.8+.013,.014-j*.0012,.018-j*.001,.009)
    }
    bead(light,0,-.463,.017,.018,.039,.019)
    bead(sky,0,-.501,.017,.01,.022,.01)
    bead(bronze,0,.027,.016,.119,.174,.11)
    bead(dark,0,.035,.053,.113,.154,.09)
    for(const s of [-1,1]){
      bead(gold,s*.087,.075,.052,.045,.105,.046,-s*.197)
      bead(purple,s*.101,.09,.074,.023,.073,.026,-s*.197)
      bead(light,s*.103,.116,.095,.014,.044,.01,-s*.197)
      const line=[.023,.162,.152,.146,.133,-.025,.066,-.096,.041,-.13,.087,-.145,.074,-.11]
      wire(gold,sample(line).map(([x,y])=>[s*x,y,.112-y*y]),.0115,.3)
      bead(gold,s*.076,-.115,.1,.012)
    }
    // Eight-point watch bezel and faceted heart.
    bead(bronze,0,.029,.125,.094,.094,.024)
    ring(gold,0,.029,.145,.087,.087,.01)
    ring(light,0,.029,.157,.067,.067,.005)
    ring(dark,0,.029,.155,.052,.052,.011)
    for(let k=0;k<16;k++){
      const a=k*TAU/16
      bead(k%2?bronze:light,.078*cos(a),.029+.078*sin(a),.155,k%2?.01:.02,.009,.008,a)
    }
    bead(rose,0,.029,.165,.048,.048,.04)
    ring(gold,0,.029,.182,.043,.043,.004)
    bead(sky,0,.029,.201,.016,.024,.012)
    // Brass head, opal eyes and crest.
    bead(gold,0,.206,.047,.082,.073,.077)
    bead(dark,0,.215,.073,.069,.066,.063)
    for(const s of [-1,1]){
      bead(bronze,s*.056,.223,.096,.034,.052,.037,-s*.29)
      bead(sky,s*.055,.225,.106,.026,.041,.031,-s*.29)
      bead(light,s*.046,.245,.132,.009)
      bead(gold,s*.023,.263,.072,.017,.034,.023,-s*.22)
    }
    bead(gold,0,.21,.125,.019,.069,.019)
    bead(amethyst,0,.217,.136,.012,.037,.014)
    return finish()
  }
  function antenna(){
    const {wire,bead,finish}=part()
    const points=sample([0,0,.02,.115,.104,.238,.217,.267,.277,.282,.287,.211,.249,.211,.219,.211,.23,.245,.244,.231])
    wire(gold,points.map(([x,y],i)=>[x,y,i*.0022]),.009,.25)
    for(let k=1;k<=11;k++){
      const [x,y]=points[k+2],z=(k+2)*.0022,len=.042*sin((k/13)*Math.PI)+.009
      const [u,v]=points[k+4]
      const a=Math.atan2(v-y,u-x)
      for(const s of [-1,1]){
        const b=a+s*.86
        const pts=[]
        for(let j=0;j<6;j++){
          const t=j/5
          pts.push([x+len*t*cos(b-s*t*.37),y+len*t*sin(b-s*t*.37),z+.008*t])
        }
        wire(light,pts,.0037,.1,5)
      }
    }
    bead(gold,.244,.231,.105,.018)
    bead(sky,.244,.231,.12,.012)
    return finish()
  }
  const foreWing=makeWing(true),hindWing=makeWing(false),feeler=antenna()
  root.add(torso())
  const joints=[]
  for(const s of [1,-1]){
    const side=new T.Group()
    side.scale.x=s
    root.add(side)
    const hinge=new T.Group(),upper=s===1?foreWing:foreWing.clone(),lower=s===1?hindWing:hindWing.clone()
    const feel=s===1?feeler:feeler.clone()
    feel.position.set(.034,.257,.079)
    side.add(feel,hinge)
    hinge.position.set(.054,.046,0)
    upper.position.set(-.054,-.046,0)
    lower.position.copy(upper.position)
    hinge.add(upper,lower)
    joints.push({s,hinge,upper,lower,feel})
  }
  sphere.dispose();pearl.dispose();cut.dispose()
  root.traverse(node=>{node.userData.dyn=true})
  function update(t,appear=1){
    const v=Math.min(1,Math.max(0,(appear-.06)/.85)),open=v*v*(3-2*v)
    const phase=t*4.35+.43*sin(t*2.24)
    const flutter=Math.pow(.5+.5*cos(t*2.2),5)
    const flap=.106+.265*cos(phase)+.13*sin(phase*2.0+.3)+flutter*.20*sin(t*14.1)
    for(const {s,hinge,upper,lower,feel} of joints) {
      hinge.rotation.y=-1.24*(1-open)-open*(flap+s*.032*cos(t*2.8))
      hinge.rotation.z=-.125*(1-open)+.035*sin(phase-.64)
      upper.rotation.z=.035*cos(phase+.45)+.022*flutter
      lower.rotation.y=.047+.044*sin(phase+.2)+.017*flutter
      lower.rotation.z=-.045*sin(phase+.42)+.09*(1-open)
      feel.rotation.z=-.25*(1-open)+.047*sin(2.9*t+s*1.5)+.023*sin(phase*1.63)
      feel.rotation.x=.18*sin(t*2.21+s*.63)+.23*(1-open)
    }
    sky.emissiveIntensity=1.85+.38*cos(t*3.4)
    rose.emissiveIntensity=2+.6*Math.pow(.5+.5*sin(t*4.85),4)
  }
  update(0,0)
  return {root,update}
}
