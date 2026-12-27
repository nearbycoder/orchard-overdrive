"""Paint the five stations, flowering orchards and extra engine liveries."""
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw

import paint as p
from paint import R, colour, mix, leaf, brush, rough, save

INK = '#58364a'
WOOD = '#854640'
GOLD = '#f1b964'
LIGHT = '#ffe9b5'
DARK = '#393850'
BLUE = '#426675'
TEAL = '#297069'
BRICK = '#b64c3b'
W, H = 1496, 442
BASE = 399


class Brush:
    def __init__(self, image):
        self.image = image
        self.d = ImageDraw.Draw(image)

    def box(self, x, y, w, h, col, edge=None, width=2):
        self.d.rectangle((x, y, x+w, y+h), colour(col), outline=colour(edge) if edge else None, width=width)

    def poly(self, pts, col, edge=None, width=2):
        self.d.polygon(pts, colour(col), outline=colour(edge) if edge else None, width=width)

    def line(self, pts, col, width=2):
        self.d.line(pts, colour(col), width, joint='curve')

    def oval(self, x, y, a, b, col, edge=None, width=2):
        self.d.ellipse((x-a, y-b, x+a, y+b), colour(col), outline=colour(edge) if edge else None, width=width)

    def bunting(self, x, y, end, drop):
        w = end-x
        def pt(t):
            return x+w*t, y+sin(t*pi)*drop
        self.line([pt(k/40) for k in range(41)], INK, 3)
        colours = [TEAL, BRICK, GOLD, LIGHT, BLUE]
        n = max(6, round(w/18))
        for i in range(n):
            a,b = pt(i/n),pt((i+.7)/n)
            self.poly([a,b,(a[0]+4,a[1]+15)], colours[i%5])

    def facade(self, x, base, w, h, col, roof, balcony=False):
        y = base-h
        self.box(x, y, w, h, col, INK)
        self.box(x+int(w*.73), y+2, int(w*.27), h-3, mix(col, INK, .39))
        self.box(x+2, base-11, w-3, 10, mix(col, WOOD, .52))
        self.box(x, y, w, 9, mix(INK, col, .38))
        self.line([(x+3,y+7),(x+3,base-12)],LIGHT,3)
        for index in range(20):
            xx,yy=R.uniform(x+4,x+w-9),R.uniform(y+2,base-5)
            tint = mix(col, INK if xx>x+w*.73 or index%2 else LIGHT, .36)
            brush(self.d,xx,yy,R.uniform(2,7),R.uniform(.8,2.4),tint,.1,6)
        n=max(2,w//30)
        m=max(1,h//49)
        for i in range(n):
            dx=x+int(w*((i+.5)/n))-7
            for j in range(m):
                door=j==m-1 and i==n//2
                dy=y+15+round((h-46)*j/max(m-1,1))
                if door:
                    self.box(dx-3,base-34,19,34,DARK,WOOD)
                    self.box(dx,base-31,13,9,BLUE)
                    self.box(dx-3,base-36,23,4,LIGHT)
                    continue
                if i==n-1 and w>85:
                    self.box(dx,dy,12,18,INK)
                    self.box(dx+2,dy+6,9,10,mix(WOOD,BLUE,.5))
                    continue
                self.box(dx-2,dy-3,17,26,mix(col,WOOD,.54))
                self.box(dx,dy,13,19,DARK)
                self.box(dx+1,dy+3,11,11,BLUE if R.random()<.85 else GOLD)
                self.box(dx+5,dy,2,19,mix(col,WOOD,.15))
                self.box(dx-3,dy-2,19,3,LIGHT)
                self.box(dx-3,dy+19,19,3,LIGHT)
        if balcony:
            self.box(x+1,base-49,w-2,6,WOOD)
            self.box(x+1,base-50,w-2,2,LIGHT)
            for i in range(6):
                dx=x+3+(w-8)*i/5
                self.line([(dx,base-45),(dx,base)],INK,3)
                self.line([(dx,base-33),(dx+9,base-45)],WOOD,3)
            for i in range(12):
                dx=x-6+i*(w+9)/12
                ww=(w+9)/12+1
                self.poly([(dx+6,base-52),(dx+ww+6,base-52),(dx+ww,base-39),(dx,base-39)],
                          LIGHT if i%2 else roof)
        if R.random()<.2:
            self.box(x-6,y-10,w+12,13,roof,INK)
            self.box(x-6,y-11,w+12,3,LIGHT)
        else:
            self.poly([(x-8,y+3),(x+17,y-19),(x+w-30,y-19),(x+w+6,y+3)],roof,INK)
            self.poly([(x+w-30,y-18),(x+w+3,y+2),(x+w*.72,y+2)],mix(roof, INK, .5))
            for q in range(0,w-20,9):
                self.line([(x+q+15,y-17),(x+q+1,y+1)],mix(roof,LIGHT,.32),2)
            self.line([(x+15,y-18),(x+w-29,y-18)],GOLD,3)
            self.line([(x-8,y+3),(x+w+6,y+3)],INK,4)
        if R.random()<.3:
            self.box(x+28,y-42,13,28,WOOD,INK)
            self.box(x+25,y-44,19,7,GOLD,WOOD)

    def flag(self,x,y):
        self.line([(x,y),(x,y-55)],INK,4)
        self.poly([(x-2,y-52),(x-27,y-47),(x-48,y-50),(x-36,y-38),(x-49,y-30),(x-21,y-29),(x-2,y-34)],BRICK,INK)
        self.line([(x-2,y-44),(x-27,y-40),(x-38,y-42)],LIGHT,3)
        self.oval(x,y-56,4,4,GOLD)

    def tank(self,x,y):
        for side in (-1,1):
            self.line([(x+side*58,BASE),(x+side*40,y+110),(x-side*40,y+110)],INK,12)
            for i in range(3):
                drop=(BASE-y-100)//3
                a,b=y+105+i*drop,y+105+(i+1)*drop
                d=40+i*5
                self.line([(x+side*d,a),(x-side*(d+5),b)],WOOD,6)
                self.line([(x-d,a),(x+d,a)],INK,5)
        self.box(x-66,y,132,111,BRICK,INK,5)
        for j in range(17):
            c=mix('ffb154','8a3033',.18+j/28)
            self.box(x-61+j*7,y,5,108,c)
        self.box(x-62,y+40,125,32,LIGHT)
        self.oval(x-12,y+56,12,12,TEAL)
        self.oval(x-13,y+57,7,7,'ff8e36')
        for v in [0,15,95,108]:
            self.line([(x-68,y+v),(x+67,y+v+1)],INK,5)
            self.line([(x-68,y+v+3),(x+65,y+v+4)],GOLD)
        self.poly([(x-76,y),(x-6,y-51),(x+76,y)],TEAL,INK,4)
        for j in range(-72,72,15):
            self.line([(x-5,y-49),(x+j,y-3)],'658680',2)
        self.flag(x-5,y-51)
        self.line([(x+41,BASE-5),(x+41,y+7),(x+61,y+7),(x+61,BASE-5)],WOOD,4)
        for dy in range(y+12,BASE-8,14):
            self.line([(x+41,dy),(x+61,dy)],GOLD,3)

    def monument(self,x,y,kind):
        bell=kind==2
        walls=('ffe2ab','ffe9be','f7cd8c','f4b376')
        wall=walls[kind]
        self.box(x-67,y+104,134,BASE-y-104,wall,INK,4)
        self.box(x+43,y+104,22,BASE-y-104,mix(wall,BRICK,.68))
        self.box(x-75,y+101,150,18,'d97944',WOOD,4)
        self.box(x-71,y+100,143,6,LIGHT)
        if bell:
            self.poly([(x-57,y+104),(x-57,y-8),(x+57,y-8),(x+57,y+104),(x+38,y+104),
                       (x+38,y+44),(x+33,y+26),(x+20,y+18),(x-17,y+18),(x-36,y+30),(x-39,y+104)],wall,INK,3)
            self.oval(x,y+80,8,11,INK)
            self.line([(x,y+8),(x,y+41)],INK,5)
            self.oval(x,y+59,20,28,GOLD,INK,3)
            self.poly([(x-20,y+57),(x-23,y+72),(x-31,y+78),(x+31,y+78),(x+24,y+68),(x+19,y+49)],
                      GOLD,INK,3)
            self.line([(x-12,y+43),(x-16,y+68)],LIGHT,5)
            self.line([(x-26,y+70),(x+26,y+70)],WOOD,3)
        else:
            self.box(x-61,y,122,105,wall,WOOD,4)
            self.oval(x,y+51,43,43,BLUE,INK,5)
            self.oval(x,y+51,36,36,LIGHT,INK,3)
            if kind==3:
                for j in range(18):
                    a=j*pi/9
                    self.poly([(x+cos(a)*33,y+51+sin(a)*33),(x+cos(a-.14)*9,y+51+sin(a-.14)*9),
                               (x+cos(a+.14)*9,y+51+sin(a+.14)*9)],BRICK)
                self.oval(x,y+51,14,14,'ffac49',WOOD)
            else:
                for j in range(12):
                    a=j*pi/6
                    self.oval(x+cos(a)*28,y+51+sin(a)*28,2,2,INK)
                self.line([(x-15,y+44),(x,y+51),(x+11,y+27)],INK,5)
        for dx in [-41,-4,33]:
            self.box(x+dx-8,y+145,15,39,INK)
            self.box(x+dx-7,y+149,11,21,BLUE)
            self.box(x+dx-12,y+187,24,5,WOOD)
        self.poly([(x-79,y+3),(x-44,y-25),(x-12,y-32),(x,y-60),(x+15,y-33),(x+49,y-23),(x+79,y+3)],
                  TEAL if kind!=3 else BRICK,INK,4)
        self.line([(x-74,y),(x-25,y-14),(x+10,y-17)],mix(TEAL,LIGHT,.52),4)
        self.line([(x-79,y+4),(x+79,y+4)],GOLD,4)
        self.oval(x,y-57,7,7,GOLD,INK)
        self.line([(x,y-57),(x,y-81)],INK,3)

    def dome(self,x,y):
        self.d.chord((x-213,y-171,x+213,y+171),180,360,fill='#5b9388',outline=INK,width=5)
        self.d.chord((x-190,y-169,x+190,y+169),180,360,fill='#91c7a7',outline=TEAL,width=5)
        self.oval(x-58,y-99,66,33,'e4edcb')
        for r in [42,110,165,205]:
            self.d.arc((x-r,y-168,x+r,y+168),180,360,fill=INK,width=6)
            self.d.arc((x-r+2,y-168,x+r+2,y+168),180,360,fill=GOLD,width=3)
        for j in [0,48,96,138]:
            w=round(214*(1-(j/170)**2)**.5)
            self.line([(x-w,y-j),(x+w,y-j)],TEAL,8)
            self.line([(x-w,y-j-2),(x+w,y-j-2)],LIGHT,3)
        self.box(x-43,y-197,86,33,TEAL,INK,4)
        for dx in range(-36,40,15):
            self.box(x+dx,y-193,8,25,LIGHT)
        self.poly([(x-53,y-198),(x,y-232),(x+53,y-198)],BRICK,INK,3)
        self.flag(x,y-230)
        self.facade(x-206,BASE,413,BASE-y,'ffdf97',TEAL,True)

def station(kind):
    im=Image.new('RGBA',(W,H))
    b=Brush(im)
    palette=[
      ['f0c181','f8e2a5','dc8f5b','f6bb70','ffd798'],
      ['db9565','efcb90','f3b267','f7dbaa','d7704c'],
      ['ede0ae','f0be83','e08b57','c87352','ffd199'],
      ['e49d62','ffd48b','eeac5f','faf2c7','da7259'],
      ['ecb26e','ffd99d','c7b777','f6b86e','e4d5a3']][kind]
    x=[625,500,830,535,750][kind]
    for i in range(94):
        brush(b.d,R.uniform(100,W-100),BASE+R.uniform(0,21),R.uniform(17,91),R.uniform(1,6),
              R.choice(['a37980','dea979','a66858','f8da96','a67464']),0,10)
    for j in range(3):
        for i in range(12):
            a=106+i*107+R.randint(-24,24)
            if j==2 and abs(a-x)<220 and kind!=4:
                continue
            h=R.randint(96,159)-j*28
            if (kind+i+j)%4==1:
                h+=41
            b.facade(a,BASE-17+j*8,R.randint(88,162),h,R.choice(palette),
                     R.choice([TEAL,'9c463e','bd5737',WOOD,BLUE]),j==2 and i%3!=0)
    if kind==1:
        b.tank(x,118)
    elif kind==4:
        b.dome(x,292)
    else:
        b.monument(x,[120,132,102,135,120][kind],kind)
    if kind!=4:
        b.facade(x-162,BASE,319,107,palette[0],BRICK if kind%2 else TEAL,True)
        b.box(x-52,BASE-74,111,74,palette[2],INK,4)
        b.poly([(x-66,BASE-73),(x+3,BASE-115),(x+74,BASE-74)],palette[0],INK,4)
        b.line([(x-68,BASE-73),(x+3,BASE-115),(x+74,BASE-73)],BRICK,8)
        b.oval(x+1,BASE-88,11,11,BLUE,LIGHT,3)
        for k in [-1,1]:
            b.box(x+k*18-14,BASE-56,28,56,BLUE,INK,4)
            b.box(x+k*18-11,BASE-52,22,17,'96aeaa',DARK,3)
            b.box(x+k*18-11,BASE-29,22,23,TEAL,DARK,3)
    sign=x+(-226 if kind==2 else 266)
    b.line([(sign,BASE),(sign,214)],INK,5)
    b.flag(sign,215)
    b.bunting(min(sign,x),221,max(x,sign),44)
    for xx in [148,1329]:
        b.line([(xx,BASE),(xx,235)],WOOD,8)
        b.line([(xx-22,255),(xx+22,255)],INK,6)
        b.line([(xx-7,235),(xx+7,235)],LIGHT,6)
        b.bunting(xx-111,262,xx,20)
    for x in [48,350,1040,1369]:
        for i in range(5):
            xx=x+i*19
            b.box(xx,363-R.randint(0,12),8,45,WOOD)
            b.box(xx,364,3,40,LIGHT)
        for yy in [372,395]:
            b.line([(x-8,yy),(x+90,yy+2)],WOOD,8)
            b.line([(x-8,yy-2),(x+90,yy)],GOLD,3)
    for j in range(120):
        brush(b.d,R.uniform(80,W-80),BASE+R.uniform(-1,18),R.uniform(2,18),R.uniform(.7,3.5),
              R.choice(['cf8865','b16646','f8dfab','fff6cd','786471']),0)
    # Thin shifts of the pigment break up the hard ruler lines.
    a=np.array(im)
    for j in range(H):
        a[j]=np.roll(a[j],round(sin(j*.043)*1.7+R.uniform(-.6,.6)),axis=0)
    for i in range(W):
        a[:,i]=np.roll(a[:,i],round(cos(i*.062)*1.65+R.uniform(-.6,.6)),axis=0)
    return rough(Image.fromarray(a),13,.59)


def blossom(kind):
    w,h=500,458
    im=Image.new('RGBA',(w,h))
    b=Brush(im)
    greens=['174338','1b5a3b','327243','579244','7eae45','acbf48','d8de6a']
    pinks=['b5323e','e85651','f07c66','fcab84','ffd59f','fff4c5']
    purple=['63384c','9d4560','db6280','ec8a88','ffcda3','fff3c7']
    colours=[pinks,purple,['90994b','ef8e28','f59c29','ffbc39','ffcf67','fff0a5'],
             ['ba7a4a','cfa37a','ebbb7a','f5dd9d','fff3d5','fffced']][kind]
    cx=w//2
    b.poly([(cx-18,456),(cx-19,410),(cx-8,331),(cx-45,229),
            (cx+12,250),(cx+12,354),(cx+23,431),(cx+42,456)],'683b29',INK,4)
    b.line([(cx-13,453),(cx-13,407),(cx-1,359),(cx-6,301)],'cc8054',9)
    for i in range(16):
        d=(-1 if i%2 else 1)
        xx=cx+R.uniform(51,191)*d
        yy=R.uniform(110,281)
        pts=[(cx,371-R.randint(1,81)),(cx+d*R.uniform(44,96),yy+47),(xx,yy)]
        b.line(pts,'553337',13-i//2)
        b.line([(x-2,y-4) for x,y in pts],'a96036',4)
    for i in range(53):
        t=i*2.4; rr=(i/55)**.5
        x=cx+cos(t)*164*rr
        y=178+sin(t)*105*rr
        r=R.uniform(34,65)
        brush(b.d,x,y,r*1.1,r,greens[R.randint(0,2)],.04)
    for i in range(2450):
        a=R.random()*pi*2
        r=R.random()**.55*(1+.055*sin(a*9)+.04*sin(a*7))
        u,v=r*cos(a),r*sin(a)
        x=cx+u*208
        y=176+v*146
        bright=2.6-u*1.62-v*2+R.uniform(-2.4,2)
        shade=max(0,min(6,round(bright)))
        length=R.uniform(10,27)
        leaf(b.d,x,y,length,length*R.uniform(.35,.78),R.uniform(-1.5,1.55),greens[shade])
    for j in range(73 if kind!=2 else 49):
        a=R.random()*pi*2
        r=R.random()**.63
        x=cx+cos(a)*r*(202 if kind!=2 else 161)
        y=174+sin(a)*r*(123 if kind!=2 else 104)
        for k in range(11 if kind!=2 else 1):
            xx,yy=x+R.gauss(0,12),y+R.gauss(0,11)
            shade=max(0,min(5,round(R.gauss(3.5+(x-220)*-.006+(y-170)*-.01,1.5))))
            radius=R.uniform(2.4,6.2)
            if kind==2:
                b.oval(xx,yy,10,10,'f48326',WOOD,2)
                b.oval(xx-2,yy-3,6,5,'ffb414')
                b.oval(xx-5,yy-5,3,2,'fff9bb')
            elif k%3:
                brush(b.d,xx,yy,radius*1.7,radius,colours[shade],R.uniform(-.5,.5),6)
            else:
                for q in range(5):
                    a=q*pi*.4
                    b.oval(xx+cos(a)*radius,yy+sin(a)*radius,radius*.88,radius*.79,colours[shade])
                b.oval(xx,yy,radius*.56,radius*.56,'eca942')
    return rough(im,10,.65)

def liveries():
    source=(p.ROOT/'art/locomotive.svg').read_text()
    red=['fff0ad','ff8660','ff5035','df392b','9f2527','69222c','ffba76','ff5f3e','de3927','841e26',
         'ff8761','ee402c','ca2b29','90252e','ff8359','a82227','9a2329','a5252c','ff6740','ff9d6d','ff8362']
    palette={
        'sunbird':['ffffc8','ffda51','ffb828','ff9722','c85b16','7e3c29','ffee98','ffd132','eb8422','7f3220',
                   'fff984','feba2b','e8841e','ce4d24','ffde48','d16a19','ae4f24','9a3727','ffab20','fff29c','ffb634'],
        'bluebell':['ccefe7','70e6d9','31c3be','147e98','12436a','202b5b','9ae9dd','4fcbca','0d7297','273762',
                    '9ce0eb','259fba','1a6b84','003b60','6ad8cf','136e80','184168','0f4256','50c8c2','8adaf4','65d7cf'],
    }
    for name,values in palette.items():
        drawing=source
        for prev,new in zip(red,values):
            drawing=drawing.replace('#'+prev,'#'+new)
        if name=='sunbird':
            drawing=drawing.replace('#ffdd9a','#fdf2b0').replace('#f1aa65','#ffd465')
        im=p.svg(drawing,1050,570)
        save(rough(im,12,.42),name,93)


if __name__=='__main__':
    R.seed(8051)
    p.N=np.random.default_rng(701)
    stations=Image.new('RGBA',(W,H*5))
    for index in range(5):
        stations.paste(station(index),(0,index*H))
    save(stations.resize((1156,1710),Image.Resampling.LANCZOS),'stops',85)
    trees=Image.new('RGBA',(1000,916))
    for index in range(4):
        trees.paste(blossom(index),(500*(index%2),458*(index//2)))
    save(trees,'garden',89)
    liveries()
