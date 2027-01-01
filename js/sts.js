// Ship-to-ship transfer menurut panduan manuver tug STS: sandar sisi kiri ke kapal induk yang berlabuh jangkar, dua tug ASD di sisi kanan.
// Tahap: 1 pertemuan dan pengikatan, 2 pendekatan, 3 mendorong, 4 menahan posisi, 5 siaga saat transfer, 6 menarik. Tombol Shift.
import * as T from 'three';
import {U,pause} from './common.js';
import {dress,boxUV,windows} from './materials.js';
import {skin} from './jetty.js';
import D from './stsdata.js';
const FAR=1900,LAT=85,PUSH=24,Z1=-40.1,MEET=240,TUG=16.6,LIFT=1.8,RISE=1.6,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),near=x=>Math.min(1.6,.1+.35*Math.sqrt(Math.max(0,x)));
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
  constructor(J){this.jR=J.jR;this.jA=J.jA;this.fld=J.flora.map;this.wT=J.flora.wT;this.g=new T.Group();this.g.visible=false;this.mo=new T.Group();this.g.add(this.mo);this.state='laut';this.ready=false;this.d=FAR;this.lat=LAT;this.v=0;this.haze=1;this.b=this.r=this.m=this.h=this.q=this.tw=this.s=this.p=0;this.lift=0;this.vl=0;this.off=false;this.flow=U(0);this.time=U(0);this.tags=[];this.tg=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];this.out=false}
  async load(url,parse,an,rope,pat){
    const g=await parse(await fetch(url)),m=g.scene;m.updateMatrixWorld(true);const ms=[],inv=new T.Matrix4();m.traverse(o=>o.isMesh&&ms.push(o));let n=0;for(const o of ms){boxUV(o,inv,false);windows(o,o.name+(o.parent?.name||''));o.castShadow=o.receiveShadow=true;if(++n%12===0)await pause()}
    const hose=new T.MeshStandardMaterial({name:'Cargo_Hose',color:0x15171a,roughness:.62});await dress(ms,an,()=>{});
    // selang: karet bergelang, kerah kuning di puncak lengkung, dan denyut kuning saat minyak mengalir
    hose.onBeforeCompile=s=>{s.uniforms.fl=this.flow;s.uniforms.tm=this.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vH;uniform float fl,tm;').replace('#include <color_fragment>',`#include <color_fragment>
float ln=vH.x*30.,cr=1.-min(1.,min(abs(vH.x-.3),abs(vH.x-.72))*30./.42);diffuseColor.rgb*=.75+.5*abs(fract(ln*2.5)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.42,.03),step(.01,cr));if(min(vH.x,1.-vH.x)<.012)diffuseColor.rgb=vec3(.3);`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float k=fract(ln/5.+tm*.55);totalEmissiveRadiance+=vec3(1.,.42,.05)*fl*.9*pow(max(0.,1.-abs(k-.5)*4.),2.);}')};
    skin([...ms,{material:hose}],{jR:this.jR,jA:this.jA,pat:U(pat),fld:this.fld,wT:this.wT,jp:U(V())},true);
    const root={M:this.mo,T:new T.Group(),F:new T.Group()};for(const o of[...m.children[0].children.length?m.children[0].children:m.children]){const r=root[o.name[0]];r&&r.add(o)}
    this.yaw=m.getObjectByName('M_Crane_P_Yaw')||this.mo.getObjectByName('M_Crane_P_Yaw');this.jib=this.mo.getObjectByName('M_Crane_P_Jib');this.scan=this.mo.getObjectByName('M_Scanner');
    this.tug=[1,2].map(i=>{const t=root.T.clone(true),x=t.getObjectByName('T_Name_'+(3-i));x?.removeFromParent();this.g.add(t);return{g:t,p:V(),v:V(),y:0}});
    this.fen=D.fend.map(([a,b,x])=>{const o=root.F.clone(true);this.g.add(o);return{o,x,p:V(),r:[a,b].map(k=>{const l=new Rope(rope,.045,10,5);this.g.add(l.o);return{l,k:V(...k)}})}});
    const add=r=>(this.g.add(r.o),r);this.lines=D.lines.map(([t,a,b])=>({t,a:V(...a),b:V(...b),r:add(new Rope(rope,.07,26,7))}));this.tow=D.tow.map(a=>({a:V(...a),r:add(new Rope(rope,.085,24,7))}));
    // panah panduan: biru gerak kapal, kuning gaya tug pada kapal
    const sh=new T.Shape([[-.5,-.2],[.12,-.2],[.12,-.5],[.5,0],[.12,.5],[.12,.2],[-.5,.2]].map(p=>new T.Vector2(...p))),ag=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});ag.rotateX(-Math.PI/2);
    this.arrow=[[0x10c8ff,44,15],[0xffd400,22,11],[0xffd400,22,11]].map(([c,l,w])=>{const o=new T.Mesh(ag,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(2.6)}));o.scale.set(l,.7,w);o.visible=false;this.g.add(o);return o});
    this.hose=D.hoseS.map((a,i)=>({a:V(...a),b:V(...D.hoseM[i]),r:add(new Rope(hose,.21,72,12)),A:Array.from({length:73},()=>V()),B:Array.from({length:73},()=>V())}));
    const st=ms.find(o=>o.material.name==='Rubber_Black').material,ye=ms.find(o=>o.material.name==='Paint_Yellow').material;this.wire=add(new Rope(st,.035,1,4));this.hook=new T.Mesh(new T.BoxGeometry(.6,.9,.45),ye);this.hook.castShadow=true;this.g.add(this.hook);
    const T_=(t,f,on)=>this.tags.push({t,p:V(),f,on});const w=(x,y,z)=>p=>p.set(x,y,z).add(this.mo.position);
    T_('Kapal induk (STBL), LOA 245 m',w(-40,16,0),()=>this.haze<.6);T_('Service tanker, kapal yang ditambat',p=>p.set(45,16,0),()=>this.haze<.6);
    this.tug.forEach((t,i)=>T_(i?'Tug belakang (aft tug)':'Tug depan (forward tug)',p=>p.set(t.p.x,5,t.p.z+(Math.sin(t.g.rotation.y)>.5?25:13)),()=>this.haze<.6));
    T_('Fender Yokohama Ø3,3 × 6,5 m',p=>p.copy(this.fen[3].p).setY(3.4),()=>this.haze<.3);
    for(const[i,t]of[[0,'Tali haluan'],[2,'Breast line depan'],[4,'Spring depan'],[6,'Spring belakang'],[8,'Breast line belakang'],[10,'Tali buritan']])T_(t,p=>p.copy(this.lines[i].r.p[13]),()=>this.m>.95);
    T_('Selang transfer kargo 10 inci',p=>p.copy(this.hose[3].r.p[22]).setY(this.hose[3].r.p[22].y+1),()=>this.h>.95);T_('Crane penanganan selang',p=>p.copy(this.wire.p[0]),()=>this.h>.2);T_('Rantai jangkar',w(124,1,-23),()=>this.haze<.4);
    this.ready=true;this.place(0,null)}
  get active(){return this.state!=='laut'}
  get gap(){return Math.abs(this.d)+Math.max(0,this.lat-LAT)}
  get moving(){return['mendekat','merapat','dorong','lepas'].includes(this.state)}
  get idle(){return this.state==='transfer'||this.state==='selesai'}
  // bagian urutan yang sedang berjalan, dan tahap 1-6 menurut panduan
  get key(){const s=this.state;return s==='mendekat'?s+(this.b>0?1:0):s==='lepas'?s+(this.off?2:this.h>0||this.m>0?0:1):s}
  get stage(){const k=this.key;return{mendekat1:1,merapat:2,dorong:3,tambat:4,selang:5,transfer:5,selesai:5,lepas0:this.h>0?5:6,lepas1:6}[k]||0}
  toggle(){if(!this.ready)return false;if(this.state==='laut'){this.state='mendekat';this.d=FAR;this.lat=LAT;this.b=this.r=this.m=this.h=this.q=this.tw=this.s=this.p=0;this.lift=this.rise=0;this.off=false;for(const u of this.tug)u.p.y=1;return true}if(this.idle){this.state='lepas';return true}return false}
  update(dt,sea){if(!this.active){this.g.visible=false;this.haze=1;this.lift=0;this.tg[0].w=this.tg[1].w=0;return}
    const s=this.state,l0=this.lat,to=(k,v,t)=>{this[k]=v>this[k]?Math.min(v,this[k]+dt/t):Math.max(v,this[k]-dt/t)};this.v=0;this.time.value+=dt;let force=0;
    // 1: kapal melambat, kedua tug bertemu di sisi kanan lalu mengikat tali tunda
    if(s==='mendekat'){this.v=cl((this.d-MEET+40)/15,2.6,62);this.d-=this.v*dt;this.lift=LIFT*ss(1750,700,this.d);if(this.d<MEET+62)to('b',1,13);if(this.b>=1)to('tw',1,4);if(this.tw>=1){this.state='merapat';this.d0=this.d}}
    // 2: pendekatan menyerong ke kapal induk, haluan tug menghadap lambung kanan
    else if(s==='merapat'){const x=this.d;this.v=Math.min(6,x/6+near(x)*.7);this.d=Math.max(0,x-this.v*dt);if(this.d<.05)this.d=0;to('r',1,15);this.lat=PUSH+(LAT-PUSH)*ss(0,this.d0,this.d);if(this.d===0&&this.r>=1)this.state='dorong'}
    // 3: push sampai fender tertekan
    else if(s==='dorong'){const o=this.lat;force=.55+.45*ss(0,8,o);this.lat=Math.max(0,o-Math.min(1.5,.1+o*.11+.07*Math.sqrt(o),.1+(PUSH-o)*.5)*dt);if(this.lat<.02){this.lat=0;this.state='tambat'}}
    // 4: tug terus menekan selama tali tambat dipasang
    else if(s==='tambat'){force=.55;to('m',1,13);if(this.m>=1)this.state='selang'}
    // 5: tali tunda dilepas, tug mundur ke posisi siaga, selang disambung
    else if(s==='selang'){to('tw',0,3);if(this.tw<=0)to('s',1,15);if(this.s>.35)to('h',1,19);if(this.h>=1)this.state='transfer'}
    else if(s==='transfer'){to('q',1,48);if(this.q>=1)this.state='selesai'}
    // 6: selang lepas, tug mengikat lagi, tali tambat lepas, lalu pull tegak lurus ke kanan
    else if(s==='lepas'){if(!this.off){this.p=1;if(this.h>0)to('h',0,12);if(this.h<.4)to('s',0,15);if(this.h<=0&&this.s<=0){if(this.tw<1)to('tw',1,4);else if(this.m>0)to('m',0,8);else{force=-1;const o=this.lat;this.lat=Math.min(LAT,o+Math.min(3,.1+o*.1,.3+(LAT-o)*.16)*dt);if(this.lat>LAT*.8)this.off=true}}}
      else{to('tw',0,3);if(this.tw<=0)to('s',1,13);if(this.s>.5){const x=-this.d;this.v=Math.min(62,x/17+Math.min(1.8,.12+.35*Math.sqrt(x)));this.d-=this.v*dt}if(this.d<=-FAR){this.state='laut';this.g.visible=false;this.lift=0;return}}}
    if(s==='transfer'||s==='selesai')this.lift=LIFT*(1-this.q);if(s==='lepas'&&this.d<-700)this.lift=Math.min(this.lift,LIFT*ss(-1700,-700,this.d));this.vl=dt>0?(l0-this.lat)/dt:0;
    this.flow.value=mix(this.flow.value,s==='transfer'?1:0,Math.min(1,dt*1.5));this.place(dt,sea,force);this.g.visible=true}
  surf(sea,x,z){if(!sea)return 0;const s=sea.s,A=s.wAmp.value,w=s.wv.value,p=s.wph.value;let y=0;for(let i=0;i<8;i++)y+=w[i].w*A*Math.sin(w[i].z*(w[i].x*x+w[i].y*z)+p[i]);return y}
  place(dt,sea,force=0){const M=this.mo,t=this.time.value;this.rise=RISE*this.q;M.position.set(this.d+D.ox,this.rise,Z1-this.lat);this.haze=ss(820,1750,this.gap);if(this.scan)this.scan.rotation.y+=dt*2;
    // ---- tug: menunggu, sejajar di sisi kanan, menghadap lambung, siaga, atau menarik ----
    const e01=x=>ss(0,1,x),H9=Math.PI/2;this.tug.forEach((u,i)=>{const[px,pz]=D.push[i],away=this.off?this.d:0,wait=[px-11+this.d-MEET,66,0],side=[px-11,37,0],hull=[px,pz+TUG,H9],pull=[px,pz+TUG+13,H9],idle=[px+(i?-9:5)+away,61,0],mx=(a,b,k)=>a.map((v,n)=>mix(v,b[n],k));
      const[x,z,h0]=mx(mx(mx(wait,side,e01(this.b)),mx(hull,pull,this.p),e01(this.r)),idle,e01(this.s)),fresh=u.p.y===1,ox=fresh?x:u.p.x,oz=fresh?z:u.p.z;u.p.set(x,0,z);if(dt>0){const k=Math.min(1,dt*1.6);u.v.x+=(cl((x-ox)/dt+this.v,-20,20)-u.v.x)*k;u.v.z+=(cl((z-oz)/dt,-20,20)-u.v.z)*k}
      const sp=Math.hypot(u.v.x,u.v.z),hd=h0+.02*Math.sin(t*.37+i*2)*(1-Math.abs(force)),c=Math.cos(hd),s=Math.sin(hd),y=this.surf(sea,x,z),f=this.surf(sea,x+c*11,z-s*11),r=this.surf(sea,x+s*5,z+c*5);
      u.y+=(y*.75-u.y)*Math.min(1,dt*2.5||1);u.g.position.set(x,u.y,z);u.g.rotation.set(0,hd,0,'YXZ');u.g.rotateZ((f-y)/11*.7+Math.min(.03,sp*.0025)+.012*force);u.g.rotateX(-(r-y)/5*.35+.012*Math.sin(t*1.1+i*2));u.g.updateMatrixWorld();
      // arus baling-baling: ke buritan saat mendorong, ke haluan saat menarik
      this.tg[i].set(x,z,hd,this.haze<.95?(force<0?force*.8:cl(.012+Math.max(0,sp-.4)*.06+force*.8,0,1.1)):0)});
    // ---- lima fender terpasang di sisi kanan kapal induk ----
    const near0=this.d<30&&this.d>-30?ss(1.2,0,this.lat):0;this.fen.forEach((f,i)=>{const x=this.d+f.x,z=M.position.z+21+1.6+.05*near0,y=this.surf(sea,x,z);f.p.set(x,.15+y*.5,z);f.o.position.copy(f.p);f.o.rotation.set(Math.sin(t*.7+i*1.7)*.04,0,y*.02);f.o.scale.set(1,1,1-.08*near0);f.r.forEach((r,j)=>r.l.line(V(x+(j?3.4:-3.4),f.p.y,z),r.k.clone().add(M.position),.25,1))});
    const up=this.lift;// kapal kita terangkat setinggi lift saat masih ringan
    this.tow.forEach((q,i)=>q.r.line(V(15.0,4.75,0).applyMatrix4(this.tug[i].g.matrixWorld),V(q.a.x,q.a.y+up,q.a.z),force<0?.12:.9,e01(this.tw)));
    // ---- panah ----
    const sg=this.tags.show?this.stage:0,[a0,...ay]=this.arrow;a0.visible=sg===1||sg===2;if(a0.visible){const two=sg===2;a0.position.set(two?6:0,two?6:7,two?-(16+(this.lat+3)*.5):-34);a0.rotation.y=two?Math.atan2(this.vl,Math.max(.01,this.v)):0;const l=two?Math.min(44,16+this.lat*.9):44;a0.scale.set(l,.7,l*.34)}
    ay.forEach((o,i)=>{o.visible=sg===3||sg===4||sg===6&&this.key==='lepas1';const u=this.tug[i];o.position.set(u.p.x+14,6,u.p.z+2);o.rotation.y=force<0?-H9:H9});
    this.lines.forEach((l,i)=>{const o=[0,10,4,6,2,8,1,11,5,7,3,9].indexOf(i),k=ss(o*.058,o*.058+.36,this.m),B=l.b.clone().add(M.position),A=V(l.a.x,l.a.y+up,l.a.z);l.r.line(B,A,.35+.012*A.distanceTo(B)+.12*Math.sin(t*.5+i),k)});
    // ---- selang dan crane ----
    const H=this.h,act=V();let na=0;this.hose.forEach((s,i)=>{const k=ss(.12+i*.14,.5+i*.14,H),B=s.b.clone().add(M.position),A=V(s.a.x,s.a.y+up,s.a.z),r=s.r;r.o.visible=true;const key=[k,A.y,B.x,B.y,B.z];if(!s.key||key.some((v,j)=>Math.abs(v-s.key[j])>.002)){s.key=key;
        const y0=M.position.y+D.dk+.3,zr=M.position.z+19.25+i*.4;curve([B,V(B.x,B.y+.05,B.z+.9),V(B.x-.5,y0+1.2,zr-.8),V(B.x-2.2,y0,zr),V(B.x-7,y0,zr),V(B.x-12,y0,zr),V(B.x-16.5,y0,zr-.1)],s.A);
        if(k>.001){const zs=-16.1,zm=M.position.z+21,mid=(zs+zm)/2;curve([B,V(B.x,B.y+.25,B.z+.9),V(mix(B.x,A.x,.1),B.y+2.7,zm-1.1),V(mix(B.x,A.x,.25),B.y+1.6,zm+.35),V(mix(B.x,A.x,.5),Math.min(A.y,B.y)-3.0,mid),V(mix(B.x,A.x,.75),A.y+1.5,zs-.3),V(mix(B.x,A.x,.9),A.y+2.5,zs+1.0),V(A.x,A.y+.25,A.z-.85),A],s.B)}
        const li=Math.sin(Math.PI*k);for(let j=0;j<=72;j++){const e=j/72,p=r.p[j];p.lerpVectors(s.A[j],k>.001?s.B[j]:s.A[j],k);p.y+=li*(5.5*e*e*(1.6-.6*e)+2*e*(1-e))}r.sweep(true)}
      if(k>.001&&k<1){act.add(r.p[Math.round(mix(60,21,k))]);na++}});
    const c=D.crane,base=V(...c.base),tgt=V();if(na)tgt.copy(act).divideScalar(na);else{tgt.copy(this.hose[1].r.p[21]).add(this.hose[2].r.p[21]).multiplyScalar(.5)}
    const go=ss(0,.12,H),lo=tgt.clone().sub(M.position),dx=lo.x-base.x,dz=lo.z-base.z,th=Math.atan2(-dz,dx)*ss(.25,1,go),R=cl(Math.hypot(dx,dz)-c.off[0],9,c.L-.8),ph=mix(0,Math.acos(R/c.L),ss(0,.5,go));this.th=this.th===undefined||!dt?th:this.th+(th-this.th)*Math.min(1,dt*2.2);this.ph=this.ph===undefined||!dt?ph:this.ph+(ph-this.ph)*Math.min(1,dt*2.2);
    if(this.yaw){this.yaw.rotation.y=this.th;this.jib.rotation.z=this.ph;const rr=c.off[0]+Math.cos(this.ph)*c.L,tip=V(base.x+Math.cos(this.th)*rr,base.y+c.off[1]+Math.sin(this.ph)*c.L,base.z-Math.sin(this.th)*rr).add(M.position),hk=V(tip.x,mix(tip.y-1.6,Math.min(tip.y-1.6,tgt.y+1.0),ss(.7,1,go)),tip.z);this.wire.line(tip,hk,0,1);this.wire.p[0].copy(tip);this.hook.position.copy(hk)}
    for(const q of this.tags)q.f(q.p)}
}
