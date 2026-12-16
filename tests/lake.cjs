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
  async function measure(speed){
   return p.evaluate(async speed=>{
    for(const id of ['speed','gust']){
      const slider=document.getElementById(id)
      slider.value=speed
      slider.dispatchEvent(new Event('input',{bubbles:true}))
    }
    const canvas=document.querySelector('#scene canvas')
    const sample=()=>canvas.getContext('2d').getImageData(canvas.width*.5,canvas.height*.49,150,80).data
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    await wait(300)
    const a=sample()
    await wait(750)
    const b=sample()
    return a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
   },speed)
  }
  const calm=await measure(0), windy=await measure(13)
  console.log({calm,windy})
  assert(calm>1,"Calm reflections must remain visible")
  assert(windy>calm*1.5)
  await p.locator('#frame').screenshot({path:'dist/lake-wind.jpg'})
  await p.click('text=Heavy snow')
  await p.waitForFunction(()=>document.querySelector('#scene img').src===document.getElementById('rr-lakeside-snowy-winter-day.webp').content)
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
