const C='par-coeur-7',FILES=['./','index.html','app.js','data.js','config.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='etat'&&x!=='audio').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Réponse immédiate depuis le cache, mise à jour en arrière-plan.
// Audio : servi depuis le téléphone, avec les morceaux (Range) demandés par le lecteur.
async function son(q){const r=await(await caches.open('audio')).match(q.url);if(!r)return fetch(q);const g=/bytes=(\d*)-(\d*)/.exec(q.headers.get('range')||'');if(!g)return r;
 const b=await r.blob(),n=b.size,d=g[1]?+g[1]:n-+g[2],f=g[1]&&g[2]?Math.min(+g[2],n-1):n-1;if(d>=n)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+n}});
 return new Response(b.slice(d,f+1,'audio/mpeg'),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':f-d+1,'Content-Range':`bytes ${d}-${f}/${n}`}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===location.origin&&u.pathname.includes('/audio/')){e.respondWith(son(e.request));return}if(e.request.method!=='GET'||u.origin!==location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
 e.respondWith(caches.open(C).then(async c=>{const r=await c.match(e.request,{ignoreSearch:u.origin===location.origin}),n=fetch(e.request).then(x=>{if(x.ok||x.type==='opaque')c.put(e.request,x.clone());return x});if(r){e.waitUntil(n.catch(()=>{}));return r}return n}))});
const TXT=['12 minutes et c’est plié.','Même 5 minutes, ça compte.','Récite un bloc à voix haute.'];
self.addEventListener('push',e=>e.waitUntil((async()=>{let body=TXT[Date.now()/36e5%TXT.length|0];
 try{const s=await(await(await caches.open('etat')).match('etat')).json(),d=s.dus.filter(x=>x<=Date.now()).length;
  const n=new Date(),jr=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  if(s.jour===jr&&s.se>1)body='Tes deux séances sont faites, bravo. Rien à faire ce soir.';else if(d)body=`${d} bloc${d>1?'s':''} à réviser avant de les oublier.`;else if(s.neufs)body=`${s.neufs} nouveau${s.neufs>1?'x':''} bloc${s.neufs>1?'s':''} à découvrir aujourd’hui.`;else body='Tout est à jour. Un oral chronométré pour voir ?'}catch(x){}
 await self.registration.showNotification('Par cœur',{body,icon:'icon-192.png',tag:'seance',renotify:true})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():self.clients.openWindow('./')))});
