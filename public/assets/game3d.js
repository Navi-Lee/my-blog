
function createCity(){const blocks=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
if((i===2||i===3)&&(j===2||j===3))continue;blocks.push({x:Math.max(0,i*300-79),y:Math.max(0,j*300-79),w:i===0||i===6?79:158,h:j===0||j===6?79:158})}
return{size:1800,blocks,gate:{x:586,y:585,w:328,h:78}}}
function createDriving(){
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function step(p,i,dt,blocked){const r=p.inCar?13:7,dx=+!!i.right-+!!i.left,dy=+!!i.down-+!!i.up;
if(p.inCar){const gas=-dy;if(i.brake)p.v*=Math.exp(-6*dt);else if(gas)p.v+=gas*(p.v*gas<0?440:245)*dt;else p.v*=Math.exp(-1.45*dt);p.v=clamp(p.v,-105,335);if(Math.abs(p.v)<1&&!gas)p.v=0;p.a+=dx*Math.sign(p.v)*Math.min(1,Math.abs(p.v)/42)*(i.brake?4.1:2.7)*dt}
else{p.a+=dx*dt*2.9;p.v=-dy*112}
const n=Math.max(1,Math.ceil(Math.abs(p.v)*dt/4)),sx=Math.cos(p.a)*p.v*dt/n,sy=Math.sin(p.a)*p.v*dt/n;let hx=false,hy=false;
for(let j=0;j<n;j++){if(!blocked(p.x+sx,p.y,r))p.x+=sx;else hx=true;if(!blocked(p.x,p.y+sy,r))p.y+=sy;else hy=true}
if(p.inCar&&(hx||hy))p.v*=Math.hypot(hx?0:Math.cos(p.a),hy?0:Math.sin(p.a))*.96}
return {step}}
function createPursuit(){
const cars=[],grid=n=>Math.max(150,Math.min(1650,150+300*Math.round((n-150)/300)));let flash=0;
function step(p,heat,dt,blocked,clock){flash=Math.floor(clock*7)%2;const count=Math.max(0,Math.min(3,Math.ceil(heat)));if(cars.length>count)cars.length=count;if(!count)return false;
while(cars.length<count){const spots=[];for(let x=150;x<1800;x+=300)for(let y=150;y<1800;y+=300){const d=Math.hypot(x-p.x,y-p.y);if(d>390&&!blocked(x,y,15)&&cars.every(c=>Math.hypot(x-c.x,y-c.y)>180))spots.push({x,y,d})}if(!spots.length)break;spots.sort((a,b)=>a.d-b.d);const{x,y}=spots[0];cars.push({x,y,a:0,v:0,tx:x,ty:y})}
let hit=false;
for(const c of cars){const dx=p.x-c.x,dy=p.y-c.y,dist=Math.hypot(dx,dy),radius=p.inCar?30:21;
if(dist<radius){hit=true;c.v=0;continue}
let clear=dist<430;for(let s=10;clear&&s<dist;s+=10)clear=!blocked(c.x+dx*s/dist,c.y+dy*s/dist,15);
if(clear){c.tx=c.x;c.ty=c.y}
else if(Math.hypot(c.tx-c.x,c.ty-c.y)<4){const x=grid(c.x),y=grid(c.y),gx=grid(p.x),gy=grid(p.y);
if(Math.abs(c.x-x)>15&&Math.abs(c.y-y)>15){c.tx=Math.abs(c.x-x)<Math.abs(c.y-y)?x:c.x;c.ty=c.tx===x?c.y:y}
else{c.tx=x;c.ty=y;if(Math.abs(gx-x)>Math.abs(gy-y))c.tx+=Math.sign(gx-x)*300;else if(gy!==y)c.ty+=Math.sign(gy-y)*300}}
const ux=(clear?p.x:c.tx)-c.x,uy=(clear?p.y:c.ty)-c.y,len=Math.hypot(ux,uy);if(len<.01)continue;c.a=Math.atan2(uy,ux);c.v=Math.min(c.v+175*dt,120+24*heat);
const m=Math.min(len,c.v*dt),x=c.x+ux*m/len,y=c.y+uy*m/len;
if(!blocked(x,y,15)){c.x=x;c.y=y}else{c.v=0;c.tx=c.x;c.ty=c.y}if(Math.hypot(c.x-p.x,c.y-p.y)<radius)hit=true}
return hit}
return{cars,step}}
function createMission(){
const stops=[[750,750,"广场取件"],[1350,450,"驶往北街"],[1650,1350,"驶往东街"],[450,1650,"抵达南广场"]];
let i=0,contact=0;const state={target:{x:750,y:750},heat:0,time:100,phase:"playing",label:stops[0][2],score:0,stage:1,contact:0};
function step(p,dt,caught){if(state.phase!=="playing")return;state.time=Math.max(0,state.time-dt);contact=caught&&state.heat?contact+dt:Math.max(0,contact-dt*2);state.contact=contact;
if(!state.time||contact>=2.5){state.phase="lost";state.label=state.time?"配送被拦截":"配送超时";state.heat=0;return}
const t=state.target;if(Math.hypot(p.x-t.x,p.y-t.y)>54)return;state.score+=i?500:150;contact=0;state.contact=0;
if(++i===stops.length){state.phase="won";state.label="配送成功！";state.score+=Math.ceil(state.time)*10;state.heat=0;return}
const[x,y,label]=stops[i];Object.assign(state,{target:{x,y},label,heat:i,time:state.time+12,stage:i+1})}
return{state,step}}
function createAudio(){let ctx,master,engine,motor,air,enabled=false;
function unlock(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC||!enabled)return;if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.24;master.connect(ctx.destination);
function voice(type,hz,vol){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.value=vol;o.connect(g).connect(master);o.start();return[o,g]}[engine,motor]=voice("triangle",44,.02);[,air]=voice("sine",196,0)}if(ctx.state==="suspended")ctx.resume().catch(()=>{})}
function update(p,heat){if(!ctx||!enabled)return;const s=Math.min(1,Math.abs(p.v||0)/320),t=ctx.currentTime;engine.frequency.setTargetAtTime(44+87*s+2*Math.sin(t*6),t,.09);motor.gain.setTargetAtTime(p.inCar?.025+.15*s:0,t,.1);const pulse=(t*(1+heat*.55))%1;air.gain.setTargetAtTime(heat*.018*(pulse<.18?Math.sin(Math.PI*pulse/.18):0),t,.025)}
function cue(type){if(!ctx||!enabled)return;const notes={pickup:[660,990],won:[392,494,587,784],lost:[330,247,196]}[type];if(!notes)return;notes.forEach((hz,i)=>{const t=ctx.currentTime+i*(type==="pickup"?.075:.14),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.29,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.36);o.connect(g).connect(master);o.start(t);o.stop(t+.38)})}
function toggle(){enabled=!enabled;if(enabled)unlock();if(ctx)master.gain.setTargetAtTime(enabled?.24:0,ctx.currentTime,.03);return enabled}return{unlock,update,cue,toggle}}
function vp(e,t,aspect){
 const d=t.map((v,i)=>v-e[i]),l=Math.hypot(...d),f=d.map(v=>v/l),h=Math.hypot(f[0],f[2])||1,r=[-f[2]/h,0,f[0]/h],u=[-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]],b=f.map(v=>-v),dot=(v)=>v.reduce((n,x,i)=>n+x*e[i],0),sy=1/Math.tan(.52),sx=sy/aspect,A=-2302/2298,B=-9200/2298;
 return new Float32Array([sx*r[0],sy*u[0],A*b[0],-b[0],sx*r[1],sy*u[1],A*b[1],-b[1],sx*r[2],sy*u[2],A*b[2],-b[2],-sx*dot(r),-sy*dot(u),B-A*dot(b),dot(b)]);
}
function create3D(canvas,city){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,powerPreference:"low-power"});const software=!gl;
 let surface=canvas,ctx=null,program,pos,col,matrix,staticBuf,dynBuf;
 if(software){surface=canvas.cloneNode();canvas.replaceWith(surface);ctx=surface.getContext("2d",{alpha:true});if(!ctx)return null;}
 if(gl){program=gl.createProgram();
 function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)}
 shader(gl.VERTEX_SHADER,"attribute vec3 pos;attribute vec3 col;uniform mat4 camera;varying vec3 color;varying float dep;void main(){gl_Position=camera*vec4(pos,1.0);color=col;dep=gl_Position.w;}");
 shader(gl.FRAGMENT_SHADER,"precision mediump float;varying vec3 color;varying float dep;void main(){float fog=smoothstep(350.0,1450.0,dep);gl_FragColor=vec4(mix(color,vec3(.255,.28,.39),fog),1.0);}");
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 pos=gl.getAttribLocation(program,"pos");col=gl.getAttribLocation(program,"col");matrix=gl.getUniformLocation(program,"camera");
 staticBuf=gl.createBuffer();dynBuf=gl.createBuffer();}
 const shade=[.52,1,.76,.9,.68,.82],faces=[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],tri=[0,1,2,0,2,3],cache=new Map();let verts=[],meshes=[];
 function rgb(hex){if(!cache.has(hex)){const n=parseInt(hex.slice(1),16);cache.set(hex,[(n>>16)/255,(n>>8&255)/255,(n&255)/255])}return cache.get(hex)}
 function box(x,y,z,w,h,d,hex,a=0){
  const co=rgb(hex),k=Math.cos(a),s=Math.sin(a),corners=[];if(software)meshes.push({x,y,z,r:Math.hypot(w,h,d)/2,i:verts.length,n:216,stride:36,layer:y<0?0:y<3&&h<=5?1:2});
  for(let i=0;i<8;i++){const u=(i&1?.5:-.5)*w,v=(i&2?.5:-.5)*d;corners.push([x+u*k-v*s,y+(i&4?.5:-.5)*h,z+u*s+v*k])}
  for(let f=0;f<6;f++){const k=shade[f],r=co[0]*k,g=co[1]*k,b=co[2]*k;for(const i of tri){const p=corners[faces[f][i]];verts.push(p[0],p[1],p[2],r,g,b)}}
 }
 function gem(x,y,z,rx,ry,rz,hex,a=0){
   const co=rgb(hex),c=Math.cos(a),s=Math.sin(a);const pts=[];if(software)meshes.push({x,y,z,r:Math.max(rx,ry,rz),i:verts.length,n:2160,stride:18,layer:2});
   for(let j=0;j<=6;j++)for(let i=0;i<10;i++){const p=j*Math.PI/6,t=i*Math.PI/5,u=Math.sin(p)*Math.cos(t)*rx,v=Math.sin(p)*Math.sin(t)*rz;pts.push([x+c*u-s*v,y+Math.cos(p)*ry,z+s*u+c*v,Math.max(.57,.86+.12*Math.cos(t+a)+.08*Math.cos(p))])}
   for(let j=0;j<6;j++)for(let i=0;i<10;i++){const n=j*10+i,q=j*10+(i+1)%10;for(const id of [n,q,n+10,q,q+10,n+10]){const p=pts[id];verts.push(p[0],p[1],p[2],co[0]*p[3],co[1]*p[3],co[2]*p[3])}}
 }
 const road=1800;
 box(900,-4,900,2060,7,2060,"#353d55");
 for(let axis=0;axis<2;axis++){const strip=(u,y,v,w,h,d,k)=>axis?box(v,y,u,d,h,w,k):box(u,y,v,w,h,d,k);for(let c=150;c<road;c+=300){for(let u=10;u<road;u+=33){if(Math.abs(((u+300)%300)-150)<51)continue;strip(u,.05,c,15,.18,2.3,"#ddaa61")}
 for(let i=0;i<7;i++){const u=i*300,lo=Math.max(0,u-92),hi=Math.min(road,u+92);strip((lo+hi)/2,.12,c-49,hi-lo,.24,2,"#8391a7");strip((lo+hi)/2,.12,c+49,hi-lo,.24,2,"#8391a7");
 for(const e of [lo+5,hi-5])if(e>8&&e<1792)for(let j=-33;j<36;j+=11)strip(e,.17,c+j,7,.24,4,"#8895a8")}}
 }
 const wall=["#3c5272","#4e4566","#385c69","#414b77"],light=["#5cf3ec","#ff84b9","#ffd396","#b7a6ff"];
 city.blocks.forEach(({x,y:z,w,h:d},i)=>{const X=x+w/2,Z=z+d/2,n=i%4,H=54+(i*39%114),W=w-8,D=d-8,A=W/2,B=D/2;
 box(X,1.7,Z,w+23,3.4,d+23,"#68748f");box(X,4,Z,w,8,d,"#26344c");box(X,H/2+4,Z,W,H,D,wall[n]);box(X,H+5.8,Z,W+3,4,D+3,"#697998");box(X,H+12,Z,W*.59,11,D*.6,"#536487");box(X-W*.12,H+20,Z+D*.13,19,7,16,"#8290ac");
 if(i%4===0){box(X,H+32,Z,2,31,2,"#6b849e");box(X,H+48,Z,5,3,5,"#ff799d")}
 for(let row=0;row<4;row++){const yy=14+row*(H-16)/4;for(const s of [-1,1])for(const j of [-1,0,1]){const tint=(i+row+j+5)%4<=1?light[n]:"#617998";box(X+j*W*.28,yy,Z+s*(B+.2),W*.18,4,1.4,tint);box(X+s*(A+.2),yy,Z+j*D*.28,1.4,4,D*.18,tint)}}
 for(const s of [-1,1]){box(X,H-2,Z+s*(B+.5),W*.8,2.3,1.5,light[n]);box(X+s*(A+.5),H-2,Z,1.5,2.3,D*.8,light[n])}
 const lx=X+A+7,lz=Z+B+7;box(lx,9,lz,1.7,18,1.7,"#8498aa");box(lx,18,lz,6,2.8,6,"#f5dfb7");
 if(i%3===1)for(const s of [-1,1]){box(X+s*32,4,Z+B+7,10,8,12,"#6f5f66");gem(X+s*32,12,Z+B+7,7,10,7,"#399487")}
 });

// Tian'anmen-inspired plaza; original stylized geometry, not a street map.
box(750,.12,598,497,.24,185,"#a6a2ae");
box(750,.13,826,459,.24,120,"#a49da9");
for(let x=522;x<=978;x+=24)for(const z of [779,803,827,851,875])box(x,.28,z,22,.05,21,((x+z)%3===0)?"#a8a1ab":"#b0a9b1");
box(750,3,624,348,6,104,"#a8a1a2");box(750,6.2,632,329,4.8,89,"#bcb0a9");
box(750,22,622,318,33,69,"#a94340");
box(750,39,622,329,4.5,75,"#d1b6a4");
for(let i=-2;i<=2;i++){
 const x=750+i*47,w=i?15:22;
 box(x,14,657.1,w,19,1.4,"#472c35");
 gem(x,23.1,657.5,w/2,6,.56,"#472c35");
}
box(750,44,657.8,29,35,2.8,"#cbb484");
box(750,57,628,177,25,51,"#a6403b");
for(let i=-5;i<=5;i++){
  const x=750+i*15;
  box(x,56,655,3.6,23,3.8,"#e06c56");
  if(i<5)box(x+7,57.5,654.2,9,12,1.9,"#57352d");
}
box(750,54,657,187,1.9,3.6,"#db9e65");
for(let i=0;i<9;i++)box(750,67+i*1.21,628,209-i*4,1.3,67-i*5.2,["#df9c46","#f2b454","#cb7932"][i%3]);
box(750,82,628,137,16,38,"#a74742");
for(let i=-4;i<=4;i++){box(750+i*13,84,647,3.1,14,3,"#df6a53");if(i<4)box(756+i*13,84,646.3,7,8,1.2,"#67372d");}
for(let i=0;i<12;i++)box(750,90+i*1.16,628,172-i*4.9,1.23,57-i*4.1,["#e9a54e","#f7bb58","#b97434"][i%3]);
box(750,104,628,116,2.5,3.7,"#f7ba53");
for(const s of [-1,1]){box(750+s*87,70,628,21,3,63,"#ebb25b");box(750+s*73,94,628,23,3,50,"#fbc361");box(750+s*86,94.7,628,4,3.6,41,"#e3a259");}

for(const x of [563,589,616,884,911,937]){box(x,14,687,1.4,28,1.4,"#e0d5cf");box(x+7,24,687,14,7.2,.8,"#d64240");box(x+3.7,26,687.5,1.8,1.4,.15,"#f5d27d");}
const staticCount=verts.length/6,staticMeshes=meshes,staticData=new Float32Array(verts);if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);gl.bufferData(gl.ARRAY_BUFFER,staticData,gl.STATIC_DRAW)}verts=[];meshes=[];

let textureProgram,photoP,photoUV,photoVP,photoBuf,photoTex; if(gl){textureProgram=gl.createProgram();
function pShader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(textureProgram,s)}
pShader(gl.VERTEX_SHADER,"attribute vec3 point;attribute vec2 texcoord;uniform mat4 vp;varying vec2 tex;void main(){gl_Position=vp*vec4(point,1.0);tex=texcoord;}");
pShader(gl.FRAGMENT_SHADER,"precision mediump float;uniform sampler2D photo;varying vec2 tex;void main(){gl_FragColor=texture2D(photo,tex);}");
gl.linkProgram(textureProgram);
if(!gl.getProgramParameter(textureProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(textureProgram));
photoP=gl.getAttribLocation(textureProgram,"point");photoUV=gl.getAttribLocation(textureProgram,"texcoord");photoVP=gl.getUniformLocation(textureProgram,"vp");photoBuf=gl.createBuffer();photoTex=gl.createTexture();
gl.bindBuffer(gl.ARRAY_BUFFER,photoBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([737,27.6,659.4,0,.78,763,27.6,659.4,1,.78,763,60.4,659.4,1,0,737,27.6,659.4,0,.78,763,60.4,659.4,1,0,737,60.4,659.4,0,0]),gl.STATIC_DRAW);}
const img=new Image();let photoloaded=false;img.onload=()=>{
if(gl){gl.bindTexture(gl.TEXTURE_2D,photoTex);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}photoloaded=true;surface.dataset.portrait="loaded";
};img.onerror=()=>{surface.dataset.portrait="unavailable";};img.src="/assets/game-xi-portrait.jpg";
function drawPhoto(m){if(!photoloaded)return;gl.useProgram(textureProgram);gl.uniformMatrix4fv(photoVP,false,m);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,photoTex);gl.bindBuffer(gl.ARRAY_BUFFER,photoBuf);gl.enableVertexAttribArray(photoP);gl.enableVertexAttribArray(photoUV);gl.vertexAttribPointer(photoP,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(photoUV,2,gl.FLOAT,false,20,12);gl.drawArrays(gl.TRIANGLES,0,6)}

 function car(p,paint,light="#deff9c",police=false,t=0){
  const a=p.a||0,c=Math.cos(a),s=Math.sin(a),part=(u,y,v,w,h,d,k)=>box(p.x+u*c-v*s,y,p.y+u*s+v*c,w,h,d,k,a);
  part(0,.12,0,42,.18,21,"#1b2335");
  for(const u of [-11,11])for(const v of [-8,8]){part(u,3.3,v,6.6,6.4,3.7,"#161b28");part(u,3.3,v*1.19,3.9,3.9,.45,"#8298ac")}
  part(0,4.9,0,39,3.5,16.5,"#253850");part(0,7.1,0,38,3.8,16.7,paint);part(14,9,0,10,2,15.6,paint);part(-2,10,0,16,5.1,13.8,"#213a55");part(-3,13,0,12,1.7,12.7,paint);part(-3,14,0,11,.35,1.6,light);
  part(-16,11,0,3,1.1,17,paint);for(const v of [-5.7,5.7]){part(-19.2,7.2,v,1,2.1,4.2,"#ff5068");part(19.2,7.2,v,1,2.1,4.2,"#faffde")}
  part(-19.7,5,0,1.1,1.9,6,"#f1e8c8");
  if(police)for(const v of [-3.2,3.2])part(-2,14.8,v,4,1.9,5,((Math.floor(t*6)%2)^(v<0))?"#ff406b":"#48d8ff");
 }
 function person(p,t){
  const a=p.a,c=Math.cos(a),s=Math.sin(a),gait=Math.min(1,Math.abs(p.v)/70)*Math.sin(t*11)*1.7;
  const part=(u,y,v,w,h,d,k)=>box(p.x+u*c-v*s,y,p.y+u*s+v*c,w,h,d,k,a);
  const round=(u,y,v,w,h,d,k)=>gem(p.x+u*c-v*s,y,p.y+u*s+v*c,w,h,d,k,a);
  part(0,.1,0,9,.16,8,"#222c40");
  for(const side of [-1,1]){part(side*gait,4,side*1.65,2.7,6.4,2.6,"#5b603e");part(side*gait+.55,1.05,side*1.65,3.85,2,2.55,"#2c2c2a");part(-side*gait*.7,9,side*3.45,2,5.6,1.9,"#6d7353");part(-side*gait*.75,6.3,side*3.55,1.5,1.6,1.55,"#dba982");part(1.8,12,side*2.24,1.4,.7,1.05,"#ba9863")}
  part(0,9.5,0,4.1,6.4,5.3,"#777d55");part(2.13,8.4,0,.3,1.15,5.25,"#504931");part(2.37,8.4,0,.25,.83,1.1,"#d5b272");part(.2,12.67,0,3,1.2,3.85,"#5b6243");
  round(.03,15.03,0,1.83,2.52,1.93,"#d8ac87");
  for(const side of [-1,1]){round(.05,14.86,side*1.82,.47,.76,.42,"#c58e6e");part(1.65,15.37,side*.69,.22,.27,.64,"#342a27");part(1.59,15.64,side*.7,.2,.24,.72,"#5a4335");part(1.82,14.22,side*.4,.23,.35,.69,"#44362c")}
  round(1.63,14.78,0,.53,.66,.41,"#cf9c74");
 }
 function marker(state,t){if(state.phase!=="playing")return;const {x,y:z}=state.target,k=state.heat?"#ffe27c":"#6affdd";for(let i=0;i<20;i++){const a=(i+.5)*Math.PI/10;box(x+Math.cos(a)*43,1,z+Math.sin(a)*43,14.4,1.6,3.8,k,a+Math.PI/2)}
 box(x,34,z,1.7,61,1.7,k);gem(x,66+Math.sin(t*3)*4,z,6,8,6,k,t*1.4);box(x,14,z,9,10,9,k,t*1.4);
 }

 function paintCPU(m,W,H){
  ctx.clearRect(0,0,W,H);const hw=W/2,hh=H/2,q=[];
  const trans=(x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[3]*x+m[7]*y+m[11]*z+m[15]];
  function clip(p){const out=[];for(let n=0;n<p.length;n++){const a=p[n],b=p[(n+1)%p.length],ai=a[2]>=2,bi=b[2]>=2;if(ai)out.push(a);if(ai!==bi){const t=(2-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,2])}}return out}
  const screen=p=>[hw+p[0]/p[2]*hw,hh-p[1]/p[2]*hh];
  function gather(items,data){
   for(const o of items){const cc=trans(o.x,o.y,o.z),rr=o.r;if(cc[2]+rr<2||cc[2]-rr>840||Math.abs(cc[0])>cc[2]+rr*3||Math.abs(cc[1])>cc[2]+rr*3)continue;
    for(let i=o.i;i<o.i+o.n;i+=o.stride){
     const indices=o.stride===36?[i,i+6,i+12,i+30]:[i,i+6,i+12];
     let p=indices.map(j=>trans(data[j],data[j+1],data[j+2]));if(p.some(v=>v[2]<2))p=clip(p);if(p.length<3)continue;
     const s=p.map(screen);if(s.every(v=>v[0]<0)||s.every(v=>v[0]>W)||s.every(v=>v[1]<0)||s.every(v=>v[1]>H))continue;
     const d=p.reduce((v,k)=>v+k[2],0)/p.length,f=Math.max(0,Math.min(.8,(d-340)/950));
     const ink=[.255,.28,.39].map((v,k)=>Math.round(255*(v*f+data[i+3+k]*(1-f))));
     q.push({s,ink:"rgb("+ink.join(",")+")",d,layer:o.layer});
    }
   }
  }
  gather(staticMeshes,staticData);gather(meshes,verts);
  if(photoloaded){const p=[[737,60.4,659.4],[763,60.4,659.4],[737,27.6,659.4],[763,27.6,659.4]].map(k=>trans(...k));
   if(p.every(k=>k[2]>3))q.push({photo:true,p,layer:2,d:p.reduce((a,v)=>a+v[2],0)/4-2});
  }
  q.sort((a,b)=>a.layer-b.layer||b.d-a.d);
  for(const g of q){
   if(g.photo){
    const [ul,ur,dl,dr]=g.p, sourceH=img.naturalHeight*.78,strips=14;
    for(let j=0;j<strips;j++){const t=j/strips,t1=(j+1)/strips,lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),A=screen(lerp(ul,ur,t)),B=screen(lerp(ul,ur,t1)),C=screen(lerp(dl,dr,t));
      if(Math.hypot(C[0]-A[0],C[1]-A[1])<.4)continue;
      const D=screen(lerp(dl,dr,t1));
      ctx.save();ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.lineTo(...D);ctx.lineTo(...C);ctx.closePath();ctx.clip();ctx.transform(B[0]-A[0],B[1]-A[1],C[0]-A[0],C[1]-A[1],A[0],A[1]);ctx.drawImage(img,img.naturalWidth*t,0,img.naturalWidth/strips,sourceH,0,0,1.004,1.002);ctx.restore();
    }continue;
   }
   ctx.fillStyle=g.ink;ctx.beginPath();ctx.moveTo(...g.s[0]);for(let i=1;i<g.s.length;i++)ctx.lineTo(...g.s[i]);ctx.closePath();ctx.fill();
  }
 }
 function bind(buf){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12)}
 let yaw=null,lenSmooth=88;const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
 function render(p,parked,traffic,pursuers,state,t,front,dt,blocked){
  const ratio=Math.min(1.5,devicePixelRatio||1),W=Math.max(1,Math.min(1440,Math.round(surface.clientWidth*ratio))),H=Math.max(1,Math.min(930,Math.round(surface.clientHeight*ratio)));
  if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
  const desired=p.a+(front?Math.PI:0);if(yaw===null||still)yaw=desired;else yaw+=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw))*(1-Math.exp(-Math.max(.016,dt)*7));
  const fx=Math.cos(yaw),fz=Math.sin(yaw),want=p.inCar?92:60,head=p.inCar?9:13,h=p.inCar?42:27;
  let allowed=want;for(let d=8;d<=want;d+=4){if(blocked(p.x-fx*d,p.y-fz*d,3)){allowed=Math.max(7,d-5);break}}
  lenSmooth=Math.min(allowed,lenSmooth+(allowed-lenSmooth)*(1-Math.exp(-Math.max(.016,dt)*6)));
  const eye=[p.x-fx*lenSmooth,h+(want-lenSmooth)*.12,p.y-fz*lenSmooth],target=[p.x+fx*(front?0:p.inCar?63:48),head,p.y+fz*(front?0:p.inCar?63:48)];
  const camera=vp(eye,target,W/H);
  if(gl){gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(matrix,false,camera);bind(staticBuf);gl.drawArrays(gl.TRIANGLES,0,staticCount)}
  verts=[];meshes=[];for(const q of traffic)car(q,q.color,"#f6d9ad");for(const q of pursuers)car(q,"#566d9c","#fff2c0",true,t);if(parked)car(parked,"#19d4b3");if(p.inCar)car(p,"#19d4b3");else person(p,t);
  marker(state,t);if(gl){bind(dynBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);drawPhoto(camera)}else paintCPU(camera,W,H);
 }
 return{render,surface,backend:gl?"webgl":"software3d",reset(){yaw=null;lenSmooth=88}}
}
const $=id=>document.getElementById(id), city=createCity(), drive=createDriving(), audio=createAudio(), radar=$("radar").getContext("2d");
const scene=$("game");let world;try{world=create3D(scene,city)}catch(e){console.error(e)}
(world?.surface||scene).dataset.renderer=world?.backend||"unavailable";(world?.surface||scene).addEventListener("webglcontextlost",e=>{e.preventDefault();setMode("unavailable")});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), keymap={KeyW:"up",ArrowUp:"up",KeyA:"left",ArrowLeft:"left",KeyS:"down",ArrowDown:"down",KeyD:"right",ArrowRight:"right",Space:"brake"}, held=new Set(), touches=new Map();
const traffic=Array.from({length:12},(_,i)=>({a:(i%4)*Math.PI/2,line:150+300*(i%6),off:(i*231+145)%1800,x:0,y:0,color:["#b278a6","#dc9961","#7795bb","#a8a371"][i%4]}));
let p,parked,m,pursuit,clock=0,last=0,mode="ready",front=false;
function reset(){p={x:580,y:774,a:-.15,v:0,inCar:false};parked={x:595,y:750,a:0,v:0,inCar:true};m=createMission();pursuit=createPursuit();clock=0;front=false;world?.reset();updateHud()}
function blocked(x,y,r){if(x<r||y<r||x>city.size-r||y>city.size-r)return true;return [...city.blocks,city.gate].some(b=>{const a=x-clamp(x,b.x,b.x+b.w),d=y-clamp(y,b.y,b.y+b.h);return a*a+d*d<r*r})}
function inOut(){front=false;if(mode!=="play")return;if(!p.inCar){if(parked&&Math.hypot(p.x-parked.x,p.y-parked.y)<48){Object.assign(p,parked,{inCar:true});parked=null}return}
if(Math.abs(p.v)>55)return;for(const side of [1,-1]){const x=p.x-Math.sin(p.a)*24*side,y=p.y+Math.cos(p.a)*24*side;if(!blocked(x,y,8)){parked={...p,v:0};Object.assign(p,{x,y,v:0,inCar:false});return}}}
function updateHud(){const s=m.state;const range=Math.hypot(s.target.x-p.x,s.target.y-p.y);$("progress").textContent="路线 0"+s.stage+" / 04";$("objective").textContent=s.label;$("range").textContent=s.phase==="playing"?"· "+Math.round(range)+" m":"";const bearing=Math.atan2(s.target.y-p.y,s.target.x-p.x)-p.a;$("bearing").style.transform="rotate("+bearing+"rad)";$("heat").textContent="★".repeat(s.heat)+"☆".repeat(3-s.heat);$("timer").textContent=Math.ceil(s.time)+" 秒"}

function setMode(next){mode=next;held.clear();touches.clear();document.querySelectorAll(".pressed").forEach(b=>b.classList.remove("pressed"));$("overlay").hidden=next==="play";$("mobile").hidden=next!=="play";
if(next==="play"){$("start").blur();return}
if(next==="unavailable"){$("chapter").textContent="第三人称 3D";$("headline").textContent="无法启动 3D";$("intro").textContent="检查浏览器的 WebGL 或图形加速设置，再重新加载。";$("start").textContent="重新加载"}
else if(next==="pause"){$("chapter").textContent="MIDNIGHT COURIER / 暂停";$("headline").textContent="暂停";$("intro").textContent="车还在原地。准备好了就继续。";$("start").textContent="继续配送"}
else if(next==="win"||next==="lose"){let record=0;try{record=+localStorage.getItem("navilee-courier-best-v1")||0;if(m.state.score>record){record=m.state.score;localStorage.setItem("navilee-courier-best-v1",String(record))}}catch{}$("chapter").textContent="MIDNIGHT COURIER / 结算";$("headline").textContent=m.state.label;$("intro").textContent="本局 "+m.state.score+" 分 · 最高 "+record+" 分";$("start").textContent="再来一局"}
audio.update({v:0,inCar:false},0)}
function start(){if(!world||mode==="unavailable"){location.reload();return}audio.unlock();if(mode!=="pause")reset();setMode("play")}
$("start").addEventListener("click",start);$("pause").addEventListener("click",()=>{if(mode==="play")setMode("pause")});
$("sound").addEventListener("click",()=>{const on=audio.toggle();$("sound").textContent=on?"关闭音效":"开启音效";$("sound").setAttribute("aria-pressed",String(on))});
window.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.code==="Space"&&mode!=="play"&&e.target instanceof HTMLButtonElement)return;if(keymap[e.code]||["KeyF","KeyR","KeyP","KeyC","Escape"].includes(e.code)){e.preventDefault();if(keymap[e.code])held.add(e.code)}
if(!e.repeat&&world&&mode!=="unavailable"){if(e.code==="KeyC"){front=!front;world.reset()}if(e.code==="KeyF")inOut();if(e.code==="KeyR"){reset();setMode("play")}if(e.code==="KeyP"||e.code==="Escape"){if(mode==="play")setMode("pause");else if(mode==="pause")setMode("play")}}});
window.addEventListener("keyup",e=>held.delete(e.code));document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="play")setMode("pause")});window.addEventListener("blur",()=>{if(mode==="play")setMode("pause")});
document.querySelectorAll("[data-key]").forEach(b=>{b.addEventListener("pointerdown",e=>{e.preventDefault();if(mode!=="play")return;const k=b.dataset.key;if(k==="enter"){inOut();return}b.setPointerCapture(e.pointerId);touches.set(e.pointerId,k);b.classList.add("pressed")});for(const t of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(t,e=>{touches.delete(e.pointerId);if(![...touches.values()].includes(b.dataset.key))b.classList.remove("pressed")})});
function trafficAt(t){
 for(const car of traffic){const cs=Math.cos(car.a),sn=Math.sin(car.a),horizontal=Math.abs(cs)>.5,pos=(car.off+t*58)%1800,sgn=horizontal?cs:sn;
 if(horizontal){car.x=sgn>0?pos:1800-pos;car.y=car.line+sgn*30}else{car.x=car.line-sgn*30;car.y=sgn>0?pos:1800-pos}}
}
function drivingBlocked(x,y,r){
 const dx=Math.cos(p.a),dz=Math.sin(p.a);
 for(const offset of p.inCar?[-12,0,12]:[0]){
  const qx=x+offset*dx,qy=y+offset*dz,rr=p.inCar?10:r;
  if(blocked(qx,qy,rr))return true;
  for(const o of parked?[...traffic,parked]:traffic){
   const a=Math.cos(o.a),b=Math.sin(o.a),u=(qx-o.x)*a+(qy-o.y)*b,v=-(qx-o.x)*b+(qy-o.y)*a;
   const rx=Math.max(0,Math.abs(u)-17),rz=Math.max(0,Math.abs(v)-8);
   if(rx*rx+rz*rz<rr*rr)return true;
  }
 }return false
}
function draw(dt){
 if(!world||mode==="unavailable")return;
 world.render(p,parked,traffic,pursuit.cars,m.state,clock,front,dt,blocked);
 const c=radar,t=m.state.target,S=112/1800;
 c.clearRect(0,0,112,112);c.strokeStyle="#69829b88";c.beginPath();for(let x=150;x<1800;x+=300){c.moveTo(x*S,0);c.lineTo(x*S,112);c.moveTo(0,x*S);c.lineTo(112,x*S)}c.stroke();
 c.fillStyle="#cb625d";c.fillRect(city.gate.x*S,city.gate.y*S,city.gate.w*S,city.gate.h*S);
 for(const [q,ink,r] of [[t,"#ffdc79",3.5],[p,"#80ffcf",3.5],...pursuit.cars.map(v=>[v,"#ff6682",2.1])]){c.fillStyle=ink;c.beginPath();c.arc(q.x*S,q.y*S,r,0,7);c.fill()}
 if(!p.inCar&&parked&&mode==="play"&&Math.hypot(p.x-parked.x,p.y-parked.y)<48)$("objective").textContent="按 F 上车 · "+m.state.label;
}
function tick(ts){const dt=Math.min(.05,(ts-last)/1000);last=ts;
if(mode==="play"){clock+=dt;const input={};for(const k of held)input[keymap[k]]=true;for(const k of touches.values())input[k]=true;trafficAt(clock);drive.step(p,input,dt,drivingBlocked);const s=m.state,score=s.score;const hit=pursuit.step(p,s.heat,dt,blocked,clock);m.step(p,dt,hit);if(s.phase!=="playing"){audio.cue(s.phase);setMode(s.phase==="won"?"win":"lose")}else if(s.score!==score)audio.cue("pickup");updateHud();audio.update(p,s.heat);}
draw(dt);requestAnimationFrame(tick)}
reset();trafficAt(0);if(!world)setMode("unavailable");requestAnimationFrame(tick);
