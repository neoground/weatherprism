// Test the compiled preview with a local axe-core install. No injected code ships.
const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

async function audit(){
  const browser=await launch()
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    page.setDefaultTimeout(10000)
    await page.goto(pathToFileURL('dist/WeatherPrism.html').href)
    await page.waitForSelector('.primary')
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
    await page.evaluate(()=>document.fonts.ready)
    await page.click('nav a[href="#observations"]')
    await page.waitForSelector('.rose')
    await page.focus('.skip')
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'content')
    assert.equal(new URL(page.url()).hash,'#observations')
    await page.focus('#cursor')
    const value=()=>page.getAttribute('#cursor','aria-valuetext')
    const initial=await value()
    assert.match(initial,/2026.* · .+ · .+/)
    await page.keyboard.press('ArrowLeft')
    assert.notEqual(await value(),initial)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'cursor')
    await page.click('#latest')
    let failures=0
    for(const [width,colorScheme] of [[1280,'light'],[390,'dark']]){
      await page.setViewportSize({width,height:900})
      await page.emulateMedia({colorScheme})
      for(const [view,selector] of Object.entries({
        overview:'.primary',observations:'.rose',archive:'#month',climate:'.climateLens',
        almanac:'.skyDetails',station:'.telemetry',preferences:'dialog[open]'
      })){
        if(view==='preferences')await page.click('#settings')
        else await page.click('nav a[href="#'+view+'"]')
        await page.waitForSelector(selector)
        if(view==='almanac')await page.click('.skyDetails summary')
        const result=await page.evaluate(async()=>{
          const {violations,incomplete}=await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
            resultTypes:['violations','incomplete']
          })
          return {manual:incomplete.map(v=>v.id),issues:violations.map(v=>({
            rule:v.id,count:v.nodes.length,target:v.nodes[0].target,reason:v.nodes[0].failureSummary
          }))}
        })
        console.log(width,view,JSON.stringify(result))
        failures+=result.issues.length
        if(view==='preferences')await page.keyboard.press('Escape')
      }
    }
    assert.equal(failures,0,'Review axe violations above')
  }finally{await browser.close()}
}
audit().catch(error=>{console.error(error);process.exitCode=1})
