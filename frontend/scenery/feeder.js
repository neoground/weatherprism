// Share the actual pivot with visiting birds so their feet follow the tray.
export function feederAngle([x,y],t,wind){
  return .044*wind.pressure(x,y)*(.46*Math.sin(t*2.85)+.14*Math.sin(t*3.67)+.55*wind.cross)
}

// The hook stays on the tree. Trace the chain, roof, uprights and seed
// separately so none of the outer sky or surrounding twigs swing with it.
export function hangingFeeder(image,scene){
  const [x,y]=scene.feeder
  const scale=image.naturalWidth/scene.grid[0]
  const sx=Math.round(x*scale)-61,sy=Math.round(y*scale)-18
  const canvas=document.createElement('canvas')
  canvas.width=122
  canvas.height=190
  const g=canvas.getContext('2d')
  g.drawImage(image,-sx,-sy)
  const snow=scene.snowpack
  const center=(snow?{day:59,night:62,twilight:61}:{day:62,night:62,twilight:63})[scene.light]
  const roof=snow?'M12 108 Q16 96 52 75 L54 69 L69 69 L72 76 Q108 96 109 108 L105 118 L60 123 L14 118Z':
    'M15 107 L53 76 L55 69 L70 69 L72 76 L110 105 L106 116 L63 122 L18 117Z'
  const outline=new Path2D(roof)
  outline.rect(center-4,31,8,47)
  const posts=snow?{day:[33,46,73,86],night:[36,50,76,88],twilight:[36,49,76,88]}:
    {day:[37,49,76,89],night:[37,49,76,89],twilight:[38,50,77,90]}
  for(const x of scene.feederPosts??posts[scene.light])outline.rect(x-4,114,8,51)
  outline.addPath(new Path2D('M19 165 L33 160 L36 158 Q60 125 86 158 L104 164 L104 176 L62 181 L19 178Z'))
  // Reconstruct only the occupied pixels, interpolating across each row
  // from nearby sky samples clear of the tree and the right-hand twigs.
  const source=g.getImageData(0,0,122,190)
  const clean=g.createImageData(122,190)
  for(let j=30;j<183;j++){
    const left=j<70?40:8,right=j<70?80:j<128?111:107
    for(let i=0;i<122;i++){
      const u=Math.max(0,Math.min(1,(i-left)/(right-left)))
      const k=(122*j+i)*4
      for(let c=0;c<3;c++)clean.data[k+c]=source.data[(122*j+left)*4+c]*(1-u)+source.data[(122*j+right)*4+c]*u
      clean.data[k+3]=255
    }
  }
  g.putImageData(clean,0,0)
  const paint=(ctx,t,wind)=>{
    if(!wind.speed)return
    const angle=feederAngle(scene.feeder,t,wind)
    ctx.save()
    ctx.translate(sx/scale,sy/scale)
    ctx.scale(1/scale,1/scale)
    ctx.save()
    ctx.clip(outline)
    ctx.drawImage(canvas,0,0)
    ctx.restore()
    ctx.translate(center,31)
    ctx.rotate(angle)
    ctx.translate(-center,-31)
    ctx.clip(outline)
    ctx.drawImage(image,-sx,-sy)
    ctx.restore()
  }
  paint.kind='feeder'
  return paint
}
