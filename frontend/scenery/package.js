import retreat from './robins-retreat/manifest.json'

export const packages={'robins-retreat':retreat}
// Rotate on absolute three-hour boundaries so reverse seeks and links agree.
export function locationFor(input){
  const names=Object.keys(packages[input.packageId]?.locations??{})
  const slot=Math.floor(input.timestamp/10800)
  return names[((slot%names.length)+names.length)%names.length]
}
export function artLight(elevation){
  if(elevation==null || elevation>6)return 'daylight'
  return elevation>=-10?'twilight':'night'
}
export function resolveScene(input){
  const pack=packages[input.packageId]
  const location=pack?.locations[input.location]
  if(!location)return
  const c=input.conditions
  const wanted=c.snowDepth>0?'snowy-winter':c.season
  const appearance=location.appearances[wanted]??location.appearances[pack.defaults.appearance]
  const light=({night:'night',twilight:'twilight'})[artLight(c.solarElevation)]||'day'
  return {...pack.defaults,...location.base,...appearance.base,...appearance.lights[light],light,grid:pack.grid}
}
