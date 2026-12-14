import {t as tr,num,date} from './locale.ts'
import {render} from 'preact'

type Crossings = Record<'moonrise'|'moonset'|'moonTransit'|'nauticalDawn'|'nauticalDusk'|'astronomicalDawn'|'astronomicalDusk',number|null>
type Day = Partial<Crossings> & {start:number; stop:number; path:number[]; rise:number|null; set:number|null; dawn:number|null; dusk:number|null; noon:number|null}
type SkyEvent = {kind:'new'|'first'|'full'|'last'|'solstice'|'equinox'; time:number}
type Sky = {events?:SkyEvent[]; days:Day[]; positions:[number,number,number,number,boolean][]}
type Props = {zone:string;events?:SkyEvent[];day:Day; position:Sky['positions'][number]; stamp:number; clock:(t:number)=>string; expanded:boolean}

function SkyView({day,position,stamp,clock,expanded,events,zone}:Props) {
  const names={new:tr('New moon'),first:tr('First quarter'),full:tr('Full moon'),last:tr('Last quarter'),
    equinox:tr('Equinox'),solstice:tr('Solstice')}
  const upcoming=events?.filter(e=>e.time>stamp)??[]
  const crossings:[keyof Crossings,string][]=[
    ['moonrise',tr('Moonrise')],['moonTransit',tr('Lunar transit')],['moonset',tr('Moonset')],
    ['nauticalDawn',tr('Nautical dawn')],['nauticalDusk',tr('Nautical dusk')],
    ['astronomicalDawn',tr('Astronomical dawn')],['astronomicalDusk',tr('Astronomical dusk')]
  ]
  const [alt,az,lunar,lit,waxing]=position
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
      {expanded && <p>{tr("Civil dawn")} {event(day.dawn)} · {tr("Civil dusk")} {event(day.dusk)}
        {duration!==null && ' · '+tr('Daylight')+' '+Math.floor(duration/60)+' h '+duration%60+' min'}</p>}
    </div>
    <div class="lunar">
      <h2>{tr(phase)}</h2>
      <svg viewBox="0 0 112 112" role="img" aria-label={num(lit,1)+' '+tr('percent illuminated')}>
        <circle cx="56" cy="56" r="43" fill="#25394e" stroke="#90a5bb"/>
        <path transform={waxing?'':'translate(112 0) scale(-1 1)'} fill="#fff1d2"
          d={'M56 13 A43 43 0 0 1 56 99 A'+terminator+' 43 0 0 '+(lit>50?1:0)+' 56 13Z'}/>
        <circle cx="56" cy="56" r="50" stroke="var(--line)" stroke-width="2" fill="none"/>
        <circle cx="56" cy="56" r="50" stroke="var(--accent)" stroke-width="2" fill="none"
          transform="rotate(-90 56 56)" pathLength="100" stroke-dasharray={lit+' 100'}/>
      </svg>
      <p>{num(lit,1)}% {tr("illuminated")} · {tr("Elevation")} {num(lunar,1)}° · {tr(lunar>=0?'Above horizon':'Below horizon')}</p>
      {expanded && <small>{tr("Computed for the selected instant. Illumination describes the lit fraction of the Moon, independent of local cloud cover.")}</small>}
    </div>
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
  </section>
}

export function showSky(host:HTMLElement, sky:Sky|undefined, index:number, stamp:number,
                        clock:Props['clock'], expanded:boolean, zone:string) {
  const day=sky?.days.find(d=>stamp>=d.start && stamp<d.stop)
  render(day && sky ? <SkyView day={day} position={sky.positions[index]} stamp={stamp}
    clock={clock} expanded={expanded} zone={zone} events={sky.events}/> : null,host)
}
