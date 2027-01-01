import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {CX,DRAFT,pause} from './common.js';
import {dress,boxUV,foamTex,sssOn,windows} from './materials.js';
import {Lights,findLamps,shoreLamps} from './lights.js';
import {HullPaint} from './paint.js';
import {Sky,skyDome} from './sky.js';
import {Ocean} from './water.js';
import {Post} from './post.js';
import {Fauna} from './fauna.js';
import {Jetty} from './jetty.js';
import {STS} from './sts.js';
import './music.js';
import {ShipName} from './name.js';
const $=i=>document.getElementById(i),SIZE=3520334,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TIERS={ // tingkat kualitas: ukuran peta langit, bayangan, refleksi, partikel, dan langkah raymarch
 hemat:{px:.8,sky:3072,skyLow:768,skySteps:36,skyParts:80,shadow:2048,msaa:0,refl:.35,foam:1024,grid:150,spray:1800,warm:60,vol:12,flora:.5,grass:.3},
 tinggi:{px:1.5,sky:6144,skyLow:1024,skySteps:56,skyParts:120,shadow:4096,msaa:4,refl:.5,foam:1536,grid:250,spray:9000,warm:120,vol:28,flora:1,grass:1}};
const S={hour:8.4,kn:14,wave:1,cloud:.5,mode:'real',water:true,run:!calm,rot:false,dims:false,q:'auto',grade:'film',fx:{shadow:1,ao:1,sss:1,refl:1,spray:1,vol:1,fog:1,fauna:1}};
const jetty=new Jetty();
// bayangan lembut PCSS: makin jauh dari benda penghalang, makin lebar tepinya
const HALFW=100,RANGE=420;
// dua kaskade bayangan: peta rapat di sekitar kapal, peta lebar untuk pulau jetty
{const k='lights_fragment_begin',c=T.ShaderChunk[k],a=c.indexOf('#pragma unroll_loop_start',c.indexOf('DirectionalLightShadow directionalLightShadow;')),e='#pragma unroll_loop_end',b=c.indexOf(e,a)+e.length;
T.ShaderChunk[k]=c.slice(0,a)+`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
	directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,directLight);
	if(directLight.visible&&receiveShadow){vec2 e=abs(vDirectionalShadowCoord[0].xy-.5);float k=smoothstep(.44,.49,max(e.x,e.y)),sh=1.;
	 if(k<1.)sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
	 if(k>0.)sh=mix(sh,getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,1.,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),k);
	 directLight.color*=sh;}
	RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
	#else
`+c.slice(a,b)+'\n#endif'+c.slice(b)}
// lampu sorot dilewati sepenuhnya saat siang, jadi tidak menambah beban
{const k='lights_fragment_begin',c=T.ShaderChunk[k],a=c.indexOf('#pragma unroll_loop_start',c.indexOf('PointLight pointLight;')),e='#pragma unroll_loop_end',b=c.indexOf(e,a)+e.length;T.ShaderChunk[k]=c.slice(0,a)+'if(pointLights[0].color.r>0.){\n\t'+c.slice(a,b)+'\n\t}'+c.slice(b)}
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(',`
float pcss(sampler2D m,vec2 sz,float soft,vec3 c){float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,sr=.006*soft,av=0.,nb=0.;const float SL=${(HALFW*2/RANGE*.55).toFixed(4)};
 for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),a=float(i)*2.39996+g;vec2 o=vec2(cos(a),sin(a))*r*sr;float z=unpackRGBAToDepth(texture2D(m,c.xy+o));if(z<c.z-length(o)*SL){av+=z;nb++;}}
 float pen=1.3/sz.x;if(nb>0.)pen=clamp((c.z-av/nb)*${(RANGE/(HALFW*2)*.05).toFixed(4)}*soft,pen,.0075);else if(soft>0.)return 1.;
 float s=0.;for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),a=float(i)*2.39996+g;vec2 o=vec2(cos(a),sin(a))*r*pen;s+=step(c.z-length(o)*SL,unpackRGBAToDepth(texture2D(m,c.xy+o)));}return s/18.;}
float getShadow(`).replace('#if defined( SHADOWMAP_TYPE_PCF )',`#if defined( SHADOWMAP_TYPE_PCF )
 if(frustumTest)return mix(1.,pcss(shadowMap,shadowMapSize,shadowRadius,shadowCoord.xyz),shadowIntensity);`);
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});
if(self.__noui)document.head.insertAdjacentHTML('beforeend','<style>header,#menu,#mb{display:none!important}</style>');const phone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<820;
const hot=self.claude?.hot;let boot=hot?.data;
const forced=self.__tier;let tierName=S.q==='auto'?(phone?'hemat':'tinggi'):S.q,Q=forced||TIERS[tierName],scale=1;
R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=false;R.setClearColor(0,0);
const AN=Math.min(8,R.capabilities.getMaxAnisotropy()),scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,1,40000),ctl=new OrbitControls(cam,R.domElement);
ctl.enableDamping=!calm;ctl.minDistance=10;ctl.maxDistance=900;ctl.autoRotateSpeed=.5;
const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-HALFW,right:HALFW,top:HALFW,bottom:-HALFW,near:10,far:10+RANGE});sun.shadow.normalBias=.05;sun.shadow.bias=-.0002;scene.add(sun,sun.target);scene.add(jetty.g);const sts=new STS(jetty),site=()=>sts.active?sts:jetty;scene.add(sts.g);
sun.shadow.autoUpdate=false;
const IK=3.2,IC=new T.Vector3(-150,0,-225),isle=new T.DirectionalLight(0xffffff,1);isle.castShadow=true;isle.shadow.autoUpdate=false;Object.assign(isle.shadow.camera,{left:-HALFW*IK,right:HALFW*IK,top:HALFW*IK,bottom:-HALFW*IK,near:10,far:10+RANGE*IK});isle.shadow.normalBias=.16;isle.shadow.bias=-.0003;scene.add(isle,isle.target);
let isleDirty=1,isleT=0;const tiny=new T.WebGLRenderTarget(4,4);
// peta bayangan pulau menempel pada jetty, jadi cukup digambar ulang saat matahari atau peralatan berubah
function isleShadow(n){if(sts.active)isle.target.position.copy(sts.mo.position).setY(0);else isle.target.position.copy(IC).add(jetty.g.position);isle.position.copy(sky.sunDir).multiplyScalar(10+RANGE*IK/2).add(isle.target.position);isle.updateMatrixWorld();isle.target.updateMatrixWorld();
  if(isleDirty&&n-isleT>260||!isle.shadow.map){isleT=n;isleDirty=0;const f=fauna.g.visible,d=dome.visible,k=sun.shadow.needsUpdate,v=jetty.g.visible;ship.visible=fauna.g.visible=dome.visible=false;sun.shadow.needsUpdate=!sun.shadow.map;isle.shadow.needsUpdate=true;R.setRenderTarget(tiny);R.render(scene,cam);ship.visible=true;fauna.g.visible=f;dome.visible=d;sun.shadow.needsUpdate=k||!sun.shadow.map}
  else isle.shadow.updateMatrices(isle)}
// saat jetty dekat, bidang bayangan dilebarkan (rasio tetap sama, jadi kelembutannya konsisten)
let wide=1;function shadowArea(k){if(k===wide)return;wide=k;const c=sun.shadow.camera;c.left=c.bottom=-HALFW*k;c.right=c.top=HALFW*k;c.far=10+RANGE*k;c.updateProjectionMatrix();sun.position.copy(sky.sunDir).multiplyScalar(10+RANGE*k/2);sun.shadow.needsUpdate=true}
const lights=new Lights();scene.add(...lights.all);
const ship=new T.Group();ship.position.set(-CX,-DRAFT,0);scene.add(ship);
const V=(x,y,z)=>new T.Vector3(x-CX,y-DRAFT,z);// x dari AP ke haluan, y dari lunas, z ke starboard
let sky,sea,post,dome,model,parts={},orig=new Map(),mats=[],tween=null,W=1,H=1,PW=0,ex=.2,sunDirty=true,pt=null;
// ---------- garis ukuran ----------
const dims=new T.Group();dims.visible=false;ship.add(dims);const dimMat=new T.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true}),labels=[];
function label(t,p,on,tag){const e=document.createElement('span');e.textContent=t;$('labels').append(e);labels.push({e,p,on,tag})}
function dim(a,b,t,ext,f=.5){const g=[...a,...b];for(const[p,q]of ext)g.push(...p,...q);const l=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(g,3)),dimMat);l.renderOrder=5;dims.add(l);label(t,V(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f),()=>dims.visible)}
dim([-8.5,-9,0],[174,-9,0],'LOA 182,50 m',[[[-8.5,-10.5,0],[-8.5,18,0]],[[174,-10.5,0],[174,23,0]]]);
dim([0,-4,0],[174,-4,0],'LBP 174,00 m',[[[0,-5.5,0],[0,6,0]]]);
dim([-14,0,0],[-14,42.8,0],'Tinggi 42,80 m',[[[-15.5,0,0],[-8,0,0]],[[-15.5,42.8,0],[15,42.8,0]]]);
dim([180,0,0],[180,11.5,0],'Sarat 11,50 m',[[[176,0,0],[182,0,0]],[[172,11.5,0],[182,11.5,0]]],.25);
dim([188,0,0],[188,18.5,0],'Dalam 18,50 m',[[[182,0,0],[190,0,0]],[[160,18.5,0],[190,18.5,0]]],.85);
dim([182,30,-16.1],[182,30,16.1],'Lebar 32,20 m',[[[182,28,-16.1],[182,32,-16.1]],[[182,28,16.1],[182,32,16.1]]]);
const NAMES={Hull_Main_DarkNavy:'Lambung atas',Hull_Lower_OxideRed:'Lambung bawah',Bulbous_Bow:'Haluan bulbous',Hull_Markings:'Marka lambung',Propeller_Rudder:'Baling-baling dan kemudi',Deck_Main:'Geladak utama',Deck_Frames:'Gading geladak',Cargo_Piping_System:'Pipa kargo',Manifold_Station:'Manifold',Deck_Catwalk:'Catwalk',Cargo_Crane:'Crane kargo',Deck_Houses:'Rumah geladak',Tank_Fittings:'Lubang dan ventilasi tangki',Superstructure_Aft:'Akomodasi',Navigation_Bridge:'Anjungan',Radar_Mast:'Tiang radar',Funnel_Pertamina:'Cerobong',Lifeboat_Davits:'Sekoci dan davit',Mooring_Equipment:'Peralatan tambat',Anchors:'Jangkar',Foremast:'Tiang depan',Railings:'Railing',Safety_Equipment:'Alat keselamatan',Fire_Monitors:'Monitor pemadam',Accommodation_Ladder:'Tangga akomodasi'};
const COMP={Engine_Room:'Ruang mesin',Pump_Room:'Ruang pompa',Cargo_Tank_6:'Tangki 6',Cargo_Tank_5:'Tangki 5',Cargo_Tank_4:'Tangki 4',Cargo_Tank_3:'Tangki 3',Cargo_Tank_2:'Tangki 2',Cargo_Tank_1:'Tangki 1',Forepeak:'Haluan'};
const UNDER=new Set(['Propeller_Rudder','Hull_Lower_OxideRed','Bulbous_Bow']);
const wire=new T.MeshBasicMaterial({color:0x35d6e6,wireframe:true,transparent:true,opacity:.34,toneMapped:false}),ghost=new T.MeshStandardMaterial({color:0x8fa6b5,transparent:true,opacity:.13,depthWrite:false,roughness:.6});
const lit=()=>S.mode==='real'||S.mode==='pt',wet=()=>S.water&&lit();
function setMode(m){if(!model||(m==='pt'&&pt))return;if(pt&&m!=='pt')leavePT();S.mode=m;document.body.classList.toggle('wire',m==='wire');document.body.classList.toggle('sky',lit());if(m==='tank')dimMat.color.set(0x0e162b);else dimMat.color.setScalar(m==='wire'?1:5);if(lit()&&S.dims&&S.water)setWater(false);
  model.traverse(o=>{if(!o.isMesh)return;const inn=o.userData.inner;o.visible=m==='tank'||!inn;o.material=inn?orig.get(o):m==='wire'?wire:m==='tank'?ghost:orig.get(o);o.castShadow=!inn});
  sunDirty=true;press();if(m==='pt')enterPT()}
function setWater(on){S.water=on;ctl.maxPolarAngle=Math.PI;if(sky){sky.eq.u.sea.value=on?1:0;sky.env();scene.environment=sky.env3}if(pt)restartPT();press()}
const VW={'3D':[[268,54,118],[100,11,0]],'Samping':[[82.75,20,430],[82.75,18,0]],'Depan':[[460,24,0],[82,21,0]],'Belakang':[[-300,30,0],[82,21,0]],'Atas':[[82.75,440,.5],[82.75,0,0]],'Langit':0};
const HALF={'Samping':[104,34],'Depan':[25,30],'Belakang':[25,30],'Atas':[104,30],'3D':[94,38]};
function go(p,t,ms=900){const a=cam.position.clone(),b=ctl.target.clone(),s=performance.now();if(calm)ms=1;tween=n=>{let k=Math.max(0,Math.min(1,(n-s)/ms));k=k*k*(3-2*k);cam.position.lerpVectors(a,p,k);ctl.target.lerpVectors(b,t,k);if(k>=1)tween=null}}
function view(n,ms){if(n==='Langit'){ // dari buritan kanan, menghadap haluan dan bulan di depannya
  const as=(W-PW)/H,L=255*Math.max(1,.95/as),s=Math.min(.27,Math.tan(.279)*as*.36),b=Math.atan2(sky.sunDir.z,sky.sunDir.x)-s,a=b+s*.55,P=new T.Vector3(-Math.cos(b)*L,36,-Math.sin(b)*L),e=Math.min(.05,Math.max(-.03,Math.asin(sky.sunDir.y)-.165));S.rot=false;ctl.maxPolarAngle=Math.PI;go(P,P.clone().add(new T.Vector3(Math.cos(a)*L,Math.tan(e)*L,Math.sin(a)*L)),ms);press();return}const[p,t]=VW[n],tt=V(...t),d=V(...p).sub(tt).normalize(),h=Math.tan(cam.fov*Math.PI/360),[w,hh]=n==='Samping'&&S.dims?[112,44]:HALF[n],as=(W-PW)/H,L=Math.max(w/(h*as),hh/h)*1.06+(n==='Depan'||n==='Belakang'?95:0);S.rot=false;go(tt.clone().addScaledVector(d,L),tt,ms);press()}
function focus(o){if(UNDER.has(o.name)&&S.water)setWater(false);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),r=Math.max(7,s.length()/2);let d=cam.position.clone().sub(ctl.target).normalize();
  if(b.max.x<-CX+35)d.set(s.x>30?.8:-.75,.42,.75);d.y=Math.max(d.y,.22);if(o.name==='Propeller_Rudder')d.set(-.8,.02,.6);if(o.name==='Navigation_Bridge'||o.name==='Superstructure_Aft')d.set(.85,.38,.6);d.normalize();S.rot=false;press();go(c.clone().addScaledVector(d,r/Math.sin(cam.fov*Math.PI/360)/Math.min(1,(W-PW)/H)*.95),c)}
// ---------- kontrol ----------
const B={};function btn(box,id,t,fn,st){const b=document.createElement('button');b.textContent=t;b.id=id;b.onclick=()=>{if(model)fn()};$(box).append(b);if(st)B[id]=[b,st]}
function press(){for(const k in B)B[k][0].setAttribute('aria-pressed',!!B[k][1]());for(const k in S.fx){const e=$('fx-'+k);if(e)e.checked=!!S.fx[k]}}
for(const[m,t]of[['real','Realistis'],['pt','Path tracing'],['wire','Wireframe'],['tank','Kompartemen']])btn('modes','m-'+m,t,()=>setMode(m),()=>S.mode===m);
for(const n in VW)btn('views','v-'+n,n,()=>{view(n);tuck()});
btn('opts','o-dim','Dimensi',()=>{S.dims=dims.visible=!S.dims;if(S.dims){if(S.water&&lit())setWater(false);view('Samping')}press()},()=>S.dims);
btn('opts','o-water','Air',()=>{if(!lit())setMode('real');setWater(!S.water)},()=>wet());
btn('opts','o-run','Gerak',()=>{S.run=!S.run;press()},()=>S.run);btn('opts','o-rot','Putar',()=>{S.rot=!S.rot;press()},()=>S.rot);
btn('go','o-dock','Sandar',()=>{dock();tuck()},()=>jetty.active);btn('go','o-sts','STS',()=>{transfer();tuck()},()=>sts.active);btn('opts','o-tag','Label',()=>{S.tag=!S.tag;press()},()=>S.tag);
const clock=h=>{const m=Math.round(h*60);return String(m/60|0).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')},pc=v=>Math.round(v*100)+'%';
const SL=[['hour','Jam',0,24,.05,h=>clock(h%24)],['kn','Laju kapal',0,16,.5,v=>v.toLocaleString('id-ID')+' knot'],['wave','Ombak',.1,2.2,.05,v=>v<.5?'tenang':v<1.3?'sedang':'tinggi'],['cloud','Awan',0,1,.02,pc]];
for(const[k,t,a,b,st,f]of SL){const l=document.createElement('label'),s=document.createElement('span'),o=document.createElement('output'),i=document.createElement('input');s.textContent=t;Object.assign(i,{type:'range',min:a,max:b,step:st,id:'s-'+k});i.value=S[k];o.textContent=f(S[k]);
  i.oninput=()=>{S[k]=+i.value;o.textContent=f(S[k]);if(k==='hour'||k==='cloud'){if(k==='hour'&&sky?.hdr){sky.hdr=null;$('hn').textContent='Pilih .hdr'}sunDirty=true;if(pt){clearTimeout(ptT);ptT=setTimeout(restartPT,400)}}else if(pt){clearTimeout(ptT);ptT=setTimeout(restartPT,400)}};l.append(s,o,i);$(k==='hour'?'time':'sliders').append(l)}
function setHour(h){const i=$('s-hour');i.value=h;i.oninput()}
for(const[t,h]of[['Pagi',7],['Siang',11],['Senja',17.6],['Malam',20.5]])btn('tod','t-'+t,t,()=>{setHour(h);if(t==='Malam'&&!site().active&&lit()){relight();view('Langit',1800)}tuck();press()},()=>Math.abs(S.hour-h)<.03);
let ptT=0;
const FX={shadow:'Bayangan lembut',ao:'Ambient occlusion',sss:'Subsurface scattering',refl:'Refleksi planar',spray:'Percikan air',vol:'Cahaya volumetrik',fog:'Kabut tipis jarak jauh',fauna:'Satwa laut'};
for(const k in FX){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.id='fx-'+k;i.checked=true;i.onchange=()=>{S.fx[k]=i.checked?1:0;if(k==='shadow')sun.shadow.radius=isle.shadow.radius=S.fx.shadow};l.append(i,FX[k]);$('fxs').append(l)}
$('qual').onchange=e=>{S.q=e.target.value;tierName=S.q==='auto'?(phone?'hemat':'tinggi'):S.q;scale=1;setTier()};
$('grade').onchange=e=>{S.grade=e.target.value};
$('hdr').onchange=async e=>{const f=e.target.files[0];if(!f||!sky)return;try{const t=new RGBELoader().parse(await f.arrayBuffer());const d=new T.DataTexture(t.data,t.width,t.height,T.RGBAFormat,t.type);d.flipY=true;d.minFilter=d.magFilter=T.LinearFilter;d.wrapS=T.RepeatWrapping;d.needsUpdate=true;sky.useHDR(d);sunDirty=true;if(pt)restartPT();$('hn').textContent=f.name}catch(x){$('hn').textContent='File .hdr tidak dapat dibaca'}e.target.value=''};
// ---------- menu ----------
function menu(on){$('menu').hidden=!on;$('mb').setAttribute('aria-expanded',on);$('mb').setAttribute('aria-label',on?'Tutup menu':'Menu');size()}
// di layar sempit menu menutup sendiri supaya adegannya terlihat
const tuck=()=>{if(innerWidth<=1000)menu(false)};
const cap=(b,t,k)=>{if(b.dataset.t===t)return;b.dataset.t=t;b.textContent=t;if(!phone){const e=document.createElement('kbd');e.textContent=k;b.append(e)}};cap($('o-dock'),'Sandar','Spasi');cap($('o-sts'),'STS','Shift');
$('mb').onclick=()=>menu($('menu').hidden);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){menu(false);$('mb').focus()}});
let paint=null,hullName=null;const rename=()=>{if(!hullName)return;const v=$('ni').value,t=hullName.set(v);sun.shadow.needsUpdate=true;$('ne').textContent=t.length<v.trim().replace(/\s+/g,' ').length?`Tertulis: ${t||'(kosong)'}. Sebagian tanda tidak bisa dicetak.`:''};
$('ni').oninput=rename;$('ni').onchange=()=>{if(pt)restartPT()};$('ni').onkeydown=e=>{if(e.key==='Enter')$('ni').blur()};
$('ti').oninput=()=>{$('title').textContent=$('ti').value};$('ti').onkeydown=e=>{if(e.key==='Enter')$('ti').blur()};
// ---------- sandar ke jetty ----------
let auto=0,hintT=0;let sayT=0;const say=t=>{$('hint').textContent=t;hintT=3;note(t);clearTimeout(sayT);sayT=setTimeout(()=>{if($('note').textContent===t)note('')},3200)};
function dock(){if(sts.active){say('Selesaikan transfer antar-kapal dulu');return}if(!jetty.ready){say('Jetty masih dimuat, coba sebentar lagi');return}if(jetty.moving)return;if(S.mode!=='real')setMode('real');if(S.dims){S.dims=dims.visible=false}if(!S.water)setWater(true);S.run=true;S.rot=false;
  if(jetty.toggle()){auto=1;if(jetty.state==='mendekat')go(new T.Vector3(-178,60,64),new T.Vector3(70,8,-22),5200);else go(new T.Vector3(-150,64,150),new T.Vector3(10,6,-30),9000);press()}}
// ---------- ship-to-ship transfer ----------
function transfer(){if(jetty.active){say(phone?'Lepas sandar dari jetty dulu':'Lepas sandar dari jetty dulu dengan Spasi');return}if(!sts.ready){say('Kapal induk masih dimuat, coba sebentar lagi');return}if(sts.active&&!sts.idle)return;const stop=sts.state==='transfer';if(S.mode!=='real')setMode('real');if(S.dims)S.dims=dims.visible=false;if(!S.water)setWater(true);S.run=true;S.rot=false;
  if(sts.toggle()){auto=1;if(sts.state==='mendekat')cut([-185,60,70],[75,8,-30],5200);else{if(stop)say('Transfer dihentikan, katup ditutup')}press()}}
const cut=(p,t,ms)=>go(new T.Vector3(...p),new T.Vector3(...t),ms),SHOT={mendekat1:[[205,92,150],[6,0,14],12000],merapat:[[186,124,196],[2,0,-14],13000],dorong:[[136,50,134],[0,3,10],11000],tambat:[[168,50,30],[58,6,-18],7000],selang:[[-34,24,-5],[2,9,-20],8000],transfer:[[176,112,186],[0,0,-6],14000],lepas0:[[176,104,182],[0,0,4],6000],lepas1:[[164,82,172],[0,0,2],9000],lepas2:[[-170,76,150],[16,4,-22],10000]},
  STAGE=['','1. Pertemuan dan pengikatan','2. Pendekatan','3. Mendorong (Push)','4. Menahan posisi','5. Siaga saat transfer','6. Menarik (Pull)'];
let seen='laut';
function shipping(dt){const st=seen;sts.tags.show=S.tag;sts.update(dt,sea);sea.s.tg.value=sts.tg;ship.position.y=-DRAFT+sts.lift;const sg=S.tag&&S.mode==='real'?STAGE[sts.stage]:'';if($('stage').textContent!==sg)$('stage').textContent=sg;if(!sts.active&&st==='laut')return false;const a=sts.state,ky=seen=sts.active?sts.key:'laut';if(ky!==st){press();isleDirty=1;if(auto&&SHOT[ky])cut(...SHOT[ky])}
  const near=sts.gap<420,mv=sts.moving||a==='tambat'||a==='selang'||sts.s>0&&sts.s<1;shadowArea(near?1.95:1);if(near&&dt>0&&(mv?(Q.shadow>2048||shown%2):shown%8===0))sun.shadow.needsUpdate=true;if(mv&&sts.gap<900)isleDirty=1;
  cap($('o-sts'),sts.idle?(a==='transfer'?'Hentikan STS':'Lepas STS'):'STS','Shift');cap($('o-dock'),'Sandar','Spasi');if(hintT>0){hintT-=dt;return true}
  const k=phone?'Ketuk Lepas STS':'Tekan Shift',m=Math.round(sts.gap/10)*10;$('hint').textContent={mendekat0:`Mendekat ke kapal induk, ${m.toLocaleString('id-ID')} m lagi`,mendekat1:sts.b<1?'Kedua tug merapat di sisi kanan kapal':'Mengikat tali tunda di sisi kanan kapal',merapat:'Tug mengendalikan arah dan laju pendekatan',dorong:`Tug mendorong lambung kanan, jarak antar-lambung ${Math.round(sts.lat+3)} m`,tambat:'Tug menahan posisi, awak memasang tali tambat',selang:sts.s<1?'Tali tunda dilepas, tug menuju posisi siaga':'Crane memasang empat selang kargo ke manifold',
   transfer:`Transfer muatan ${Math.floor(sts.q*100)}%, sarat kapal kita ${(DRAFT-sts.lift).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1})} m`,selesai:`Transfer selesai. ${k} untuk melepas tambatan`,lepas0:sts.h>0?'Katup ditutup, selang dilepas':sts.tw<1?'Tug kembali dan mengikat tali tunda':'Melepas tali tambat',lepas1:'Tug menarik kapal menjauh dari kapal induk',lepas2:'Tali tunda dilepas, berangkat dari lokasi STS'}[ky]||'';return true}
// Shift dihitung saat dilepas tanpa tombol lain, supaya kombinasi seperti Shift+Tab dan geser tetikus tidak memicu
let sh=0;addEventListener('keydown',e=>{sh=e.key==='Shift'&&!e.ctrlKey&&!e.altKey&&!e.metaKey?(e.repeat?sh:1):0});for(const t of['pointerdown','wheel','blur'])addEventListener(t,()=>{sh=0},{passive:true});addEventListener('keyup',e=>{if(e.key==='Shift'&&sh&&model&&!document.activeElement?.matches('input[type=text],input[type=url]')){sh=0;transfer()}});
ctl.addEventListener('start',()=>{auto=0;tween=null});
addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;if(a&&a!==document.body&&a.matches('button,input,select,summary,a')&&a.matches(':focus-visible')&&!a.dataset.m)return;e.preventDefault();a?.blur?.();if(model)dock()});
// klik tetikus tidak menahan fokus, supaya Spasi tetap untuk sandar
addEventListener('pointerup',()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.matches('button,summary,input[type=checkbox],input[type=range]'))a.blur()}));
function docking(dt){if(shipping(dt)){jetty.update(0,cam);return}const st=jetty.state,an=jetty.anim;jetty.update(dt,cam);if(jetty.state!==st){press();isleDirty=1}if(an&&!jetty.anim)isleDirty=1;const n=jetty.gap,a=jetty.active;
  if(a)shadowArea(n<420?1.95:1);else shadowArea(1);if(a&&n<420&&(jetty.moving||jetty.anim)&&dt>0&&(Q.shadow>2048||shown%2))sun.shadow.needsUpdate=true;
  if(auto===1&&st==='mendekat'&&jetty.d<230){auto=2;go(new T.Vector3(176,62,176),new T.Vector3(-8,6,-34),20000)}
  if(auto===2&&jetty.state==='sandar'){auto=3;go(new T.Vector3(33,25,4),new T.Vector3(-5,11.5,-21),9000)}
  if(auto===3&&jetty.state==='sandar'&&jetty.k>=1){auto=0;go(new T.Vector3(150,74,196),new T.Vector3(-22,4,-46),9000)}
  cap($('o-dock'),jetty.state==='sandar'||jetty.state==='lepas'?'Lepas sandar':'Sandar','Spasi');cap($('o-sts'),'STS','Shift');if(hintT>0){hintT-=dt;return}
  const m=Math.round(n/10)*10,h=$('hint');h.textContent=st==='mendekat'?(n>30?`Mendekat ke jetty, ${m.toLocaleString('id-ID')} m lagi`:'Merapat ke dolphin sandar'):st==='sandar'?(jetty.k<1?'Memasang tali tambat dan lengan bongkar muat':(phone?'Sudah sandar. Ketuk Lepas sandar untuk berangkat':'Sudah sandar. Tekan Spasi untuk berangkat')):st==='lepas'?'Lepas sandar':''}
// ---------- path tracing ----------
const dropEnv=p=>{p.env?.userData.bg.dispose();p.env?.dispose()};let libPT,tracer;const note=t=>{$('note').textContent=t;$('note').hidden=!t};
async function enterPT(){const my=pt={ready:false};note('Menyiapkan path tracing');await pause();try{libPT??=await import('three-gpu-pathtracer')}catch(e){note('Path tracing tidak dapat dimuat');setTimeout(()=>{note('');if(S.mode==='pt')setMode('real')},2500);return}
  if(pt!==my)return;await buildPT(my)}
async function buildPT(my){note('Menyusun geometri untuk '+Math.round(300)+' ribu segitiga');await pause();await pause();if(pt!==my)return;
  try{const s=my.scene=new T.Scene();dropEnv(my);my.env=sky.ptEnv();s.environment=my.env;s.background=my.env.userData.bg.texture;const p=my.tr=tracer??=new libPT.WebGLPathTracer(R);p.pausePathTracing=false;Object.assign(p,{renderToCanvas:false,rasterizeScene:false,dynamicLowRes:false,minSamples:1,fadeDuration:0,renderDelay:0,bounces:4,filterGlossyFactor:.6,multipleImportanceSampling:true});p.tiles.set(phone?4:3,phone?4:3);p.textureSize.set(phone?512:1024,phone?512:1024);p.renderScale=1;
    s.add(ship);if(lights.k>0)s.add(...lights.deck);if(S.water){my.sea=sea.snapshot();s.add(my.sea)}cam.updateMatrixWorld();p.setScene(s,cam);scene.add(ship,...lights.deck);my.cam=cam.matrixWorld.clone();my.ready=true;note('Mengompilasi shader path tracing')}
  catch(e){scene.add(ship,...lights.deck);console.error(e);note('Perangkat ini tidak sanggup menjalankan path tracing');setTimeout(()=>{note('');if(S.mode==='pt')setMode('real')},2800)}}
function restartPT(){if(!pt||!pt.tr)return;pt.ready=false;pt.sea?.geometry.dispose();pt.sea=null;buildPT(pt)}
function leavePT(){pt&&dropEnv(pt);pt?.sea?.geometry.dispose();pt=null;note('')}
// ---------- ukuran dan kualitas ----------
function size(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio,Q.px)*scale;PW=w>1000&&!$('menu').hidden?332:0;R.setPixelRatio(p);R.setSize(w,h,false);cam.aspect=w/h;if(PW)cam.setViewOffset(w,h,PW/2,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();W=w;H=h;const a=Math.max(2,w*p|0),b=Math.max(2,h*p|0);post?.size(a,b);sea?.size(a,b);if(pt?.tr&&pt.ready){pt.tr.setCamera(cam)}}
function setTier(){Q=forced||TIERS[tierName];sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(Q.shadow,Q.shadow);isle.shadow.map?.dispose();isle.shadow.map=null;isle.shadow.mapSize.set(Q.shadow,Q.shadow);isleDirty=1;jetty.flora.tier(Q);
  if(sky){const s=sky,h=s.hdr;sky=new Sky(R,Q);if(h)sky.useHDR(h);[s.low,...s.hi,s.shT,s.eqT].forEach(t=>t.dispose());scene.remove(dome);sea=null;post=null}
  else sky=new Sky(R,Q);sky.eq.u.sea.value=S.water?1:0;if(!sky.hdr)sky.setSun(S.hour);dome=skyDome(sky);scene.add(dome);sea=new Ocean(R,sky,pat,Q);post=new Post(R,sky,sea,Q);fauna.bind(sea);sunDirty=true;size();if(pt)restartPT()}
let pat,sunT=0;const fauna=new Fauna();scene.add(fauna.g);
function relight(){sunDirty=false;if(!sky.hdr)sky.setSun(S.hour);lights.set(sky.lamp);post.nb=sky.night*.85+sky.lamp*.15;sky.cover.value=S.cloud;const d=sky.sunDir,c=sky.sunCol,l=c.x*.3+c.y*.6+c.z*.1;sun.position.copy(d).multiplyScalar(10+RANGE*wide/2);sun.color.setRGB(c.x,c.y,c.z).multiplyScalar(1/20);sun.intensity=20;sun.shadow.radius=isle.shadow.radius=S.fx.shadow;isleDirty=1;ex=1/(.8+.13*l);R.toneMappingExposure=ex*.62;sky.full();scene.environment=sky.env3;sun.shadow.needsUpdate=true;
  if(scene.environment)for(const m of mats)m.needsUpdate=false}
// ---------- pemuatan ----------
const bar=(p,t)=>{$('lb').style.width=p*100+'%';if(t)$('lt').textContent=t};
async function load(){const r=await fetch('tanker.json');if(!r.ok)throw Error(r.status);const rd=r.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;bar(Math.min(1,n/SIZE)*.5)}
  return unpack(new Blob(ch))}
async function unpack(src){const bin=JSON.parse(await src.text()).map(atob),u=new Uint8Array(bin.reduce((a,b)=>a+b.length,0));let k=0;for(const t of bin)for(let i=0;i<t.length;i++)u[k++]=t.charCodeAt(i);
  await MeshoptDecoder.ready;const cib=self.createImageBitmap;self.createImageBitmap=undefined;const ld=new GLTFLoader();ld.setMeshoptDecoder(MeshoptDecoder);const g=await ld.parseAsync(u.buffer,'');self.createImageBitmap=cib;return g}
load().then(async g=>{model=g.scene;ship.add(model);scene.updateMatrixWorld(true);bar(.55,'Menata tekstur');await pause();const inv=ship.matrixWorld.clone().invert();let tri=0;const ms=[];
  model.traverse(o=>{let p=o;while(p){if(p.name==='Interior_Compartments')o.userData.inner=1;p=p.parent}if(o.isMesh)ms.push(o)});
  for(const o of ms){boxUV(o,inv,!!o.geometry.attributes.uv);{let p=o,t='';while(p&&p!==model){t+=p.name;p=p.parent}windows(o,t)}orig.set(o,o.material);o.receiveShadow=true;if(!o.userData.inner)tri+=o.geometry.index.count/3}
  await pause();await dress(ms,AN,p=>bar(.6+p*.3,'Membuat tekstur prosedural'));mats=[...new Set(ms.map(m=>m.material))];pat=foamTex(AN);
  hullName=new ShipName(ship,model);rename();paint=new HullPaint(model,orig);paint.done=()=>{if(pt)restartPT()};lights.add(ship,findLamps(ship));
  for(const k in NAMES){const o=model.getObjectByName(k);if(!o)continue;const d=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input'),b=document.createElement('button');d.className='row';i.type='checkbox';i.checked=true;i.id='p-'+k;i.setAttribute('aria-label','Tampilkan '+NAMES[k]);
    i.onchange=()=>{o.visible=i.checked;sun.shadow.needsUpdate=true;if(pt)restartPT()};b.textContent=NAMES[k];b.title='Dekatkan kamera';b.onclick=()=>{o.visible=i.checked=true;sun.shadow.needsUpdate=true;focus(o);tuck()};l.append(i);d.append(l,b);$('parts').append(d)}
  for(const k in COMP){const o=model.getObjectByName(k);if(o){const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3());c.z=b.max.z;if(k==='Pump_Room')c.y=b.max.y+2;if(k==='Engine_Room')c.x-=3;label(COMP[k],c,()=>S.mode==='tank')}}
  for(const n of['Propeller','Radar_Scanner_1','Radar_Scanner_2'])parts[n]=model.getObjectByName(n);
  bar(.93,'Menghitung langit dan aliran air');await pause();
  if(boot){Object.assign(S,boot,{mode:'real',fx:{...S.fx,...boot.fx}});for(const[k,,,,,f]of SL){$('s-'+k).value=S[k];$('s-'+k).previousElementSibling.textContent=f(S[k])}$('qual').value=S.q;$('grade').value=S.grade;tierName=S.q==='auto'?tierName:S.q;S.dims=false}
  hot?.snapshot?.(()=>({hour:S.hour,kn:S.kn,wave:S.wave,cloud:S.cloud,water:S.water,run:S.run,q:S.q,grade:S.grade,fx:S.fx}));
  setTimeout(()=>jetty.load('jetty.json',unpack,AN,mats.find(m=>m.name==='Mooring_Rope'),pat,Q).then(async()=>{isleDirty=1;const v=jetty.g.visible;jetty.g.visible=true;R.setRenderTarget(post.main);R.compile(scene,cam);R.setRenderTarget(null);jetty.g.visible=v;const p=jetty.g.position.clone();jetty.g.position.set(0,0,0);jetty.g.updateMatrixWorld(true);const L=findLamps(jetty.model),X=shoreLamps(jetty.model);jetty.g.position.copy(p);lights.add(jetty.g,[...L,...X],()=>1-jetty.haze)}).catch(e=>console.error('jetty',e)).then(async()=>{await sts.load('sts.json',unpack,AN,mats.find(m=>m.name==='Mooring_Rope'),pat);const F=()=>1-sts.haze;lights.add(sts.mo,findLamps(sts.mo),F);for(const t of sts.tug)lights.add(t.g,findLamps(t.g),F);for(const q of sts.tags)label(q.t,q.p,()=>S.tag&&sts.active&&S.mode==='real'&&q.on(),1);isleDirty=1;sts.g.visible=true;R.setRenderTarget(post.main);R.compile(scene,cam);R.setRenderTarget(null);sts.g.visible=false}).catch(e=>console.error('sts',e)),phone?2500:1200);
  setTier();setMode('real');view('3D',1);tween&&tween(1e15);R.setAnimationLoop(frame);self.__v={S,view,setMode,setWater,focus,model,cam,ctl,get sky(){return sky},get sea(){return sea},get pt(){return pt},fauna,jetty,sts,transfer,dock,frame,R,relight:()=>{sunDirty=true}}
}).catch(e=>{console.error(e);$('lt').textContent='Model tidak dapat dimuat ('+e.message+'). Muat ulang halaman untuk mencoba lagi.'});
// ---------- gambar tiap frame ----------
let last=0,acc=0,cnt=0,shown=0;const q=new T.Vector3();
function pace(ms){if(forced||document.hidden||ms>400)return;acc+=ms;if(++cnt<45)return;const a=acc/cnt;acc=cnt=0;if(shown<120)return;
  if(a>30&&scale>.5){scale=Math.max(.5,scale*.84);size()}else if(a>45&&scale<=.5&&S.q==='auto'&&tierName==='tinggi'){tierName='hemat';scale=1;setTier()}else if(a<12.5&&scale<1){scale=Math.min(1,scale*1.12);size()}}
function frame(n){const ms=n-last;last=n;const dt=Math.min(.05,Math.max(0,ms/1000)),go_=S.run?dt:0;shown++;if(S.mode==='real')pace(ms);R.info.reset();
  if(sunDirty&&n-sunT>90){sunT=n;relight()}if(tween)tween(n);ctl.autoRotate=S.rot;ctl.update(dt);if(wet()&&cam.position.y<2.2){cam.position.y=2.2;cam.lookAt(ctl.target)}cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  if(S.run&&S.mode!=='pt'){const B_=site(),k=S.water?(B_.active?Math.min(S.kn,B_.v/.5144+(B_.moving?1:0)):S.kn)/14:1;parts.Propeller&&(parts.Propeller.rotation.x+=dt*4.2*k);parts.Radar_Scanner_1&&(parts.Radar_Scanner_1.rotation.y+=dt*2.4);parts.Radar_Scanner_2&&(parts.Radar_Scanner_2.rotation.y-=dt*1.7)}
  sssOn.value=S.fx.sss;const s=sea.s;s.sssOn.value=S.fx.sss;
  if(S.mode==='pt'&&pt?.ready)tracePT();else if(lit())beauty(go_);else{dome.visible=fauna.g.visible=jetty.g.visible=sts.g.visible=false;R.setRenderTarget(null);R.setClearColor(0,0);R.clear();scene.environmentIntensity=1;R.render(scene,cam)}
  if(shown===2){$('load')?.remove();self.__ready=1}
  const box=[];for(const l of labels){const on=l.on();let v=on;if(on){q.copy(l.p).project(cam);v=q.z<1&&Math.abs(q.x)<1.05&&Math.abs(q.y)<1.05;if(v&&l.tag){l.w??=l.e.textContent.length*7.4+18;const x=(q.x+1)/2*W,y=(1-q.y)/2*H;if(box.some(b=>Math.abs(b[0]-x)<(b[2]+l.w)/2+4&&Math.abs(b[1]-y)<27))v=false;else box.push([x,y,l.w])}}l.e.style.display=v?'':'none';if(v)l.e.style.transform=`translate(${(q.x+1)/2*W}px,${(1-q.y)/2*H}px) translate(-50%,-50%)`}}
function beauty(dt){const w=S.water,s=sea.s;docking(dt);if(lights.k>0){const a=sts.active,k=1-site().haze,p=a?sts.mo.position:jetty.g.position;lights.place(a?q.copy(p).add(new T.Vector3(-45,24,0)):q.copy(p).add(new T.Vector3(-6,20,-33)),a?p.clone().add(new T.Vector3(25,24,0)):p.clone().add(new T.Vector3(-60,17,-60)),site().active?900*k:0,site().active?900*k:0)}isleShadow(performance.now());post.grade(S.grade,S.run?performance.now()/1e3%60:0);const B_=site(),kn=B_.active?Math.min(S.kn,B_.v/.5144):S.kn,amp=S.wave*(B_.active?1-.55*Math.max(0,Math.min(1,(600-B_.gap)/520)):1),J=B_.g;if(S.mode==='pt')J.visible=false;fauna.berth=B_.active&&B_.gap<900;sea.w.hz.value=post.co.u.hz.value=post.vo.u.hz.value=B_.haze;post.co.u.fogA.value=w?S.fx.fog:0;sky.step(dt,w?sea.x:0);fauna.on=!!S.fx.fauna&&S.mode!=='pt';fauna.update(dt,cam,kn,w,true);sea.w.fogA.value=S.fx.fog;if(w)sea.step(dt,kn,amp);
  if(sun.shadow.map){s.shMap.value=sun.shadow.map.texture;s.shMat.value=sun.shadow.matrix;post.vo.u.shMat.value=sun.shadow.matrix;s.shOn.value=1}if(isle.shadow.map){s.shMap1.value=isle.shadow.map.texture;s.shMat1.value=isle.shadow.matrix}
  s.nf.value.set(cam.near,cam.far);s.depT.value=post.dep.value;dome.visible=false;if(w&&S.fx.refl){jetty.jR.value=jetty.jA.value=1-B_.haze;const v=J.visible;if(B_.haze>.98)J.visible=false;const gr=jetty.flora.gr;if(gr)gr.visible=false;sea.reflect(scene,cam);lights.render(R,sea.vcam,sea.refRT,sea.refRT.height);J.visible=v;if(gr)gr.visible=true}jetty.jR.value=1;jetty.jA.value=0;
  dome.visible=true;dome.material.uniforms.iv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
  R.setRenderTarget(post.main);R.setClearColor(0,1);R.clear();R.render(scene,cam);dome.visible=false;post.camera(cam);post.occlusion(S.fx.ao);
  if(w){const u=sea.w;u.colT.value=post.main.texture;u.refT.value=sea.refRT.texture;u.refOn.value=S.fx.refl;u.iv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);sea.spray.visible=!!S.fx.spray&&kn>1;const a=R.autoClear;R.autoClear=false;R.setRenderTarget(post.comp);R.render(sea.scene,cam);R.autoClear=a}
  lights.render(R,cam,post.comp,post.h,post);if(S.fx.vol)post.volume(w);post.finish(post.comp.texture,S.fx.vol,ex)}
function tracePT(){const p=pt.tr;if(!pt.cam.equals(cam.matrixWorld)){pt.cam.copy(cam.matrixWorld);p.setCamera(cam)}p.renderSample();const k=Math.floor(p.samples);if(k>=1){if(pt.k!==k){pt.k=k;note(k<600?`${k} sampel per piksel`:'Selesai, 600 sampel per piksel');p.pausePathTracing=k>=600}post.finish(S.water&&S.fx.fog?post.farSea(p.target.texture,cam):p.target.texture,0,ex)}else beauty(0)}
addEventListener('resize',size);for(const i of['fxp','parts'])$(i).addEventListener('toggle',()=>{if($(i).open)$(i==='fxp'?'parts':'fxp').open=false});
press();
