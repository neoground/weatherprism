const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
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
  assert.equal(await request(''),base+'index.html')
  assert.equal(await request('app.js'),base+'app.js')
  for(const path of ['data/current.json','data/archive/year.json','../app.js'])assert.equal(request(path),undefined)
  assert.equal(request('app.js','POST'),undefined)
  console.log('Shell scope and lifecycle passed')
}

async function test(){
  await worker()
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
  try{
    const context=await browser.newContext({locale:'en-GB',viewport:{width:390,height:844}})
    let page=await context.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    await page.clock.install()
    let count=0,mode='first',hold
    const report=JSON.parse(fs.readFileSync(root+'data/current.json'))
    const serve=async route=>{
      const file=route.request().url().slice(base.length)||'index.html'
      if(mode==='down')return route.abort()
      if(file==='data/current.json'){
        count++
        const data={...report,demo:false,revision:mode,station:mode}
        if(mode==='broken')data.chunks=[{file:'wp3-'+'0'.repeat(64)+'.json'}]
        if(mode==='late')await new Promise(resolve=>hold=resolve)
        return route.fulfill({json:data})
      }
      if(!fs.existsSync(root+file))return route.abort()
      return route.fulfill({path:root+file})
    }
    await page.context().route(base+'**',serve)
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
    const pending=page.waitForRequest('**/current.json')
    await online()
    await pending
    await page.click('#previous')
    hold()
    await page.waitForFunction(()=>!document.querySelector('#refresh').disabled)
    assert.equal(await page.textContent('h1'),'Wetterau')
    const pinned=count
    await page.clock.fastForward(61000)
    assert.equal(count,pinned)
    mode='broken'
    await page.click('#latest')
    await page.waitForSelector('#connection')
    assert.equal(await page.textContent('h1'),'Wetterau')
    mode='down'
    await page.context().unroute(base+'**',serve)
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
    assert.match(await page.textContent('#connection'),/saved observations/)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.screenshot({path:'dist/offline.png'})
    mode='recovered'
    await page.context().route(base+'**',serve)
    await page.context().setOffline(false)
    await station(mode)
    assert(await page.isHidden('#connection'))
    assert.deepEqual(errors,[])
    console.log('Polling, visibility, replay race, partial failure, saved reload and recovery passed')
  }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
