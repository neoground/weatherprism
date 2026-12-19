const assert=require('node:assert/strict')
const launch=require('./launch.cjs')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
async function run(){
 const browser=await launch()
 try{
  const p=await browser.newPage({locale:'en-GB',viewport:{width:1600,height:960},serviceWorkers:'block',timezoneId:'Pacific/Auckland'})
  p.setDefaultTimeout(7500)
  const base='http://127.0.0.1:19832/'
  const data=JSON.parse(fs.readFileSync('dist/fixture/data/current.json'))
  const end=data.times.at(-1)
  data.times=data.times.map(t=>Date.UTC(2026,11,21,23)/1000+t-end)
  data.timeZone='Europe/London'
  data.sky=JSON.parse(execFileSync('python',['-c',`import sys,json
sys.path.insert(0,'bin')
from user.weatherprism.sky import almanac
print(json.dumps(almanac(json.load(sys.stdin),'Europe/London',52,0)))`],{input:JSON.stringify(data.times)}))
  delete data.ephemeris
  await p.route(base+'**',r=>{
    const file=r.request().url().slice(base.length)||'index.html'
    return file==='data/current.json'?r.fulfill({json:data}):r.fulfill({path:'dist/preview/'+file})
  })
  await p.goto(base+'#almanac')
  assert.match(await p.innerText('.todayNote'),/Winter solstice/)
  await p.click('#dates button[title="16 Dec 2026"]')
  assert.match(await p.innerText('.astroSoon'),/In 5 days/i)
  await p.click('#dates button[title="21 Dec 2026"]')
  await p.waitForSelector('.todayNote')
  assert.match(await p.innerText('.nightNotes'),/Ursids/)
  await p.locator('.sky').screenshot({path:'dist/solstice.png'})
  await p.setViewportSize({width:390,height:844})
  await p.emulateMedia({colorScheme:'dark'})
  await p.click('#settings')
  await p.selectOption('#pref-language','de')
  await p.keyboard.press('Escape')
  assert.match(await p.innerText('.todayNote'),/Wintersonnenwende/)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.locator('.sky').screenshot({path:'dist/solstice-mobile.png'})
  console.log('Station-day countdown, past event, local showers and mobile German passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
