// Satwa laut yang muncul pada waktu acak: lumba-lumba, paus biru, ikan terbang, dan burung laut.
import * as T from 'three';
import {U,fix} from './common.js';
import {SV2,SF} from './water.js';
const R=(a,b)=>a+Math.random()*(b-a),ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const G0=9.81;
// ---------- pembentuk mesh: badan dari cincin, sirip dari penampang ----------
class Geo{constructor(){this.p=[];this.c=[];this.i=[]}
  rings(rs,n,col){const b=this.p.length/3;for(const r of rs)for(let k=0;k<n;k++){const a=k/n*Math.PI*2,s=Math.sin(a),c=Math.cos(a),x=r[0],y=r[1]+s*(s>0?r[3]:r[4]),z=c*r[2];this.p.push(x,y,z);this.c.push(...col(x,s,z,k/n))}
    for(let j=0;j<rs.length-1;j++)for(let k=0;k<n;k++){const a=b+j*n+k,e=b+j*n+(k+1)%n;this.i.push(a,a+n,e,e,a+n,e+n)}
    for(const j of[0,rs.length-1]){const c=this.p.length/3,r=rs[j];this.p.push(r[0],r[1],0);this.c.push(...col(r[0],0,0,0));for(let k=0;k<n;k++){const a=b+j*n+k,e=b+j*n+(k+1)%n;j?this.i.push(a,c,e):this.i.push(a,e,c)}}return this}
  // tiap penampang: [titik depan, titik belakang, tebal]; ax = sumbu tebal (1=y, 2=z)
  fin(ss_,ax,col){const b=this.p.length/3;for(const[L,B,t]of ss_)for(const[f,s]of[[0,0],[.28,1],[.62,.7],[1,0],[.62,-.7],[.28,-1]]){const q=[0,1,2].map(k=>L[k]+(B[k]-L[k])*f);q[ax]+=s*t/2;this.p.push(...q);this.c.push(...col(q[0],q[1],q[2],f))}
    const m=6;for(let j=0;j<ss_.length-1;j++)for(let k=0;k<m;k++){const a=b+j*m+k,e=b+j*m+(k+1)%m;this.i.push(a,e,a+m,e,e+m,a+m)}return this}
  build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();return g}}
// haluskan profil badan dengan interpolasi Catmull-Rom
function dense(r,n){const o=[];for(let i=0;i<=n;i++){const u=i/n*(r.length-1),j=Math.min(r.length-2,u|0),t=u-j,a=r[Math.max(0,j-1)],b=r[j],c=r[j+1],d=r[Math.min(r.length-1,j+2)];o.push(b.map((_,k)=>{const v=.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);return k>1?Math.max(.004,v):v}))}return o}
const mir=f=>[f(1),f(-1)];
const lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function dolphin(){const g=new Geo(),D=[.045,.055,.068],M=[.17,.19,.21],W=[.62,.6,.56];
  g.rings(dense([[1.25,-.03,.012,.012,.012],[1.2,-.03,.035,.03,.03],[1.08,-.02,.05,.042,.045],[1.02,0,.078,.09,.07],[.92,.02,.13,.15,.13],[.75,.02,.19,.2,.19],[.5,.01,.235,.25,.24],[.2,0,.25,.27,.26],[-.1,0,.235,.25,.25],[-.4,.01,.19,.2,.2],[-.7,.02,.12,.14,.14],[-.95,.02,.06,.09,.09],[-1.12,.02,.028,.05,.05],[-1.24,.02,.008,.016,.016]],40),18,(x,s)=>{const w=.12*Math.sin(x*3.2+.6);return s>.35+w?D:s>-.25+w?lerp3(M,D,ss(-.25+w,.35+w,s)):lerp3(W,M,ss(-.6+w,-.25+w,s))});
  const d=()=>D;g.fin([[[.14,.22,0],[-.26,.17,0],.05],[[-.02,.36,0],[-.25,.31,0],.035],[[-.16,.45,0],[-.27,.42,0],.018],[[-.27,.505,0],[-.31,.495,0],.004]],2,d);
  for(const s of[1,-1]){g.fin([[[.64,-.12,.16*s],[.42,-.13,.17*s],.05],[[.54,-.2,.31*s],[.36,-.21,.32*s],.032],[[.34,-.29,.46*s],[.28,-.29,.46*s],.006]],1,d);g.fin([[[-1,.02,0],[-1.2,.02,0],.06],[[-1.1,.02,.14*s],[-1.23,.02,.12*s],.035],[[-1.22,.02,.27*s],[-1.3,.02,.26*s],.018],[[-1.33,.02,.36*s],[-1.355,.02,.36*s],.004]],1,d)}
  return g.build()}
function whale(){const g=new Geo(),n=(x,z)=>Math.sin(x*1.9+z*2.3)*Math.sin(x*.83-z*1.7+1)+.6*Math.sin(x*4.7+z*3.1)*Math.sin(z*5.3-x*2.9)+.35*Math.sin(x*11+z*7);
  const base=(x,s,z)=>{const m=ss(.1,.9,n(x,z+s*2)),c=lerp3([.062,.098,.128],[.15,.215,.25],m*.7);if(s<-.25&&x>-1){const gr=.8+.2*Math.sign(Math.sin(Math.atan2(z,-s)*34));return lerp3(c,[.33*gr,.42*gr,.46*gr],ss(-.25,-.7,s)*.7)}return c};
  g.rings(dense([[12.5,-.35,.12,.08,.2],[12.25,-.32,.55,.2,.5],[11.4,-.3,1.02,.4,1],[10,-.25,1.38,.62,1.5],[8.4,-.1,1.58,.98,1.8],[7.4,0,1.68,1.24,1.9],[5,0,1.8,1.46,1.95],[2,0,1.85,1.6,1.8],[-1,0,1.75,1.6,1.6],[-4,.05,1.45,1.42,1.35],[-6.5,.1,1.05,1.12,1.1],[-8.5,.15,.65,.82,.8],[-10,.2,.36,.54,.52],[-11.2,.2,.2,.27,.26],[-11.9,.2,.06,.08,.08]],96),40,(x,s,z)=>base(x,s,z));
  const c=(x,y,z)=>lerp3(base(x,.5,z),[.05,.08,.1],.4);
  g.rings([[7.9,1.1,.05,.08,.1],[7.6,1.16,.3,.2,.1],[7.1,1.22,.36,.2,.1],[6.6,1.24,.1,.1,.1]],10,(x,s,z)=>base(x,1,z));
  g.fin([[[-5.6,1.18,0],[-6.8,1.0,0],.22],[[-6.1,1.5,0],[-6.75,1.3,0],.12],[[-6.55,1.72,0],[-6.8,1.64,0],.02]],2,c);
  for(const s of[1,-1]){g.fin([[[6.3,-1.05,1.3*s],[5.0,-1.1,1.4*s],.34],[[5.4,-1.6,2.6*s],[4.3,-1.65,2.6*s],.22],[[3.7,-2.15,3.8*s],[3.3,-2.15,3.8*s],.04]],1,c);g.fin([[[-10.6,.2,0],[-12.1,.2,0],.4],[[-11.2,.2,1.1*s],[-12.35,.2,1.0*s],.26],[[-12.1,.2,2.3*s],[-12.8,.2,2.2*s],.13],[[-13.0,.2,3.4*s],[-13.2,.2,3.4*s],.03]],1,c)}
  return g.build()}
function flyfish(){const g=new Geo(),B=[.03,.07,.2],S=[.62,.68,.74];
  g.rings(dense([[.5,0,.008,.008,.008],[.46,0,.03,.03,.03],[.36,0,.055,.06,.06],[.18,0,.065,.075,.075],[-.05,0,.06,.068,.07],[-.25,0,.04,.05,.05],[-.4,0,.018,.03,.03],[-.47,0,.006,.02,.02]],20),12,(x,s)=>s>.15?B:s>-.25?lerp3(S,B,ss(-.25,.15,s)):S);
  const w=(x,y,z)=>lerp3([.12,.2,.36],[.5,.62,.74],ss(.05,.5,Math.abs(z)));
  for(const s of[1,-1]){g.fin([[[.24,.03,.05*s],[.08,.03,.05*s],.012],[[.2,.045,.26*s],[-.08,.04,.26*s],.006],[[.06,.05,.48*s],[-.16,.045,.44*s],.004],[[-.1,.05,.62*s],[-.16,.05,.6*s],.002]],1,w);g.fin([[[-.12,-.03,.04*s],[-.22,-.03,.04*s],.008],[[-.22,-.03,.2*s],[-.3,-.03,.18*s],.003]],1,w)}
  g.fin([[[-.4,0,0],[-.46,0,0],.012],[[-.52,.07,0],[-.56,.06,0],.006],[[-.62,.13,0],[-.64,.125,0],.002]],2,()=>B);g.fin([[[-.4,0,0],[-.46,0,0],.012],[[-.54,-.1,0],[-.59,-.09,0],.006],[[-.68,-.2,0],[-.71,-.195,0],.002]],2,()=>B);return g.build()}
function gull(){const g=new Geo(),W=[.86,.87,.88],Gy=[.36,.4,.45],K=[.03,.03,.035],O=[.85,.42,.05];
  g.rings(dense([[.36,.02,.005,.006,.006],[.31,.02,.014,.014,.014],[.27,.03,.034,.036,.034],[.21,.025,.042,.044,.04],[.13,.01,.055,.05,.05],[0,0,.07,.06,.065],[-.14,.005,.055,.045,.05],[-.26,.012,.03,.02,.02],[-.32,.014,.012,.008,.008]],18),12,x=>x>.29?O:W);
  const w=(x,y,z,f)=>{const a=Math.abs(z);return a>.68?K:f<.12&&a<.6?W:lerp3(Gy,K,ss(.56,.7,a))};
  for(const s of[1,-1])g.fin([[[.11,.03,.04*s],[-.09,.03,.05*s],.03],[[.15,.03,.2*s],[-.07,.025,.21*s],.022],[[.17,.03,.36*s],[-.03,.025,.36*s],.016],[[.1,.03,.55*s],[-.05,.026,.54*s],.01],[[-.02,.03,.74*s],[-.09,.028,.72*s],.006],[[-.13,.03,.88*s],[-.15,.03,.87*s],.002]],1,w);
  g.fin([[[-.24,.015,-.085],[-.4,.012,-.11],.006],[[-.22,.016,0],[-.42,.014,0],.01],[[-.24,.015,.085],[-.4,.012,.11],.006]],1,()=>W);return g.build()}
// ---------- deformasi di vertex shader: lengkung badan, kibasan ekor, kepakan sayap ----------
const DEF=`attribute vec4 an;
void deform(inout vec3 p,inout vec3 n){
#ifdef WING
 float s=p.z<0.?-1.:1.,r=abs(p.z)-.05;if(r>0.&&p.x>-.2){float a=an.w*sin(an.x)+.1,b=an.w*.95*sin(an.x-1.)-.12,i=min(r,.31),o=max(r-.31,0.);p.y+=i*sin(a)+o*sin(b);p.z=s*(.05+i*cos(a)+o*cos(b));float t=o>0.?b:a;n=vec3(n.x,n.y*cos(t),n.z-s*n.y*sin(t));}
#endif
#ifdef FISH
 float s=p.z<0.?-1.:1.,r=abs(p.z)-.05;if(r>0.){p.z=s*(.05+r*an.w);p.x-=r*(1.-an.w)*.9;p.y+=r*.16*an.w+r*.05*sin(an.x*.6);}
 p.z+=an.y*sin(an.x+p.x*5.)*smoothstep(.1,-.6,p.x);
#else
#ifndef WING
 p.y+=an.y*LEN*sin(an.x+p.x*4.2/LEN)*pow(clamp(.5-p.x/LEN,0.,1.),2.);
#endif
#endif
 float k=an.z;if(abs(k)>1e-4){float a=k*p.x,c=cos(a),q=sin(a);p=vec3(q/k-p.y*q,(1.-c)/k+p.y*c,p.z);n=vec3(n.x*c-n.y*q,n.x*q+n.y*c,n.z);}
}`;
function herd(geo,n,mat,def,len=1){mat.defines={...mat.defines,[def]:1,LEN:len.toFixed(2)};mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+DEF).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 dp=vec3(position);deform(dp,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=dp;')};mat.customProgramCacheKey=()=>'fauna'+def;
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.visible=false;m.an=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);geo.setAttribute('an',m.an);m.instanceMatrix.setUsage(T.DynamicDrawUsage);return m}
const wet=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:0,side:T.DoubleSide,...o});
const M4=new T.Matrix4(),F=new T.Vector3(),Rt=new T.Vector3(),Up=new T.Vector3(),UP=new T.Vector3(0,1,0),HID=new T.Matrix4().makeScale(0,0,0).setPosition(0,-500,0);
function put(m,i,x,y,z,head,pitch,roll,sc,a,b,c,d){F.set(Math.cos(head)*Math.cos(pitch),Math.sin(pitch),Math.sin(head)*Math.cos(pitch));Rt.crossVectors(F,UP).normalize();Up.crossVectors(Rt,F);if(roll){const co=Math.cos(roll),si=Math.sin(roll),r=Rt.clone();Rt.multiplyScalar(co).addScaledVector(Up,-si);Up.multiplyScalar(co).addScaledVector(r,si)}
  M4.makeBasis(F.multiplyScalar(sc),Up.multiplyScalar(sc),Rt.multiplyScalar(sc)).setPosition(x,y,z);m.setMatrixAt(i,M4);m.an.setXYZW(i,a,b,c,d)}
const hide=(m,i)=>m.setMatrixAt(i,HID);
// ---------- percikan sekali pakai ----------
const NP=3200;
class Splash{constructor(sea){const e=new T.InstancedBufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));e.setIndex([0,1,2,0,2,3]);this.a=['a0','a1','a2'].map((n,k)=>{const b=new T.InstancedBufferAttribute(new Float32Array(NP*4).fill(k?0:-1e4),4).setUsage(T.DynamicDrawUsage);e.setAttribute(n,b);return b});e.instanceCount=NP;this.X=U(0);
    this.mesh=new T.Mesh(e,new T.ShaderMaterial({uniforms:{...sea.s,seaX:this.X},vertexShader:fix(SV2),fragmentShader:fix(SF),depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.k=0;this.sea=sea;sea.scene.add(this.mesh)}
  emit(x,y,z,vx,vy,vz,life,size,grow,grav,drag){const i=this.k++%NP,s=this.sea;this.a[0].setXYZW(i,x+s.x,y,z,s.time);this.a[1].setXYZW(i,vx,vy,vz,life);this.a[2].setXYZW(i,size,grow,grav,drag);this.dirty=true}
  burst(x,z,y,n,up,out,size,hx=0,hz=0){for(let i=0;i<n;i++)if(i%9===0)this.emit(x+R(-.3,.3),y,z+R(-.3,.3),hx,up*R(.15,.5),hz,R(.6,1.1),size*R(1.6,2.6),2.4,.3,1.4);for(let i=0;i<n*2.4;i++){const a=R(0,6.283),r=Math.sqrt(Math.random())*out;this.emit(x+Math.cos(a)*r*.4,y,z+Math.sin(a)*r*.4,Math.cos(a)*r+hx,up*R(.3,1),Math.sin(a)*r+hz,R(.6,1.4),size*R(.25,.8),.8,1,.5)}}
  sync(){this.X.value=this.sea.x;if(this.dirty){for(const b of this.a)b.needsUpdate=true;this.dirty=false}}}
// ---------- kawanan ----------
const FIRST={bird:[5,12],dolphin:[14,28],fish:[26,50],whale:[45,85]},NEXT={bird:[40,100],dolphin:[50,120],fish:[40,100],whale:[110,230]};
export class Fauna{
  constructor(){this.g=new T.Group();this.on=true;this.t=0;this.at={};this.ev={};for(const k in FIRST)this.at[k]=R(...FIRST[k]);
    this.m={dolphin:herd(dolphin(),12,wet({roughness:.22}),'DOLPHIN',2.5),whale:herd(whale(),2,wet({roughness:.34}),'WHALE',25),fish:herd(flyfish(),26,wet({roughness:.28,metalness:.35}),'FISH'),bird:herd(gull(),28,wet({roughness:.8}),'WING')};for(const k in this.m)this.g.add(this.m[k])}
  bind(sea){this.sea=sea;this.sp=new Splash(sea);this.fo=sea.s.spl.value}
  surf(x,z){const s=this.sea.s,A=s.wAmp.value,w=s.wv.value,p=s.wph.value,b=s.bob.value;let y=0;for(let i=0;i<8;i++)y+=w[i].w*A*Math.sin(w[i].z*(w[i].x*x+w[i].y*z)+p[i]);return y+(b.x+b.y*x+b.z*z)*Math.exp(-(x*x+z*z)/42000)}
  foam(x,z,r,a){const f=this.fo[this.fk=((this.fk||0)+1)%8];f.set(x,z,r,a)}
  // titik di permukaan laut yang sedang terlihat kamera dan jauh dari lambung
  spot(cam,near,far,zmin){const v=new T.Vector3();for(let i=0;i<40;i++){v.set(R(-.62,.45),R(-.8,.45),.5).unproject(cam).sub(cam.position).normalize();if(v.y>-.01)continue;const d=-cam.position.y/v.y;if(d<near||d>far)continue;const x=cam.position.x+v.x*d,z=cam.position.z+v.z*d;if(Math.abs(z)<zmin&&Math.abs(x)<125)continue;return[x,z]}
    const s=cam.position.z<0?-1:1;return[R(-60,70),s*(zmin+R(4,20))]}
  call(k,cam=this.cam){this.ev[k]=this['new_'+k](cam);this.ev[k].t=0}
  update(dt,cam,kn,water,lit){this.cam=cam;const w=water&&lit&&this.on;this.g.visible=lit&&this.on;for(const f of this.fo)f.w=0;this.sp.mesh.visible=w;if(!this.g.visible)return;const u=kn*.5144;this.t+=dt;
    for(const k in this.m){const sea=k!=='bird';if(sea&&!w){this.ev[k]=null;this.m[k].visible=false;continue}
      if(!this.ev[k]&&this.t>this.at[k]){if(sea&&this.berth){this.at[k]=this.t+R(8,20);continue}this.call(k,cam)}const e=this.ev[k],m=this.m[k];m.visible=!!e;if(!e)continue;
      if(dt>0||!e.drawn){e.t+=dt;e.drawn=1;this['run_'+k](e,m,dt,u);m.instanceMatrix.needsUpdate=m.an.needsUpdate=true}if(e.t>e.T){this.ev[k]=null;m.visible=false;this.at[k]=this.t+R(...NEXT[k])}}
    this.sp.sync()}
  // --- lumba-lumba: melompat beriringan di samping kapal ---
  new_dolphin(cam){const[x,z]=this.spot(cam,30,330,27),s=Math.sign(z)||1,n=7+Math.random()*6|0,T_=R(26,38),v=R(-1.6,2.2);return{T:T_,x:x-v*T_/2,z:Math.abs(z)<27?s*R(27,36):z,v,s,a:[...Array(n)].map((_,i)=>({dx:R(-13,13),dz:(i%4-1.5)*3.2+R(-1,1),per:R(3.4,4.8),ph:R(0,1),h:R(1.1,2.4),sc:R(.95,1.25),d:R(0,2.5),up:false}))}}
  leap(a,t){const q=t/a.per+a.ph,c=Math.floor(q),r=q-c,hs=(Math.sin((c+a.ph*17)*91.7)*43758.5)%1,big=Math.abs(hs)<.72,h=big?a.h:.42,A=2*Math.sqrt(2*h/G0)/a.per;if(r<A){const k=r/A;return h*4*k*(1-k)-.12}const k=(r-A)/(1-A);return-.12-1.75*Math.pow(Math.sin(Math.PI*k),.75)}
  run_dolphin(e,m,dt,u){for(let i=0;i<m.count;i++){const a=e.a[i];if(!a){hide(m,i);continue}const t=e.t-a.d,env=ss(0,3,t)*ss(e.T-1,e.T-5,e.t),S=7.2;if(t<0){hide(m,i);continue}
      const x=e.x+e.v*e.t+a.dx+Math.sin(e.t*.4+i)*1.2,z=e.z+a.dz+Math.sin(e.t*.3+i*2)*.8,sy=this.surf(x,z),f=q=>this.leap(a,q)-(1-env)*7,y=f(t),v0=(f(t+.05)-f(t-.05))/.1,v1=(f(t+.16)-f(t+.06))/.1,v2=(f(t-.06)-f(t-.16))/.1,p=q=>Math.max(-1,Math.min(1,Math.atan2(q,S))),pi=p(v0),kap=Math.max(-.42,Math.min(.3,(p(v1)-p(v2))/(.22*S)*.8));
      put(m,i,x,y+sy,z,.05*Math.sin(e.t*.5+i),pi,.12*Math.sin(e.t+i*3),a.sc,e.t*8+i,y>0?.025:.055,kap/a.sc,0);
      const up=y>0;if(dt>0&&up!==a.up){a.up=up;const nx=x+(up?.9:1.1);this.sp.burst(nx,z,sy,up?14:24,up?2.2:3.4,up?1.3:2,.13,-u+S*.35);this.foam(nx,z,1.3,.55)}}}
  // --- paus biru: naik, menyembur beberapa kali, lalu menyelam dengan ekor terangkat ---
  new_whale(cam){const u=this.sea.s.U.value,rel=Math.max(-3.2,-u*.45),T_=52,[x,z]=this.spot(cam,90,430,58),s=Math.sign(z)||1;const a=[{dx:0,dz:0,sc:1,d:0}];if(Math.random()<.35)a.push({dx:-9,dz:s*9,sc:.5,d:1.6});return{T:T_,x:x-rel*T_*.42,z:Math.abs(z)<58?s*R(58,85):z,v:rel,a}}
  run_whale(e,m,dt,u){for(let i=0;i<m.count;i++){const a=e.a[i];if(!a){hide(m,i);continue}const t=e.t-a.d,c=a.sc,x=e.x+e.v*e.t+a.dx,z=e.z+a.dz,sy=this.surf(x,z)*.6;
      const Y=q=>{let y=-9;for(const s of[4,15,26]){const r=(q-s)/8;if(r>0&&r<1)y=Math.max(y,-9+8.55*Math.pow(Math.sin(Math.PI*r),.42))}y=Math.max(y,-9+5.4*ss(1,5,q)*ss(36,31,q));const w=q-37.5;if(w>0&&w<3)y=Math.max(y,-9+7.9*ss(0,3,w));if(w>=3)y=-1.1-ss(5,13,w)*11.5;return y},y=Y(t);
      const w=t-40.5,dv=ss(0,5,w),pi=w>0?-.86*dv:Math.max(-.2,Math.min(.24,Math.atan2(Y(t+.6)-Y(t-.6),1.2*5.2))),kap=w>0?-.034*Math.sin(Math.PI*Math.min(1,w/8)):-.008;
      put(m,i,x,y*c+sy,z,.03*Math.sin(t*.2),pi,.05*Math.sin(t*.5),c,t*1.5,w>0?.02:.03,kap/1,0);
      if(dt>0){for(const s of[6.3,17.3,28.3])if(t>s&&t<s+1.1){for(let k=0;k<(c>.8?7:3);k++){const sd=R(-1,1);this.sp.emit(x+7.4*c+R(-.2,.2),y*c+sy+1.5*c,z+sd*.15,-u*.25+R(-.8,.4),R(7,15)*c**.5,sd*1.3+R(-.5,.5),R(1.8,3.2),R(.3,.62)*c,3.2,.32,1.25)}}
        const top=y+1.5;if(top>0&&Math.random()<dt*22){const q=R(-5,8)*c;this.sp.burst(x+q,z+R(-1.6,1.6)*c,sy,2,1.1,1.4,.22,-u*.5)}if(top>0)this.foam(x-R(0,6)*c,z+R(-1.5,1.5)*c,2.2*c,.5*dt*6);
        if(w>4&&w<7.5&&Math.random()<dt*40)this.sp.burst(x-9*c+R(-1,1),z+R(-3,3)*c,sy+R(0,1.5),2,1.2,.8,.16,-u*.6)}}}
  // --- ikan terbang: keluar dari air, membentangkan sirip, meluncur, lalu masuk lagi ---
  new_fish(cam){const[x,z]=this.spot(cam,22,170,24),n=16+Math.random()*10|0,s=Math.sign(z)||1,h=s*R(.35,1.0);return{T:R(13,17),x,z,h,a:[...Array(n)].map((_,i)=>({w:0,d:(i%3)*R(2.6,4.2)+R(0,2.2),dx:R(-7,7),dz:R(-6,6),D:R(2.2,4.2),H:R(.8,1.9),hd:h+R(-.22,.22),v:R(11,15),sc:R(.62,.85),s:0}))}}
  run_fish(e,m,dt,u){for(let i=0;i<m.count;i++){const a=e.a[i],t=a?e.t-a.d:-9;if(!a||t<-.35||t>a.D+.35){hide(m,i);continue}
      const P=q=>q<0?-1.3*(q/-.35):q>a.D?-1.5*((q-a.D)/.35):a.H*Math.pow(Math.sin(Math.PI*Math.min(1,q/a.D)),.55)*(1-.18*Math.sin(q*2.3)),y=P(t),vv=(P(t+.04)-P(t-.04))/.08,l=a.v*t,x=e.x+a.dx+Math.cos(a.hd)*l-u*t,z=e.z+a.dz+Math.sin(a.hd)*l+Math.sin(t*1.1+i)*.5;if(Math.abs(z)<17&&Math.abs(x)<100){hide(m,i);continue}
      const sy=this.surf(x,z),k=t/a.D,ext=ss(-.02,.1,k)*ss(1.02,.93,k);put(m,i,x,y+sy,z,a.hd+Math.cos(t*1.1+i)*.04,Math.max(-.7,Math.min(.6,Math.atan2(vv,a.v)+.06)),.18*Math.sin(t*1.7+i),a.sc,t*55,k<.2||k>.95?.05:.006,0,.08+.92*ext);
      if(dt>0){const vx=Math.cos(a.hd)*3-u,vz=Math.sin(a.hd)*3;if(a.s===0&&t>=0){a.s=1;this.sp.burst(x,z,sy,9,1.9,.8,.085,vx,vz)}if(t>0&&k<.16&&Math.random()<dt*34)this.sp.burst(x-Math.cos(a.hd)*.4,z-Math.sin(a.hd)*.4,sy,1,.9,.4,.07,vx*.6,vz*.6);if(a.s===1&&t>=a.D){a.s=2;this.sp.burst(x,z,sy,12,2.1,1,.09,vx,vz);this.foam(x,z,.6,.3)}}}}
  // --- burung laut: kawanan lepas yang melintas, bergantian mengepak dan melayang ---
  new_bird(cam){const v=new T.Vector3(R(-.4,.3),R(-.15,.55),.5).unproject(cam).sub(cam.position).normalize(),d=R(70,170),c=cam.position.clone().addScaledVector(v,d),r=new T.Vector3().crossVectors(v,UP).normalize(),s=Math.random()<.5?-1:1,h=Math.atan2(r.z*s,r.x*s)+R(-.45,.45),n=13+Math.random()*15|0,T_=R(30,42);
    return{T:T_,c:[c.x,Math.min(60,Math.max(12,c.y)),c.z],h,v:R(8.5,11),b:R(-.012,.012),a:[...Array(n)].map((_,i)=>{const k=Math.ceil(i/2),g=i%2?1:-1;return{dx:-k*R(1,2)+R(-1.5,1.5),dy:R(-2,2.4),dz:g*k*R(.9,1.9)+R(-1.2,1.2),f:R(8.5,10.5),ph:R(0,6.3),sc:R(1.35,1.7),g:R(0,9)}})}}
  run_bird(e,m,dt,u){const path=(t,a,i)=>{const q=t-e.T/2,th=e.h+e.b*2*q*2,x0=e.v*q,cu=e.b*e.v*q*q,ox=a.dx+Math.sin(t*.37+i*1.7)*1.6,oz=a.dz+Math.sin(t*.29+i*2.3)*1.8,L=x0+ox,Z=cu+oz,x=e.c[0]+Math.cos(e.h)*L-Math.sin(e.h)*Z,z=e.c[2]+Math.sin(e.h)*L+Math.cos(e.h)*Z;let y=e.c[1]+a.dy+Math.sin(t*.45+i)*1.3;
      const o=Math.exp(-((z/34)**4))*Math.exp(-((x/120)**6));y+=Math.max(0,37-y)*o;return[x,y,z]};
    for(let i=0;i<m.count;i++){const a=e.a[i];if(!a){hide(m,i);continue}const t=e.t,p=path(t,a,i),q=path(t+.12,a,i),o=path(t-.12,a,i),vx=q[0]-o[0],vy=q[1]-o[1],vz=q[2]-o[2],h=Math.atan2(vz,vx),h0=Math.atan2(p[2]-o[2],p[0]-o[0]),h1=Math.atan2(q[2]-p[2],q[0]-p[0]);let dh=h1-h0;dh-=Math.round(dh/6.2832)*6.2832;
      const gl=ss(.15,.5,Math.sin((t+a.g)*.75)),am=mix(.62,.07,gl);put(m,i,...p,h,Math.atan2(vy,Math.hypot(vx,vz))*.8+.05,Math.max(-.6,Math.min(.6,dh*9)),a.sc*ss(0,1.2,t)*ss(e.T,e.T-1.2,t)+1e-4,t*a.f+a.ph,0,0,am)}}
}
