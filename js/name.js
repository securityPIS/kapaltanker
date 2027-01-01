// Nama kapal di haluan, buritan, dan sayap anjungan: huruf dibentuk ulang di browser dan dilekatkan ke lambung.
import * as T from 'three';
import {boxUV} from './materials.js';
import D from './namedata.js';
const PORT='JAKARTA';
export const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[‘’`]/g,"'").replace(/[–—]/g,'-').split('').filter(c=>D.g[c]).join('').replace(/\s+/g,' ').trim();
// setengah lebar lambung haluan pada (x, tinggi)
function hull(x,z){const X=Math.min(D.y[0].length-1.001,Math.max(0,(x-D.x0)/D.dx)),Z=Math.min(D.y.length-1.001,Math.max(0,(z-D.z0)/D.dz)),i=X|0,j=Z|0,u=X-i,v=Z-j,A=D.y[j],B=D.y[j+1];return(A[i]*(1-u)+A[i+1]*u)*(1-v)+(B[i]*(1-u)+B[i+1]*u)*v}
// susun teks: tinggi h, mengecil kalau lebih lebar dari max; hasil terpusat di (0,0)
function layout(t,h,max,sp){const P=[],I=[];let x=0;for(const c of t){const[w,v,f]=D.g[c],n=P.length/2;for(let i=0;i<v.length;i+=2)P.push(x+v[i],v[i+1]);for(const i of f)I.push(n+i);x+=w*sp}
  const k=Math.min(h,max/Math.max(.01,x));for(let i=0;i<P.length;i+=2){P[i]=(P[i]-x/2)*k;P[i+1]=(P[i+1]-.5)*k}return{P,I}}
export class ShipName{
  constructor(ship,model){this.ship=ship;this.out=model.getObjectByName('Ship_Name');model.getObjectByName('Navigation_Bridge')?.traverse(o=>{if(o.isMesh&&o.material.name==='Paint_Navy')this.wing=o})}
  // tiap tempat: fungsi (u,v) ke koordinat kapal [x, y atas, z kanan]
  fill(mesh,parts){if(!mesh)return;mesh.updateWorldMatrix(true,false);const M=mesh.matrixWorld.clone().invert().multiply(this.ship.matrixWorld),Nm=new T.Matrix3().getNormalMatrix(M),p=[],n=[],ix=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(const{t,f}of parts){const o=p.length/3;for(let i=0;i<t.P.length;i+=2){const u=t.P[i],v=t.P[i+1],e=.05;a.set(...f(u,v));b.set(...f(u+e,v)).sub(a);c.set(...f(u,v+e)).sub(a);b.cross(c).normalize().applyMatrix3(Nm).normalize();a.applyMatrix4(M);p.push(a.x,a.y,a.z);n.push(b.x,b.y,b.z)}for(const i of t.I)ix.push(o+i)}
    if(!ix.length){p.push(0,0,0,0,0,0,0,0,0);n.push(0,1,0,0,1,0,0,1,0);ix.push(0,1,2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);const old=mesh.geometry;mesh.geometry=g;boxUV(mesh,this.ship.matrixWorld.clone().invert(),false);mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();old.dispose();if(g!==mesh.geometry)g.dispose()}
  set(text){const t=clean(text),bow=layout(t,.95,10,1.08),aft=layout(t,1.05,14,1.12),port=layout(PORT,.6,10,1.12),wg=layout(t,.42,3.3,1.05);
    this.fill(this.out,[...[1,-1].map(s=>({t:bow,f:(u,v)=>{const x=164.6-s*u,z=20.55+v;return[x,z,-s*(hull(x,z)+.055)]}})),{t:aft,f:(u,v)=>[-8.56,16.9+v,u]},{t:port,f:(u,v)=>[-8.56,15.6+v,u]}]);
    this.fill(this.wing,[1,-1].map(s=>({t:wg,f:(u,v)=>[22.3-s*u,28.95+v,-s*16.13]})));return t}
}
