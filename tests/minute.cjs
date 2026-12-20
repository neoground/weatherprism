// Expand the ten-minute fixture for rendering measurements only.
const launch=require('./launch.cjs')
const fs=require('node:fs')
const assert=require('node:assert/strict')
async function measure(){
 const d=JSON.parse(fs.readFileSync('dist/fixture/data/current.json'))
 d.times=d.times.flatMap(t=>Array.from({length:10},(_,i)=>t-540+i*60))
 d.durations=d.times.map(()=>60)
 for(const [k,v] of Object.entries(d.series))d.series[k]=v.flatMap(x=>Array(10).fill(x))
 d.series.outTemp=d.series.outTemp.map((x,i)=>x==null?null:x+(i%2?.2:0))
 d.series.rain=d.times.map((_,i)=>i===d.times.length-31?.3:0)
 d.series.rainRate=d.series.rain.map(x=>x*60)
 delete d.sky
 d.demo=false
 d.preferences.scene_mode='animated'
 const b=await launch()
 try{
  const p=await b.newPage({locale:'en-GB',viewport:{width:1440,height:960},serviceWorkers:'block',reducedMotion:'reduce'})
  const url='http://127.0.0.1:19071/'
  await p.route(url+'**',r=>{
   const name=r.request().url().slice(url.length)||'index.html'
   return name==='data/current.json'?r.fulfill({json:d}):r.fulfill({path:'dist/preview/'+name})
  })
  await p.goto(url)
  await p.waitForSelector('.plot')
  const cursor=async()=>Number(await p.inputValue('#cursor'))
  const end=await cursor()
  await p.click('#previous')
  assert.equal(await cursor(),end-1)
  await p.click('#previous',{modifiers:['Shift']})
  assert.equal(await cursor(),end-6)
  await p.press('#cursor','ArrowRight')
  assert.equal(await cursor(),end-5)
  await p.click('#next',{modifiers:['Shift']})
  assert.equal(await cursor(),end)
  await p.click('[data-hours="168"]')
  console.log(await p.evaluate(()=>{
   const slider=document.querySelector('#cursor'),ms=[]
   for(let i=0;i<8;i++){
    const start=performance.now()
    slider.value=slider.max-1-i
    slider.dispatchEvent(new Event('input'))
    document.body.getBoundingClientRect()
    ms.push(performance.now()-start)
   }
   return {svgNodes:document.querySelectorAll('svg *').length,medianMs:(ms.sort((a,b)=>a-b)[3]+ms[4])/2,ticks:[...document.querySelectorAll('.plot text')].map(t=>t.textContent)}
  }))
  assert.equal(await p.locator('.plot').count(),1)
  await p.click('#latest')
  await p.selectOption('#metric','rain')
  await p.waitForSelector('#scene img')
  await p.screenshot({path:'dist/minute.png'})
  await p.click('#chart summary')
  await p.waitForSelector('.pager input')
  await p.locator('.pager input').press('Home')
  assert.equal(await p.locator('#chart tbody tr').count(),48)
  await p.click('[data-step=selected]')
  await p.waitForSelector('#chart tr[aria-current]')
  await p.locator('#chart details').screenshot({path:'dist/minute-table.png'})
  await p.click('#chart summary')
  for(const [selector,tip,fraction,label] of [
    ['.plot','#graphic output',1-30/10080,/0.30 mm/],
    ['.rain .spark','.sparkTip',1-30/360,/18.0 mm/],
    ['.rainDetail svg:not(.icon)','.rainDetail output',1-30/1440,/0.30 mm/]
  ]){
   const graph=p.locator(selector).first()
   await graph.scrollIntoViewIfNeeded()
   // A pending scroll event dismisses the floating tooltip. Let it settle before hover.
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   const box=await graph.boundingBox()
   const left=selector==='.plot'?56:selector.includes('spark')?box.width*2/170:0
   const right=selector==='.plot'?13:left
   await p.mouse.move(box.x+left+fraction*(box.width-left-right)-4,box.y+box.height/2)
   assert.match(await p.textContent(tip),label)
  }
 }finally{await b.close()}
}
measure()
