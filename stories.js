/* Fine Algae: pictures for the stories page. Each view is one or two path-traced pictures of the same place,
   healthy and under stress. A small shader fades one into the other and keeps wind, water and light moving. */
window.StoryScenes=function(){
  const cv=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'}),U={},W=1,H=1,kind='',q=1,slow=0,lastN=0;
  /* part of the 3D scene each picture shows: left, right, top, bottom (cm in the scene) */
  const BOX={d:[-6.618,7.718,4.48,-4.48],m:[-2.609,6.709,4.48,-4.48]};
  const VS='attribute vec2 a;varying vec2 s;void main(){s=a*.5+.5;s.y=1.-s.y;gl_Position=vec4(a,0.,1.);}';
  const FS=`precision highp float;varying vec2 s;uniform sampler2D A,B;uniform vec4 bx,G;uniform vec3 sc,tint,base;uniform vec2 px;uniform float t,k,amt,fa,fb,expo,phone;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  vec2 p=s*px,w=vec2((p.x-sc.x)/sc.z,(sc.y-p.y)/sc.z);
  float up=clamp((w.y-G.x)/4.,0.,1.);w.x+=(sin(t*.9+w.x*.7)+.45*sin(t*1.7+w.x*1.6+1.))*up*up*G.y;
  w+=(vec2(n(w*.8+vec2(t*.16,3.)),n(w*.8+vec2(7.,-t*.13)))-.5)*G.z;
  w.x+=sin(w.y*7.-t*5.)*.022*G.w*smoothstep(G.x-.2,G.x+.6,w.y);
  vec2 u=clamp(vec2((w.x-bx.x)/(bx.y-bx.x),(bx.z-w.y)/(bx.z-bx.w)),.002,.998);
  vec3 a=mix(base,texture2D(A,u).rgb,fa),b=mix(a,texture2D(B,u).rgb,fb);
  float e=n(w*1.1)*.6+n(w*3.1)*.4,m=smoothstep(e-.35,e+.35,k*1.7-.35);
  vec3 c=mix(a,b,m)*expo;float g=dot(c,vec3(.3,.59,.11));c=mix(c,(c*.45+g*.55)*tint,amt);
  c*=1.+.14*(n(w*.55+vec2(t*.10,-t*.07))-.5);vec2 v=s-.5;c*=1.-.6*dot(v,v);
  c=mix(c,base*.45,phone*smoothstep(.36,.50,s.y));
  c+=(h(gl_FragCoord.xy*.013+fract(t))-.5)*.018;gl_FragColor=vec4(c,1.);}`;
  const names=['A','B','bx','G','sc','tint','base','px','t','k','amt','fa','fb','expo','phone'];
  function setup(){const pr=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(([k,x])=>{const o=gl.createShader(k);gl.shaderSource(o,x);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())console.warn(gl.getShaderInfoLog(o));gl.attachShader(pr,o);});
    gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);names.forEach(n=>U[n]=gl.getUniformLocation(pr,n));gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);}
  const P={};let onready=null,tick=0;
  if(gl){setup();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();for(const k in P)P[k].tex=null;});cv.addEventListener('webglcontextrestored',()=>{setup();gl.viewport(0,0,cv.width,cv.height);});}
  function get(n){if(P[n])return P[n];const o=P[n]={im:null,tex:null,t0:0,used:0},i=new Image();i.decoding='async';
    o.p=new Promise(ok=>{i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>{o.im=i;o.t0=performance.now();if(onready)onready();ok();});i.onerror=ok;});i.src='stories/'+kind+'-'+n+'.webp';return o;}
  function use(n,unit){const o=get(n);gl.activeTexture(gl.TEXTURE0+unit);
    if(o.im&&!o.tex){const live=Object.values(P).filter(x=>x.tex).sort((a,b)=>a.used-b.used);while(live.length>5){const x=live.shift();gl.deleteTexture(x.tex);x.tex=null;}
      o.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,o.im);[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));}
    gl.bindTexture(gl.TEXTURE_2D,o.tex);o.used=++tick;return o.tex?(still?1:Math.min(1,(performance.now()-o.t0)/500)):0;}
  function size(w,h){W=w;H=h;const d=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2.2e6/(w*h)))*q;cv.width=Math.round(w*d);cv.height=Math.round(h*d);if(gl)gl.viewport(0,0,cv.width,cv.height);
    const k=w>820?'d':'m';if(k!==kind){kind=k;for(const n in P){if(P[n].tex)gl.deleteTexture(P[n].tex);delete P[n];}}}
  /* where the scene sits on screen: x,y of its centre and pixels per centimetre */
  function place(ax){const b=BOX[kind];return kind==='d'?{x:ax-2.05*fit(ax,b),y:H*.5,u:fit(ax,b)}:{x:ax-2.05*(H*.5/8.4),y:H*.25,u:Math.max(H*.5/8.4,W*.5/4.5)};}
  function fit(ax,b){return Math.max(H/8.3,ax/(2.05-b[0]-.1),(W-ax)/(b[1]-2.05-.1));}
  function paint(ctx,t,L,o){
    const b=BOX[kind],c=o.base||[.05,.07,.04];
    if(!gl||gl.isContextLost()){ctx.fillStyle=`rgb(${c.map(v=>v*255|0)})`;ctx.fillRect(0,0,W,H);
      [[o.a,1],[o.b,o.b?o.k||0:0]].forEach(([n,al])=>{if(!n||al<=0)return;const i=get(n);if(i.im){ctx.globalAlpha=al;ctx.drawImage(i.im,L.x+b[0]*L.u,L.y-b[2]*L.u,(b[1]-b[0])*L.u,(b[2]-b[3])*L.u);ctx.globalAlpha=1;}});
      if(kind==='m'){const g=ctx.createLinearGradient(0,H*.36,0,H*.5);g.addColorStop(0,'rgba(4,8,5,0)');g.addColorStop(1,'rgb(4,8,5)');ctx.fillStyle=g;ctx.fillRect(0,H*.36,W,H*.64);}return;}
    const fa=use(o.a,0),fb=o.b&&o.k>0?use(o.b,1):(gl.activeTexture(gl.TEXTURE1),gl.bindTexture(gl.TEXTURE_2D,P[o.a].tex),0);
    gl.uniform4f(U.bx,...b);gl.uniform4f(U.G,o.ground==null?99:o.ground,still?0:o.sway||0,still?0:o.drift||0,still?0:o.heat||0);gl.uniform3f(U.sc,L.x,L.y,L.u);gl.uniform2f(U.px,W,H);
    gl.uniform3f(U.tint,...(o.tint||[1,1,1]));gl.uniform1f(U.amt,o.amt||0);gl.uniform3f(U.base,...c);gl.uniform1f(U.t,t%3600);gl.uniform1f(U.k,o.k||0);gl.uniform1f(U.fa,fa);gl.uniform1f(U.fb,fb);gl.uniform1f(U.expo,o.expo||1);gl.uniform1f(U.phone,kind==='m'?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);ctx.drawImage(cv,0,0,W,H);
  }
  /* on a phone that cannot keep up, draw slightly softer pictures instead of dropping frames */
  function pace(now){const d=now-lastN;lastN=now;if(d<=0||d>200)return;slow=slow*.95+(d>26?1:0)*.05;if(slow>.6&&q>.55){q*=.8;slow=0;size(W,H);}}
  function preload(list){return list.reduce((p,n)=>p.then(()=>get(n).p),Promise.resolve());}
  return{size,place,paint,pace,preload,set onready(f){onready=f;}};
};
