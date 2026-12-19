const fs=require('fs'), esbuild=require('esbuild'), read=p=>fs.readFileSync(p,'utf8')
let s=read('stage.js')
 .replace('uniform float near,far,unit,time,fade;','uniform float near,far,unit,time,fade,focusZ,aperture;')
 .replace('float seed=noise(gl_FragCoord.xy);',`float seed=noise(gl_FragCoord.xy);
 float radius=min(12.,abs(1.-focusZ/z)*aperture)*unit/1900.;
 if(radius>.52&&z<far*.96){
   vec3 sum=c;float norm=1.;
   vec2 dir=vec2(.913,.409);
   for(int j=0;j<28;j++){
      vec2 q=v+px*radius*dir*sqrt((float(j)+.5)/28.);
      float d=zAt(q);
      vec3 other=texture2D(src,q).rgb;
      float weight=(1.+min(3.5,lum(other))*.33)*mix(.14,1.,smoothstep(.0,.075,abs(d-focusZ)));
      if(d>far*.95)weight=0.;
      sum+=other*weight;norm+=weight;
      dir=mat2(-.73737,-.67549,.67549,-.73737)*dir;
   }
   c=mix(c,sum/norm,smoothstep(.52,1.38,radius));
 }
 `)
 .replace('c*=max(.19,1.-occ*.153);','c*=max(.19,1.-occ*.153*(1.-.79*smoothstep(.7,5.,radius)));')
 .replace('time:0,fade:1','time:0,fade:1,focusZ:9,aperture:10')
 .replace('return {scene,camera,draw,resize,r}', 'return {scene,camera,draw,resize,r, lens(z,ap){comp.uniforms.focusZ.value=z;comp.uniforms.aperture.value=ap}}')
fs.writeFileSync('lens.js',s)
fs.writeFileSync("movie.js",read("director.js")+"\n"+read("shoot.js"))
const js=esbuild.buildSync({entryPoints:['movie.js'],bundle:true,minify:false,format:'iife',platform:'browser',target:'es2020',write:false}).outputFiles[0].text
let page=read('ui.html').replace('@ROMAN@','node_modules/@fontsource/cinzel/files/cinzel-latin-500-normal.woff2').replace('@SERIF@','node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2').replace('@ATELIER@','data:image/png;base64,'+fs.readFileSync('atelier.png').toString('base64')).replace('@JS@',()=>js.replace(/<\/script/ig,'<\\/script'))
fs.writeFileSync('film.html',page)
