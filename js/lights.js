// Lampu malam: lensa menyala, cahaya kamar, pendar tiap lampu, dan lampu sorot yang menerangi geladak.
import * as T from 'three';
import {U} from './common.js';
import {lamps,winK} from './materials.js';
import shore from './shore.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),WARM=[1,.72,.4],COOL=[.86,.93,1],COL={Lamp_Lens:WARM,NavLight_Red:[1,.05,.03],NavLight_Green:[.04,1,.28],Flare_Flame:[1,.42,.1]};
let sd=4711;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
// satukan titik-titik lensa yang berdekatan menjadi satu lampu, dalam koordinat root
export function findLamps(root,out=[]){root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),M=new T.Matrix4(),v=V(0,0,0);root.traverse(o=>{if(!o.isMesh||!COL[o.material.name])return;const P=o.geometry.attributes.position,c=[],nm=o.material.name,gap=nm==='Flare_Flame'?9:1.1;M.multiplyMatrices(inv,o.matrixWorld);
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);let q=c.find(a=>a.p.distanceToSquared(v)<gap*gap);if(!q)c.push(q={p:v.clone(),s:V(0,0,0),n:0});q.s.add(v);q.n++}
    for(const q of c)out.push({p:q.s.divideScalar(q.n),c:COL[nm],s:nm==='Flare_Flame'?5:nm==='Lamp_Lens'?1:.7})});return out}
// lampu tambahan di darat: jalan, kilang, dan kebun tangki
export function shoreLamps(model){const out=[];for(const[a,b,c,e,w]of shore.s){const L=Math.hypot(c-a,e-b),X=(c-a)/L,Z=(e-b)/L;for(let t=8,k=0;t<L;t+=27,k++){const s=k%2?1:-1;out.push({p:V(a+X*t-Z*s*(w+.5),11.4,b+Z*t+X*s*(w+.5)),c:[1,.6,.26],s:1.25})}}
  const pick=(name,gap,n,low,col,s)=>{const o=model.getObjectByName(name);if(!o)return;const v=V(0,0,0),g=[],all=[];o.traverse(m=>m.isMesh&&all.push(m));for(let i=0;i<9000&&g.length<n;i++){const m=all[rnd()*all.length|0],P=m.geometry.attributes.position;v.fromBufferAttribute(P,rnd()*P.count|0).applyMatrix4(m.matrixWorld);if(v.y<low||g.some(q=>q.distanceToSquared(v)<gap*gap))continue;g.push(v.clone())}for(const p of g)out.push({p,c:rnd()<.25?COOL:col,s})};
  pick('Shore_Refinery',8,90,9,[1,.74,.42],1.1);pick('Shore_Tank_Farm',17,70,12,[1,.78,.5],.9);pick('Shore_Buildings',16,16,8,COOL,1);return out}
const sh={k:U(0),vp:U(1),depT:U(null),nf:U(new T.Vector2()),man:U(1),fogA:U(1)};
export class Lights{
  constructor(){this.s=new T.Scene();this.s.matrixWorldAutoUpdate=false;this.g=[];this.k=0;
    // [posisi, kuat cahaya (cd), jangkauan]: depan anjungan, manifold, tiang depan, buritan, lalu dua untuk jetty atau kapal induk
    this.deck=[[V(-51,17,0),900,85],[V(-2,19,1),750,75],[V(62,17,0),520,70],[V(-90,15,0),330,48]].map(a=>this.point(...a));this.site=[0,1].map(()=>this.point(V(0,-500,0),0,110));this.all=[...this.deck,...this.site]}
  point(p,i,r){const l=new T.PointLight(0xffd9a6,0,r,2);l.position.copy(p);l.userData.i=i;return l}
  // pendar lampu: dijumlahkan ke gambar HDR setelah air, jadi ikut bloom dan tidak tertutup air
  add(root,list,fade){if(!list.length)return;const g=new T.BufferGeometry(),n=list.length,c=new Float32Array(n*4),p=new Float32Array(n*3);list.forEach((l,i)=>{l.p.toArray(p,i*3);c.set([...l.c,l.s],i*4)});g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('lc',new T.BufferAttribute(c,4));
    const m=new T.ShaderMaterial({uniforms:{...sh,fade:U(1)},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:`attribute vec4 lc;uniform float k,vp,fade,fogA;varying vec3 c;varying float vZ;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float D=-m.z;m.xyz*=1.-.45/max(D,1.);vZ=-m.z;float s=vp*projectionMatrix[1][1]*1.5*lc.w/max(D,1.),z=clamp(s,2.6,vp*.2);c=lc.rgb*k*fade*min(1.,s/z*1.6)*exp(-pow(max(D-220.,0.)/2300.,1.1)*fogA*.7)*min(1.,D/14.);gl_PointSize=z;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`uniform sampler2D depT;uniform vec2 nf;uniform float man;varying vec3 c;varying float vZ;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;if(man>0.){float d=texelFetch(depT,ivec2(gl_FragCoord.xy),0).x,z=-nf.x*nf.y/((nf.y-nf.x)*d-nf.y);if(z<vZ)discard;}float a=exp(-r*26.)*9.+exp(-r*5.)*.5*(1.-r);gl_FragColor=vec4(c*a,0.);}`});
    const o=new T.Points(g,m);o.frustumCulled=false;o.matrixAutoUpdate=false;this.s.add(o);this.g.push({o,root,fade,f:m.uniforms.fade})}
  set(k){this.k=k;sh.k.value=k;winK.value=k*1.5;for(const l of lamps)l.m.emissiveIntensity=l.i*(1+k*(l.flame?1.4:5));for(const l of this.deck)l.intensity=l.userData.i*k}
  place(a,b,i,j){const[s,t]=this.site;s.position.copy(a);t.position.copy(b);s.intensity=i*this.k;t.intensity=j*this.k}
  // cam dan rt: layar utama (uji kedalaman manual) atau peta refleksi (pakai depth buffer-nya sendiri)
  render(R,cam,rt,h,post,near){if(this.k<.01)return;sh.vp.value=h;sh.man.value=post?1:0;if(post){sh.depT.value=post.dep.value;sh.nf.value.set(cam.near,cam.far)}for(const q of this.g){let v=true,r=q.root;while(r){if(!r.visible){v=false;break}r=r.parent}q.o.visible=v;q.o.matrixWorld.copy(q.root.matrixWorld);q.f.value=q.fade?q.fade():1}
    const a=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);R.render(this.s,cam);R.autoClear=a}
}
