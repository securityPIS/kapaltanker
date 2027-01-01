// Laut: ombak Gerstner, gelombang Kelvin, flow map di sekitar lambung, buih teradveksi, refleksi planar, dan percikan.
import * as T from 'three';
import {Pass,rt,U,SKY,WL,half,fix} from './common.js';
const FW=320,FH=128; // sel 1 m; setengah bidang (kapal simetris)
// aliran potensial mengitari garis air: selesaikan fungsi arus lalu turunkan kecepatannya
function flowMap(){const p=new Float32Array(FW*FH),s=new Uint8Array(FW*FH),H=new Float32Array(FW);
  for(let i=0;i<FW;i++){H[i]=half(i-159.5);for(let j=0;j<FH;j++){const k=j*FW+i;p[k]=j;if(j===0||j<H[i]){p[k]=0;s[k]=1}}}
  for(let n=0;n<420;n++)for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){const k=j*FW+i;if(!s[k])p[k]+=1.86*((p[k-1]+p[k+1]+p[k-FW]+p[k+FW])*.25-p[k])}
  const d=new Uint16Array(FW*FH*4),h=T.DataUtils.toHalfFloat;
  for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const k=j*FW+i,a=p[Math.min(FH-1,j+1)*FW+i]-p[Math.max(0,j-1)*FW+i],b=p[j*FW+Math.min(FW-1,i+1)]-p[j*FW+Math.max(0,i-1)];let u=-a/(j===0||j===FH-1?1:2),v=b/2;const x=i-159.5;
    if(x<WL[0][0]){const w=.6*Math.exp(-((j/9)**2))*Math.exp((x-WL[0][0])/130);u*=1-w;v*=j<26?.12:.12+.88*Math.min(1,(j-26)/20)} // arus ikut di belakang transom
    if(s[k]&&j>0){u*=.2;v=0}
    let m=1e9;for(const[a,b]of WL){const q=(a-x)**2+(b-j)**2;if(q<m)m=q}for(let g=0;g<WL.length-1;g++){const[a,b]=WL[g],[c,e]=WL[g+1];if(x>=a&&x<=c)m=Math.min(m,(j-b-(e-b)*(x-a)/(c-a))**2)}
    d[k*4]=h(Math.max(-1.8,Math.min(1.2,u)));d[k*4+1]=h(Math.max(-1.2,Math.min(1.2,v)));d[k*4+2]=h(Math.sqrt(m)*(j<H[i]?-1:1));d[k*4+3]=h(1)}
  const t=new T.DataTexture(d,FW,FH,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
const FLOW=`uniform sampler2D flowT;
vec4 flow(vec2 p){vec2 q=vec2((p.x+160.)/320.,(abs(p.y)+.5)/128.);float e=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x)*smoothstep(1.,.9,q.y);vec4 f=textureLod(flowT,clamp(q,0.,1.),0.);f.y*=p.y<0.?-1.:1.;vec2 o=max(abs(p)-vec2(91.,16.),0.);return mix(vec4(-1.,0.,length(o),0.),f,e);}
`;
const KX=90,KY=45;
const KELV=`void main(){float X=vUv.x*${KX}.,Y=vUv.y*${KY}.;vec3 s=vec3(0.);const int n=220;for(int i=0;i<n;i++){float a=-1.5+3.*(float(i)+.5)/float(n),k=1./cos(a),k2=k*k,w=exp(-.028*k2*k2)*3./float(n),f=k2*(X*cos(a)+Y*sin(a));s+=w*vec3(cos(f),-k2*cos(a)*sin(f),-k2*sin(a)*sin(f));}
 s*=smoothstep(.0,5.,X)*smoothstep(${KX}.,${(KX*.72).toFixed(1)},X)*smoothstep(${KY}.,${(KY*.8).toFixed(1)},Y)*smoothstep(1.,.86,Y/(X*.42+3.));gl_FragColor=vec4(s,1.);}`;
// petak riak halus yang bisa diulang: jumlah gelombang acak periodik
const RIP=`float h1(float n){return fract(sin(n*127.1)*43758.5453);}void main(){vec3 s=vec3(0.);for(int i=0;i<72;i++){float a=float(i);vec2 k=floor(vec2(h1(a+1.)*2.-1.,h1(a+71.)*2.-1.)*(3.+a*.36)+.5);float l=length(k);if(l<1.)continue;float p=6.2831853*(dot(k,vUv)+h1(a+33.)),w=pow(l,-1.35);s+=w*vec3(cos(p)*k*.62,sin(p));}gl_FragColor=vec4(s,1.);}`;
const WAVES=[[62,.2,.34],[41,-.35,.26],[29,.62,.17],[19,-.8,.11],[13,.1,.075],[8.6,.95,.05],[5.6,-.5,.032],[3.9,.35,.021]];
const HEIGHT=FLOW+`uniform sampler2D kel;uniform vec4 wv[8];uniform float wph[8];uniform float spd,k0,wAmp;uniform vec4 bob;
void swell(vec2 p,float fade,out vec3 d,out vec3 n,out float J){d=vec3(0.);n=vec3(0.,1.,0.);J=1.;for(int i=0;i<8;i++){vec4 w=wv[i];float A=w.w*wAmp*fade,f=w.z*dot(w.xy,p)+wph[i],c=cos(f),s=sin(f),q=.75;d+=vec3(w.x*A*q*c,A*s,w.y*A*q*c);n.xz-=w.xy*(w.z*A*c);n.y-=q*w.z*A*s;J-=q*w.z*A*s*1.6;}}
vec3 kelv(vec2 p,float xs,float A){vec2 q=vec2((xs-p.x)*k0/${KX}.,abs(p.y)*k0/${KY}.);if(q.x<0.||q.x>1.||q.y>1.)return vec3(0.);vec3 s=textureLod(kel,q,0.).xyz;return vec3(A*s.x,-A*k0*s.y,A*k0*s.z*(p.y<0.?-1.:1.));}
// tinggi + gradien gelombang akibat gerak kapal
vec3 wake(vec2 p,float dist){float s2=spd*spd;vec3 w=vec3(0.);if(spd>.12)w=kelv(p,88.,.42*s2)-kelv(p,-84.,.3*s2);
 float b=1.5*s2*exp(-max(dist,0.)/3.4)*smoothstep(60.,86.,p.x)*smoothstep(96.,88.,p.x);w.x+=b;w.z+=-b/3.4*(p.y<0.?-1.:1.)*.8;w.y+=b*.12;
 float g=exp(-dot(p,p)/42000.);w.x+=(bob.x+bob.y*p.x+bob.z*p.y)*g;w.yz+=bob.yz*g;return w;}
`;
const FOAM=HEIGHT+`uniform sampler2D prev,pat;uniform float dt,t,U;uniform vec4 spl[8],tg[2];
void main(){vec2 p=vec2(mix(-470.,190.,vUv.x),(vUv.y-.5)*200.);vec4 f=flow(p);float wk=exp(-pow(p.y/(9.+max(0.,-88.-p.x)*.05),2.))*smoothstep(-86.,-94.,p.x);
 vec2 nz=texture2D(pat,p/37.+vec2(t*.03*U*.2,0.)).gb-.5;vec2 v=f.xy*U+nz*U*(.12+.55*wk);vec2 q=p-v*dt;vec2 s=vec2((q.x+470.)/660.,q.y/200.+.5);
 float a=s.x>1.?0.:texture2D(prev,s).r;float bl=(texture2D(prev,s+vec2(.0012,0.)).r+texture2D(prev,s-vec2(.0012,0.)).r+texture2D(prev,s+vec2(0.,.0035)).r+texture2D(prev,s-vec2(0.,.0035)).r)*.25;a=mix(a,bl,min(1.,dt*.5));
 a*=exp(-dt/(p.x<-80.?22.:4.5));float s2=spd*spd,d=f.z,g=texture2D(pat,p/9.+vec2(t*.13,t*.07)).r,ph=.5+.5*sin(t*1.1+p.x*.07);
 float src=exp(-pow(max(d,0.)/1.3,2.))*smoothstep(52.,87.,p.x)*smoothstep(93.,89.,p.x)*2.6;
 float arm=abs(p.y)-(1.5+(88.-p.x)*.30);src+=exp(-pow((d-1.2-(88.-p.x)*.085)/(.7+(88.-p.x)*.018),2.))*smoothstep(28.,82.,p.x)*step(p.x,89.)*.75*(.1+g*g*2.);
 src+=exp(-max(d,0.)/.5)*.16*step(-92.,p.x)*step(p.x,80.)*g;
 src+=exp(-pow(p.y/6.5,2.))*smoothstep(-101.,-93.,p.x)*smoothstep(-89.,-92.,p.x)*(.16+.75*g*g*1.6)*(.7+.6*ph);
 a+=src*s2*dt*(.5+g);
 for(int i=0;i<2;i++){float tw=abs(tg[i].w);if(tw<.01)continue;vec2 o=p-tg[i].xy;float c=cos(tg[i].z),s=sin(tg[i].z);vec2 l=vec2(o.x*c-o.y*s,o.x*s+o.y*c);float e=length(max(abs(l)-vec2(10.4,.2),0.))-5.5;if(tg[i].w<0.)l.x=-l.x;a+=tw*dt*(.35+g*1.3)*(p.x<-80.?.3:1.)*(1.5*exp(-pow(l.y/(2.8+max(0.,-l.x-16.)*.13),2.))*smoothstep(-15.,-18.,l.x)*smoothstep(-50.,-22.,l.x)+.55*exp(-e*e/1.1)*smoothstep(-.8,.0,e));}
 for(int i=0;i<8;i++){vec2 o=p-spl[i].xy;a+=spl[i].w*exp(-dot(o,o)/max(spl[i].z*spl[i].z,.01))*(.4+g);}gl_FragColor=vec4(d<-.6?0.:clamp(a,0.,1.05),0.,0.,1.);}`;
export const SUNSH=`#include <packing>
uniform sampler2D shMap,clT,shMap1;uniform mat4 shMat,shMat1;uniform float shOn,clExt;uniform vec3 sunDir;
float cloudSh(vec3 p){vec2 g=p.xz-sunDir.xz/max(sunDir.y,.12)*p.y;return textureLod(clT,g/clExt+.5,0.).r;}
float shRaw1(vec3 c){return any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.?1.:step(c.z,unpackRGBAToDepth(textureLod(shMap1,c.xy,0.)));}
float shRaw(vec3 c){return any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.?1.:step(c.z,unpackRGBAToDepth(textureLod(shMap,c.xy,0.)));}
`;
const VIEWZ=`uniform sampler2D depT;uniform vec2 nf;float vz(float d){return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}\n`;
const WV=HEIGHT+`varying vec3 wp;varying vec2 p0;varying vec4 rc;uniform mat4 iv,refM;void main(){vec2 n=position.xy;vec4 h=iv*vec4(n,1.,1.);vec3 d=normalize(h.xyz/h.w-cameraPosition);d.y=min(d.y,-cameraPosition.y/26000.);float t=cameraPosition.y/-d.y;vec3 p=cameraPosition+d*t;p0=p.xz;
 float fade=exp(-t/1600.);vec3 q,nn;float J;swell(p0,fade,q,nn,J);vec4 f=flow(p0);vec3 w=wake(p0,f.z);float k=smoothstep(-1.,5.,f.z);wp=vec3(p.x+q.x*k,q.y+w.x,p.z+q.z*k);rc=refM*vec4(wp.x,wp.y*.25,wp.z,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const WF=SUNSH+SKY+VIEWZ+HEIGHT+`varying vec3 wp;varying vec2 p0;varying vec4 rc;uniform sampler2D colT,refT,rip,foamT,pat;uniform vec2 res;uniform vec3 sunCol,amb;uniform float t,U,drift,sssOn,refOn,fogA,hz,mn;
vec3 rp(vec2 p,float S,float r){float c=cos(r),s=sin(r);vec3 v=texture2D(rip,mat2(c,s,-s,c)*p/S).xyz;return vec3(mat2(c,-s,s,c)*v.xy/S,v.z);}
vec3 ripples(vec2 p){float a=t;return rp(p+vec2(.9,.35)*a,23.,.4)*3.3+rp(p+vec2(-.5,.8)*a,9.1,1.9)*1.25+rp(p+vec2(.6,-.6)*a*.8,3.3,3.1)*.34;}
void main(){vec2 uv=gl_FragCoord.xy/res;vec3 V=cameraPosition-wp;float D=length(V);V/=D;float sz=-vz(texture2D(depT,uv).x),wz=1./gl_FragCoord.w;vec4 ob=texture2D(colT,uv);float jm=0.;if(sz<wz-.02){jm=hz*(1.-ob.a);if(jm<.004)discard;}
 float fade=exp(-D/1600.);vec3 q,n;float J;swell(p0,fade,q,n,J);vec4 f=flow(p0);vec3 w=wake(p0,f.z);n.xz-=w.yz;float far=smoothstep(350.,2600.,D);n.xz*=1.-.82*far;
 // flow map: dua fase yang saling memudar menggeser riak mengikuti arus di sekitar lambung
 vec2 dev=(f.xy-vec2(-1.,0.))*U,ps=p0+vec2(drift,0.);const float P=2.6;float a=fract(t/P),b=fract(t/P+.5),m=abs(a-.5)*2.;vec2 o1=ps-dev*(a-.5)*P,o2=ps-dev*(b-.5)*P+vec2(5.3,2.7);
 vec3 r=mix(ripples(o1),ripples(o2),m);float lod=1./(1.+D*D/220000.);n.xz-=r.xy*.125*(.35+.65*wAmp)*lod;n=normalize(n);
 float nv=max(dot(n,V),.02),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.72,1.-lod);
 float cs=cloudSh(wp),sh=cs;vec4 sc=shMat*vec4(wp,1.);
 if(shOn>0.){vec4 s1=shMat1*vec4(wp,1.);bool o1=max(abs(sc.x-.5),abs(sc.y-.5))>.49;float s=0.,g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(int i=0;i<8;i++){float R=sqrt((float(i)+.5)/8.)*.0035,h=float(i)*2.39996+g;vec2 so=n.xz*.004+R*vec2(cos(h),sin(h));s+=o1?shRaw1(vec3(s1.xy+so*.5,s1.z-.0012)):shRaw(vec3(sc.xy+so,sc.z-.0015));}sh*=s/8.;}
 vec3 sun=sunCol*sh,ir=(sun*max(sunDir.y,0.)+amb*3.14159)*.3183;
 // refleksi: langit HDR + pantulan planar kapal
 vec3 R=reflect(-V,n);R.y=abs(R.y)+.015;R=normalize(R);vec3 rf=skyMap(R).rgb;vec2 ru=rc.xy/rc.w+n.xz*vec2(.11,.16)*min(1.,60./D+.25);vec4 pr=texture2D(refT,ru)*refOn*smoothstep(0.,.02,min(min(ru.x,1.-ru.x),min(ru.y,1.-ru.y)));rf=pr.rgb+rf*(1.-pr.a);
 // pembiasan + serapan air
 vec2 ou=uv+n.xz*.035*min(1.,40./D);float oz=-vz(texture2D(depT,ou).x);if(oz<wz)ou=uv,oz=sz;float th=(sz-wz)*D/wz;if(jm>0.)oz=1e5,ou=uv;float dep=oz>20000.?1e4:(oz-wz)*D/wz;vec3 ab=exp(-dep*(vec3(.42,.12,.095)+V.y*vec3(.34,.13,.1)));
 vec3 deep=ir*vec3(.012,.052,.066);vec3 body=oz>20000.?deep:texture2D(colT,ou).rgb*ab*vec3(.8,.95,1.)+deep*(1.-ab);
 // hamburan bawah permukaan: matahari menembus puncak ombak
 float bk=pow(max(dot(-V,normalize(sunDir+n*.3)),0.),3.),crest=clamp((q.y+w.x)*.8+.35+r.z*.05,0.,1.6);
 body+=sssOn*sun*vec3(.008,.062,.056)*(bk*crest*.8+.11*crest*max(sunDir.y,.1)*(1.-n.y+.12)*2.);
 vec3 c=mix(body,rf,F);
 float ro=mix(.24,.09,lod)+.06*mn,al=ro*ro;vec3 H=normalize(V+sunDir);float nh=max(dot(n,H),0.),dn=nh*nh*(al*al-1.)+1.;c+=sun*mix(vec3(1.),vec3(.80,.40,.135),mn)*mix(1.,mix(.25,.42,mn),far)*min(al*al/(3.14159*dn*dn)*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*.25/max(nv,.12),30.);
 // buih
 float fo=0.;vec2 fu=vec2((p0.x+470.)/660.,p0.y/200.+.5);if(fu.x>0.&&fu.x<1.&&abs(fu.y-.5)<.5)fo=texture2D(foamT,fu).r*smoothstep(0.,.08,fu.x)*smoothstep(.5,.44,abs(fu.y-.5));
 fo+=smoothstep(.62,.25,J)*.55*fade+smoothstep(.9,.0,abs(f.z))*(.1+.12*spd)*step(abs(p0.x),92.);
 fo+=(1.-ob.a)*step(0.,th)*smoothstep(1.1,0.,th)*.34*(1.-jm);float pa=mix(texture2D(pat,o1/7.).r,texture2D(pat,o2/7.).r,m)*.62+mix(texture2D(pat,o1/2.1+.3).r,texture2D(pat,o2/2.1+.7).r,m)*.38;pa=mix(.5,pa,clamp(420./D,.35,1.));
 float fm=smoothstep(1.-fo*.72,1.3-fo*.62,pa+.22)*min(1.,fo*2.);vec3 fc=ir*.82+sssOn*sun*vec3(.5,.62,.6)*pow(max(dot(-V,sunDir),0.),4.)*.12;
 c+=ir*vec3(.02,.11,.12)*smoothstep(.1,1.,fo)*.5;c=mix(c,fc,fm*.92);
 c=mix(c,skyMap(normalize(vec3(-V.x,.012,-V.z))).rgb,1.-exp(-pow(max(D-220.,0.)/2300.,1.1)*fogA));if(jm>0.){float od=sz*D/wz;vec3 o=mix(ob.rgb,skyMap(normalize(vec3(-V.x,.012,-V.z))).rgb,1.-exp(-pow(max(od-220.,0.)/2300.,1.1)*fogA));c=mix(o,c,jm);}gl_FragColor=vec4(c,1.);}`;
const SV=HEIGHT+`attribute vec4 sd;attribute vec4 og;uniform float t,U,slam;varying vec2 c;varying float al,vZ;varying vec3 wp;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){float life=mix(.9,2.1,sd.y)*(og.w>.5?1.25:1.),k=t/life+sd.x*7.,cy=floor(k),a=fract(k)*life;float r1=h(sd.z*91.+cy*12.9),r2=h(sd.w*57.+cy*7.3),r3=h(sd.x*33.+cy*3.1);vec3 p;float s=spd,sz;
 if(og.w<.5){float x=og.x,z=og.y;vec2 nn=normalize(vec2(.3,sign(z)));float near=smoothstep(56.,88.,x),pw=s*(.35+.65*near)*(.55+slam*.75);vec3 v=vec3(nn.x*r2*2.,(1.4+3.9*r1*r1)*pw,nn.y*(1.2+3.6*r2)*pw);v.x-=U*.15;
  p=vec3(x,0.,z)+v*(1.-exp(-a*.7))/.7;p.y-=4.4*a*a;p.x-=U*(a-(1.-exp(-1.4*a))/1.4)*.9;al=step(r3,.12+.9*near*pw);sz=mix(.07,.36,r2*r2*r2)*(1.+a*1.5)*(.5+.6*pw);if(r3<.04){sz*=3.4;al*=.35;};}
 else{p=vec3(og.x-U*a*.75,(.7+1.9*r1)*s*a-3.*a*a,og.y+(r2-.5)*2.4*a);al=step(r3,s*.8);sz=mix(.3,1.1,r2)*(.6+a*.8)*s;}
 vec3 vv=(viewMatrix*vec4(og.w<.5?normalize(vec2(.3,sign(og.y))).x*0.-U*.25:-U*.4,(og.w<.5?(1.6+5.2*r1*r1)*s*.8:1.5*s)-9.*a,og.w<.5?sign(og.y)*(1.2+3.6*r2)*s*.5:0.,0.)).xyz;vec3 q,n;float J;swell(p.xz,1.,q,n,J);float sy=q.y+wake(p.xz,flow(p.xz).z).x;p.y+=.35*sy;al*=smoothstep(-.25,.2,p.y-sy+.15)*(og.w<.5?.72:1.);float e=a/life;al*=smoothstep(0.,.07,e)*(1.-e)*(1.-e)*smoothstep(.12,.4,s);
 c=position.xy;vec2 dv=normalize(vv.xy+1e-4);vec2 o=(dv*position.x*(1.+min(length(vv.xy)*.22,1.6))+vec2(-dv.y,dv.x)*position.y)*sz;vec4 m=viewMatrix*vec4(p,1.);m.xy+=o;vZ=-m.z;wp=p;gl_Position=al<.004?vec4(2.,2.,2.,1.):projectionMatrix*m;}`;
// percikan sekali pakai dari satwa: lahir di a0, lalu bergerak menurut waktu
export const SV2=`attribute vec4 a0,a1,a2;uniform float t,seaX;varying vec2 c;varying float al,vZ;varying vec3 wp;
void main(){float a=t-a0.w,e=a/max(a1.w,.01);if(a<0.||e>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=(1.-exp(-a*a2.w))/a2.w;vec3 v=a1.xyz-vec3(0.,9.81*a2.z*a,0.),p=vec3(a0.x-seaX,a0.yz)+a1.xyz*k;p.y-=4.9*a2.z*a*a;float sz=a2.x*(1.+e*a2.y);al=smoothstep(0.,.05,e)*(1.-e)*(a2.y>3.?.42*(1.-e):a2.y>2.?.16*(1.-e):.62*(1.-e*.5));c=position.xy;vec2 d=(viewMatrix*vec4(v,0.)).xy,n=normalize(d+1e-4);float st=a2.y>2.?1.:1.+min(length(d)*.2,1.5);vec4 m=viewMatrix*vec4(p,1.);m.xy+=(n*position.x*st+vec2(-n.y,n.x)*position.y)*sz;vZ=-m.z;wp=p;gl_Position=projectionMatrix*m;}`;
export const SF=SUNSH+VIEWZ+`varying vec2 c;varying float al,vZ;varying vec3 wp;uniform sampler2D pat;uniform vec2 res;uniform vec3 sunCol,amb;uniform float sssOn;
void main(){float r=dot(c,c);if(r>1.)discard;float z=-vz(texture2D(depT,gl_FragCoord.xy/res).x);float so=clamp((z-vZ)/.6,0.,1.);if(so<=0.)discard;float n=texture2D(pat,c*.42+vec2(al*7.,wp.x*.02)).r;float a=al*so*(1.-r)*smoothstep(.42,.7,n*.75+(1.-r)*.42)*.9;
 vec4 s=shMat*vec4(wp,1.);float sh=shOn>0.?shRaw(vec3(s.xy,s.z-.002)):1.;vec3 V=normalize(cameraPosition-wp);float ph=.55+sssOn*2.2*pow(max(dot(-V,sunDir),0.),5.);
 vec3 col=(sunCol*sh*cloudSh(wp)*ph*.28+amb*1.05)*.85;gl_FragColor=vec4(col*a,a);}`;
const RO=HEIGHT+`uniform vec4 area;void main(){vec2 p=mix(area.xy,area.zw,vUv);vec3 q,n;float J;swell(p,1.,q,n,J);vec4 f=flow(p);vec3 w=wake(p,f.z);n.xz-=w.yz;gl_FragColor=vec4(q.y+w.x,n.x,n.z,f.z);}`;
export class Ocean{
  constructor(R,sky,pat,q){this.R=R;this.q=q;const one=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);one.needsUpdate=true;this.white=one;
    this.flowT=flowMap();this.kel=rt(1024,512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});new Pass(KELV).render(R,this.kel);
    this.rip=rt(512,512,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.rip.texture.anisotropy=8;new Pass(RIP).render(R,this.rip);
    const wv=WAVES.map(([l,a,A])=>{const b=a+2.75;return new T.Vector4(Math.cos(b),Math.sin(b),2*Math.PI/l,A)});
    const s=this.s={flowT:U(this.flowT),kel:U(this.kel.texture),wv:U(wv),wph:U(new Float32Array(8)),spd:U(1),k0:U(.2),wAmp:U(1),bob:U(new T.Vector4()),spl:U([...Array(8)].map(()=>new T.Vector4())),tg:U([new T.Vector4(),new T.Vector4()]),t:U(0),U:U(7),drift:U(0),slam:U(0),pat:U(pat),
      sunDir:U(sky.sunDir),sunCol:U(sky.sunCol),amb:U(sky.amb),shMap:U(one),shMat:U(new T.Matrix4()),shMap1:U(one),shMat1:U(new T.Matrix4()),shOn:U(0),clT:U(sky.shT.texture),clExt:U(9000),depT:U(null),nf:U(new T.Vector2()),res:U(new T.Vector2()),sssOn:U(1),mn:sky.nk,...sky.shared};
    this.foam=[0,1].map(()=>rt(q.foam,q.foam/3|0));this.foamP=new Pass(FOAM,{...s,prev:U(null),dt:U(0)});for(const f of this.foam){R.setRenderTarget(f);R.clear()}
    this.w={...s,colT:U(null),refT:U(null),refM:U(new T.Matrix4()),iv:U(new T.Matrix4()),rip:U(this.rip.texture),foamT:U(null),refOn:U(1),fogA:U(1),hz:U(1)};
    const nx=q.grid,ny=q.grid*.62|0,p=[],ix=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push((i/nx*2-1)*1.14,j/ny*2.9-1.76,0);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,a+1,b,b,a+1,b+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.w,vertexShader:fix(WV),fragmentShader:fix(WF),depthTest:false,depthWrite:false,side:T.DoubleSide}));this.mesh.frustumCulled=false;
    // sistem partikel percikan: posisi dihitung di GPU dari benih dan waktu
    const n=q.spray,sd=new Float32Array(n*4),og=new Float32Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<4;k++)sd[i*4+k]=Math.random();const st=i%6===5,sg=i&1?1:-1;if(st){og[i*4]=-92-Math.random()*5;og[i*4+1]=(Math.random()*2-1)*6.5;og[i*4+3]=1}else{const x=86-Math.pow(Math.random(),2.8)*62;og[i*4]=x;og[i*4+1]=sg*(half(x)+.25)}}
    const e=new T.InstancedBufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));e.setIndex([0,1,2,0,2,3]);e.setAttribute('sd',new T.InstancedBufferAttribute(sd,4));e.setAttribute('og',new T.InstancedBufferAttribute(og,4));e.instanceCount=n;
    this.spray=new T.Mesh(e,new T.ShaderMaterial({uniforms:s,vertexShader:fix(SV),fragmentShader:fix(SF),depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));this.spray.frustumCulled=false;this.spray.renderOrder=2;
    this.scene=new T.Scene();this.scene.add(this.mesh,this.spray);this.vcam=new T.PerspectiveCamera();this.i=0;this.x=0;this.time=20;this.warm=q.warm}
  size(w,h){const k=this.q.refl;this.refRT?.dispose();this.refRT=rt(Math.max(8,w*k|0),Math.max(8,h*k|0),{depthBuffer:true,samples:this.q.msaa?2:0});this.w.refT.value=this.refRT.texture;this.s.res.value.set(w,h)}
  step(dt,kn,amp,clock){const s=this.s,u=kn*.5144;this.time+=dt;this.x+=u*dt;const t=this.time;s.t.value=t;s.U.value=u;s.spd.value=u/7.2;s.k0.value=9.81/Math.max(u*u,6);s.wAmp.value=amp;s.drift.value=this.x%2520;
    for(let i=0;i<8;i++){const w=s.wv.value[i],k=w.z;s.wph.value[i]=(k*w.x*this.x-Math.sqrt(9.81*k)*t)%(Math.PI*2)}
    const p=Math.sin(t*.62)+.5*Math.sin(t*.93+1),r=Math.sin(t*.47);s.bob.value.set(.16*Math.sin(t*.55+.4)*amp,.0028*p*amp,.006*r*amp,0);s.slam.value=Math.max(0,Math.sin(t*.62+.5)+.35*Math.sin(t*1.7))*Math.min(1.4,amp);
    const f=d=>{const P=this.foamP.u;P.prev.value=this.foam[this.i].texture;P.dt.value=d;this.i^=1;this.foamP.render(this.R,this.foam[this.i])};
    if(this.warm>0&&u>0){for(let k=0;k<4&&this.warm>0;k++,this.warm--)f(.45)}else if(dt>0)f(dt);this.w.foamT.value=this.foam[this.i].texture}
  reflect(scene,cam){const v=this.vcam,q=new T.Vector4(),c=new T.Vector4(),n=new T.Vector3(0,-1,0).applyQuaternion(cam.quaternion);// kamera cermin terhadap permukaan air
    const f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);v.position.set(cam.position.x,-cam.position.y,cam.position.z);v.up.set(u.x,-u.y,u.z);v.lookAt(v.position.x+f.x,v.position.y-f.y,v.position.z+f.z);v.updateMatrixWorld();v.projectionMatrix.copy(cam.projectionMatrix);{const e=v.projectionMatrix.elements;for(const i of[0,5,9])e[i]*=.84;e[8]*=-.84}
    this.w.refM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl=new T.Plane(new T.Vector3(0,1,0),.12).applyMatrix4(v.matrixWorldInverse),m=v.projectionMatrix.elements;c.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);q.x=(Math.sign(c.x)+m[8])/m[0];q.y=(Math.sign(c.y)+m[9])/m[5];q.z=-1;q.w=(1+m[10])/m[14];c.multiplyScalar(2/c.dot(q));m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    this.R.setRenderTarget(this.refRT);this.R.setClearColor(0,0);this.R.clear();this.R.render(scene,v)}
  // potret permukaan laut sebagai mesh untuk path tracing
  snapshot(){const a=[-330,-230,230,230],w=300,h=230,g=rt(w,h,{type:T.FloatType}),p=new Pass(RO,{...this.s,area:U(new T.Vector4(...a))});p.render(this.R,g);const d=new Float32Array(w*h*4);this.R.readRenderTargetPixels(g,0,0,w,h,d);g.dispose();
    const fr=this.foam[this.i],fw=fr.width,fh=fr.height,F=new Uint16Array(fw*fh*4);this.R.readRenderTargetPixels(fr,0,0,fw,fh,F);
    const P=[],N=[],C=[],V=[],I=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,x=a[0]+(a[2]-a[0])*(i+.5)/w,z=a[1]+(a[3]-a[1])*(j+.5)/h,e=Math.min(1,Math.min(i,j,w-1-i,h-1-j)/14),l=1/Math.hypot(d[k+1]*e,1,d[k+2]*e);P.push(x,d[k]*e,z);N.push(d[k+1]*e*l,l,d[k+2]*e*l);V.push(x,z);
      const u=(x+470)/660*fw|0,v=(z/200+.5)*fh|0,fo=u>=0&&u<fw&&v>=0&&v<fh?Math.min(1,T.DataUtils.fromHalfFloat(F[(v*fw+u)*4])):0,m=Math.max(0,fo*1.5-.35*Math.random()-.1);C.push(.006+m*.75,.032+m*.75,.042+m*.74,1);
      if(i<w-1&&j<h-1){const q=j*w+i;I.push(q,q+w,q+1,q+1,q+w,q+w+1)}}
    const E=9000,x0=P[0],z0=P[2],x1=P[(w-1)*3],z1=P[((h-1)*w)*3+2];for(const[A,B,G,H]of[[-E,-E,E,z0],[-E,z1,E,E],[-E,z0,x0,z1],[x1,z0,E,z1]]){const q=P.length/3;for(const[x,z]of[[A,B],[G,B],[A,H],[G,H]]){P.push(x,0,z);N.push(0,1,0);V.push(x,z);C.push(.006,.032,.042,1)}I.push(q,q+2,q+1,q+1,q+2,q+3)}
    const o=new T.BufferGeometry(),S=(n,v,k)=>o.setAttribute(n,new T.Float32BufferAttribute(v,k));S('position',P,3);S('normal',N,3);S('uv',V,2);S('color',C,4);o.setIndex(I);
    const rp=512,rd=new Uint16Array(rp*rp*4);this.R.readRenderTargetPixels(this.rip,0,0,rp,rp,rd);const nm=new Uint8Array(rp*rp*4);for(let i=0;i<rp*rp;i++){const x=T.DataUtils.fromHalfFloat(rd[i*4])*.05,y=T.DataUtils.fromHalfFloat(rd[i*4+1])*.05,l=1/Math.hypot(x,y,1);nm[i*4]=(.5-x*l*.5)*255;nm[i*4+1]=(.5-y*l*.5)*255;nm[i*4+2]=(.5+l*.5)*255;nm[i*4+3]=255}
    const nt=new T.DataTexture(nm,rp,rp);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.minFilter=nt.magFilter=T.LinearFilter;nt.repeat.set(1/11,1/11);nt.needsUpdate=true;
    return new T.Mesh(o,new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.07,metalness:0,ior:1.333,normalMap:nt,normalScale:new T.Vector2(.9,.9),side:T.DoubleSide}))}
}
