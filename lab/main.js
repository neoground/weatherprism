import {analyze} from '../frontend/analysis.ts'
import {artLight,resolveScene,packages} from '../frontend/scenery/package.js'
import {createRenderer} from '../frontend/scenery/renderer.js'
import {characters} from '../frontend/scenery/mascot.js'

const $=id=>document.getElementById(id)
const pack=packages['robins-retreat']
const defaults={sun:24,az:202,moon:22,moonAz:205,phase:80,cloud:10,temp:7,rh:67,speed:4,gust:7,from:260,rate:0,storm:false}
const visits={'Flower visitors':['meadow','spring'],'Fireflies':['lakeside','summer'],'Feeder visit':['cottage','snowy-winter']}
const presetSeason={'Spring shower':'spring','Summer evening':'summer','Autumn storm':'autumn','Heavy snow':'winter'}
const presets={
 'Spring shower':{sun:19,temp:13,cloud:65,rate:2},'Summer evening':{sun:3,temp:23,speed:2,gust:3},
 'Flower visitors':{temp:20,speed:1,gust:3},'Fireflies':{temp:19,speed:1,gust:2,sun:-14},'Feeder visit':{temp:-3,speed:1,gust:3},
 'Clear morning':{},'Still water':{speed:0,gust:0},'Gust fronts':{speed:3,gust:17,cloud:52,from:282},
 'Valley mist':{sun:-4,cloud:56,rh:99,speed:0,gust:0},
 'Foggy sunrise':{sun:2,cloud:65,rh:99,speed:1,gust:2},
 'Wet snow & rain':{temp:1,cloud:86,rate:6,speed:3,gust:5},'Drizzle':{cloud:82,rate:.3},'Autumn storm':{cloud:98,rate:21,speed:12,gust:21,storm:true},
 'Heavy snow':{temp:-4,cloud:94,rate:11},'Windy twilight':{sun:-3,speed:11,gust:18},
 'Rainy night':{sun:-22,rate:14,cloud:96},'Moonlight':{sun:-20}
}
let selected='Clear morning',maps=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let frames=0,total=0,since=performance.now()
const disabled=new Set()
const tools={disabled,
 adjust(a){
   if(disabled.has('grade')){a.grade='none';a.thermal=0}
   if(disabled.has('mist'))a.haze=0
   if(disabled.has('lightning'))a.storm=false
 },
 sample(ms,count){
   frames++;total+=ms
   const elapsed=performance.now()-since
   if(paused||elapsed>800){
     $('stats').textContent=(paused?'Static':Math.round(frames*1000/elapsed)+' fps')+' · '+(total/frames).toFixed(2)+' ms draw · '+count+' particles'
     since=performance.now();frames=total=0
   }
 }}
const renderer=createRenderer($('scene'),tools)
function group(title,open=true){
 const d=document.createElement('details')
 d.open=open
 d.innerHTML='<summary>'+title+'</summary>'
 $('controls').append(d)
 return d
}
function select(parent,id,label,options){
 parent.insertAdjacentHTML('beforeend',`<label>${label}<select id="${id}">${options.map(o=>`<option value="${o}">${o[0].toUpperCase()+o.slice(1)}</option>`).join('')}</select></label>`)
}
function range(parent,id,label,min,max,unit='',step=1){
 parent.insertAdjacentHTML('beforeend',`<label for="${id}">${label}<output id="${id}Value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" data-unit="${unit}">`)
}
const scene=group('Landscape')
select(scene,'place','Location',Object.keys(pack.locations))
select(scene,'season','Season',['winter','snowy-winter','spring','summer','autumn'])
select(scene,'light','Lighting',['daylight','twilight','night'])
const weather=group('Weather')
select(weather,'type','Precipitation',['automatic','rain','mixed','snow','dry'])
range(weather,'rate','Rate',0,35,' mm/h',.1)
range(weather,'temp','Temperature',-20,35,' °C')
range(weather,'rh','Relative humidity',10,100,' %')
range(weather,'cloud','Cloud cover',0,100,' %')
range(weather,'speed','Wind speed',0,30,' m/s')
range(weather,'gust','Gust',0,45,' m/s')
range(weather,'from','Wind from',0,360,'°')
weather.insertAdjacentHTML('beforeend','<label>Lightning activity<input id="storm" type="checkbox"></label>')
const sky=group('Sun and moon',false)
range(sky,'sun','Solar altitude',-50,85,'°')
range(sky,'az','Solar azimuth',0,360,'°')
range(sky,'moon','Lunar altitude',-45,85,'°')
range(sky,'moonAz','Lunar azimuth',0,360,'°')
range(sky,'phase','Illuminated',0,100,' %')
select(sky,'wax','Moon',['waxing','waning'])
const bird=group('Robin',false)
select(bird,'pose','Activity',['automatic','hidden',...Object.keys(characters.robin.poses)])
select(bird,'anchor','Placement',['automatic','1','2','3'])
range(bird,'seed','Scene seed',0,100)
scene.insertAdjacentHTML('beforeend','<label>Christmas lights<input type="checkbox" id="christmas"></label><label>New Year’s Eve fireworks<input type="checkbox" id="fireworks"></label>')
const fx=group('Effect layers',false)
const layers={sky:'Cloud motion',water:'Water motion',grass:'Vegetation',feeder:'Feeder',tree:'Branches',celestial:'Celestial',grade:'Grading',mist:'Mist',rain:'Precipitation',lightning:'Lightning',smoke:'Smoke',windows:'Windows',drift:'Debris',mascot:'Robin',wildlife:'Wildlife'}
fx.insertAdjacentHTML('beforeend','<div id="effects">'+Object.entries(layers).map(([id,name])=>`<label><input type="checkbox" checked id="fx-${id}">${name}</label>`).join('')+'</div>')
function overlay(s){
 const map=$('map')
 map.setAttribute('viewBox','0 0 '+s.grid.join(' '))
 map.innerHTML=maps?`<g stroke-width="1" fill-opacity=".2">
 ${['sky','water'].map(k=>s[k]?`<polygon points="${s[k].join(' ')}" fill="#40eaff" stroke="#40eaff"/>`:'').join('')}
 ${[...s.vegetation,...s.branches||[]].map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="#adff52" fill="#adff52"/>`).join('')}
 ${[s.smoke,s.puddle,...s.windows||[]].filter(Boolean).map(([x,y,r,h])=>`<ellipse cx="${x}" cy="${y}" rx="${r||4}" ry="${h||r||4}" fill="orange" stroke="orange"/>`).join('')}
 ${[...s.flowers||[],...s.fireflies||[],s.visitor].filter(Boolean).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#ffb5fa" stroke="#ff78ce"/>`).join('')}
 ${s.anchors.map(([x,y,w],i)=>`<circle cx="${x}" cy="${y}" r="${w/2}" stroke="white"/><text x="${x}" y="${y}" fill-opacity="1" fill="white" font-size="9">${i+1}</text>`).join('')}</g>`:''
}
let token=0
async function render(){
 const id=++token
 for(const button of $('presets').children)button.setAttribute('aria-pressed',button.textContent===selected)
 const n=k=>Number($(k).value)
 for(const el of $('controls').querySelectorAll('input[type=range]'))$(el.id+'Value').value=el.value+el.dataset.unit
 const type=$('type').value
 const rate=type==='dry'?0:n('rate')
 const temp=n('temp'),rh=n('rh')
 const gamma=Math.log(rh/100)+17.62*temp/(243.12+temp)
 const values={outTemp:temp,dewpoint:243.12*gamma/(17.62-gamma),outHumidity:rh,windSpeed:n('speed'),windGust:n('gust'),windDir:n('from'),rain:rate/6,rainRate:rate,cloudcover:n('cloud'),lightning_strike_count:+$('storm').checked}
 const conditions=analyze({times:[0],durations:[600],order:Object.keys(values),series:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,[v]])),timeZone:'UTC',sky:{positions:[[n('sun'),n('az'),n('moon'),n('phase'),$('wax').value==='waxing',n('moonAz')]]}},0).conditions
 const phase={rain:'rain likely',mixed:'mixed precipitation possible',snow:'snow possible'}[type]
 if(rate && phase)conditions.precipitation.phase=phase
 conditions.season=$('season').value
 $('light').value=artLight(conditions.solarElevation)
 const input={packageId:pack.id,location:$('place').value,conditions,mode:paused?'static':'animated',timestamp:0,timeZone:'UTC',christmas:$('christmas').checked,fireworks:$('fireworks').checked,seed:n('seed')}
 const variant=resolveScene(input)
 $('status').textContent=[variant.asset.replace('.webp',''),variant.snowpack?'Snow cover':conditions.season===variant.appearance?'':'Winter fallback',conditions.fogPossible?'Fog possible':''].filter(Boolean).join(' · ')
 $('json').textContent=JSON.stringify(input,null,2)
 overlay(variant)
 disabled.clear()
 for(const key in layers)if(!$('fx-'+key).checked)disabled.add(key)
 if(disabled.has('water'))variant.pilings=null
 for(const key of ['smoke','drift','windows'])if(disabled.has(key))variant[key]=null
 const pose=$('pose').value
 if(pose==='hidden')disabled.add('mascot')
 tools.pose=pose==='automatic'?null:pose
 for(const opt of $('anchor').options)opt.disabled=Number(opt.value)>variant.anchors.length
 if($('anchor').selectedOptions[0].disabled)$('anchor').value='automatic'
 if(n('anchor'))variant.anchors=[variant.anchors[n('anchor')-1]]
 $('pause').textContent=paused?'Animate':'Static'
 await renderer.update(variant,input,variant.appearance)
 if(id===token && $('scene').querySelector('img'))$('original').src=$('scene').querySelector('img').src
}
function apply(name){
 selected=name
 for(const [key,value] of Object.entries({...defaults,...presets[name]})){
   if(key==='storm')$(key).checked=value
   else $(key).value=value
 }
 $('type').value='automatic'
 if(visits[name]){
   const [place,season]=visits[name]
   $('place').value=place
   $('season').value=season
   $('seed').value=0
   tools.restartVisit=true
 }
 $('season').value=presetSeason[name]??$('season').value
 render()
}
for(const name in presets){
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>apply(name)
 $('presets').append(b)
}
$('controls').oninput=e=>{
 const id=e.target.id
 if((id==='christmas'||id==='fireworks') && e.target.checked){
   if(id==='christmas' && !$('season').value.endsWith('winter'))$('season').value='winter'
   if(id==='fireworks'||$('light').value==='daylight')$('sun').value=-22
   selected=''
 }
 if(id==='light')$('sun').value={daylight:24,twilight:-3,night:-22}[e.target.value]
 if(id==='type' && Number($('rate').value)===0 && ['rain','mixed','snow'].includes(e.target.value))$('rate').value=5
 if(id in defaults || ['type','light'].includes(id))selected=''
 render()
}
$('mask').onclick=()=>{maps=!maps;$('mask').textContent=maps?'Hide mappings':'Show mappings';render()}
$('pause').onclick=()=>{paused=!paused;render()}
$('split').oninput=()=>$('frame').style.setProperty('--cut',$('split').value+'%')
$('compare').onclick=()=>{$('split').value=$('split').value==='100'?0:100;$('split').oninput()}
$('reset').onclick=()=>location.reload()
$('seed').value=0
apply(selected)
