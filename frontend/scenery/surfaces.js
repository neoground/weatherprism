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
  mask.globalAlpha=kind==='sky'?.105:.27
  for(let i=1;i<=(kind==='sky'?28:9);i++){
    mask.lineWidth=i*(kind==='sky'?2:1)
    mask.stroke(path)
  }
  const {width:W,height:H}=work.canvas
  // Mirror a clean inner sky sample to form a seamless wind-driven ribbon.
  // Never scroll the edge of a painting or the surrounding tree silhouettes.
  let ribbon
  if(kind==='sky'){
    ribbon=buffer(2*W,H)
    // Use only empty sky at the original elevation. Never import a
    // foreground pixel from the bounding rectangle of a sloping mask.
    const pixels=mask.getImageData(0,0,W,H).data
    for(let i=0;i<2;i++){
      for(let row=0;row<H;row++){
        const alpha=u=>pixels[(row*W+u)*4+3]
        let left=0,right=W-1
        while(left<W && alpha(left)<42)left++
        while(right>left && alpha(right)<42)right--
        if(right-left>8)ribbon.drawImage(texture.canvas,left,row,right-left,1,0,row,W,1)
      }
      ribbon.translate(W*2,0)
      ribbon.scale(-1,1)
    }
  }
  const paint=(ctx,t,wind)=>{
    const {speed,cross,gust}=wind
    const pulse=.5+.3*Math.sin(t*1.35+phase)+.2*Math.sin(t*2.7+phase*.31)
    const force=Math.min(1,(speed+Math.max(0,gust-speed)*pulse)/10)
    if(kind!=='water' && !force)return
    work.clearRect(0,0,W,H)
    if(kind==='sky'){
      const drift=(cross<0?-1:1)*(.35+Math.abs(cross))*Math.min(14,speed)*1.8
      const u=((t*drift)%(2*W)+2*W)%(2*W)
      work.drawImage(ribbon.canvas,u-2*W,0)
      work.drawImage(ribbon.canvas,u,0)
    }else if(kind==='water'){
      // Independent, low relief wavelets. Preserve the underlying reflections.
      const strength=.12+.65*force
      for(let j=0;j<320;j++){
        const depth=((j*137)%317)/317
        const wave=t*(1.3+(j%9)*.14)+j
        const v=depth*H+Math.sin(wave)*1.4
        const u=(j*173%W)+cross*Math.sin(wave*.53)*5
        const width=(6+j%24)*(.55+depth)
        const height=1+depth*2
        work.globalAlpha=strength*(.55+.45*Math.sin(wave))
        work.drawImage(texture.canvas,u,v+2+force*3,width,height,u,v,width,height)
        work.fillStyle=j%3?'#dceaff55':'#17263d66'
        work.fillRect(u,v,width*.6,depth+.35)
      }
      work.globalAlpha=1
    }else{
      const tree=kind==='tree'
      const direction=Math.abs(cross)<.25?.3:cross
      const bend=force*(tree?5:12)*(.45*direction+.55*Math.sin(t*(tree?1.2:2.1)+phase)+.29*Math.sin(t*3.1+phase))
      // Pivot around the branch base or the roots, retaining the attachment.
      if(tree){
        work.translate(W/2,H/2)
        work.rotate(bend/W)
        work.drawImage(texture.canvas,-W/2+bend*.45,-H/2+bend*.35)
        work.setTransform(1,0,0,1,0,0)
      }else{
        work.transform(1,0,-bend/H,1,bend,0)
        work.drawImage(texture.canvas,0,0)
        work.setTransform(1,0,0,1,0,0)
      }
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
  for(const [kind,regions] of [['tree',scene.branches],['grass',scene.vegetation]])for(const [x,y,w,h] of regions||[]){
    layers.push(patch(image,scene.grid,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],kind,x))
  }
  return layers
}
