const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const root='dist/preview/',base='https://station.test/garden/'
const report=JSON.parse(fs.readFileSync(root+'data/current.json'))
const Webcam={source:'camera.png',label_de:'Gartenblick',alt_de:'Testbild',refresh:30}
const Radar={source:'motion.gif',poster:'still.png',attribution:'Test',refresh:30}

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'})
    page.setDefaultTimeout(5000)
    // Inspect the actual write on this navigation. The loopback PWA suite tests
    // persistence separately, without a mocked origin or a blocked worker.
    await page.addInitScript(()=>{
      const put=Cache.prototype.put
      Cache.prototype.put=async function(key,response){
        const copy=String(key).endsWith('/data/last-complete.json')?response.clone():null
        await put.call(this,key,response)
        if(copy)window.snapshotPreferences=(await copy.json()).preferences
      }
    })
    const errors=[],requests=[]
    page.on('pageerror',e=>errors.push(e.message))
    const p={...report.preferences,language:'de',primary:'barometer',instruments:['radiation','outHumidity'],
      pages:['overview','station','observations'],chart_hours:'72',description:'Test <b>station</b>'}
    let slow,started
    const waiting=new Promise(resolve=>started=resolve)
    await page.route(base+'**',async route=>{
      const file=route.request().url().slice(base.length).split('?')[0]||'index.html'
      if(file==='data/current.json')return route.fulfill({json:{...report,demo:false,preferences:p}})
      if(['camera.png','motion.gif','still.png','broken.png','slow.png'].includes(file)){
        requests.push(file)
        if(file==='slow.png')await new Promise(resolve=>{slow=resolve;started()})
        if(file==='broken.png')return route.abort()
        if(file==='motion.gif')return route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhIAAgAIEAAACAgAAAgAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQALQAAACwAAAAAIAAgAAAIVAADCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFgwAyZrw4UKNHjh5DWgxJkiLJkxNPlpSoUiTLlhpTwtwos+VIlSBX5ozJsafPn0CDCh1KtKjRoxQDAgAh+QQBLQACACwAAAgAFwANAIEAgIAAAIAAAAAAAAAITQAFCBQQoGDBgQIBKFSIcKDBhwMXSmz4sKIAiRgdVoSIMeNGiAk7LvxoMKJIhSQPhjyZMoBJlilfiiQY8yRDgTVPUtwoc2FDnCB7IgwIADs=','base64')})
        return route.fulfill({path:root+(file==='still.png'?'icon-512.png':'concept.png')})
      }
      return route.fulfill({path:root+file})
    })
    async function open(media){
      p.media=media
      await page.goto(base+'index.html')
      await page.waitForSelector('#chart')
      if(Object.keys(media).length)await page.locator('#media').scrollIntoViewIfNeeded()
    }
    await open({})
    assert.equal(await page.locator('#media figure').count(),0)
    assert.equal(await page.locator('#identity b').count(),0)
    assert.equal(await page.locator('#metric').inputValue(),'barometer')
    assert.deepEqual(await page.locator('nav a:visible').evaluateAll(nodes=>nodes.map(a=>a.hash)),['#overview','#station','#observations'])
    assert.equal(await page.locator('[data-hours="72"]').getAttribute('aria-pressed'),'true')
    assert.deepEqual(requests,[])
    await page.clock.install()
    await open({Webcam})
    await page.waitForSelector('#media img[alt="Testbild"]')
    assert.deepEqual(requests,['camera.png'])
    const renewed=page.waitForResponse(r=>r.url().includes('camera.png?wp_frame='))
    await page.clock.fastForward(31000)
    await renewed
    assert.equal(requests.length,2)
    await open({Radar})
    await page.waitForSelector('#media img')
    assert.deepEqual(requests,['camera.png','camera.png','still.png'])
    await page.click('#media button')
    await page.waitForSelector('#media img[src*="motion.gif"]')
    await page.click('#media button')
    await page.waitForSelector('#media img[src*="still.png"]')
    await open({Webcam,Radar})
    await page.waitForSelector('#media figure:nth-child(2) img')
    for(const [width,height,colorScheme] of [[1280,800,'light'],[768,1024,'dark'],[390,844,'light']]){
      await page.setViewportSize({width,height})
      await page.emulateMedia({colorScheme,reducedMotion:'reduce'})
      await page.locator('#media').evaluate(el=>el.scrollIntoView({block:'center'}))
      await page.waitForSelector('#media img')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.locator('#media').screenshot({path:'dist/media-'+width+'.png'})
    }
    await page.click('#previous')
    await page.click('#next')
    assert.equal(await page.locator('#media figure').count(),0)
    await page.click('#latest')
    await page.waitForSelector('#media figure')
    await page.click('nav a[href="#station"]')
    await page.waitForSelector('#media',{state:'hidden'})
    await open({Webcam:{source:'broken.png'}})
    await page.waitForSelector('#media figure div span')
    await open({Webcam:{source:'slow.png'}})
    await waiting
    await page.click('#previous')
    slow()
    assert.equal(await page.locator('#media img').count(),0)
    await open({Webcam,Radar})
    await page.waitForSelector('#media img')
    await page.waitForFunction(()=>window.snapshotPreferences)
    assert(!('media' in await page.evaluate(()=>window.snapshotPreferences)))
    await page.context().setOffline(true)
    await page.waitForSelector('#media',{state:'hidden'})
    const count=requests.length
    await page.context().setOffline(false)
    await page.waitForSelector('#media img')
    assert(requests.length>count)
    assert.deepEqual(await page.evaluate(()=>caches.keys().then(async names=>
      (await Promise.all(names.map(async name=>(await caches.open(name)).keys()))).flat()
        .filter(req=>/camera|motion|still/.test(req.url)))),[])
    assert.deepEqual(errors,[])
    console.log('Station settings, optional images, user-started animation, error, replay and offline passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
