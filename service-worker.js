const CACHE_NAME = 'schooltrack-eapihs-supabase-qr-v1';
const APP_FILES = [
  './','./index.html','./style.css','./app.js','./manifest.json',
  './supabase-cloud.js','./supabase-config.js','./click.mp3','./icon-512.png','./README-SETUP.txt','./supabase-setup.sql','./TEST-CHECKLIST.txt'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response&&response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(c=>c.put(event.request,copy));}
    return response;
  }).catch(()=>event.request.mode==='navigate'?caches.match('./index.html'):new Response('Offline file unavailable',{status:503}))));
});
