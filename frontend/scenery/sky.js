// Move the painting's broad cloud contrast while leaving fine edges in
// place. A low-resolution field carries only changes in light, never RGB
// samples of a passing branch. Both layers share one accumulated wind clock.
export function cloudField(image,scene){
  const [width]=scene.grid
  const w=width,h=Math.ceil(scene.horizon)
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const g=canvas.getContext('2d')
  g.drawImage(image,0,0,w,scene.grid[1])
  const pixels=g.getImageData(0,0,w,h).data
  const frame=g.createImageData(w,h)
  const shade=new Float32Array(w*h),mask=new Float32Array(w*h)
  const [left,right]=scene.skyBanks
  const clamp=x=>Math.max(0,Math.min(1,x))
  const light=i=>pixels[i*4]*.25+pixels[i*4+1]*.6+pixels[i*4+2]*.15
  const edge=(line,y)=>{
    const j=line.findIndex(p=>p[1]>=y)
    if(j<=0)return line[j===0?0:line.length-1][0]
    const [a,b]=line[j-1],[c,d]=line[j]
    return a+(c-a)*(y-b)/(d-b)
  }
  for(let y=0;y<h;y++){
    const lo=edge(left,y),hi=edge(right,y)
    for(let x=2;x<w-2;x++){
      const i=y*w+x
      const value=light(i)
      const contrast=Math.max(Math.abs(value-light(i-2)),Math.abs(value-light(i+2)))
      mask[i]=clamp(Math.min(x-lo,hi-x)/19)*clamp((h-y)/18)*clamp(1-contrast/24)
      shade[i]=value
    }
  }
  // Weighted neighbourhoods suppress twigs, stars and noise.
  const softened=new Float32Array(w*h)
  for(let i=0;i<shade.length;i++){
    if(!mask[i])continue
    let sum=0,weight=0
    for(let j=Math.max(0,i-7);j<=Math.min(i+7,shade.length-1);j++){
      const k=mask[j]*(8-Math.abs(j-i))
      weight+=k
      sum+=shade[j]*k
    }
    softened[i]=sum/weight
  }
  let phase=0,last=0
  const paint=(ctx,t,wind)=>{
    const dt=Math.min(.15,t-last)
    last=t
    const direction=wind.cross<0?-1:1
    phase+=dt*direction*(1-Math.exp(-wind.speed/5))*(3+4*Math.abs(wind.cross))
    if(!wind.speed)return
    const out=frame.data
    for(let y=0;y<h;y++){
      const depth=1-y/h
      const offset=phase*(.38+.62*depth)
      // Two advancing samples hand off at a zero-weight boundary.
      const shift=((offset+32)%64+64)%64-32
      const blend=Math.abs(shift)/32
      const other=shift<0?32:-32
      const a=Math.floor(shift),f=shift-a
      const band=y*.17+Math.sin(y*.08)
      for(let x=0;x<w;x++){
        const i=y*w+x
        if(!mask[i])continue
        const j=i-a,k2=j-other
        const first=x-a>0 && x-a<w?((1-f)*softened[j]+f*softened[j-1]-softened[i])*Math.min(mask[j],mask[j-1]):0
        const second=x-a-other>0 && x-a-other<w?((1-f)*softened[k2]+f*softened[k2-1]-softened[i])*Math.min(mask[k2],mask[k2-1]):0
        const delta=first*(1-blend)+second*blend
        const rolling=Math.sin((x-offset)*.056+band+Math.sin(x*.027-offset*.044))
        const change=mask[i]*(delta*.78+rolling*(wind.night?2:6+5*wind.cloud))
        const k=i*4
        out[k]=change>0?255:24
        out[k+1]=change>0?247:39
        out[k+2]=change>0?235:68
        out[k+3]=Math.min(105,Math.abs(change)*1.95)
      }
    }
    g.putImageData(frame,0,0)
    ctx.drawImage(canvas,0,0)
  }
  paint.kind='sky'
  return paint
}
