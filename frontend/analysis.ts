/** Derived observations use canonical units and only the prefix through the cursor. */
type Baseline={start:number;stop:number;high?:number;low?:number;cold?:number;warm?:number;
  rainMax?:number;dryDays?:number;wetDays?:number;hotDays?:number;iceDays?:number}
export type Report = {
  briefHistory?:Baseline[]
  times:number[], durations:number[], order:string[], series:Record<string,(number|null)[]>
  timeZone:string, sky?:{positions:number[][];days?:{start:number;stop:number}[];events?:{kind:string;time:number}[]}
  preferences?:{weather_tips?:boolean;hemisphere?:string; climate_profile?:string; rain_break_minutes?:number}
}
type Reading = number|null
export type Fact = {type:string; key:string; value:number; at:number; hours?:number; rank:number}
export type Event = {start:number; last:number; peak:number; sum:number; peakRate:Reading;
  startKnown:boolean; status:'recent'|'ended'|'interrupted'}
const hour=3600
const valid=(v:unknown):v is number=>typeof v==='number' && Number.isFinite(v)
const clamp=(v:number)=>Math.min(1,Math.max(0,v))

function reading(d:Report,key:string,index:number):Reading {
  if(index<0 || !d.order.includes(key))return null
  const v=d.series[key]?.[index]
  if(!valid(v))return null
  if(['rain','rainRate','windSpeed','windGust','radiation','maxSolarRad','UV','snowDepth'].includes(key) && v<0)return null
  if(key==='outHumidity' && (v<0 || v>100))return null
  if(key==='windDir' && (v<0 || v>360))return null
  return v
}

/** Use the nearest end stamp within half the current interval (maximum 10 minutes). */
export function change(d:Report,key:string,i:number,hours:number) {
  const target=d.times[i]-hours*hour
  const tolerance=Math.min(600,d.durations[i]/2)
  let best=-1, distance=Infinity
  for(let j=i-1;j>=0 && d.times[j]>=target-tolerance;j--){
    const diff=Math.abs(d.times[j]-target)
    if(diff<=tolerance && diff<=distance){best=j; distance=diff}
  }
  const before=reading(d,key,best), now=reading(d,key,i)
  if(before===null || now===null)return null
  return {delta:now-before,previous:best,seconds:d.times[i]-d.times[best],approximate:distance>0}
}

export function windowStats(d:Report,k:string,i:number,hours:number) {
  const start=d.times[i]-hours*hour
  let seconds=0,weighted=0,total=0,count=0,high:Reading=null,low:Reading=null,peak=-1
  for(let j=i;j>=0 && d.times[j]>start;j--){
    const v=reading(d,k,j)
    if(v===null)continue
    const duration=Math.min(d.durations[j],d.times[j]-start)
    // An amount cannot be split across an unknown subinterval.
    if(k==='rain' && duration!==d.durations[j])continue
    count++
    seconds+=duration
    total+=v
    weighted+=duration*v
    if(high===null || v>=high){high=v;peak=j}
    if(low===null || v<low)low=v
  }
  return {seconds,coverage:seconds/(hours*hour),mean:seconds?weighted/seconds:null,
    total:count?total:null,weighted:seconds?weighted:null,count,peak,high,low}
}

function precipitation(d:Report,i:number) {
  const events:Event[]=[]
  const separation=(d.preferences?.rain_break_minutes??60)*60
  let active:Event|null=null,dry=0,known=false,lastWet=-1
  for(let j=0;j<=i;j++){
    const amount=reading(d,'rain',j)
    if(j===0 || d.times[j]-d.durations[j]!==d.times[j-1] || amount===null){
      if(active)active.status='interrupted'
      active=null
      dry=0
      known=false
      lastWet=-1
    }
    if(amount===null)continue
    if(amount===0){
      dry+=d.durations[j]
      if(dry>=separation){
        if(active)active.status='ended'
        active=null
        known=true
      }
      continue
    }
    if(!active){
      active={start:j,last:j,peak:j,sum:0,peakRate:null,startKnown:known,status:'recent'}
      events.push(active)
    }
    active.sum+=amount
    active.last=lastWet=j
    const rate=reading(d,'rainRate',j)
    if(rate!==null && (active.peakRate===null || rate>active.peakRate)){
      active.peakRate=rate
      active.peak=j
    }
    dry=0
  }
  return {events,dry:reading(d,'rain',i)===null?null:dry,lastWet,separation}
}

function airflow(d:Report,i:number){
  const limit=d.times[i]-hour
  let east=0,north=0,weight=0,covered=0,calm=0
  for(let j=i;j>=0 && d.times[j]>limit;j--){
    const v=reading(d,'windSpeed',j),dir=reading(d,'windDir',j)
    const duration=Math.min(d.durations[j],d.times[j]-limit)
    if(v===null)continue
    if(v===0){calm+=duration;covered+=duration;continue}
    if(dir===null)continue
    east+=Math.sin(dir*Math.PI/180)*duration*v
    north+=Math.cos(dir*Math.PI/180)*duration*v
    weight+=duration*v
    covered+=duration
  }
  const persistence=weight?clamp(Math.hypot(north,east)/weight):null
  const from=covered>=.8*hour && persistence!==null && persistence>=.1?
    (Math.atan2(east,north)*180/Math.PI+360)%360:null
  return {covered,calm,persistence,from,mean:windowStats(d,'windSpeed',i,1),gust:windowStats(d,'windGust',i,1)}
}

/** Qualitative reversal only when an interior extremum has support on both sides. */
export function tendency(d:Report,k:string,i:number){
  const delta=change(d,k,i,3)
  if(!delta)return null
  const start=delta.previous
  const a=reading(d,k,start)!,b=reading(d,k,i)!
  let low=a,high=a,trough=start,crest=start
  for(let n=start+1;n<=i;n++){
    const v=reading(d,k,n)
    if(v===null || d.times[n]-d.durations[n]!==d.times[n-1])return {delta,shape:'Endpoints only',turn:null}
    if(v<low){low=v;trough=n}
    if(v>high){high=v;crest=n}
  }
  const rise=Math.min(a,b)-low,fall=high-Math.max(a,b)
  if(rise>=.5 && fall>=.5)return {delta,shape:'Fluctuating',turn:null}
  if(rise>=.5)return {delta,shape:'Falling then rising',turn:trough}
  if(fall>=.5)return {delta,shape:'Rising then falling',turn:crest}
  return {delta,shape:Math.abs(delta.delta)<.1?'Little net change':delta.delta>0?'Net rise':'Net fall',turn:null}
}

function season(d:Report,t:number) {
  const hemisphere=d.preferences?.hemisphere
  if(!['north','south'].includes(hemisphere||'') || (d.preferences?.climate_profile??'temperate')!=='temperate')return null
  const month=Number(new Intl.DateTimeFormat('en',{timeZone:d.timeZone,month:'numeric'}).format(t*1000))
  return ['winter','spring','summer','autumn'][(Math.floor(month%12/3)+(hemisphere==='south'?2:0))%4]
}

export function windAt(d:Report,i:number){
  const speed=reading(d,'windSpeed',i),gust=reading(d,'windGust',i)
  return {speed,gust,from:speed===null||speed===0?null:reading(d,'windDir',i),band:speed===null?null:speed===0?'calm':speed<3?'light':speed<8?'moderate':'strong'}
}

function classify(d:Report,i:number,rain:ReturnType<typeof precipitation>){
  const get=(k:string)=>reading(d,k,i)
  const temp=get('outTemp'),dew=get('dewpoint'),wet=get('outWetbulb'),humidity=get('outHumidity')
  const wind=windAt(d,i),speed=wind.speed,amount=get('rain'),rate=get('rainRate')
  const spread=temp!==null && dew!==null && temp>=dew?temp-dew:null
  const position=d.sky?.positions[i]
  const elevation=position?.[0]??null
  const illumination=elevation===null?null:elevation>=0?'daylight':elevation>=-6?'twilight':'night'
  const detected=(rate!==null&&rate>0)||(amount!==null&&amount>0)
  const phaseBasis=wet??temp
  const phase=!detected||phaseBasis===null?null:phaseBasis<=0?'snow possible':phaseBasis<=2?'mixed precipitation possible':'rain likely'
  const intensity=rate===null?null:rate===0?'zero rate':rate<2.5?'light':rate<10?'moderate':'heavy'
  const fog=humidity===null||spread===null||speed===null?null:humidity>=95&&spread<=1&&speed<=2
  const sun=get('radiation'),reference=get('maxSolarRad')
  let ratio:Reading=null
  if(elevation!==null && elevation>=10 && reference!==null && reference>=120 && sun!==null){
    let n=0,energy=0,modeled=0
    for(let j=i;j>=0 && d.times[j]>d.times[i]-1800;j--){
      const r=reading(d,'radiation',j),m=reading(d,'maxSolarRad',j)
      if(j<i && d.times[j+1]-d.durations[j+1]!==d.times[j])break
      if(r===null||m===null||m<120||(d.sky?.positions[j]?.[0]??-90)<10)break
      const duration=Math.min(d.durations[j],1800-(d.times[i]-d.times[j]))
      energy+=r*duration
      modeled+=m*duration
      n++
    }
    if(n>=2)ratio=energy/modeled
  }
  const sky=ratio===null?null:ratio>=.8?'mostly clear':ratio<=.35?'cloudy':'partly cloudy'
  const snow=get('snowDepth')
  return {
    timestamp:d.times[i],illumination,solarElevation:elevation,solarAzimuth:position?.[1]??null,
    lunarAzimuth:position?.[5]??null,lunarWaxing:position?.[4]??null,
    cloudCover:get('cloudcover'),
    lunarElevation:position?.[2]??null,lunarIllumination:position?.[3]??null,
    season:season(d,d.times[i]),profile:d.preferences?.climate_profile??'neutral',
    sky,solarRatio:ratio,skySource:ratio===null?null:'estimated from irradiance',
    evidence:{
      sky:sky?'model comparison':null,
      phase:phase===null?null:wet!==null?'wet-bulb estimate':'air-temperature estimate',
      precipitation:amount!==null && rate!==null?'rain and rainRate':amount!==null?'rain':rate!==null?'rainRate':null,
      fog:fog===null?null:'humidity, dew point spread and wind',
      ground:rain.lastWet>=0?d.times[rain.lastWet]:null
    },
    precipitation:{detected:detected?true:amount===null&&rate===null?null:false,phase,
      phaseTemperature:phase===null?null:phaseBasis,
      phaseSource:phase===null?null:wet!==null?'outWetbulb':'outTemp',intensity,rate,amount},
    wind,
    temperature:temp,thermal:temp===null?null:temp<0?'freezing':temp<10?'cold':temp<20?'mild':temp<30?'warm':'hot',
    dewSpread:spread,fogPossible:fog,wetGroundPossible:rain.lastWet>=0 && d.times[i]-d.times[rain.lastWet]<=hour?true:null,
    snowDepth:snow,snowAmount:get('snow'),snowRate:get('snowRate'),lightningCount:get('lightning_strike_count')
  }
}

export function analyze(d:Report,i:number){
  if(!Number.isInteger(i)||i<0||i>=d.times.length)throw Error('Missing observation')
  const rain=precipitation(d,i)
  const conditions=classify(d,i,rain)
  const wind=airflow(d,i)
  const facts:Fact[]=[]
  const deltas:Record<string,Record<number,ReturnType<typeof change>>>={}
  for(const key of ['barometer','pressure','outTemp','outHumidity','dewpoint','windSpeed']){
    if(!d.order.includes(key))continue
    deltas[key]=Object.fromEntries([1,3,24].map(h=>[h,change(d,key,i,h)]))
    const c=deltas[key][3]
    const threshold:Record<string,number>={barometer:1,pressure:1,outTemp:2,outHumidity:10}
    if(c && Math.abs(c.delta)>=threshold[key] && !(key==='pressure' && deltas.barometer?.[3]))
      facts.push({type:'change',key,value:c.delta,at:i,hours:3,rank:Math.min(85,35+10*Math.abs(c.delta)/threshold[key])})
  }
  // Combine coincident changes without inferring a front or a forecast.
  const temp=deltas.outTemp?.[3], breeze=deltas.windSpeed?.[3], humidity=deltas.outHumidity?.[3]
  if(temp && !temp.approximate && temp.delta<=-3){
    const type=breeze && !breeze.approximate && breeze.delta>=3?'windCooling':
      humidity && !humidity.approximate && humidity.delta>=15?'humidCooling':null
    if(type){
      const other=type==='windCooling'?'windSpeed':'outHumidity'
      for(let j=facts.length-1;j>=0;j--)
        if(facts[j].key==='outTemp'||facts[j].key===other)facts.splice(j,1)
      facts.push({type,key:'outTemp',value:temp.delta,at:i,rank:82})
    }
  }
  const yesterday=deltas.outTemp?.[24]
  if(yesterday && !yesterday.approximate && Math.abs(yesterday.delta)>=3)
    facts.push({type:'yesterday',key:'outTemp',value:yesterday.delta,at:i,rank:65})
  if(conditions.dewSpread!==null && conditions.dewSpread>=0 && conditions.dewSpread<=1 && !conditions.fogPossible)
    facts.push({type:'saturation',key:'dewpoint',value:conditions.dewSpread,at:i,rank:63})
  const ref=d.briefHistory?.find(r=>r.start<d.times[i] && d.times[i]<=r.stop)
  if(ref){
    const t=conditions.temperature
    if(t!==null && valid(ref.low) && valid(ref.high) && valid(ref.cold) && valid(ref.warm)){
      const type=t>ref.high?'higher':t<ref.low?'lower':ref.high-ref.low<2?null:t>=ref.high-1?'nearHigh':t<=ref.low+1?'nearLow':
        t>=ref.warm?'warm':t<=ref.cold?'cold':null
      // A remarkable high remains relevant after the air has cooled.
      const day=windowStats(d,'outTemp',i,(d.times[i]-ref.start)/hour)
      if(!type && day.high!==null && day.high>ref.high && d.times[day.peak]-d.durations[day.peak]>=ref.start)
        facts.push({type:'earlierHigh',key:'outTemp',value:day.high,at:day.peak,rank:79})
      if(type)facts.push({type,key:'outTemp',value:type==='warm'?ref.warm:type==='cold'?ref.cold:
        ['higher','nearHigh'].includes(type)?ref.high:ref.low,at:i,rank:['higher','lower'].includes(type)?94:78})
    }
    if(valid(ref.rainMax) && d.order.includes('rain')){
      const day=windowStats(d,'rain',i,(d.times[i]-ref.start)/hour)
      if(day.total!==null && day.total>=1 && day.total>ref.rainMax && day.seconds===d.times[i]-ref.start)
        facts.push({type:'wettest',key:'rain',value:day.total,at:i,rank:93})
    }
    for(const type of ['dryDays','wetDays','hotDays','iceDays'] as const){
      const count=ref[type]
      const key=type==='dryDays'||type==='wetDays'?'rain':'outTemp'
      if(type==='dryDays' && count && count>=7 && d.order.includes('rain')){
        const today=windowStats(d,'rain',i,(d.times[i]-ref.start)/hour)
        if(today.total!==null && today.total>0){
          facts.push({type:'dryBreak',key,value:count,at:i,rank:88})
          continue
        }
      }
      if(count && d.order.includes(key) && count>=(type==='dryDays'?7:3))
        facts.push({type,key,value:count,at:i,rank:70})
    }
  }
  const event=rain.events.at(-1)
  if(event && !facts.some(f=>f.type==='dryBreak') && rain.lastWet>=0 && d.times[i]-d.times[event.last]<=3*hour)
    facts.push({type:'event',key:'rain',value:event.sum,at:event.last,rank:86})
  else if(!facts.some(f=>f.type==='dryDays') && rain.dry!==null && rain.dry>=24*hour)
    facts.push({type:'dry',key:'rain',value:rain.dry,at:i,rank:68})
  if(conditions.fogPossible)facts.push({type:'fog',key:'dewpoint',value:conditions.dewSpread!,at:i,rank:80})
  if(conditions.precipitation.phase?.includes('possible')){
    const key=conditions.precipitation.phaseSource!
    facts.push({type:'phase',key,value:reading(d,key,i)!,at:i,rank:92})
  }
  if(conditions.lightningCount!==null && conditions.lightningCount>0)
    facts.push({type:'lightning',key:'lightning_strike_count',value:conditions.lightningCount,at:i,rank:100})
  const uv=reading(d,'UV',i)
  if(uv!==null && uv>=6)facts.push({type:'uv',key:'UV',value:uv,at:i,rank:74})
  if(wind.gust.high!==null && wind.gust.high>=10)facts.push({type:'gust',key:'windGust',value:wind.gust.high,at:wind.gust.peak,rank:78})
  if(conditions.temperature!==null && conditions.temperature<=2){
    const type=conditions.temperature<=0 && (conditions.wetGroundPossible || conditions.precipitation.detected)
      ?'ice':conditions.temperature<0?'frost':'groundFrost'
    facts.push({type,key:'outTemp',value:conditions.temperature,at:i,rank:type==='ice'?96:76})
  }
  if(!facts.length){
    const candidates=['outTemp','windSpeed','outHumidity','barometer','rain',...d.order]
    const key=candidates.find(k=>reading(d,k,i)!==null)
    if(key){
      const trend=deltas[key]?.[3]
      if(trend && !trend.approximate && Math.abs(trend.delta)>=.1 && ['outTemp','barometer','outHumidity'].includes(key))
        facts.push({type:'change',key,value:trend.delta,at:i,hours:3,rank:1})
      else facts.push({type:'sample',key,value:reading(d,key,i)!,at:i,rank:1})
    }
  }
  const pressureKey=deltas.barometer?.[3]?'barometer':deltas.pressure?.[3]?'pressure':
    reading(d,'barometer',i)!==null || !d.order.includes('pressure')?'barometer':'pressure'
  return {conditions,wind,rain,deltas,pressureKey,pressure:tendency(d,pressureKey,i),uv,facts:facts.sort((a,b)=>b.rank-a.rank).slice(0,3),
    sun:windowStats(d,'radiation',i,24),rainWindows:[1,6,24].map(h=>windowStats(d,'rain',i,h))}
}

type SpellDay={date:string;length:number;values:{rain?:{valid:number;sum:number;crossing?:boolean}}}
export type Spell={first:string;last:string;days:number;sum:number;wet:boolean}

/** Calendar spells use consecutive fully covered station dates, never rolling hours. */
export function spells(days:SpellDay[],threshold=1){
  const runs:Spell[]=[]
  let prev=NaN
  for(const day of days){
    const r=day.values.rain
    if(!r || r.crossing || r.valid!==day.length || !valid(r.sum)||r.sum<0){
      prev=NaN
      continue
    }
    const date=Date.parse(day.date+'T00:00:00Z')
    const wet=r.sum>=threshold
    let current=runs.at(-1)
    if(!current || current.wet!==wet || date-prev!==86400000){
      current={first:day.date,last:day.date,days:0,sum:0,wet}
      runs.push(current)
    }
    current.days++
    current.last=day.date
    current.sum+=r.sum
    prev=date
  }
  const longest=(wet:boolean)=>runs.filter(r=>r.wet===wet).sort((a,b)=>b.days-a.days)[0]
  return {runs,longestWet:longest(true),longestDry:longest(false)}
}
