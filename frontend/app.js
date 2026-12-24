import {captureUpdate} from './live-update.js'
import {daylightRail} from './daylight.js'
import {nearNoon,advance} from './weather.js'
import {inspect} from './traces.ts'
import {WeatherScene} from './scene.js'
import {sceneTimeline} from './scene-timing.ts'
import {showMedia,publicURL,publicCopy} from './media.js'
import './media.css'
import {hosted,clearRecent,startWorker,saveRecent,readRecent} from './offline.js'
import {t as tr,configure,resolveLocale,resolveUnits,date,languages,regions,profiles,units,sensorLabel,num,exportScale} from './locale.ts'
import {availability,prepare,esc,finite,stats,scale,color,bearing,windLabel} from './weather.js'
import {plot,compass,icon,windRose} from './charts.js'
import {showSky} from './sky.tsx'
import {mountAtlas} from './atlas.tsx'
import {analyze,change,windowStats} from './analysis.ts'
import {showInsights} from './insights.tsx'
import './insights.css'
import './style.css'

// Vite discovers additional locale packs without requiring any route or UI changes.
for(const [path,pack] of Object.entries(import.meta.glob('./locales/*.ts',{eager:true,import:'default'}))){
  const code=path.split('/').pop().slice(0,-3)
  if(/^[a-z]{2,3}$/.test(code) && code!=='en')languages[code]=pack
}
const $=s=>document.querySelector(s)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const modes=['none','static','animated']
const choices={scene_mode:modes,motion:['auto','Reduced'],theme:['auto','light','dark'],density:['experience','compact'],accent:['teal','violet','rose','amber'],
  language:['auto',...Object.keys(languages)],region:regions,clock:['24','12','auto'],downloads:['canonical','display']}
const prefs={}
let d,keys,selected,metric,page,scales,playing,compare=false,hours=24,follow=true
let failed=false
const storage='weatherprism:'+location.pathname
const pick=(label,id,items,value)=>`<label>${esc(label)}<select id="${id}">${items.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`
const title=k=>esc(sensorLabel(d.sensors[k]))
const kind=k=>d.sensors[k].kind
const val=(k,i=selected)=>keys.includes(k)?d.series[k][i]:undefined
const stamp=()=>d.times[selected]
const unit=k=>scales[k].unit
const fmt=(k,v)=>scales[k].format(v)
const compassSuffix=(k,i=selected)=>{
  const label=windLabel(d.series,k,i)
  return label?' '+esc(label):''
}
const reading=(k,v=val(k))=>finite(v)?`<span class="value" data-reading="${esc(k)}" style="color:${color(kind(k),v)}">${fmt(k,v)}<small>${unit(k)}${compassSuffix(k)}</small></span>`:`<span class="missing">${tr('Unavailable')}</span>`
const recent=h=>{
  const rows=[],start=stamp()-h*3600
  for(let i=selected;i>=0&&d.times[i]>start;i--)rows.push(i)
  return rows.reverse()
}
const dayRows=()=>d.days.get(d.day(stamp()-1)).filter(i=>i<=selected)
const time=i=>d.label(d.times[i])+' · '+d.clock(d.times[i])
const trend=k=>{
  if(['amount','direction','state','scalar','technical'].includes(kind(k))) return ''
  const delta=change(d,k,selected,3)
  if(!delta)return ''
  const v=delta.delta
  const amount=scales[k].format(v,true)
  return `${v>0 && amount!==scales[k].format(0,true)?'+':''}${amount} ${kind(k)==='humidity'?tr('pp'):unit(k)} / ${delta.approximate?'≈':''}3 h`
}
const staticText=[...document.querySelectorAll('nav a,.skip,#latest,#unavailable a,#prefs,dialog button:last-child,footer>a,footer button,#refresh')].map(el=>[el,el.textContent])
const staticAria=[...document.querySelectorAll('[aria-label]')].map(el=>[el,el.getAttribute('aria-label')])
const groups=[
  ['Language & region',['language','region','clock']],
  ['Measurements',['preset',...Object.keys(units),'downloads']],
  ['Appearance',['scene_mode','theme','accent','density','motion']]
]
const labels={scene_mode:'Scenery',language:'Language',region:'Number & date format',clock:'Clock',preset:'Unit preset',
  temperature:'Temperature',speed:'Wind speed',pressure:'Pressure',rain:'Precipitation',height:'Height',distance:'Distance',
  motion:'Motion',theme:'Theme',accent:'Accent',density:'Layout',downloads:'Export units'}
let overrides={}
const presets=['auto',...Object.keys(profiles)]
function readOverrides(){
  try{
    const value=JSON.parse(localStorage.getItem(storage))
    return value && typeof value==='object' && !Array.isArray(value)?value:{}
  }catch{return {}}
}
function localizeChrome(){
  for(const [el,key] of staticText)el.textContent=tr(key)
  for(const [el,key] of staticAria){
    el.setAttribute('aria-label',tr(key))
    if(el.id==='previous'||el.id==='next')el.title=tr(key)+' · Shift + '+tr('Click')+' ≈ 5 min'
  }
  const credit=$('#creditsText')
  const [project,weewx]=credit.querySelectorAll('a')
  const [prefix,between]=tr('Powered by WeatherPrism for WeeWX').split(/WeatherPrism|WeeWX/)
  credit.replaceChildren(prefix,project,between,weewx)
  $('#settings').innerHTML=icon('settings')+' '+esc(tr('Preferences'))
}
function options(){
  overrides=readOverrides()
  apply()
}
function apply(){
  const station=d.preferences
  const allowed=Math.max(0,modes.indexOf(station.scene_mode))
  choices.scene_mode=modes.slice(0,allowed+1)
  for(const [k,list] of Object.entries(choices)){
    prefs[k]=[overrides[k],station[k],list[0]].find(v=>list.includes(v))
  }
  const resolved=resolveLocale(prefs)
  const {values,selected:preset}=resolveUnits(station,overrides,resolved.territory)
  Object.assign(prefs,values)
  configure(prefs,resolved)
  connection()
  Object.assign(document.documentElement.dataset,{motion:prefs.motion,theme:prefs.theme,accent:prefs.accent,density:prefs.density})
  d=prepare(d)
  scales=Object.fromEntries(keys.map(k=>[k,scale(d.sensors[k],prefs)]))
  const field=k=>{
    const values=k==='preset'?[...presets,...(preset==='custom'?['custom']:[])]:units[k]??choices[k]
    const name=v=>k==='scene_mode'?tr(v[0].toUpperCase()+v.slice(1)):k==='language'&&languages[v]?languages[v].name:k==='region'&&v==='language'?tr('Match language'):
      k==='clock'&&v!=='auto'?tr(v+'-hour'):units[k]?v:tr(v)
    return pick(tr(labels[k]),'pref-'+k,values.map(v=>[v,name(v)]),k==='preset'?preset:prefs[k])
  }
  $('#options').innerHTML=groups.map(([name,items])=>`<fieldset><legend>${esc(tr(name))}</legend>${items.map(field).join('')}</fieldset>`).join('')+
    `<button type="button" id="resetPrefs">${esc(tr('Restore station defaults'))}</button>`
  if(hosted && window.isSecureContext && 'caches' in window){
    const clear=document.createElement('button')
    clear.type='button'
    clear.textContent=tr('Clear saved report')
    clear.onclick=async()=>{clear.textContent=await clearRecent()?'✓ '+tr('Clear saved report'):tr('Unavailable')}
    $('#options').append(clear)
  }
  localizeChrome()
  configureStation()
  if(!keys.length || !d.times.length)$('#status').textContent=tr('No published observations available.')
  updateTitle()
  $('#dates').innerHTML=[...d.days].map(([day,rows])=>`<button style="flex:${rows.length}" data-index="${nearNoon(d,rows)}" title="${day}" aria-label="${esc(tr('Near noon on {day}',{day}))}">${date(d.times[rows[0]]-1,d.timeZone,'weekday')}</button>`).join('')
  $('#resetPrefs').onclick=()=>{
    try{localStorage.removeItem(storage)}catch{}
    options()
    render()
    restoreSelect('pref-language')
  }
}
let keyboard=false
document.addEventListener('keydown',()=>{keyboard=true},true)
document.addEventListener('pointerdown',()=>{keyboard=false},true)
function restoreSelect(id){
  if(keyboard && !matchMedia('(pointer:coarse)').matches)$('#'+id)?.focus({preventScroll:true})
}
$('#options').onchange=e=>{
  const id=e.target.id,k=id.slice(5),v=e.target.value
  if(k==='preset'){
    if(!presets.includes(v))return
    for(const group of Object.keys(units))delete overrides[group]
  }
  overrides[k]=v
  try{localStorage.setItem(storage,JSON.stringify(overrides))}catch{}
  apply()
  render()
  restoreSelect(id)
}
function summary(k) {
  const s=stats(d,k,dayRows())
  if(!s.count || ['direction','state','amount'].includes(kind(k))) return ''
  const pos=s.max>s.min?(val(k)-s.min)/(s.max-s.min)*100:50
  return `<div class="range"><div><span>↓︎ ${fmt(k,s.min)} ${unit(k)} · ${d.clock(d.times[s.lo])}</span><span>↑︎ ${fmt(k,s.max)} ${unit(k)} · ${d.clock(d.times[s.hi])}</span></div>
  <div class="rail" style="background:linear-gradient(90deg,${color(kind(k),s.min)},${color(kind(k),s.max)})">${finite(val(k))?`<b style="left:${pos}%"></b>`:''}</div>
  <small>${tr('Observed range')} · ${d.label(stamp()-1)} ${tr('through selection')}</small></div>`
}
function heroKey(){
  return keys.includes(d.preferences.primary)?d.preferences.primary:
    keys.includes('outTemp')?'outTemp':keys.find(k=>d.sensors[k].section!=='Station')||metric
}
function hero(){
  const k=heroKey()
  const feels=k==='outTemp' && finite(val('appTemp'))
  const detail=feels?`${tr('Feels like')} ${fmt('appTemp',val('appTemp'))} ${unit('appTemp')}`:''
  return `<section class="primary">
  <button data-key="${k}">${icon(kind(k))} ${title(k)}<strong>${reading(k)}</strong></button>
  <div class="context">${[detail,trend(k)].filter(Boolean).map(v=>`<span>${v}</span>`).join('')}</div>${summary(k)}</section>
  <aside>${k!=='windSpeed' && keys.includes('windSpeed')?wind():''}${k!=='rain' && keys.includes('rain')?rain():''}${!keys.includes('windSpeed') && !keys.includes('rain')?`<div class="historyStrip">${title(k)} · ${tr('recent 6 h')}${plot(d,k,recent(6))}</div>`:''}</aside>`
}
function wind() {
  const gust=val('windGust')>0?val('windGustDir'):null
  const source=bearing(gust)
  let i=selected
  const validDir=i=>finite(val('windDir',i)) && val('windDir',i)>=0 && val('windDir',i)<=360
  if(keys.includes('windDir'))while(i>=0 && !validDir(i))i--
  const dir=i>=0 && validDir(i)?val('windDir',i):null
  const calm=val('windSpeed')===0
  const label=finite(dir)?
    `${i===selected&&!calm?tr('From'):tr('Last reported')} ${bearing(dir)} · ${fmt('windDir',dir)}°${i<selected?' · '+(d.day(d.times[i])===d.day(stamp())?d.clock(d.times[i]):d.label(d.times[i])):''}`:tr('Direction unavailable')
  return `<button class="wind" data-key="windSpeed"><div>${icon('wind')} ${tr('Wind')}<strong>${reading('windSpeed')}</strong>
  ${keys.includes('windGust')?`<span class="gust${val('windGust')>=10?' strongGust':''}">${tr('Gust')} ${fmt('windGust',val('windGust'))} ${unit('windGust')}${source?' · '+source:''}</span><br>`:''}${label}</div>
  ${compass(dir,recent(1).filter(i=>val('windSpeed',i)>0).map(i=>val('windDir',i)).filter(a=>finite(a)&&a>=0&&a<=360),source?gust:null,follow && i===selected && val('windSpeed')>0 && d.preferences.wind_motion!==false)}</button>`
}
function rain() {
  const s=stats(d,'rain',dayRows())
  const day=d.label(stamp()-1)
  const until=d.day(stamp())===d.day(stamp()-1)?d.clock(stamp()):'24:00'
  return `<button class="rain" data-key="rain"><div>${icon('amount')} ${tr('Rain')}
  <strong>${reading('rain',s.sum)}</strong>${tr('{day} to {time}',{day,time:until})}</div>
  <div>${plot(d,keys.includes('rainRate')?'rainRate':'rain',recent(6))}${keys.includes('rainRate')?`${tr('Rate')} ${fmt('rainRate',val('rainRate'))} ${unit('rainRate')}`:tr('Last 6 h')}</div></button>`
}
// One shared tooltip also works inside the clickable hero and instrument buttons.
const sparkTip=document.createElement('output')
sparkTip.className='sparkTip'
document.body.append(sparkTip)
function positionTip(e,rect){
  sparkTip.style.left=Math.max(4,Math.min(innerWidth-sparkTip.offsetWidth-4,e.clientX-sparkTip.offsetWidth/2))+'px'
  sparkTip.style.top=Math.max(4,rect.top-sparkTip.offsetHeight-4)+'px'
}
function probeReading(k,i){
  return finite(val(k,i))?fmt(k,val(k,i))+' '+unit(k)+compassSuffix(k,i):tr('Unavailable')
}
document.addEventListener('pointermove',e=>{
  if(e.target.id==='cursor' && metric && d?.times.length && e.pointerType!=='touch'){
    const rect=e.target.getBoundingClientRect()
    const f=Math.max(0,Math.min(1,(e.clientX-rect.left-7)/(rect.width-14)))
    const i=Math.round(f*(d.times.length-1))
    sparkTip.innerHTML=time(i)+' · '+title(metric)+' '+probeReading(metric,i)
    return positionTip(e,rect)
  }
  const svg=e.target.closest('svg.spark')
  if(!svg){sparkTip.textContent='';return}
  const {keyName:k,first,last,start,end}=svg.dataset
  const rect=svg.getBoundingClientRect()
  const seconds=(end-start)/(rect.width*166/170)
  const t=+start+(e.clientX-rect.left-rect.width*2/170)*seconds
  const i=inspect(d,d.series[k],+first,+last,t,['amount','rate'].includes(kind(k))?seconds*6:0)
  if(i===undefined){sparkTip.textContent='';return}
  sparkTip.innerHTML=title(k)+' · '+time(i)+' · '+probeReading(k,i)
  positionTip(e,rect)
})
for(const event of ['scroll','click','pointerleave','pointercancel'])
  document.addEventListener(event,()=>{sparkTip.textContent=''})
function instrument(k){
  const ids=recent(6),type=kind(k),s=stats(d,k,ids)
  let detail=trend(k)||tr('Recent 6 h')
  if(s.count && type==='amount')detail=tr('Recent 6 h')+' · Σ '+fmt(k,s.sum)+' '+unit(k)
  if(s.count && ['wind','solar','uv','rate'].includes(type))detail=tr('Recent 6 h')+' · ↑︎ '+fmt(k,s.max)+' '+unit(k)
  const humidity=type==='humidity' && finite(val(k))?`<span class="humidityBar"><i style="width:${Math.min(100,Math.max(0,val(k)))}%;background:${color(type,val(k))}"></i></span>`:''
  return `<button class="instrument" data-key="${k}" aria-pressed="${metric===k}">
    <span>${icon(kind(k))} ${title(k)}</span><strong>${reading(k)}</strong>
    ${humidity}${plot(d,k,ids)}<small>${detail}</small></button>`
}
function downloadPeriod(key,points,format){
  const channel=d.sensors[key]
  const output=exportScale(channel)
  const rows=points.map(i=>[d.times[i],d.durations[i],finite(val(key,i))?output.convert(val(key,i)):null])
  const payload={schemaVersion:1,station:d.station,timeZone:d.timeZone,demo:d.demo,
    generatedAt:d.generatedAt,observation:key,unit:output.unit,label:channel.label,
    columns:['endUnixSeconds','durationSeconds','value'],rows}
  const quote=value=>{
    let s=String(value)
    if(/^[\s]*[=+@-]/.test(s))s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  const meta=[d.station,d.timeZone,d.demo,key,output.unit].map(quote).join(',')
  const contents=format==='json'?JSON.stringify(payload,null,2):
    ['endUnixSeconds,durationSeconds,value,station,timeZone,demo,observation,unit',
     ...rows.map(row=>row.join(',')+','+meta)].join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([contents],{type:format==='json'?'application/json':'text/csv;charset=utf-8'}))
  link.download='weatherprism-'+key+'-'+rows[0][0]+'-'+rows.at(-1)[0]+'.'+format
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const replayIcon='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14l4-4M9 8l2-2a5 5 0 0 1 7 7l-2 2M15 16l-2 2a5 5 0 0 1-7-7l2-2"/></svg>'
function replayLink(view=page){
  const params=new URLSearchParams({at:String(stamp()),sensor:metric,hours:String(hours)})
  if(compare)params.set('compare','1')
  return '#'+view+'?'+params
}
// Only animate deliberate context changes. Seeking and polling stay immediate.
let chartContext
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
  const extreme=(i,v)=>`<button class="extreme" data-index="${i}" title="${date(d.times[i],d.timeZone,'full')}"><b style="color:${color(kind(k),v)}">${fmt(k,v)} ${unit(k)}</b> · ${d.clock(d.times[i])}</button>`
  const info=!s.count?tr('No valid readings'):kind(k)==='amount'?`${tr('Observed sum')} ${fmt(k,s.sum)} ${unit(k)}`:
    ['direction','state'].includes(kind(k))?tr('Individual observations'):
    `${tr('Low')} ${extreme(s.lo,s.min)} · ${tr('High')} ${extreme(s.hi,s.max)}${['scalar','technical'].includes(kind(k))?'':` &nbsp; · &nbsp; ${tr('Mean')} ${fmt(k,s.mean)} ${unit(k)}`}`
  $('#chart').innerHTML=`<div class="chartHead">${pick(tr('Chart'),'metric',keys.filter(k=>d.sensors[k].section!=='Station'||k===metric).map(k=>[k,sensorLabel(d.sensors[k])]),k)}
    <div>${[3,24,72,168].map(h=>`<button data-hours="${h}" aria-pressed="${hours===h}">${h<48?h+'h':h/24+'d'}</button>`).join('')}</div></div>
    <div class="legend">${reading(k)}<span>${time(selected)}</span>
    ${pair?`<label><input id="compare" type="checkbox" ${compare?'checked':''}> ${title(partner)} ${compare?fmt(partner,val(partner))+' '+unit(partner):''}</label>`:''}</div>
    <div id="graphic"></div>
    <div class="stats"><div>${info}</div> <span>${num(s.count)}/${num(points.length)} ${tr('samples · plotted period')}</span></div>
    <div class="exports"><a id="permalink" href="${esc(link)}" title="${tr('Bookmark this exact observation or copy its link')}" aria-label="${tr('Replay link')}">${replayIcon}</a>${tr(prefs.downloads==='display'?'Downloads':'Canonical units')} · ${esc(exportScale(d.sensors[k]).unit)}
    <button data-export="csv">CSV ↓︎</button><button data-export="json">JSON ↓︎</button></div>
    <details><summary>${tr('Observation table')}</summary><div class="scroll"></div></details>`
  for(const button of document.querySelectorAll('[data-export]'))
    button.onclick=()=>downloadPeriod(k,points,button.dataset.export)
  if($('#rose')) $('#rose').innerHTML=windRose(d,points)
  const g=$('#graphic')
  g.innerHTML=plot(d,k,points,selected,scales[k],g.clientWidth,compare && pair?partner:null)
  if(points.length>g.clientWidth-69 && !['direction','state'].includes(kind(k))){
    const note=document.createElement('small')
    note.className='sampling'
    note.textContent=kind(k)==='amount'?tr('Dense bars show peak interval amounts. Inspect for recorded values.'):
      tr('Dense trace shows the weighted mean and range. Inspect for recorded values.')
    g.after(note)
  }
  const context=[page,k,hours,compare].join('/')
  if(chartContext && context!==chartContext)g.classList.add('changed')
  chartContext=context
  const svg=g.querySelector('svg')
  if(svg){
    const nearest=e=>{
      const rect=svg.getBoundingClientRect()
      const ratio=((e.clientX-rect.left)*svg.dataset.width/rect.width-56)/(svg.dataset.width-69)
      const span=svg.dataset.end-svg.dataset.start
      const t=+svg.dataset.start+ratio*span
      return inspect(d,d.series[k],points[0],points.at(-1),t,
        ['amount','rate'].includes(kind(k))?span*6/(rect.width-69):0)
    }
    const tip=document.createElement('output')
    const guide=document.createElement('i')
    guide.className='probe'
    guide.hidden=true
    g.append(guide,tip)
    let inspected
    svg.onpointermove=e=>{
      const i=nearest(e)
      if(i===undefined)return svg.onpointerleave()
      if(inspected===i)return
      inspected=i
      const ratio=(d.times[i]-svg.dataset.start)/(svg.dataset.end-svg.dataset.start)
      const x=56+ratio*(svg.dataset.width-69)
      guide.hidden=false
      guide.style.left=x+'px'
      const v=val(k,i)
      guide.classList.toggle('hasValue',finite(v))
      const fraction=(svg.dataset.high-v)/(svg.dataset.high-svg.dataset.low)
      guide.style.setProperty('--pin',100*fraction+'%')
      tip.classList.toggle('below',finite(v) && fraction<.5)
      tip.innerHTML=`<span>${time(i)}</span> <b>${probeReading(k,i)}</b>`+
        (compare && pair?`<span>${title(partner)} · ${probeReading(partner,i)}</span>`:'')
      tip.style.left=Math.max(0,Math.min(g.clientWidth-tip.offsetWidth,x-tip.offsetWidth/2))+'px'
    }
    svg.onpointerleave=()=>{inspected=null;guide.hidden=true;tip.textContent=''}
    svg.onclick=e=>{const i=nearest(e);if(i!==undefined)seek(i)}
  }
  $('#metric').onchange=e=>{metric=e.target.value;render();restoreSelect('metric')}
  if(pair) $('#compare').onchange=e=>{compare=e.target.checked;chart();$('#compare').focus()}
  const details=$('#chart details')
  details.ontoggle=()=>{
    if(!details.open)return
    const size=48, last=Math.floor((points.length-1)/size)
    const current=Math.floor(Math.max(0,points.indexOf(selected))/size)
    const scroll=details.querySelector('.scroll')
    let pager=details.querySelector('.pager')
    if(!pager){
      pager=document.createElement('div')
      pager.className='pager'
      scroll.before(pager)
    }
    pager.innerHTML=`<button data-step="first">«</button><button data-step="prev">‹</button><span aria-live="polite"></span><button data-step="selected">${tr('Selected')}</button><button data-step="next">›</button><button data-step="last">»</button>`
    const labels=[tr('First page'),tr('Previous page'),tr('Selected'),tr('Next page'),tr('Last page')]
    const jump=document.createElement('input')
    jump.type='range'
    jump.min='0'
    jump.max=String(last)
    jump.hidden=last<5
    jump.setAttribute('aria-label',tr('Table page'))
    jump.oninput=()=>draw(jump.valueAsNumber)
    pager.append(jump)
    const buttons=[...pager.querySelectorAll('button')]
    buttons.forEach((b,i)=>b.setAttribute('aria-label',labels[i]))
    function draw(n){
      const start=n*size, rows=points.slice(start,start+size)
      pager.querySelector('span').textContent=`${num(start+1)}–${num(start+rows.length)} / ${num(points.length)}`
      jump.value=String(n)
      jump.setAttribute('aria-valuetext',time(rows[0])+' – '+time(rows.at(-1)))
      const targets=[0,n-1,current,n+1,last]
      buttons.forEach((b,i)=>{
        const target=targets[i]
        b.disabled=target<0||target>last||(target===n && i!==2)
        b.onclick=()=>draw(target)
      })
      scroll.innerHTML=`<table><thead><tr><th>${tr('Station time')}</th><th>${title(k)} (${unit(k)})</th></tr></thead><tbody>${rows.map(i=>`<tr${i===selected?' aria-current="true"':''}><td>${date(d.times[i],d.timeZone,'full')}</td><td>${fmt(k,val(k,i))}${compassSuffix(k,i)}</td></tr>`).join('')}</tbody></table>`
      const active=scroll.querySelector('[aria-current]')
      scroll.scrollTop=active?active.offsetTop-scroll.clientHeight/2:0
    }
    draw(current)
  }
}
function archive(){
  const k=metric, measures=!['direction','state','technical','scalar'].includes(kind(k)),amount=kind(k)==='amount'
  const days=[...d.days].map(([label,rows])=>({label,rows,...stats(d,k,rows)}))
  const values=d.series[k].filter(finite)
  const top=Math.max(...values),bottom=Math.min(...values)
  const position=v=>top===bottom?50:100*(v-bottom)/(top-bottom)
  return `<section class="sheet"><h2>${tr('Recent archive')}</h2><p>${tr('Station days · available intervals only, including partial days. Choose a day to inspect its last observation.')}</p>
    ${pick(tr('Observation'),'archiveKey',keys.filter(k=>d.sensors[k].section!=='Station'||k===metric).map(k=>[k,sensorLabel(d.sensors[k])]),k)}
    <div class="scroll"><table><thead><tr><th>${tr('Day')}</th>${amount?`<th>${tr('Sum')} (${unit(k)})</th>`:measures?`<th>${tr('Low')} (${unit(k)})</th><th>${tr('Range')}</th><th>${tr('High')}</th><th>${tr('Mean')}</th>`:''}<th>${tr('Valid hours')}</th><th>${tr('Samples')}</th></tr></thead>
    <tbody>${days.map(s=>`<tr><td><button data-day="${s.rows.at(-1)}">${s.label}</button></td>
    ${amount?`<td>${fmt(k,s.sum)}</td>`:measures?`<td>${fmt(k,s.min)}</td><td><div class="distribution">${s.count?`<i style="left:${position(s.min)}%;width:${position(s.max)-position(s.min)}%;background:linear-gradient(90deg,${color(kind(k),s.min)},${color(kind(k),s.max)})"></i><b style="left:${position(s.mean)}%"></b>`:''}</div></td><td>${fmt(k,s.max)}</td><td>${fmt(k,s.mean)}</td>`:''}
    <td>${num(s.seconds/3600,2)}</td><td>${s.count}/${s.rows.length}</td></tr>`).join('')}</tbody></table></div></section>`
}
function updatePublication(){
  const label=$('#publication')
  if($('#diagnostics'))$('#diagnostics').textContent=diagnostics()
  if(label)label.textContent=date(d.generatedAt,d.timeZone,'full')
}
function diagnostics(){
  const years=Object.keys(d.archive?.years??{}).filter(y=>/^\d{4}$/.test(y)).sort()
  return ['WeatherPrism '+__SKIN_VERSION__, 'JSON v'+(d.revision?3:2),
    /^\d+\.\d+\.\d+$/.test(d.generatorVersion)?'Generator '+d.generatorVersion:'Generator —',
    new Date(d.generatedAt*1000).toISOString(), Number(d.archiveIntervalSeconds??d.durations.at(-1))/60+' min',
    keys.length+' '+tr('published channels'),
    years.length?'Archive '+years[0]+'–'+years.at(-1):'Archive —',
    'Sky '+Boolean(d.sky), 'PWA '+Boolean(navigator.serviceWorker?.controller)].join(' · ')
}
function station(){
  const span=stamp()-d.times[0]+d.durations[0]
  const recorded=d.durations.slice(0,selected+1).reduce((a,b)=>a+b,0)
  const hours=seconds=>num(seconds/3600,2)+' h'
  const window=recent(6)
  const rows=keys.slice().sort((a,b)=>Number(d.sensors[b].section==='Station')-Number(d.sensors[a].section==='Station')).map(k=>{
    const {last,count,valid,flat}=availability(d,k,selected)
    const constant=flat>=21600 && ['temperature','pressure'].includes(kind(k)) && flat>d.durations[selected]
    return `<tr><td><button data-key="${k}">${icon(kind(k))} ${title(k)}</button><small>${esc(k)}</small></td>
      <td>${reading(k)}${constant?`<small>${tr('Unchanged')} · ${hours(flat)}</small>`:''}</td>
      <td>${plot(d,k,window)}</td><td>${num(count)} / ${num(selected+1)}<small>${hours(valid)}</small></td>
      <td>${last===null?tr('Unavailable'):d.day(last)===d.day(stamp())?d.clock(last):date(last,d.timeZone,'full')}</td></tr>`
  }).join('')
  return `<section class="sheet telemetry"><h2>${tr('Station & telemetry')}</h2>
  <p>${esc(d.timeZone)} · ${d.durations[selected]/60} ${tr(d.preferences.publish_minutes===5?'min published interval':'min archive interval')} · ${keys.length} ${tr('published channels')} · ${num(selected+1)} ${tr('intervals')}</p>
  ${d.preferences.publish_minutes===5?`<p>${tr('Recent data combines five one-minute records per interval. Daily summaries use the original archive.')}</p>`:''}
  <p>${tr('Generated')} <span id="publication">${date(d.generatedAt,d.timeZone,'full')}</span> · <a href="./data/current.json">${d.revision?tr('JSON manifest v3'):'JSON v2'}</a></p>
  <details><summary>WeatherPrism ${__SKIN_VERSION__}</summary><p id="diagnostics">${esc(diagnostics())}</p>
  ${navigator.clipboard?'<button id="copyReport">'+esc(tr('Copy diagnostics'))+'</button>':''}</details>
  <p>${tr('Retained span through selection')} · ${hours(recorded)} / ${hours(span)} · ${tr(d.preferences.publish_minutes===5?'Publication gaps':'Archive gaps')} ${num((span-recorded)/60)} min</p>
  <div class="scroll" tabindex="0"><table><thead><tr><th>${tr('Observation')}</th><th>${tr('Selected')}</th><th>${tr('Recent 6 h')}</th><th>${tr('Valid / retained')}</th><th>${tr('Last reported')}</th></tr></thead>
  <tbody>${rows}</tbody></table></div>
  <p>${tr('WeeWX archive values may be measured or calculated. Constant temperature or pressure for six hours can be genuine. Missing intervals are excluded from sample counts.')}</p></section>`
}
let poll,pollSeconds,catchUp,catchStamp,catchIndex=0
const staleReport=()=>Date.now()/1000-d.times.at(-1)>(d.preferences.stale_intervals||2)*d.durations.at(-1)
function updateTitle(){
  const view=$('nav [aria-current=page]')||$('nav a[href="#overview"]')
  document.title=[page==='scene-view'?tr('Weather scene'):view.textContent,publicCopy(d.preferences,'title')||publicCopy(d.preferences,'public_name')||d.station,'WeatherPrism'].join(' · ')
}
function observationStatus(){
  $('#status').textContent=[d.demo?tr('Synthetic station'):staleReport()?tr('Stale report'):null,
    follow?tr('Latest observation'):tr('Historical observation'),
    follow?date(stamp(),d.timeZone,'full'):d.timeZone].filter(Boolean).join(' · ')
}
function configureStation(){
  const p=d.preferences
  const name=publicCopy(p,'public_name')||d.station
  $('.byline h1').textContent=name
  const year=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:d.timeZone}).format(new Date())
  $('#copyright').textContent=publicCopy(p,'copyright').replaceAll('{year}',year)||'© '+(publicCopy(p,'owner')||name)
  const links=$('#footerLinks')
  links.replaceChildren()
  for(const n of [1,2]){
    const url=publicURL(publicCopy(p,'footer_url_'+n)),label=publicCopy(p,'footer_label_'+n)
    if(!url||!label)continue
    const a=document.createElement('a')
    a.textContent=label
    a.href=url
    a.rel='noreferrer'
    links.append(a)
  }
  links.hidden=!links.childElementCount
  $('#versions').textContent=p.show_versions?
    ['WeatherPrism '+__SKIN_VERSION__,p.weewx_version&&'WeeWX '+p.weewx_version].filter(Boolean).join(' · '):''
  const identity=$('#identity')
  identity.replaceChildren()
  const logo=publicURL(p.logo)
  if(logo){
    const img=new Image()
    img.alt=''
    img.referrerPolicy='no-referrer'
    img.onerror=()=>img.remove()
    img.src=logo
    identity.append(img)
  }
  identity.append(['description','location','owner'].map(k=>publicCopy(p,k)).filter(Boolean).join(' - '))
  if(publicURL(p.website)){
    const a=document.createElement('a')
    a.href=publicURL(p.website)
    a.rel='noreferrer'
    a.textContent=new URL(a.href).hostname||d.station
    identity.append(' ',a)
  }
  identity.hidden=!identity.textContent&&!logo
  const nav=$('nav')
  const pages=p.pages||['overview','observations','archive','climate','almanac','station']
  for(const a of [...nav.children]){
    a.hidden=!pages.includes(a.hash.slice(1))||(a.hash==='#almanac'&&!d.sky)||(a.hash==='#climate'&&!d.archive)
  }
  for(const name of pages){
    const a=[...nav.children].find(a=>a.hash==='#'+name)
    if(a)nav.append(a)
  }
  if(hosted){
    clearTimeout(catchUp)
    catchUp=undefined
    const seconds=Math.max(15,Number(p.refresh_seconds)||60)
    if(seconds!==pollSeconds){
      clearInterval(poll)
      pollSeconds=seconds
      poll=setInterval(refresh,seconds*1000)
    }
  }
}
function currentMedia(){
  const p=d?.preferences
  const host=$('#profile'),media=$('#media')
  const station=page==='station' && d?.times.length
  const active=follow && !playing && !failed && navigator.onLine
  const webcam=station && p.profile_webcam && p.media?.Webcam
  const still=station && publicURL(p.profile_photo) && p.profile_photo
  const camera=webcam && active
  const note=station && publicCopy(p,'profile_note')
  const link=station && publicURL(p.profile_url)
  const visible=!!(note || link || still || camera)
  host.hidden=!visible
  if(visible){
    const copy=$('#profileCopy')
    const label=publicCopy(p,'profile_label')||tr('Station')
    const html=`<h2>${esc(tr('About this station'))}</h2>${note?`<p>${esc(note)}</p>`:''}
      ${link?`<a href="${esc(link)}" rel="noreferrer">${esc(label)}</a>`:''}`
    if(copy.innerHTML!==html)copy.innerHTML=html
    if(media.parentElement!==host)host.append(media)
  }else if(media.parentElement===host)$('#workspace').after(media)
  const caption=station && publicCopy(p,'profile_caption')
  const alt=station && publicCopy(p,'profile_alt')
  const slots=camera?{Webcam:{...webcam,live:true,fallback:still,caption,photoAlt:alt}}:
    still?{Photo:{source:still,alt,label:caption,still:true}}:
    page==='overview' && active && d?.times.length?p.media:null
  showMedia(slots,d?.timeZone)
}
const updateScene=sceneTimeline(WeatherScene)
function sceneAllowed(){
  return choices.scene_mode.includes(prefs.scene_mode) && prefs.scene_mode!=='none' &&
    (d.preferences.scene_package||'robins-retreat')==='robins-retreat'
}
function sceneReadings(){
  const fields=['outTemp','windSpeed','windGust','rain','outHumidity','barometer'].filter(k=>keys.includes(k))
  if(!fields.length)fields.push(heroKey())
  return fields.map(k=>{
    if(k==='rain'){
      const rain=windowStats(d,k,selected,6)
      const partial=rain.coverage<1?' · '+tr('partial'):''
      return `<div>${icon('amount')} ${tr('Rain')} · ${tr('Last 6 h')}${partial}<strong>${reading(k,rain.total)}</strong></div>`
    }
    const dir=k==='windSpeed'?'windDir':k==='windGust'?'windGustDir':null
    const bearingLabel=dir?windLabel(d.series,dir,selected):''
    return `<div>${icon(kind(k))} ${title(k)}<strong>${reading(k)} ${esc(bearingLabel)}</strong></div>`
  }).join('')
}
function render(){
  if(!d || !keys.length || !d.times.length)return
  if(!$('#unavailable').hidden)return
  currentMedia()
  if(page==='scene-view' && !sceneAllowed()){
    history.replaceState(history.state,'',follow?'#overview':replayLink('overview'))
    return route()
  }
  const overview=page==='overview',large=page==='scene-view'
  const analysis=(overview || page==='observations')?analyze(d,selected):null
  showInsights($('#brief'),$('#context'),analysis?{data:d,selected,analysis,scales,color,
    jump:(key,index)=>{
      metric=key
      if(index===selected)render()
      else seek(index)
      $('#chart').focus({preventScroll:true})
      $('#chart').scrollIntoView({block:'nearest'})
    }}:null)
  const scene=$('#scene')
  $('#sceneTools').hidden=!large
  $('#content').classList.toggle('immersive',large)
  $('#hero').hidden=!overview && !large
  if(large){
    scene.removeAttribute('href')
    scene.removeAttribute('aria-label')
    $('#sceneBack').href=follow?'#overview':replayLink('overview')
    $('#sceneBack').textContent='←︎ '+tr('Overview')
    $('#sceneReplay').href=replayLink()
    $('#sceneReplay').innerHTML=replayIcon
    $('#sceneReplay').title=tr('Replay link')
    $('#sceneReplay').setAttribute('aria-label',tr('Replay link'))
    const hash=follow?'#scene-view':replayLink()
    if(location.hash!==hash)history.replaceState(history.state,'',hash)
  }else if(overview){
    scene.href=follow?'#scene-view':replayLink('scene-view')
    scene.setAttribute('aria-label',tr('Open weather scene'))
  }
  const atlas=(page==='archive'||page==='climate') && d.archive
  $('#timeline').hidden=page==='archive'||page==='climate'
  $('#conditions').innerHTML=large?sceneReadings():overview?hero():''
  const showScene=large || (sceneAllowed() && overview && prefs.density==='experience')
  updateScene(scene,d,selected,d.preferences.scene_minutes??30,showScene?{
    timeZone:d.timeZone, hemisphere:d.preferences.hemisphere||'unknown',
    wildlife:d.preferences.scene_wildlife!==false,
    packageId:d.preferences.scene_package||'robins-retreat',
    mode:reduced.matches || prefs.motion==='Reduced'?'static':prefs.scene_mode,
    motion:!reduced.matches && prefs.motion!=='Reduced'
  } : null)
  $('#timeline').classList.toggle('replaying',!follow)
  $('#cursor').value=selected
  $('#cursor').style.setProperty('--progress',(d.times.length===1?50:selected*100/(d.times.length-1))+'%')
  const activeDay=d.day(stamp()-1)
  for(const button of $('#dates').children){
    const active=button.title===activeDay
    if(active)button.setAttribute('aria-current','date')
    else button.removeAttribute('aria-current')
  }
  const sample=finite(val(metric))
    ? [fmt(metric,val(metric)),unit(metric),windLabel(d.series,metric,selected)].filter(Boolean).join(' ')
    : tr('Unavailable')
  $('#cursor').setAttribute('aria-valuetext',
    [date(stamp(),d.timeZone,'full'),sensorLabel(d.sensors[metric]),sample].join(' · '))
  $('#timeline time').textContent=time(selected)
  $('#previous').disabled=selected===0
  $('#next').disabled=selected===d.times.length-1
  $('#latest').setAttribute('aria-pressed',String(follow))
  observationStatus()
  const w=$('#workspace')
  $('#sky').hidden=!d.sky || (!overview && page!=='almanac')
  if(!$('#sky').hidden)showSky($('#sky'),d.sky,selected,stamp(),d.clock,!overview,d.timeZone,d.ephemeris,!$('#skyLink').hidden)
  $('#atlas').hidden=!atlas
  if(large){
    w.replaceChildren()
  }else if(atlas){
    w.replaceChildren()
    $('#status').textContent=[d.demo?tr('Synthetic station'):null,tr('Station history'),d.timeZone].filter(Boolean).join(' · ')
    const iso=new Intl.DateTimeFormat('sv-SE',{timeZone:d.timeZone,year:'numeric',month:'2-digit',day:'2-digit'})
    const recent=Object.fromEntries(d.times.map((t,i)=>[iso.format((t-1)*1000),i]))
    mountAtlas($('#atlas'),{recover:archiveRecovery(d),archive:d.archive,embedded:d.embeddedYears,climate:page==='climate',
      temp:prefs.temperature,speed:prefs.speed,station:d.station,zone:d.timeZone,demo:d.demo,recent,color})
  }else if(page==='almanac'){
    w.innerHTML=`<h2>${d.day(stamp())} · ${d.clock(stamp())}</h2><p>${tr('Computed positions · station time · full local day')}</p>`
  }else if(page==='archive'){
    w.innerHTML=archive()
    $('#archiveKey').onchange=e=>{metric=e.target.value;render();restoreSelect('archiveKey')}
  }else if(page==='station'){
    w.innerHTML=station()
    const copy=$('#copyReport')
    if(copy)copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(diagnostics());copy.textContent='✓ '+tr('Copy diagnostics')}
      catch{copy.textContent=tr('Unavailable')}
    }
  }
  else {
    const visible=keys.filter(k=>d.sensors[k].section!=='Station')
    const more=matchMedia('(min-width:2100px), (min-width:1001px) and (max-width:1250px)').matches
    const core=['outTemp','windSpeed','rain'].filter(k=>visible.includes(k))
    const featured=[heroKey(),...core]
    if(heroKey()==='outTemp') featured.push('appTemp')
    if(heroKey()!=='windSpeed' && keys.includes('windSpeed')) featured.push('windDir','windGust','windGustDir')
    if(heroKey()!=='rain' && keys.includes('rain')) featured.push('rainRate')
    const instruments=d.preferences.instruments?.filter(k=>keys.includes(k))??
      [...core,...visible.filter(k=>!featured.includes(k))].slice(0,more?12:9)
    const list=overview?instruments:visible
    const rose=!overview && keys.includes('windSpeed') && keys.includes('windDir')
    w.innerHTML=`<div class="explore ${overview?'':'detail'} ${list.length<3?'sparse':''}"><section id="chart" tabindex="-1"></section>${rose?'<div id="rose"></div>':''}<div class="instruments">${list.map(instrument).join('')}</div></div>`
    chart()
  }
}
const transport=path=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
const playIcon=transport('M7 4L20 12 7 20Z')
$('#previous').innerHTML=transport('M15 5L8 12 15 19')
$('#next').innerHTML=transport('M9 5L16 12 9 19')
$('#play').innerHTML=playIcon
function stop(){
  clearInterval(playing)
  playing=null
  $('#play').innerHTML=playIcon
  $('#play').setAttribute('aria-label',tr('Play observations'))
}
function seek(i,auto=false,latest=false){
  if(!auto) stop()
  selected=Math.max(0,Math.min(i,d.times.length-1))
  follow=latest
  connection()
  render()
}
function route(){
  stop()
  if(!d || !keys.length || !d.times.length)return
  const previousPage=page
  const [name,query]=location.hash.slice(1).split('?')
  page=name==='scene-view' && sceneAllowed()?name:[...document.querySelectorAll('nav a')].some(a=>!a.hidden&&a.hash==='#'+name)?name:'overview'
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page?'page':'false'))
  updateTitle()
  const notice=$('#unavailable')
  if(!notice.hidden){
    notice.hidden=true
    selected=d.times.length-1
    follow=true
  }
  if(query && ['overview','observations','scene-view'].includes(name)){
    const params=new URLSearchParams(query)
    const raw=params.get('at')
    const i=/^-?\d+$/.test(raw)?d.times.indexOf(Number(raw)):-1
    const sensor=params.get('sensor')
    if(i<0 || !keys.includes(sensor)){
      follow=false
      connection()
      $('#status').textContent=tr('Replay unavailable')
      updateScene($('#scene'),d,selected,30,null)
      $('#sceneTools').hidden=$('#hero').hidden=$('#timeline').hidden=$('#sky').hidden=$('#atlas').hidden=true
      $('#workspace').replaceChildren()
      showInsights($('#brief'),$('#context'),null)
      notice.hidden=false
      $('#reason').textContent=i<0?tr('This observation has expired or was never recorded.'):tr('This sensor is no longer published.')
      return
    }
    selected=i
    metric=sensor
    follow=false
    const period=Number(params.get('hours'))
    hours=[3,24,72,168].includes(period)?period:24
    compare=params.get('compare')==='1'
  }
  connection()
  render()
  if(previousPage && previousPage!==page && (page==='scene-view'||previousPage==='scene-view')){
    if(keyboard)$('#content').focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  if(previousPage && previousPage!==page && prefs.motion!=='Reduced' &&
    matchMedia('(prefers-reduced-motion: no-preference)').matches){
    const target=$(page==='almanac'?'#sky':['archive','climate'].includes(page)?'#atlas':'#workspace')
    target.animate([{opacity:.78,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
      {duration:170,easing:'ease-out'})
  }
}
let cached=new Map(),loading=false
async function assemble(manifest,signal) {
  if(manifest.schemaVersion===2)return manifest
  const {chunks,order}=manifest
  if(manifest.schemaVersion!==3 || !Array.isArray(chunks) || chunks.length>8)throw Error('Invalid manifest')
  const next=new Map()
  const data={...manifest,schemaVersion:2,times:[],durations:[],series:Object.fromEntries(order.map(k=>[k,[]]))}
  if(manifest.solarDays)data.sky={days:manifest.solarDays,events:manifest.skyEvents,calendar:manifest.skyCalendar,positions:[]}
  const blocks=await Promise.all(chunks.map(async ({file})=>{
    if(!/^wp3-[a-f0-9]{64}\.json$/.test(file))throw Error('Invalid chunk name')
    if(cached.has(file))return cached.get(file)
    const response=await fetch('./data/recent/'+file,{signal,cache:'no-store'})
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
let saved=false
function connection(){
  currentMedia()
  const notice=$('#connection')
  notice.hidden=!hosted || (navigator.onLine && !failed)
  notice.textContent=[
    !navigator.onLine?tr('Offline'):failed?tr('Refresh failed'):null,
    d?.times.length?(saved?tr('Showing saved observations'):tr('Last available report')):null,
    d?.times.length?time(d.times.length-1):null
  ].filter(Boolean).join(' \u00b7 ')
  $('#refresh').hidden=!hosted || !follow
  $('#refresh').disabled=loading
  $('#refresh').setAttribute('aria-busy',String(loading))
}
function paused(){
  return document.hidden || playing || !follow || $('dialog').open
}
let lastContent,retryTimer,wakeTimer
function archiveRecovery(report){
  const original=report.archive
  return async()=>{
    if(!hosted || d!==report || d.archive!==original)return false
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),15000)
    let latest
    try{
      const response=await fetch('./data/current.json',{cache:'no-store',signal:controller.signal})
      if(!response.ok)return false
      latest=await response.json()
    }finally{clearTimeout(timer)}
    if(d!==report || d.archive!==original || latest.station!==d.station || latest.timeZone!==d.timeZone ||
       !latest.archive?.years || JSON.stringify(latest.archive.years)===JSON.stringify(original.years) ||
       JSON.stringify(latest.archive.sensors)!==JSON.stringify(original.sensors))return false
    d.archive=latest.archive
    if(page==='archive'||page==='climate')render()
    return true
  }
}
function refresh(){
  if(hosted && !paused())load()
}
// Focus and visibility often fire together. A suspended request can fail
// after resume, so allow one delayed recovery with a fresh timeout.
function wake(){
  clearTimeout(wakeTimer)
  wakeTimer=setTimeout(refresh,200)
}
function ready(){
  const sample=$('#snapshot #sample')
  if(sample){
    const footer=$('footer a[href="./data/current.json"]')
    footer.href=sample.href
    footer.id='sample'
    footer.download='current.json'
  }
  $('#snapshot')?.remove()
  $('#startup')?.remove()
}
async function load(retried=false){
  if(loading)return
  clearTimeout(retryTimer)
  loading=true
  connection()
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),15000)
  try{
    let raw,content,restored=false
    try{
      const response=await fetch($('#sample')?.href || './data/current.json',
        {cache:'no-store',signal:controller.signal})
      if(!response.ok)throw Error('Station unavailable')
      const manifest=await response.json()
      if(d && paused())return
      // Compare only against a successfully assembled manifest. Legacy v2 has inline data.
      if(manifest.schemaVersion===3 && manifest.revision && finite(manifest.generatedAt)){
        const {revision,generatedAt,...body}=manifest
        content=JSON.stringify(body)
      }
      if(d && content && content===lastContent && !failed && keys.length && d.times.length){
        d.generatedAt=manifest.generatedAt
        d.revision=manifest.revision
        if(page==='station')updatePublication()
        if(!d.demo && !['archive','climate'].includes(page) && staleReport())
          observationStatus()
        return
      }
      raw=await assemble(manifest,controller.signal)
    }catch(error){
      if(d)throw error
      raw=await readRecent()
      if(!raw)throw error
      restored=true
    }
    if(d && paused())return
    const next=prepare(raw)
    const animate=d && follow && next.times.at(-1)>d.times.at(-1) && !document.hidden &&
      !reduced.matches && prefs.motion!=='Reduced' && captureUpdate()
    saved=failed=restored
    if(!restored && hosted)void saveRecent(raw)
    if(!d){
      hours=Number(next.preferences.chart_hours)||24
      compare=next.preferences.compare===true
    }
    lastContent=content
    d=next
    if(!d.archive || !d.times.length || !d.order.length){
      mountAtlas($('#atlas'),null)
      $('#atlas').hidden=true
    }
    keys=d.order
    if(!keys.length || !d.times.length){
      updateScene($('#scene'),d,0,30,null)
      options()
      showInsights($('#brief'),$('#context'),null)
      $('#workspace').replaceChildren()
      $('#timeline').hidden=$('#hero').hidden=$('#sky').hidden=true
      ready()
      return
    }
    selected=d.times.length-1
    if(!keys.includes(metric)) metric=keys.includes(d.preferences.primary)?d.preferences.primary:keys.find(k=>d.sensors[k].section!=='Station')||keys[0]
    $('#timeline').hidden=false
    $('#lightRail').innerHTML=daylightRail(d)
    $('#cursor').max=d.times.length-1

    options()
    // The startup snapshot hides the workspace. A zero width selects sparkline geometry.
    ready()
    route()
    if(animate && follow && prefs.motion!=='Reduced')animate()
  }catch(error){
    failed=true
    $('#startup')?.remove()
    if(!d) $('#status').textContent=tr('Unable to read the station report. Check schema and reload.')
    console.warn(error)
  }finally{
    clearTimeout(timeout)
    loading=false
    connection()
    // A late minute report may miss both the regular poll and the first retry.
    // Bound the extra reads per archive stamp, including unchanged manifests.
    if(hosted && !failed && !paused() && !catchUp && d?.times.length && !d.demo &&
       d.durations.at(-1)===60 && Number(d.preferences.refresh_seconds||60)===60){
      const last=d.times.at(-1)
      if(last!==catchStamp){catchStamp=last;catchIndex=0}
      const age=Date.now()/1000-last
      const delay=[10,15,20][catchIndex]
      if(age>=60 && age<120 && delay && age+delay<120){
        catchUp=setTimeout(()=>{
          catchUp=undefined
          catchIndex++
          refresh()
        },delay*1000)
      }
    }
    if(hosted && failed && !retried && navigator.onLine && !paused()){
      retryTimer=setTimeout(()=>{if(!paused() && navigator.onLine)load(true)},1500)
    }
  }
}
const startupLanguage=readOverrides().language
configure({...profiles.metric,language:choices.language.includes(startupLanguage)?startupLanguage:'auto',region:'language',clock:'24'})
document.getElementById("startup").textContent="WeatherPrism · "+tr("Reading station report…")
window.addEventListener('languagechange',()=>{
  if(d){apply();if(keys.length && d.times.length)render()}
})
localizeChrome()
$('#status').textContent=tr('Reading station report…')
$('#settings').onclick=()=>{stop();$('dialog').showModal()}
$('.skip').onclick=e=>{
  e.preventDefault()
  $('#content').focus({preventScroll:true})
  $('#content').scrollIntoView()
}
$('#cursor').oninput=e=>seek(+e.target.value,false,+e.target.value===d.times.length-1)
$('#cursor').onchange=()=>{if(follow)refresh()}
$('#previous').onclick=e=>seek(e.shiftKey?advance(d.times,selected,-300):selected-1)
$('#next').onclick=e=>seek(e.shiftKey?advance(d.times,selected,300):selected+1)
$('#latest').onclick=()=>{seek(d.times.length-1,false,true);refresh()}
$('#play').onclick=()=>{
  if(playing)return stop()
  if(selected===d.times.length-1)seek(0)
  $('#play').innerHTML=transport('M8 5V19M16 5V19')
  $('#play').setAttribute('aria-label',tr('Pause observations'))
  playing=setInterval(()=>{
    seek(advance(d.times,selected,900),true)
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
reduced.addEventListener('change',()=>render())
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
document.onvisibilitychange=()=>{if(document.hidden)stop();else wake()}
if(hosted){
  startWorker($('#install'))
  $('#refresh').onclick=refresh
  window.addEventListener('offline',connection)
  window.addEventListener('online',refresh)
  window.addEventListener('focus',wake)
  window.addEventListener('pageshow',event=>{if(event.persisted)wake()})
  $('dialog').addEventListener('close',wake)
  poll=setInterval(refresh,60000)
}
load()
