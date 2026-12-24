const assert=require('node:assert/strict')
const launch=require('./launch.cjs')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await launch()
 try{
  const page=await browser.newPage({viewport:{width:1024,height:768},serviceWorkers:'block',reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>errors.push(e.message))
  const base='http://127.0.0.1:19832/'
  // Simulate older color parsers without changing production CSS.
  await page.addInitScript(()=>{
    const supports=CSS.supports.bind(CSS)
    CSS.supports=(...args)=>!args.join('').includes('oklch')&&supports(...args)
  })
  await page.route(base+'**',r=>{
    const file=r.request().url().slice(base.length)||'index.html'
    if(file==='style.css')return r.fulfill({contentType:'text/css',body:readFileSync('dist/preview/style.css','utf8')
      .replaceAll('light-dark(','unsupported-theme(').replaceAll('color-mix(','unsupported-mix(')})
    return r.fulfill({path:'dist/preview/'+file})
  })
  await page.goto(base)
  await page.waitForSelector('.compass')
  const bg=selector=>page.locator(selector).first().evaluate(e=>getComputedStyle(e).backgroundColor)
  for(const scheme of ['dark','light']){
    await page.emulateMedia({colorScheme:scheme})
    await page.click('#settings')
    assert.equal(await bg('dialog'),scheme==='dark'?'rgb(25, 43, 58)':'rgb(252, 253, 252)')
    await page.click('.close')
    assert(await page.isVisible('#cursor'))
    await page.screenshot({path:'dist/kiosk-'+scheme+'.png'})
  }
  await page.click('#previous')
  assert.equal(await page.inputValue('#cursor'),String(+await page.getAttribute('#cursor','max')-1))
  await page.goto(base+'#climate')
  await page.waitForSelector('.heat')
  assert.notEqual(await bg('.heat button[style]'),'rgba(0, 0, 0, 0)')
  await page.locator('.heat').screenshot({path:'dist/kiosk-grid.png'})
  await page.goto(pathToFileURL('dist/preview/scenery-lab.html').href)
  await page.check('#christmas')
  await page.check('#fireworks')
  for(const place of ['cottage','meadow','lakeside']){
   await page.selectOption('#place',place)
   await page.waitForFunction(place=>document.querySelector('#scene img')?.src===document.getElementById('rr-'+place+'-winter-night.webp').content,place)
   await page.locator('#scene').screenshot({path:'dist/festive-'+place+'.png'})
  }
  await page.selectOption('#season','snowy-winter')
  await page.uncheck('#fireworks')
  await page.selectOption('#light','twilight')
  for(const place of ['lakeside','meadow','cottage']){
   await page.selectOption('#place',place)
   await page.waitForFunction(place=>document.querySelector('#scene img')?.src===document.getElementById('rr-'+place+'-snowy-winter-twilight.webp').content,place)
   await page.locator('#scene').screenshot({path:'dist/snowy-'+place+'.png'})
  }
  assert.deepEqual(errors,[])
  console.log('Fallback themes, preferences, timeline, compass, heatmap and festive lab passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
