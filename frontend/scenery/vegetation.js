// Deform at the selected working resolution. The coordinate field becomes identity at
// the edge, so neither the original nor a displaced tip ghosts at the seam.
const smooth=x=>x*x*(3-2*x)
export function vegetation(texture,work,tree,x,y,w,h,grid,loaded){
  const {width:W,height:H}=work.canvas
  const pixels=texture.getImageData(0,0,W,H).data
  const frame=work.createImageData(W,H),out=frame.data
  const columns=new Float32Array(W),rows=new Float32Array(H)
  const flex=new Float32Array(W)
  // Outer crowns grow inwards from the trunk at the side of the painting.
  const rightRoot=tree && x+w/2>grid[0]*.58
  for(let i=0;i<W;i++){
    const u=i/W
    const base=tree?(rightRoot?1-u:u):1
    columns[i]=smooth(Math.min(1,Math.min(i,W-1-i)/(W*.19)))*base
  }
  for(let j=0;j<H;j++){
    const v=j/H
    const base=tree?(.24+.76*v):Math.pow(1-v,1.55)
    rows[j]=smooth(Math.min(1,Math.min(j,H-1-j)/(H*.16)))*base
  }
  const depth=tree?.58:Math.min(1,(y+h)/grid[1])
  const amplitude=Math.min(W*.085,H*.14)*depth*(loaded?.77:1)
  const phase=x*.107+y*.043
  return (t,air)=>{
    const force=air.pressure(x+w/2,y)
    const freq=tree?1.32:2.33
    const bend=.52*air.cross+.48*Math.sin(t*freq+phase)+.23*Math.sin(t*freq*1.67+phase*.47)
    // Adjacent clumps respond in succession as a gust passes through.
    for(let i=0;i<W;i++){
      const u=i/W
      const flutter=Math.sin(phase+u*7.7-t*3.23*air.cross+t*.8)
      flex[i]=columns[i]*force*amplitude*(bend+.24*flutter+.12*Math.sin(u*19+t*4.77))
    }
    for(let j=0;j<H;j++){
      const v=rows[j]
      for(let i=0;i<W;i++){
        const d=flex[i]*v
        const sx=Math.max(0,Math.min(W-1.001,i-d))
        const sy=Math.max(0,Math.min(H-1.001,j+(tree?(rightRoot?-.6:.6)*d:0)))
        const a=4*((sy|0)*W+(sx|0)),b=a+W*4,k=4*(j*W+i)
        const fx=sx-(sx|0),fy=sy-(sy|0)
        for(let c=0;c<3;c++){
          const top=pixels[a+c]+fx*(pixels[a+4+c]-pixels[a+c])
          out[k+c]=tree?top+fy*(pixels[b+c]+fx*(pixels[b+4+c]-pixels[b+c])-top):top
        }
        out[k+3]=255
      }
    }
    work.putImageData(frame,0,0)
  }
}
