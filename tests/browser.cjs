const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}
const server = http.createServer((req,res) => {
  const name = req.url === '/preview/' ? '/preview/index.html' : req.url
  if (!/^\/preview\/(data\/((recent|archive)\/)?)?[a-z0-9-]+\.[a-z]+$/.test(name) || !fs.existsSync('dist'+name)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('content-type',types[path.extname(name)])
  fs.createReadStream('dist'+name).pipe(res)
})
async function run() {
  const browser = await chromium.launch({downloadsPath:path.resolve('dist/downloads'),channel:process.env.BROWSER || 'chrome'})
  try {
    const page = await browser.newPage({ timezoneId:'America/New_York' })
    const errors = []
    page.on('pageerror', err => {console.error(err); errors.push(err.message)})
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
    const url = 'http://127.0.0.1:'+server.address().port+'/preview/'
    if (process.env.INTERCEPT) {
      await page.route(url+'**',route=>{
        const name = new URL(route.request().url()).pathname.slice('/preview/'.length) || 'index.html'
        if (!/^(data\/((recent|archive)\/)?)?[a-z0-9-]+\.[a-z]+$/.test(name)) return route.abort()
        return route.fulfill({path:'dist/preview/'+name,contentType:types[path.extname(name)]})
      })
    }
    for (const [width,height] of [[390,844],[768,1024],[1024,768],[1920,1080],[2560,1440]]) {
      await page.setViewportSize({width,height})
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme,reducedMotion:'reduce'})
        await page.goto(url)
        await page.waitForSelector('#scene img',{timeout:3500})
        assert.match(await page.innerText('time'), /14:00/)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        await page.screenshot({path:'dist/'+width+'-'+colorScheme+'.png',fullPage:true})
      }
    }
    page.setDefaultTimeout(3000)
    const digits=await page.evaluate(async()=>{
      await document.fonts.ready
      const el=document.createElement('span')
      el.style.cssText='font:100px Barlow;font-variant-numeric:tabular-nums lining-nums'
      document.body.append(el)
      const widths=Array.from('0123456789',n=>{el.textContent=n;return el.getBoundingClientRect().width})
      el.remove()
      return [document.fonts.check('100px Barlow'),new Set(widths).size]
    })
    assert.deepEqual(digits,[true,1])
    await page.click('#skyLink')
    await page.waitForSelector('.lunar')
    await page.screenshot({path:'dist/almanac.png'})
    const phase=await page.innerText('.lunar')
    await page.click('#dates button')
    assert.notEqual(await page.innerText('.lunar'),phase)
    await page.screenshot({path:'dist/almanac-replay.png'})
    await page.click('#latest')
    await page.click('nav a[href="#overview"]')
    await page.waitForSelector('.primary')
    await page.click('[data-key="barometer"]')
    assert.equal(await page.inputValue('#metric'),'barometer')
    await page.click('#previous')
    assert.match(await page.innerText('#status'),/Historical/)
    await page.click('[data-hours="3"]')
    const chosen=await page.innerText('time')
    assert.match(page.url(),/at=\d+&sensor=barometer&hours=3/)
    await page.reload()
    await page.waitForSelector('#metric')
    assert.equal(await page.innerText('time'),chosen)
    assert.equal(await page.inputValue('#metric'),'barometer')
    assert.equal(await page.getAttribute('[data-hours="3"]','aria-pressed'),'true')
    await page.click('#latest')
    assert.doesNotMatch(page.url(),/at=/)
    await page.goto(url+'#observations?at=1&sensor=barometer')
    await page.waitForSelector('#unavailable')
    assert.equal(await page.isVisible('#chart'),false)
    await page.click('#unavailable a')
    await page.waitForSelector('.primary')
    await page.click('[data-hours="24"]')
    await page.click('#settings')
    await page.selectOption('#pref-accent','rose')
    await page.selectOption('#pref-density','compact')
    await page.selectOption('#pref-temperature','°F')
    await page.keyboard.press('Escape')
    assert.match(await page.innerText('.primary'),/°F/)
    await page.setViewportSize({width:1440,height:960})
    await page.screenshot({path:'dist/compact.png',fullPage:true})
    await page.click('a[href="#archive"]')
    await page.waitForSelector('#archiveKey')
    await page.screenshot({path:'dist/archive.png'})
    assert.equal(await page.locator('.columns .beyond').count(),2)
    await page.selectOption('#year','2024')
    await page.waitForSelector('#month')
    await page.selectOption('#month','4')
    await page.waitForSelector('.columns em')
    assert.equal(await page.locator('.columns em').count(),3)
    await page.screenshot({path:'dist/april.png'})
    await page.click('#climateLink')
    await page.waitForSelector('.heat')
    await page.screenshot({path:'dist/climate.png',fullPage:true})
    for (const [width,height] of [[390,844],[768,1024],[1024,768],[1920,1080]]){
      await page.setViewportSize({width,height})
      await page.emulateMedia({colorScheme:'light'})
      await page.screenshot({path:'dist/climate-'+width+'.png',fullPage:true})
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    }
    await page.selectOption('[aria-label="Climate observation"]','rain')
    await page.click('[aria-label^="Oct 2026"]')
    await page.waitForSelector('[data-day]')
    assert.equal(await page.inputValue('#archiveKey'),'rain')
    await page.setViewportSize({width:390,height:844})
    await page.screenshot({path:'dist/month-phone.png',fullPage:true})
    await page.setViewportSize({width:1440,height:960})
    await page.click('[data-day]')
    await page.waitForSelector('#metric')
    await page.selectOption('#metric','pondTemp')
    await page.click('[data-hours="168"]')
    await page.evaluate(()=>{
      const create=URL.createObjectURL.bind(URL)
      URL.createObjectURL=blob=>{
        window.lastExport=blob.text()
        return create(blob)
      }
    })
    for(const format of ['csv','json']){
      const event=page.waitForEvent('download')
      await page.click('[data-export="'+format+'"]')
      assert.equal((await event).suggestedFilename().endsWith('.'+format),true)
      const contents=await page.evaluate(()=>window.lastExport)
      if(format==='csv')assert.equal(contents.split('\r\n').length,1006)
      else {
        const out=JSON.parse(contents)
        assert.equal(out.rows.length,1005)
        assert.equal(out.unit,'°C')
        assert.equal(out.observation,'pondTemp')
      }
    }
    await page.screenshot({path:'dist/explorer.png',fullPage:true})
    await page.click('#chart summary')
    await page.waitForSelector('#chart tbody tr',{state:'attached'})
    assert.equal(await page.locator('#chart tbody tr').count(),1005)
    await page.click('a[href="#station"]')
    await page.waitForSelector('[data-key="rxCheckPercent"]')
    await page.screenshot({path:'dist/station.png'})
    await page.click('a[href="#overview"]')
    await page.waitForSelector('.primary')
    const sample=JSON.parse(fs.readFileSync('dist/fixture/data/current.json'))
    sample.demo=false
    sample.station='<b>Station</b>'
    sample.order=['outTemp','outHumidity']
    sample.series.outHumidity[sample.times.length-1]=null
    await page.route('**/current.json',r=>r.fulfill({json:sample}))
    await page.reload()
    await page.waitForSelector('#unavailable')
    assert.match(await page.innerText('#reason'),/sensor/)
    await page.click('#unavailable a')
    await page.waitForSelector('.missing')
    assert.equal(await page.innerText('h1'),sample.station)
    assert.match(await page.innerText('#status'),/Stale/)
    await page.screenshot({path:'dist/sparse.png'})
    const varied=JSON.parse(fs.readFileSync('dist/fixture/data/current.json'))
    await page.route('**/current.json',r=>r.fulfill({json:varied}))
    await page.evaluate(()=>localStorage.clear())
    await page.setViewportSize({width:390,height:844})
    for (const [label,temp,speed,rain] of [['cold',-12,0,0],['hot',37,12,0],['wet',15,8,2]]) {
      const last=varied.times.length-1
      Object.entries({outTemp:temp,appTemp:temp-2,dewpoint:temp-4,windSpeed:speed,windGust:speed*1.6,
        windDir:speed?359:null,rain,rainRate:rain*6}).forEach(([k,v])=>varied.series[k][last]=v)
      await page.reload()
      await page.waitForSelector('#scene img')
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
      await page.screenshot({path:'dist/'+label+'.png',fullPage:true})
      if(!speed)assert.match(await page.innerText('.wind'),/Calm/)
    }
    await page.click('#compare')
    await page.click('.plot')
    assert.match(await page.innerText('#status'),/Historical/)
    await page.click('#play')
    await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label').startsWith('Pause'))
    await page.click('#play')
    await page.click('#latest')
    await page.focus('#cursor')
    await page.keyboard.press('ArrowLeft')
    assert.match(await page.innerText('#status'),/Historical/)
    await page.goto(require('node:url').pathToFileURL(path.resolve('dist/WeatherPrism.html')).href)
    await page.waitForSelector('#scene img')
    await page.click('#climateLink')
    await page.waitForSelector('.heat')
    await page.setViewportSize({width:1920,height:1080})
    await page.screenshot({path:'dist/history-default.png',fullPage:true})
    await page.click('[aria-label^="Feb 2024"]')
    await page.waitForSelector('.columns')
    assert.equal(await page.locator('.columns button').count(),29)
    await page.screenshot({path:'dist/leap-month.png'})
    await page.selectOption('#month','0')
    await page.screenshot({path:'dist/year-default.png'})
    await page.click('a[href="#observations"]')
    await page.waitForSelector('.rose')
    assert.deepEqual(errors,[])
    console.log('Passed')
  } finally {await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()))
