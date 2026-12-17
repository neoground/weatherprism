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
  const falling=c.snowAmount>0 || c.snowRate>0 || c.precipitation.phase==='snow possible'
  const covered=input.snowCover??(c.snowDepth==null?falling:c.snowDepth>0)
  const wanted=covered?'snowy-winter':c.season
  const selected=Object.hasOwn(location.appearances,wanted)?wanted:pack.defaults.appearance
  const appearance=location.appearances[selected]
  const light=({night:'night',twilight:'twilight'})[artLight('lighting' in input?input.lighting:c.solarElevation)]||'day'
  return {...pack.defaults,...location.base,...appearance.base,...appearance.lights[light],appearance:selected,light,grid:pack.grid}
}
