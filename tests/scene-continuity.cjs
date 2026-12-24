const assert=require('node:assert/strict')
const launch=require('./launch.cjs')
const {readFileSync}=require('node:fs')
async function run(){
 const browser=await launch()
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce',serviceWorkers:'block'})
  page.setDefaultTimeout(8000)
  const data=JSON.parse(readFileSync('dist/fixture/data/current.json'))
  const base='http://127.0.0.1:19832/'
  const end=data.times.at(-1)
  data.times=data.times.map(t=>t-end+1791730800)
  data.series.windGust.fill(0)
  data.series.windSpeed.fill(0)
  await page.route(base+'**',r=>{
   const name=r.request().url().slice(base.length)||'index.html'
   return name==='data/current.json'?r.fulfill({json:data}):r.fulfill({path:'dist/preview/'+name})
  })
  await page.addInitScript(()=>{
   const sprites=new WeakSet()
   const original=CanvasRenderingContext2D.prototype.drawImage
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(image.src?.endsWith('/robin.webp'))sprites.add(this.canvas)
    if(sprites.has(image)){
     const {e,f}=this.getTransform()
     window.perch=[Math.round(560*e/this.canvas.width),Math.round(315*f/this.canvas.height)]
    }
    return original.call(this,image,...args)
   }
  })
  await page.goto(base)
  await page.waitForFunction(()=>window.perch)
  assert.equal(await page.locator('.strongGust').count(),0)
  const original=await page.evaluate(()=>{const pos=window.perch;window.perch=null;return pos})
  await page.locator('#hero').screenshot({path:'dist/perch-hero.png'})
  await page.click('#scene')
  await page.waitForSelector('.immersive')
  await page.waitForFunction(()=>window.perch)
  assert.deepEqual(await page.evaluate(()=>window.perch),original)
  await page.locator('#scene').screenshot({path:'dist/perch-expanded.png'})
  console.log('Same sprite coordinates in both views',original)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
