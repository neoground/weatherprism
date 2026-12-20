const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createServer}=require('node:http')
const launch=require('./launch.cjs')
async function run(){
 const files=new Map([['/projects/weather/demo.html','dist/WeatherPrism.html'],
  ['/projects/weather/lab.html','dist/preview/scenery-lab.html']])
 const server=createServer((req,res)=>{
  if(!files.has(req.url))return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'text/html'}).end(readFileSync(files.get(req.url)))
 })
 const browser=await launch()
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!files.has(new URL(r.url()).pathname))errors.push(r.url())})
  await p.goto(base+'/projects/weather/demo.html#climate')
  await p.waitForSelector('.climateLens')
  assert(await p.evaluate(async()=> (await (await fetch(document.querySelector('#sample').href)).json()).demo))
  assert.equal((await p.context().serviceWorkers()).length,0)
  await p.goto(base+'/projects/weather/lab.html')
  await p.click('text=Flower visitors')
  await p.selectOption('#season','summer')
  await p.selectOption('#place','cottage')
  await p.waitForFunction(()=>document.querySelector('#scene img').src===document.getElementById('rr-cottage-summer-day.webp').content)
  await p.waitForTimeout(1000)
  await p.locator('#scene').screenshot({path:'dist/cottage-check.png'})
  assert.deepEqual(errors,[])
  console.log('Both standalone files run under a nested URL without secondary HTTP requests')
 }finally{server.close();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
