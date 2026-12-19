import {t,date} from './locale.ts'

// Recheck the public manifest before assigning URLs to DOM properties.
export function publicURL(value){
  if(typeof value!=='string'||!value||/[\s\\\x00-\x1f]/.test(value))return null
  try{
    const base=new URL('./',location.href)
    const url=new URL(value,base)
    if(url.username||url.password)return null
    if(/^https:\/\//i.test(value))return url.protocol==='https:'?url.href:null
    if(/^[/?#]|^[^/]*:/.test(value)||value.split(/[?#]/)[0].includes('%')||!url.href.startsWith(base.href))return null
    return url.href
  }catch{return null}
}

export function publicCopy(slot,key){
  const read=k=>typeof slot[k]==='string'?slot[k].trim():''
  const fallback=slot.language && slot.language!=='auto'?read(key+'_'+slot.language):''
  return read(key+'_'+document.documentElement.lang)||fallback||read(key)||read(key+'_en')
}

function element(tag,content){
  const node=document.createElement(tag)
  if(content)node.textContent=content
  return node
}

function panel(host,name,slot,zone){
  const source=publicURL(slot.source),poster=publicURL(slot.poster)
  if(!source || (slot.poster && !poster))return ()=>{}
  const translate=key=>publicCopy(slot,key)
  const label=slot.live?t('Current webcam'):translate('label')||t(slot.still?'Station':name)
  const figure=element('figure'),frame=element('div'),caption=element('figcaption')
  const status=element('small'),toggle=element('button')
  const credit=element(publicURL(slot.link)?'a':'span',translate('attribution')||(slot.link?t('Source'):''))
  if(credit.tagName==='A'){
    credit.href=publicURL(slot.link)
    credit.rel='noreferrer'
  }
  caption.append(element('strong',label),credit,status)
  if(slot.caption)caption.append(element('span',slot.caption))
  if(poster)caption.append(toggle)
  figure.append(frame,caption)
  host.append(figure)
  let timer,pending,visible=false,playing=false,disposed=false
  const canLoad=()=>visible&&!document.hidden&&!disposed&&navigator.onLine
  const delay=Math.max(30,Number(slot.refresh)||300)*1000
  function cancel(){
    clearTimeout(timer)
    if(pending){
      pending.onload=pending.onerror=null
      pending.removeAttribute('src')
      pending=null
    }
  }
  function load(fallback=false){
    if(!canLoad()||pending)return
    clearTimeout(timer)
    const img=pending=new Image()
    img.alt=fallback?slot.photoAlt||t('Station'):translate('alt')||label
    img.referrerPolicy='no-referrer'
    const finish=ok=>{
      if(img!==pending)return
      pending=null
      clearTimeout(timer)
      if(!ok && !fallback && publicURL(slot.fallback))return load(true)
      if(!ok){
        frame.replaceChildren(element('span',t('Image unavailable')))
        status.textContent=''
        playing=false
        toggle.textContent=t('Play radar')
      }else{
        frame.replaceChildren(img)
        const now=date(Date.now()/1000,zone,'clock')
        if(fallback)caption.querySelector('strong').textContent=t('Station')
        else caption.querySelector('strong').textContent=label
        status.textContent=slot.still?'':t('Loaded')+' '+now
      }
      if(!slot.still)timer=setTimeout(load,delay)
    }
    img.onload=()=>finish(true)
    img.onerror=()=>finish(false)
    timer=setTimeout(()=>{finish(false);img.removeAttribute('src')},15000)
    const url=new URL(fallback?publicURL(slot.fallback):playing?source:poster||source)
    // Only ordinary local paths can safely take a refresh parameter.
    if(!slot.still&&!fallback&&url.origin===location.origin&&!url.search)url.searchParams.set('wp_frame',String(Date.now()))
    img.src=url.href
  }
  function update(){
    cancel()
    if(!canLoad()||playing)frame.replaceChildren()
    playing=false
    toggle.textContent=t('Play radar')
    load()
  }
  toggle.onclick=()=>{
    cancel()
    playing=!playing
    toggle.textContent=t(playing?'Stop radar':'Play radar')
    frame.replaceChildren()
    load()
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    update()
  })
  observer.observe(figure)
  document.addEventListener('visibilitychange',update)
  return ()=>{
    disposed=true
    observer.disconnect()
    document.removeEventListener('visibilitychange',update)
    cancel()
    frame.replaceChildren()
  }
}

let signature,cleanups=[]
export function showMedia(slots,zone){
  const host=document.querySelector('#media')
  const key=JSON.stringify([document.documentElement.lang,zone,slots])
  if(key===signature)return
  signature=key
  for(const dispose of cleanups)dispose()
  host.replaceChildren()
  cleanups=[]
  for(const name of ['Webcam','Radar','Photo']){
    if(slots?.[name])cleanups.push(panel(host,name,slots[name],zone))
  }
  host.hidden=!host.childElementCount
}
