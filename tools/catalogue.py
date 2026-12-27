"""Botanical miniatures for the station seed catalogue."""
from math import cos, pi, sin

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import paint
from paint import R, svg, rough, brush, save, mix

# Each fruit has the same printed scale and its own contour and pigment.
PLATES=[
    ('orange', ['fff68b','ffc226','ff8b0f','dd420d','8e2014'],
     'M126 85C143 75 167 76 188 90C218 111 219 151 202 181C189 205 166 215 136 216C92 217 53 187 52 147Q50 116 72 97Q94 79 126 85Z',
     'M100 92Q116 85 132 91L148 89L135 95L134 101L122 96L112 99L115 94Z'),
    ('pear', ['fff9ad','f5ec65','d1d72b','83a41e','447536'],
     'M132 55C155 53 162 73 167 99C171 121 200 124 204 163Q208 200 169 214C134 227 99 220 76 206C45 187 58 152 72 131C90 105 93 119 106 81Q113 58 132 55Z',
     'M120 61Q131 65 145 58Q138 58 133 62Z'),
    ('apricot', ['fff8ab','ffcf67','f99532','e05221','ab321e'],
     'M121 91C149 69 172 78 190 97C216 125 201 173 177 195C160 211 136 222 108 215C70 204 52 171 54 139C56 103 92 75 121 91Z',
     'M116 92C152 110 173 143 154 181C168 145 143 107 116 92Z'),
    ('plum', ['ffd2cf','d388af','a45598','633b7e','332f66'],
     'M124 87Q145 75 171 85C209 99 210 143 193 175C175 208 136 229 95 209C62 193 52 159 61 125C71 90 96 78 124 87Z',
     'M118 91C154 104 164 149 143 192C172 147 157 105 123 84Z'),
    ('fig', ['ffccb1','e27576','c74561','852f5f','45224f'],
     'M123 60Q128 55 135 60C142 72 138 93 163 107C188 120 204 140 201 168Q199 204 151 216C105 229 65 207 58 177Q51 143 84 121C115 101 120 79 123 60Z',
     'M130 63Q130 71 142 92Q131 82 128 68Z')
]
LEAF="""<g id="leaf" stroke-linejoin="round">
 <path d="M0 0Q14-43 56-36Q87-28 101-39Q87-16 58-3Q23 12 0 0Z" stroke="#184137" stroke-width="2.4" fill="url(#leafTint)"/>
 <path d="M1 1Q29-18 64-23Q82-24 97-36Q69-2 28 3Z" fill="#236144"/>
 <path d="M1 0Q27-16 54-21Q82-25 97-36M13-7Q21-19 29-22M28-15L47-30M48-20Q57-27 66-29M26-12L38-8M41-17L56-12M60-22L75-18" stroke="#d0ca66" stroke-width="1.3" fill="none"/>
 <path d="M14-20L24-29L39-33M25-25L41-32" fill="none" stroke="#dae16b" stroke-width="1.5"/>
</g>"""

def plate(index):
    name,pal,shape,mark=PLATES[index]
    top=58 if name in ['pear','fig'] else 87
    sy,sy2=top-14,top-37
    leaves=''.join(f'<use xlink:href="#leaf" transform="translate({x} {y}) rotate({a}) scale({xx} {yy})"/>'
                    for x,y,a,xx,yy in [
                      (125,sy,5+index*3,1.05,.95),
                      (114,sy-6,-8-index*2,-.91,1),
                      (117,sy-2,22,-.59,.61)])
    stops=''.join(f'<stop offset="{u}" stop-color="#{t}"/>' for u,t in zip([0,.23,.52,.81,1],pal))
    detail=''
    if name=='fig':
        for i in [-61,-43,-24,12,23,54]:
            detail+=f'<path d="M131 70C{132+i*.16} 120 {130+i*1.7} 133 {133+i*.63} 204" fill="none" stroke="#f9ad78" stroke-width="2.1" opacity=".5"/>'
        detail+='<ellipse cx="132" cy="211" rx="9.5" ry="4" fill="#431e34" stroke="#ffaf76" stroke-width="1.6"/>'
    if name=='apricot':
        detail+='<path d="M120 91C158 117 165 140 151 176" stroke="#ffda92" stroke-width="2.1" fill="none"/>'
    if name=='orange':
        detail+='<path d="M121 194Q138 208 166 195" stroke="#ffbe34" stroke-width="3.3" stroke-linecap="round" fill="none" opacity=".64"/>'
    drawing=f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 236">
      <defs><radialGradient id="flesh" cx="29%" cy="33%" r="71%">{stops}</radialGradient>
      <linearGradient id="leafTint" x1="0" y1="0" x2=".86" y2=".72">
       <stop stop-color="#abc83e"/><stop offset=".55" stop-color="#679432"/><stop offset="1" stop-color="#286645"/>
      </linearGradient>{LEAF}</defs>
      <g transform="translate(0 {5 if top<70 else -5})">
        {leaves}
        <path d="{shape}" stroke="#4b3029" stroke-width="3.1" stroke-linejoin="round" fill="url(#flesh)"/>
        <path d="{mark}" fill="#782f25" opacity=".76"/>
        {detail}
        <path d="M128 {top+5} Q124 {sy} 105 {sy2} L112 {sy2-4}Q131 {sy-9} 131 {top+4}Z"
         stroke="#4d3920" fill="#a16332" stroke-width="2"/>
        <path d="M126 {top}L115 {sy-10}" stroke="#ebae4a" stroke-width="1.4"/>
        <path d="M81 126Q85 113 99 110L93 117Q87 119 81 126" fill="#fffacd" opacity=".85"/>
        <path d="M73 135L77 129M76 141l1-3" stroke="#fffce3" stroke-width="3.3" stroke-linecap="round"/>
      </g>
    </svg>"""
    im=svg(drawing,512,472)
    detail=Image.new('RGBA',im.size)
    d=ImageDraw.Draw(detail)
    for j in range(4950):
        xx,yy=R.randrange(35,476),R.randrange(24,430)
        light=R.random()>.49
        size=R.uniform(.5,2.1) if name in ['pear','orange'] else R.uniform(.3,1.55)
        tint=(*mix('fff6ca',pal[1],.33),R.randint(50,190)) if light else (*mix('572839',pal[3],.52),R.randint(33,105))
        d.ellipse((xx,yy,xx+1.33*size,yy+size),fill=tint)
    for j in range(215):
        x,y=R.randrange(31,481),R.randrange(35,426)
        brush(d,x,y,R.uniform(1,13),R.uniform(.35,1.4),(255,234,161,R.randrange(28,97)),-.59,7)
    detail.putalpha(ImageChops.multiply(detail.getchannel('A'),im.getchannel('A')))
    return rough(Image.alpha_composite(im,detail),12,.48)


if __name__=='__main__':
    R.seed(610)
    paint.N=np.random.default_rng(520)
    sheet=Image.new('RGBA',(2560,472))
    for i in range(5):
        sheet.paste(plate(i),(512*i,0))
    save(sheet.resize((1920,354),Image.Resampling.LANCZOS),'catalogue',92)
    # Neutral paper flecks in a tile small enough for both the schedule and the stub.
    noise=np.clip(paint.N.normal(132,30,(240,240)),0,255).astype('uint8')
    paper=Image.fromarray(noise)
    save(paper,'paper',64)
