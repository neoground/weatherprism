import {t as tr} from './locale.ts'
import type {analyze,Report} from './analysis'

type Analysis=ReturnType<typeof analyze>

// Use the same three-hour slots as location selection. Conditions always
// choose the topic first. Only the wording depends on the replay clock.
export function weatherTip({conditions:c,facts,rain,deltas}:Analysis,sky?:Report['sky']){
  const n=Math.floor(c.timestamp/10800)
  const pick=(...lines:string[])=>{
    // A shuffled starting point per eight slots, then cycle without repeats.
    const block=Math.floor(n/8)
    const offset=Math.imul(block^(block>>>16),2654435761)>>>0
    return lines[(offset+n%8+8)%lines.length]
  }
  const has=(type:string)=>facts.some(f=>f.type===type)
  const wet=c.precipitation
  if((c.lightningCount??0)>0||has('ice'))return null
  if((c.snowAmount??0)>0||(c.snowRate??0)>0)return pick(tr('Someone shook the snow globe.'),tr('Fresh snow muffles sound. Listen for the quiet.'),
    tr('The world is trying on a softer outline.'),
    tr('No two trips down from a cloud are quite the same.'),
    tr('Six little arms, and not a single mitten.'))
  const raining=wet.rate==null?wet.detected:wet.rate>0
  if(raining && (wet.phase==='snow possible'||wet.phase==='mixed precipitation possible'))return pick(tr('The sky is deciding between drops and flakes.'),
    tr('The clouds are leafing through their winter wardrobe.'),
    tr('A degree or two can change the whole scene.'))
  if(raining && wet.intensity==='heavy')return pick(tr('It’s raining cats and dogs!'),tr('The puddles are joining forces.'),tr('A millimetre of rain is a litre on every square metre.'),
    tr('The gutters have formed a percussion section.'),
    tr('The garden is getting the deluxe rinse.'),
    tr('The pavement is turning into a collection of tiny lakes.'))
  if(raining && has('dryBreak'))return pick(tr('The garden’s long wait is over.'),tr('The dust finally gets a rinse.'))
  if(raining)return pick(tr('Lovely weather for ducks.'),tr('Every puddle starts with a single drop.'),tr('Big raindrops are flatter than the teardrops we draw.'),
    tr('A fine day for counting ripples.'),
    tr('The windows are writing in cursive.'),
    tr('The garden has ordered room service.'),
    tr('Raindrops make little crowns when they land in a puddle.'))
  if(c.fogPossible)return pick(tr('The horizon may be playing hide-and-seek.'),tr('Fog is a cloud with its feet on the ground.'),
    tr('The landscape has switched to soft focus.'),
    tr('The distance has gone into hiding.'),
    tr('A short day for long views.'),
    tr('A few tiny droplets can hide a whole hillside.'),
    tr('The clouds have come down for a closer look.'),
    tr('A good moment to notice the little things up close.'))
  if(has('windCooling'))return pick(tr('The breeze has brought a chill.'),tr('The leaves are dancing as the temperature drops.'))
  if(has('humidCooling'))return tr('Cooler air needs less water vapour to reach saturation.')
  if((c.wind.gust??0)>=10 || (c.wind.speed??0)>=8)return pick(tr('Hold on to your hat!'),tr('The trees are doing the talking today.'),
    tr('The laundry is auditioning for a flying lesson.'),
    tr('The wind has found the volume knob.'),
    tr('A busy shift for the windsock.'))
  if(has('higher')||has('lower'))return tr('A new entry for the station’s memory book.')
  if(has('warm')||has('nearHigh'))return tr('A warm page in this month’s station diary.')
  if(has('cold')||has('nearLow'))return tr('A cool page in this month’s station diary.')
  const day=sky?.days?.find(d=>d.start<=c.timestamp && d.stop>c.timestamp)
  const event=day && sky?.events?.find(e=>e.time>=day.start && e.time<day.stop)
  if(event?.kind==='equinox')return tr('Today the Sun crosses the celestial equator.')
  if(event?.kind==='solstice')return tr('A turning point in the Sun’s annual journey.')
  if(event?.kind==='full')return tr('Full Moon today. The Moon is showing us its sunny side.')
  if(event?.kind==='new')return tr('New Moon today. The fainter stars get their turn.')
  if(has('saturation'))return pick(tr('The air is just a little cooling away from its dew point.'),
    tr('Dew forms when a surface cools to the dew point.'))
  if((c.temperature??10)<0)return pick(tr('A good day to admire the art of frost.'),tr('Even below freezing, ice can turn straight into water vapour.'),
    tr('The thermometer has slipped below freezing.'),
    tr('A little extra work for the woolly socks.'))
  if((c.temperature??0)>=30)return pick(tr('The shade is looking particularly inviting.'),tr('Trees cool the air as water evaporates from their leaves.'),
    tr('The cool side of the pillow is in high demand.'),
    tr('A fine day to be a lizard.'))
  if((rain.dry??0)>=3*86400)return pick(tr('A long dry spell for the garden.'),
    tr('A quiet spell for the downpipes.'),
    tr('The garden is saving up its thirst.'))
  if(Math.abs(deltas.barometer?.[3]?.delta??deltas.pressure?.[3]?.delta??0)>=4)
    return pick(tr('The barometer is getting quite a workout.'),
    tr('Air has weight. The barometer is keeping track.'))
  if(c.illumination==='night' && (c.lunarElevation??-1)>0){
    if((c.lunarIllumination??0)>95)return tr('A nearly round Moon is keeping the night shift company.')
    return pick(tr('The moonlight above us is borrowed sunlight.'),
    tr('We nearly always see the same side of the Moon.'),
    tr('Moonlight takes just over a second to reach Earth.'))
  }
  if(c.sky==='mostly clear')return pick(tr('Sunlight takes about eight minutes to reach us.'),tr('A little blue goes a long way.'),
    tr('Blue light scatters more readily in the air than red light.'),
    tr('The Sun has found a gap in its schedule.'))
  if(c.sky==='cloudy')return pick(tr('Even on grey days, the Sun is hard at work above the clouds.'),
    tr('The sky is working with a very large lampshade.'),
    tr('Clouds scatter sunlight and soften the edges of shadows.'))
  if(c.wind.speed===0)return pick(tr('The anemometer is taking a breather.'),
    tr('Not much work for a weather vane.'),
    tr('The air is holding its breath.'),
    tr('A quiet moment for the treetops.'))
  if(c.wind.speed!=null && c.wind.speed>0)return pick(tr('Wind is named for where it comes from.'),tr('Some seeds travel by tiny parachute.'),
    tr('A west wind comes from the west and heads east.'),
    tr('Wind leaves its signature on water.'),
    tr('A spider can travel on the breeze with a single silk thread.'))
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
