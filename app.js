{
const F=window.FICHES,$=i=>document.getElementById(i),app=$('app'),H=36e5,K='par-coeur-v1';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
let P={b:{},days:{},neuf:{},deb:day(),oral:window.ORAL||plus(33),se:{}};
try{P={...P,...JSON.parse(localStorage.getItem(K)||'{}')}}catch(e){}
const ALL=F.flatMap((f,i)=>f.b.map((b,j)=>({id:i+'-'+j,i,j,...b})));
const B=id=>ALL.find(b=>b.id===id),lv=id=>P.b[id]?.l||0;
const plain=t=>t.replace(/\*\*/g,''),rich=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const sents=t=>plain(t).split(/(?<=[.?!])\s+(?=[A-ZÀ-Ý«])/);
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const due=()=>ALL.filter(b=>lv(b.id)&&P.b[b.id].d<=Date.now()).sort((a,b)=>P.b[a.id].d-P.b[b.id].d);
const jours=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
// Tous les textes, y compris ceux à venir, sont vus une semaine avant l'oral. La dernière semaine sert à réviser.
const N=Math.max(F.length,window.PREVU||0),pas=()=>Math.max(1,(jours(P.deb,P.oral)-7)/N);
const fin_=i=>{const d=new Date(P.deb+'T12:00');d.setDate(d.getDate()+Math.round(pas()*(i+1))-1);return day(d)};
const joli=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const actuel=()=>{const b=ALL.find(b=>!lv(b.id));return b?b.i:-1};
const quota=()=>{const vu=P.neuf[day()]||0,i=actuel();if(i<0||jours(P.deb,day())<Math.round(pas()*i))return{vu,but:vu};
 const reste=F[i].b.filter((_,j)=>!lv(i+'-'+j)).length;return{vu,but:Math.min(5,Math.ceil((reste+vu)/Math.max(1,jours(day(),fin_(i))+1)))}};
const streak=()=>{let n=0,k=P.days[day()]?0:-1;while(P.days[plus(k)]){n++;k--}return n};
function save(){try{localStorage.setItem(K,JSON.stringify(P))}catch(e){}
 // Résumé lu par le service worker pour écrire une notification utile.
 const q=quota();if('caches'in window)try{caches.open('etat').then(c=>c.put('etat',new Response(JSON.stringify({dus:Object.values(P.b).map(x=>x.d),neufs:Math.max(0,q.but-q.vu),se:P.se[day()]||0,jour:day(),serie:streak()})))).catch(()=>{})}catch(e){}}

/* ---------- installation ---------- */
let inst=null;
const posee=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;poser()});
addEventListener('appinstalled',()=>{inst=null;const z=$('inst');if(z)z.innerHTML='<p><b>Appli installée.</b> Ouvre-la maintenant depuis son icône.</p>'});
function poser(){const z=$('inst');if(!z)return;z.innerHTML=posee()||window.self!==window.top?'':`<button class="go" id="ib">Installer l’appli</button><p class="soft" id="ia" hidden></p>`;
 if($('ib'))$('ib').onclick=async()=>{if(inst){const e=inst;inst=null;e.prompt();await e.userChoice;return}
  $('ia').hidden=false;$('ia').textContent=ios?'Sur iPhone : touche le bouton Partager de Safari, puis « Sur l’écran d’accueil ».':'Ouvre cette page dans Chrome, puis touche les trois points et « Ajouter à l’écran d’accueil ». Si l’appli est déjà installée, ouvre-la depuis son icône.'}}

/* ---------- voix ---------- */
let tok=0;
const hush=()=>{tok++;try{speechSynthesis.cancel()}catch(e){}};
function say(t,done){hush();au.pause();if(!('speechSynthesis'in window))return done&&done();const me=tok,q=sents(t),v=speechSynthesis.getVoices().find(v=>/^fr/i.test(v.lang));
 const nx=()=>{if(me!==tok)return;const s=q.shift();if(!s)return done&&done();const u=new SpeechSynthesisUtterance(s);u.lang='fr-FR';u.rate=.95;if(v)u.voice=v;u.onend=nx;u.onerror=()=>{if(me===tok&&done)done()};speechSynthesis.speak(u)};nx()}

/* ---------- écoute du soir ---------- */
// Un seul lecteur pour toute l'appli : il continue écran éteint et d'une page à l'autre.
// Deux listes : les podcasts pour comprendre (k=0), puis les fiches lues pour mémoriser (k=1).
const A=[...(window.PODCASTS||[]).map((u,i)=>({u,i,k:0})),...(window.AUDIO||[]).map((u,i)=>({u,i,k:1}))],au=new Audio();au.preload='none';
// Vitesse gardée d'une piste et d'un jour à l'autre, sans changer la hauteur de la voix.
const VT=[.75,.85,1,1.15,1.3,1.5];au.preservesPitch=true;const vite=n=>{const x=VT[Math.min(VT.length-1,Math.max(0,VT.indexOf(P.vit||1)+n))];P.vit=x;save();au.defaultPlaybackRate=au.playbackRate=x;maj()};
let piste=-1,suite=false;
const mmss=x=>{x=Math.max(0,x|0);return(x/60|0)+':'+String(x%60).padStart(2,'0')};
function jouer(i){if(!A[i])return;hush();if(i!==piste){piste=i;au.src=A[i].u}au.defaultPlaybackRate=au.playbackRate=P.vit||1;au.play().catch(()=>{const e=$('ae');if(e)e.textContent='Lecture impossible. Vérifie le réseau, puis réessaie.'});
 if('mediaSession'in navigator){const m=navigator.mediaSession,u=n=>new URL('icon-'+n+'.png',location.href).href;m.metadata=new MediaMetadata({title:`${A[i].k?'Fiche':'Podcast'} ${A[i].i+1} : ${F[A[i].i].n}`,artist:F[A[i].i].a,album:'Par cœur',artwork:[192,512].map(n=>({src:u(n),sizes:n+'x'+n,type:'image/png'}))});
  const h={play:()=>au.play(),pause:()=>au.pause(),seekbackward:()=>saut(-15),seekforward:()=>saut(15),previoustrack:()=>choisir(voisin(-1)),nexttrack:()=>choisir(voisin(1)),seekto:e=>{au.currentTime=e.seekTime}};for(const k in h)try{m.setActionHandler(k,h[k])}catch(e){}}}
// Avant la première on va à la dernière, après la dernière on revient à la première.
let tour=0;const voisin=n=>{const l=A.map((_,i)=>i).filter(i=>A[i].k===A[Math.max(0,piste)].k),x=l.indexOf(Math.max(0,piste));return l[(x+n+l.length)%l.length]},choisir=i=>{tour=0;jouer(i)};
const saut=n=>{au.currentTime=Math.min(au.duration||0,Math.max(0,au.currentTime+n))};
function maj(){if('mediaSession'in navigator){navigator.mediaSession.playbackState=au.paused?'paused':'playing';if(au.duration)try{navigator.mediaSession.setPositionState({duration:au.duration,position:Math.min(au.currentTime,au.duration),playbackRate:au.playbackRate||1})}catch(e){}}
 if(!$('pist'))return;app.querySelectorAll('[data-i]').forEach(x=>x.classList.toggle('good',+x.dataset.i===piste));$('lec').hidden=piste<0;if(piste<0)return;$('pp').textContent=au.paused?'Lire':'Pause';const vv=P.vit||1;$('vt').textContent='×\u00a0'+String(vv).replace('.',',');$('vm').disabled=vv===VT[0];$('vp').disabled=vv===VT[VT.length-1];$('tps').textContent=mmss(au.currentTime)+(au.duration?' / '+mmss(au.duration):'');if(document.activeElement!==$('pos'))$('pos').value=au.duration?au.currentTime/au.duration*1000:0}
for(const e of['play','pause','timeupdate','loadedmetadata'])au.addEventListener(e,maj);
au.addEventListener('ended',()=>{P.days[day()]=(P.days[day()]||0)+1;save();if(suite&&++tour<A.filter(x=>x.k===A[piste].k).length)jouer(voisin(1));else{tour=0;maj()}});
async function garder(){if(!('caches'in window)||window.self!==window.top)return;const e=()=>$('ah');try{const c=await caches.open('audio');for(const k of await c.keys())if(!A.some(x=>new URL(x.u,location.href).href===k.url))await c.delete(k);
 for(const [n,{u}] of A.entries())if(!await c.match(u)){if(e())e().textContent=`Téléchargement pour écouter sans réseau : ${n+1}/${A.length}…`;const x=await fetch(u);if(!x.ok)throw 0;await c.put(u,x)}if(e())e().textContent='Audios enregistrés : ils marchent sans réseau.'}catch(x){if(e())e().textContent='Audios pas encore enregistrés : il faut du réseau pour l’instant.'}}
function soir(){const vus=F.map((_,i)=>i).filter(i=>F[i].b.some((_,j)=>lv(i+'-'+j))),con=vus.length?vus[vus.length-1]:0;
 app.innerHTML=`<main>${bar()}<h1>Écouter</h1><p class="soft" style="margin-top:8px">Lance un texte, verrouille le téléphone et écoute, dans le lit ou en marchant. Les touches des écouteurs marchent aussi. La lecture continue écran éteint et s’arrête toute seule à la fin.</p>
 <div id="pist">${[['Comprendre','Un podcast à deux voix, 5 min. À écouter avant d’apprendre le texte.'],['Mémoriser','Ta fiche lue lentement, comme à l’oral.']].map(([t,d],k)=>A.some(x=>x.k===k)?`<div class="gap"></div><h2>${t}</h2><p class="soft">${d}</p><div class="pz">${A.map((x,i)=>x.k===k?`<button data-i="${i}"><b>${x.i+1}. ${esc(F[x.i].n)}</b><br><span class="soft">${esc(F[x.i].a)}${x.i===con?', conseillé en ce moment':''}</span></button>`:'').join('')}</div>`:'').join('')}</div>
 <section id="lec" hidden><input type="range" id="pos" min="0" max="1000" value="0" aria-label="Position"><p id="tps" style="text-align:center"></p><div class="row"><button class="alt" id="pv">Précédent</button><button class="alt" id="sv">Suivant</button></div><div class="row"><button class="alt" id="m15">− 15 s</button><button class="go" id="pp">Lire</button><button class="alt" id="p15">+ 15 s</button></div><div class="row vit"><button class="alt" id="vm">Ralentir</button><p id="vt" role="status" aria-label="Vitesse"></p><button class="alt" id="vp">Accélérer</button></div></section>
 <button class="alt" id="su" style="margin-top:16px"></button><p class="soft" id="ae"></p><p class="soft" id="ah" style="margin-top:12px"></p><div class="gap"></div></main>`;
 back('');const t=()=>{$('su').textContent=suite?'À la fin : texte suivant, un tour complet':'À la fin : arrêt'};t();$('su').onclick=()=>{suite=!suite;t()};
 $('pist').onclick=e=>{const x=e.target.closest('button');if(!x)return;const i=+x.dataset.i;i===piste&&!au.paused?au.pause():i===piste?jouer(i):choisir(i)};$('pp').onclick=()=>au.paused?jouer(piste):au.pause();$('pv').onclick=()=>choisir(voisin(-1));$('sv').onclick=()=>choisir(voisin(1));$('m15').onclick=()=>saut(-15);$('p15').onclick=()=>saut(15);$('vm').onclick=()=>vite(-1);$('vp').onclick=()=>vite(1);$('pos').oninput=e=>{if(au.duration)au.currentTime=e.target.value/1000*au.duration};$('pos').onchange=e=>e.target.blur();maj();garder()}

/* ---------- navigation ---------- */
let S=null,stop=null;
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
function route(){hush();if(stop){stop();stop=null}scrollTo(0,0);const h=location.hash.slice(1);
 if(h==='seance'&&S)return card();if(h==='reglages')return settings();if(h==='soir'&&A.length)return soir();
 let m=h.match(/^fiche-(\d)$/);if(m&&F[m[1]-1])return fiche(m[1]-1);
 m=h.match(/^bloc-(\d+-\d+)$/);if(m&&B(m[1]))return bloc(m[1]);
 m=h.match(/^oral-(\d)$/);if(m&&F[m[1]-1])return oral(m[1]-1);
 home()}
addEventListener('hashchange',route);
const bar=(back,pc)=>`<div class="bar"><button id="back" aria-label="Fermer">×</button>${pc==null?'':`<div><i style="width:${pc}%"></i></div>`}</div>`;
const back=h=>$('back').onclick=()=>go(h);

function home(){const q=quota(),r=due().length,su=ALL.filter(b=>lv(b.id)>=3).length,t=Math.max(0,q.but-q.vu),ac=actuel(),ns=P.se[day()]||0;
 app.innerHTML=`<div class="top"><div class="in"><h1>Par cœur</h1>
 <div class="stat"><p><b>${su}/${ALL.length}</b>blocs sus</p><p><b>${Math.max(0,jours(day(),P.oral))} j</b>avant l’oral</p><p><b>${streak()}</b>jour${streak()>1?'s':''} d’affilée</p></div>
 <button class="go" id="go">${ns<2?`Séance ${ns+1} sur 2`:'Séance bonus'}</button>
 <p style="margin-top:12px">${ns>1?'Tes deux séances du jour sont faites. ':'Environ 12 min. '}${r||t?`Il reste ${t} nouveau${t>1?'x':''} bloc${t>1?'s':''} et ${r} à réviser.`:'Rien d’urgent, juste de l’entraînement.'}</p></div></div>
 <main><div id="inst"></div>${F.map((f,i)=>`<button class="f" data-f="${i+1}"><span><b>${i+1}. ${esc(f.n)}</b><span class="soft">${i===ac?'à voir avant le '+joli(fin_(i)):esc(f.a)}</span></span><div class="cells">${f.b.map((_,j)=>`<i class="v${lv(i+'-'+j)}"></i>`).join('')}</div></button>`).join('')}
${N>F.length?`<p class="soft" style="padding-top:14px">${N-F.length} texte${N-F.length>1?'s':''} à venir, déjà prévu${N-F.length>1?'s':''} dans le programme.</p>`:''}
 <div class="key"><span><i></i>pas vu</span><span><i class="v1"></i>vu</span><span><i class="v2"></i>en mémoire</span><span><i class="v3"></i>su</span><span><i class="v4"></i>solide</span></div>
 ${A.length?'<button class="alt" id="so" style="margin-bottom:10px">Podcasts et écoute du soir</button>':''}<button class="alt" id="gr" style="margin-bottom:10px">Séance exceptionnelle de 30 min</button><button class="alt" id="set">Rappels et date de l’oral</button><div class="gap"></div></main>`;
 poser();if($('so'))$('so').onclick=()=>go('soir');$('go').onclick=()=>start(12);$('gr').onclick=()=>start(30);$('set').onclick=()=>go('reglages');app.querySelectorAll('.f').forEach(e=>e.onclick=()=>go('fiche-'+e.dataset.f))}

function fiche(i){const f=F[i];let s='';
 app.innerHTML=`<main>${bar()}<h1>${esc(f.n)}</h1><p class="soft">${esc(f.a)}, ${esc(f.o)}</p>
 <div class="row"><button class="alt" id="ec">Écouter en entier</button><button class="alt" id="or">Oral chronométré</button></div>
 ${f.b.map((b,j)=>{const h=b.s!==s?`<div class="gap"></div><h2>${esc(b.s)}</h2>`:'';s=b.s;return h+`<button class="bk" data-b="${i}-${j}"><i class="v${lv(i+'-'+j)}"></i><span>${esc(b.h)}<br><span class="soft">${esc(plain(b.t).slice(0,46))}…</span></span></button>`}).join('')}<div class="gap"></div></main>`;
 back('');let on=false;$('ec').onclick=()=>{on=!on;if(on){$('ec').textContent='Arrêter';say(f.b.map(b=>b.t).join(' '),()=>{on=false;if($('ec'))$('ec').textContent='Écouter en entier'})}else{hush();$('ec').textContent='Écouter en entier'}};
 $('or').onclick=()=>go('oral-'+(i+1));app.querySelectorAll('.bk').forEach(e=>e.onclick=()=>go('bloc-'+e.dataset.b))}

function bloc(id){const b=B(id),n=['Pas encore vu','Vu','En mémoire','Su','Solide'][lv(id)];
 app.innerHTML=`<main>${bar()}<h2>${esc(b.h)}</h2><p class="soft">${n}</p><p class="txt">${rich(b.t)}</p><button class="alt" id="ec">Écouter</button>
 <div class="gap"></div><h2>S’entraîner</h2><div class="pz">${[['puzzle','Remettre les phrases dans l’ordre'],['trous','Remplir les trous'],['init','Retrouver avec les initiales'],['reciter','Réciter']].filter(x=>x[0]!=='puzzle'||sents(b.t).length>2).map(x=>`<button data-k="${x[0]}">${x[1]}</button>`).join('')}</div></main>`;
 back('fiche-'+(b.i+1));$('ec').onclick=()=>say(b.t);
 app.querySelectorAll('[data-k]').forEach(e=>e.onclick=()=>{S={q:[{k:e.dataset.k,id,fin:e.dataset.k==='reciter'||e.dataset.k==='init'&&lv(id)<2}],n:0,ok:0,tot:0,ret:'bloc-'+id};S.len=1;go('seance')})}

/* ---------- séance ---------- */
function start(mn){au.pause();const gros=mn>12,ns=P.se[day()]||0,q=quota(),c=[],x=Math.max(0,q.but-q.vu),d=due().slice(0,gros?12:x?5:11);
 // Environ 1 min par révision et 2 min 30 par nouveau bloc.
 const place=Math.floor((mn-d.length*.8-.5)/2.7),neufs=ALL.filter(b=>!lv(b.id)).slice(0,Math.max(0,Math.min(gros?7:ns<1?Math.ceil(x/2):x,place)));
 const rev=d.map(b=>({k:lv(b.id)<2?'init':'reciter',id:b.id,fin:1}));
 for(const b of neufs){c.push({k:'lire',id:b.id});if(sents(b.t).length>2)c.push({k:'puzzle',id:b.id});c.push({k:'trous',id:b.id});if(rev.length)c.push(rev.shift())}
 c.push(...rev,...neufs.map(b=>({k:'init',id:b.id,fin:1})));
 let vus=[...new Set([...neufs,...d].map(b=>b.i))];if(!vus.length){{const su=ALL.filter(b=>lv(b.id)),tout=su.length?su:ALL;vus=[...new Set(tout.map(b=>b.i))];c.push(...shuf(tout).slice(0,gros?12:5).map(b=>({k:'reciter',id:b.id,fin:0})))}}
 const qs=shuf(vus.flatMap(i=>F[i].q.map((_,x)=>({k:'quiz',i,x})))).slice(0,gros?6:3);
 const su=shuf([...neufs,...d].filter(b=>F[b.i].b[b.j+1])).slice(0,gros?3:1).map(b=>({k:'suite',id:b.id}));
 c.push(...qs,...su);S={q:c,n:0,len:c.length,ok:0,tot:0,ret:'',jour:!gros};go('seance')}
function next(res){// res : 1 réussi, .5 presque, 0 raté, null sans note
 const c=S.q[S.n];hush();if(stop){stop();stop=null}
 if(res!=null){S.tot++;S.ok+=res}
 if(c.fin&&res!=null){const o=P.b[c.id]||{l:0},nw=!o.l;let l=o.l;
  if(res===1&&!c.re)l=Math.min(4,l+1);else if(res===0)l=Math.max(1,l-1);else l=Math.max(1,l);
  let d=Date.now()+(res===1&&!c.re?[0,20,68,144,288][l]:res===0?.2:20)*H;
  // Rien ne doit tomber après l'oral : ces révisions sont étalées sur les cinq derniers jours.
  const o0=new Date(P.oral+'T06:00').getTime();if(d>o0-24*H&&Date.now()<o0-48*H)d=Math.max(Date.now()+20*H,o0-(1+Math.random()*4|0)*24*H);
  P.b[c.id]={l,d};
  if(nw)P.neuf[day()]=(P.neuf[day()]||0)+1;
  if(res===0&&!c.re){S.q.push({...c,re:1});S.len++}}
 P.days[day()]=(P.days[day()]||0)+1;save();S.n++;card()}
function card(){scrollTo(0,0);const c=S.q[S.n];if(!c)return end();
 const b=c.id&&B(c.id),head=(t,s)=>bar(1,S.n/S.len*100)+`<h2>${t}</h2><p class="soft">${s||(b?`Fiche ${b.i+1}, ${esc(b.h)}`:'')}</p>`;
 app.innerHTML='<main id="m"></main>';const m=$('m');G[c.k](m,c,b,head);back(S.ret)}
function end(){if(S.jour){S.jour=false;P.se[day()]=(P.se[day()]||0)+1;save()}const ns=P.se[day()]||0;const p=S.tot?Math.round(S.ok/S.tot*100):100,r=due().length,q=quota(),t=Math.max(0,q.but-q.vu);
 app.innerHTML=`<main><div class="gap"></div><p class="big">${p} %</p><h2 style="text-align:center">${p>=80?'Très bonne séance':p>=50?'Ça rentre':'C’est en ratant qu’on retient'}</h2>
 <p class="soft" style="text-align:center;margin:10px 0 24px">${ns===1?'Première séance faite. Garde la deuxième pour plus tard : espacer aide à retenir.':ns>1?'Les deux séances du jour sont faites. À demain.':'Entraînement terminé.'}</p>
 <button class="go" id="ok">Terminer</button></main>`;const h=S.ret;S=null;$('ok').onclick=()=>go(h)}

const G={
lire(m,c,b,head){m.innerHTML=head('Lis à voix haute, deux fois')+`<p class="txt">${rich(b.t)}</p><button class="alt" id="ec">Écouter</button><div class="gap"></div><button class="go" id="n">C’est lu</button><div class="gap"></div>`;$('ec').onclick=()=>say(b.t);$('n').onclick=()=>next(null)},
puzzle(m,c,b,head){const s=sents(b.t);let k=0,er=0;const mix=shuf(s.map((t,i)=>i));if(mix.every((x,i)=>x===i))mix.reverse();
 m.innerHTML=head('Remets les phrases dans l’ordre')+`<div class="pz" id="d"></div><div class="pz" id="z">${mix.map(i=>`<button data-i="${i}">${esc(s[i])}</button>`).join('')}</div>`;
 $('z').onclick=e=>{const x=e.target.closest('button');if(!x)return;if(s[x.dataset.i]===s[k]){const p=document.createElement('p');p.textContent=s[k];$('d').append(p);x.remove();if(++k===s.length)fin(m,er===0?1:er<3?.5:0)}else{er++;shake(x)}}},
trous(m,c,b,head){const w=toks(b.t),cand=w.map((x,i)=>({i,s:(x.b?3:0)+(x.q?2:0)+Math.min(4,norm(x.w).length/3)+Math.random()*2,ok:norm(x.w).length>4})).filter(x=>x.ok).sort((a,z)=>z.s-a.s);
 const pick=[];for(const x of cand){if(pick.length>=Math.min(8,Math.max(3,w.length/9|0)))break;if(!pick.some(y=>Math.abs(y-x.i)<3))pick.push(x.i)}pick.sort((a,z)=>a-z);let k=0,er=0;
 m.innerHTML=head('Remplis les trous')+`<p class="txt">${w.map((x,i)=>{const p=pick.indexOf(i);return p<0?esc(x.w):esc(x.a)+`<span class="hole" id="h${p}">${esc(x.c)}</span>`+esc(x.z)}).join(' ')}</p><div class="chips" id="z">${shuf(pick).map(i=>`<button>${esc(w[i].c)}</button>`).join('')}</div>`;
 const on=()=>$('h'+k)?.classList.add('on');on();
 $('z').onclick=e=>{const x=e.target.closest('button');if(!x)return;if(x.textContent===w[pick[k]].c){$('h'+k).className='hole ok';x.classList.add('gone');if(++k===pick.length)fin(m,er===0?1:er<3?.5:0);else on()}else{er++;shake(x)}}},
init(m,c,b,head){const w=toks(b.t);let r=0;
 m.innerHTML=head('Récite avec les initiales')+`<p class="soft" style="margin-top:6px">Dis le texte à voix haute. Touche un mot si tu bloques.</p><p class="txt" id="z">${w.map((x,i)=>`<span class="w" data-i="${i}">${esc(ini(x))}</span>`).join(' ')}</p><button class="go" id="n">J’ai fini</button><div class="gap"></div>`;
 $('z').onclick=e=>{const x=e.target.closest('.w');if(!x||x.classList.contains('r'))return;r++;x.classList.add('r');x.textContent=w[x.dataset.i].w};
 $('n').onclick=()=>{const p=r/w.length;verdict(m,b,`Tu as révélé ${r} mot${r>1?'s':''} sur ${w.length}.`,p<=.12?1:p<=.3?.5:0)}},
reciter(m,c,b,head){const cles=[...b.t.matchAll(/\*\*(.+?)\*\*/g)].map(x=>x[1]),R=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,on=false,txt=[],live='';
 m.innerHTML=head('Récite sans regarder')+(cles.length?`<p style="margin-top:14px">Mots-clés : ${cles.map(esc).join(', ')}</p>`:`<p style="margin-top:14px">Ça commence par : ${esc(plain(b.t).split(' ').slice(0,4).join(' '))}…</p>`)+(R?`<button class="mic" id="mic">Parler</button><p class="soft" id="st" style="text-align:center">L’appli écoute et compare avec le texte.</p>`:'')+`<div class="gap"></div><button class="${R?'alt':'go'}" id="v">Je l’ai dit, voir le texte</button>`;
 $('v').onclick=()=>{off();noter(m,b)};
 const off=()=>{on=false;if(rec)try{rec.onend=null;rec.stop()}catch(e){}};stop=off;if(!R)return;
 const run=()=>{rec=new R();rec.lang='fr-FR';rec.continuous=true;rec.interimResults=true;live='';
  rec.onresult=e=>{let f='',l='';for(const x of e.results)(x.isFinal?f+=' '+x[0].transcript:l+=' '+x[0].transcript);live=f+l;$('st')&&($('st').textContent='… '+live.slice(-70))};
  rec.onerror=e=>{if(e.error==='no-speech')return;off();if($('st')){$('st').textContent='Le micro n’est pas disponible ici. Récite, puis touche le bouton du bas.';$('mic').hidden=true}};
  rec.onend=()=>{txt.push(live);live='';if(on)try{run()}catch(e){}};rec.start()};
 $('mic').onclick=()=>{if(!on){on=true;au.pause();$('mic').textContent='J’ai fini';$('mic').classList.add('on');$('st').textContent='Je t’écoute…';try{run()}catch(e){off()}}
  else{on=false;const x=$('mic');x.disabled=true;x.textContent='…';let done=false;const f=()=>{if(done)return;done=true;stop=null;if($('mic')===x)compare(m,b,txt.join(' ')+' '+live)};rec.onend=()=>setTimeout(f,50);try{rec.stop()}catch(e){f()}setTimeout(f,2500)}}},
quiz(m,c,b,head){const f=F[c.i],q=f.q[c.x],alt=shuf([...new Set(f.q.map(x=>x[1]))].filter(x=>x!==q[1])).slice(0,3);
 m.innerHTML=head('Quel procédé ?',`Fiche ${c.i+1}, ${esc(f.n)}`)+`<p class="txt">${esc(q[0])}</p><div class="pz" id="z">${shuf([q[1],...alt]).map(x=>`<button>${esc(x)}</button>`).join('')}</div>`;choix(m,q[1],`Effet : ${q[2]}.`)},
suite(m,c,b,head){const f=F[b.i].b,deb=x=>plain(x.t).split(' ').slice(0,9).join(' ')+'…',ok=deb(f[b.j+1]),alt=shuf(f.filter((_,j)=>j!==b.j&&j!==b.j+1)).slice(0,2).map(deb),s=sents(b.t);
 m.innerHTML=head('Qu’est-ce qui vient après ?')+`<p class="txt">… ${esc(s[s.length-1])}</p><div class="pz" id="z">${shuf([ok,...alt]).map(x=>`<button>${esc(x)}</button>`).join('')}</div>`;choix(m,ok,'')}
};
const shake=x=>{x.classList.remove('bad');void x.offsetWidth;x.classList.add('bad')};
function choix(m,ok,plus){let done=false;$('z').onclick=e=>{const x=e.target.closest('button');if(!x||done)return;done=true;const r=x.textContent===ok;if(!r)shake(x);[...$('z').children].find(y=>y.textContent===ok).classList.add('good');fin(m,r?1:0,plus)}}
function fin(m,res,plus=''){const d=document.createElement('div');d.innerHTML=`<h2>${res===1?'Parfait':res?'Presque':'À revoir'}</h2><p style="margin:6px 0 14px">${esc(plus)}</p><button class="go" id="n">Continuer</button><div class="gap"></div>`;m.append(d);$('n').onclick=()=>next(res);$('n').scrollIntoView({block:'end'})}
function verdict(m,b,t,res){m.innerHTML=bar(1,S.n/S.len*100)+`<h2>${res===1?'Très bien':res?'Presque':'À retravailler'}</h2><p>${esc(t)}</p><p class="txt">${rich(b.t)}</p><button class="go" id="n">Continuer</button><div class="gap"></div>`;back(S.ret);$('n').onclick=()=>next(res);scrollTo(0,0)}
function noter(m,b){m.innerHTML=bar(1,S.n/S.len*100)+`<h2>Alors ?</h2><p>Compare avec ce que tu as dit. L’idée et les citations comptent plus que chaque petit mot.</p><p class="txt">${rich(b.t)}</p><div class="row"><button class="alt" data-r="0">Raté</button><button class="alt" data-r=".5">Presque</button><button class="go" data-r="1">Su</button></div>`;back(S.ret);m.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>next(+x.dataset.r));scrollTo(0,0)}
function compare(m,b,dit){const w=toks(b.t),A=w.map(x=>norm(x.w)),D=dit.split(/[\s’']+/).map(norm).filter(Boolean),n=A.length,k=D.length;
 if(k<4)return noter(m,b);
 const eq=(x,y)=>x===y||x.length>4&&y.length>4&&x.slice(0,5)===y.slice(0,5)||x.length>4&&x.endsWith(y)&&y.length>3,T=Array.from({length:n+1},()=>new Uint16Array(k+1));
 for(let i=n;i--;)for(let j=k;j--;)T[i][j]=eq(A[i],D[j])?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
 const hit=new Set();for(let i=0,j=0;i<n&&j<k;)if(eq(A[i],D[j])){hit.add(i);i++;j++}else T[i+1][j]>=T[i][j+1]?i++:j++;
 const imp=A.map((x,i)=>i).filter(i=>A[i].length>3),p=Math.round(imp.filter(i=>hit.has(i)).length/Math.max(1,imp.length)*100),res=p>=70?1:p>=45?.5:0;
 m.innerHTML=bar(1,S.n/S.len*100)+`<p class="big">${p} %</p><h2>${res===1?'Tu le sais':res?'Presque':'À retravailler'}</h2><p class="soft">Les mots soulignés n’ont pas été entendus.</p><p class="txt">${w.map((x,i)=>A[i].length>3&&!hit.has(i)?`<span class="miss">${esc(x.w)}</span>`:esc(x.w)).join(' ')}</p><button class="go" id="n">Continuer</button><div class="gap"></div><button class="alt" id="s">Le micro a mal compris, me noter moi-même</button><div class="gap"></div>`;
 back(S.ret);$('n').onclick=()=>next(res);$('s').onclick=()=>noter(m,b);scrollTo(0,0)}
const norm=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[^a-z0-9]/g,'');
// a + c + z = mot affiché ; c = le cœur du mot, sans l’apostrophe ni la ponctuation.
function toks(t){let bo=false,qu=false;return t.replace(/«[\s\u00a0]+/g,'«\u00a0').replace(/[\s\u00a0]+([»:;!?])/g,'\u00a0$1').split(/ +/).map(x=>{const b0=x.startsWith('**')||bo;const n=(x.match(/\*\*/g)||[]).length;if(n%2)bo=!bo;x=x.replace(/\*\*/g,'');if(x.includes('«'))qu=true;const q=qu;if(x.includes('»'))qu=false;
 const g=x.match(/^((?:\p{L}{1,2}’(?=[«(]))?(?:[«(]\u00a0?)?(?:\p{L}{1,2}’|[Qq]u’|[Pp]uisqu’|[Ll]orsqu’)?)([\p{L}\p{N}’-]*)(.*)$/u);return{w:x,a:g[1],c:g[2]||x,z:g[2]?g[3]:'',b:b0,q}})}
const ini=x=>x.w.replace(/[\p{L}\p{N}]+/gu,y=>y.length>1?y[0]+'·'.repeat(Math.min(3,y.length-1)):y);

/* ---------- oral ---------- */
function oral(i){const f=F[i];let t0=0,ac=0,iv=null;const run=()=>ac+(t0?Date.now()-t0:0),show=()=>{const s=run()/1e3|0;$('t').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0');$('r').textContent=s<90?'Lecture du texte':s<570?'Explication':s<600?'Il faut conclure':'Les 10 minutes sont passées'};
 app.innerHTML=`<main>${bar()}<h2>Oral chronométré, fiche ${i+1}</h2><p class="big" id="t">0:00</p><p id="r" style="text-align:center">10 minutes, lecture comprise. Prends le texte du prof pour la lecture.</p><div class="gap"></div><button class="go" id="g">Commencer</button><div class="gap"></div><button class="alt" id="k">Afficher les mots-clés</button><ol id="l" hidden>${f.k.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></main>`;
 back('fiche-'+(i+1));$('k').onclick=()=>{$('l').hidden=!$('l').hidden};stop=()=>clearInterval(iv);
 $('g').onclick=()=>{if(t0){ac=run();t0=0;clearInterval(iv);$('g').textContent='Reprendre';P.days[day()]=(P.days[day()]||0)+1;save()}else{t0=Date.now();iv=setInterval(show,250);$('g').textContent='Arrêter';show();try{navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){}}}}

/* ---------- réglages ---------- */
const HS=['17:30','20:00'];
function ics(){const n=Math.max(1,jours(day(),P.oral)-1),d=plus(1).replace(/-/g,'');return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//par-coeur//FR',...HS.flatMap((h,i)=>['BEGIN:VEVENT','UID:par-coeur-'+i+'-'+d+'@oral','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;TZID=Europe/Paris:'+d+'T'+h.replace(':','')+'00','DURATION:PT15M','RRULE:FREQ=DAILY;COUNT='+n,'SUMMARY:Par cœur : séance de 12 min','URL:'+location.href.split('#')[0],'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Par cœur','TRIGGER:PT0M','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n')}
function settings(){const pushOk='serviceWorker'in navigator&&'PushManager'in window&&window.VAPID&&window.self===window.top;
 app.innerHTML=`<main>${bar()}<h1>Réglages</h1>
 <section><h2>Date de l’oral</h2><input type="date" id="bu" value="${P.oral}" min="${plus(1)}"><p class="soft">${N} textes en tout, soit un tous les ${Math.round(pas())} jours environ. Tout est vu une semaine avant, puis il ne reste que des révisions. Un jour manqué n’est pas grave, l’appli rééquilibre.</p></section>
 <section><h2>Notifications</h2>${pushOk?`<p>Deux rappels par jour, vers 17 h 40 et 20 h 10, même quand l’appli est fermée.</p><button class="go" id="nt">Activer les notifications</button><div id="ab"></div>`:'<p>Installe d’abord l’appli sur l’écran d’accueil et ouvre-la depuis son icône pour pouvoir activer les notifications.</p>'}</section>
 <section><h2>Rappels dans l’agenda</h2><p class="soft">Sans rien configurer : ajoute les séances de 17 h 30 et 20 h à l’agenda du téléphone.</p><button class="alt" id="ic">Ajouter à l’agenda</button></section>
 <section><h2>Repartir de zéro</h2><button class="alt" id="rz">Effacer ma progression</button></section></main>`;
 back('');$('bu').onchange=e=>{if(e.target.value>day()){P.oral=e.target.value;save()}settings()};
 $('ic').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics()],{type:'text/calendar'}));a.download='seances.ics';a.click()};
 let sur=false;$('rz').onclick=e=>{if(!sur){sur=true;e.target.textContent='Toucher encore pour tout effacer';return}P={b:{},days:{},neuf:{},deb:day(),oral:P.oral,se:{},vit:P.vit};save();go('')};
 if(pushOk)$('nt').onclick=async()=>{const o=$('ab');try{if(await Notification.requestPermission()!=='granted'){o.innerHTML='<p>Les notifications sont bloquées. Autorise-les dans les réglages du téléphone, puis réessaie.</p>';return}
  const r=await navigator.serviceWorker.ready,k=Uint8Array.from(atob(window.VAPID.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});await r.showNotification('Par cœur',{body:'Les notifications marchent sur ce téléphone.',icon:'icon-192.png'});
  o.innerHTML='<p>Dernière étape : envoie ce code à la personne qui gère le dépôt GitHub. Il est privé, ne le publie pas.</p><textarea id="cd" readonly></textarea><button class="alt" id="cp">Copier le code</button>';$('cd').value=JSON.stringify(s);
  $('cp').onclick=async()=>{try{await navigator.clipboard.writeText($('cd').value);$('cp').textContent='Copié'}catch(e){$('cd').select()}}}catch(e){o.innerHTML='<p></p>';o.firstChild.textContent='Activation impossible : '+e.message}}}

if(window.self===window.top&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker?.register('sw.js').catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});save();route();
window.__t={au,choisir,get piste(){return piste},sents,toks,ALL,ics,get S(){return S},get P(){return P}};
}
