// Tekstur prosedural (warna, normal, kekasaran/logam) per jenis bahan, dibuat saat halaman dibuka.
import * as T from 'three';
import {pause} from './common.js';
const N=512,A=N*N;
let sd=1;
function vn(nx,ny=nx){ // value noise yang tersambung di tepi, nx kali ny sel
  let s=(sd++*48271)%2147483647;const L=new Float32Array(nx*ny);for(let i=0;i<L.length;i++){s=s*16807%2147483647;L[i]=s/2147483647}
  const o=new Float32Array(A),X=new Uint16Array(N),X1=new Uint16Array(N),fx=new Float32Array(N);
  for(let x=0;x<N;x++){const u=x/N*nx,i=u|0,f=u-i;X[x]=i;X1[x]=(i+1)%nx;fx[x]=f*f*(3-2*f)}
  for(let y=0;y<N;y++){const v=y/N*ny,j=v|0,f=v-j,g=f*f*(3-2*f),a=j*nx,b=((j+1)%ny)*nx;
    for(let x=0;x<N;x++){const p=L[a+X[x]],q=L[a+X1[x]],r=L[b+X[x]],t=L[b+X1[x]],k=fx[x],m=p+(q-p)*k;o[y*N+x]=m+(r+(t-r)*k-m)*g}}
  return o}
function fbm(nx,ny,oct){const o=new Float32Array(A);let w=1,t=0;for(let k=0;k<oct;k++){const a=vn(Math.min(N,nx<<k),Math.min(N,ny<<k));for(let i=0;i<A;i++)o[i]+=a[i]*w;t+=w;w*=.5}for(let i=0;i<A;i++)o[i]/=t;return o}
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const each=f=>{for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++)f(i,x,y)};
const RUST=[.42,.2,.1];
// tiap bahan: tile (m), k (kekuatan normal), dan fungsi yang mengisi tinggi h, warna c, kekasaran r, logam m
const KIND={
 plate:{tile:4,k:3.2,f(h,c,r,m){const big=fbm(3,3,3),peel=fbm(120,120,2),run=fbm(90,3,3),sp=fbm(26,26,4),dirt=fbm(7,7,5);each((i,x,y)=>{
   const dx=Math.min(x,N-x),dy=Math.min(y%256,256-y%256),seam=Math.max(Math.exp(-dx*dx/5),Math.exp(-dy*dy/5));
   h[i]=big[i]*5+peel[i]*.35+seam*1.1;const st=ss(.56,.8,run[i])*.13+ss(.55,.85,dirt[i])*.12+seam*.06;
   const ru=ss(.77,.84,sp[i]+seam*.05)*.8;const s=1-st;c[i*3]=s*(1-ru)+RUST[0]*ru;c[i*3+1]=s*.995*(1-ru)+RUST[1]*ru;c[i*3+2]=(s-st*.12)*(1-ru)+RUST[2]*ru;
   h[i]-=ru*.5;r[i]=.54+dirt[i]*.16+st*.6+ru*.5})}},
 paint:{tile:1.1,k:1.5,f(h,c,r){const dirt=fbm(6,6,5),peel=fbm(90,90,2),sp=fbm(18,18,4),wave=fbm(5,5,2);each(i=>{
   const ru=ss(.79,.85,sp[i])*.8,st=ss(.5,.85,dirt[i])*.16,s=1-st;h[i]=wave[i]*1.6+peel[i]*.6-ru*.9;
   c[i*3]=s*(1-ru)+RUST[0]*ru;c[i*3+1]=s*(1-ru)+RUST[1]*ru;c[i*3+2]=(s-st*.1)*(1-ru)+RUST[2]*ru;r[i]=.52+dirt[i]*.2+ru*.5})}},
 deck:{tile:2,k:2.6,f(h,c,r){const g=vn(200),g2=vn(97),d=fbm(5,5,5),sc=fbm(6,150,2);each(i=>{const gr=ss(.45,.8,g[i])+ss(.55,.9,g2[i])*.8,w=ss(.5,.8,d[i]);
   h[i]=gr*(1.1-w*.5);const s=.9+gr*.07-w*.1-ss(.7,.85,sc[i])*.08;c[i*3]=c[i*3+1]=c[i*3+2]=s;r[i]=.64-w*.12+gr*.04})}},
 grate:{tile:.6,k:7,f(h,c,r,m){const d=fbm(9,9,4);each((i,x,y)=>{const a=Math.abs((x%32)-16)/16,b=Math.abs((y%128)-64)/64,bar=ss(.62,.74,a),rod=ss(.86,.93,b)*.85,s=Math.max(bar,rod);
   h[i]=s*7;const v=.1+s*(.72+d[i]*.32);c[i*3]=c[i*3+1]=v;c[i*3+2]=v*1.02;r[i]=.5+d[i]*.25+(1-s)*.4;m[i]=s})}},
 steel:{tile:.8,k:1.5,f(h,c,r,m){const b=vn(5,256),b2=vn(9,170),d=fbm(8,8,5),p=fbm(60,60,3);each(i=>{const ru=ss(.6,.76,d[i]*.7+p[i]*.35);h[i]=(b[i]+b2[i])*.5+p[i]*.8-ru*.5;const s=.86+(b[i]-.5)*.12+(d[i]-.5)*.2;
   c[i*3]=s*(1-ru)+.5*ru;c[i*3+1]=s*(1-ru)+.29*ru;c[i*3+2]=s*(1-ru)+.17*ru;r[i]=.48+b[i]*.12+d[i]*.12+ru*.35;m[i]=1-ru*.85})}},
 cast:{tile:.7,k:3.6,f(h,c,r){const g=fbm(70,70,3),l=fbm(9,9,3),d=fbm(5,5,5);each(i=>{const ch=ss(.69,.75,d[i]*.8+g[i]*.2);h[i]=g[i]*2+l[i]*2.5-ch;const s=1-ss(.5,.8,d[i])*.24+(g[i]-.5)*.12;
   c[i*3]=s*(1-ch)+.36*ch;c[i*3+1]=s*(1-ch)+.27*ch;c[i*3+2]=s*(1-ch)+.22*ch;r[i]=.56+g[i]*.12+ch*.3})}},
 rope:{tile:.5,k:7,f(h,c,r){const f=fbm(120,120,2),d=fbm(8,8,3);each((i,x,y)=>{const q=y/N*7,row=q-Math.floor(q)-.5,round=Math.sqrt(Math.max(0,1-row*row*3.7)),tw=Math.abs(Math.sin(Math.PI*(x/N*14+row*1.6)));
   h[i]=round*7+tw*3.4*round+f[i];const s=(.42+.5*round*(.55+.45*tw))*(.84+d[i]*.32);c[i*3]=s;c[i*3+1]=s*.98;c[i*3+2]=s*.94;r[i]=.6})}},
 rubber:{tile:.6,k:2,f(h,c,r){const g=fbm(110,110,2),d=fbm(8,8,5);each(i=>{h[i]=g[i]*1.6+d[i]*2;const s=.72+d[i]*.5;c[i*3]=c[i*3+1]=c[i*3+2]=s;r[i]=.5+d[i]*.2})}},
 rust:{tile:1.2,k:5,f(h,c,r,m){const a=fbm(9,9,6),b=fbm(40,40,4),e=fbm(5,5,4);each(i=>{const q=ss(.38,.62,a[i]);h[i]=a[i]*6+b[i]*2.6;c[i*3]=.75+q*.65-b[i]*.25;c[i*3+1]=.7+q*.12-b[i]*.2;c[i*3+2]=.7-q*.2-b[i]*.15;r[i]=.52+q*.14+e[i]*.05;m[i]=1-q*.9})}},
 bronze:{tile:1.6,k:1,f(h,c,r,m){const b=vn(4,300),d=fbm(5,5,5),p=fbm(50,50,3);each(i=>{const pa=ss(.55,.78,d[i]);h[i]=b[i]*.8+p[i]*.7;c[i*3]=.96-pa*.42;c[i*3+1]=.94-pa*.2;c[i*3+2]=.9-pa*.02;r[i]=.42+b[i]*.12+pa*.4;m[i]=1-pa*.5})}},
 concrete:{tile:5,k:2.6,f(h,c,r){const big=fbm(4,4,5),run=fbm(46,3,4),pit=fbm(70,70,2),g=fbm(12,12,5);each((i,x,y)=>{const dx=Math.min(x%256,256-x%256),dy=Math.min(y%170,170-y%170),seam=Math.max(Math.exp(-dx*dx/3),Math.exp(-dy*dy/3)),st=ss(.5,.82,run[i])*.24+ss(.5,.85,big[i])*.2,p=ss(.74,.82,pit[i]);
   h[i]=g[i]*2.2+pit[i]*.5-seam*1.1-p*1.3;const s=1.02-st-seam*.1-p*.18+(g[i]-.5)*.16,u=ss(.66,.86,run[i]*.6+big[i]*.45);c[i*3]=s;c[i*3+1]=s*(1-u*.1);c[i*3+2]=s*(1-u*.24);r[i]=.52+g[i]*.14})}},
 rock:{tile:3.4,k:9,f(h,c,r){const a=fbm(6,6,6),b=fbm(30,30,4),d=fbm(4,4,4);each(i=>{const q=Math.abs(a[i]*2-1);h[i]=a[i]*9+b[i]*3-q*3;const s=.62+a[i]*.55+(b[i]-.5)*.3;c[i*3]=s;c[i*3+1]=s*(.97+d[i]*.04);c[i*3+2]=s*(.9+d[i]*.1);r[i]=.6})}},
 barnacle:{tile:1.1,k:7,f(h,c,r){const a=vn(44),b=vn(90),d=fbm(5,8,5);each(i=>{const q=ss(.52,.8,a[i])+ss(.6,.85,b[i])*.6;h[i]=q*4+d[i]*3;const s=.55+q*.32+d[i]*.3;c[i*3]=s;c[i*3+1]=s*.98;c[i*3+2]=s*(.86+q*.12);r[i]=.58})}},
 grass:{tile:14,k:4,f(h,c,r){const a=fbm(90,90,3),b=fbm(5,5,6),d=fbm(18,18,4);each(i=>{h[i]=a[i]*4+d[i]*3;const s=.66+a[i]*.42+(d[i]-.5)*.4,u=ss(.5,.75,b[i]);c[i*3]=s*(.92+u*.36);c[i*3+1]=s*(1+u*.06);c[i*3+2]=s*(.92-u*.08);r[i]=.6})}},
 leaf:{tile:2.6,k:10,f(h,c,r){const a=fbm(24,24,4),b=fbm(7,7,4);each(i=>{h[i]=a[i]*8+b[i]*4;const s=.36+a[i]*.85+(b[i]-.5)*.5;c[i*3]=s*(.9+b[i]*.25);c[i*3+1]=s;c[i*3+2]=s*.86;r[i]=.58})}},
 bark:{tile:1.1,k:9,f(h,c,r){const a=fbm(22,5,4),b=fbm(60,60,3),d=fbm(5,5,4),e=vn(3,9);each(i=>{const q=1-Math.abs(a[i]*2-1);h[i]=q*7+b[i]*2+e[i]*2;const s=.5+q*.55+(b[i]-.5)*.3,m=ss(.58,.78,d[i])*.5;c[i*3]=s*(1-m*.35);c[i*3+1]=s*(.97+m*.05);c[i*3+2]=s*(.93-m*.25);r[i]=.58})}},
 asphalt:{tile:2.2,k:3.4,f(h,c,r){const a=vn(210),b=vn(120),d=fbm(5,5,5);each(i=>{h[i]=a[i]*1.3+b[i];const s=.82+(a[i]-.5)*.3+(d[i]-.5)*.36;c[i*3]=c[i*3+1]=c[i*3+2]=s;r[i]=.56+d[i]*.1})}},
 frp:{tile:2.4,k:1.1,f(h,c,r){const w=fbm(6,6,3),d=fbm(9,3,5);each(i=>{h[i]=w[i]*5;const s=1-ss(.52,.85,d[i])*.13;c[i*3]=s;c[i*3+1]=s;c[i*3+2]=s;r[i]=.48+d[i]*.22})}},
 cloth:{tile:.7,k:3,f(h,c,r){const f=fbm(6,4,3);each((i,x,y)=>{const a=Math.sin(x/N*Math.PI*96),b=Math.sin(y/N*Math.PI*96),w=(x>>4)+(y>>4)&1?a:b;h[i]=Math.abs(w)*1.1+f[i]*8;const s=.86+Math.abs(w)*.12;c[i*3]=c[i*3+1]=c[i*3+2]=s;r[i]=.6})}},
 glass:{tile:5,k:.5,f(h,c,r){const w=fbm(5,5,2),d=fbm(40,6,3);each(i=>{h[i]=w[i]*5;c[i*3]=c[i*3+1]=c[i*3+2]=1;r[i]=.5+ss(.6,.9,d[i])*.8})}},
 soot:{tile:1.2,k:2,f(h,c,r){const a=fbm(6,6,6),g=fbm(80,80,2);each(i=>{h[i]=a[i]*3+g[i];const s=.6+a[i]*.8;c[i*3]=s*1.04;c[i*3+1]=s;c[i*3+2]=s*.96;r[i]=.5+a[i]*.22})}}
};
const enc=new Uint8Array(4097);for(let i=0;i<=4096;i++){const x=i/4096;enc[i]=Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055))}
export const HEAD=.8,RG=.6; // ruang cadangan warna dan nilai tengah kekasaran
function tex(d,srgb,rep,an,w=N,h=N){const t=new T.DataTexture(d,w,h);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=an;if(srgb)t.colorSpace=T.SRGBColorSpace;t.repeat.set(rep,rep);t.needsUpdate=true;return t}
function normals(h,w,H,k){const n=new Uint8Array(w*H*4);for(let y=0;y<H;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(h[y*w+(x+1)%w]-h[y*w+(x+w-1)%w])*k*.5,dy=(h[((y+1)%H)*w+x]-h[((y+H-1)%H)*w+x])*k*.5,l=1/Math.hypot(dx,dy,1);n[i*4]=(-dx*l*.5+.5)*255;n[i*4+1]=(-dy*l*.5+.5)*255;n[i*4+2]=(l*.5+.5)*255;n[i*4+3]=255}return n}
function kind(name,an){const K=KIND[name],h=new Float32Array(A),c=new Float32Array(A*3),r=new Float32Array(A),m=new Float32Array(A).fill(1);K.f(h,c,r,m);
  const C=new Uint8Array(A*4),G=new Uint8Array(A*4),e=v=>enc[Math.max(0,Math.min(4096,v*HEAD*4096|0))];
  for(let i=0;i<A;i++){C[i*4]=e(c[i*3]);C[i*4+1]=e(c[i*3+1]);C[i*4+2]=e(c[i*3+2]);C[i*4+3]=255;G[i*4]=255;G[i*4+1]=Math.min(255,r[i]*255);G[i*4+2]=Math.min(1,Math.max(0,m[i]))*255;G[i*4+3]=255}
  return{map:tex(C,true,1/K.tile,an),nor:tex(normals(h,N,N,K.k),false,1/K.tile,an),rm:tex(G,false,1/K.tile,an)}}
// lambung: pelat 11 m, manik las, dan lekuk halus antar gading, dibentangkan sepanjang 184 x 24 m
function hull(an){const w=4096,H=512,h=new Float32Array(w*H),G=new Uint8Array(w*H*4),a=fbm(16,10,4),b=fbm(5,24,3),f=vn(256),px=w/184,rows=[0,2.6,5,7.4,9.6,11.5,13.8,16,18.5,24].map(z=>z/24*H);
  for(let y=0;y<H;y++){let k=0;while(k<8&&rows[k+1]<=y)k++;const dy=Math.min(Math.abs(y-rows[k]),Math.abs(rows[k+1]-y));
    for(let x=0;x<w;x++){const i=y*w+x,q=(y*N/H|0)*N,n=a[q+(x>>1)%N],m=x/px,p=((m-(k%2)*5.5)%11+11)%11,dx=Math.min(p,11-p)*px,fr=Math.sin(m/.8*Math.PI*2)*Math.sin(y/H*24/2.4*Math.PI*2),seam=Math.max(Math.exp(-dx*dx/1.6),Math.exp(-dy*dy/1.6));
      h[i]=fr*.5+n*3+seam*1.5+f[q+x%N]*.12;const st=b[q+(x>>2)%N];G[i*4]=255;G[i*4+1]=Math.min(255,(.5+n*.14+ss(.5,.8,st)*.2+(y<244?.12:0)+seam*.1)*255);G[i*4+2]=255;G[i*4+3]=255}}
  return{nor:tex(normals(h,w,H,.55),false,1,an,w,H),rm:tex(G,false,1,an,w,H)}}
const USE={Concrete:'concrete',Concrete_Dark:'concrete',Concrete_Painted:'concrete',Pile_Black:'cast',Pile_Fouling:'barnacle',Pile_Submerged:'barnacle',Steel_Rusty:'rust',Steel_Galvanised:'steel',Pipe_Cladding:'steel',Arm_Yellow:'plate',Arm_White:'plate',Valve_Blue:'cast',Sign_White:'paint',Asphalt:'asphalt',Gravel:'asphalt',Seabed:'asphalt',Rock:'rock',Grass:'grass',Forest:'leaf',Leaf_A:'leaf',Leaf_B:'leaf',Bark:'bark',Mother_Black:'plate',Mother_Red:'paint',Mother_Deck_Green:'deck',Mother_Pipe_Green:'paint',Mother_Funnel:'plate',Tug_Blue:'plate',Tug_Red:'paint',Tug_Deck_Red:'deck',Wood_Deck:'paint',Flare_Flame:'soot',Tank_White:'plate',Tank_Grey:'plate',Paint_White:'plate',Paint_OffWhite:'plate',Paint_LightGrey:'plate',Paint_MidGrey:'paint',Paint_Navy:'plate',Paint_OxideRed:'paint',Deck_Frame_BlueGrey:'plate',Pipe_Rack_Grey:'paint',Deck_Accommodation:'deck',Tray_Green:'paint',Pipe_Green:'paint',Pipe_OxideRed:'paint',Pipe_Grey:'paint',Pipe_Blue:'paint',Paint_Yellow:'paint',Paint_FireRed:'paint',Valve_DarkGreen:'cast',Machinery_Green:'cast',Steel_Grey:'steel',Steel_Polished:'bronze',Brass:'bronze',Propeller_Bronze:'bronze',Grating_Galvanised:'grate',Rubber_Black:'rubber',Dark_Void:'soot',Exhaust_Black:'soot',Glass_Tinted:'glass',Mooring_Rope:'rope',Anchor_Steel:'rust',Lifeboat_Orange:'frp',Marking_White:'paint',Sign_Red:'paint',Sign_Green:'paint',Pertamina_Blue:'plate',Pertamina_Green:'plate',Pertamina_Red:'plate',Flag_Red:'cloth',Lamp_Lens:'glass',NavLight_Red:'glass',NavLight_Green:'glass'};
// tembus cahaya matahari: warna x kekuatan
const SSS={Flag_Red:[1,.12,.06,1],Marking_White:[1,.95,.85,.5],Lifeboat_Orange:[1,.3,.06,.5],Leaf_A:[.35,.62,.08,.5],Leaf_B:[.3,.55,.08,.5],Mooring_Rope:[1,.7,.32,.45],Lamp_Lens:[1,.85,.55,.8],NavLight_Red:[1,.06,.04,1],NavLight_Green:[.05,1,.3,1]};
export const sssOn={value:1};
// lampu yang menyala malam hari, dan terang jendela kamar
export const lamps=[],winK={value:0};
const kinds={};
export async function dress(meshes,an,tick){
  const mats=new Set(meshes.map(m=>m.material)),need=new Set([...mats].map(m=>USE[m.name]).filter(Boolean));need.add('deck');let k=0;
  for(const n of need){if(kinds[n])continue;kinds[n]=kind(n,an);tick(++k/(need.size+1));await pause()}
  const H=[...mats].some(m=>m.name==='Hull_OxideRed')?hull(an):null;tick(1);await pause();
  for(const m of mats){const n=USE[m.name];if(m.map){m.map.repeat.set(1,1);m.map.offset.set(0,0);m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.needsUpdate=true}
    if(m.name==='Pertamina_Hull_Navy'||m.name==='Hull_OxideRed'){m.normalMap=H.nor;m.roughnessMap=H.rm;m.roughness=m.name==='Hull_OxideRed'?.95:.5;m.metalness=0;m.normalScale.set(.7,.7)}
    else if(m.name==='Deck_Grey'){const D=kinds.deck,a=D.nor.clone(),b=D.rm.clone();a.repeat.set(8,8);b.repeat.set(8,8);m.normalMap=a;m.roughnessMap=b;m.roughness=1.15}
    else if(n){const K=kinds[n];m.map=K.map;m.normalMap=K.nor;m.roughnessMap=K.rm;m.color.multiplyScalar(1/HEAD);
      if(n==='steel'||n==='grate'||n==='rust'||n==='bronze'){m.metalnessMap=K.rm;m.metalness=n==='bronze'?1:n==='grate'?.75:.85}else m.metalness=0;
      m.roughness/=RG;if(n==='glass')m.roughness=.1;if(n==='bronze')m.color.multiplyScalar(1.05)}
    if(m.map)m.map.anisotropy=an;
    if(m.emissiveIntensity&&/Lamp|NavLight/.test(m.name))m.emissiveIntensity*=2.5;if(/^(Lamp_Lens|NavLight_|Flare_Flame)/.test(m.name))lamps.push({m,i:m.emissiveIntensity,flame:m.name==='Flare_Flame'});
    if(m.name==='Glass_Tinted'){m.userData.win=1;m.onBeforeCompile=sh=>{sh.uniforms.winK=winK;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float lit;varying float vLit;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLit=lit;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLit;uniform float winK;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.58,.25)*vLit*winK;')};m.customProgramCacheKey=()=>'win'}
    const s=SSS[m.name];
    if(s){m.userData.sss=1;m.onBeforeCompile=sh=>{sh.uniforms.sssOn=sssOn;sh.uniforms.sssC={value:new T.Vector4(...s)};
      // hamburan bawah permukaan: cahaya matahari yang menembus lapisan tipis ke arah kamera
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float sssOn;uniform vec4 sssC;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{vec3 L=directionalLights[0].direction;vec3 Lt=normalize(L+normal*.35);float thru=pow(saturate(dot(geometryViewDir,-Lt)),3.)*1.4+saturate(-dot(normal,L))*.55+saturate((dot(normal,L)+.45)/1.45)*.12;
reflectedLight.directDiffuse+=directionalLights[0].color*sssC.rgb*(sssC.a*thru*sssOn*.3183);}
#endif`)};m.customProgramCacheKey=()=>'sss'}
    m.needsUpdate=true}
  return kinds}
// jendela: tiap kaca diberi nyala acak (kamar terang, anjungan redup) lewat atribut vertex
export function windows(mesh,path){if(mesh.material.name!=='Glass_Tinted')return;const g=mesh.geometry,P=g.attributes.position,n=P.count,I=g.index,up=new Int32Array(n).map((_,i)=>i),f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},key=new Map(),L=new Float32Array(n);
  for(let i=0;i<n;i++){const k=P.getX(i).toFixed(4)+','+P.getY(i).toFixed(4)+','+P.getZ(i).toFixed(4);if(key.has(k))up[f(i)]=f(key.get(k));else key.set(k,i)}for(let i=0;i<I.count;i+=3){const a=f(I.getX(i));up[f(I.getX(i+1))]=a;up[f(I.getX(i+2))]=a}
  const room=/House|Superstructure|Building|Control|Access/.test(path)&&!/Deck_House/.test(path),brg=/Bridge|Wheelhouse/.test(path),v={};for(let i=0;i<n;i++){const r=f(i);v[r]??=(h=>room?(h<.6?.5+h*1.2:.03):brg?.07:0)((Math.sin(P.getX(r)*127.1+P.getY(r)*311.7+P.getZ(r)*74.7)*43758.5453%1+1)%1);L[i]=v[r]}g.setAttribute('lit',new T.BufferAttribute(L,1))}
// UV proyeksi kotak dalam satuan meter, supaya ukuran tekstur seragam di semua komponen
export function boxUV(mesh,inv,keep){
  const g=mesh.geometry,P=g.attributes.position,Q=g.attributes.normal,V=g.attributes.uv,I=g.index,n=P.count,M=new T.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),v=new T.Vector3(),W=new Float32Array(n*3);
  for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);W[i*3]=v.x;W[i*3+1]=v.y;W[i*3+2]=v.z}
  const c=I.count,out=new Uint32Array(c),src=[],ax=[],seen=keep?null:new Int32Array(n*3).fill(-1);
  if(keep){for(let i=0;i<c;i++)out[i]=I.getX(i);for(let i=0;i<n;i++)src.push(i)}
  else for(let t=0;t<c;t+=3){const a=I.getX(t)*3,b=I.getX(t+1)*3,d=I.getX(t+2)*3,e1=W[b]-W[a],e2=W[b+1]-W[a+1],e3=W[b+2]-W[a+2],f1=W[d]-W[a],f2=W[d+1]-W[a+1],f3=W[d+2]-W[a+2],
      x=Math.abs(e2*f3-e3*f2),y=Math.abs(e3*f1-e1*f3),z=Math.abs(e1*f2-e2*f1),k=x>y&&x>z?0:y>z?1:2;
      for(let j=0;j<3;j++){const i=I.getX(t+j),q=i*3+k;if(seen[q]<0){seen[q]=src.length;src.push(i);ax.push(k)}out[t+j]=seen[q]}}
  const mp=mesh.material.map,[rx,ry,ox,oy]=keep&&mp?[mp.repeat.x,mp.repeat.y,mp.offset.x,mp.offset.y]:[1,1,0,0];
  const m=src.length,p=new Float32Array(m*3),r=new Float32Array(m*3),u=new Float32Array(m*2);
  for(let i=0;i<m;i++){const s=src[i];p[i*3]=P.getX(s);p[i*3+1]=P.getY(s);p[i*3+2]=P.getZ(s);v.fromBufferAttribute(Q,s).normalize();r[i*3]=v.x;r[i*3+1]=v.y;r[i*3+2]=v.z;
    if(keep){u[i*2]=V.getX(s)*rx+ox;u[i*2+1]=V.getY(s)*ry+oy}else{const k=ax[i],w=s*3;u[i*2]=k===0?W[w+2]:W[w];u[i*2+1]=k===1?W[w+2]:W[w+1]}}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.BufferAttribute(p,3));o.setAttribute('normal',new T.BufferAttribute(r,3));o.setAttribute('uv',new T.BufferAttribute(u,2));o.setIndex(new T.BufferAttribute(out,1));mesh.geometry=o;g.dispose()}
// derau satu kanal untuk pola buih
export function foamTex(an){const a=vn(26),b=vn(60),c=vn(128),d=fbm(5,5,4),D=new Uint8Array(A*4);each(i=>{const r=1-Math.abs(a[i]*2-1),s=1-Math.abs(b[i]*2-1),q=Math.min(1,(r*r*.5+s*s*.33+c[i]*.17)*1.15);D[i*4]=q*255;D[i*4+1]=d[i]*255;D[i*4+2]=c[i]*255;D[i*4+3]=255});return tex(D,false,1,an)}
