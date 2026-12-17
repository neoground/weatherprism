const launch=require('./launch.cjs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

async function check(){
 const b=await launch()
 try{
  const p=await b.newPage({viewport:{width:1440,height:940}})
  await p.goto(pathToFileURL('dist/preview/scenery-lab.html').href)
  await p.selectOption('#place','lakeside')
  await p.selectOption('#light','twilight')
  await p.waitForFunction(()=>document.querySelector('#scene img')?.src===document.getElementById('rr-lakeside-winter-twilight.webp').content)
  // Isolate refraction from cloud shadows, Robin and celestial glints.
  await p.evaluate(()=>{
    const cloud=document.getElementById('cloud')
    cloud.value=0
    cloud.dispatchEvent(new Event('input',{bubbles:true}))
    document.getElementById('fx-mascot').click()
  })
  async function measure(speed){
   return p.evaluate(async speed=>{
    for(const id of ['speed','gust']){
      const slider=document.getElementById(id)
      slider.value=speed
      slider.dispatchEvent(new Event('input',{bubbles:true}))
    }
    const canvas=document.querySelector('#scene canvas')
    const points=[[305,169],[181,222],[218,211],[245,201],[180,189],[162,185]]
    const sample=()=>points.map(([x,y])=>canvas.getContext('2d')
      .getImageData(canvas.width*x/560,canvas.height*y/315,7,5).data)
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    await wait(300)
    const a=sample()
    await wait(750)
    const b=sample()
    return a.map((pixels,j)=>pixels.reduce((sum,v,i)=>sum+Math.abs(v-b[j][i]),0)/pixels.length)
   },speed)
  }
  const calm=await measure(0), windy=await measure(13)
  console.log({calm,windy})
  assert(calm.every(delta=>delta===0))
  assert(windy.slice(0,4).every(delta=>delta>0),'Open water and each post reflection should move')
  assert.deepEqual(windy.slice(4),[0,0],'Deck and post must remain fixed')
  await p.locator('#frame').screenshot({path:'dist/lake-wind.jpg'})
  await p.click('text=Heavy snow')
  await p.waitForFunction(()=>document.querySelector('#scene img').src===document.getElementById('rr-lakeside-snowy-winter-day.webp').content)
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
