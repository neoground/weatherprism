const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const http=require('node:http')
const path=require('node:path')
const base='https://station.test/garden/'
const root='dist/preview/'

async function worker(){
  const handlers={},names=new Set(['weatherprism:shell:'+base+':old','weatherprism:shell:https://station.test/other/:1','unrelated'])
  const assets=new Set()
  const cache={addAll:async requests=>requests.forEach(r=>{
    assert(fs.existsSync(root+r.url.slice(base.length)))
    assets.add(r.url)
  }),match:url=>assets.has(url)?url:null}
  const caches={open:async name=>{names.add(name);return cache},keys:async()=>[...names],delete:k=>names.delete(k)}
  const self={registration:{scope:base},clients:{claim(){}},addEventListener:(k,f)=>handlers[k]=f}
  vm.runInNewContext(fs.readFileSync(root+'sw.js','utf8'),{self,caches,URL,Request})
  let result
  for(const name of ['install','activate']){
    handlers[name]({waitUntil:p=>result=p})
    await result
  }
  assert.equal(names.size,3)
  assert(names.has('unrelated') && names.has('weatherprism:shell:https://station.test/other/:1'))
  function request(path,method='GET'){
    result=undefined
    handlers.fetch({request:new Request(base+path,{method}),respondWith:p=>result=p})
    return result
  }
  const paintings=fs.readdirSync(root+'scenery/robins-retreat').filter(name=>name.endsWith('.webp')).map(name=>'scenery/robins-retreat/'+name)
  assert.equal(paintings.length,45)
  for(const name of paintings){
    assert(!assets.has(base+name))
    assets.add(base+name)
    assert.equal(await request(name),base+name)
  }
  assert.equal(await request(''),base+'index.html')
  assert.equal(await request('app.js'),base+'app.js')
  for(const path of ['data/current.json','data/archive/year.json','../app.js'])assert.equal(request(path),undefined)
  assert.equal(request('app.js','POST'),undefined)
  console.log('Shell scope and lifecycle passed')
}

async function test(){
  await worker()
  const browser=await launch()
  const server=http.createServer()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port+'/garden/'
  try{
    const context=await browser.newContext({locale:'en-GB',viewport:{width:390,height:844}})
    let page=await context.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    await page.clock.install()
    let count=0,mode='first',hold,notify
    const report=JSON.parse(fs.readFileSync(root+'data/current.json'))
    report.preferences.media={}
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css',
      '.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'}
    server.on('request',async(req,res)=>{
      if(mode==='down')return res.destroy()
      if(!req.url.startsWith('/garden/'))return res.writeHead(404).end()
      const file=req.url.slice('/garden/'.length)||'index.html'
      if(!/^(data\/(recent\/)?)?[a-z0-9-]+\.[a-z]+$/.test(file))return res.writeHead(404).end()
      res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream')
      res.setHeader('cache-control','no-store')
      if(file==='data/current.json'){
        count++
        if(mode==='transient'){
          mode='reconnected'
          return res.writeHead(503).end()
        }
        const data={...report,demo:false,revision:mode,station:mode}
        if(mode==='broken')data.chunks=[{file:'wp3-'+'0'.repeat(64)+'.json'}]
        if(mode==='late')await new Promise(resolve=>{hold=resolve;notify()})
        return res.end(JSON.stringify(data))
      }
      if(!fs.existsSync(root+file))return res.writeHead(404).end()
      fs.createReadStream(root+file).pipe(res)
    })
    const station=name=>page.waitForFunction(n=>document.querySelector('h1').textContent===n,name)
    const visibility=value=>page.evaluate(hidden=>{
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true})
      document.dispatchEvent(new Event('visibilitychange'))
    },value)
    const online=()=>page.evaluate(()=>dispatchEvent(new Event('online')))
    await page.goto(base)
    await station('first')
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    mode='second'
    await page.clock.fastForward(61000)
    await station('second')
    await visibility(true)
    const before=count
    await page.clock.fastForward(61000)
    assert.equal(count,before)
    mode='Wetterau'
    await visibility(false)
    await station('Wetterau')
    mode='late'
    const pending=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Delayed manifest never requested')),6000)
      notify=()=>{clearTimeout(timer);resolve()}
    })
    await online()
    await pending
    await page.click('#previous')
    hold()
    await page.waitForFunction(()=>!document.querySelector('#refresh').disabled)
    assert.equal(await page.textContent('h1'),'Wetterau')
    const pinned=count
    await page.clock.fastForward(61000)
    assert.equal(count,pinned)
    await page.evaluate(()=>dispatchEvent(new Event('focus')))
    await page.clock.fastForward(500)
    assert.equal(count,pinned)
    mode='live'
    await page.locator('#cursor').press('End')
    await station('live')
    mode='transient'
    await page.evaluate(()=>dispatchEvent(new Event('focus')))
    await page.clock.fastForward(300)
    await page.waitForSelector('#connection')
    await page.clock.fastForward(1600)
    await station('reconnected')
    assert(await page.isHidden('#connection'))
    mode='Wetterau'
    await online()
    await station('Wetterau')
    mode='broken'
    await page.click('#latest')
    await page.waitForSelector('#connection')
    assert.equal(await page.textContent('h1'),'Wetterau')
    mode='down'
    await page.context().setOffline(true)
    await page.close()
    page=await context.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    await page.goto(base)
    assert(await page.evaluate(()=>!!navigator.serviceWorker.controller))
    await station('Wetterau')
    await page.reload()
    await station('Wetterau')
    const saved=await page.evaluate(async()=>{
      const hit=await caches.match(new URL('data/last-complete.json',location.href).href)
      return (await hit.json()).preferences
    })
    assert(!('media' in saved))
    assert.match(await page.textContent('#connection'),/saved observations/)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.screenshot({path:'dist/offline.png'})
    mode='recovered'
    await page.context().setOffline(false)
    // Playwright Firefox can restore transport without firing the online event.
    if(process.env.BROWSER==='firefox')await online()
    await station(mode)
    assert(await page.isHidden('#connection'))
    assert.deepEqual(errors,[])
    console.log('Polling, visibility, replay race, partial failure, saved reload and recovery passed')
  }finally{server.close();await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
