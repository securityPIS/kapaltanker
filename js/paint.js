// Warna lambung atas dan bawah: peta cat diwarnai ulang, sedangkan karat, goresan, dan garis las tetap dipertahankan.
import * as T from 'three';
import {HEAD} from './materials.js';
const SET=[['Lambung atas','Pertamina_Hull_Navy',['Biru tua',null],['Hitam','#1b1d1f'],['Biru','#1d5796'],['Merah','#9a2420'],['Hijau','#17603f'],['Abu-abu','#87919a']],
  ['Lambung bawah','Hull_OxideRed',['Merah oksida',null],['Hitam','#232425'],['Biru','#23486f'],['Hijau','#2c5d46'],['Cokelat','#6a4a36'],['Abu-abu','#767d82']]];
const SPLIT=267/512,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export class HullPaint{
  constructor(model,orig){const box=document.getElementById('hp'),ms=[];model.traverse(o=>o.isMesh&&ms.push(o));const find=n=>ms.map(o=>o.material).find(m=>m.name===n);this.under=find('Paint_OxideRed');this.uc=this.under?.color.clone();
    // marka di lambung punya material sendiri, supaya bisa menjadi gelap di lambung berwarna terang
    const w=find('Marking_White');this.mark=w.clone();this.mark.onBeforeCompile=w.onBeforeCompile;this.mark.customProgramCacheKey=w.customProgramCacheKey;this.wc=w.color.clone();for(const o of ms)if(o.material===w){let p=o,n='';while(p&&p!==model){n+=p.name;p=p.parent}if(/Hull_Markings|Ship_Name|Overboard/.test(n)){o.material=this.mark;orig.set(o,this.mark)}}
    // satu gambar untuk seluruh lambung: bagian atas biru tua, bagian bawah merah, terbagi tepat di SPLIT
    const im=find(SET[0][1]).map.image,c=document.createElement('canvas'),maps=[...new Set(SET.map(a=>find(a[1]).map))],cut=Math.round(im.height*SPLIT);c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);for(const t of maps){t.image=c;t.needsUpdate=true}
    SET.forEach(([t,mat,...cs],top)=>{const y0=top?cut:0,src=g.getImageData(0,y0,c.width,top?c.height-cut:cut);let s=[0,0,0],n=0;for(let i=0;i<src.data.length;i+=404){for(let k=0;k<3;k++)s[k]+=src.data[i+k];n++}
      const P={maps,g,src,y0,top:!top,base:s.map(v=>v/n)};const d=document.createElement('div');d.className='sw';const l=document.createElement('p');l.textContent=t;d.append(l);d.setAttribute('role','group');d.setAttribute('aria-label',t);const bs=[],pick=(v,b)=>{for(const x of bs)x.setAttribute('aria-pressed',x===b);this.apply(P,v)},def='#'+P.base.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
      for(const[name,v]of cs){const b=document.createElement('button');b.type='button';b.style.setProperty('--c',v||def);b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',!v);b.onclick=()=>{i.value=v||def;pick(v,b);this.done?.()};bs.push(b);d.append(b)}
      const i=document.createElement('input');i.type='color';i.value=def;i.title='Warna lain';i.setAttribute('aria-label',t+', warna lain');let q=0;i.oninput=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;pick(i.value,null)})};i.onchange=()=>this.done?.();d.append(i);box.append(d)})}
  apply(P,v){if(!v)P.g.putImageData(P.src,0,P.y0);else{const N=rgb(v),S=P.src.data,o=P.g.createImageData(P.src.width,P.src.height),D=o.data,L=P.base[0]*.3+P.base[1]*.59+P.base[2]*.11,amp=P.top?.45:.8;
      for(let i=0;i<S.length;i+=4){const r=S[i],g=S[i+1],b=S[i+2],k=1+Math.max(-.5,Math.min(.9,(r*.3+g*.59+b*.11)/L-1))*amp,ru=P.top?Math.min(1,Math.max(0,(r-b-6)/40)):0;D[i]=N[0]*k*(1-ru)+r*ru;D[i+1]=N[1]*k*(1-ru)+g*ru;D[i+2]=N[2]*k*(1-ru)+b*ru;D[i+3]=255}P.g.putImageData(o,0,P.y0)}
    for(const t of P.maps)t.needsUpdate=true;const c=v&&new T.Color(v);if(P.top){const lum=v?rgb(v).reduce((a,x,i)=>a+x*[.3,.59,.11][i],0)/255:0;if(lum>.58)this.mark.color.setRGB(.012,.016,.03);else this.mark.color.copy(this.wc)}else if(this.under)v?this.under.color.copy(c).multiplyScalar(1/HEAD):this.under.color.copy(this.uc)}
}
