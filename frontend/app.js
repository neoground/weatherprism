import {prepare,esc,finite,stats,scale,color,bearing} from './weather.js'
import {plot,compass,icon,windRose} from './charts.js'
import {showSky} from './sky.tsx'
import {mountAtlas} from './atlas.tsx'
import {analyze,change} from './analysis.ts'
import {showInsights} from './insights.tsx'
import './insights.css'
import './style.css'

const $=s=>document.querySelector(s)
const choices={theme:['auto','light','dark'],density:['experience','compact'],accent:['teal','violet','rose','amber'],
  temperature:['°C','°F'],speed:['m/s','km/h']}
const prefs={}
let d,keys,selected,metric,page,scales,playing,compare=false,hours=24,follow=true
let revision=0, failed=false
const storage='weatherprism:'+location.pathname
const pick=(label,id,items,value)=>`<label>${esc(label)}<select id="${id}">${items.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`
const title=k=>esc(d.sensors[k].label)
const kind=k=>d.sensors[k].kind
const val=(k,i=selected)=>keys.includes(k)?d.series[k][i]:undefined
const stamp=()=>d.times[selected]
const unit=k=>scales[k].unit
const fmt=(k,v)=>scales[k].format(v)
const reading=(k,v=val(k))=>finite(v)?`<span class="value" style="color:${color(kind(k),v)}">${fmt(k,v)}<small>${unit(k)}</small></span>`:'<span class="missing">Unavailable</span>'
const recent=h=>d.times.flatMap((t,i)=>t>stamp()-h*3600 && i<=selected?[i]:[])
const dayRows=()=>d.days.get(d.day(stamp()-1)).filter(i=>i<=selected)
const time=i=>d.label(d.times[i])+' · '+d.clock(d.times[i])
const trend=k=>{
  if(['amount','direction','state','scalar','technical'].includes(kind(k))) return ''
  const delta=change(d,k,selected,3)
  if(!delta)return ''
  const v=delta.delta
  return `${v>0?'+':''}${scales[k].format(v,true)} ${kind(k)==='humidity'?'pp':unit(k)} / ${delta.approximate?'≈':''}3 h`
}
function options() {
  let saved={}
  try {saved=JSON.parse(localStorage.getItem(storage))||{}} catch {}
  for(const [k,list] of Object.entries(choices)){
    const value=saved[k]??d.preferences[k]
    prefs[k]=list.includes(value)?value:list[0]
  }
  $('#options').innerHTML=Object.entries(choices).map(([k,list])=>pick(k,'pref-'+k,list.map(v=>[v,v]),prefs[k])).join('')
  $('#options').onchange=e=>{
    prefs[e.target.id.slice(5)]=e.target.value
    try {localStorage.setItem(storage,JSON.stringify(prefs))} catch {}
    apply()
    render()
  }
  apply()
}
function apply(){
  Object.assign(document.documentElement.dataset,{theme:prefs.theme,accent:prefs.accent,density:prefs.density})
  scales=Object.fromEntries(keys.map(k=>[k,scale(d.sensors[k],prefs)]))
}
function summary(k) {
  const s=stats(d,k,dayRows())
  if(!s.count || ['direction','state','amount'].includes(kind(k))) return ''
  const pos=s.max>s.min?(val(k)-s.min)/(s.max-s.min)*100:50
  return `<div class="range"><div><span>↓ ${fmt(k,s.min)} ${unit(k)} · ${d.clock(d.times[s.lo])}</span><span>↑ ${fmt(k,s.max)} ${unit(k)} · ${d.clock(d.times[s.hi])}</span></div>
  <div class="rail" style="background:linear-gradient(90deg,${color(kind(k),s.min)},${color(kind(k),s.max)})">${finite(val(k))?`<b style="left:${pos}%"></b>`:''}</div>
  <small>Observed range · ${d.label(stamp()-1)} through selection</small></div>`
}
function hero(){
  const k=keys.includes('outTemp')?'outTemp':keys.find(k=>d.sensors[k].section!=='Station')||metric
  const feels=k==='outTemp' && finite(val('appTemp'))
  const detail=feels?`Feels like ${fmt('appTemp',val('appTemp'))} ${unit('appTemp')}`:''
  return `<section class="primary">
  <button data-key="${k}">${icon(kind(k))} ${title(k)}<strong>${reading(k)}</strong></button>
  <div class="context">${[detail,trend(k)].filter(Boolean).map(v=>`<span>${v}</span>`).join('')}</div>${summary(k)}</section>
  <aside>${keys.includes('windSpeed')?wind():''}${keys.includes('rain')?rain():''}${!keys.includes('windSpeed') && !keys.includes('rain')?`<div class="historyStrip">${title(k)} · recent 6 h${plot(d,k,recent(6))}</div>`:''}</aside>`
}
function wind() {
  const dir=val('windSpeed')>0&&finite(val('windDir'))&&val('windDir')>=0&&val('windDir')<=360?val('windDir'):null
  const label=val('windSpeed')===0?'Calm':finite(dir)?`From ${bearing(dir)} · ${fmt('windDir',dir)}°`:'Direction unavailable'
  return `<button class="wind" data-key="windSpeed"><div>${icon('wind')} Wind<strong>${reading('windSpeed')}</strong>
  ${keys.includes('windGust')?`Gust ${fmt('windGust',val('windGust'))} ${unit('windGust')}<br>`:''}${label}</div>
  ${compass(dir,recent(1).filter(i=>val('windSpeed',i)>0).map(i=>val('windDir',i)))}</button>`
}
function rain() {
  const s=stats(d,'rain',dayRows())
  return `<button class="rain" data-key="rain"><div>${icon('amount')} Rain · ${d.label(stamp()-1)}
  <strong>${reading('rain',s.sum)}</strong>Observed sum · ${(s.seconds/3600).toFixed(1)} h</div>
  <div>${plot(d,'rain',recent(6))}${keys.includes('rainRate')?`Rate ${fmt('rainRate',val('rainRate'))} ${unit('rainRate')}`:'Last 6 h'}</div></button>`
}
function instrument(k){
  return `<button class="instrument" data-key="${k}" aria-pressed="${metric===k}">
    <span>${icon(kind(k))} ${title(k)}</span><strong>${reading(k)}</strong>
    ${plot(d,k,recent(6))}<small>${trend(k)||'Recent 6 h'}</small></button>`
}
function downloadPeriod(key,points,format){
  const channel=d.sensors[key]
  const rows=points.map(i=>[d.times[i],d.durations[i],val(key,i)])
  const payload={schemaVersion:1,station:d.station,timeZone:d.timeZone,demo:d.demo,
    generatedAt:d.generatedAt,observation:key,unit:channel.unit,label:channel.label,
    columns:['endUnixSeconds','durationSeconds','value'],rows}
  const quote=value=>{
    let s=String(value)
    if(/^[\s]*[=+@-]/.test(s))s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  const meta=[d.station,d.timeZone,d.demo,key,channel.unit].map(quote).join(',')
  const contents=format==='json'?JSON.stringify(payload,null,2):
    ['endUnixSeconds,durationSeconds,value,station,timeZone,demo,observation,unit',
     ...rows.map(row=>row.join(',')+','+meta)].join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([contents],{type:format==='json'?'application/json':'text/csv;charset=utf-8'}))
  link.download='weatherprism-'+key+'-'+rows[0][0]+'-'+rows.at(-1)[0]+'.'+format
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function replayLink(){
  const params=new URLSearchParams({at:String(stamp()),sensor:metric,hours:String(hours)})
  if(compare)params.set('compare','1')
  return '#'+page+'?'+params
}
function chart(){
  const link=replayLink()
  const hash=follow?'#'+page:link
  if((!follow || location.hash.includes('?')) && location.hash!==hash)
    history.replaceState(history.state,'',hash)
  const k=metric, partner={outTemp:'dewpoint',windSpeed:'windGust'}[k]
  const pair=keys.includes(partner)
  const end=Math.min(d.times.at(-1),Math.max(stamp()+hours*1800,d.times[0]+hours*3600))
  const points=d.times.flatMap((t,i)=>t>end-hours*3600 && t<=end?[i]:[])
  const s=stats(d,k,points)
  const info=!s.count?'No valid readings':kind(k)==='amount'?`Observed sum ${fmt(k,s.sum)} ${unit(k)}`:
    ['direction','state'].includes(kind(k))?'Individual observations':
    `Low ${fmt(k,s.min)} &nbsp; · &nbsp; High ${fmt(k,s.max)}${['scalar','technical'].includes(kind(k))?'':` &nbsp; · &nbsp; Mean ${fmt(k,s.mean)}`} ${unit(k)}`
  $('#chart').innerHTML=`<div class="chartHead">${pick('Chart','metric',keys.map(k=>[k,d.sensors[k].label]),k)}
    <div>${[3,24,72,168].map(h=>`<button data-hours="${h}" aria-pressed="${hours===h}">${h<48?h+'h':h/24+'d'}</button>`).join('')}</div></div>
    <div class="legend">${reading(k)}<span>${time(selected)}</span>
    ${pair?`<label><input id="compare" type="checkbox" ${compare?'checked':''}> ${title(partner)} ${compare?fmt(partner,val(partner))+' '+unit(partner):''}</label>`:''}</div>
    <div id="graphic"></div>
    <div class="stats">${info} <span>${s.count}/${points.length} samples · plotted period</span></div>
    <div class="exports"><a id="permalink" href="${esc(link)}" title="Bookmark this exact observation or copy its link">Replay link</a>Canonical units · ${esc(d.sensors[k].unit)}
    <button data-export="csv">CSV ↓</button><button data-export="json">JSON ↓</button></div>
    <details><summary>Observation table</summary><div class="scroll"></div></details>`
  for(const button of document.querySelectorAll('[data-export]'))
    button.onclick=()=>downloadPeriod(k,points,button.dataset.export)
  if($('#rose')) $('#rose').innerHTML=windRose(d,points)
  const g=$('#graphic')
  g.innerHTML=plot(d,k,points,selected,scales[k],g.clientWidth,compare && pair?partner:null)
  const svg=g.querySelector('svg')
  if(svg){
    const nearest=e=>{
      const rect=svg.getBoundingClientRect()
      const ratio=((e.clientX-rect.left)*svg.dataset.width/rect.width-56)/(svg.dataset.width-69)
      const t=+svg.dataset.start+ratio*(svg.dataset.end-svg.dataset.start)
      return points.reduce((a,b)=>Math.abs(d.times[a]-t)<=Math.abs(d.times[b]-t)?a:b)
    }
    const tip=document.createElement('output')
    g.append(tip)
    svg.onpointermove=e=>{
      const i=nearest(e)
      tip.innerHTML=time(i)+' · '+fmt(k,val(k,i))+' '+unit(k)
      tip.style.left=Math.max(0,Math.min(g.clientWidth-tip.offsetWidth,e.clientX-g.getBoundingClientRect().left))+'px'
    }
    svg.onpointerleave=()=>tip.textContent=''
    svg.onclick=e=>seek(nearest(e))
  }
  $('#metric').onchange=e=>{metric=e.target.value;render();$('#metric').focus()}
  if(pair) $('#compare').onchange=e=>{compare=e.target.checked;chart();$('#compare').focus()}
  $('#chart details').ontoggle=e=>{
    if(e.currentTarget.open)e.currentTarget.querySelector('.scroll').innerHTML=`<table><thead><tr><th>Station time</th><th>${title(k)} (${unit(k)})</th></tr></thead><tbody>${points.map(i=>`<tr><td>${time(i)}</td><td>${fmt(k,val(k,i))}</td></tr>`).join('')}</tbody></table>`
  }
}
function archive(){
  const k=metric, measures=!['direction','state','technical','scalar'].includes(kind(k)),amount=kind(k)==='amount'
  const days=[...d.days].map(([label,rows])=>({label,rows,...stats(d,k,rows)}))
  const values=d.series[k].filter(finite)
  const top=Math.max(...values),bottom=Math.min(...values)
  const position=v=>top===bottom?50:100*(v-bottom)/(top-bottom)
  return `<section class="sheet"><h2>Recent archive</h2><p>Station days · available intervals only, including partial days. Choose a day to inspect its last observation.</p>
    ${pick('Observation','archiveKey',keys.map(k=>[k,d.sensors[k].label]),k)}
    <div class="scroll"><table><thead><tr><th>Day</th>${amount?`<th>Sum (${unit(k)})</th>`:measures?`<th>Low (${unit(k)})</th><th>Range</th><th>High</th><th>Mean</th>`:''}<th>Valid hours</th><th>Samples</th></tr></thead>
    <tbody>${days.map(s=>`<tr><td><button data-day="${s.rows.at(-1)}">${s.label}</button></td>
    ${amount?`<td>${fmt(k,s.sum)}</td>`:measures?`<td>${fmt(k,s.min)}</td><td><div class="distribution">${s.count?`<i style="left:${position(s.min)}%;width:${position(s.max)-position(s.min)}%;background:linear-gradient(90deg,${color(kind(k),s.min)},${color(kind(k),s.max)})"></i><b style="left:${position(s.mean)}%"></b>`:''}</div></td><td>${fmt(k,s.max)}</td><td>${fmt(k,s.mean)}</td>`:''}
    <td>${(s.seconds/3600).toFixed(2)}</td><td>${s.count}/${s.rows.length}</td></tr>`).join('')}</tbody></table></div></section>`
}
function station(){
  return `<section class="sheet"><h2>Station & telemetry</h2><p>${esc(d.timeZone)} · ${d.durations[selected]/60} min archive interval · ${keys.length} published channels · ${d.times.length} intervals</p>
  <p>Generated ${d.day(d.generatedAt)} ${d.clock(d.generatedAt)} · <a href="./data/current.json">${d.revision?'JSON manifest v3':'JSON v2'}</a></p>
  <div class="scroll"><table><thead><tr><th>Observation</th><th>WeeWX ID</th><th>Selected</th><th>Recent 6 h</th><th>Valid / retained</th></tr></thead>
  <tbody>${keys.slice().sort((a,b)=>Number(d.sensors[b].section==='Station')-Number(d.sensors[a].section==='Station')).map(k=>`<tr><td><button data-key="${k}">${icon(kind(k))} ${title(k)}</button></td><td>${esc(k)}</td><td>${reading(k)}</td><td>${plot(d,k,recent(6))}</td><td>${d.series[k].filter(finite).length} / ${d.times.length}</td></tr>`).join('')}</tbody></table></div></section>`
}
function render(){
  if(!d || !keys.length || !d.times.length)return
  if(!$('#unavailable').hidden)return
  const overview=page==='overview'
  const analysis=overview || page==='observations'?analyze(d,selected):null
  showInsights($('#brief'),$('#context'),analysis?{data:d,selected,analysis,scales,color,
    jump:(key,index)=>{
      metric=key
      if(index===selected)render()
      else seek(index)
      $('#chart').focus({preventScroll:true})
      $('#chart').scrollIntoView({block:'nearest'})
    }}:null)
  $('#hero').hidden=!overview
  const atlas=(page==='archive'||page==='climate') && d.archive
  $('#timeline').hidden=page==='archive'||page==='climate'
  $('#conditions').innerHTML=overview?hero():''
  const seq=++revision
  const host=$('#scene')
  host.hidden=true
  if(overview && d.demo && prefs.density==='experience'){
    const temp=document.createElement('div')
    import('./scene.js').then(async ({WeatherScene})=>{
      await WeatherScene(temp,{packageId:'robins-retreat',timestamp:stamp(),mode:'static',motion:false,
        conditions:analysis.conditions})
      if(seq===revision && temp.childElementCount){
        host.replaceChildren(...temp.children)
        host.hidden=false
      }
    }).catch(()=>{})
  }
  $('#cursor').value=selected
  $('#cursor').setAttribute('aria-valuetext',time(selected))
  $('time').textContent=time(selected)
  $('#previous').disabled=selected===0
  $('#next').disabled=selected===d.times.length-1
  $('#latest').setAttribute('aria-pressed',String(follow))
  const stale=Date.now()/1000-d.times.at(-1)>2*d.durations.at(-1)
  $('#status').textContent=[failed?'Refresh failed':null,d.demo?'Synthetic station':stale?'Stale report':null,
    follow?'Latest observation':'Historical observation',d.timeZone].filter(Boolean).join(' · ')
  const w=$('#workspace')
  $('#sky').hidden=!d.sky || (!overview && page!=='almanac')
  if(!$('#sky').hidden)showSky($('#sky'),d.sky,selected,stamp(),d.clock,!overview)
  $('#atlas').hidden=!atlas
  if(atlas){
    w.replaceChildren()
    $('#status').textContent=[failed?'Refresh failed':null,d.demo?'Synthetic station':null,'Station history',d.timeZone].filter(Boolean).join(' · ')
    const iso=new Intl.DateTimeFormat('sv-SE',{timeZone:d.timeZone,year:'numeric',month:'2-digit',day:'2-digit'})
    const recent=Object.fromEntries(d.times.map((t,i)=>[iso.format((t-1)*1000),i]))
    mountAtlas($('#atlas'),{archive:d.archive,embedded:d.embeddedYears,climate:page==='climate',
      temp:prefs.temperature,speed:prefs.speed,station:d.station,zone:d.timeZone,demo:d.demo,recent,color})
  }else if(page==='almanac'){
    w.innerHTML=`<h2>${d.day(stamp())} · ${d.clock(stamp())}</h2><p>Computed positions · station time · full local day</p>`
  }else if(page==='archive'){
    w.innerHTML=archive()
    $('#archiveKey').onchange=e=>{metric=e.target.value;render();$('#archiveKey').focus()}
  }else if(page==='station') w.innerHTML=station()
  else {
    const visible=keys.filter(k=>d.sensors[k].section!=='Station')
    const more=matchMedia('(min-width:2100px), (min-width:1001px) and (max-width:1250px)').matches
    const featured=['outTemp','windSpeed','rain']
    if(keys.includes('outTemp')) featured.push('appTemp')
    if(keys.includes('windSpeed')) featured.push('windDir','windGust')
    if(keys.includes('rain')) featured.push('rainRate')
    const list=overview?visible.filter(k=>!featured.includes(k)).slice(0,more?8:6):visible
    const rose=!overview && keys.includes('windSpeed') && keys.includes('windDir')
    w.innerHTML=`<div class="explore ${overview?'':'detail'} ${list.length<3?'sparse':''}"><section id="chart" tabindex="-1"></section>${rose?'<div id="rose"></div>':''}<div class="instruments">${list.map(instrument).join('')}</div></div>`
    chart()
  }
}
function stop(){
  clearInterval(playing)
  playing=null
  $('#play').textContent='▷'
  $('#play').setAttribute('aria-label','Play observations')
}
function seek(i,auto=false,latest=false){
  if(!auto) stop()
  selected=Math.max(0,Math.min(i,d.times.length-1))
  follow=latest
  render()
}
function route(){
  stop()
  if(!d || !keys.length || !d.times.length)return
  const [name,query]=location.hash.slice(1).split('?')
  page=['observations','archive','station',...(d.sky?['almanac']:[]),...(d.archive?['climate']:[])].includes(name)?name:'overview'
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page?'page':'false'))
  const notice=$('#unavailable')
  if(!notice.hidden){
    notice.hidden=true
    selected=d.times.length-1
    follow=true
  }
  if(query && ['overview','observations'].includes(name)){
    const params=new URLSearchParams(query)
    const raw=params.get('at')
    const i=/^-?\d+$/.test(raw)?d.times.indexOf(Number(raw)):-1
    const sensor=params.get('sensor')
    if(i<0 || !keys.includes(sensor)){
      follow=false
      $('#status').textContent='Replay unavailable'
      $('#hero').hidden=$('#timeline').hidden=$('#sky').hidden=$('#atlas').hidden=true
      $('#workspace').replaceChildren()
      showInsights($('#brief'),$('#context'),null)
      notice.hidden=false
      $('#reason').textContent=i<0?'This observation has expired or was never recorded.':'This sensor is no longer published.'
      return
    }
    selected=i
    metric=sensor
    follow=false
    const period=Number(params.get('hours'))
    hours=[3,24,72,168].includes(period)?period:24
    compare=params.get('compare')==='1'
  }
  render()
}
let cached=new Map(),loading=false
async function assemble(manifest) {
  if(manifest.schemaVersion===2)return manifest
  const {chunks,order}=manifest
  if(manifest.schemaVersion!==3 || !Array.isArray(chunks) || chunks.length>8)throw Error('Invalid manifest')
  const next=new Map()
  const data={...manifest,schemaVersion:2,times:[],durations:[],series:Object.fromEntries(order.map(k=>[k,[]]))}
  if(manifest.solarDays)data.sky={days:manifest.solarDays,positions:[]}
  const blocks=await Promise.all(chunks.map(async ({file})=>{
    if(!/^wp3-[a-f0-9]{64}\.json$/.test(file))throw Error('Invalid chunk name')
    if(cached.has(file))return cached.get(file)
    const response=await fetch('./data/recent/'+file)
    if(!response.ok)throw Error('Missing observation block')
    const bytes=await response.arrayBuffer()
    if(globalThis.crypto?.subtle){
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
      const hex=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')
      if('wp3-'+hex+'.json'!==file)throw Error('Observation block integrity failure')
    }
    return JSON.parse(new TextDecoder().decode(bytes))
  }))
  blocks.forEach((b,i)=>{
    const {file,count,first,last}=chunks[i]
    if(b.times.length!==count || b.durations.length!==count || b.times[0]!==first ||
       b.times.at(-1)!==last || order.some(k=>b.series[k]?.length!==count))throw Error('Misaligned block')
    data.times.push(...b.times)
    if(data.sky){
      if(b.positions?.length!==count)throw Error('Missing sky data')
      data.sky.positions.push(...b.positions)
    }
    data.durations.push(...b.durations)
    for(const k of order)data.series[k].push(...b.series[k])
    next.set(file,b)
  })
  prepare(data)
  cached=next
  return data
}
async function load(){
  if(loading)return
  loading=true
  try{
    const response=await fetch($('#sample')?.href || './data/current.json',{cache:'no-store'})
    if(!response.ok)throw Error()
    const manifest=await response.json()
    if(d && manifest.revision && manifest.revision===d.revision && !failed && keys.length){
      if(!d.demo && Date.now()/1000-d.times.at(-1)>2*d.durations.at(-1))
        $('#status').textContent='Stale report · Latest observation · '+d.timeZone
      return
    }
    const next=prepare(await assemble(manifest))
    const prior=d && !follow?stamp():null
    if(prior && !next.times.includes(prior)){
      $('#status').textContent='Historical selection expired · reload to view latest'
      stop()
      return
    }
    failed=false
    d=next
    $('#climateLink').hidden=!d.archive
    if(!d.archive || !d.times.length || !d.order.length){
      mountAtlas($('#atlas'),null)
      $('#atlas').hidden=true
    }
    $('#skyLink').hidden=!d.sky
    keys=d.order
    $('h1').textContent=d.station
    if(!keys.length || !d.times.length){
      $('#status').textContent='No published observations available.'
      showInsights($('#brief'),$('#context'),null)
      $('#workspace').replaceChildren()
      $('#timeline').hidden=$('#hero').hidden=$('#sky').hidden=true
      return
    }
    selected=follow?d.times.length-1:d.times.indexOf(prior)
    if(!keys.includes(metric)) metric=keys.includes(d.preferences.primary)?d.preferences.primary:keys[0]
    $('#timeline').hidden=false
    $('#cursor').max=d.times.length-1
    $('#dates').innerHTML=[...d.days].map(([day,rows])=>`<button style="flex:${rows.length}" data-index="${rows.at(-1)}" title="${day}" aria-label="Last interval of ${day}">${d.label(d.times[rows[0]]-1).slice(0,3)}</button>`).join('')
    options()
    route()
  }catch(error){
    failed=true
    if(d) render()
    else $('#status').textContent='Unable to read the station report. Check schema and reload.'
    console.error(error)
  }finally{loading=false}
}
$('#settings').innerHTML=icon('settings')+' Preferences'
$('#settings').onclick=()=>$('dialog').showModal()
$('#cursor').oninput=e=>seek(+e.target.value)
$('#previous').onclick=()=>seek(selected-1)
$('#next').onclick=()=>seek(selected+1)
$('#latest').onclick=()=>seek(d.times.length-1,false,true)
$('#play').onclick=()=>{
  if(playing)return stop()
  if(selected===d.times.length-1)seek(0)
  $('#play').textContent='Ⅱ'
  $('#play').setAttribute('aria-label','Pause observations')
  playing=setInterval(()=>{
    seek(selected+1,true)
    if(selected===d.times.length-1)stop()
  },500)
}
document.addEventListener('click',e=>{
  if($('#sample') && e.target.closest('#workspace a[href="./data/current.json"]')){
    e.preventDefault()
    $('#sample').click()
    return
  }
  const button=e.target.closest('button')
  if(!button)return
  const {key,day,index,hours:h}=button.dataset
  if(key || day){
    if(key)metric=key
    if(day)seek(+day)
    if(!$('#chart'))location.hash='observations'
    else {render();$('#chart').focus({preventScroll:true});$('#chart').scrollIntoView({block:'nearest'})}
  }
  if(index)seek(+index)
  if(h){hours=+h;chart();$(`[data-hours="${h}"]`).focus()}
})
window.onhashchange=route
let resize,viewportWidth=innerWidth
window.onresize=()=>{
  if(innerWidth===viewportWidth)return
  viewportWidth=innerWidth
  clearTimeout(resize)
  resize=setTimeout(()=>{
    if(!$('#chart'))return
    const expanded=$('#chart details').open
    render()
    if($('#chart'))$('#chart details').open=expanded
  },120)
}
document.onvisibilitychange=()=>{if(document.hidden)stop()}
load()
setInterval(()=>{if(!document.hidden && !playing && !d?.demo && follow && !$('dialog').open)load()},60000)
