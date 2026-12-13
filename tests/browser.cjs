const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}
const server = http.createServer((req,res) => {
  const name = req.url === '/preview/' ? '/preview/index.html' : req.url
  if (!/^\/preview\/(data\/)?[a-z.]+$/.test(name) || !fs.existsSync('dist'+name)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('content-type',types[path.extname(name)])
  fs.createReadStream('dist'+name).pipe(res)
})
async function run() {
  const browser = await chromium.launch({channel:process.env.BROWSER || 'chrome'})
  try {
    const page = await browser.newPage({ timezoneId:'America/New_York' })
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    const url = 'http://127.0.0.1:'+server.address().port+'/preview/'
    if (process.env.INTERCEPT) {
      await page.route(url+'**',route=>{
        const name = new URL(route.request().url()).pathname.slice('/preview/'.length) || 'index.html'
        if (!/^(data\/)?[a-z.]+$/.test(name)) return route.abort()
        return route.fulfill({path:'dist/preview/'+name,contentType:types[path.extname(name)]})
      })
    }
    for (const [width,height] of [[390,844],[768,1024],[1024,768],[1920,1080],[2560,1440]]) {
      await page.setViewportSize({width,height})
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme,reducedMotion:'reduce'})
        await page.goto(url)
        await page.waitForSelector('#scene img',{timeout:4000})
        assert.match(await page.innerText('time'), /14:00/)
        assert.match(await page.innerText('#temperature'), /14.7/)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        await page.screenshot({path:'dist/'+width+'-'+colorScheme+'.png',fullPage:true})
        await page.focus('button')
        await page.keyboard.press('Enter')
        assert.equal(await page.isVisible('#scene'),false)
        await page.keyboard.press('Space')
        assert.equal(await page.isVisible('#scene'),true)
      }
    }
    const sample = JSON.parse(fs.readFileSync('dist/preview/data/current.json'))
    sample.demo = false
    sample.values.windSpeed = null
    delete sample.values.rain
    sample.station = '<b>Station</b>'
    await page.route('**/current.json',route=>route.fulfill({json:sample}))
    await page.reload()
    await page.getByText(/Stale observation/).waitFor({timeout:3000})
    assert.equal(await page.innerText('h1'),sample.station)
    assert.match(await page.innerText('dl'),/Unavailable/)
    assert.doesNotMatch(await page.innerText('dl'),/Interval rain/)
    assert.equal(await page.isVisible('#scene'),false)
    sample.schemaVersion = 2
    await page.reload()
    await page.getByText(/Unable to read/).waitFor({timeout:3000})
    assert.deepEqual(errors,[])
    console.log('10 layouts, station time, keyboard, sparse production response and schema rejection passed')
  } finally { await browser.close() }
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()))

