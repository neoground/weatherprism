// Use the packaged synthetic fixture only. Run after scripts/build.py.
const launch=require('../tests/launch.cjs')
const {pathToFileURL}=require('node:url')
const {mkdirSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const folder='docs/assets/screenshots'
async function main(){
 mkdirSync(folder,{recursive:true})
 const browser=await launch()
 try{
  const page=await browser.newPage({locale:'en-GB',timezoneId:'Europe/Berlin',reducedMotion:'reduce'})
  page.setDefaultTimeout(15000)
  const base=pathToFileURL('dist/WeatherPrism.html').href
  await page.goto(base)
  await page.waitForSelector('.primary')
  for(const [name,route,selector,width,height,color,offset] of [
   ['overview','overview','.primary',1440,1120,'dark',0],
   ['scene','scene-view','#scene img',1360,1040,'light',120],
   ['observations','observations','#metric',1280,980,'light',0],
   ['almanac','almanac','.sky',1280,1240,'dark',0],
   ['climate','climate','.climateLens',1440,1180,'light',0],
   ['mobile','overview','.primary',412,940,'light',0]
  ]){
   await page.setViewportSize({width,height})
   await page.emulateMedia({colorScheme:color})
   if(await page.isVisible('#cursor'))await page.locator('#cursor').evaluate((el,n)=>{
    el.value=Number(el.max)-n
    el.dispatchEvent(new Event('input',{bubbles:true}))
   },offset)
   await page.goto(base+'#'+route)
   await page.waitForSelector(selector)
   if(name==='observations')await page.selectOption('#metric','windSpeed')
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(650)
   await page.evaluate(()=>scrollTo(0,0))
   const file='dist/'+name+'.png'
   await page.screenshot({path:file,animations:'disabled'})
   execFileSync('convert',[file,'-quality','92',folder+'/'+name+'.webp'])
   if(name==='climate'||name==='almanac'){
    if(name==='almanac')await page.locator('summary.bodyLine').nth(5).click()
    const detail=page.locator(name==='climate'?'.heat':'section.ephemeris').first()
    await detail.screenshot({path:file})
    execFileSync('convert',[file,'-quality','92',folder+'/'+name+'-detail.webp'])
   }
   console.log(name)
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
