import {DayChange,YearWheel,localDate,type YearSky} from './year-sky'
import {t as tr,num,date,bearing} from './locale.ts'
import {render} from 'preact'

type Crossings = Record<'moonrise'|'moonset'|'moonTransit'|'nauticalDawn'|'nauticalDusk'|'astronomicalDawn'|'astronomicalDusk',number|null>
type Opportunity={time:number} & ({illumination:number;moonUp:boolean}|{pair:string[];separation:number}|{planet:string;alt:number;az:number}|{shower:string;glare:boolean;peak?:number})
type Day = Partial<Crossings> & {observing?:Opportunity[];start:number; stop:number; path:number[]; rise:number|null; set:number|null; dawn:number|null; dusk:number|null; noon:number|null}
type SkyEvent = {season?:'spring'|'summer'|'autumn'|'winter';kind:'new'|'first'|'full'|'last'|'solstice'|'equinox'; time:number}
type Sky = {calendar?:YearSky[];events?:SkyEvent[]; days:Day[]; positions:[number,number,number,number,boolean,number?][]}
type Props = {calendar?:YearSky[];link:boolean; snapshot?:Snapshot; zone:string;events?:SkyEvent[];day:Day; position:Sky['positions'][number]; stamp:number; clock:(t:number)=>string; expanded:boolean}

// Count calendar dates, including 23/25-hour station days.
function localDay(t:number,zone:string){
  return localDate(t,zone).getTime()/86400000
}

function NightNotes({day,stamp,zone,clock}:Pick<Props,'day'|'stamp'|'zone'|'clock'>){
  const showers:Record<string,string>={QUA:tr('Quadrantids'),LYR:tr('Lyrids'),ETA:tr('Eta Aquariids'),
    SDA:tr('Southern Delta Aquariids'),PER:tr('Perseids'),ORI:tr('Orionids'),LEO:tr('Leonids'),
    GEM:tr('Geminids'),URS:tr('Ursids')}
  const samples=day.observing?.filter(item=>item.time>=stamp)??[]
  const planet=samples.find(item=>'planet' in item)
  const shower=samples.find(item=>'shower' in item)
  const pair=samples.find(item=>'pair' in item)
  const dark=samples.find(item=>'moonUp' in item)
  if(!planet && !shower && !pair && !dark)return null
  const when=(t:number)=>date(t,zone,'short')+' · '+clock(t)
  return <section class="nightNotes">
    <div><h3>{tr('Night sky')}</h3><small>{tr('If skies are clear · station time')}</small></div>
    {pair && 'pair' in pair && <div><div><b>{tr('Close pairing')} · {num(pair.separation,1)}°</b>
      <small>{pair.pair.map(body=>tr(body)).join(' + ')} · {when(pair.time)}</small></div></div>}
    {dark && 'moonUp' in dark && <div><div><b>{dark.moonUp?tr('Moonlight')+' · '+num(dark.illumination)+'% '+tr('illuminated'):tr('Moon below horizon')}</b>
      <small>{tr('Astronomical darkness')} · {when(dark.time)}</small></div></div>}
    {!pair && planet && 'planet' in planet && <div>
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <circle cx="21" cy="21" r="12" fill="currentColor"/>
        <path d="M11 16q10 5 20 0M10 23q11 5 22 0" fill="none" stroke="var(--panel)" stroke-opacity=".55" stroke-width="2"/>
        {planet.planet==='Saturn' && <ellipse cx="21" cy="21" rx="20" ry="5" transform="rotate(-25 21 21)" fill="none" stroke="currentColor" stroke-width="2"/>}
      </svg>
      <div><b>{tr(planet.planet)} · {num(planet.alt)}° {bearing(planet.az)}</b>
        <small>{when(planet.time)} · {tr('Elevation above horizon')}</small></div>
    </div>}
    {shower && 'shower' in shower && <div>
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <path d="M5 32L35 4 9 35ZM19 36L40 17 22 38ZM4 18L19 4 7 20Z" fill="currentColor"/>
        <circle cx="7" cy="34" r="3" fill="currentColor"/>
      </svg>
      <div><b>{showers[shower.shower]} · {tr('Meteor shower')}</b>
        <small>{when(shower.time)} · {shower.peak?tr('Usual peak')+' · '+date(shower.peak,zone,'short'):tr('Near the usual peak')}{shower.glare?' · '+tr('Moonlight may interfere'):''}</small></div>
    </div>}
  </section>
}

function SkyView({calendar,link,snapshot,day,position,stamp,clock,expanded,events,zone}:Props) {
  const names={new:tr('New moon'),first:tr('First quarter'),full:tr('Full moon'),last:tr('Last quarter'),
    equinox:tr('Equinox'),solstice:tr('Solstice')}
  const upcoming=events?.filter(e=>e.time>stamp)??[]
  const seasonal={spring:tr('Spring equinox'),summer:tr('Summer solstice'),autumn:tr('Autumn equinox'),winter:tr('Winter solstice')}
  const onset={spring:tr('Astronomical spring begins'),summer:tr('Astronomical summer begins'),
    autumn:tr('Astronomical autumn begins'),winter:tr('Astronomical winter begins')}
  const year=calendar?.find(y=>y.year===localDate(day.start,zone).getUTCFullYear())
  const today=localDay(day.start,zone)
  const index=year?today-Date.UTC(year.year,0,1)/86400000:0
  const nearby=(events??[]).filter(e=>e.time>=day.start && e.time<day.stop+7*90000)
    .map(e=>({...e,days:localDay(e.time,zone)-today}))
    .filter(e=>e.days<=7 && (!e.days || !['first','last'].includes(e.kind)))
    .sort((a,b)=>a.days-b.days || Number(!!b.season)-Number(!!a.season))
  const next=[...nearby,...upcoming.filter(e=>!nearby.some(n=>n.time===e.time))
    .map(e=>({...e,days:localDay(e.time,zone)-today}))].slice(0,2)
  const Moon=link && !expanded?'a':'div'
  const crossings:[keyof Crossings,string][]=[
    ['moonrise',tr('Moonrise')],['moonTransit',tr('Lunar transit')],['moonset',tr('Moonset')],
    ['nauticalDawn',tr('Nautical dawn')],['nauticalDusk',tr('Nautical dusk')],
    ['astronomicalDawn',tr('Astronomical dawn')],['astronomicalDusk',tr('Astronomical dusk')]
  ]
  const [alt,az,lunar,lit,waxing,moonAz]=position
  const phase=lit<0.5?'New moon':lit>99.5?'Full moon':
    (waxing?'Waxing':'Waning')+(lit<49?' crescent':lit>51?' gibbous':' half moon')
  const terminator=Math.abs(1-lit/50)*43
  const x=(t:number)=>16+608*(t-day.start)/(day.stop-day.start)
  const y=(a:number)=>115-a*1.13
  const points=day.path.map((v,i)=>x(Math.min(day.stop,day.start+i*1800))+','+y(v)).join(' ')
  const event=(t:number|null)=>t===null?tr("No crossing"):clock(t)
  const duration=day.set!==null && day.rise!==null && day.set>day.rise ? Math.round((day.set-day.rise)/60) : null
  return <section class="sky">
    <div>
      <h2>{tr("Solar journey")}</h2>
      <p>{tr("Elevation")} {num(alt,1)}° · {tr("Azimuth")} {num(az,1)}°</p>
      <svg viewBox="0 0 640 246" role="img" aria-label={tr("Solar elevation over the station day")}>
        <defs>
          <linearGradient id="sunpath" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="230">
            <stop offset="0" stop-color="#f8a933"/><stop offset=".5" stop-color="#d68732"/>
            <stop offset=".51" stop-color="var(--muted)"/><stop offset="1" stop-color="var(--line)"/>
          </linearGradient>
        </defs>
        <rect x="16" y="115" width="608" height="103" fill="var(--tint)"/>
        {[0,1,2,3,4].map(i=>{
          const t=day.start+(day.stop-day.start)*i/4
          return <g key={i}>
            <path d={'M'+x(t)+' 12V218'} stroke="var(--line)"/>
            <text x={x(t)} y="237" text-anchor={i===0?'start':i===4?'end':'middle'}>{clock(t)}</text>
          </g>
        })}
        {[day.rise,day.set].map(t=>t!==null && <circle key={t} cx={x(t)} cy="115" r="4" fill="#d68732"/>)}
        <path d="M16 115H624" stroke="var(--muted)" stroke-dasharray="4 4"/>
        <polyline points={points} fill="none" stroke="url(#sunpath)" stroke-width="3"/>
        <path d={'M'+x(stamp)+' 12V218'} stroke="var(--muted)" stroke-dasharray="2 4"/>
        <circle cx={x(stamp)} cy={y(alt)} r="8" fill={alt>=0?'#f7b347':'var(--muted)'} stroke="var(--panel)" stroke-width="2"/>
        <text x="20" y="106">0°</text>
      </svg>
      <div class="events"><span>{tr("Sunrise")} {event(day.rise)}</span><span>{tr("Solar noon")} {event(day.noon)}</span><span>{tr("Sunset")} {event(day.set)}</span></div>
    </div>
    <Moon class="lunar" {...(Moon==='a'?{href:'#almanac',title:tr('Almanac')}:{})}>
      <h2>{tr(phase)}</h2>
      <svg viewBox="0 0 112 112" role="img" aria-label={num(lit,1)+' '+tr('percent illuminated')}>
        <circle cx="56" cy="56" r="43" fill="#25394e" stroke="#90a5bb"/>
        <path transform={waxing?'':'translate(112 0) scale(-1 1)'} fill="#fff1d2"
          d={'M56 13 A43 43 0 0 1 56 99 A'+terminator+' 43 0 0 '+(lit>50?1:0)+' 56 13Z'}/>
        <circle cx="56" cy="56" r="50" stroke="var(--line)" stroke-width="2" fill="none"/>
        <circle cx="56" cy="56" r="50" stroke="var(--accent)" stroke-width="2" fill="none"
          transform="rotate(-90 56 56)" pathLength="100" stroke-dasharray={lit+' 100'}/>
      </svg>
      <p>{num(lit,1)}% {tr("illuminated")} · {tr("Elevation")} {num(lunar,1)}°{expanded && moonAz!=null && ' · '+tr("Azimuth")+' '+num(moonAz,1)+'° '+bearing(moonAz)} · {tr(lunar>=0?'Above horizon':'Below horizon')}</p>
      {expanded && <small>{tr("Computed for the selected instant. Illumination describes the lit fraction of the Moon, independent of local cloud cover.")}</small>}
    </Moon>
    <div class="skyNotes">
      <div class="daySpan">
        <h2>{tr('Daylight')}</h2>
        {duration!==null && <strong>{Math.floor(duration/60)}<small> h </small>{duration%60}<small> min</small></strong>}
        {year && <DayChange year={year} index={index}/>}
        {duration!==null && <div class="dayTrack" aria-hidden="true">
          <i style={{left:100*(day.rise!-day.start)/(day.stop-day.start)+'%',width:100*(day.set!-day.rise!)/(day.stop-day.start)+'%'}}/>
          <b style={{left:100*(stamp-day.start)/(day.stop-day.start)+'%'}}/>
        </div>}
        <div class="twilightTimes"><span>{tr('Civil dawn')}<b>{event(day.dawn)}</b></span><span>{tr('Civil dusk')}<b>{event(day.dusk)}</b></span></div>
      </div>
      {!!next.length && <div class="astroSoon">{next.map(e=>{
        const solar=e.kind==='solstice'||e.kind==='equinox'
        return <div key={e.time} class={(solar?'sunNote':'moonNote')+(e.days===0?' todayNote':'')}>
          <svg viewBox="0 0 42 42" aria-hidden="true">
            {solar?<>
              {Array.from({length:12},(_,i)=><path d="M21 2v5" stroke="currentColor" stroke-width="2" transform={'rotate('+i*30+' 21 21)'}/>)}
              <circle cx="21" cy="21" r="10" fill="currentColor"/>
            </>:<>
              <circle cx="21" cy="21" r="16" stroke="#91a9c1" fill={e.kind==='full'?'#ffedc5':'#25394e'}/>
              {(e.kind==='first'||e.kind==='last') && <path d="M21 5a16 16 0 0 1 0 32Z" transform={e.kind==='last'?'rotate(180 21 21)':undefined} fill="#ffedc5"/>}
            </>}
          </svg>
          <div><small>{e.days===0?tr('Today'):e.days===1?tr('Tomorrow'):tr('In {days} days',{days:e.days})}</small>
            <b>{e.season?seasonal[e.season]:names[e.kind]}</b>
            {e.season && <span>{onset[e.season]}</span>}
            <time dateTime={new Date(e.time*1000).toISOString()}>{date(e.time,zone,'short')} · {clock(e.time)}</time></div>
        </div>
      })}</div>}
    </div>
    <NightNotes day={day} stamp={stamp} clock={clock} zone={zone}/>
    {expanded && year && <YearWheel key={day.start} year={year} index={index} zone={zone}/>}
    {expanded && day.moonrise!==undefined && <details class="skyDetails">
      <summary>{tr('Lunar events, twilight and upcoming dates')}</summary>
      <div>
        <section><h3>{tr('Selected station day')}</h3>
          <dl>{crossings.map(([key,label])=><div key={key}><dt>{label}</dt>
            <dd>{day[key]==null?tr('No event'):clock(day[key]!)}</dd></div>)}</dl>
        </section>
        <section><h3>{tr('After the selected observation')}</h3>
          <dl>{upcoming.map(e=><div key={e.time}><dt>{names[e.kind]}</dt><dd>{date(e.time,zone,'full')}</dd></div>)}</dl>
        </section>
      </div>
      <small>{tr('Calculated for an unobstructed horizon. Actual visibility depends on terrain and weather.')}</small>
    </details>}
    {expanded && snapshot && (snapshot.time===stamp ? <Ephemeris data={snapshot} zone={zone}/> :
      <p class="ephemeris">{tr('Return to Latest for planetary positions.')}</p>)}
  </section>
}

export function showSky(host:HTMLElement, sky:Sky|undefined, index:number, stamp:number,
                        clock:Props['clock'], expanded:boolean, zone:string, snapshot?:Snapshot, link=false) {
  const day=sky?.days.find(d=>stamp>=d.start && stamp<d.stop)
  render(day && sky ? <SkyView calendar={sky.calendar} link={link} day={day} position={sky.positions[index]} stamp={stamp}
    clock={clock} expanded={expanded} snapshot={snapshot} zone={zone} events={sky.events}/> : null,host)
}

type Pair=[number|null,number|null]
type Body={arc?:[number,number][]}&Record<'alt'|'az'|'mag'|'earth_distance'|'phase'|'ra'|'dec'|'elong'|'radius',number>
  & Record<'rising'|'transit'|'setting'|'antitransit',Pair>
type Snapshot={time:number; sidereal:number; bodies:Record<string,Body>; dates:Record<string,Pair>}

function Orbit({body,time,zone}:{body:Body;time:number;zone:string}){
  if(!body.arc)return null
  const x=(s:number)=>340+s*310/86400
  const y=(alt:number)=>104-alt
  const points=body.arc.map(([s,h])=>x(s)+','+y(h)).join(' ')
  const names={rising:tr('Rise'),transit:tr('Transit'),setting:tr('Set'),antitransit:tr('Lower transit')}
  const events=(Object.keys(names) as (keyof typeof names)[]).flatMap(key=>
    body[key].flatMap(t=>t!==null&&Math.abs(t-time)<=86400?[{t,label:names[key]}]:[])).sort((a,b)=>a.t-b.t)
  return <div class="orbit">
    <svg viewBox="0 0 680 226" role="img" aria-label={tr('Elevation over 48 hours')}>
      <rect x="30" y="104" width="620" height="90" fill="var(--line)" opacity=".42"/>
      {[-86400,-43200,0,43200,86400].map(s=><g>
        <path d={'M'+x(s)+' 14V194'} stroke={s?'var(--line)':'var(--muted)'} stroke-dasharray="3 4"/>
        <text x={x(s)} y="216" text-anchor="middle">{s?(s>0?'+':'')+s/3600+' h':date(time,zone,'clock')}</text>
      </g>)}
      <path d="M30 104H650" stroke="var(--muted)"/>
      <text x="4" y="108">0°</text>
      <polyline points={points} fill="none" stroke="var(--accent)" stroke-width="2.5"/>
      {events.map(({t,label})=>{
        const point=body.arc?.find(([s])=>s===t-time)
        return point&&<circle cx={x(point[0])} cy={y(point[1])} r="5" stroke="var(--panel)" stroke-width="2" fill="var(--ink)">
          <title>{label} · {date(t,zone,'full')}</title></circle>
      })}
      <circle cx="340" cy={y(body.alt)} r="7" stroke="var(--panel)" stroke-width="2" fill="#db8e26"/>
    </svg>
    <div>{events.filter(e=>e.t>time).map(e=><span>{e.label}<b>{date(e.t,zone,'clock')}</b><small>{date(e.t,zone,'short')}</small></span>)}</div>
  </div>
}

function Ephemeris({data,zone}:{data:Snapshot;zone:string}){
  const names:Record<string,string>={sun:tr('Sun'),moon:tr('Moon'),mercury:tr('Mercury'),venus:tr('Venus'),
    mars:tr('Mars'),jupiter:tr('Jupiter'),saturn:tr('Saturn'),uranus:tr('Uranus'),neptune:tr('Neptune'),pluto:tr('Pluto')}
  const calendar:Record<string,string>={new_moon:tr('New moon'),first_quarter_moon:tr('First quarter'),
    full_moon:tr('Full moon'),last_quarter_moon:tr('Last quarter'),vernal_equinox:tr('March equinox'),
    summer_solstice:tr('June solstice'),autumnal_equinox:tr('September equinox'),winter_solstice:tr('December solstice')}
  const sidereal=Math.round(data.sidereal*240)%86400
  const clock=[Math.floor(sidereal/3600),Math.floor(sidereal/60)%60,sidereal%60].map(n=>String(n).padStart(2,'0')).join(':')
  const pair=(label:string,times:Pair)=><div class="skyPair"><b>{label}</b>
    {times.map(t=><span>{t==null?tr('No event'):date(t,zone,'full')}</span>)}</div>
  const header=<div class="skyPair"><b/><b>{tr('Previous')}</b><b>{tr('Next')}</b></div>
  return <section class="ephemeris">
    <h2>{tr('Solar system')}</h2>
    <p>{date(data.time,zone,'full')} · {tr('Local sidereal time')} {clock} · {num(data.sidereal,2)}°</p>
    <small>{tr('Select a body for orbital details and horizon events. Elevation does not imply visibility.')}</small>
    <div class="bodyLine"><b>{tr('Body')}</b><b>{tr('Elevation')}</b><b>{tr('Azimuth')}</b></div>
    {Object.keys(names).map(key=>{
      const v=data.bodies[key]
      return v &&
      <details key={key}>
        <summary class="bodyLine"><strong>{names[key]}</strong><span>{num(v.alt,1)}°</span><span>{num(v.az,1)}° {bearing(v.az)}</span>
          <i aria-hidden="true"><em style={{left:(v.alt+90)/1.8+'%',background:v.alt>=0?'var(--accent)':'var(--muted)'}}/></i>
        </summary>
        <div class="bodyData">
          <p>{tr('Distance from Earth')} {num(v.earth_distance,6)} AU · {tr('Magnitude')} {num(v.mag,2)}
            {key!=='sun' && ' · '+num(v.phase,1)+'% '+tr('illuminated')}</p>
          <p>{tr('Right ascension')} {num(v.ra,3)}° · {tr('Declination')} {num(v.dec,3)}° · {tr('Elongation')} {num(v.elong,2)}° · {tr('Angular radius')} {num(v.radius*3600,1)}″</p>
          <Orbit body={v} time={data.time} zone={zone}/>
          <details open={!v.arc}><summary>{tr('Exact event times')}</summary>
          {header}
          {pair(tr('Rise'),v.rising)}{pair(tr('Transit'),v.transit)}
          {pair(tr('Set'),v.setting)}{pair(tr('Lower transit'),v.antitransit)}</details>
        </div>
      </details>})}
    <details class="calendar"><summary>{tr('Lunar phases and seasons')}</summary>
      {header}{Object.entries(calendar).map(([key,label])=>pair(label,data.dates[key]))}
    </details>
  </section>
}
