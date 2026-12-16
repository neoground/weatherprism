import retreat from './robins-retreat/manifest.json'

export const packages={'robins-retreat':retreat}
export function resolveScene(input){
  const pack=packages[input.packageId]
  const location=pack?.locations[input.location]
  if(!location)return
  const c=input.conditions
  const wanted=c.snowDepth>0?'snowy-winter':c.season
  const appearance=location.appearances[wanted]??location.appearances[pack.defaults.appearance]
  const light=({night:'night',twilight:'twilight'})[c.illumination]||'day'
  return {...pack.defaults,...location.base,...appearance.base,...appearance.lights[light],light,grid:pack.grid}
}
