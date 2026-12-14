"""Render the existing solar-prism SVG geometry as opaque app tiles."""
from PIL import Image, ImageDraw


def render_icons(directory):
    for name, size, inset in (("icon-192",192,0),("icon-512",512,0),("maskable-512",512,7)):
        image = Image.new("RGB",(size*3,size*3),"#163853")
        draw = ImageDraw.Draw(image,"RGBA")
        scale = size*3/48
        def point(x,y):
            return ((inset+x*(1-inset/24))*scale,(inset+y*(1-inset/24))*scale)
        draw.ellipse([point(8,7),point(28,27)],fill="#ffc354")
        for a,b,color in ((16,21,"#ff956b"),(23,28,"#69dbcc"),(30,35,"#9faafa")):
            draw.polygon([point(29,26),point(48,a),point(48,b),point(29,28)],fill=color)
        triangle=[point(9,37),point(23,12),point(37,37)]
        draw.polygon(triangle,fill=(88,125,179,184))
        draw.line(triangle+[triangle[0]],width=round(2.4*scale*(1-inset/24)),fill="white",joint="curve")
        image.resize((size,size),Image.Resampling.LANCZOS).save(directory/(name+".png"))
