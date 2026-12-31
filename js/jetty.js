// Jetty curah cair: muncul dari kabut, kapal mendekat perlahan lalu sandar. Dijalankan dengan tombol Spasi.
import * as T from 'three';
import {U,pause} from './common.js';
import {dress,boxUV} from './materials.js';
const FAR=1900,LAT=42,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const L1=10.4,L2=10.8,TY=15.2,TZ=-25; // lengan bongkar muat: panjang dan poros
// [titik di kapal, kait di dolphin]
const LINES=[[[79.05,10.75,-9.7],[147.3,6.75,-51.4]],[[79.05,10.75,-9.9],[150.7,6.75,-52]],[[75.65,10.6,-11.2],[94.3,6.75,-51.4]],[[75.65,10.6,-11.4],[97.7,6.75,-52]],[[36.25,7.55,-15.7],[-49,6.6,-23.2]],[[-35.15,7.55,-15.7],[41,6.6,-23.2]],[[-89.75,7.9,-9.2],[-158.7,6.75,-51.4]],[[-89.75,7.9,-9.4],[-155.3,6.75,-52]],[[-85.35,7.8,-11.3],[-105.7,6.75,-51.4]],[[-85.35,7.8,-11.5],[-102.3,6.75,-52]]];
export class Jetty{
  constructor(){this.g=new T.Group();this.g.visible=false;this.state='laut';this.d=FAR;this.lat=LAT;this.k=0;this.v=0;this.haze=1;this.jR=U(1);this.jA=U(0);this.ready=false}
  async load(url,parse,an,rope){
    const g=await parse(await fetch(url));const m=this.model=g.scene;this.g.add(m);this.g.position.set(0,0,0);this.g.updateMatrixWorld(true);const ms=[];m.traverse(o=>o.isMesh&&ms.push(o));const inv=this.g.matrixWorld.clone().invert();
    let n=0;for(const o of ms){boxUV(o,inv,false);let p=o,s='';while(p&&p!==m){s=p.name+s;p=p.parent}o.receiveShadow=true;o.castShadow=!s.includes('Shore_');if(++n%12===0)await pause()}
    await dress(ms,an,()=>{});
    // alfa keluaran menandai piksel jetty supaya bisa dilebur ke kabut, bukan muncul tiba-tiba
    for(const t of new Set(ms.map(o=>o.material))){const old=t.onBeforeCompile,key=t.userData.sss?'js':'j';t.onBeforeCompile=(s,r)=>{if(t.userData.sss)old.call(t,s,r);s.uniforms.jR=this.jR;s.uniforms.jA=this.jA;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float jR,jA;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*jR,jA);')};t.customProgramCacheKey=()=>key;t.needsUpdate=true}
    this.arm=[1,2,3,4].map(i=>['In','Out','Cpl'].map(k=>m.getObjectByName(`MLA_${i}_${k}`)));this.gang=m.getObjectByName('Gangway_Arm');
    // tali tambat
    this.ropes=LINES.map(([a,b])=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),p=[];for(let i=0;i<=24;i++){const t=i/24,v=A.clone().lerp(B,t);v.y-=Math.sin(Math.PI*t)*Math.min(2.6,L*.028);p.push(v)}
      const c=new T.TubeGeometry(new T.CatmullRomCurve3(p),40,.075,7,false),u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*L,u.getY(i)*.5);const o=new T.Mesh(c,rope);o.castShadow=true;o.receiveShadow=true;o.visible=false;o.frustumCulled=false;this.g.add(o);return o});
    this.pose(0,0,0);this.ready=true}
  // kinematika balik dua batang: poros -> puncak -> kopling di flensa manifold kapal
  pose(arms,gang,rope){this.arm.forEach((a,i)=>{const t=ss(0,1,(arms*1.9-i*.3));const y0=6.6,z0=-22.2,y1=10.08,z1=-14.48; // posisi parkir dan posisi tersambung
      const mid=Math.sin(Math.PI*t),y=y0+(y1-y0)*t+mid*4.2+ (TY-10.4-y0)*0,z=z0+(z1-z0)*t+mid*.6,dy=y-TY,dz=z-TZ,r=Math.min(L1+L2-.05,Math.max(1.2,Math.hypot(dy,dz))),al=Math.acos((L1*L1+r*r-L2*L2)/(2*L1*r)),A=Math.atan2(dz,dy)-al,ay=L1*Math.cos(A),az=L1*Math.sin(A),B=-Math.atan2(dz-az,ay-dy);
      a[0].rotation.x=A;a[1].rotation.x=B-A;a[2].rotation.x=-B});
    this.gang.rotation.x=1.665*ss(0,1,gang);this.ropes.forEach((o,i)=>{const t=ss(0,1,rope*1.8-i*.08);o.visible=t>.002;o.geometry.setDrawRange(0,Math.floor(t*40)*7*6)})}
  toggle(){if(!this.ready)return false;if(this.state==='laut'){this.state='mendekat';this.d=FAR;this.lat=LAT;this.k=0;this.pose(0,0,0)}else if(this.state==='sandar'){this.state='lepas'}else return false;return true}
  get active(){return this.state!=='laut'}
  get gap(){return Math.abs(this.d)}
  get moving(){return this.state==='mendekat'||this.state==='lepas'}
  update(dt){if(!this.active){this.g.visible=false;this.haze=1;return}
    const near=x=>Math.min(1.2,.1+.35*Math.sqrt(x));this.v=0;
    if(this.state==='mendekat'){if(this.d>0){this.v=Math.min(60,this.d/18+near(this.d));this.d=Math.max(0,this.d-this.v*dt);if(this.d<.02)this.d=0}
      if(this.d<34)this.lat=Math.max(0,this.lat-Math.min(2,.1+this.lat*.085+.1*Math.sqrt(this.lat))*ss(34,8,this.d)*dt);if(this.d===0&&this.lat<.03){this.lat=0;this.state='sandar';this.k=0}}
    else if(this.state==='sandar'){if(this.k<1){this.k=Math.min(1,this.k+dt/18);this.pose(ss(.3,1,this.k),ss(.25,.7,this.k),ss(0,.55,this.k));this.anim=true}else this.anim=false}
    else if(this.state==='lepas'){if(this.k>0){this.k=Math.max(0,this.k-dt/11);this.pose(ss(.3,1,this.k),ss(.25,.7,this.k),ss(0,.55,this.k));this.anim=true}
      else{this.anim=false;const o=LAT-this.lat;if(o>.01)this.lat=Math.min(LAT,this.lat+Math.min(2.2,.12+o*.12,.12+this.lat*.2)*dt);if(this.lat>LAT*.45){const x=-this.d;this.v=Math.min(60,x/18+Math.min(1.6,.12+.35*Math.sqrt(x)));this.d-=this.v*dt}if(this.d<=-FAR){this.state='laut'}}}
    this.g.visible=this.state!=='laut';this.g.position.set(this.d,0,-this.lat);this.haze=ss(820,1750,this.gap)}
}
