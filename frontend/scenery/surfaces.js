// Local texture sampling in package coordinates. Both the painted source and
// the moving destination stay inside the calibrated foreground exclusions.
export function polygon(points){
  const path=new Path2D()
  for(const [x,y] of points)path.lineTo(x,y)
  path.closePath()
  return path
}

function buffer(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}

function patch(image,grid,points,kind,phase){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys)
  const w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const factor=kind==='grass'?2:2.5
  const mask=buffer(Math.ceil(w*factor),Math.ceil(h*factor))
  const texture=buffer(mask.canvas.width,mask.canvas.height)
  const work=buffer(mask.canvas.width,mask.canvas.height)
  const path=polygon(points)
  const sx=image.naturalWidth/grid[0],sy=image.naturalHeight/grid[1]
  texture.drawImage(image,x*sx,y*sy,w*sx,h*sy,0,0,texture.canvas.width,texture.canvas.height)
  // Soft inward edge. The sampled source is cropped before displacement,
  // so moving pixels cannot pull in a roof, a jetty or a tree from outside.
  mask.scale(factor,factor)
  mask.translate(-x,-y)
  mask.fill(path)
  mask.globalCompositeOperation='destination-out'
  mask.lineJoin='round'
  mask.globalAlpha=.27
  for(let i=1;i<=9;i++){
    mask.lineWidth=i*(kind==='sky'?2.5:1)
    mask.stroke(path)
  }
  texture.globalCompositeOperation='destination-in'
  texture.drawImage(mask.canvas,0,0)
  const {width:W,height:H}=work.canvas
  const paint=(ctx,t,wind)=>{
    const {speed,cross,gust}=wind
    const force=Math.min(1,(speed+Math.max(0,gust-speed)*(.5+.5*Math.sin(t*1.6)))/10)
    if(kind!=='water' && !force)return
    work.clearRect(0,0,W,H)
    const step=kind==='water'?3:kind==='grass'?6:12
    for(let i=0;i<H;i+=step){
      const f=i/H
      let dx,dy=0
      if(kind==='water'){
        const wave=2*Math.sin(i*.35+t*1.5)+Math.cos(i*.8-t*2)
        dx=(.16+force)*wave*cross
        dy=(.35+force)*Math.sin(i*.6+t*(1+force*2))*(.4+f)
      }else if(kind==='grass'){
        dx=force*(1-f)*cross*(6*Math.sin(t*2+phase)+2*Math.cos(t*3.4+f+phase))
      }else{
        dx=force*cross*22*Math.sin(t*(.08+force*.09)+f*.48)
        dy=force*5*Math.sin(t*.17+f)
      }
      const band=Math.min(step,H-i)
      // Clip copies at texture edges, leaving the original visible underneath.
      work.drawImage(texture.canvas,dx,i+dy,W,band,0,i,W,band)
    }
    work.globalCompositeOperation='destination-in'
    work.drawImage(mask.canvas,0,0)
    work.globalCompositeOperation='source-over'
    ctx.drawImage(work.canvas,x,y,w,h)
  }
  paint.kind=kind
  return paint
}

export function prepareSurfaces(image,scene){
  const layers=[]
  for(const key of ['sky','water']){
    if(scene[key])layers.push(patch(image,scene.grid,scene[key],key,0))
  }
  for(const [x,y,w,h] of scene.vegetation||[]){
    layers.push(patch(image,scene.grid,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],'grass',x))
  }
  return layers
}
