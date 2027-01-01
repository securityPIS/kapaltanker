// Jetty curah cair: muncul dari kabut, kapal mendekat perlahan lalu sandar. Dijalankan dengan tombol Spasi.
import * as T from 'three';
import {U,pause} from './common.js';
import {dress,boxUV,sssOn,windows} from './materials.js';
import {Flora} from './flora.js';
const FAR=1900,LAT=42,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// cuaca pada permukaan: variasi warna skala besar, lelehan karat, debu, lumut, dan pita basah pasang surut
const TK={Grass:1,Asphalt:2,Gravel:2,Seabed:2,Rock:3,Forest:5,Flare_Flame:6,Concrete:4,Concrete_Dark:4,Concrete_Painted:4,Pile_Black:4,Pile_Fouling:4,Pile_Submerged:4,Tank_White:7,Tank_Grey:7,Steel_Galvanised:7,Pipe_Cladding:7,Arm_Yellow:7,Arm_White:7,Steel_Rusty:7,Paint_White:7,Paint_Yellow:7,Paint_FireRed:7,Rubber_Black:4,Mother_Black:7,Mother_Red:7,Mother_Funnel:7,Mother_Deck_Green:2,Tug_Blue:7,Tug_Red:7,Tug_Deck_Red:2,Wood_Deck:2};
function weather(s,k,u,local){Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP,vWN;uniform vec3 jp;').replace('#include <project_vertex>','#include <project_vertex>\n'+(local?'vLP=transformed-jp;vWN=objectNormal;':'vLP=(modelMatrix*vec4(transformed,1.)).xyz-jp;vWN=normalize(mat3(modelMatrix)*objectNormal);'));
  let col='',rough='';
  if(k===1)col='vec3 lush=mix(vec3(.055,.115,.022),vec3(.105,.175,.035),n2.b),dr=mix(vec3(.2,.19,.075),vec3(.27,.235,.1),n2.g);float tv=dot(diffuseColor.rgb,vec3(.333))/.113,dw=smoothstep(.45,.72,n1.g);vec3 g=mix(lush,dr,dw*.8)*.72;float soil=max(smoothstep(.62,.85,n2.g*.6+n1.r*.5),fd.a*smoothstep(.25,.6,n2.g+.12));diffuseColor.rgb=mix(g,vec3(.155,.115,.072),soil*.62)*mix(1.,tv,.5);';
  if(k===2)col='diffuseColor.rgb*=.78+.5*n1.g+.22*(n2.g-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.115),smoothstep(.55,.8,n2.g)*.35);';
  if(k===3)col='float wet=smoothstep(2.1,1.1,vLP.y+(n2.g-.5)*1.6),al=smoothstep(1.3,.3,vLP.y+(n2.g-.5));diffuseColor.rgb*=.7+.7*n2.g+.25*(n1.g-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.1,.03),smoothstep(3.,4.6,vLP.y)*up*smoothstep(.45,.65,n2.g)*.7);diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.42,.4),wet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.055,.018),al*.7);',rough='roughnessFactor*=mix(1.,.38,smoothstep(2.1,1.1,vLP.y));';
  if(k===5)col='diffuseColor.rgb*=vec3(.62,.6,.5)+vec3(.55,.6,.45)*n1.g+.35*(n2.g-.5);';
  if(k===4||k===7){const m=k===7;col=`float st=smoothstep(.5,.74,texture2D(pat,vec2(hz/${m?'5.3':'3.7'},vLP.y/41.)).g*.72+texture2D(pat,vec2(hz/1.3,vLP.y/19.)).b*.28)*(1.-abs(vWN.y));diffuseColor.rgb*=.84+.32*n1.g+.14*(n2.g-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${m?'vec3(.62,.44,.3)':'vec3(.5,.47,.42)'},st*${m?'.55':'.75'});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.22,.16),up*smoothstep(.5,.78,n2.g)*.3);float wet=smoothstep(1.7,.9,vLP.y+(n2.g-.5)*.8);diffuseColor.rgb*=mix(1.,.5,wet);`;rough='roughnessFactor*=mix(1.,.42,smoothstep(1.7,.9,vLP.y));'}
  if(k===8)col='float st=smoothstep(.55,.8,texture2D(pat,vec2(hz/4.3,vLP.y/31.)).g*.72+texture2D(pat,vec2(hz/1.1,vLP.y/17.)).b*.28)*(1.-abs(vWN.y));diffuseColor.rgb*=1.02+.1*(n1.g-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.62,.45),st*.4);';
  if(local&&k===7)rough+='roughnessFactor=mix(roughnessFactor,1.,smoothstep(.1,-.5,vLP.y));';
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP,vWN;uniform sampler2D pat,fld;uniform float wT;').replace('#include <map_fragment>',`#include <map_fragment>
vec4 n1=texture2D(pat,vLP.xz/61.),n2=texture2D(pat,vLP.xz/13.+.3+vLP.y*.02);float hz=vLP.x*abs(vWN.z)+vLP.z*abs(vWN.x),up=max(vWN.y,0.);vec4 fd=texture2D(fld,(vLP.xz-vec2(-930.,-790.))/vec2(1680.,750.));float occ=mix(1.,fd.z,smoothstep(8.,5.,vLP.y)*smoothstep(.5,.8,up)*step(-930.,vLP.x)*step(vLP.x,750.)*step(vLP.z,-60.));${col}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ;reflectedLight.directDiffuse*=mix(1.,occ,.45);');
  if(k===6)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','float fl=texture2D(pat,vec2(hz/7.,vLP.y/9.-wT*.9)).g;totalEmissiveRadiance*=mix(vec3(1.4,.5,.12),vec3(2.2,1.7,1.),smoothstep(.4,.65,fl))*(.5+1.3*fl);')}
// alfa keluaran menandai piksel jetty/STS supaya bisa dilebur ke kabut, bukan muncul tiba-tiba
export function skin(ms,{jR,jA,...wu},local=false){
  for(const t of new Set(ms.map(o=>o.material))){const old=t.onBeforeCompile,k=local&&t.name==='Paint_White'?8:TK[t.name]||0,pre=t.userData.sss||t.userData.win||t.name==='Cargo_Hose',key=(local?'l':'')+(t.userData.win?'w':'')+(t.name==='Cargo_Hose'?'h':t.userData.sss?'js'+t.name:'j')+k;t.onBeforeCompile=(s,r)=>{if(pre)old.call(t,s,r);if(k)weather(s,k,wu,local);s.uniforms.jR=jR;s.uniforms.jA=jA;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float jR,jA;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*jR,jA);')};t.customProgramCacheKey=()=>key;t.needsUpdate=true}}
const L1=10.4,L2=10.8,TY=15.2,TZ=-25; // lengan bongkar muat: panjang dan poros
// [titik di kapal, kait di dolphin]
const LINES=[[[79.05,10.75,-9.7],[147.3,6.75,-51.4]],[[79.05,10.75,-9.9],[150.7,6.75,-52]],[[75.65,10.6,-11.2],[94.3,6.75,-51.4]],[[75.65,10.6,-11.4],[97.7,6.75,-52]],[[36.25,7.55,-15.7],[-49,6.6,-23.2]],[[-35.15,7.55,-15.7],[41,6.6,-23.2]],[[-89.75,7.9,-9.2],[-158.7,6.75,-51.4]],[[-89.75,7.9,-9.4],[-155.3,6.75,-52]],[[-85.35,7.8,-11.3],[-105.7,6.75,-51.4]],[[-85.35,7.8,-11.5],[-102.3,6.75,-52]]];
export class Jetty{
  constructor(){this.flora=new Flora(sssOn);this.jp=this.flora.jp;this.g=new T.Group();this.g.add(this.flora.g);this.g.visible=false;this.state='laut';this.d=FAR;this.lat=LAT;this.k=0;this.v=0;this.haze=1;this.jR=U(1);this.jA=U(0);this.ready=false}
  async load(url,parse,an,rope,pat,q){
    const g=await parse(await fetch(url));const m=this.model=g.scene;this.g.add(m);this.g.position.set(0,0,0);this.g.updateMatrixWorld(true);const ms=[];m.traverse(o=>o.isMesh&&ms.push(o));const inv=this.g.matrixWorld.clone().invert();
    let n=0;for(const o of ms){boxUV(o,inv,false);let p=o,s='';while(p&&p!==m){s=p.name+s;p=p.parent}windows(o,s);o.receiveShadow=true;o.castShadow=!s.includes('Shore_');if(++n%12===0)await pause()}
    const bark=new T.MeshStandardMaterial({name:'Bark',color:0x7a6a58,roughness:.9});await dress([...ms,{material:bark}],an,()=>{});const wu={jp:this.jp,pat:U(pat),fld:this.flora.map,wT:this.flora.wT};
    skin(ms,{...wu,jR:this.jR,jA:this.jA});
    this.arm=[1,2,3,4].map(i=>['In','Out','Cpl'].map(k=>m.getObjectByName(`MLA_${i}_${k}`)));this.gang=m.getObjectByName('Gangway_Arm');
    // tali tambat
    this.ropes=LINES.map(([a,b])=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),p=[];for(let i=0;i<=24;i++){const t=i/24,v=A.clone().lerp(B,t);v.y-=Math.sin(Math.PI*t)*Math.min(2.6,L*.028);p.push(v)}
      const c=new T.TubeGeometry(new T.CatmullRomCurve3(p),40,.075,7,false),u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*L,u.getY(i)*.5);const o=new T.Mesh(c,rope);o.castShadow=true;o.receiveShadow=true;o.visible=false;o.frustumCulled=false;this.g.add(o);return o});
    this.pose(0,0,0);await this.flora.build(ms.filter(o=>/^(Grass|Gravel|Forest)$/.test(o.material.name)&&o.name.startsWith('Shore_Ground')||false).map(o=>[o,{Grass:1,Gravel:2,Forest:3}[o.material.name]]),{pat,jR:this.jR,jA:this.jA,an,q,bark});this.ready=true}
  // kinematika balik dua batang: poros -> puncak -> kopling di flensa manifold kapal
  pose(arms,gang,rope){this.arm.forEach((a,i)=>{const t=ss(0,1,(arms*1.9-i*.3));const y0=6.6,z0=-22.2,y1=10.08,z1=-14.48; // posisi parkir dan posisi tersambung
      const mid=Math.sin(Math.PI*t),y=y0+(y1-y0)*t+mid*4.2+ (TY-10.4-y0)*0,z=z0+(z1-z0)*t+mid*.6,dy=y-TY,dz=z-TZ,r=Math.min(L1+L2-.05,Math.max(1.2,Math.hypot(dy,dz))),al=Math.acos((L1*L1+r*r-L2*L2)/(2*L1*r)),A=Math.atan2(dz,dy)-al,ay=L1*Math.cos(A),az=L1*Math.sin(A),B=-Math.atan2(dz-az,ay-dy);
      a[0].rotation.x=A;a[1].rotation.x=B-A;a[2].rotation.x=-B});
    this.gang.rotation.x=1.665*ss(0,1,gang);this.ropes.forEach((o,i)=>{const t=ss(0,1,rope*1.8-i*.08);o.visible=t>.002;o.geometry.setDrawRange(0,Math.floor(t*40)*7*6)})}
  toggle(){if(!this.ready)return false;if(this.state==='laut'){this.state='mendekat';this.d=FAR;this.lat=LAT;this.k=0;this.pose(0,0,0)}else if(this.state==='sandar'){this.state='lepas'}else return false;return true}
  get active(){return this.state!=='laut'}
  get gap(){return Math.abs(this.d)}
  get moving(){return this.state==='mendekat'||this.state==='lepas'}
  update(dt,cam){if(!this.active){this.g.visible=false;this.haze=1;return}
    const near=x=>Math.min(1.2,.1+.35*Math.sqrt(x));this.v=0;
    if(this.state==='mendekat'){if(this.d>0){this.v=Math.min(60,this.d/18+near(this.d));this.d=Math.max(0,this.d-this.v*dt);if(this.d<.02)this.d=0}
      if(this.d<34)this.lat=Math.max(0,this.lat-Math.min(2,.1+this.lat*.085+.1*Math.sqrt(this.lat))*ss(34,8,this.d)*dt);if(this.d===0&&this.lat<.03){this.lat=0;this.state='sandar';this.k=0}}
    else if(this.state==='sandar'){if(this.k<1){this.k=Math.min(1,this.k+dt/18);this.pose(ss(.3,1,this.k),ss(.25,.7,this.k),ss(0,.55,this.k));this.anim=true}else this.anim=false}
    else if(this.state==='lepas'){if(this.k>0){this.k=Math.max(0,this.k-dt/11);this.pose(ss(.3,1,this.k),ss(.25,.7,this.k),ss(0,.55,this.k));this.anim=true}
      else{this.anim=false;const o=LAT-this.lat;if(o>.01)this.lat=Math.min(LAT,this.lat+Math.min(2.2,.12+o*.12,.12+this.lat*.2)*dt);if(this.lat>LAT*.45){const x=-this.d;this.v=Math.min(60,x/18+Math.min(1.6,.12+.35*Math.sqrt(x)));this.d-=this.v*dt}if(this.d<=-FAR){this.state='laut'}}}
    this.g.visible=this.state!=='laut';this.g.position.set(this.d,0,-this.lat);this.haze=ss(820,1750,this.gap);this.flora.update(dt,cam,this.g.position)}
}
