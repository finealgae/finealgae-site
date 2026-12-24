/* Fine Algae: photoreal scenes.
   Every scene is a set of path-traced layers that a small WebGL shader bends, drifts and zooms. No library.
   Scene 0 (grass and dew) has four layers; the scenes below it have two, a back and a front.
   Without WebGL the same layers are stacked as a still picture. */
window.Macro=function(opt){
  const SET={
    d:{aspect:1.6,   drop:[.6446,.4557], pivA:[.93,1.02], pivB:[.93,1.02], split:[2,3],     anchor:[.8,-.2], text:[0,0,0]},
    m:{aspect:874/1890,drop:[.2683,.3199], pivA:[1.12,.70], pivB:[-.05,1.0], split:[.54,.62], anchor:[0,-.2],  text:[.40,.50,.34]}
  };
  const PAD=1/1.12, still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv=document.getElementById('macro');
  let W=1,H=1,kind='',tex=[],ready=false,imgs=null,quality=1,onready=null,mx=0,my=0,sx=0,sy=0,gen=0;
  let gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  const VS='attribute vec2 a;varying vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS=`precision highp float;varying vec2 s;
uniform sampler2D T0,T1,T2,T3;uniform vec2 C,E,D,PA,PB,SP,M;uniform vec3 TX;uniform float t,z,amp,asp;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 cam(vec2 q,float d){return D+(q-D)/mix(1.,z,d)+M*d+vec2(sin(t*.21),cos(t*.17))*.0035*d*amp;}
float gust(float x){return .55+.30*sin(t*.31+x)+.15*sin(t*.83+x*2.3);}
vec2 sway(vec2 q,vec2 p,float ph,float k){
  vec2 r=(q-p)*vec2(asp,1.);float w=min(length(r)/.8,1.25);w*=w;
  float a=(sin(t*.95+ph-w*.9)+.45*sin(t*1.73+ph*1.7-w*1.6)+.12*sin(t*4.1+ph-w*4.))*gust(ph)*k*w*amp;
  vec2 n=vec2(-r.y,r.x);return n*a/vec2(asp,1.);}
void main(){
  vec2 q=C+(s-.5)*E;
  vec2 a0=cam(q,.45);vec3 c=texture2D(T0,a0+vec2(sin(t*.5+a0.y*3.),0.)*.004*amp*(1.-a0.y)).rgb;
  vec2 a1=cam(q,.8);a1+=sway(a1,vec2(.75,1.15),2.1,.016);vec4 m=texture2D(T1,a1);c=c*(1.-m.a)+m.rgb;
  // soft rays from the sun, top right
  vec2 v=(q-vec2(.84,-.12))*vec2(max(asp,.7),1.);float an=atan(v.x,v.y),rl=length(v);
  float ray=.5+.5*sin(an*17.+t*.10+sin(an*7.-t*.07)*2.);ray*=.5+.5*sin(an*31.-t*.13);
  c+=vec3(.95,.92,.55)*ray*.085*smoothstep(1.15,.1,rl);
  vec2 a2=cam(q,1.);float b=smoothstep(SP.x,SP.y,a2.y);
  a2+=mix(sway(a2,PA,0.,.026),sway(a2,PB,1.9,.030),b);
  vec2 dd=(a2-D)*vec2(asp,1.);float g=exp(-dot(dd,dd)/.0016);
  a2+=vec2(sin(t*3.3)+.5*sin(t*5.1),.6*sin(t*2.6))*.0016*g*amp;
  vec4 f=texture2D(T2,a2);
  float l=max(f.r,max(f.g,f.b)),gl=smoothstep(.80,1.,min(f.b*1.25,l));
  float tw=.5+.5*sin(t*1.9+h(floor(a2*vec2(asp,1.)*26.))*6.283);
  c=c*(1.-f.a)+f.rgb*(1.+gl*tw*.35*amp);
  vec2 a3=cam(q,1.7);a3+=sway(a3,vec2(.4,1.2),4.2,.03);vec4 n=texture2D(T3,a3);c=c*(1.-n.a)+n.rgb;
  vec2 y=(s-vec2(TX.x,TX.y));c*=1.-TX.z*exp(-dot(y*vec2(1.2,3.),y*vec2(1.2,3.))*1.6);
  c+=(h(gl_FragCoord.xy*.013+fract(t))-.5)*.016;
  gl_FragColor=vec4(c,1.);}`;
  /* scenes below the hero: back layer moves less than the front one, so the picture has depth as you scroll */
  const FS2=`precision highp float;varying vec2 s;
uniform sampler2D T0,T1;uniform vec2 C,E,F,M;uniform vec4 Q;uniform vec3 base,tone;uniform float t,z,asp,fade,dim,ground;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
vec2 w(vec2 q,float k){vec2 p=q*vec2(asp,1.)*5.;return vec2(n(p+vec2(t*.16,3.))-.5,n(p+vec2(7.,-t*.13))-.5)*k/vec2(asp,1.);}
void main(){
  vec2 q=C+(s-.5)*E;float up=clamp((ground-q.y)/.5,0.,1.);
  vec2 sway=vec2(sin(t*.9+q.x*4.)+.45*sin(t*1.7+q.x*9.+1.),0.)*up*up*Q.z/vec2(asp,1.);
  vec2 a=F+(q-F)/mix(1.,z,.62)+M*.5;vec3 c=texture2D(T0,a+w(a,Q.x)+sway*.35).rgb;
  vec2 b=F+(q-F)/z+M;vec4 f=texture2D(T1,b+w(b+3.,Q.y)+sway+vec2(0.,sin(t*.5+b.x*9.)*Q.w));
  c=c*(1.-f.a)+f.rgb;
  c*=1.+.16*(n(q*vec2(asp,1.)*2.6+vec2(t*.10,-t*.07))-.5);
  float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*tone,dim);
  vec2 v=s-.5;c*=1.-.55*dot(v,v);
  c=mix(base,c,fade);c+=(h(gl_FragCoord.xy*.013+fract(t))-.5)*.018;
  gl_FragColor=vec4(c,1.);}`;
  /* names of the pictures, how much each layer moves (back, front, wind, bob), ground line, resting colour */
  const SC={
    1:{q:[.003,.007,0,0],  c:[.09,.20,.05]}, 2:{q:[0,0,0,.004],   c:[.07,.16,.20]}, 3:{q:[0,0,.022,0], g:[.479,.537], c:[.07,.07,.03]},
    4:{q:[0,.002,0,0],    c:[.08,.055,.035]}, 5:{q:[.001,.006,0,.002],c:[.13,.10,.07]}, 6:{q:[0,.0015,0,0],c:[.09,.06,.04]}
  };
  const store={};let U={},U2={},P1,P2;
  const texture=(i,n,alpha)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,alpha);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);
    [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
    [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));return x;};
  function program(fs,names){
    const pr=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]].forEach(([k,src])=>{const o=gl.createShader(k);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())console.warn(gl.getShaderInfoLog(o));gl.attachShader(pr,o);});
    gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);const u={};names.forEach(n=>u[n]=gl.getUniformLocation(pr,n));
    ['T0','T1','T2','T3'].forEach((n,i)=>{if(u[n])gl.uniform1i(u[n],i);});return[pr,u];}
  function setup(){
    [P1,U]=program(FS,['T0','T1','T2','T3','C','E','D','PA','PB','SP','M','TX','t','z','amp','asp']);
    [P2,U2]=program(FS2,['T0','T1','C','E','F','M','Q','base','tone','t','z','asp','fade','dim','ground']);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);}
  if(gl){setup();
    /* phones can drop the graphics context while the tab is in the background */
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;});
    cv.addEventListener('webglcontextrestored',()=>{setup();gl.viewport(0,0,cv.width,cv.height);tex=[];for(const k in store)store[k].tex=null;if(imgs){tex=imgs.map((i,n)=>texture(i,n,n>0));ready=true;}});}
  const load=src=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=no;i.src=src;});
  let want=opt.scenes||[];
  function pick(){
    const k=W/H<.9?'m':'d';if(k===kind)return;kind=k;ready=false;imgs=null;const mine=++gen;
    for(const i in store){(store[i].tex||[]).forEach(x=>gl&&gl.deleteTexture(x));delete store[i];}
    const rest=()=>want.reduce((q,i)=>q.then(()=>gen===mine&&fetchScene(i)),Promise.resolve());
    if(opt.hero===false){rest();return;}
    Promise.all(['bg','mid','hero','fg'].map(n=>load('hero/'+k+'-'+n+'.webp'))).then(im=>{if(gen!==mine)return;imgs=im;
      if(gl){tex.forEach(x=>gl.deleteTexture(x));tex=im.map((i,n)=>texture(i,n,n>0));ready=true;}
      cv.classList.add('in');if(onready)onready();}).catch(()=>{}).then(rest);
  }
  /* pictures for the lower scenes arrive one after another, once the first screen is up */
  function fetchScene(i){if(store[i])return store[i].p;const k=kind,o=store[i]={im:null,tex:null,t0:0};
    return o.p=Promise.all([load('scenes/'+k+i+'-back.webp'),load('scenes/'+k+i+'-front.webp')]).then(im=>{if(store[i]===o){o.im=im;o.t0=performance.now();cv.classList.add('in');if(onready)onready();}}).catch(()=>{if(store[i]===o)delete store[i];});}
  function view(){const S=SET[kind],sa=W/H,T=S.aspect,E=sa>T?[PAD,PAD*T/sa]:[PAD*sa/T,PAD];
    return{S,E,C:[.5+(PAD-E[0])/2*S.anchor[0],.5+(PAD-E[1])/2*S.anchor[1]]};}
  function size(w,h){W=w;H=h;const d=Math.min(devicePixelRatio||1,2,Math.sqrt(2.6e6/(w*h)))*quality;cv.width=Math.round(w*d);cv.height=Math.round(h*d);if(gl)gl.viewport(0,0,cv.width,cv.height);pick();}
  /* where the hanging drop sits on screen: the scroll dives into it */
  function focus(){const v=view(),D=v.S.drop;return[((D[0]-v.C[0])/v.E[0]+.5)*W,((D[1]-v.C[1])/v.E[1]+.5)*H];}
  function draw(t,zoom,calm){
    const v=view(),S=v.S;gl.useProgram(P1);tex.forEach((x,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x);});
    gl.uniform2f(U.C,v.C[0],v.C[1]);gl.uniform2f(U.E,v.E[0],v.E[1]);gl.uniform2f(U.D,...S.drop);gl.uniform2f(U.PA,...S.pivA);gl.uniform2f(U.PB,...S.pivB);gl.uniform2f(U.SP,...S.split);gl.uniform3f(U.TX,...S.text);
    gl.uniform2f(U.M,sx*.006*calm,sy*.005*calm);gl.uniform1f(U.t,t%3600);gl.uniform1f(U.z,zoom);gl.uniform1f(U.amp,still?0:calm);gl.uniform1f(U.asp,S.aspect);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  /* framing of a lower scene. o: {z zoom, f focus on screen (0-1), pan -1..1, dim, tone, at:[x,y] puts the ground point there} */
  function frame2(i,o){const T=SET[kind].aspect,sa=W/H,E=sa>T?[PAD,PAD*T/sa]:[PAD*sa/T,PAD];let C=[.5,.5+(o.pan||0)*(1-PAD)*.42];
    if(o.box){const k=o.box.k||1;E[0]/=k;E[1]/=k;C=[Math.min(1-E[0]/2,Math.max(E[0]/2,o.box.u-(o.box.x-.5)*E[0])),Math.min(1-E[1]/2,Math.max(E[1]/2,o.box.v-(o.box.y-.5)*E[1]))];}
    const f=o.f||[.5,.5];return{E,C,F:[C[0]+(f[0]-.5)*E[0],C[1]+(f[1]-.5)*E[1]]};}
  /* picture position (0-1) to screen pixels, for the front layer */
  function project(i,o,u,v){const g=frame2(i,o),z=o.z||1;return[((g.F[0]+(u-g.F[0])*z-g.C[0])/g.E[0]+.5)*W,((g.F[1]+(v-g.F[1])*z-g.C[1])/g.E[1]+.5)*H];}
  function draw2(i,t,o){
    const S=SC[i],st=store[i];gl.useProgram(P2);
    const g=frame2(i,o),fade=st&&st.im?Math.min(1,still?1:(performance.now()-st.t0)/600):0;
    if(st&&st.im){if(!st.tex){for(const k in store)if(Math.abs(k-i)>1&&store[k].tex&&!opt.keep){store[k].tex.forEach(x=>gl.deleteTexture(x));store[k].tex=null;}st.tex=st.im.map((m,n)=>texture(m,n,n>0));}
      st.tex.forEach((x,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x);});}
    gl.uniform2f(U2.C,...g.C);gl.uniform2f(U2.E,...g.E);gl.uniform2f(U2.F,...g.F);gl.uniform2f(U2.M,sx*.006,sy*.005);
    gl.uniform4f(U2.Q,...(still?[0,0,0,0]:S.q));gl.uniform3f(U2.base,...S.c);gl.uniform3f(U2.tone,...(o.tone||[1,1,1]));gl.uniform1f(U2.dim,o.dim||0);
    gl.uniform1f(U2.t,t%3600);gl.uniform1f(U2.z,o.z||1);gl.uniform1f(U2.asp,SET[kind].aspect);gl.uniform1f(U2.fade,fade);gl.uniform1f(U2.ground,S.g?S.g[kind==='m'?1:0]:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function flat2d(ctx,im,E,C){im.forEach(m=>{const w=m.naturalWidth,h=m.naturalHeight;ctx.drawImage(m,(C[0]-E[0]/2)*w,(C[1]-E[1]/2)*h,E[0]*w,E[1]*h,0,0,W,H);});}
  /* drop the resolution a little if a phone cannot hold a smooth frame rate */
  let last=0,slow=0,seen=0;
  function pace(now){const d=now-last;last=now;if(d>200)return;seen++;slow+=d>26?1:0;if(seen>=60){if(slow>24&&quality>.55){quality*=.8;size(W,H);}seen=slow=0;}}
  if(matchMedia('(hover:hover)').matches&&!still)addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=e.clientY/H*2-1;},{passive:true});
  const ease=()=>{sx+=(mx-sx)*.05;sy+=(my-sy)*.05;};
  return{size,focus,project,fetchScene,
    set onready(f){onready=f;},
    show(on){cv.style.visibility=on?'visible':'hidden';},
    /* drawn straight to the page: the cheapest path, used whenever no dive is running */
    live(t,zoom,calm,now){if(!ready)return false;ease();pace(now);draw(t,zoom,calm);return true;},
    liveScene(i,t,o,now){if(!gl||gl.isContextLost())return false;ease();pace(now);draw2(i,t,o);cv.classList.add('in');return true;},
    /* drawn into the page's 2D canvas, so the dives can scale and blend it */
    paint(ctx,t,zoom,calm){
      if(ready){draw(t,zoom,calm);ctx.drawImage(cv,0,0,W,H);return;}
      ctx.fillStyle='#0a1a0c';ctx.fillRect(0,0,W,H);if(imgs){const v=view();flat2d(ctx,imgs,v.E,v.C);}},
    paintScene(ctx,i,t,o){
      if(gl&&!gl.isContextLost()){draw2(i,t,o);ctx.drawImage(cv,0,0,W,H);return;}
      const c=SC[i].c;ctx.fillStyle=`rgb(${c.map(v=>v*255|0)})`;ctx.fillRect(0,0,W,H);const st=store[i];if(st&&st.im){const g=frame2(i,o),z=o.z||1;flat2d(ctx,st.im,[g.E[0]/z,g.E[1]/z],[g.F[0]+(g.C[0]-g.F[0])/z,g.F[1]+(g.C[1]-g.F[1])/z]);}}
  };
};
