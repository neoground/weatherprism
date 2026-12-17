import {t as tr} from './locale.ts'
import {resolveScene,locationFor} from './scenery/package.js'
import {createRenderer} from './scenery/renderer.js'

let renderer
export function WeatherScene(host,input){
  if(input)input={...input,location:locationFor(input)}
  const scene=input && input.mode!=='none' && resolveScene(input)
  if(!scene){
    renderer?.dispose()
    renderer=undefined
    host.hidden=true
    return
  }
  renderer??=createRenderer(host)
  const place={cottage:tr('Cottage'),lakeside:tr('Lakeside'),meadow:tr('Meadow')}[input.location]
  renderer.update(scene,input,place+' · '+tr(scene.appearance.endsWith('winter')?'Winter illustration':scene.appearance))
}
