const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')

async function test(){
 const browser=await launch()
 try{
  const p=await browser.newPage({locale:'en-US',timezoneId:'America/New_York',viewport:{width:1440,height:1000}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.goto(pathToFileURL(path.resolve('dist/WeatherPrism.html')).href)
  await p.waitForSelector('.primary')
  // Tick spacing is chosen in display units. Compare the same physical
  // curve after normalizing the independently rounded axis limits.
  const points=()=>p.locator('.plot path[stroke-linejoin]').evaluate(el=>{
    const xy=[...el.getAttribute('d').matchAll(/[ML]([.0-9]+) ([.0-9]+)/g)]
    const ys=xy.map(m=>+m[2]),low=Math.min(...ys),span=Math.max(...ys)-low
    return xy.map((m,i)=>[+m[1],(ys[i]-low)/span])
  })
  const select=(key,value)=>p.selectOption('#pref-'+key,value)
  assert.match(await p.innerText('.primary'),/56\.4.*°F/)
  await p.click('#settings')
  assert.equal(await p.inputValue('#pref-language'),'auto')
  assert.equal(await p.inputValue('#pref-preset'),'auto')
  await select('preset','metric')
  await p.keyboard.press('Escape')
  const initial=await points()
  await p.click('#settings')
  await select('language','de')
  await select('preset','us')
  await p.screenshot({path:'dist/preferences-de.png'})
  await p.keyboard.press('Escape')
  const converted=await points()
  assert.equal(converted.length,initial.length)
  assert.ok(initial.length>1)
  converted.forEach(([x,y],i)=>{
    assert.equal(x,initial[i][0])
    assert.ok(Math.abs(y-initial[i][1])<.003)
  })
  assert.equal(await p.getAttribute('html','lang'),'de')
  assert.match(await p.innerText('.primary'),/56,4.*°F/)
  assert.match(await p.innerText('.rain'),/0,268.*in/)
  assert.match(await p.innerText('.pressureDetail'),/inHg/)
  assert.match(await p.textContent('#metric'),/Teichtemperatur/)
  assert.match(await p.textContent('#metric'),/Boden · 10 cm/)
  assert.match(await p.innerText('time'),/14:00/)
  await p.reload()
  await p.waitForSelector('.primary')
  assert.match(await p.innerText('.primary'),/56,4.*°F/)
  for(const [name,selector] of [['overview','.primary'],['observations','.rose'],['archive','#archiveKey'],['climate','.heat'],['almanac','.lunar'],['station','table']]){
    await p.click('nav a[href="#'+name+'"]')
    await p.waitForSelector(selector)
    await p.screenshot({path:'dist/de-'+name+'.png',fullPage:true})
    fs.writeFileSync('dist/de-'+name+'.txt',await p.innerText('body'))
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),1440)
  }
  await p.click('nav a[href="#overview"]')
  await p.waitForSelector('.primary')
  for(const width of [390,768,1024]){
    await p.setViewportSize({width,height:900})
    await p.emulateMedia({colorScheme:'dark'})
    await p.waitForTimeout(250)
    await p.screenshot({path:'dist/de-'+width+'.png',fullPage:true})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  await p.setViewportSize({width:390,height:844})
  await p.click('#settings')
  await p.screenshot({path:'dist/preferences-mobile.png'})
  await select('clock','12')
  await select('region','en-US')
  await select('temperature','K')
  await select('speed','kn')
  await select('pressure','kPa')
  await p.keyboard.press('Escape')
  assert.match(await p.innerText('time'),/02:00.*PM/)
  assert.match(await p.innerText('.primary'),/286\.72.*K/)
  assert.match(await p.innerText('.pressureDetail'),/kPa/)
  assert.match(await p.innerText('.wind'),/kn/)
  await p.click('#settings')
  await p.click('#resetPrefs')
  await p.keyboard.press('Escape')
  assert.equal(await p.getAttribute('html','lang'),'en')
  assert.match(await p.innerText('.primary'),/56\.4.*°F/)
  await p.click('#settings')
  await select('preset','aviation')
  for(const [field,value] of Object.entries({temperature:'°C',speed:'kn',pressure:'hPa',rain:'mm',height:'ft',distance:'nmi'}))
    assert.equal(await p.inputValue('#pref-'+field),value)
  await p.keyboard.press('Escape')
  assert.match(await p.innerText('.wind'),/kn/)
  assert.match(await p.innerText('.primary'),/13\.6.*°C/)
  await p.reload()
  await p.waitForSelector('.primary')
  assert.match(await p.innerText('.wind'),/kn/)
  await p.click('#settings')
  assert.equal(await p.inputValue('#pref-preset'),'aviation')
  await select('region','de-DE')
  assert.equal(await p.inputValue('#pref-speed'),'kn')
  await select('pressure','inHg')
  assert.equal(await p.inputValue('#pref-preset'),'custom')
  await select('preset','auto')
  assert.equal(await p.inputValue('#pref-speed'),'km/h')
  assert.equal(await p.inputValue('#pref-pressure'),'hPa')
  await select('region','en-US')
  assert.equal(await p.inputValue('#pref-preset'),'auto')
  assert.equal(await p.inputValue('#pref-temperature'),'°F')
  await p.keyboard.press('Escape')
  await p.setViewportSize({width:1440,height:960})
  await p.emulateMedia({colorScheme:'light'})
  await p.click('#settings')
  await select('language','de')
  await select('preset','european')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#scene img')
  await p.screenshot({path:'dist/de-metric.png'})
  await p.click('#previous')
  const replay=await p.inputValue('#cursor')
  await p.click('#settings')
  await select('language','en')
  await select('region','de-DE')
  await p.keyboard.press('Escape')
  assert.equal(await p.inputValue('#cursor'),replay)
  assert.match(await p.innerText('.primary'),/\d,\d.*°C/)
  // French ships as a discovered pack, independent of regional formats.
  await p.click('#settings')
  assert.equal(await p.textContent('#pref-language option[value="fr"]'),'Français')
  await select('region','language')
  await select('language','fr')
  await p.keyboard.press('Escape')
  const checkFrench=async page=>{
    assert.equal(await page.getAttribute('html','lang'),'fr')
    assert.equal(await page.innerText('nav a[href="#overview"]'),'Vue d’ensemble')
    assert.match(await page.innerText('.primary'),/\d,\d.*°C/)
  }
  await checkFrench(p)
  assert.equal(await p.inputValue('#cursor'),replay)
  await p.reload()
  await p.waitForSelector('.primary')
  await checkFrench(p)
  await p.setViewportSize({width:390,height:844})
  for(const [name,selector] of [['overview','.primary'],['observations','.rose'],['archive','#archiveKey'],['climate','.heat'],['almanac','.lunar'],['station','table']]){
    await p.click('nav a[href="#'+name+'"]')
    await p.waitForSelector(selector)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
  }
  const frenchBrowser=await browser.newPage({locale:'fr-CA'})
  try{
    await frenchBrowser.goto(pathToFileURL(path.resolve('dist/WeatherPrism.html')).href)
    await frenchBrowser.waitForSelector('.primary')
    await frenchBrowser.click('#settings')
    assert.equal(await frenchBrowser.inputValue('#pref-language'),'auto')
    assert.equal(await frenchBrowser.inputValue('#pref-speed'),'m/s')
    await frenchBrowser.keyboard.press('Escape')
    await checkFrench(frenchBrowser)
  }finally{await frenchBrowser.close()}
  for(const [code,locale,packLocale,name,overview,preferences] of [
    ['es','es-MX','es-ES','Español','Resumen','Preferencias'],
    ['pt','pt-BR','pt-PT','Português','Visão geral','Preferências'],
    ['it','it-CH','it-IT','Italiano','Panoramica','Preferenze'],
    ['pl','pl-PL','pl-PL','Polski','Przegląd','Ustawienia']
  ]){
    const localized=await browser.newPage({locale,viewport:{width:390,height:844}})
    const pageErrors=[]
    localized.on('pageerror',error=>pageErrors.push(error.message))
    const selectLanguage=async value=>{
      await localized.click('#settings')
      await localized.selectOption('#pref-language',value)
      await localized.keyboard.press('Escape')
    }
    const checkLanguage=async regional=>{
      assert.equal(await localized.getAttribute('html','lang'),code)
      assert.equal(await localized.innerText('nav a[href="#overview"]'),overview)
      assert.equal((await localized.innerText('#settings')).trim(),preferences)
      assert.match(await localized.innerText('.primary'),/°C/)
      assert.ok((await localized.innerText('.primary')).includes(new Intl.NumberFormat(regional).format(13.6)))
      assert.doesNotMatch(await localized.textContent('#creditsText'),/^Powered by/)
    }
    try{
      await localized.goto(pathToFileURL(path.resolve('dist/WeatherPrism.html')).href)
      await localized.waitForSelector('.primary')
      assert.equal(await localized.textContent('#pref-language option[value="'+code+'"]'),name)
      await selectLanguage(code)
      await checkLanguage(packLocale)
      await selectLanguage('auto')
      await checkLanguage(locale)
      for(const [page,selector] of [['overview','.primary'],['observations','.rose'],['archive','#archiveKey'],['climate','.heat'],['almanac','.lunar'],['station','table']]){
        await localized.click('nav a[href="#'+page+'"]')
        await localized.waitForSelector(selector)
        assert.equal(await localized.evaluate(()=>document.documentElement.scrollWidth),390,code+' '+page+' mobile overflow')
      }
      assert.deepEqual(pageErrors,[])
    }finally{await localized.close()}
  }
  // Real browser country presets, plus ordered language preferences and English fallback.
  for(const [tags,code,temp,speed,height] of [
    [['en-GB'],'en','°C','mph','m'],
    [['de-DE'],'de','°C','km/h','m'],
    [['pl-PL'],'pl','°C','km/h','m'],
    [['ja-JP','es-ES','en-US'],'es','°C','km/h','m'],
    [['nl-NL'],'en','°C','km/h','m'],
    [['ja-JP'],'en','°C','m/s','m']
  ]){
    const fresh=await browser.newPage({locale:tags[0]})
    try{
      await fresh.addInitScript(tags=>Object.defineProperty(navigator,'languages',{get:()=>tags}),tags)
      await fresh.goto(pathToFileURL(path.resolve('dist/WeatherPrism.html')).href)
      await fresh.waitForSelector('.primary')
      assert.equal(await fresh.getAttribute('html','lang'),code)
      for(const [field,value] of Object.entries({preset:'auto',temperature:temp,speed,height}))
        assert.equal(await fresh.inputValue('#pref-'+field),value)
    }finally{await fresh.close()}
  }
  // The station language must work even before any observations exist.
  const empty={schemaVersion:2,station:'Empty fixture',timeZone:'Europe/Berlin',
    times:[],durations:[],order:[],sensors:{},series:{},preferences:{language:'de',preset:'aviation'}}
  const preview=fs.readFileSync('dist/WeatherPrism.html','utf8')
  const sample=/("data:application\/json;base64,)[A-Za-z0-9+/=]+(")/
  assert.match(preview,sample)
  const emptyFile='dist/locale-empty.html'
  fs.writeFileSync(emptyFile,preview.replace(sample,(_,start,end)=>start+Buffer.from(JSON.stringify(empty)).toString('base64')+end))
  const emptyPage=await browser.newPage({locale:'en-GB'})
  try{
    await emptyPage.goto(pathToFileURL(path.resolve(emptyFile)).href)
    await emptyPage.waitForFunction(()=>document.documentElement.lang==='de')
    assert.equal(await emptyPage.textContent('#status'),'Keine veröffentlichten Messwerte vorhanden.')
    await emptyPage.click('#settings')
    assert.equal(await emptyPage.inputValue('#pref-preset'),'aviation')
    assert.equal(await emptyPage.inputValue('#pref-height'),'ft')
    await emptyPage.selectOption('#pref-language','it')
    await emptyPage.keyboard.press('Escape')
    assert.equal(await emptyPage.getAttribute('html','lang'),'it')
    assert.equal(await emptyPage.textContent('#status'),'Non sono disponibili osservazioni pubblicate.')
    await emptyPage.click('#settings')
    await emptyPage.selectOption('#pref-language','pl')
    await emptyPage.keyboard.press('Escape')
    assert.equal(await emptyPage.getAttribute('html','lang'),'pl')
    assert.equal(await emptyPage.textContent('#status'),'Brak opublikowanych pomiarów.')
  }finally{await emptyPage.close()}
  assert.deepEqual(errors,[])
  console.log('Localized navigation, presets, geometry, overrides, persistence and language detection passed')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
