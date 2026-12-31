// Vegetasi pulau: pohon prosedural (cabang rekursif + kartu daun) dengan instancing dan LOD, serta bilah rumput.
import * as T from 'three';
import {U,pause} from './common.js';
import shore from './shore.js';
const PI2=Math.PI*2,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
let sd=20261231;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
const V=(x,y,z)=>new T.Vector3(x,y,z);
// ---------- atlas daun prosedural: rimbun, ketapang, pelepah kelapa, jarum cemara ----------
function atlas(an){const N=1024,h=N/2,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');
  const leaf=(x,y,a,l,w,hue,s,li)=>{g.save();g.translate(x,y);g.rotate(a);const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,`hsl(${hue},${s}%,${li*.72}%)`);q.addColorStop(.6,`hsl(${hue},${s}%,${li}%)`);q.addColorStop(1,`hsl(${hue-8},${s}%,${li*1.18}%)`);g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.25,-w,l*.75,-w*.9,l,0);g.bezierCurveTo(l*.75,w*.9,l*.25,w,0,0);g.fill();g.strokeStyle=`hsla(${hue-10},${s}%,${li*1.5}%,.5)`;g.lineWidth=1.3;g.beginPath();g.moveTo(0,0);g.lineTo(l*.95,0);g.stroke();g.restore()};
  const clip=(i,f)=>{g.save();g.beginPath();g.rect((i%2)*h+3,(i>>1)*h+3,h-6,h-6);g.clip();g.translate((i%2)*h+h/2,(i>>1)*h+h/2);f();g.restore()};
  clip(0,()=>{for(let k=0;k<9;k++){const a=k/9*PI2+R(-.2,.2);g.strokeStyle='hsl(32,25%,20%)';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*150,Math.sin(a)*150);g.stroke()}for(let k=0;k<250;k++){const r=Math.sqrt(rnd())*200,a=R(0,PI2);leaf(Math.cos(a)*r,Math.sin(a)*r,a+R(-1.1,1.1),R(30,52),R(8,13),R(84,108),R(38,56),R(17,34)+(k>150?6:0))}});
  clip(1,()=>{for(let k=0;k<78;k++){const r=Math.sqrt(rnd())*165,a=R(0,PI2);leaf(Math.cos(a)*r*.7,Math.sin(a)*r*.7,a+R(-.7,.7),R(78,118),R(22,34),k%17===0?R(14,34):R(82,104),R(42,58),R(19,33))}});
  clip(2,()=>{g.strokeStyle='hsl(62,40%,34%)';g.lineWidth=9;g.beginPath();g.moveTo(0,h/2);g.lineTo(0,-h/2+20);g.stroke();for(let k=0;k<33;k++){const y=h/2-14-k*(h-40)/33,t=k/33,l=(.35+1.1*Math.sin(Math.PI*(t*.86+.1)))*165;for(const s of[-1,1])leaf(0,y,s>0?-.42-t*.35:Math.PI+.42+t*.35,l*R(.8,1.08),R(5.5,8),R(78,96),R(40,54),R(20,35))}});
  // jarum cemara: rumpun menjuntai yang terpisah, supaya siluetnya tetap berlubang dari jauh
  clip(3,()=>{for(let c=0;c<17;c++){const a=c*2.39996,q=Math.sqrt((c+.4)/17),X=Math.cos(a)*q*196,Y=Math.sin(a)*q*150-62;g.strokeStyle='hsl(30,22%,17%)';g.lineWidth=3;g.beginPath();g.moveTo(X*.3,Y*.4-60);g.quadraticCurveTo(X*.8,Y-22,X,Y);g.stroke();
    for(let k=0;k<30;k++){const x=X+R(-15,15),l=R(45,112)*(1-Math.abs(x-X)/26);g.strokeStyle=`hsl(${R(86,112)},${R(26,42)}%,${R(14,31)}%)`;g.lineWidth=R(2,4);g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(x,Y+l*.3,x+(x-X)*.9+X*.05,Y+l);g.stroke()}}});
  const im=g.getImageData(0,0,N,N),d=im.data,av=[[52,68,26],[62,80,28],[70,84,34],[44,60,30]];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,q=av[(y>=h?2:0)+(x>=h?1:0)],a=d[i+3]/255;for(let k=0;k<3;k++)d[i+k]=d[i+k]*a+q[k]*(1-a)}
  // baris 0 = bawah tekstur
  const o=new Uint8Array(d.length);for(let y=0;y<N;y++)o.set(d.subarray((N-1-y)*N*4,(N-y)*N*4),y*N*4);const t=new T.DataTexture(o,N,N);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=an;t.needsUpdate=true;return t}
const CELL=[[0,.5],[.5,.5],[0,0],[.5,0]];
// ---------- pembuat pohon ----------
class Tree{constructor(){this.b={p:[],n:[],u:[],c:[],i:[]};this.l={p:[],n:[],u:[],c:[],i:[]}}
  tube(pts,rs,seg,shade=1){const b=this.b;let ln=0,prev=-1;for(let k=0;k<pts.length;k++){const d=(k<pts.length-1?pts[k+1].clone().sub(pts[k]):pts[k].clone().sub(pts[k-1])).normalize(),a=V(0,0,1).cross(d);if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();const e=d.clone().cross(a),s=b.p.length/3;if(k)ln+=pts[k].distanceTo(pts[k-1]);
      for(let j=0;j<=seg;j++){const t=j/seg*PI2,n=a.clone().multiplyScalar(Math.cos(t)).addScaledVector(e,Math.sin(t));b.p.push(pts[k].x+n.x*rs[k],pts[k].y+n.y*rs[k],pts[k].z+n.z*rs[k]);b.n.push(n.x,n.y,n.z);b.u.push(j/seg*Math.max(.25,Math.round(rs[0]*6)/2),ln);const q=shade*(.62+.38*cl(pts[k].y/2.5));b.c.push(q,q,q)}
      if(prev>=0)for(let j=0;j<seg;j++)b.i.push(prev+j,prev+j+1,s+j,s+j,prev+j+1,s+j+1);prev=s}}
  quad(P,uv,cell,sh){const l=this.l,s=l.p.length/3,[cx,cy]=CELL[cell];for(let k=0;k<4;k++){l.p.push(P[k].x,P[k].y,P[k].z);l.n.push(0,1,0);l.u.push(cx+.004+uv[k][0]*.492,cy+.004+uv[k][1]*.492);l.c.push(sh,sh,sh)}l.i.push(s,s+1,s+2,s,s+2,s+3)}
  card(c,w,h,cell,tilt=.9,up=null){const a=R(0,PI2),r=V(Math.cos(a),R(-tilt,tilt)*.6,Math.sin(a)).normalize(),u=(up||V(R(-tilt,tilt),1,R(-tilt,tilt))).clone();u.addScaledVector(r,-u.dot(r)).normalize();r.multiplyScalar(w/2);u.multiplyScalar(h/2);this.quad([c.clone().sub(r).sub(u),c.clone().add(r).sub(u),c.clone().add(r).add(u),c.clone().sub(r).add(u)],[[0,0],[1,0],[1,1],[0,1]],cell,1)}
  // normal daun mengikuti bentuk tajuk; bagian dalam dan bawah digelapkan (AO)
  finish(c,rx,ry,flat=.25){const l=this.l;for(let i=0;i<l.p.length;i+=3){const x=(l.p[i]-c.x)/rx,y=(l.p[i+1]-c.y)/ry,z=(l.p[i+2]-c.z)/rx,m=Math.hypot(x,y,z)||1,n=V(x/m,y/m+flat,z/m).normalize();l.n[i]=n.x;l.n[i+1]=n.y;l.n[i+2]=n.z;const q=(.42+.58*sm(.15,1,m))*(.68+.32*sm(-.9,.7,y));l.c[i]*=q;l.c[i+1]*=q;l.c[i+2]*=q}
    const g=o=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(o.p,3));q.setAttribute('normal',new T.Float32BufferAttribute(o.n,3));q.setAttribute('uv',new T.Float32BufferAttribute(o.u,2));q.setAttribute('color',new T.Float32BufferAttribute(o.c,3));q.setIndex(o.i);return q};return[g(this.b),g(l)]}}
const bend=(p,d,len,n,wob)=>{const o=[p.clone()];let q=p.clone(),e=d.clone();for(let i=0;i<n;i++){e.add(V(R(-wob,wob),R(-wob*.3,wob*.5),R(-wob,wob))).normalize();q=q.clone().addScaledVector(e,len/n);o.push(q)}return[o,e]};
// pohon peneduh bertajuk lebar (trembesi)
function broad(lod,seed){sd=seed;const t=new Tree(),H=7.2,mx=[4,3,1][lod],cs=[1.75,2.9,5.2][lod];
  const grow=(p,d,len,r,k)=>{const[o,e]=bend(p,d,len,lod?1:2,.16);t.tube(o,o.map((_,i)=>r*(1-.38*i/(o.length-1))),[7,5,3,3,3][k]-(lod>1?1:0)||3,.95);const q=o[o.length-1];
    if(k>=mx||(k>=2&&lod<2&&k===mx-1)){const n=lod===0?(k===mx?3:1):lod===1?2:3;for(let i=0;i<n;i++)t.card(q.clone().add(V(R(-.8,.8),R(-.2,.7),R(-.8,.8)).multiplyScalar(lod>1?2.2:1)),cs*R(.85,1.2),cs*R(.7,1),0,1.1)}
    if(k<mx){const n=k===0?4:3,a0=R(0,PI2);for(let i=0;i<n;i++){const a=a0+i/n*PI2+R(-.3,.3),s=R(.62,1.0),w=V(Math.cos(a)*Math.sin(s),Math.cos(s),Math.sin(a)*Math.sin(s)),x=w.clone().lerp(e,.32);x.y=Math.max(x.y,.1+.12*k);grow(q,x.normalize(),len*R(.66,.82),r*.6,k+1)}}};
  grow(V(0,-.3,0),V(R(-.08,.08),1,R(-.08,.08)).normalize(),3.1,.36,0);return t.finish(V(0,H*.86,0),5.4,3.2,.35)}
// ketapang: tajuk bertingkat
function tiered(lod,seed){sd=seed;const t=new Tree(),H=9,[tr]=bend(V(0,-.3,0),V(0,1,0),H,lod?3:7,.05);t.tube(tr,tr.map((_,i)=>.26*(1-.75*i/(tr.length-1))),[8,5,3][lod],.95);
  const at=y=>{const u=cl(y/H)*(tr.length-1),i=Math.min(tr.length-2,u|0);return tr[i].clone().lerp(tr[i+1],u-i)},nt=[5,5,4][lod];for(let k=0;k<nt;k++){const y=3+k*(H-3)/nt*1.06,L=(3.7-k*.5)*R(.9,1.1),n=[7,5,3][lod],a0=R(0,PI2);for(let j=0;j<n;j++){const a=a0+j/n*PI2+R(-.2,.2),d=V(Math.cos(a),R(.08,.2),Math.sin(a)).normalize(),b=at(y),[o]=bend(b,d,L,lod?1:3,.08);if(lod<2)t.tube(o,o.map((_,i)=>.075*(1-.7*i/(o.length-1))),3,.85);
      const m=[4,2,1][lod],s=[1.35,2.15,3.6][lod];for(let i=1;i<=m;i++){const c=b.clone().addScaledVector(d,L*(i+.1)/m*.98);c.y+=.18+R(-.12,.15);t.card(c,s*R(.9,1.2),s*R(.8,1.05),1,.35,V(R(-1,1),R(.2,.5),R(-1,1)))}}}
  t.card(V(0,H+.3,0),1.6,1.4,1);return t.finish(V(0,6,0),4,4.2,.55)}
// kelapa: batang melengkung dan pelepah menjuntai
function palm(lod,seed){sd=seed;const t=new Tree(),H=R(8.5,11.5),lean=R(.8,2.4),la=R(0,PI2),n=[12,5,2][lod],tr=[];for(let i=0;i<=n;i++){const u=i/n;tr.push(V(Math.cos(la)*lean*u*u,-.3+H*u,Math.sin(la)*lean*u*u))}t.tube(tr,tr.map((_,i)=>.2-.075*(i/n)+(i===0?.09:0)+(lod===0?(i%2)*.012:0)),[8,5,3][lod],1);const top=tr[n];
  if(lod===0)for(let k=0;k<7;k++){const a=k/7*PI2;t.tube([top.clone().add(V(Math.cos(a)*.16,-.22,Math.sin(a)*.16)),top.clone().add(V(Math.cos(a)*.3,-.42,Math.sin(a)*.3))],[.13,.11],5,.7)}
  const nf=[22,14,8][lod],ns=[8,4,2][lod];for(let k=0;k<nf;k++){const a=k*2.39996+R(-.1,.1),el=mixf(1.15,-.35,k/nf)+R(-.08,.08),L=R(3.5,4.4),w=[.62,.72,.95][lod],dir=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a));let q=top.clone().add(V(0,.1,0)),e=el;const P=[];for(let i=0;i<=ns;i++){const u=i/ns,d=dir.clone().multiplyScalar(Math.cos(e)).add(V(0,Math.sin(e),0));P.push([q.clone(),u,V(-Math.cos(a)*Math.sin(e),Math.cos(e),-Math.sin(a)*Math.sin(e))]);q=q.clone().addScaledVector(d,L/ns);e-=(1.75+.25*(k/nf))/ns*(.6+.9*u)}
    for(let i=0;i<ns;i++)for(const s of[-1,1]){const f=([p,u,up],o)=>p.clone().addScaledVector(side,s*o*w).addScaledVector(up,-o*w*.42),A=P[i],B=P[i+1],x=s>0?1:0;t.quad([f(A,0),f(A,1),f(B,1),f(B,0)],[[.5,A[1]],[x,A[1]],[x,B[1]],[.5,B[1]]],2,1)}}
  return t.finish(top.clone().add(V(0,-1.2,0)),3.6,2.6,.6)}
const mixf=(a,b,t)=>a+(b-a)*t;
// cemara laut: tinggi dan meruncing
function pine(lod,seed){sd=seed;const t=new Tree(),H=R(12,15),[tr]=bend(V(0,-.3,0),V(0,1,0),H,lod?3:8,.03);t.tube(tr,tr.map((_,i)=>.24*(1-.86*i/(tr.length-1))),[7,5,3][lod],.9);const n=[96,36,12][lod],s=[1.75,2.8,4.6][lod];
  for(let k=0;k<n;k++){const u=(k+.5)/n,y=2.2+u*(H-2),r=(3.3*(1-u)**.7+.2)*R(.3,1),a=k*2.39996,c=V(Math.cos(a)*r+tr[Math.min(tr.length-1,Math.round(u*(tr.length-1)))].x,y,Math.sin(a)*r);if(lod===0&&k%2===0)t.tube([V(c.x-Math.cos(a)*r,y-.5,c.z-Math.sin(a)*r),c],[.05,.018],3,.8);t.card(c,s*R(.8,1.05)*(1.15-u*.55),s*R(.95,1.2)*(1.1-u*.35),3,.22)}
  return t.finish(V(0,H*.5,0),2.7,H*.56,.2)}
function shrub(lod,seed){sd=seed;const t=new Tree(),n=[34,13,5][lod],s=[.85,1.35,2.2][lod];t.tube([V(0,-.2,0),V(0,.5,0)],[.05,.03],3);for(let k=0;k<n;k++){const a=R(0,PI2),r=Math.sqrt(rnd())*1.15;t.card(V(Math.cos(a)*r,.45+R(0,1)*(1.25-r*.6),Math.sin(a)*r),s*R(.8,1.2),s*R(.7,1),k%5?0:1,.8)}return t.finish(V(0,.55,0),1.35,1.1,.5)}
const SPEC=[[broad,2,4.6],[tiered,1,3.6],[palm,3,2.6],[pine,2,2.4],[shrub,2,1.2]];
// jarak ke area terlarang (tangki, gedung, jalan)
function clear(x,z){let d=1e3;for(const[a,b,r]of shore.c)d=Math.min(d,Math.hypot(x-a,z-b)-r);for(const[a,b,c,e]of shore.r){const u=Math.max(a-x,x-b),v=Math.max(c-z,z-e);d=Math.min(d,u>0&&v>0?Math.hypot(u,v):Math.max(u,v))}
  for(const[a,b,c,e,w]of shore.s){const X=c-a,Z=e-b,t=cl(((x-a)*X+(z-b)*Z)/(X*X+Z*Z));d=Math.min(d,Math.hypot(x-a-X*t,z-b-Z*t)-w)}return d}
const coast=(x,z)=>{let m=1e9;const c=shore.coast;for(let i=0;i<c.length-1;i++){const[a,b]=c[i],[p,q]=c[i+1],X=p-a,Z=q-b,t=cl(((x-a)*X+(z-b)*Z)/(X*X+Z*Z)),d=(x-a-X*t)**2+(z-b-Z*t)**2;if(d<m)m=d}return Math.sqrt(m)};
const GX=-930,GZ=-790,GW=1120,GH=500,CS=1.5,CH=36;
const WIND=`uniform float wT;vec2 gust(vec2 p){float a=wT*1.05+p.x*.045+p.y*.03,b=wT*2.3+p.x*.11-p.y*.07;return vec2(sin(a)+.45*sin(b)+.55,cos(a*.8+1.)*.45+.25*sin(b*1.3));}\n`;
export class Flora{
  constructor(sss){this.sss=sss;this.g=new T.Group();this.wT=U(0);this.map=U(null);this.jp=U(V(0,0,0));this.ready=false;this.at=V(1e9,0,0)}
  // peta pulau: kerapatan rumput, tinggi tanah, dan oklusi di sekitar benda
  field(ground){const h=new Float32Array(GW*GH).fill(-99),k=new Uint8Array(GW*GH);this.hill=[];
    for(const[m,kind]of ground){const P=m.geometry.attributes.position,I=m.geometry.index,a=V(),b=V(),c=V();for(let i=0;i<I.count;i+=3){a.fromBufferAttribute(P,I.getX(i)).applyMatrix4(m.matrixWorld);b.fromBufferAttribute(P,I.getX(i+1)).applyMatrix4(m.matrixWorld);c.fromBufferAttribute(P,I.getX(i+2)).applyMatrix4(m.matrixWorld);
        if(kind===3){this.hill.push([a.clone(),b.clone(),c.clone()]);continue}
        const x0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-GX)/CS)),x1=Math.min(GW-1,Math.ceil((Math.max(a.x,b.x,c.x)-GX)/CS)),z0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-GZ)/CS)),z1=Math.min(GH-1,Math.ceil((Math.max(a.z,b.z,c.z)-GZ)/CS)),D=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(D)<1e-6)continue;
        for(let j=z0;j<=z1;j++)for(let q=x0;q<=x1;q++){const x=GX+(q+.5)*CS,z=GZ+(j+.5)*CS,u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/D,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/D,w=1-u-v;if(u<-.02||v<-.02||w<-.02)continue;const o=j*GW+q;h[o]=u*a.y+v*b.y+w*c.y;k[o]=kind}}}
    const D=this.D=new Float32Array(GW*GH*4);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const o=j*GW+i,q=o*4;D[q+2]=1;D[q+1]=h[o]>-90?h[o]:5.4;if(!k[o])continue;const d=clear(GX+(i+.5)*CS,GZ+(j+.5)*CS);D[q]=k[o]===1?cl((d-.2)/1.6):0;D[q+3]=cl(1-d/7);D[q+2]=1-.42*Math.exp(-Math.max(0,d)/2.2)}}
  h(x,z){const i=Math.floor((x-GX)/CS),j=Math.floor((z-GZ)/CS);if(i<0||j<0||i>=GW||j>=GH)return null;const q=(j*GW+i)*4;return[this.D[q],this.D[q+1],this.D[q+3]]}
  dark(x,z,r,s){const n=Math.ceil(r*1.6/CS),ci=(x-GX)/CS,cj=(z-GZ)/CS;for(let j=Math.floor(cj)-n;j<=cj+n;j++)for(let i=Math.floor(ci)-n;i<=ci+n;i++){if(i<0||j<0||i>=GW||j>=GH)continue;const d=Math.hypot(i+.5-ci,j+.5-cj)*CS/r;this.D[(j*GW+i)*4+2]*=1-s*Math.exp(-d*d*1.6)}}
  async build(ground,{pat,jR,jA,an,q,bark}){
    this.field(ground);await pause();sd=9127;const tr=this.trees=[],grid=new Map(),key=(x,z)=>(x/8|0)+','+(z/8|0),free=(x,z,r)=>{const a=x/8|0,b=z/8|0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of grid.get((a+i)+','+(b+j))||[])if((o[0]-x)**2+(o[1]-z)**2<(o[2]+r)**2*.55)return false;return true};
    const put=(s,x,z,k)=>{const e=this.h(x,z);if(!e||e[0]<.9)return false;const r=SPEC[s][2]*k*(s===4?.8:1);if(!free(x,z,r))return false;const K=key(x,z);grid.has(K)||grid.set(K,[]);grid.get(K).push([x,z,r]);
      const m=new T.Matrix4().compose(V(x,e[1],z),new T.Quaternion().setFromEuler(new T.Euler(R(-.04,.04),R(0,PI2),R(-.04,.04))),V(k*R(.92,1.08),k*R(.9,1.12),k*R(.92,1.08))),g=R(.82,1.14);tr.push({s,v:rnd()*SPEC[s][1]|0,x,y:e[1],z,m,c:[g*R(.92,1.12),g,g*R(.84,1.05)]});this.dark(x,z,r*.95,s===4?.4:.5);return true};
    // deretan kelapa di tepi jalan, lalu sebaran alami menurut jarak dari pantai
    for(const[a,b,c,e,w]of shore.s){const L=Math.hypot(c-a,e-b),X=(c-a)/L,Z=(e-b)/L;for(let t=6;t<L;t+=12.5)for(const s of[-1,1])put(2,a+X*t-Z*s*(w+2.6),b+Z*t+X*s*(w+2.6),R(.9,1.15))}
    const nT=1500;for(let i=0;i<26000&&tr.length<nT;i++){const x=R(-880,560),z=R(-700,-85),e=this.h(x,z);if(!e||e[0]<.9)continue;const n=Math.sin(x*.021+1.3)*Math.sin(z*.027)+.6*Math.sin(x*.057-z*.043);if(n<R(-1.1,.75))continue;const d=coast(x,z),p=rnd(),s=d<34?(p<.42?2:p<.66?3:p<.72?1:4):(p<.36?0:p<.54?1:p<.66?2:p<.72?3:4);put(s,x,z,s===4?R(.7,1.5):R(.85,1.35))}
    await pause();
    // hutan di perbukitan
    const ar=[];let sum=0;for(const[a,b,c]of this.hill){const cx=(a.x+b.x+c.x)/3,cz=(a.z+b.z+c.z)/3,w=b.clone().sub(a).cross(c.clone().sub(a)).length()/2*Math.exp(-(((cx+150)/900)**2))*Math.exp(-Math.max(0,-cz-500)/900);ar.push(sum+=w)}
    const nh=3400;for(let i=0;i<nh;i++){const f=rnd()*sum;let l=0,r=ar.length-1;while(l<r){const m=l+r>>1;ar[m]<f?l=m+1:r=m}const[a,b,c]=this.hill[l];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const p=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v),e=this.h(p.x,p.z);if(clear(p.x,p.z)<4)continue;const k=R(1.3,2.4),g=R(.7,1.1),s=rnd()<.7?0:rnd()<.6?1:3;tr.push({s,v:rnd()*SPEC[s][1]|0,x:p.x,y:p.y,z:p.z,far:1,m:new T.Matrix4().compose(p,new T.Quaternion().setFromAxisAngle(V(0,1,0),R(0,PI2)),V(k,k*R(.85,1.1),k)),c:[g*R(.9,1.12),g,g*.95]})}
    await pause();
    const H=new Uint16Array(this.D.length);for(let i=0;i<H.length;i++)H[i]=T.DataUtils.toHalfFloat(this.D[i]);const mt=new T.DataTexture(H,GW,GH,T.RGBAFormat,T.HalfFloatType);mt.minFilter=mt.magFilter=T.LinearFilter;mt.needsUpdate=true;this.map.value=mt;
    // material daun dan kulit kayu
    const mask=s=>{s.uniforms.jR=jR;s.uniforms.jA=jA;s.uniforms.wT=this.wT;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float jR,jA;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*jR,jA);')};
    const sway=(s,leaf)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+WIND).replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
#ifdef USE_INSTANCING
{vec3 ip=instanceMatrix[3].xyz;vec2 g=gust(ip.xz);float y=max(position.y,0.);transformed.xz+=g*y*y*.0011;${leaf?'transformed+=vec3(sin(wT*4.7+position.x*2.9+ip.x),sin(wT*5.9+position.z*3.3+ip.z)*.7,cos(wT*5.1+position.y*2.7))*.035*(1.+abs(g.x));':''}}
#endif`)};
    const lm=this.leafM=new T.MeshStandardMaterial({map:atlas(an),alphaTest:.42,side:T.DoubleSide,vertexColors:true,roughness:.62});lm.color.setRGB(1.35,1.35,1.3);
    lm.onBeforeCompile=s=>{mask(s);sway(s,true);s.uniforms.sssOn=this.sss;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float sssOn;').replace('#include <map_fragment>','#include <map_fragment>\n{vec2 q=vMapUv*1024.;float l=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));diffuseColor.a*=1.+l*.13;}')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 L=directionalLights[0].direction;float th=pow(saturate(dot(geometryViewDir,-normalize(L+normal*.25))),2.5)*1.1+.22*saturate(.6-dot(normal,L));reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.,1.12,.45)*th*sssOn*.24;}`)};lm.customProgramCacheKey=()=>'leaf';
    const bm=bark;bm.vertexColors=true;bm.onBeforeCompile=s=>{mask(s);sway(s,false)};bm.customProgramCacheKey=()=>'bark';bm.needsUpdate=true;
    this.sets=[];for(let s=0;s<SPEC.length;s++)for(let v=0;v<SPEC[s][1];v++){const n=tr.filter(t=>t.s===s&&t.v===v).length;if(!n)continue;const L=[];for(let l=0;l<3;l++){const[b,f]=SPEC[s][0](l,1000+s*97+v*31),M=[new T.InstancedMesh(b,bm,n),new T.InstancedMesh(f,lm,n)];for(const m of M){m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));this.g.add(m)}L.push(M)}this.sets.push({s,v,L});if(v===0)await pause()}
    for(const t of tr)t.set=this.sets.find(q=>q.s===t.s&&q.v===t.v);
    this.grass(q,pat,mask);this.tier(this.q||q);this.ready=true}
  // mutu grafis: kerapatan rumput, jarak detail pohon, dan jumlah pohon di perbukitan
  tier(q){this.q=q;if(this.gl)for(const g of this.gl)g.instanceCount=Math.max(1,Math.round(g.userData.n*q.grass));this.at.x=1e9}
  // ---------- bilah rumput: rumpun di-instancing per petak 36 m, posisi dan tinggi dari peta pulau ----------
  grass(q,pat,mask){const p=[],b=[],ix=[];for(let k=0;k<5;k++){const a=k*2.4+.4,r=k?.15+.085*k:0,ox=Math.cos(a)*r,oz=Math.sin(a)*r,s=p.length/3,f=k*1.9,h=.75+.25*((k*7)%5)/4;for(const[w,y]of[[-1,0],[1,0],[-.72,.5],[.72,.5],[0,1]]){p.push(ox,y*h,oz);b.push(w,y,f,h)}ix.push(s,s+1,s+2,s+2,s+1,s+3,s+2,s+3,s+4)}
    const N=9400,rn=new Float32Array(N*4);for(let i=0;i<N*4;i++)rn[i]=rnd();const A=new T.InstancedBufferAttribute(rn,4),P=new T.Float32BufferAttribute(p,3),B=new T.Float32BufferAttribute(b,4);
    this.gl=[1,.36,.13,.044].map(f=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',P);g.setAttribute('normal',P);g.setAttribute('bl',B);g.setAttribute('rn',A);g.setIndex(ix);g.userData.n=N*f;g.boundingSphere=new T.Sphere(V(CH/2,6.5,CH/2),CH*.78);return g});
    const m=this.grassM=new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide});m.onBeforeCompile=s=>{mask(s);Object.assign(s.uniforms,{fld:this.map,jp:this.jp,pat:U(pat),sssOn:this.sss});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+WIND+'attribute vec4 bl,rn;uniform sampler2D fld,pat;uniform vec3 jp;varying vec3 vG;varying float vH;').replace('#include <beginnormal_vertex>',`vec3 gw=(modelMatrix*vec4(rn.x*${CH}.,0.,rn.y*${CH}.,1.)).xyz;vec2 gp=gw.xz-jp.xz;vec4 fd=texture2D(fld,(gp-vec2(${GX}.,${GZ}.))/vec2(${GW*CS}.,${GH*CS}.));float gd=distance(cameraPosition,vec3(gw.x,fd.y,gw.z)),ga=rn.z*6.2831853+bl.z,gs=sin(ga),gc=cos(ga);vec3 objectNormal=normalize(vec3(gs*.35,1.,gc*.35));`)
       .replace('#include <begin_vertex>',`vec4 n1=texture2D(pat,gp/61.),n2=texture2D(pat,gp/13.+.3);float dry=smoothstep(.45,.72,n1.g),tall=.55+.9*smoothstep(.35,.75,n2.g);
float H=(.36+.46*rn.w)*tall*(1.+gd*.0021)*step(.35,fd.x)*smoothstep(560.,430.,gd),W=(.015+.012*rn.w)*(1.+gd*.05);H*=mix(.45,1.,fd.x);vec2 g=gust(gp)*(.16+.1*sin(wT*3.1+gp.x*.7+gp.y*.5+bl.z));
vec3 transformed=vec3(rn.x*${CH}.+position.x*(1.+gd*.012)+gc*bl.x*W*(1.-bl.y*.55),fd.y-.03+position.y*H,rn.y*${CH}.+position.z*(1.+gd*.012)-gs*bl.x*W*(1.-bl.y*.55));float cv=bl.y*bl.y*H;transformed.xz+=vec2(gs,gc)*cv*(.25+.35*rn.w)+g*cv;if(H<.03)transformed=vec3(0.,-40.,0.);
vec3 lush=mix(vec3(.055,.115,.022),vec3(.105,.175,.035),rn.w),st=mix(vec3(.2,.19,.075),vec3(.27,.235,.1),rn.z);vG=mix(lush,st,clamp(dry*.75+(rn.w>.93?.5:0.),0.,1.))*(.28+.95*bl.y)*mix(.55,1.,fd.z);vH=bl.y;`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vG;varying float vH;uniform float sssOn;').replace('#include <color_fragment>','vec3 gC=clamp(vG,0.,.4);diffuseColor.rgb=gC;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 L=directionalLights[0].direction;float th=pow(saturate(dot(geometryViewDir,-normalize(L+normal*.2))),3.);reflectedLight.directDiffuse+=directionalLights[0].color*gC*vec3(1.,1.1,.4)*th*saturate(vH)*sssOn*.5;}`)};m.customProgramCacheKey=()=>'blade';
    this.gr=new T.Group();this.g.add(this.gr);this.ch=[];for(let z=-700;z<-70;z+=CH)for(let x=-900;x<600;x+=CH){let n=0;for(let a=3;a<CH;a+=6)for(let c=3;c<CH;c+=6){const e=this.h(x+a,z+c);if(e&&e[0]>.4)n++}if(n<3)continue;const o=new T.Mesh(this.gl[3],m);o.position.set(x,0,z);o.receiveShadow=true;o.visible=false;this.gr.add(o);this.ch.push(o)}}
  update(dt,cam,jp){if(!this.ready)return;this.wT.value+=dt;this.jp.value.copy(jp);const x=cam.position.x-jp.x,y=cam.position.y-jp.y,z=cam.position.z-jp.z;if((this.at.x-x)**2+(this.at.y-y)**2+(this.at.z-z)**2<64)return;this.at.set(x,y,z);
    for(const o of this.ch){const d=Math.hypot(o.position.x+CH/2-x,6-y,o.position.z+CH/2-z);o.visible=d<560;if(o.visible)o.geometry=this.gl[d<52?0:d<115?1:d<250?2:3]}
    for(const s of this.sets)for(const l of s.L)l.k=0;const C=new T.Color(),F=this.q.flora,f=.4+.6*F;let hi=0;
    for(const t of this.trees){if(t.far&&(hi=(hi+.618034)%1)>F)continue;const d=Math.hypot(t.x-x,t.y-y,t.z-z),l=t.far?(d<260*f?1:2):d<130*f?0:d<400*f?1:2,L=t.set.L[l],i=L.k++;for(const m of L){m.setMatrixAt(i,t.m);C.setRGB(...t.c);m.setColorAt(i,C)}}
    for(const s of this.sets)for(const l of s.L)for(const m of l){m.count=l.k;m.visible=l.k>0;if(l.k){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,l.k*16);m.instanceMatrix.needsUpdate=true;m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,l.k*3);m.instanceColor.needsUpdate=true}}}
}
