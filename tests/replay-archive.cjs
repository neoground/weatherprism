// Retire an archive year while the user is in replay, as a new report would.
const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function check(){
 const b=await launch()
 try{
  for(const view of ['archive','climate']){
   const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
   const base='http://127.0.0.1:19832/'
   const manifest=JSON.parse(fs.readFileSync('dist/preview/data/current.json'))
   const year=Object.keys(manifest.archive.years).sort().at(-1)
   const retired='year-'+'0'.repeat(64)+'.json'
   let missing=0,updates=0
   await p.route(base+'**',r=>{
     const file=r.request().url().slice(base.length)||'index.html'
     if(file.endsWith(retired)){missing++;return r.fulfill({status:404})}
     if(file==='data/current.json'){
       const next=structuredClone(manifest)
       if(!missing)next.archive.years[year]=retired
       else updates++
       return r.fulfill({json:next})
     }
     return r.fulfill({path:'dist/preview/'+file})
   })
   await p.goto(base)
   await p.click('#dates button:nth-child(2)')
   const cursor=await p.inputValue('#cursor')
   await p.waitForSelector('a.lunar')
   await p.screenshot({path:'dist/overview-mobile-review.png',fullPage:true})
   await p.click('nav a[href="#'+view+'"]')
   await p.waitForSelector('#atlas .atlasHead',{timeout:15000})
   assert(missing && updates)
   assert.equal(await p.inputValue('#cursor'),cursor)
   if(view==='climate'){
     assert.equal(await p.locator('.heat .yearLabel').first().textContent(),year)
     assert.match(await p.locator('.yearBars button').first().textContent(),new RegExp(year))
     const stat=p.locator('select[aria-label="Monthly statistic"]')
     await stat.selectOption('low')
     const low=await p.locator('.heat').innerText()
     await stat.selectOption('high')
     assert.notEqual(await p.locator('.heat').innerText(),low)
     await p.locator('.climatePair').screenshot({path:'dist/climate-mobile-review.png'})
   }
   await p.close()
   console.log(view,'recovered during replay')
  }
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
