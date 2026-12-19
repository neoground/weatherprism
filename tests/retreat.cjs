const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function check(){
 const b=await launch()
 try{
 const p=await b.newPage({viewport:{width:1100,height:910},serviceWorkers:'block'})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 const d=JSON.parse(fs.readFileSync('dist/fixture/data/current.json'))
 const base='http://127.0.0.1:19832/'
 let files=[]
 await p.route(base+'**',r=>{
   const name=r.request().url().slice(base.length)||'index.html'
   if(name.endsWith('.webp'))files.push(name)
   return name==='data/current.json'?r.fulfill({json:d}):r.fulfill({path:'dist/preview/'+name})
 })
 const rows=d.times.map((t,i)=>i).slice(-5)
 let i=0
 d.series.snowDepth=d.times.map(()=>0)
 d.sensors.snowDepth={label:'Snow depth',unit:'mm',kind:'depth',digits:1}
 d.order.push('snowDepth')
 Object.assign(d.preferences,{hemisphere:'north',climate_profile:'temperate'})
 for(const [season,month] of [['winter',0],['snowy-winter',0],['spring',3],['summer',6],['autumn',9]])
 for(const loc of ['cottage','meadow','lakeside'])for(const light of ['day','twilight','night']){
   const rate=[0,.3,13,3,0,0,16,2,0][i%9]
   const snowy=season==='snowy-winter'
   const end=Date.UTC(2026,month,11,12)/1000
   const shift=10800*['cottage','meadow','lakeside'].indexOf(loc)
   d.times=d.times.map(t=>t-(d.times.at(-1)-Math.floor(end/32400)*32400)+shift)
   for(const j of rows){
     d.sky.positions[j][0]={day:26,twilight:-3,night:-22}[light]
     Object.assign(d.series.windSpeed,{[j]:7})
     if(!i)d.series.windSpeed[j]=d.series.windGust[j]=0
     d.series.windDir[j]=255
     d.series.rainRate[j]=rate
     d.series.rain[j]=rate/6
     d.series.snowDepth[j]=snowy?45:0
     d.series.outTemp[j]=snowy||i===3?-4:7
     d.series.dewpoint[j]=0
     if(i===4){d.series.windSpeed[j]=1;d.series.outHumidity[j]=98;d.series.dewpoint[j]=6.5}
   }
   files=[]
   if(i)await p.reload();else await p.goto(base+'#scene-view')
   await p.waitForSelector('#scene[data-running=true]')
   assert(files.includes('scenery/robins-retreat/rr-'+loc+'-'+season+'-'+light+'.webp'))
   assert.equal(files.length,2)
   if(i===0 || i===9){
     // Exercise the real app at zero wind, independently of Robin and rain.
     const sample=()=>p.evaluate(()=>{
       const c=document.querySelector('#scene canvas'),ctx=c.getContext('2d')
       return [[234,15],[476,96],[367,86],[344,26]].map(([x,y])=>
         ctx.getImageData(x*c.width/560,y*c.height/315,15,12).data.reduce((a,b)=>a+b,0))
     })
     const before=await sample()
     await p.waitForTimeout(730)
     const after=await sample()
     for(const [j,name] of ['smoke','feeder','sky','branches'].entries())
       if(!i && j>0)assert.equal(before[j],after[j],name)
       else assert.notEqual(before[j],after[j],name)
   }
   await p.locator('#scene').screenshot({path:'dist/rr-'+i+'.jpg'})
   i++
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForSelector('#scene[data-running=false]')
 await p.evaluate(()=>localStorage.setItem('weatherprism:/',JSON.stringify({scene_mode:'animated'})))
 for(const mode of ['static','none']){
   d.preferences.scene_mode=mode
   files=[]
   await p.reload()
   await p.waitForSelector('#cursor')
   await p.click('#settings')
   assert.equal(await p.inputValue('#pref-scene_mode'),mode)
   if(mode==='none')assert.equal(files.length,0)
 }
 assert.deepEqual(errors,[])
 console.log('45 variants, lazy assets, motion and mode limits passed')
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
