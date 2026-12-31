// Musik lewat pemutar resmi YouTube di kanan bawah. Pemutar selalu terlihat; menutupnya menghentikan lagu.
// Playlist bawaan. Pengunjung bisa menggantinya di menu; kolom kosong kembali ke bawaan.
const LAGU='https://www.youtube.com/playlist?list=PLQxV4n-u5JAc';
const $=i=>document.getElementById(i),box=$('music'),slot=$('mv'),inp=$('ml'),err=$('me'),go=$('mp');
export function parse(s){s=s.trim();if(/^[\w-]{11}$/.test(s))return{id:s};let u;try{u=new URL(/^https?:/i.test(s)?s:'https://'+s)}catch{return null}
  const h=u.hostname.replace(/^(www|m|music)\./,''),p=u.pathname.split('/').filter(Boolean);let id='';if(h==='youtu.be')id=p[0];else if(h==='youtube.com'||h==='youtube-nocookie.com')id=u.searchParams.get('v')||(['shorts','embed','live','v'].includes(p[0])?p[1]:'');else return null;
  const list=u.searchParams.get('list'),okL=/^[\w-]{10,64}$/.test(list||'')&&!/^RD/.test(list),t=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(u.searchParams.get('t')||u.searchParams.get('start')||'');
  if(!/^[\w-]{11}$/.test(id||''))id='';if(!id&&!okL)return null;return{id,list:okL?list:'',t:t?(+t[1]||0)*3600+(+t[2]||0)*60+(+t[3]||0):0}}
const say=t=>{err.textContent=t;inp.setAttribute('aria-invalid',!!t);if(t)err.scrollIntoView({block:'nearest'})};
export function stop(){slot.textContent='';box.hidden=true;document.body.classList.remove('music');go.textContent='Putar'}
export function play(){if(!inp.value.trim())inp.value=LAGU;const v=parse(inp.value);if(!v){say('Tautan ini bukan video atau playlist YouTube.');inp.focus();return}say('');
  const q=new URLSearchParams({autoplay:1,playsinline:1,rel:0,loop:1,cc_load_policy:1,cc_lang_pref:'id',hl:'id'});if(v.list)q.set('list',v.list);else q.set('playlist',v.id);if(v.t)q.set('start',v.t);
  const f=document.createElement('iframe');f.title='Pemutar musik YouTube';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.referrerPolicy='strict-origin-when-cross-origin';f.src=`https://www.youtube-nocookie.com/embed/${v.id||'videoseries'}?${q}`;slot.replaceChildren(f);box.hidden=false;document.body.classList.add('music');go.textContent='Ganti'}
document.addEventListener('securitypolicyviolation',e=>{if(/youtube/.test(e.blockedURI)){stop();say('YouTube diblokir di halaman ini. Buka lewat situs GitHub untuk memutar musik.')}});
inp.value=LAGU;go.onclick=play;$('mx').onclick=()=>{stop();document.activeElement?.blur()};inp.addEventListener('input',()=>say(''));inp.addEventListener('focus',()=>inp.select());inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();play()}});
