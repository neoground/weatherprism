// Simulate repeated successful generations with identical readings, over loopback HTTP.
const {chromium}=require('playwright')
const fs=require('node:fs'), http=require('node:http'), assert=require('node:assert/strict')
const crypto=require('node:crypto')
const manifest=JSON.parse(fs.readFileSync('dist/preview/data/current.json'))
let polls=0,bytes=0,blocks=0
const server=http.createServer((req,res)=>{
  const path=req.url.split('?')[0]
  if(!/^\/[a-zA-Z0-9/.-]*$/.test(path)||path.includes('..'))return res.writeHead(404).end()
  const file='dist/preview'+(path==='/'?'/index.html':path)
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end()
  let data=fs.readFileSync(file)
  if(path==='/data/current.json'){
    const next={...manifest,generatedAt:manifest.generatedAt+60*polls++}
    next.revision=crypto.createHash('sha256').update(JSON.stringify(next)).digest('hex')
    data=Buffer.from(JSON.stringify(next))
  }
  if(path.startsWith('/data/recent/'))blocks++
  bytes+=data.length
  res.setHeader('content-type',({'js':'text/javascript','css':'text/css','html':'text/html','json':'application/json','png':'image/png'})[file.split('.').pop()]||'application/octet-stream')
  res.end(data)
})
async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
  try{
    const page=await browser.newPage({serviceWorkers:'block'})
    const start=performance.now()
    await page.goto('http://127.0.0.1:'+server.address().port+'/')
    await page.waitForSelector('#cursor')
    const ready=performance.now()-start
    const initialBytes=bytes
    const stats=await page.evaluate(async()=>{
      let changes=0
      new MutationObserver(()=>changes++).observe(document.querySelector('#workspace'),{subtree:true,childList:true})
      const start=performance.now(),heap=performance.memory.usedJSHeapSize
      const btn=document.querySelector('#refresh')
      for(let i=0;i<60;i++){
        btn.click()
        do{await new Promise(requestAnimationFrame)}while(btn.disabled)
      }
      return {changes,ms:performance.now()-start,heapBefore:heap,heapAfter:performance.memory.usedJSHeapSize}
    })
    console.log({ready,initialBytes,polls,blocks,refreshBytes:bytes-initialBytes,...stats})
    assert.equal(polls,61)
    assert.equal(stats.changes,0)
    assert.equal(blocks,manifest.chunks.length)
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().finally(()=>server.close()))
