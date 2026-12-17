import {t as tr} from './locale.ts'
import type {analyze,Report} from './analysis'

type Analysis=ReturnType<typeof analyze>

// A stable choice in each half-hour slot. Replaying a reading gives it
// the same voice, even after changing units or refreshing the station.
export function weatherTip({conditions:c,facts,rain,deltas}:Analysis,sky?:Report['sky']){
  const n=Math.floor(c.timestamp/1800)
  const pick=(...lines:string[])=>lines[(Math.imul(n^(n>>>16),2654435761)>>>0)%lines.length]
  const has=(type:string)=>facts.some(f=>f.type===type)
  const wet=c.precipitation
  if(has('lightning')||has('ice'))return null
  if((c.snowAmount??0)>0||(c.snowRate??0)>0)return pick(tr('Someone shook the snow globe.'),tr('Fresh snow muffles sound. Listen for the quiet.'))
  if(wet.phase==='snow possible'||wet.phase==='mixed precipitation possible')return tr('The sky is deciding between drops and flakes.')
  if(wet.intensity==='heavy')return pick(tr('It’s raining cats and dogs!'),tr('The puddles are joining forces.'),tr('A millimetre of rain is a litre on every square metre.'))
  if((c.wind.gust??0)>=10 || (c.wind.speed??0)>=8)return pick(tr('Hold on to your hat!'),tr('The trees are doing the talking today.'))
  if(wet.detected)return pick(tr('Lovely weather for ducks.'),tr('Every puddle starts with a single drop.'),tr('Big raindrops are flatter than the teardrops we draw.'))
  if(c.fogPossible)return pick(tr('The horizon may be playing hide-and-seek.'),tr('Fog is a cloud with its feet on the ground.'))
  if(has('higher')||has('lower'))return tr('A new entry for the station’s memory book.')
  const day=sky?.days?.find(d=>d.start<=c.timestamp && d.stop>c.timestamp)
  const event=day && sky?.events?.find(e=>e.time>=day.start && e.time<day.stop)
  if(event?.kind==='equinox')return tr('Today the Sun crosses the celestial equator.')
  if(event?.kind==='solstice')return tr('A turning point in the Sun’s annual journey.')
  if(event?.kind==='full')return tr('Full Moon today. The Moon is showing us its sunny side.')
  if(event?.kind==='new')return tr('New Moon today. The fainter stars get their turn.')
  if(has('saturation'))return tr('The air is just a little cooling away from its dew point.')
  if((c.temperature??10)<0)return pick(tr('A good day to admire the art of frost.'),tr('Even below freezing, ice can turn straight into water vapour.'))
  if((c.temperature??0)>=30)return pick(tr('The shade is looking particularly inviting.'),tr('Trees cool the air as water evaporates from their leaves.'))
  if((rain.dry??0)>=3*86400)return tr('The rain gauge has had a few days off.')
  if(Math.abs(deltas.barometer?.[3]?.delta??deltas.pressure?.[3]?.delta??0)>=4)
    return tr('The barometer is getting quite a workout.')
  if(c.illumination==='night' && (c.lunarElevation??-1)>0){
    if((c.lunarIllumination??0)>95)return tr('A nearly round Moon is keeping the night shift company.')
    return tr('The moonlight above us is borrowed sunlight.')
  }
  if(c.sky==='mostly clear')return pick(tr('Sunlight takes about eight minutes to reach us.'),tr('A little blue goes a long way.'))
  if(c.sky==='cloudy')return tr('Even on grey days, the Sun is hard at work above the clouds.')
  if(c.wind.speed===0)return tr('The anemometer is taking a breather.')
  if(c.wind.speed!=null && c.wind.speed>0)return pick(tr('Wind is named for where it comes from.'),tr('Some seeds travel by tiny parachute.'))
  return null
}

export function WeatherTip({analysis,sky}:{analysis:Analysis;sky?:Report['sky']}){
  const line=weatherTip(analysis,sky)
  if(!line)return null
  return <div class="weatherTip">
    <svg viewBox="0 0 64 36" aria-hidden="true">
      <path d="M1 30 Q14 34 19 24 T11 20 Q9 31 33 23" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/>
      <path d="M22 14L62 3 48 32 37 22 32 29 32 19Z" fill="currentColor"/>
      <path d="M32 19L57 6 37 22 32 29Z" fill="var(--panel)" opacity=".8"/>
    </svg>
    <div><b>{tr('Weather postcard')}</b><span>{line}</span></div>
  </div>
}
