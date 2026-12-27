"""Original panoramic gouache textures and sprite workshop.

Run from the repository root. The cover supplies sky bristles, the dust bank
and a traced balloon. All other silhouettes, highlights and brushwork are
authored here or in the two rolling stock drawings under art/.
"""
from pathlib import Path
from io import BytesIO
from math import sin, cos, pi, atan2, sqrt
import random, sys

from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
import numpy as np
import cairosvg
from scipy.spatial import Voronoi
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT/'docs/assets'
COVER = Image.open(ROOT/'art/cover-source.png').convert('RGB')
OUT.mkdir(parents=True, exist_ok=True)
R = random.Random()
N = np.random.default_rng(5)


def colour(s):
    if isinstance(s, str):
        return tuple(bytes.fromhex(s.strip('#')))
    return tuple(s)


def mix(a, b, t):
    return tuple(round(x + (y-x)*t) for x,y in zip(colour(a),colour(b)))


def svg(s, w, h):
    return Image.open(BytesIO(cairosvg.svg2png(bytestring=s.encode(), output_width=w, output_height=h))).convert('RGBA')


def save(im, name, q=87):
    im.save(OUT/(name+'.webp'), 'WEBP', quality=q, method=6)
    print(name, im.size, (OUT/(name+'.webp')).stat().st_size, flush=True)


def gradient(w, h, stops):
    colours = [colour(c) for y,c in stops]
    a = np.linspace(0,1,h)
    pixels = np.array([np.interp(a,[y for y,c in stops],channel) for channel in zip(*colours)]).T
    return Image.fromarray(pixels.astype('uint8')[:,None,:]).resize((w,h))


def rough(im, amount=9, skew=.64):
    """Dry bristles and broken pigment. Keep silhouettes and alpha intact."""
    w,h=im.size
    a=np.asarray(im).copy()
    field=N.normal(0,.5,(h,w)).astype('float32')
    for scale,weight in [(3,.38),(9,.26),(24,.23)]:
        coarse=N.normal(0,1,(h//scale*3+2,w//scale+1)).astype('float32')
        field+=np.asarray(Image.fromarray(coarse).resize((w,h),Image.Resampling.BICUBIC))*weight
    shifts=(np.arange(w,dtype=np.float32)*skew).astype('int32')
    n=field[(np.arange(h,dtype='int32')[:,None]+shifts)%h,np.arange(w)]
    for i in range(3):
        a[:,:,i]=np.clip(a[:,:,i]+amount*n,0,255)
    return Image.fromarray(a)


def leaf(d,x,y,w,h,angle,c):
    ca,sa=cos(angle),sin(angle)
    pts=[(x+dx*w*ca-dy*h*sa,y+dx*w*sa+dy*h*ca)
         for dx,dy in [(-.54,0),(-.22,-.45),(.17,-.5),(.6,0),(.11,.49),(-.17,.34)]]
    d.polygon(pts,fill=colour(c))


def brush(d,x,y,w,h,c,slant=0,n=14):
    points=[]
    for j in range(n):
        a=2*pi*j/n
        dx=cos(a)*w*(.83+R.random()*.38)
        points.append((x+dx,y+sin(a)*h*(.83+R.random()*.37)+dx*slant))
    d.polygon(points,fill=colour(c))


def art():
    save(COVER,'../media/cover',90)
    # Extend the quiet sky and the reflection above/below a phone crop.
    portrait=Image.new('RGB',(818,1740))
    portrait.paste(COVER.crop((854,0,1672,941)),(0,409))
    sky=COVER.crop((0,8,710,260)).resize((818,409))
    edge=COVER.crop((854,0,1672,34)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize((818,409))
    portrait.paste(Image.composite(edge,sky,Image.linear_gradient('L').resize((818,409))),(0,0))
    ground=COVER.crop((854,814,1672,941)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize((818,390))
    lower=Image.composite(ground.filter(ImageFilter.GaussianBlur(20)),ground,Image.linear_gradient('L').resize((818,390)))
    portrait.paste(lower,(0,1350))
    save(portrait,'portrait',85)
    # Trace of the larger balloon, with a transparent edge at the ferrule.
    path='M1005 49L1010 50L1011 60L1008 65L1008 70Q1026 73 1020 86C1036 108 1051 140 1049 172Q1049 205 1013 222L1013 230L1005 232L1004 238L998 239L993 248L999 251L997 263L963 256L967 246L976 245L978 236L971 231L973 225L966 220L967 214C937 207 924 188 927 165C931 135 959 108 979 83Q980 71 996 70L1004 62Z'
    x,y=917,42
    crop=COVER.crop((x,y,x+144,y+230))
    mask=svg(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} 144 230"><path d="{path}" fill="white"/></svg>',144,230).getchannel('A')
    crop.putalpha(mask)
    save(crop,'balloon',95)
    smoke=COVER.crop((0,290,595,597))
    a=np.asarray(smoke,dtype='float32')
    alpha=np.clip((a[:,:,0]-a[:,:,2]+6)/29,0,1)
    yy,xx=np.indices(alpha.shape)
    fade=np.minimum((595-xx)/70,(307-yy)/24)
    fade=np.minimum(fade,np.where(xx>128,(292-.19*(xx-128)-yy)/18,1.0))
    alpha*=np.clip(fade,0,1)
    smoke.putalpha(Image.fromarray((alpha*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)))
    save(smoke,'dust',93)
    sky=COVER.crop((22,8,710,273))
    # Mirror one clean patch for a seamless bristle field under the sun.
    sky2=Image.new('RGB',(sky.width*2,sky.height))
    sky2.paste(sky,(0,0));sky2.paste(ImageOps.mirror(sky),(sky.width,0))
    sky2=sky2.resize((2112,634),Image.Resampling.BICUBIC)
    shade=gradient(2112,634,[(0,'1b7db7'),(.33,'39bbd5'),(.73,'77d7e3'),(1,'fceec9')])
    f=np.asarray(sky2,dtype='float32').mean(axis=2)
    f-=gaussian_filter(f,16)
    sky_pic=Image.fromarray(np.clip(np.asarray(shade,dtype='float32')+f[:,:,None]*1.46,0,255).astype('uint8'))
    save(sky_pic,'sky',87)
    for name in ['locomotive','glasshouse']:
        im=Image.open(BytesIO(cairosvg.svg2png(url=str(ROOT/'art'/(name+'.svg'))))).convert('RGBA')
        im=rough(im,11,.42)
        layer=Image.new('RGBA',im.size)
        d=ImageDraw.Draw(layer)
        for _ in range(im.width*3):
            x=R.randrange(im.width);y=R.randrange(im.height)
            c=R.choice([(255,244,182,R.randrange(7,39)),(72,38,28,R.randrange(6,25))])
            w=R.uniform(1,17)
            brush(d,x,y,w,R.uniform(.35,1.3),c,R.uniform(-.62,-.05),7)
        layer.putalpha(ImageChops.multiply(layer.getchannel('A'),im.getchannel('A')))
        im=Image.alpha_composite(im,layer)
        save(im,name,95)


def mesas():
    w,h=3660,462
    im=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(im)
    for layer,pal in enumerate([['b4a3bf','c2a6bb','cbb2bd','dab7bf','efc9c1','f3d1bd'],
                                 ['887ca6','9b82a7','ad87a2','bf919f','efb997','ffd098'],
                                 ['586399','746999','916699','bd6c7d','e38c71','ffbe82']]):
        ybase=int(h*.86)+layer*26
        d.rectangle((0,ybase,w,h),fill=colour(pal[0]))
        x=0
        while x<w:
            width=R.randint(250,723)
            height=R.randint(35,133) if layer==0 else R.randint(48,198)
            if layer==2: height=R.randint(25,94)
            for j in range(14):
                a=R.random()
                y=ybase-(.6+.44*sin(a*pi))*height*R.uniform(.45,1)
                tx=x+width*a
                d.polygon([(tx-width*.37,ybase+8),(tx,y),(tx+width*.44,ybase+8)],fill=colour(pal[R.randrange(0,3)]))
            x+=width*.64
        if layer:
            buttes=([(120,251,211),(415,110,264),(690,348,136),(1120,176,298),(1420,90,239),(1525,116,219),(1940,405,157),(2450,172,246),(2684,263,208),(3070,86,280),(3203,119,264),(3420,116,140)] if layer==1 else [(328,120,87),(772,100,102),(1012,52,139),(1826,140,129),(2035,218,149),(2265,89,188),(2780,136,86),(3220,173,74)])
            for x,b,bh in buttes:
                top=ybase-bh
                # Broken cap rock above fluted cliffs and a layered talus fan.
                foot=bh*.77
                d.polygon([(x-foot,ybase),(x-27,top+bh*.69),(x-4,top+bh*.11),(x,top),(x+b,top+2),(x+b+15,top+bh*.57),(x+b+foot,ybase)],fill=colour(pal[1]))
                tx=x
                while tx<x+b:
                    dx=R.randint(9,37);high=top+R.randint(-5,7)
                    bottom=high+bh*R.uniform(.48,.91)
                    bx=tx+R.uniform(-5,9)
                    tint=R.choice([0,1,1,2,2,3])
                    d.polygon([(tx,high),(tx+dx,high+1),(bx+dx+10,bottom),(bx+dx+foot,ybase),(bx-33,ybase),(bx-5,bottom)],fill=colour(pal[tint]))
                    d.polygon([(tx+1,high),(tx+dx*.25,high),(bx+dx*.21,bottom-14),(bx-7,bottom+9)],fill=colour(pal[R.choice([3,4,5])]))
                    d.polygon([(tx-4,high-3),(tx+dx+5,high-3),(tx+dx+4,high+9),(tx-3,high+10)],fill=colour(pal[2]))
                    d.line((tx-4,high-3,tx+dx+4,high-3),fill=colour(pal[5]),width=4)
                    for _ in range(16):
                        px=tx+R.uniform(-2,dx)
                        py=R.uniform(high,bottom)
                        d.line((px,py,px+R.uniform(-2,1),py+R.randint(2,23)),fill=colour(mix(pal[tint],R.choice(pal),.6)),width=R.randint(1,4))
                    tx+=dx
                for _ in range(82):
                    p=R.random()
                    px=R.uniform(x-foot*p,x+b+foot*p)
                    py=ybase-(1-p)*bh*.36
                    brush(d,px,py,R.uniform(6,34),R.uniform(1,5),pal[R.choice([0,1,2,3,4])],(px-x-b*.5)*.002)
        for j in range(800):
            x=R.random()*w
            p=R.random()
            y=ybase-(p**3)*39
            brush(d,x,y,R.uniform(12,72),R.uniform(1,7),R.choice(pal[:4]),R.uniform(-.07,.07))
    # Seam lies in a gap between outcrops.
    tail=im.crop((0,0,120,h))
    m=Image.linear_gradient('L').rotate(90).resize(tail.size)
    im.paste(tail,(w-120,0),m)
    im=im.crop((120,0,w,h))
    save(rough(im,7,.65),'mesas',88)


def sky_clouds():
    w,h=2600,380
    im=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(im)
    for cx,cy,rad in [(310,200,144),(744,247,53),(1272,229,196),(1772,170,68),(2180,215,130)]:
        for k in range(11):
            offset=R.uniform(-1.55,1.36)
            r=(1.84-abs(offset))*R.uniform(.14,.48)*rad
            x=cx+rad*offset
            y=cy-r*.43+R.uniform(-16,12)
            brush(d,x,y,r*1.45,r*.79,'b8dce5',-.02,36)
            brush(d,x-r*.06,y-r*.19,r*1.32,r*.65,'fff5df',-.05,30)
            for _ in range(34):
                a=R.random()*pi*2
                px=x+r*cos(a)*R.uniform(.42,1.32)
                py=y+r*sin(a)*R.uniform(.14,.84)
                tint=R.choice(['ffdba9','fff5d8','fffdea']) if py<y else R.choice(['e9ece1','b3dce3','d5e4e2'])
                brush(d,px,py,r*R.uniform(.08,.37),r*R.uniform(.032,.17),tint,-.23)
        for _ in range(72):
            px=cx+R.uniform(-1.9,1.8)*rad
            py=cy+R.uniform(0,.4)*rad
            brush(d,px,py,rad*R.uniform(.04,.56),R.uniform(1,4),R.choice(['dfe6df','fff0d5','cbdfea']),-.03)
    save(rough(im,4,.5),'clouds',85)


def salt():
    w,h=2304,688
    a=gradient(w,h,[(0,'fff2d2'),(.13,'fae7d8'),(.3,'d4c8d6'),(.54,'b5badd'),(.78,'97abd1'),(1,'a392bd')])
    d=ImageDraw.Draw(a)
    # Striated pink and blue reflections in shallow pans.
    for j in range(2800):
        x=R.uniform(0,w);y=R.uniform(0,h)
        p=y/h
        start=a.getpixel((int(x),int(y)))
        c=mix(start,R.choice(['fff2d1','fff5e1','7bbad3','9383ae','7c91c2','89c6df']),R.uniform(.1,.65))
        r=R.uniform(5,170)
        for t in (-w,0,w):
            if -r<x+t<w+r: brush(d,x+t,y,r,R.uniform(.45,1.8+p*10),c,.002)
    # Generate a wrapping crust with perspective compression at the horizon.
    rng=np.random.default_rng(922)
    points=rng.random((185,2))*[w,2230]+[0,-220]
    vor=Voronoi(np.concatenate((points-[w,0],points,points+[w,0])))
    def project(p):
        x,y=p
        return (x,20+h*((y+150)/2200)**2)
    def fissure(ax,ay,bx,by):
        width=1+12*(min(1,max(ay,by)/h)**1.3)
        if ay>h+50 and by>h+50: return
        if min(ax,bx)>w+90 or max(ax,bx)<-90: return
        seg=1+int(sqrt((bx-ax)**2+(by-ay)**2)/9)
        line=[(ax,ay)]
        for i in range(1,seg):
            line.append((ax+(bx-ax)*i/seg+R.uniform(-1,1)*width,ay+(by-ay)*i/seg+R.uniform(-.5,.5)*width))
        line.append((bx,by))
        for f,c,sw in [(1.6,'837da9',2.0),(.85,'cbb8c4',2.4),(.22,'f0d8cd',2.1),(0,'fff4df',1.36)]:
            d.line([(x+f*width*.4,y+f*width) for x,y in line],fill=colour(c),width=max(1,int(width*sw)),joint='curve')
        for x,y in line:
            for _ in range(3):
                tx=x+R.uniform(-1.44,1.44)*width
                ty=y+R.uniform(-.71,.71)*width
                brush(d,tx,ty,R.uniform(.3,1.45)*width,R.uniform(.24,.64)*width,R.choice(['fffdef','fee8cf','eff1ec','fff1d4']),R.uniform(-.4,.4),7)
    for i,j in vor.ridge_vertices:
        if i<0 or j<0: continue
        ax,ay=project(vor.vertices[i]); bx,by=project(vor.vertices[j])
        if not 0 <= (ax+bx)/2 < w or min(ay,by)>h+40 or max(ay,by)>h*4: continue
        state=R.getstate()
        for t in [0,-w,w]:
            R.setstate(state)
            fissure(ax+t,ay,bx+t,by)
    for j in range(1700):
        x=R.uniform(0,w);y=R.uniform(0,h)
        p=y/h
        brush(d,x,y,R.uniform(.8,55),.43+R.random()*p*2,R.choice(['e7e0db','fff1d2','eee5dd','fff9e8','b7b4cd']),R.uniform(-.004,.004))
    save(rough(a,8,.14),'salt',85)


def tree(species):
    # Open space in the lower canopy lets the moving machinery read through.
    palettes=[
        ['103f35','195938','337238','608b32','9aac36','cbcb51'],
        ['114639','265d37','547f28','7fa334','b4bb35','e1d766'],
        ['1e4539','2c6230','427a30','6d9b32','a5a836','e8c14c'],
        ['153444','185346','2c6e4b','448757','829848','b9bc61'],
        ['1c473b','236141','348253','63a04d','85b14a','ccd566']]
    pal=palettes[species]
    w,h=520,300
    im=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(im)
    for i in range(2):
        x=140+i*233
        for q in [-1,1]:
            pts=[(x,310),(x+8*q,219),(x+13*q,168),(x+q*46,137),(x+q*54,87)]
            d.line(pts,fill='#543022',width=21,joint='curve')
            d.line([(xx-5,yy) for xx,yy in pts],fill='#af6742',width=6,joint='curve')
            for j in range(5):
                d.line([(x+q*15,191),(x+q*R.randint(44,82),R.randint(79,145))],fill='#69472b',width=9)
        for k in range(17):
            a=R.random()*2*pi
            cx=x+cos(a)*R.uniform(18,90)
            cy=125+sin(a)*R.uniform(22,79)
            rad=R.uniform(35,54)
            brush(d,cx,cy,rad,rad*.91,pal[R.choice([0,0,1,2])])
        for k in range(740):
            a=R.uniform(0,2*pi);r=R.random()**.48
            u,v=r*cos(a),r*sin(a)
            x0=x+u*119;y0=123+v*99+10*sin(5*a)
            shade=round(2-v-u*.96+R.uniform(-1.8,1.5))
            tint=pal[min(5,max(0,shade))]
            theta=atan2(v,u*.74)+R.uniform(-.86,.86)
            lw=R.uniform(11,29)
            leaf(d,x0,y0,lw,lw*R.uniform(.29,.67),theta,tint)
            if k%4==0:
                d.line((x0,y0,x0+cos(theta)*lw*.4,y0+sin(theta)*lw*.4),fill=colour(mix(tint,'e2d670',.52)),width=2)
    save(rough(im,12,.67),'tree'+str(species+1),89)


if __name__ == '__main__':
    for n,f in enumerate([art,mesas,sky_clouds,salt,tree]):
        if len(sys.argv)>1 and f.__name__ not in sys.argv[1:]: continue
        R.seed(2718+n)
        N=np.random.default_rng(350+n)
        if f==tree:
            for j in range(5): f(j)
        else: f()
