const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
  try{
    const page=await browser.newPage()
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL('dist/WeatherPrism.html').href+'#climate')
    const lens=page.locator('.climateLens')
    await lens.waitFor()
    await page.selectOption('[aria-label="Report year"]','2024')
    await page.selectOption('[aria-label="Report month"]','4')
    assert.match(await lens.innerText(),/27 \/ 30/)
    assert.match(await lens.innerText(),/Comparison unavailable/)
    await page.selectOption('[aria-label="Report month"]','2')
    assert.match(await lens.innerText(),/29 \/ 29/)
    assert.equal(await lens.locator('.clWind svg').count(),1)
    await lens.locator('summary').first().click()
    const before=await lens.innerText()
    await lens.locator('details select').first().selectOption('15')
    assert.notEqual(await lens.innerText(),before)
    await lens.locator('summary').first().click()
    for(const width of [1440,768,390]){
      for(const colorScheme of ['light','dark']){
        await page.setViewportSize({width,height:900})
        await page.emulateMedia({colorScheme,reducedMotion:'reduce'})
        await lens.screenshot({path:`dist/lens-${width}-${colorScheme}.png`})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      }
    }
    await lens.locator('.lensHead button').click()
    await page.waitForSelector('#month')
    assert.equal(await page.inputValue('#month'),'2')
    assert.equal(await page.inputValue('#year'),'2024')
    assert.deepEqual(errors,[])
    console.log('Climate reports, incomplete and leap months, degree bases and archive drill-down passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
