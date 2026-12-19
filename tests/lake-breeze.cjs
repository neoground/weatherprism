// Production bundle and canonical input at 3.2 km/h sustained, gusting to 8.
// Measure change in the open lake over 700 ms. This is a motion guard,
// not a perceptual quality score. tests/lake.cjs isolates the pier and calm.
const assert=require('node:assert/strict')
const launch=require('./launch.cjs')
;(async()=>{const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1100,height:910},serviceWorkers:'block'})
 p.setDefaultTimeout(9000)
 const base='http://127.0.0.1:19832/'
 const d=require(process.cwd()+'/dist/fixture/data/current.json')
 await p.route(base+'**',r=>{
   const name=r.request().url().slice(base.length).split('?')[0]||'index.html'
   return name==='data/current.json'?r.fulfill({json:d}):r.fulfill({path:'dist/preview/'+name})
 })
 d.order.push('snowDepth');d.sensors.snowDepth={label:'Snow depth',unit:'mm',kind:'depth',digits:1}
 Object.assign(d.preferences,{hemisphere:'north',climate_profile:'temperate',scene_wildlife:false})
 for(const [month,season] of [[0,'winter'],[1,'snowy-winter'],[3,'spring'],[6,'summer'],[9,'autumn']]){
   const seed=Math.floor(Date.UTC(2026,month,11)/32400000)*3+2
   d.times=d.times.map(t=>t-d.times.at(-1)+seed*10800)
   d.series.snowDepth=d.times.map(()=>month===1?10:0)
   for(let j=d.times.length-25;j<d.times.length;j++){
    for(const [k,value] of Object.entries({outTemp:5,windSpeed:3.2/3.6,windGust:8/3.6,windDir:270,dewpoint:0,outHumidity:56,rain:0,rainRate:0}))d.series[k][j]=value
    d.sky.positions[j][0]=22
   }
   await p.goto(base+'?'+month)
   for(const large of [false,true]){
    if(large)await p.click('#scene')
    await p.waitForSelector('#scene[data-running=true] img')
    await p.waitForTimeout(330)
    const result=await p.evaluate(async()=>{
     const c=document.querySelector('#scene canvas'),ctx=c.getContext('2d')
     const sample=()=>ctx.getImageData(c.width*315/560,c.height*175/315,c.width*70/560,c.height*39/315).data
     const a=sample();await new Promise(r=>setTimeout(r,700));const z=sample()
     return [c.width,a.reduce((s,n,i)=>s+Math.abs(n-z[i]),0)/a.length]
    })
    const asset=await p.locator('#scene img').getAttribute('src')
    assert.equal(asset,'./scenery/robins-retreat/rr-lakeside-'+season+'-day.webp')
    console.log(season,large?'expanded':'overview',...result)
    assert(result[1]>1,'Expected visible changes in open water')
    if(!month)await p.locator('#scene').screenshot({path:'dist/lake-breeze-'+(large?'large':'small')+'.jpg'})
   }
 }
}finally{await b.close()}})()
