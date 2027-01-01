// Pasca-proses: ambient occlusion, cahaya volumetrik, bloom, tone mapping, dan FXAA.
import * as T from 'three';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {Pass,rt,U,IGN,SKY} from './common.js';
import {SUNSH} from './water.js';
const Z=`uniform sampler2D depT;uniform vec2 nf;uniform mat4 ip;float vz(float d){return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}
vec3 vp(vec2 q){float d=textureLod(depT,q,0.).x,z=vz(d);vec4 c=ip*vec4(q*2.-1.,1.,1.);return c.xyz/c.w*(z/(c.z/c.w));}\n`;
const AO=Z+IGN+`uniform sampler2D colA;uniform vec2 px;uniform float foc;void main(){float d0=textureLod(depT,vUv,0.).x;if(d0>=1.){gl_FragColor=vec4(1.);return;}vec3 p=vp(vUv);vec3 l=p-vp(vUv-vec2(px.x,0.)),r=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(0.,px.y)),t=vp(vUv+vec2(0.,px.y))-p;
 vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));float a=ign(gl_FragCoord.xy)*6.2831853,s=0.;const int N=14;p+=n*(-p.z*.0012);
 int K=textureLod(colA,vUv,0.).a<.5?3:2;for(int k=0;k<3;k++){if(k>=K)break;float R=k==0?1.1:k==1?5.5:17.,rs=min(R*foc/-p.z,.22),o=0.;if(rs<px.y*1.5)continue;for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),h=f*6.2831853*3.+a+float(k)*2.;vec2 q=vUv+vec2(cos(h)*px.x/px.y,sin(h))*rs*f;vec3 v=vp(q)-p;float vv=dot(v,v);o+=max(dot(v,n)-.02*R,0.)/(vv+.02*R*R)*smoothstep(R*R,0.,vv);}s+=o*R/float(N)*(k==0?1.35:k==1?1.7:1.25);}
 gl_FragColor=vec4(clamp(exp(-s*1.15),0.,1.),0.,0.,1.);}`;
const BLUR=`uniform sampler2D src,depT;uniform vec2 dir,nf;float vz(float d){return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}void main(){float z=vz(texture2D(depT,vUv).x);vec4 s=vec4(0.);float w=0.;for(int i=-3;i<=3;i++){vec2 q=vUv+dir*float(i);float k=exp(-float(i*i)*.16)*exp(-abs(vz(texture2D(depT,q).x)-z)/(.004*abs(z)+.12));s+=texture2D(src,q)*k;w+=k;}gl_FragColor=s/max(w,1e-4);}`;
const COMP=Z+SKY+`uniform sampler2D col,ao;uniform float aoOn,fogA,hz;uniform mat4 cw;void main(){vec4 c=texture2D(col,vUv);float a=mix(1.,texture2D(ao,vUv).r,aoOn),l=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,sqrt(a),smoothstep(1.,5.,l));c.rgb*=mix(vec3(a),vec3(1.),c.rgb/(c.rgb+4.)*(1.-a));
 float d=textureLod(depT,vUv,0.).x,j=1.-c.a;if(d<1.||j>0.){vec3 v=vp(vUv);float D=d<1.?length(v):0.;if(D>230.||j>0.){vec3 w=normalize((cw*vec4(v,0.)).xyz);vec3 s=skyMap(vec3(w.x,max(w.y,.012),w.z)).rgb;c.rgb=mix(c.rgb,s,1.-exp(-pow(max(D-220.,0.)/2300.,1.1)*fogA));c.rgb=mix(c.rgb,s,j*hz);}}
 gl_FragColor=vec4(c.rgb,1.);}`;
// sinar matahari yang menembus kabut tipis: raymarch melalui shadow map kapal dan bayangan awan
const VOL=SUNSH+Z+IGN+`uniform mat4 cw;uniform vec3 cp,sunCol,amb;uniform float sea,dens,hz,nk;uniform int NS;
void main(){vec3 v=vp(vUv);float d=textureLod(depT,vUv,0.).x;vec3 dir=normalize((cw*vec4(v,0.)).xyz);float L=d>=1.?6000.:length(v);if(L>600.)L=mix(L,6000.,hz);if(sea>.5&&dir.y<0.)L=min(L,cp.y/-dir.y);float mu=dot(dir,sunDir),g=.72,ph=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)+.022,j=ign(gl_FragCoord.xy);vec3 S=vec3(0.);float T=1.;
 // lintasan panjang: berkas cahaya di sela awan
 float D=min(L,6000.),t0=0.;for(int i=0;i<12;i++){float a=(float(i)+1.)/12.,t1=D*a*a,dt=t1-t0,t=t0+dt*j;t0=t1;vec3 p=cp+dir*t;float b=.00011*dens*exp(-max(p.y,0.)/260.);float vis=cloudSh(p);S+=T*b*dt*(sunCol*ph*vis*(1.-.68*nk)+amb*.075);T*=exp(-b*dt);}
 // sekitar kapal: berkas di antara bangunan atas
 float b=dot(cp,dir),c=dot(cp,cp)-118.*118.,h=b*b-c;if(h>0.){h=sqrt(h);float a=max(0.,-b-h),e=min(L,-b+h);if(e>a){float dt=(e-a)/float(NS);for(int i=0;i<NS;i++){vec3 p=cp+dir*(a+dt*(float(i)+j));float r=dot(p,p)/13924.,q=.0011*dens*(1.-r)*(1.-r)*exp(-max(p.y,0.)/55.);vec4 s=shMat*vec4(p,1.);float vis=shOn>0.?shRaw(s.xyz):1.;S+=T*q*dt*(sunCol*ph*vis*(1.-.68*nk)+amb*.075);T*=exp(-q*dt);}}}
 gl_FragColor=vec4(S,T);}`;
// path tracing: laut yang jauh dipadukan dengan versi berkabut supaya bintik sampelnya hilang
const FAR=`uniform sampler2D a,b,depT;uniform mat4 ip,cw;uniform vec3 cp;void main(){vec4 c=texture2D(a,vUv);vec4 v=ip*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize((cw*vec4(v.xyz/v.w,0.)).xyz);float k=0.;if(texture2D(depT,vUv).x>=1.&&d.y<.004){float D=d.y<0.?cp.y/max(-d.y,1e-4):1e5;k=smoothstep(260.,1100.,D);}gl_FragColor=vec4(mix(c.rgb,texture2D(b,vUv).rgb,k),1.);}`;
const DOWN=`uniform sampler2D src;uniform vec2 px;uniform float first,nb,ex;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);vec4 c=texture2D(src,vUv+o*px);if(first>0.){c.rgb=min(c.rgb,vec3(60.));c.rgb*=mix(1.,smoothstep(.45,1.5,max(c.r,max(c.g,c.b))*ex),nb);}s+=c;}gl_FragColor=s*.25;}`;
const UP=`uniform sampler2D src,big;uniform vec2 px;void main(){vec4 s=texture2D(src,vUv)*4.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);s+=texture2D(src,vUv+o*px)*2.+texture2D(src,vUv+vec2(i<2?o.x:0.,i<2?0.:o.x)*px*1.4)*1.;}gl_FragColor=mix(texture2D(big,vUv),s/16.,.62);}`;
// gradasi warna film: tekanan warna bayangan/sorotan, kurva kontras, halasi, vinyet, dan butiran
export const GRADES={film:{sh:[-.028,.012,.04],hi:[.045,.012,-.04],p:[.38,1.1,.016,.22],q:[.55,.022,.9,1.02]},senja:{sh:[.012,-.004,.02],hi:[.085,.022,-.075],p:[.32,1.14,.02,.25],q:[.35,.022,1.2,1.05]},dingin:{sh:[-.03,.0,.035],hi:[-.012,.006,.012],p:[.5,.66,.012,.3],q:[.25,.03,.5,1.0]},alami:{sh:[0,0,0],hi:[0,0,0],p:[0,1,0,0],q:[0,0,0,1]}};
const FIN=IGN+`uniform sampler2D col,vol,blm;uniform float ex,volOn,blOn,tm,nb;uniform vec3 gS,gH;uniform vec4 gP,gQ;vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
void main(){vec3 c=texture2D(col,vUv).rgb;if(volOn>0.){vec4 v=texture2D(vol,vUv);c=c*v.a+v.rgb;}c=mix(c,texture2D(blm,vUv).rgb,.055*blOn*(1.-nb));c+=texture2D(blm,vUv).rgb*nb*blOn*.42;c*=ex;c+=max(texture2D(blm,vUv).rgb*ex-.75,0.)*vec3(.9,.26,.08)*.12*gQ.z;
 c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
 if(gP.x>0.){float l=dot(c,vec3(.2126,.7152,.0722)),b=max(0.,c.b-max(c.r,c.g)),g=max(0.,c.g-max(c.r,c.b));c.g+=b*.3*gQ.x;c.r-=b*.12*gQ.x;c.r+=g*.34*gQ.x;c.g-=g*.1*gQ.x;c+=gS*smoothstep(.62,.0,l)*smoothstep(0.,.08,l)+gH*smoothstep(.38,.95,l);
  c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),gP.x);l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,gP.y);c=c*(1.-gP.z)*gQ.w+gP.z*vec3(.85,1.,1.12);vec2 v=(vUv-.5)*vec2(1.1,.95);c*=1.-gP.w*smoothstep(.16,.62,dot(v,v)*1.6);
  float n=fract(sin(dot(floor(gl_FragCoord.xy)+fract(tm)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;c+=n*gQ.y*(1.-.7*l);c=clamp(c,0.,1.);}
 gl_FragColor=vec4(c+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;
export class Post{
  constructor(R,sky,ocean,q){this.R=R;this.q=q;const s=ocean.s,dep=U(null),nf=s.nf,ip=U(new T.Matrix4()),px=U(new T.Vector2());this.dep=dep;this.ip=ip;
    this.ao=new Pass(AO,{depT:dep,nf,ip,px,foc:U(1),colA:U(null)});this.bl=new Pass(BLUR,{src:U(null),depT:dep,nf,dir:U(new T.Vector2())});this.co=new Pass(COMP,{col:U(null),ao:U(null),aoOn:U(1),depT:dep,nf,ip,cw:U(new T.Matrix4()),fogA:U(1),hz:U(1),...sky.shared});
    this.vo=new Pass(VOL,{shMap:s.shMap,shMap1:s.shMap1,shMat1:s.shMat1,clT:s.clT,shMat:s.shMat,shOn:s.shOn,clExt:s.clExt,sunDir:s.sunDir,sunCol:s.sunCol,nk:sky.nk,amb:s.amb,depT:dep,nf,ip,cw:U(new T.Matrix4()),cp:U(new T.Vector3()),sea:U(1),dens:U(1),hz:U(1),NS:U(q.vol)});
    this.dn=new Pass(DOWN,{src:U(null),px:U(new T.Vector2()),first:U(0),nb:U(0),ex:U(1)});this.up=new Pass(UP,{src:U(null),big:U(null),px:U(new T.Vector2())});
    this.fi=new Pass(FIN,{col:U(null),vol:U(null),blm:U(null),ex:U(.2),volOn:U(1),blOn:U(1),tm:U(0),nb:U(0),gS:U(new T.Vector3()),gH:U(new T.Vector3()),gP:U(new T.Vector4()),gQ:U(new T.Vector4())});
    this.fa=new Pass(FAR,{a:U(null),b:U(null),depT:dep,ip,cw:this.vo.u.cw,cp:this.vo.u.cp});this.fx=new Pass('',{});this.fx.m.dispose();this.fx.m=this.fx.q.material=new T.ShaderMaterial({uniforms:T.UniformsUtils.clone(FXAAShader.uniforms),vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FXAAShader.fragmentShader,depthTest:false,depthWrite:false})}
  size(w,h){for(const t of this.all||[])t.dispose();const q=this.q,hw=Math.max(4,w>>1),hh=Math.max(4,h>>1);this.w=w;this.h=h;
    this.main=rt(w,h,{depthBuffer:true,samples:q.msaa});this.main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);this.comp=rt(w,h);this.far=rt(w,h);this.aoA=rt(hw,hh);this.aoB=rt(hw,hh);this.vA=rt(hw,hh);this.vB=rt(hw,hh);this.ldr=rt(w,h,{type:T.UnsignedByteType});
    this.mD=[];this.mU=[];let a=hw,b=hh;for(let i=0;i<6&&b>6;i++){this.mD.push(rt(a,b));if(i)this.mU.push(rt(this.mD[i-1].width,this.mD[i-1].height));a=Math.max(2,a>>1);b=Math.max(2,b>>1)}
    this.all=[this.main,this.comp,this.far,this.aoA,this.aoB,this.vA,this.vB,this.ldr,...this.mD,...this.mU];this.dep.value=this.main.depthTexture}
  camera(c){this.ip.value.copy(c.projectionMatrixInverse);this.vo.u.cw.value.copy(c.matrixWorld);this.co.u.cw.value.copy(c.matrixWorld);this.vo.u.cp.value.copy(c.position);this.ao.u.foc.value=.5/Math.tan(c.fov*Math.PI/360)}
  blur(src,a,b,k){const u=this.bl.u;u.src.value=src.texture;u.dir.value.set(k/a.width,0);this.bl.render(this.R,b);u.src.value=b.texture;u.dir.value.set(0,k/a.height);this.bl.render(this.R,a)}
  occlusion(on){if(on){this.ao.u.px.value.set(1/this.aoA.width,1/this.aoA.height);this.ao.u.colA.value=this.main.texture;this.ao.render(this.R,this.aoA);this.blur(this.aoA,this.aoA,this.aoB,1)}const u=this.co.u;u.col.value=this.main.texture;u.ao.value=this.aoA.texture;u.aoOn.value=on?1:0;this.co.render(this.R,this.comp)}
  volume(sea){this.vo.u.sea.value=sea?1:0;this.vo.render(this.R,this.vA);this.blur(this.vA,this.vA,this.vB,1.3)}
  grade(n,t){const g=GRADES[n]||GRADES.film,u=this.fi.u;u.gS.value.set(...g.sh);u.gH.value.set(...g.hi);u.gP.value.set(...g.p);u.gQ.value.set(...g.q);u.tm.value=t}
  farSea(t){this.fa.u.a.value=t;this.fa.u.b.value=this.comp.texture;this.fa.render(this.R,this.far);return this.far.texture}
  finish(src,vol,ex){const d=this.dn.u,p=this.up.u;d.nb.value=this.fi.u.nb.value=this.nb||0;d.ex.value=ex;let s=src;this.mD.forEach((t,i)=>{d.src.value=s;d.px.value.set(.5/t.width,.5/t.height);d.first.value=i?0:1;this.dn.render(this.R,t);s=t.texture});
    for(let i=this.mU.length-1;i>=0;i--){p.src.value=s;p.big.value=this.mD[i].texture;p.px.value.set(1/this.mD[i+1].width,1/this.mD[i+1].height);this.up.render(this.R,this.mU[i]);s=this.mU[i].texture}
    const f=this.fi.u;f.col.value=src;f.vol.value=this.vA.texture;f.volOn.value=vol?1:0;f.blm.value=s;f.ex.value=ex;this.fi.render(this.R,this.ldr);const x=this.fx.m.uniforms;x.tDiffuse.value=this.ldr.texture;x.resolution.value.set(1/this.w,1/this.h);this.fx.render(this.R,null)}
}
