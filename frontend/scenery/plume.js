// The distant chimney has smoke painted into the hillside. Build a tiny
// clean plate once, following the original plume rather than blanking the
// whole rectangle. Reconstruct the slope from either side at the same row.
export function cleanPlume(image,scene){
  const [x,y,size]=scene.smoke
  const factor=image.naturalWidth/scene.grid[0]
  const width=Math.ceil(78*size*factor),height=Math.ceil(48*size*factor)
  const left=Math.round(x*factor-width*.25),top=Math.round(y*factor)-height
  const plate=document.createElement('canvas')
  plate.width=width
  plate.height=height
  const g=plate.getContext('2d')
  g.drawImage(image,-left,-top)
  const data=g.getImageData(0,0,width,height)
  const src=data.data.slice()
  for(let j=0;j<height;j++){
    const age=1-j/height
    const center=width*(.25+.41*age)
    const radius=width*(.065+.26*age)
    const l=Math.max(0,Math.floor(center-radius)),r=Math.min(width-1,Math.ceil(center+radius))
    for(let i=0;i<width;i++){
      const index=(j*width+i)*4
      const weight=Math.max(0,Math.min(1,(1-Math.abs(i-center)/radius)*3))
      const mix=(i-l)/(r-l)
      for(let c=0;c<3;c++){
        const a=src[(j*width+l)*4+c],b=src[(j*width+r)*4+c]
        data.data[index+c]=a+(b-a)*mix
      }
      data.data[index+3]=255*weight*Math.min(1,j/(height*.4))
    }
  }
  g.putImageData(data,0,0)
  const paint=ctx=>ctx.drawImage(plate,left/factor,top/factor,width/factor,height/factor)
  paint.kind='smoke'
  return paint
}
