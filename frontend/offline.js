// Replace one station snapshot only after all blocks have passed validation.
const base=new URL('./',location.href).href
const bucket='weatherprism:recent:v3:'+base
const key=new URL('data/last-complete.json',base).href
export const hosted=!document.getElementById('sample') && ['http:','https:'].includes(location.protocol)
const available=hosted && isSecureContext && 'caches' in globalThis

export async function saveRecent(report){
  if(!available)return
  try{
    const {media,logo,...preferences}=report.preferences
    await (await caches.open(bucket)).put(key,Response.json({...report,preferences}))
  }catch{ /* Storage quotas must not prevent live use. */ }
}
export async function readRecent(){
  if(!available)return null
  try{
    const hit=await (await caches.open(bucket)).match(key)
    return hit?await hit.json():null
  }catch{return null}
}
export function startWorker(install){
  if(!hosted || !isSecureContext || !('serviceWorker' in navigator))return
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    install.hidden=false
    install.onclick=async()=>{
      install.hidden=true
      await event.prompt()
    }
  })
  window.addEventListener('appinstalled',()=>{install.hidden=true})
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .catch(()=>console.warn('WeatherPrism service worker unavailable'))
}

// Leave the worker shell and other deployments on this origin intact.
export async function clearRecent(){
  try{await caches.delete(bucket);return true}catch{return false}
}
