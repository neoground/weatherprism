const assert=require('node:assert/strict')
const fs=require('node:fs')
const launch=require('./launch.cjs')
async function run(){
 const browser=await launch()
 try{
  const base='http://127.0.0.1:19832/garden/'
  const data=JSON.parse(fs.readFileSync('dist/preview/data/current.json'))
  const media=[]
  const unavailable=new Set()
  let hold=true,broken=false
  const serve=p=>p.route(base+'**',async r=>{
    const f=r.request().url().slice(base.length).split('?')[0]||'index.html'
    if(f==='data/current.json')return r.fulfill({json:data})
    if(f.startsWith('data/archive/')){
      while(hold)await new Promise(resolve=>setTimeout(resolve,80))
      if(broken)return r.fulfill({status:404})
    }
    if(['camera.jpg','photo.jpg'].includes(f)){
      media.push(f)
      if(unavailable.has(f))return r.fulfill({status:404})
      return r.fulfill({path:'dist/preview/scenery/robins-retreat/rr-meadow-summer-day.webp'})
    }
    return r.fulfill({path:'dist/preview/'+f})
  })
  const raw=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  await serve(raw)
  await raw.goto(base)
  assert.equal(await raw.locator('#snapshot time').count(),2)
  assert.equal(await raw.locator('#snapshot a').first().getAttribute('href'),'./data/current.json')
  await raw.screenshot({path:'dist/raw.png'})
  await raw.close()
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844},locale:'de-DE'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await serve(p)
  Object.assign(data.preferences,{language:'de',title_en:'Visitor',location_de:'Hügel',profile_note_en:'An orchard <em>station</em>',
    profile_label_de:'Mehr',profile_url:'info.html',profile_photo:'photo.jpg',profile_alt_en:'Meadow'})
  await p.goto(base+'#archive')
  await p.waitForSelector('.historyWait')
  assert.equal(await p.locator('#snapshot').count(),0)
  assert.match(await p.title(),/Visitor/)
  await p.screenshot({path:'dist/history-wait.png'})
  broken=true
  hold=false
  await p.waitForSelector('.historyWait[role=alert]')
  await p.screenshot({path:'dist/history-retry.png'})
  broken=false
  await p.focus('.historyWait button')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#archiveKey')
  assert.equal(media.length,0)
  await p.click('nav a[href="#station"]')
  await p.waitForSelector('#profile img')
  assert.equal(await p.locator('#profile img').getAttribute('alt'),'Meadow')
  assert.match(await p.innerText('#profile'),/<em>station/)
  assert.match(await p.innerText('#identity'),/Hügel/)
  await p.locator('#profile').screenshot({path:'dist/profile.png'})
  await p.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'})
  hold=true
  await p.click('#climateLink')
  await p.waitForSelector('.historyWait')
  assert.equal(await p.locator('.historyWait .trace').evaluate(el=>getComputedStyle(el).animationName),'none')
  await p.screenshot({path:'dist/climate-wait.png'})
  hold=false
  await p.waitForSelector('.heat')
  Object.assign(data.preferences,{profile_webcam:true,media:{Webcam:{source:'camera.jpg'}}})
  await p.goto(base+'?cam#station')
  await p.waitForSelector('#profile img')
  assert.equal(media.filter(x=>x==='camera.jpg').length,1)
  unavailable.add('camera.jpg')
  await p.goto(base+'?missing#station')
  await p.waitForSelector('#profile img[src*="photo.jpg"]')
  assert.equal(await p.locator('#profile img').getAttribute('alt'),'Meadow')
  unavailable.add('photo.jpg')
  delete data.preferences.media.Webcam
  await p.goto(base+'?broken#station')
  await p.waitForSelector('#profile figure div span')
  delete data.preferences.profile_photo
  const requests=media.length
  await p.goto(base+'?text#station')
  await p.waitForSelector('#profile p')
  assert.equal(await p.locator('#profile figure').count(),0)
  delete data.preferences.profile_note_en
  await p.goto(base+'?link#station')
  await p.waitForSelector('#profile a')
  assert.equal(await p.locator('#profile p').count(),0)
  assert.equal(media.length,requests)
  assert.deepEqual(errors,[])
  console.log('Raw station, slow and failed history, retry, localized photo and webcam passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
