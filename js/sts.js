// Ship-to-ship transfer: kapal induk berlabuh jangkar, dua tugboat memandu haluan dan buritan, fender, tali tambat, selang, lalu alih muatan. Tombol Shift.
import * as T from 'three';
import {U,pause} from './common.js';
import {dress,boxUV} from './materials.js';
import {skin} from './jetty.js';
import D from './stsdata.js';
const FAR=1900,LAT=85,Z1=40.1,HOLD=120,LIFT=1.8,RISE=1.6,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),near=x=>Math.min(1.6,.1+.35*Math.sqrt(Math.max(0,x)));
// lintasan halus lewat titik [b,x,z]
function path(k,b){let i=0;while(i<k.length-2&&b>k[i+1][0])i++;const[p,q]=[k[i],k[i+1]],o=k[Math.max(0,i-1)],r=k[Math.min(k.length-1,i+2)],h=q[0]-p[0],t=cl((b-p[0])/h),t2=t*t,t3=t2*t,f=c=>{const m0=i?(q[c]-o[c])/(q[0]-o[0])*h:0,m1=i<k.length-2?(r[c]-p[c])/(r[0]-p[0])*h:0;return(2*t3-3*t2+1)*p[c]+(t3-2*t2+t)*m0+(3*t2-2*t3)*q[c]+(t3-t2)*m1};return[f(1),f(2)]}
// tabung yang bentuknya diperbarui di tempat (tali dan selang)
class Rope{
  constructor(mat,r,n,m=6){this.r=r;this.n=n;this.m=m;const c=(n+1)*(m+1),ix=[];this.P=new Float32Array(c*3);this.N=new Float32Array(c*3);this.Q=new Float32Array(c*2);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,a+1,b,b+1)}
    const g=new T.BufferGeometry();for(const[k,a,s]of[['position',this.P,3],['normal',this.N,3],['uv',this.Q,2]])g.setAttribute(k,new T.BufferAttribute(a,s).setUsage(T.DynamicDrawUsage));g.setIndex(ix);this.o=new T.Mesh(g,mat);this.o.frustumCulled=false;this.o.castShadow=this.o.receiveShadow=true;this.o.visible=false;this.p=Array.from({length:n+1},()=>V())}
  sweep(unit){const{n,m,r,p,P,N,Q}=this,d=V(),a=V(),b=V();let L=0;for(let i=0;i<=n;i++){d.copy(p[Math.min(n,i+1)]).sub(p[Math.max(0,i-1)]).normalize();if(!i){a.set(0,1,0);if(Math.abs(d.y)>.9)a.set(1,0,0)}a.addScaledVector(d,-a.dot(d)).normalize();b.crossVectors(d,a);if(i)L+=p[i].distanceTo(p[i-1]);
      for(let j=0;j<=m;j++){const t=j/m*Math.PI*2,c=Math.cos(t),s=Math.sin(t),k=(i*(m+1)+j)*3,q=(i*(m+1)+j)*2;for(let e=0;e<3;e++){const v=a.getComponent(e)*c+b.getComponent(e)*s;N[k+e]=v;P[k+e]=p[i].getComponent(e)+v*r}Q[q]=unit?i/n:L;Q[q+1]=j/m*(unit?1:.5)}}
    const g=this.o.geometry.attributes;g.position.needsUpdate=g.normal.needsUpdate=g.uv.needsUpdate=true}
  // tali melendut dari A ke B; t = bagian yang sudah terulur
  line(A,B,sag,t){this.o.visible=t>.004;if(!this.o.visible)return;const k=[A.x,A.y,A.z,B.x,B.y,B.z,sag,t];if(this.k&&k.every((v,i)=>Math.abs(v-this.k[i])<.004))return;this.k=k;for(let i=0;i<=this.n;i++){const u=i/this.n*t;this.p[i].lerpVectors(A,B,u);this.p[i].y-=4*sag*u*(1-u)+(t<1?(1-t)*3*u*u:0)}this.sweep()}
}
// titik pada lengkung Catmull-Rom sentripetal
const curve=(pts,p)=>{const c=new T.CatmullRomCurve3(pts,false,'centripetal');const n=p.length-1;c.arcLengthDivisions=80;for(let i=0;i<=n;i++)c.getPointAt(i/n,p[i])};
export class STS{
  constructor(J){this.jR=J.jR;this.jA=J.jA;this.fld=J.flora.map;this.wT=J.flora.wT;this.g=new T.Group();this.g.visible=false;this.mo=new T.Group();this.g.add(this.mo);this.state='laut';this.ready=false;this.d=FAR;this.lat=LAT;this.v=0;this.haze=1;this.b=this.m=this.h=this.q=this.tw=0;this.lift=0;this.flow=U(0);this.time=U(0);this.tags=[];this.tg=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];this.out=false}
  async load(url,parse,an,rope,pat){
    const g=await parse(await fetch(url)),m=g.scene;m.updateMatrixWorld(true);const ms=[],inv=new T.Matrix4();m.traverse(o=>o.isMesh&&ms.push(o));let n=0;for(const o of ms){boxUV(o,inv,false);o.castShadow=o.receiveShadow=true;if(++n%12===0)await pause()}
    const hose=new T.MeshStandardMaterial({name:'Cargo_Hose',color:0x15171a,roughness:.62});await dress(ms,an,()=>{});
    // selang: karet bergelang, kerah kuning di puncak lengkung, dan denyut kuning saat minyak mengalir
    hose.onBeforeCompile=s=>{s.uniforms.fl=this.flow;s.uniforms.tm=this.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vH;uniform float fl,tm;').replace('#include <color_fragment>',`#include <color_fragment>
float ln=vH.x*30.,cr=1.-min(1.,min(abs(vH.x-.3),abs(vH.x-.72))*30./.42);diffuseColor.rgb*=.75+.5*abs(fract(ln*2.5)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.42,.03),step(.01,cr));if(min(vH.x,1.-vH.x)<.012)diffuseColor.rgb=vec3(.3);`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float k=fract(ln/5.+tm*.55);totalEmissiveRadiance+=vec3(1.,.42,.05)*fl*.9*pow(max(0.,1.-abs(k-.5)*4.),2.);}')};
    skin([...ms,{material:hose}],{jR:this.jR,jA:this.jA,pat:U(pat),fld:this.fld,wT:this.wT,jp:U(V())},true);
    const root={M:this.mo,T:new T.Group(),F:new T.Group(),f:new T.Group()};for(const o of[...m.children[0].children.length?m.children[0].children:m.children]){const r=root[o.name[0]];r&&r.add(o)}
    this.yaw=m.getObjectByName('M_Crane_P_Yaw')||this.mo.getObjectByName('M_Crane_P_Yaw');this.jib=this.mo.getObjectByName('M_Crane_P_Jib');this.scan=this.mo.getObjectByName('M_Scanner');
    this.tug=[1,2].map(i=>{const t=root.T.clone(true),x=t.getObjectByName('T_Name_'+(3-i));x?.removeFromParent();this.g.add(t);return{g:t,p:V(),v:V(),y:0}});
    this.fen=D.fend.map(([x,y,z],i)=>{const s=i===0||i===5,o=(s?root.f:root.F).clone(true);this.g.add(o);const r=[-1,1].map(()=>{const l=new Rope(rope,.045,10,5);this.g.add(l.o);return l});return{o,r,s,x,z:z+.35+(s?.72:1.52),k:V(x,y,z),p:V()}});
    const add=r=>(this.g.add(r.o),r);this.lines=D.lines.map(([t,a,b])=>({t,a:V(...a),b:V(...b),r:add(new Rope(rope,.07,26,7))}));this.tow=[D.tow1,D.tow2].map(l=>l.map(a=>({a:V(...a),r:add(new Rope(rope,.075,24,7))})));
    this.hose=D.hoseS.map((a,i)=>({a:V(...a),b:V(...D.hoseM[i]),r:add(new Rope(hose,.21,72,12)),A:Array.from({length:73},()=>V()),B:Array.from({length:73},()=>V())}));
    const st=ms.find(o=>o.material.name==='Rubber_Black').material,ye=ms.find(o=>o.material.name==='Paint_Yellow').material;this.wire=add(new Rope(st,.035,1,4));this.hook=new T.Mesh(new T.BoxGeometry(.6,.9,.45),ye);this.hook.castShadow=true;this.g.add(this.hook);
    const T_=(t,f,on)=>this.tags.push({t,p:V(),f,on});const w=(x,y,z)=>p=>p.set(x,y,z).add(this.mo.position);
    T_('Kapal induk (STBL), LOA 245 m',w(-40,16,0),()=>this.haze<.6);T_('Service tanker, kapal yang ditambat',p=>p.set(45,16,0),()=>this.haze<.6);
    this.tug.forEach((t,i)=>T_(i?'Tugboat 2, memandu buritan':'Tugboat 1, memandu haluan',p=>p.copy(t.p).setY(18),()=>this.haze<.6));
    T_('Fender Yokohama Ø3,3 × 6,5 m',p=>p.copy(this.fen[2].p).setY(3.4),()=>this.b>.3);T_('Fender sekunder Ø1,5 × 5,5 m',p=>p.copy(this.fen[5].p).setY(2.6),()=>this.b>.3);
    for(const[i,t]of[[0,'Tali haluan'],[2,'Breast line depan'],[4,'Spring depan'],[6,'Spring belakang'],[8,'Breast line belakang'],[10,'Tali buritan']])T_(t,p=>p.copy(this.lines[i].r.p[13]),()=>this.m>.95);
    T_('Selang transfer kargo 10 inci',p=>p.copy(this.hose[3].r.p[22]).setY(this.hose[3].r.p[22].y+1),()=>this.h>.95);T_('Crane penanganan selang',p=>p.copy(this.wire.p[0]),()=>this.h>.2);T_('Rantai jangkar',w(124,1,-0+23),()=>this.haze<.4);
    this.ready=true;this.place(0,null)}
  get active(){return this.state!=='laut'}
  get gap(){return Math.abs(this.d)+Math.max(0,this.lat-LAT)}
  get moving(){return this.state==='mendekat'||this.state==='merapat'||this.state==='lepas'}
  get idle(){return this.state==='transfer'||this.state==='selesai'}
  toggle(){if(!this.ready)return false;if(this.state==='laut'){this.state='mendekat';this.d=FAR;this.lat=LAT;this.b=this.m=this.h=this.q=this.tw=0;this.lift=0;this.rise=0;this.out=false;return true}if(this.idle){this.state='lepas';this.out=true;return true}return false}
  update(dt,sea){if(!this.active){this.g.visible=false;this.haze=1;this.lift=0;this.tg[0].w=this.tg[1].w=0;return}
    const s=this.state,to=(k,v,t)=>{this[k]=v>this[k]?Math.min(v,this[k]+dt/t):Math.max(v,this[k]-dt/t)};this.v=0;this.time.value+=dt;let pull=0;
    if(s==='mendekat'){const x=this.d-HOLD;this.v=x>0?Math.min(62,x/17+near(x)):0;this.d=Math.max(HOLD,this.d-this.v*dt);if(this.d-HOLD<.03)this.d=HOLD;this.lift=LIFT*ss(1750,700,this.d);if(this.d<470)to('b',1,38);if(this.b>=1)to('tw',1,4);if(this.tw>=1&&this.d===HOLD)this.state='merapat'}
    else if(s==='merapat'){const x=this.d;this.v=x>0?Math.min(4.2,x/9+near(x)*.7):0;this.d=Math.max(0,x-this.v*dt);if(this.d<.03)this.d=0;const o=this.lat,k=ss(120,60,this.d);pull=k*ss(0,6,o);this.lat=Math.max(0,o-Math.min(3.8,.12+o*.09+.12*Math.sqrt(o))*k*dt);if(this.d===0&&this.lat<.03){this.lat=0;this.state='tambat'}}
    else if(s==='tambat'){to('m',1,13);if(this.m>=1)this.state='selang'}
    else if(s==='selang'){to('h',1,19);if(this.h>=1)this.state='transfer'}
    else if(s==='transfer'){to('q',1,48);if(this.q>=1)this.state='selesai'}
    else if(s==='lepas'){if(this.h>0)to('h',0,12);else if(this.m>0)to('m',0,8);else{const o=LAT-this.lat;pull=ss(0,8,o);if(o>.01)this.lat=Math.min(LAT,this.lat+Math.min(3.2,.12+o*.09,.14+this.lat*.16)*dt);
        if(this.lat>LAT*.86){to('tw',0,3);if(this.tw<=0)to('b',0,34)}
        if(this.b<.32&&this.lat>LAT*.9){const x=-this.d;this.v=Math.min(62,x/17+Math.min(1.8,.12+.35*Math.sqrt(x)));this.d-=this.v*dt}if(this.d<=-FAR){this.state='laut';this.g.visible=false;this.lift=0;return}}}
    if(s==='transfer'||s==='selesai')this.lift=LIFT*(1-this.q);if(s==='lepas'&&this.d<-700)this.lift=Math.min(this.lift,LIFT*ss(-1700,-700,this.d));
    this.flow.value=mix(this.flow.value,s==='transfer'?1:0,Math.min(1,dt*1.5));this.place(dt,sea,pull);this.g.visible=true}
  surf(sea,x,z){if(!sea)return 0;const s=sea.s,A=s.wAmp.value,w=s.wv.value,p=s.wph.value;let y=0;for(let i=0;i<8;i++)y+=w[i].w*A*Math.sin(w[i].z*(w[i].x*x+w[i].y*z)+p[i]);return y}
  place(dt,sea,pull=0){const M=this.mo,t=this.time.value;this.rise=RISE*this.q;M.position.set(this.d+D.ox,this.rise,Z1+this.lat);this.haze=ss(820,1750,this.gap);if(this.scan)this.scan.rotation.y+=dt*2;
    // ---- tugboat: dari siaga di dekat induk ke haluan dan buritan service tanker ----
    const b=this.b,mx=M.position.x,mz=M.position.z,K=this.out?[[[0,mx-168,mz-22],[.4,60,76],[.62,122,52],[.82,136,20],[1,121.4,0]],[[0,mx-62,mz-46],[.3,45,72],[.46,90,36],[.56,93,26.5],[.64,84,38],[.76,20,52],[.88,-80,50],[.95,-128,24],[1,-121.4,0]]]:
      [[[0,mx-168,mz-22],[.45,215,70],[.75,150,28],[1,121.4,0]],[[0,mx-62,mz-46],[.34,150,50],[.48,96,28],[.58,93,26.5],[.67,66,46],[.84,-66,50],[.95,-128,24],[1,-121.4,0]]];
    this.tug.forEach((u,i)=>{const[x,z]=path(K[i],b),o=u.p.clone();u.p.set(x,0,z);if(dt>0){const k=Math.min(1,dt*1.6),lim=30;u.v.x+=(cl((x-o.x)/dt+this.v,-lim,lim)-u.v.x)*k;u.v.z+=(cl((z-o.z)/dt,-lim,lim)-u.v.z)*k}
      const sp=Math.hypot(u.v.x,u.v.z),side=pull*(i?-.5:.5)*(this.out?-1:1),yw=(i?-1:1)*.75*u.v.z/(sp+5)+side*.7,y=this.surf(sea,x,z),hd=(i?0:Math.PI)+yw,c=Math.cos(hd),s=Math.sin(hd),f=this.surf(sea,x+c*11,z-s*11),r=this.surf(sea,x+s*5,z+c*5);
      u.y+=(y*.75-u.y)*Math.min(1,dt*2.5||1);u.g.position.set(x,u.y,z);u.g.rotation.set(0,hd,0,'YXZ');u.g.rotateZ((f-y)/11*.7+Math.min(.03,sp*.0025));u.g.rotateX(-(r-y)/5*.35+.012*Math.sin(t*1.1+i*2));u.g.updateMatrixWorld();this.tg[i].set(x,z,hd,cl(.012+Math.max(0,sp-.4)*.06+pull*.6,0,1.1)*(this.haze<.95?1:0));u.hd=hd});
    // ---- fender: ditarik beriringan di belakang tugboat 2, lalu diikat di sisi kanan ----
    const w=ss(.5,.6,b),u2=this.tug[1];this.fen.forEach((f,i)=>{const off=93-f.x,tb=path(K[1],Math.max(0,Math.min(b,.58)-off*.0006)),t2=path(K[1],Math.min(b,.58)),x=mix(t2[0]-off,f.x,w),z=mix(mix(t2[1],tb[1],.8)+Math.sin(t*.4+i)*.5*(1-w),f.z,w),y=this.surf(sea,x,z),hit=ss(1.2,0,this.lat)*(this.d<30&&this.d>-30?1:0);f.p.set(x,(f.s?-.05:.15)+y*.55,z-(f.s?0:.06*hit));f.o.position.copy(f.p);f.o.rotation.set(Math.sin(t*.7+i*1.7)*.05,Math.sin(t*.35+i)*.02*(1-w),y*.02);f.o.scale.set(1,1,f.s?1:1-.07*hit);
      const h=(f.s?2.85:3.4);f.r.forEach((r,j)=>{const e=j?1:-1,B=V(x+e*h,f.p.y,f.p.z);if(b<.5){const nx=j?(i?this.fen[i-1]:null):null;if(!j){r.o.visible=false;return}const A=nx?V(nx.p.x-(nx.s?2.85:3.4),nx.p.y,nx.p.z):V(u2.p.x-15.2,2.2,u2.p.z);r.line(B,A,.5,1)}else r.line(B,V(f.k.x+e*(h+1.2),f.k.y-this.lift*-1,f.k.z+.3),.25,ss(.52+i*.006,.6+i*.006,b))})});
    const up=this.lift;// kapal kita terangkat setinggi lift saat masih ringan
    this.tow.forEach((l,i)=>l.forEach((q,j)=>{const g=this.tug[i].g,A=V(15.0,4.75,(j?1:-1)*(i?-1:1)*1.0).applyMatrix4(g.matrixWorld),B=V(q.a.x,q.a.y+up,q.a.z);q.r.line(A,B,mix(1.5,.15,pull),ss(j*.15,.85+j*.15,this.tw))}));
    this.lines.forEach((l,i)=>{const o=[0,10,4,6,2,8,1,11,5,7,3,9].indexOf(i),k=ss(o*.058,o*.058+.36,this.m),B=l.b.clone().add(M.position),A=V(l.a.x,l.a.y+up,l.a.z);l.r.line(B,A,.35+.012*A.distanceTo(B)+.12*Math.sin(t*.5+i),k)});
    // ---- selang dan crane ----
    const H=this.h,act=V();let na=0;this.hose.forEach((s,i)=>{const k=ss(.12+i*.14,.5+i*.14,H),B=s.b.clone().add(M.position),A=V(s.a.x,s.a.y+up,s.a.z),r=s.r;r.o.visible=true;const key=[k,A.y,B.x,B.y,B.z];if(!s.key||key.some((v,j)=>Math.abs(v-s.key[j])>.002)){s.key=key;
        const y0=M.position.y+D.dk+.3,zr=M.position.z-19.25-i*.4;curve([B,V(B.x,B.y+.05,B.z-.9),V(B.x-.5,y0+1.2,zr+.8),V(B.x-2.2,y0,zr),V(B.x-7,y0,zr),V(B.x-12,y0,zr),V(B.x-16.5,y0,zr+.1)],s.A);
        if(k>.001){const zs=16.1,zm=M.position.z-21,mid=(zs+zm)/2;curve([B,V(B.x,B.y+.25,B.z-.9),V(mix(B.x,A.x,.1),B.y+2.7,zm+1.1),V(mix(B.x,A.x,.25),B.y+1.6,zm-.35),V(mix(B.x,A.x,.5),Math.min(A.y,B.y)-3.0,mid),V(mix(B.x,A.x,.75),A.y+1.5,zs+.3),V(mix(B.x,A.x,.9),A.y+2.5,zs-1.0),V(A.x,A.y+.25,A.z+.85),A],s.B)}
        const li=Math.sin(Math.PI*k);for(let j=0;j<=72;j++){const e=j/72,p=r.p[j];p.lerpVectors(s.A[j],k>.001?s.B[j]:s.A[j],k);p.y+=li*(5.5*e*e*(1.6-.6*e)+2*e*(1-e))}r.sweep(true)}
      if(k>.001&&k<1){act.add(r.p[Math.round(mix(60,21,k))]);na++}});
    const c=D.crane,base=V(...c.base),tgt=V();if(na)tgt.copy(act).divideScalar(na);else{tgt.copy(this.hose[1].r.p[21]).add(this.hose[2].r.p[21]).multiplyScalar(.5)}
    const go=ss(0,.12,H),lo=tgt.clone().sub(M.position),dx=lo.x-base.x,dz=lo.z-base.z,th=Math.atan2(-dz,dx)*ss(.25,1,go),R=cl(Math.hypot(dx,dz)-c.off[0],9,c.L-.8),ph=mix(0,Math.acos(R/c.L),ss(0,.5,go));this.th=this.th===undefined||!dt?th:this.th+(th-this.th)*Math.min(1,dt*2.2);this.ph=this.ph===undefined||!dt?ph:this.ph+(ph-this.ph)*Math.min(1,dt*2.2);
    if(this.yaw){this.yaw.rotation.y=this.th;this.jib.rotation.z=this.ph;const rr=c.off[0]+Math.cos(this.ph)*c.L,tip=V(base.x+Math.cos(this.th)*rr,base.y+c.off[1]+Math.sin(this.ph)*c.L,base.z-Math.sin(this.th)*rr).add(M.position),hk=V(tip.x,mix(tip.y-1.6,Math.min(tip.y-1.6,tgt.y+1.0),ss(.7,1,go)),tip.z);this.wire.line(tip,hk,0,1);this.wire.p[0].copy(tip);this.hook.position.copy(hk)}
    for(const q of this.tags)q.f(q.p)}
}
