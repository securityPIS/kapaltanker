// Bulan dan bintang dihitung per piksel, karena peta langit terlalu kasar untuk detail sehalus itu.
export const MOONR=.064;
export const NIGHT=`uniform vec3 moonDir;uniform float nk,ntime;
float n31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(n31(i),n31(i+e.yxx),f.x),mix(n31(i+e.xyx),n31(i+e.yyx),f.x),f.y),mix(mix(n31(i+e.xxy),n31(i+e.yxy),f.x),mix(n31(i+e.xyy),n31(i+e.yyy),f.x),f.y),f.z);}
float fb3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.03+17.1;a*=.5;}return s;}
// piringan bulan: laut lava gelap, dataran terang, kawah, dan garis sinar
vec4 moon(vec3 d,float px){if(nk<.01||dot(d,moonDir)<.99)return vec4(0.);vec3 X=normalize(cross(vec3(0.,1.,0.),moonDir)),Y=cross(moonDir,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(${MOONR});float r=length(p);if(r>1.05)return vec4(0.);
 vec3 n=vec3(p*min(1.,1./max(r,1e-4)*min(r,.999)),sqrt(max(0.,1.-min(r*r,.998))));n.xy=mat2(.88,-.47,.47,.88)*n.xy;
 float a=fb3(n*1.75+vec3(4.3,1.7,2.2)),b=fb3(n*5.5+9.),c=fb3(n*16.+3.),mr=smoothstep(.44,.6,a+(b-.5)*.22);float cr=0.;
 for(int i=0;i<2;i++){float S=i==0?4.2:9.;vec3 g=n*S+float(i)*7.3,ic=floor(g);for(int j=0;j<8;j++){vec3 o=ic+vec3(float(j&1),float((j>>1)&1),float(j>>2)),h=vec3(n31(o),n31(o+5.1),n31(o+9.7));float q=length(g-o-h*.8)/(.16+.3*h.x*h.y);cr+=(smoothstep(1.25,1.,q)*smoothstep(.72,1.,q)*.5-smoothstep(.95,.3,q)*.22)*(i==0?1.:.6)*step(.45,h.z);}}
 vec3 ty=normalize(vec3(-.18,-.72,.62));float an=atan(dot(n,normalize(cross(ty,vec3(0.,0.,1.)))),dot(n,cross(ty,normalize(cross(ty,vec3(0.,0.,1.)))))),rd=acos(clamp(dot(n,ty),-1.,1.)),ray=pow(vn3(vec3(an*5.,2.,7.)),3.)*exp(-rd*1.9)*.9+smoothstep(.1,.04,rd)*.35;
 float v=mix(1.,.36,mr)*(.78+.3*b+.24*(c-.5))+cr*.28+ray*.5;v*=.72+.28*sqrt(n.z);vec3 k=mix(vec3(.95,.34,.05),vec3(1.,.66,.20),clamp(v,0.,1.));return vec4(k*max(v,.08),smoothstep(1.+px/sin(${MOONR})*.7,1.-px/sin(${MOONR})*.7,r));}
vec3 stars(vec3 d,float px){vec3 c=vec3(0.);float band=smoothstep(.42,.72,fb3(d*3.1+2.))*smoothstep(.55,.0,abs(dot(d,normalize(vec3(.55,.45,.7)))));for(int i=0;i<3;i++){float S=i==0?34.:i==1?82.:170.;vec3 g=d*S,o=floor(g);float h=n31(o+float(i)*31.);if(h>(i==0?.10:i==1?.13:.06+.22*band))continue;vec3 q=o+.25+.5*vec3(n31(o+3.3),n31(o+7.7),n31(o+1.9));vec3 w=normalize(q);float e=length(d-w),s=max(px*.75,i==0?.00075:.00045),m=n31(o+13.);
  float b=(i==0?2.6:i==1?.8:.34)*(.25+m*m*1.5)*pow(min(1.,(i==0?.00075:.00045)/(px*.75)*1.6),1.2);b*=.82+.18*sin(ntime*(1.5+3.*h*9.)+m*40.);c+=mix(vec3(.62,.82,1.),vec3(1.,.86,.62),step(.8,n31(o+21.)))*b*(exp(-e*e/(s*s))+(i==0?.05*exp(-e/(s*3.)):0.));}return c*nk;}
`;
// Langit HDR prosedural: hamburan atmosfer + awan volumetrik yang di-raymarch, disimpan sebagai peta HDR.
import * as T from 'three';
import {Pass,rt,U,SKY,fix} from './common.js';
const ATMO=`
uniform vec3 solDir;
const float RE=6360e3,RA=6420e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.881e-6,.085e-6);const float bM=5.5e-6;
float hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,q=b*b-c;return q<0.?-1.:-b+sqrt(q);}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 tr(vec3 o){return exp(-(bR*o.x+vec3(bM*1.11)*o.y+bO*o.z));}
vec3 toSun(vec3 p){float t=hit(p,solDir,RA)/6.;vec3 o=vec3(0.);for(int i=0;i<6;i++)o+=dens(max(0.,length(p+solDir*t*(float(i)+.5))-RE))*t;return tr(o);}
const float E0=20.;
vec3 atmo(vec3 d){d.y=max(d.y,.004);d=normalize(d);vec3 p=vec3(0.,RE+20.,0.);float T=hit(p,d,RA),mu=dot(d,solDir),t0=0.;vec3 o=vec3(0.),R=vec3(0.),M=vec3(0.),S=vec3(0.);
 for(int i=0;i<16;i++){float a=float(i+1)/16.,t1=T*a*a,dt=t1-t0;vec3 q=p+d*(t0+dt*.5);t0=t1;vec3 w=dens(length(q)-RE)*dt;o+=w;vec3 k=tr(o)*toSun(q);R+=k*w.x;M+=k*w.y;S+=tr(o)*w.x;}
 float g=.78,pr=.0597*(1.+mu*mu),pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 return E0*(R*bR*pr+M*bM*pm+S*(bR*vec3(.05,.076,.118)+bM*.055)*smoothstep(-.12,.3,solDir.y));}
`;
const CLOUD=`precision highp sampler3D;
uniform sampler3D vol;uniform sampler2D wea;uniform float cover;uniform vec2 wind;uniform int STEPS;
const float HB=900.,HT=3100.;
float clr=0.;float rem(float v,float a,float b){return clamp((v-a)/(b-a),0.,1.);}
// kumulus: peta cuaca menentukan letak dan tinggi awan, dasar datar, puncak bergumpal seperti kembang kol
// m: 0 kasar untuk bayangan, 1 rinci, 2 selubung terluar untuk melompati udara kosong
float density(vec3 p,float h,int m){if(h<=0.||h>=1.)return 0.;vec2 g=p.xz+wind,W=textureLod(wea,g/24000.,0.).rg;float c=rem(W.x,.80-cover*.62,1.20-cover*.62)-clr;if(c<=0.)return 0.;
 float top=mix(.20,1.,min(1.,c*(.55+.75*W.y))),y=h/top;if(y>=1.)return 0.;vec3 q=vec3(g.x,h*(HT-HB),g.y);
 float b=textureLod(vol,q/4300.,0.).r,d=(c*1.05+.10)*(.52+.62*b)*smoothstep(0.,.07,h)*(1.-y*y)-.10*y;if(m==2)return d-.07;if(m==0)return clamp((d-.27)*4.,0.,1.);if(d<.07)return 0.;
 float e0=textureLod(vol,q/1900.+.37,0.).g,e1=textureLod(vol,q/690.+.71,0.).g,e2=textureLod(vol,q/250.+.11,0.).b,k=smoothstep(.01,.13,h);
 float e=mix(e0,1.-e0,k)*.50+mix(e1,1.-e1,k)*.31+mix(e2,1.-e2,k)*.19;return clamp((d-e*.58)*5.,0.,1.);}
`;
// derau 3D yang berulang mulus, dibuat di kartu grafis: r gumpalan besar, g gumpalan sedang, b gumpalan halus, a pola cuaca
const NF=`
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 H(ivec3 p,int f,int s){p=((p%f)+f)%f;return vec3(pcg(uvec3(p)+uint(s*131+7)))*(1./4294967295.);}
float wor(vec3 u,int f,int s){vec3 p=u*float(f),i=floor(p);float m=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){vec3 o=i+vec3(a,b,c),r=o+H(ivec3(o),f,s)-p;m=min(m,dot(r,r));}return 1.-min(1.,sqrt(m));}
float gr(ivec3 i,vec3 f,int n,int s,ivec3 o){return dot(normalize(H(i+o,n,s)*2.-1.+1e-4),f-vec3(o));}
float per(vec3 u,int n,int s){vec3 p=u*float(n),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);ivec3 i=ivec3(floor(p));
 return mix(mix(mix(gr(i,f,n,s,ivec3(0,0,0)),gr(i,f,n,s,ivec3(1,0,0)),w.x),mix(gr(i,f,n,s,ivec3(0,1,0)),gr(i,f,n,s,ivec3(1,1,0)),w.x),w.y),mix(mix(gr(i,f,n,s,ivec3(0,0,1)),gr(i,f,n,s,ivec3(1,0,1)),w.x),mix(gr(i,f,n,s,ivec3(0,1,1)),gr(i,f,n,s,ivec3(1,1,1)),w.x),w.y),w.z);}
`;
// peta cuaca 24 km: r letak awan, g tinggi puncaknya
const WEATHER=NF+`void main(){vec3 u=vec3(vUv,.37);float a=clamp((per(u,4,21)*.55+per(u,8,22)*.3+per(u,17,23)*.15)*1.5+.5,0.,1.),b=clamp((per(u,12,24)*.55+per(u,24,25)*.3+per(u,48,26)*.15)*1.5+.5,0.,1.),p=clamp(per(u,10,27)*1.1+.5,0.,1.),w=wor(u,10,28)*.62+wor(u,23,29)*.38;gl_FragColor=vec4(a*.72+b*.28,clamp((w+p*(1.-w)-.35)/.6,0.,1.),0.,1.);}`;
const NOISE=NF+`uniform float lay;const float N=128.;
void main(){vec3 u=vec3(vUv,(lay+.5)/N);float pf=clamp((per(u,4,1)*.55+per(u,8,2)*.28+per(u,16,3)*.14)*1.25+.5,0.,1.),wf=wor(u,4,4)*.6+wor(u,9,5)*.27+wor(u,18,6)*.13;
 float r=wf+pf*(1.-wf),g=wor(u,5,7)*.58+wor(u,11,8)*.28+wor(u,23,9)*.14,b=wor(u,6,10)*.5+wor(u,13,11)*.3+wor(u,27,12)*.2,a=clamp((per(u,3,13)*.55+per(u,6,14)*.3+per(u,12,15)*.15)*1.5+.5,0.,1.);
 gl_FragColor=vec4(clamp((r-.35)/.6,0.,1.),clamp((g-.12)/.66,0.,1.),clamp((b-.12)/.66,0.,1.),a);}`;
let VOL3=null,WEA=null;
function volume(R){if(VOL3)return VOL3;const n=128,t=new T.WebGL3DRenderTarget(n,n,n,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.wrapS=t.texture.wrapT=t.texture.wrapR=T.RepeatWrapping;const p=new Pass(NOISE,{lay:U(0)});for(let i=0;i<n;i++){p.u.lay.value=i;p.render(R,t,i)}p.m.dispose();WEA=rt(1024,1024,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping});const w=new Pass(WEATHER);w.render(R,WEA);w.m.dispose();R.setRenderTarget(null);return VOL3=t.texture}
const MAP=`vec3 dirOf(vec2 q){float a=(q.x-.5)*6.2831853,e=q.y*q.y*1.5707963;return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));}\n`;
const FRAG=ATMO+CLOUD+MAP+`uniform vec3 sunDir,sunCol,amb;uniform float nk;
// malam: biru tua di puncak, teal di cakrawala, dan pendar hangat di sekitar bulan
vec3 night(vec3 d){float y=max(d.y,0.),m=max(dot(d,sunDir),0.);vec3 c=mix(vec3(.024,.135,.170),vec3(.006,.020,.064),pow(y,.40));c+=vec3(.012,.085,.080)*pow(m,7.)+vec3(.050,.110,.070)*pow(m,60.)+vec3(.22,.155,.05)*pow(m,420.);c*=nk;
 // senja dan fajar: sisa cahaya di sisi matahari setelah terbenam
 float tw=exp(-pow((solDir.y+.05)/.085,2.)),az=.5+.5*dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(solDir.x,0.,solDir.z)+1e-5));c+=tw*(vec3(1.15,.36,.08)*exp(-y*9.)*pow(az,3.)+vec3(.30,.13,.16)*exp(-y*3.5)*(.25+.75*az)+vec3(.035,.07,.17));return c;}
float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// sirus: serat es tipis di ketinggian 9 km, tertarik searah angin
float cirrus(vec2 p){p+=wind*.6;vec2 q=vec2(p.x*.86+p.y*.5,p.y*.86-p.x*.5);float w=textureLod(vol,vec3(q*vec2(.35,.8)/61000.,.21),0.).a;q+=(textureLod(vol,vec3(q/23000.,.63),0.).ra-.5)*vec2(2600.,3800.);
 float f=textureLod(vol,vec3(q*vec2(.16,1.)/13000.,.4),0.).a*.55+textureLod(vol,vec3(q*vec2(.2,1.3)/4700.,.8),0.).a*.3+textureLod(vol,vec3(q*vec2(.3,1.5)/1700.,.1),0.).a*.15;return smoothstep(.47,.80,w*.45+f*.62)*smoothstep(0.,.25,cover);}
void main(){vec3 d=dirOf(vUv),bg=atmo(d)+night(d);float T=1.,mu=dot(d,sunDir);vec3 C=vec3(0.);clr=nk*(smoothstep(.955,.992,mu)*.75+smoothstep(.80,.96,mu)*.12);
 if(cover>.01&&d.y>.004){vec3 o=vec3(0.,RE+20.,0.);
  float tc=hit(o,d,RE+9000.),ci=cirrus((o+d*tc).xz)*smoothstep(.03,.22,d.y)*.62;vec3 cc=sunCol*(.10+.9*hg(mu,.72))*.62+amb*.85;bg=mix(bg,cc,ci);
  float t0=hit(o,d,RE+HB),t1=min(hit(o,d,RE+HT),t0+26000.);
  if(t0<70000.){float cs=max((t1-t0)/float(STEPS)*1.6,60.),fs=max(15.,t0*.0026)*sqrt(56./float(STEPS)),t=t0+cs*hash(gl_FragCoord.xy)*.5,zt=0.,tf=t0,ju=0.;bool in_=false;int miss=0;
   for(int i=0;i<STEPS*4;i++){if(t>t1)break;vec3 p=o+d*t;float h=(length(p)-RE-HB)/(HT-HB);
    // langkah panjang di udara kosong, lalu mundur dan melangkah halus begitu menyentuh awan
    if(!in_){if(density(p,h,2)>0.){in_=true;miss=0;t=max(tf,t-cs+fs*hash(gl_FragCoord.yx+3.));ju=0.;}else t+=cs;continue;}
    float s=density(p,h,1);
    if(s>.002){if(ju>fs*1.05){t-=ju-fs;ju=0.;miss=0;continue;}miss=0;float od=0.,l=36.;vec3 q=p;for(int j=0;j<5;j++){q+=sunDir*l;float hh=(length(q)-RE-HB)/(HT-HB);if(hh<1.)od+=density(q,hh,j<3?1:0)*l;l*=1.85;}
     // oktaf hamburan berganda: sisi terang benar-benar putih, lekuk tetap berbayang lembut, tepi menyala bila membelakangi cahaya
     float e=od*.028,ph=0.,a=1.,b=1.,c=1.;for(int k=0;k<4;k++){ph+=a*exp(-e*b)*mix(hg(mu,-.15*c),hg(mu,.80*c),.5);a*=.56;b*=.36;c*=.5;}
     vec3 li=sunCol*ph*mix(1.,1.-exp(-s*3.5-h*1.2),.7)*mix(2.15,1.5,nk)+amb*(.50+.75*h)*(.45+.55*exp(-od*.005));float ex=exp(-s*.026*fs);C+=T*(1.-ex)*li;zt+=T*(1.-ex)*t;T*=ex;if(T<.012){T=0.;break;}}
    else{if(++miss>5&&density(p,h,2)<=0.)in_=false;ju=fs*(1.+.5*float(min(miss,4)));t+=ju-fs;}
    t+=fs;tf=t;}
   float A=1.-T;if(A>.001){zt/=A;float f=exp(-zt/24000.);C=mix(bg*A,C,f);float w=smoothstep(.008,.07,d.y);C*=w;T=mix(1.,T,w);}}
  gl_FragColor=vec4(min(bg*T+C,vec3(400.)),T*(1.-ci*.8));return;}
 gl_FragColor=vec4(min(bg,vec3(400.)),1.);}`;
const SHADOW=ATMO+CLOUD+`uniform vec3 sunDir;uniform float ext,nk;void main(){vec2 g=(vUv-.5)*ext;vec3 L=normalize(vec3(sunDir.x,max(sunDir.y,.12),sunDir.z));float s=0.;for(int i=0;i<10;i++){float h=(float(i)+.5)/10.;vec3 p=vec3(g.x,0.,g.y)+L*((HB+(HT-HB)*h)/L.y);s+=density(p,h,0);}
 gl_FragColor=vec4(mix(exp(-s*(HT-HB)/10./L.y*.011),1.,nk*.9));}`;
const EQUI=SKY+NIGHT+`uniform float mo;uniform float sea,sun;uniform vec2 sd;uniform vec3 sunDir,sunCol,amb;void main(){float a=(vUv.x-.5)*6.2831853,e=(vUv.y-.5)*3.14159265;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));vec4 s=skyMap(vec3(d.x,abs(d.y),d.z));
 vec3 c=s.rgb;if(d.y<0.){float f=.03+.97*pow(1.+d.y,5.);vec3 g=(amb*3.14159+sunCol*max(sunDir.y,0.))*.3183;c=mix(g*vec3(.34,.35,.36),c*f+g*vec3(.012,.05,.062),sea);}
 else if(sun>0.)c+=mo>.5&&nk>.01?stars(d,.0009)*s.a+moon(d,.0016).rgb*moon(d,.0016).a*1.6*s.a:sunCol*sun*s.a*smoothstep(sd.x,sd.y,dot(d,sunDir));if(sun==0.)c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,.68);gl_FragColor=vec4(c,1.);}`;
const CONV=MAP+`uniform sampler2D hdr;uniform float gain;void main(){vec3 d=dirOf(vUv);vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5,max(asin(d.y),.014)/3.14159265+.5);gl_FragColor=vec4(min(textureLod(hdr,q,0.).rgb*gain,vec3(30.)),1.);}`;
// transmisi atmosfer ke matahari, sama dengan toSun() di shader
function sunTint(d){const RE=6360e3,RA=6420e3,b=RE*d.y,c=RE*RE-RA*RA,t=(-b+Math.sqrt(b*b-c))/24,o=[0,0,0];for(let i=0;i<24;i++){const s=t*(i+.5),h=Math.max(0,Math.hypot(d.x*s,RE+d.y*s,d.z*s)-RE);o[0]+=Math.exp(-h/8000)*t;o[1]+=Math.exp(-h/1200)*t;o[2]+=Math.max(0,1-Math.abs(h-25000)/15000)*t}
  return[[5.8e-6,.65e-6],[13.5e-6,1.881e-6],[33.1e-6,.085e-6]].map(([r,z])=>Math.exp(-(r*o[0]+5.5e-6*1.11*o[1]+z*o[2])))}
export class Sky{
  constructor(R,q){this.R=R;const w={wrapS:T.RepeatWrapping};
    this.low=rt(q.skyLow,q.skyLow*3/16|0,w);this.hi=[0,1,2].map(()=>rt(q.sky,q.sky*3/16|0,w));this.work=this.hi[2];this.soft=new Pass(`uniform sampler2D src;uniform vec2 px;void main(){vec4 s=texture2D(src,vUv)*4.;for(int i=0;i<4;i++){vec2 o=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.);s+=texture2D(src,vUv+o*px)*2.+texture2D(src,vUv+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*px);}gl_FragColor=s/16.;}`,{src:U(null),px:U(new T.Vector2())});this.steps=q.skySteps;
    this.sunDir=new T.Vector3(0,1,0);this.sunCol=new T.Vector3(1,1,1);this.amb=new T.Vector3(.3,.5,.9);this.solar=new T.Vector3(0,1,0);this.nk=U(0);this.ntime=U(0);this.night=this.lamp=0;this.wind=new T.Vector2();
    this.shared={skyA:U(this.low.texture),skyB:U(this.low.texture),skyF:U(0)};
    const c={sunDir:U(this.sunDir),solDir:U(this.solar),nk:this.nk,vol:U(volume(R)),wea:U(WEA.texture),cover:U(.5),wind:U(this.wind),STEPS:U(48)};this.cover=c.cover;
    this.pass=new Pass(FRAG,{...c,sunCol:U(this.sunCol),amb:U(this.amb)});
    this.shT=rt(256,256,{wrapS:T.MirroredRepeatWrapping,wrapT:T.MirroredRepeatWrapping});this.sh=new Pass(SHADOW,{...c,ext:U(9000)});
    this.eq=new Pass(EQUI,{...this.shared,sea:U(1),sun:U(0),sd:U(new T.Vector2(.99976,.99986)),sunDir:U(this.sunDir),sunCol:U(this.sunCol),amb:U(this.amb),moonDir:U(this.sunDir),nk:this.nk,ntime:this.ntime,mo:U(0)});this.eqT=rt(512,256,{wrapS:T.RepeatWrapping});this.eqT.texture.mapping=T.EquirectangularReflectionMapping;
    this.pm=new T.PMREMGenerator(R);this.job=-1;this.wait=0;this.cur=0;this.fade=0;this.t=0;this.hdr=null;this.parts=q.skyParts}
  // matahari berputar 24 jam; setelah terbenam, arah cahaya utama berpindah ke bulan purnama di arah haluan (+x)
  setSun(h){h=(h%24+24)%24;const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},set=(v,a,e)=>v.set(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),t=((h+6)%24)/12,e=Math.sin(Math.PI*(h-6)/12)*1.2;
    set(this.solar,t>1||t===0?2.6-(h-6)/12*2.6:-t*(2*Math.PI-2.6),e);const y=this.solar.y;this.night=sm(-.03,-.2,y);this.day=sm(-.03,.05,y);this.lamp=sm(.15,-.01,y);this.nk.value=this.night;
    if(y>-.03)this.sunDir.set(this.solar.x,Math.max(y,.014),this.solar.z).normalize();else set(this.sunDir,-.20+.28*t,.095+.17*Math.sin(Math.PI*t));this.tint()}
  tint(){const y=Math.max(0,this.solar.y),n=this.night,d=this.hdr?1:this.day??1,v=this.sunCol;if(n>0)v.set(1.7,1.22,.74).multiplyScalar(n);else v.set(...sunTint(this.sunDir)).multiplyScalar(20*d);
    this.amb.set(.32,.5,.86).multiplyScalar(.25+1.15*Math.sqrt(y)).addScaledVector(v,.018*(n>0?0:1));if(!this.hdr&&this.solar.y<.02){const k=Math.min(1,(.02-this.solar.y)/.2);this.amb.lerp(new T.Vector3(.085,.20,.33),k)}}
  strip(rt,i,n){const w=rt.width,x=Math.floor(w*i/n),x1=Math.floor(w*(i+1)/n);rt.scissorTest=true;rt.scissor.set(x,0,x1-x,rt.height);this.pass.render(this.R,rt);rt.scissorTest=false}
  full(){ // langit cadangan resolusi rendah, langsung jadi
    if(this.hdr){this.conv.render(this.R,this.low)}else{this.pass.u.STEPS.value=26;this.pass.render(this.R,this.low);this.pass.u.STEPS.value=this.steps}
    const s=this.shared;s.skyA.value=s.skyB.value=this.low.texture;s.skyF.value=0;this.job=0;this.fade=0;this.env()}
  env(){this.eq.u.sun.value=0;if(!this.hdr)this.sh.render(this.R,this.shT);else{const c=new T.Color();this.R.setRenderTarget(this.shT);this.R.getClearColor(c);const a=this.R.getClearAlpha();this.R.setClearColor(0xffffff,1);this.R.clear();this.R.setClearColor(c,a)}
    this.eq.render(this.R,this.eqT);const p=this.pm.fromEquirectangular(this.eqT.texture);this.old?.dispose();this.old=p;this.env3=p.texture;this.fresh=true}
  step(dt,drift){const s=this.shared;this.t+=dt;this.ntime.value=this.t;
    if(this.job>=0){const R=this.hi[this.cur];
      if(this.hdr){this.conv.render(this.R,R);this.job=this.parts}else{if(this.job===0)this.wind.set(this.t*14+drift,this.t*5);this.strip(this.work,this.job++,this.parts);if(this.job>=this.parts){this.soft.u.src.value=this.work.texture;this.soft.u.px.value.set(1/R.width,1/R.height);this.soft.render(this.R,R)}}
      if(this.job>=this.parts){this.job=-1;s.skyA.value=s.skyB.value;s.skyB.value=R.texture;s.skyF.value=0;this.fade=1;this.cur^=1}}
    else if(this.fade>0){this.fade=Math.max(0,this.fade-Math.max(dt,.012)/2.2);s.skyF.value=1-this.fade;if(!this.fade&&!this.hdr&&this.cover.value>.01&&dt>0)this.job=0}}
  useHDR(t){this.hdr=t;const{data,width:w,height:h}=t.image,F=t.type===T.HalfFloatType?T.DataUtils.fromHalfFloat:x=>x;let m=0,at=0,sum=0,cn=0;
    for(let y=0;y<h/2;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,l=F(data[i])*.2+F(data[i+1])*.7+F(data[i+2])*.1;sum+=Math.min(l,20);cn++;if(l>m){m=l;at=y*w+x}}
    const a=((at%w+.5)/w-.5)*2*Math.PI,e=Math.max(.05,(.5-((at/w|0)+.5)/h)*Math.PI);this.sunDir.set(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));this.solar.copy(this.sunDir);this.night=this.lamp=this.nk.value=0;this.tint();
    this.conv=new Pass(CONV,{hdr:U(t),gain:U(.9/Math.max(.02,sum/cn))})}
  ptEnv(){const w=2048,h=1024,t=rt(w,h,{type:T.FloatType});this.eq.u.sun.value=this.hdr?120:900;this.eq.render(this.R,t);const d=new Float32Array(w*h*4);this.R.readRenderTargetPixels(t,0,0,w,h,d);t.dispose();const b=rt(4096,2048,{wrapS:T.RepeatWrapping});this.eq.u.sun.value=this.hdr?0:60;this.eq.u.mo.value=1;this.eq.u.sd.value.set(.99992,.99997);this.eq.render(this.R,b);this.eq.u.sd.value.set(.99976,.99986);this.eq.u.sun.value=this.eq.u.mo.value=0;b.texture.mapping=T.EquirectangularReflectionMapping;const x=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);x.mapping=T.EquirectangularReflectionMapping;x.minFilter=x.magFilter=T.LinearFilter;x.wrapS=T.RepeatWrapping;x.needsUpdate=true;x.userData.bg=b;return x}
}
// latar langit di belakang kapal
export function skyDome(sky){const m=new T.ShaderMaterial({uniforms:{...sky.shared,moonDir:U(sky.sunDir),nk:sky.nk,ntime:sky.ntime,iv:U(new T.Matrix4()),sunDir:U(sky.sunDir),sunCol:U(sky.sunCol),amb:U(sky.amb),disc:U(1)},depthWrite:false,
  vertexShader:'varying vec4 w;uniform mat4 iv;void main(){w=iv*vec4(position.xy,1.,1.);gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:fix(SKY+NIGHT+`varying vec4 w;uniform vec3 sunDir,sunCol,amb;uniform float disc;void main(){vec3 d=normalize(w.xyz/w.w-cameraPosition);vec4 s=skyMap(vec3(d.x,max(d.y,.0),d.z));vec3 c=s.rgb;
  float m=dot(d,sunDir);if(nk>.01&&d.y>-.002){float px=length(fwidth(d));vec4 mo=moon(d,px);c+=stars(d,px)*s.a*(1.-mo.a)*smoothstep(.0,.14,d.y);c=mix(c,c*.2+mo.rgb*1.75*nk,mo.a*s.a);}c+=sunCol*disc*(1.-step(.01,nk))*s.a*(smoothstep(.99992,.99997,m)*60.+pow(max(m,0.),1800.)*.35);
  if(d.y<0.)c=mix(c,(amb*3.1+sunCol*max(sunDir.y,0.))*.3183*vec3(.42,.45,.48),smoothstep(0.,-.22,d.y));gl_FragColor=vec4(c,1.);}`)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=-10;return q}
