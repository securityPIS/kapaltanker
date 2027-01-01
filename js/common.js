import * as T from 'three';
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
// smoothstep dengan batas terbalik tidak dijamin spesifikasi GLSL, jadi dipakai versi sendiri
export const fix=s=>'float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n'+s.replaceAll('smoothstep(','sst(');
// satu segitiga layar penuh yang menjalankan sebuah fragment shader
export class Pass{
  constructor(frag,uniforms={},opt={}){
    this.u=uniforms;
    this.m=new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fix('varying vec2 vUv;\n'+frag),depthTest:false,depthWrite:false,...opt});
    this.q=new T.Mesh(geo,this.m);this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);this.s.matrixWorldAutoUpdate=false;
  }
  render(R,rt,layer){const a=R.autoClear;R.autoClear=false;R.setRenderTarget(rt,layer);R.render(this.s,cam);R.autoClear=a}
}
export const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});
export const U=v=>({value:v});
export const pause=()=>new Promise(r=>setTimeout(r));
export const CX=82.75,DRAFT=11.5; // titik tengah kapal; permukaan air ada di y=0
// setengah lebar garis air pada sarat 11,5 m: [x dari AP, setengah lebar]
export const WL=[[-8.5,2.95],[-6.67,4.61],[-4.83,5.98],[-3,7.23],[-1.17,8.37],[.67,9.41],[2.5,10.38],[4.33,11.26],[6.17,12.06],[8,12.79],[9.83,13.44],[11.67,14.01],[13.5,14.52],[15.33,14.95],[17.17,15.31],[19,15.6],[20.83,15.83],[22.67,15.98],[26,16.1],[131.5,16.1],[134.66,16.01],[136.21,15.88],[137.76,15.7],[139.31,15.47],[140.86,15.18],[142.42,14.84],[143.97,14.44],[145.52,13.99],[147.07,13.49],[148.62,12.93],[150.18,12.31],[151.73,11.63],[153.28,10.9],[154.83,10.11],[156.38,9.27],[157.94,8.36],[159.49,7.39],[161.04,6.36],[162.59,5.26],[164.14,4.09],[165.7,2.85],[167.25,1.51],[168.8,0]].map(([x,y])=>[x-CX,y]);
export function half(x){if(x<=WL[0][0]||x>=WL[WL.length-1][0])return 0;let i=1;while(WL[i][0]<x)i++;const[a,b]=[WL[i-1],WL[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}
export const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
// peta langit: azimut linear, elevasi dipadatkan ke arah cakrawala supaya awan jauh tetap tajam
export const SKY=`uniform sampler2D skyA,skyB;uniform float skyF;
vec4 skyMap(vec3 d){vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(asin(clamp(d.y,0.,1.))/1.5707963));return mix(textureLod(skyA,q,0.),textureLod(skyB,q,0.),skyF);}
`;
