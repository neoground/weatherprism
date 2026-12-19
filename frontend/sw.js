// Let the previous version finish serving its tabs before activating.
const base=self.registration.scope
const prefix='weatherprism:shell:'+base+':'
const current=prefix+'__VERSION__'
const files=['index.html','app.js','style.css','prism.svg','manifest.webmanifest',
  'icon-192.png','icon-512.png','maskable-512.png'].map(file=>new URL(file,base).href)

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(current).then(cache=>
    cache.addAll(files.map(url=>new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith(prefix) && name!==current)await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const key=request.url===base?files[0]:request.url
  if(key.startsWith(base) && /^scenery\/(robins-retreat\/rr-(cottage|meadow|lakeside)-(winter|snowy-winter|spring|summer|autumn)-(day|night|twilight)|mascots\/robin)\.webp$/.test(key.slice(base.length))){
    event.respondWith((async()=>{
      const cache=await caches.open(current)
      const hit=await cache.match(key)
      if(hit)return hit
      const response=await fetch(request,{cache:'reload'})
      if(response.ok)await cache.put(key,response.clone()).catch(()=>{})
      return response
    })())
    return
  }
  if(key===files[0] && request.mode==='navigate'){
    event.respondWith(fetch(request).catch(async()=> (await caches.open(current)).match(key)))
    return
  }
  if(!files.includes(key))return
  event.respondWith(caches.open(current).then(cache=>cache.match(key)).then(hit=>hit||fetch(request)))
})
