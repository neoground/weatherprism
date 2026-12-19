// A report replaces the instrument DOM. Retain only the last displayed strings
// and bearings, so animation never substitutes intermediate measurements.
export function captureUpdate(){
  const readings=()=>document.querySelectorAll('#conditions [data-reading],#chart .legend [data-reading],.instrument [data-reading]')
  const bearings=()=>document.querySelectorAll('.compass [data-bearing]')
  const key=el=>el.closest('.instrument,#conditions,#chart')?.className+'/'+el.dataset.reading
  const previous=new Map(Array.from(readings(),el=>[key(el),el.textContent]))
  const angles=new Map(Array.from(bearings(),el=>[el.tagName,+el.dataset.bearing]))
  const petals=()=>Array.from(document.querySelectorAll('.rose svg g'))
  const distribution=petals().map(el=>el.textContent)
  const plot=document.querySelector('.plot')?.dataset.end
  return ()=>{
    for(const el of readings()){
      if(previous.has(key(el)) && previous.get(key(el))!==el.textContent){
        el.closest('.instrument')?.querySelector('.spark')?.animate?.([{opacity:.55},{opacity:1}],{duration:420})
        el.animate?.([{opacity:.35,transform:'translateY(.14em)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'})
      }
    }
    petals().forEach((el,i)=>{
      if(distribution[i]!==el.textContent)
        el.animate?.([{opacity:.48},{opacity:1}],{duration:520,easing:'ease-out'})
    })
    for(const el of bearings()){
      const to=+el.dataset.bearing, from=angles.get(el.tagName)
      if(from===undefined||from===to)continue
      const delta=(to-from+540)%360-180
      // Match SVG rotate(angle 60 60) without changing the resting SVG origin.
      const turn=a=>({transform:`translate(60px,60px) rotate(${a}deg) translate(-60px,-60px)`})
      el.animate?.([turn(to-delta),turn(to)],{duration:900,easing:'cubic-bezier(.2,.7,.25,1)'})
    }
    const next=document.querySelector('.plot')
    if(plot && next && plot!==next.dataset.end)
      next.animate?.([{opacity:.62},{opacity:1}],{duration:450,easing:'ease-out'})
  }
}
