import de from './locales/de.ts'

type Settings = Record<string,string>
type Sensor = {unit:string;kind?:string;digits:number;label?:string}
type Catalog = {name:string;locale:string;messages:Settings;directions:string[]}
export const languages:Record<string,Catalog>={
  en:{name:'English',locale:'en-GB',messages:{auto:'Automatic',aviation:'Aviation'},directions:'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ')},de
}
export const profiles:Record<string,Settings>={
  metric:{temperature:'°C',speed:'m/s',pressure:'hPa',rain:'mm',height:'m',distance:'km'},
  european:{temperature:'°C',speed:'km/h',pressure:'hPa',rain:'mm',height:'m',distance:'km'},
  us:{temperature:'°F',speed:'mph',pressure:'inHg',rain:'in',height:'ft',distance:'mi'},
  british:{temperature:'°C',speed:'mph',pressure:'hPa',rain:'mm',height:'m',distance:'mi'},
  marine:{temperature:'°C',speed:'kn',pressure:'hPa',rain:'mm',height:'m',distance:'nmi'},
  aviation:{temperature:'°C',speed:'kn',pressure:'hPa',rain:'mm',height:'ft',distance:'nmi'}
}
// Canonical input × factor + offset. Precision overrides are display-only.
type Rule=[factor:number,offset?:number,digits?:number]
const rules:Record<string,Record<string,Rule>>={
  temperature:{'°C':[1],'°F':[1.8,32],K:[1,273.15,2]},
  speed:{'m/s':[1],'km/h':[3.6],mph:[3600/1609.344],kn:[3600/1852]},
  pressure:{hPa:[1],mbar:[1],kPa:[.1,0,2],inHg:[100/3386.389,0,3],mmHg:[100/133.322387415,0,2]},
  rain:{mm:[1],in:[1/25.4,0,3]},
  height:{m:[1],ft:[1/.3048]},
  distance:{km:[1],mi:[1/1.609344],nmi:[1/1.852]}
}
const groups:Record<string,[string,string]>={
  temperature:['temperature','°C'],wind:['speed','m/s'],pressure:['pressure','hPa'],
  amount:['rain','mm'],depth:['rain','mm'],rate:['rain','mm/h'],height:['height','m'],distance:['distance','km']
}
export const units:Record<string,string[]>=Object.fromEntries(Object.entries(rules).map(([k,r])=>[k,Object.keys(r)]))
export const regions=['language','browser','en-GB','en-US','de-DE','de-AT','de-CH','fr-FR','es-ES','es-MX','pt-PT','pt-BR','it-IT','nl-NL','pl-PL']
let active=languages.en,region='en-GB',clock='24',settings:Settings=profiles.metric
const numbers=new Map<string,Intl.NumberFormat>()
const dates=new Map<string,Intl.DateTimeFormat>()
export const directions=()=>active.directions
export const bearing=(v:number)=>Number.isFinite(v)&&v>=0&&v<=360?directions()[Math.round(v/22.5)%16]:''
export const t=(key:string,args:Record<string,string|number>={})=>{
  const text=Object.hasOwn(active.messages,key)?active.messages[key]:key.split('::').at(-1)!
  return text.replace(/\{(\w+)\}/g,(token,k)=>Object.hasOwn(args,k)?String(args[k]):token)
}
function locale(tag:string|undefined){
  if(!tag)return
  try{return new Intl.Locale(tag)}catch{return}
}
export function resolveLocale(prefs:Settings,browser=globalThis.navigator){
  const tags=[...(browser?.languages??[]),browser?.language].map(locale).filter(l=>l!==undefined)
  const automatic=!prefs.language || prefs.language==='auto'
  const match=automatic?tags.find(l=>Object.hasOwn(languages,l.language)):undefined
  const code=(automatic?match?.language:prefs.language)??'en'
  const catalog=Object.hasOwn(languages,code)?languages[code]:languages.en
  const primary=tags[0]
  const explicit=regions.includes(prefs.region)&&!['language','browser'].includes(prefs.region)
  const regional=explicit?locale(prefs.region):prefs.region==='browser'?primary:automatic?match??primary:locale(catalog.locale)
  // Prefer a real browser region over the catalogue's default (e.g. fr-CA, not fr-FR).
  const resolved=regional?.region?regional:regional&&Object.hasOwn(languages,regional.language)
    ?locale(languages[regional.language].locale):regional
  return {catalog,region:resolved?.baseName??catalog.locale,territory:resolved?.region}
}
const europeanRegions=new Set('AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GI GR HR HU IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM TR UA VA XK'.split(' '))
export function regionalPreset(territory?:string){
  if(territory==='GB')return 'british'
  if(territory==='US')return 'us'
  return territory&&europeanRegions.has(territory)?'european':'metric'
}
export function resolveUnits(station:Settings,overrides:Settings,territory?:string){
  const valid=(id:string)=>id==='auto'||Object.hasOwn(profiles,id)
  const visitorPreset=valid(overrides.preset)
  const preset=visitorPreset?overrides.preset:valid(station.preset)?station.preset:'auto'
  const base=profiles[preset==='auto'?regionalPreset(territory):preset]
  const values=Object.fromEntries(Object.keys(units).map(k=>[k,
    [overrides[k],visitorPreset?undefined:station[k],base[k]].find(v=>v!==undefined&&units[k].includes(v))!]))
  const matches=(profile:Settings)=>Object.keys(units).every(k=>profile[k]===values[k])
  const overridesAll=Object.keys(units).every(k=>units[k].includes(overrides[k]))
  const fieldOverrides=Object.keys(units).some(k=>units[k].includes(overrides[k])||(!visitorPreset&&units[k].includes(station[k])))
  // Older versions saved presets as six independent values. Do not treat them as Auto.
  const legacyPreset=overridesAll&&!visitorPreset?Object.keys(profiles).find(id=>matches(profiles[id])):undefined
  const selected=legacyPreset??(matches(base)&&(preset!=='auto'||!fieldOverrides)?preset:'custom')
  return {values,selected}
}
export function configure(prefs:Settings,resolved=resolveLocale(prefs)){
  active=resolved.catalog
  region=resolved.region
  clock=prefs.clock
  settings=prefs
  numbers.clear()
  dates.clear()
  if(typeof document!=='undefined')document.documentElement.lang=active.locale.split('-')[0]
}
export function num(v:number,digits=0,group=true){
  if(!Number.isFinite(v))return '—'
  const key=digits+'/'+group
  if(!numbers.has(key))numbers.set(key,new Intl.NumberFormat(region,{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:group}))
  const fixed=Math.abs(v)<.5*10**-digits?0:v
  return numbers.get(key)!.format(fixed).replace('-','−')
}
const formats:Record<string,Intl.DateTimeFormatOptions>={
  day:{day:'numeric',month:'short',year:'numeric'},label:{weekday:'short',day:'numeric',month:'short'},
  short:{day:'numeric',month:'short'},weekday:{weekday:'short'},month:{month:'short'},
  clock:{hour:'2-digit',minute:'2-digit'},full:{year:'numeric',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'}
}
export function date(t:number,zone:string,style='day'){
  const key=zone+'/'+style
  if(!dates.has(key))dates.set(key,new Intl.DateTimeFormat(region,{...formats[style],timeZone:zone,calendar:'gregory',
    ...(clock==='12'?{hourCycle:'h12'}:clock==='24'?{hourCycle:'h23'}:{})}))
  return dates.get(key)!.format(t*1000)
}
export const isoDay=(iso:string)=>date(Date.parse(iso+'T12:00:00Z')/1000,'UTC')
export const months=()=>Array.from({length:12},(_,m)=>date(Date.UTC(2024,m,1)/1000,'UTC','month'))
export function sensorLabel(s:{label:string;customLabel?:boolean;labels?:Settings}){
  const lang=active.locale.split('-')[0]
  if(s.labels?.[lang])return s.labels[lang]
  if(s.labels?.en)return s.labels.en
  if(s.customLabel)return s.label
  const match=s.label.match(/^(Battery status|Signal|Auxiliary temperature|Auxiliary humidity|Soil temperature|Leaf temperature|Soil tension|Leaf wetness) (\d+)$/)
  return match?t(match[1])+' '+match[2]:t(s.label)
}
export function measure(sensor:Sensor,prefs:Settings=settings){
  const [group,canonical]=groups[sensor.kind||'']||[]
  const requested=prefs[group]
  const known=group && canonical===sensor.unit && Object.hasOwn(rules[group],requested)
  const [factor,offset=0,precision]=known?rules[group][requested]:[1,0,undefined]
  const unit=known?requested+(sensor.kind==='rate'?'/h':''):sensor.unit
  const digits=precision===undefined?sensor.digits:Math.max(sensor.digits,precision)
  const convert=(v:number,delta=false)=>v*factor+(delta?0:offset)
  function format(v:number,delta=false){
    if(!Number.isFinite(v))return '—'
    const n=convert(v,delta)
    if(n!==0 && Math.abs(n)<.5*10**-digits && ['amount','rate','depth'].includes(sensor.kind||''))
      return (n<0?'−':'')+'<'+num(10**-digits,digits)
    return num(n,digits)
  }
  function tick(v:number,step:number){
    const dp=Math.min(8,Math.max(0,Math.ceil(-Math.log10(Math.abs(step*factor)||1))+1))
    return num(convert(v),dp,false)
  }
  return {unit,digits,convert,format,tick}
}
export const rainScale=()=>measure({unit:'mm',kind:'amount',digits:1})
export function exportScale(sensor:Sensor){
  return settings.downloads==='display'?measure(sensor):{unit:sensor.unit,convert:(n:number)=>n}
}
export function threshold(kind:'temperature'|'amount'|'wind',value:number){
  const unit={temperature:'°C',amount:'mm',wind:'m/s'}[kind]
  const s=measure({kind,unit,digits:0})
  const v=s.convert(value)
  return num(v,Number.isInteger(v)?0:kind==='amount'?3:s.unit==='K'?2:1)+' '+s.unit
}
