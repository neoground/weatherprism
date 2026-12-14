const {chromium,firefox,webkit}=require('playwright')

module.exports=function launch(options={}){
  const name=process.env.BROWSER||'chromium'
  if(name==='firefox')return firefox.launch(options)
  if(name==='webkit')return webkit.launch(options)
  return chromium.launch({...options,channel:name})
}
