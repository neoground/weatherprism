const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

async function check(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
    page.setDefaultTimeout(5000)
    page.on('pageerror',console.error)
    await page.goto(pathToFileURL('dist/WeatherPrism.html').href)
    await page.click('#scene')
    await page.waitForSelector('.immersive')
    assert.match(page.url(),/#scene-view$/)
    assert((await page.locator('#scene').boundingBox()).width<=1672)
    assert.equal(await page.locator('#chart').count(),0)
    await page.click('#previous')
    const link=page.url()
    assert.match(link,/#scene-view\?at=/)
    const anchor=Math.floor(Number(new URLSearchParams(link.split('?')[1]).get('at'))/1800)*1800
    await page.waitForFunction(t=>Number(document.querySelector('#scene img').dataset.observedAt)===t,anchor)
    const stamp=String(anchor)
    await page.screenshot({path:'dist/scene-desktop.png'})
    await page.setViewportSize({width:390,height:844})
    await page.reload()
    await page.waitForSelector('.immersive #scene img')
    assert.equal(await page.getAttribute('#scene img','data-observed-at'),stamp)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.screenshot({path:'dist/scene-mobile.png'})
    await page.click('#sceneBack')
    await page.waitForSelector('#chart')
    assert.equal(await page.getAttribute('#scene img','data-observed-at'),stamp)
    await page.click('#latest')
    await page.locator('.windDetail').screenshot({path:'dist/wind-detail.png'})
    await page.click('#scene')
    await page.waitForSelector('.immersive')
    await page.waitForFunction(()=>document.querySelector('#scene img').dataset.illumination==='daylight')
    await page.waitForTimeout(200)
    await page.evaluate(()=>{
      window.art=document.querySelector('#scene img')
      window.changes=[]
      new MutationObserver(()=>changes.push(art.dataset.observedAt))
        .observe(art,{attributes:true,attributeFilter:['data-observed-at']})
      window.scrub=steps=>{
        const cursor=document.querySelector('#cursor')
        for(const offset of steps){
          cursor.value=cursor.max-offset
          cursor.dispatchEvent(new Event('input'))
        }
      }
      scrub([2,45,11,1])
    })
    await page.waitForFunction(t=>Number(art.dataset.observedAt)===t,anchor)
    await page.evaluate(()=>scrub([2,1,2]))
    await page.waitForTimeout(220)
    assert.deepEqual(await page.evaluate(()=>changes),[stamp])
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.scene-light'),'::after').transitionDuration),'0s')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.evaluate(()=>scrub([72]))
    await page.waitForFunction(()=>art.dataset.illumination==='night')
    assert(await page.evaluate(()=>art===document.querySelector('#scene img')))
    assert.notEqual(await page.evaluate(()=>getComputedStyle(document.querySelector('.scene-light'),'::after').transitionDuration),'0s')
    await page.waitForTimeout(750)
    await page.screenshot({path:'dist/scene-night.png'})
    console.log('Scene navigation, replay, coalescing and motion passed')
  }finally{await browser.close()}
}
check().catch(error=>{console.error(error);process.exitCode=1})
