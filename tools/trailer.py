"""Cut the game footage and mix into the release MP4.

Run score.py and record.py before this. --proof renders the edit as contact
sheets for review. All frame counts refer to the 30 fps recording, with the
screen time of every shot on the 150 bpm music grid.
"""
import argparse
from functools import lru_cache
from io import BytesIO
from math import sin, pi
from pathlib import Path
import subprocess

import cairosvg
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'docs/assets'
MEDIA = ROOT / 'docs/media'
TEMP = ROOT / '.scratch/trailer'
TEMP.mkdir(exist_ok=True,parents=True)
INK = '#113744'
TEAL = '#146463'
CREAM = '#fff3c8'
SEED = '#ffbd4a'
RED = '#df4229'
FPS = 30
W, H = 1280,720
LANCZOS = Image.Resampling.LANCZOS
BICUBIC = Image.Resampling.BICUBIC
# Start in beats, take, first recorded frame. Each beat is exactly 12 frames.
CUTS = [
    (0,'leave',13), (12,'pears',35), (24,'wall',90), (32,'gust',10),
    (36,'switch',22), (42,'brake',49), (48,'scoop',0), (54,'double',56),
    (60,'shed',12), (68,'crown',63), (76,'return',90), (82,'down',63),
    (88,'blow',91), (92,'leap',88), (98,'root',64), (103,'poster',0),
    (125,'end',0),
]


def clamp(q):
    return min(1,max(0,q))


def ease(q):
    x=clamp(q)
    return x*x*(3-2*x)


def slide(q):
    return 1-(1-clamp(q))**3


def mix(a,b,u):
    return a+(b-a)*u


@lru_cache(None)
def font(name,size):
    face=TTFont(ASSETS/'fonts'/(name+'.woff2'))
    face.flavor=None
    raw=BytesIO()
    face.save(raw)
    raw.seek(0)
    return ImageFont.truetype(raw,size)


@lru_cache(None)
def vector(name,width):
    data=cairosvg.svg2png(url=str(ASSETS/(name+'.svg')),output_width=width)
    return Image.open(BytesIO(data)).convert('RGBA')


def camera(src,zoom=1,x=.5,y=.5):
    if zoom==1 and src.size==(W,H):
        return src.convert('RGB')
    w,h=src.size
    a,b=w/zoom,h/zoom
    left,top=max(0,min(w-a,x*w-a*.5)),max(0,min(h-b,y*h-b*.5))
    return src.resize((W,H),LANCZOS,box=(left,top,min(w,left+a),min(h,top+b))).convert('RGB')


def pin(pic,sticker,x,y,width=None,opacity=1,angle=0):
    if width:
        w=round(width)
        sticker=sticker.resize((w,round(sticker.height*w/sticker.width)),LANCZOS)
    if angle:
        sticker=sticker.rotate(angle,resample=BICUBIC,expand=True)
    if opacity<1:
        sticker=sticker.copy()
        sticker.putalpha(sticker.getchannel('A').point(lambda a:a*clamp(opacity)))
    pic.paste(sticker,(round(x-sticker.width/2),round(y-sticker.height/2)),sticker)


@lru_cache(None)
def slip(title,detail):
    im=Image.new('RGBA',(828,216))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((6,10,822,215),31,INK)
    d.rounded_rectangle((7,3,820,199),29,CREAM,INK,6)
    d.rounded_rectangle((16,12,811,189),21,None,TEAL,3)
    d.text((65,62),detail,fill=TEAL,font=font('condensed',39),anchor='lm')
    d.text((62,129),title,fill=INK,font=font('changa',68),anchor='lm')
    for x in (6,819):
        d.ellipse((x-30,74,x+30,135),fill=(0,0,0,0),outline=INK,width=6)
    return im


@lru_cache(None)
def ticket(punched):
    im=Image.new('RGBA',(1012,242))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((12,20,1002,233),28,INK)
    d.rounded_rectangle((11,7,1001,217),28,CREAM,INK,7)
    d.rounded_rectangle((23,20,989,204),17,None,TEAL,3)
    for y in range(17,211,23):
        d.line((799,y,799,y+12),INK,3)
    d.text((75,79),'PLAY FREE IN YOUR BROWSER',fill=INK,font=font('condensed',65),anchor='lm')
    d.text((78,148),'ORCHARD OVERDRIVE    /    NEARBYCODER',fill=TEAL,font=font('condensed',39),anchor='lm')
    for x in (9,1002):
        d.ellipse((x-35,79,x+35,149),fill=(0,0,0,0),outline=INK,width=7)
    if not punched:
        d.ellipse((836,50,956,170),None,RED,5)
        d.ellipse((847,61,945,159),None,RED,2)
        d.text((897,109),'01',fill=RED,font=font('condensed',74),anchor='mm')
    else:
        d.ellipse((833,47,959,173),None,RED,5)
        d.ellipse((842,56,950,164),None,RED,3)
        d.ellipse((853,67,939,153),fill=(0,0,0,0),outline=INK,width=6)
    return im


@lru_cache(None)
def artwork():
    return Image.open(MEDIA/'cover.webp').convert('RGB')


def poster(folder,f,n):
    # Uncover the moving spring landscape with a train ticket punch.
    pic=camera(artwork())
    q=slide(f/11)
    logo=vector('wordmark',1380)
    t=ease((f-90)/26)
    if f>=90:
        with Image.open(folder/'spring'/f'{f-47:04}.jpg') as img:
            fields=camera(img,1.18+.14*ease((f-90)/160),.46,.563)
        if t==1:
            pic=fields
        else:
            d=ImageDraw.Draw(pic)
            radius=round(t*1100)
            ring=(511-radius,332-radius,511+radius,332+radius)
            d.ellipse(ring,outline=SEED,width=15)
            if radius>12:
                mask=Image.new('L',pic.size,0)
                ImageDraw.Draw(mask).ellipse((ring[0]+12,ring[1]+12,ring[2]-12,ring[3]-12),255)
                pic.paste(fields,(0,0),mask)
    pin(pic,logo,338-(1-q)*532,161-29*t,640+14*sin(q*pi)-95*t,q)
    if f>=85:
        pop=slide((f-85)/10)
        punched=f>=210
        press=max(0,1-abs(f-210)/4)
        pin(pic,ticket(punched),321+(1-pop)*18+602*t,345+92*(1-pop)+press*5-206*t,
            493+46*(1-pop)-14*press,pop,3.4)
        if 210<=f<=221:
            d=ImageDraw.Draw(pic)
            radius=(f-210)*3
            for i in range(8):
                a=i*pi/4
                c,s=sin(a+pi/2),sin(a)
                r=27+radius
                d.line((1113+c*r,126+s*r,1113+c*(r+15-radius*.45),126+s*(r+15-radius*.45)),CREAM,4)
    if f>=n-11:
        pic=Image.blend(pic,Image.new('RGB',(W,H),INK),ease((f-n+11)/10))
    return pic


def label(pic,frame,start,end,title,detail,x,y):
    if frame<start or frame>=end:return
    p=slide((frame-start)/9)
    fade=clamp((end-frame)/6)
    pin(pic,slip(title,detail),x+(1-p)*117,y-25*(1-p),388+24*(1-p),fade*p,2.8)


def shot(folder,tag,index,f,n):
    source=folder/tag/f'{index:04}.jpg'
    q=f/(n-1)
    if tag=='poster':
        return poster(folder,f,n)
    with Image.open(source) as src:
        if tag=='leave':
            t=ease((q-.05)/.69)
            pic=camera(src,mix(1.94,1.03,t),mix(.34,.49,t),mix(.602,.5,t))
            if f<6:
                pic=Image.blend(Image.new('RGB',(W,H),INK),pic,.34+.66*ease(f/6))
        elif tag=='pears':
            t=ease((q-.12)/.64)
            pic=camera(src,1.28+.71*t,.394-.163*t,.52+.06*t)
            label(pic,f,12,n-5,'Pear condenser','CAR 02    /    NEEDLE WELLS',995,124)
        elif tag=='shed':
            pic=camera(src,1.29+.084*ease(q),.5,.402-.035*ease(q))
        elif tag=='scoop':
            pic=camera(src,1.1+ease(q)*.24,.46-.093*q,.482)
        elif tag=='crown':
            pic=camera(src,1.04+.15*ease(q),.57,.46)
        elif tag=='return':
            pic=camera(src,1.36-.29*ease(q),.463,.511)
            label(pic,f,3,n-2,'Return service','WAYBILL  05    /    SUNSPOKE',972,119)
        elif tag=='blow':
            pic=camera(src,1.31-.20*ease(q),.48,.49)
        elif tag=='root':
            pic=camera(src,1.14+.30*ease(q),.604,.514)
        else:
            pic=camera(src)
    return pic


def still(folder,i):
    for a,b in zip(CUTS,CUTS[1:]):
        beat,tag,start=a
        fr=beat*12
        end=b[0]*12
        if fr<=i<end:
            return shot(folder,tag,start+i-fr,i-fr,end-fr)
    raise ValueError(i)


def proof(folder):
    # One row per shot, with enough frames to check the cut and the landing.
    for k in range(0,len(CUTS)-1,4):
        board=Image.new('RGB',(1600,808),INK)
        d=ImageDraw.Draw(board)
        for row,((a,name,start),(b,_,_)) in enumerate(zip(CUTS[k:k+4],CUTS[k+1:k+5])):
            for j in range(5):
                i=a*12+round(((b-a)*12-1)*j/4)
                try:
                    pic=still(folder,i)
                except FileNotFoundError:
                    continue
                x,y=j*320,row*202
                board.paste(pic.resize((320,180),LANCZOS),(x,y))
                d.text((x+7,y+183),f'{i/FPS:5.2f}  {name}',fill=CREAM,font=font('condensed',15))
        board.save(TEMP/f'cut-{k//4}.jpg',quality=93)


def export(folder,dest,crf):
    sound=ROOT/'.scratch/audio/reel.wav'
    ff=['ffmpeg','-loglevel','warning','-nostdin','-y',
        '-f','rawvideo','-r',str(FPS),'-pix_fmt','rgb24','-s',f'{W}x{H}','-i','-',
        '-i',str(sound),'-map','0:v:0','-map','1:a:0','-map_metadata','-1',
        '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v','libx264','-profile:v','high','-level:v','3.1','-threads','4',
        '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
        '-g','60','-crf',str(crf),'-preset','slow','-maxrate','5800k','-bufsize','9M',
        '-c:a','aac','-b:a','176k','-ac','2','-ar','48000','-movflags','+faststart',
        '-metadata','title=Orchard Overdrive | Gameplay trailer',
        '-metadata','artist=nearbycoder',str(dest)]
    with subprocess.Popen(ff,stdin=subprocess.PIPE) as enc:
        for frame in range(FPS*50):
            if frame%120==0:print('Frame',frame,flush=True)
            enc.stdin.write(still(folder,frame).tobytes())
        enc.stdin.close()
        if enc.wait():
            raise RuntimeError('Encoding failed')
    print(dest.name,round(dest.stat().st_size/1e6,2),'MB')


if __name__=='__main__':
    options=argparse.ArgumentParser()
    options.add_argument('footage',type=Path)
    options.add_argument('--proof',action='store_true')
    options.add_argument('--dest',type=Path,default=MEDIA/'trailer-720.mp4')
    options.add_argument('--crf',type=int,default=21)
    args=options.parse_args()
    if args.proof:proof(args.footage)
    else:export(args.footage,args.dest,args.crf)
