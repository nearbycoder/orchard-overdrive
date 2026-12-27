"""Edit original OpenAI Sound recordings into the self-hosted sound bank.

The raw WAVs and their private continuation files stay outside the repository.
The public MP3s are already built and do not require Sound at runtime.
"""
from pathlib import Path
import json, re, subprocess
import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import butter, sosfilt

ROOT=Path(__file__).resolve().parent.parent
SOURCE=ROOT/'.scratch/audio'
MEDIA=ROOT/'docs/media'
OUT=ROOT/'docs/assets/audio'
SPEC=json.loads((ROOT/'art/sound.json').read_text())
RATE=48000
METER=pyln.Meter(RATE,block_size=.2)
OUT.mkdir(exist_ok=True,parents=True)
sheet={}


def take(name,start=0,end=None,mono=False):
    a,rate=sf.read(SOURCE/(name+'.wav'),always_2d=True,dtype='float32')
    assert rate==RATE and np.isfinite(a).all()
    b=a[round(start*rate):round(end*rate) if end else None]
    return b.mean(axis=1) if mono else b


def soften(x,fade_in=.008,fade_out=.035):
    a=x.copy()
    for side,t in [(a,fade_in),(a[::-1],fade_out)]:
        n=min(round(RATE*t),len(a))
        ramp=np.sin(np.linspace(0,np.pi/2,n))**2
        side[:n]*=ramp.reshape((n,)+(1,)*(a.ndim-1))
    return a


def level(a,lu,ceiling=-2):
    power=METER.integrated_loudness(a)
    peak=20*np.log10(np.max(np.abs(a)))
    if not np.isfinite(power): raise ValueError('Empty take')
    gain=min(ceiling-peak,lu-power)
    return a*10**(gain/20)


def mp3(name,a,rate=48000,kbps=128,path=OUT):
    wav=SOURCE/(name+'-master.wav')
    sf.write(wav,a,RATE,subtype='PCM_24')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),
        '-map_metadata','-1','-ar',str(rate),'-codec:a','libmp3lame',
        '-b:a',f'{kbps}k','-write_xing','1',str(path/(name+'.mp3'))],check=True)
    print(name,round(len(a)/RATE,3),'s',round(METER.integrated_loudness(a),1),'LUFS')


def music():
    # Align the two ends by a whole number of bars. The exported sample zero
    # is the next sample after the crossfade, not a second fade to silence.
    for name,overlap,end,lu in [('sunrun',5,None,-18),('homebound',3,None,-18),
                              ('yard',2.4,None,-21),('rails',1.7,14,-22),('wind',2,12,-24)]:
        x=take(name,end=end)
        count=round(overlap*RATE)
        t=np.linspace(0,np.pi/2,count)[:,None]
        joined=x[-count:]*np.cos(t)+x[:count]*np.sin(t)
        loop=np.vstack([x[count:-count],joined])
        mp3(name,level(loop,lu),kbps=128 if end is None else 96)


def voices():
    pieces=[]
    offset=0
    labels={'nell':['fruit','cloud','pear','flywheel','lean','tags','turn','first','salt','lap','fix','dust','always'],
            'bram':['passengers','blue','squeeze','shave','apricots','towns','storm','roots','yard','pie','smooth','wind']}
    for who,ids in labels.items():
        for tag,line in zip(ids,SPEC[who]['transcript'],strict=True):
            a=take(who,line['start']-.14,line['end']+.18,True)
            a=sosfilt(butter(2,65,'highpass',fs=RATE,output='sos'),a)
            a=level(soften(a),-16,-1.8)
            # Keep a few milliseconds of quiet ambience on both sides.
            sheet[tag]=[round(offset/RATE,4),round(len(a)/RATE,4),who.title(),
                        re.sub(r'^\[.*?\]\s*','',line['text'])]
            if tag=='fruit':
                mp3('nell',a,44100,112,MEDIA)
            pieces.extend([a,np.zeros(round(RATE*.15))])
            offset+=len(a)+len(pieces[-1])
    mp3('crew',np.concatenate(pieces),32000,80)


def foley():
    pieces=[]
    offset=0
    cuts=[
        ('whistle','workshop',0,2.21,-19),
        ('switch','workshop',3.16,4.56,-19),
        ('brake','workshop',4.96,5.99,-20),
        ('pop','workshop',7.94,9.11,-19),
        ('hose','workshop',10.13,11.58,-21),
        ('pick','fruit',.04,.87,-21),
        ('bell','bell',0,.83,-20),
        ('stamp','paper',.28,.91,-22),
        ('impact','saltsmack',0,1.63,-17),
        ('lift','lift',.02,1.49,-19),
        ('slosh','water',0,2.95,-21),
        ('bloom','bloom',0,3.57,-19),
    ]
    for tag,name,start,end,lu in cuts:
        a=level(soften(take(name,start,end,True)),lu)
        if tag in ['whistle','stamp','bell']:
            mp3(tag,a,44100,100)
        sheet[tag]=[round(offset/RATE,4),round(len(a)/RATE,4)]
        pieces.extend([a,np.zeros(round(RATE*.16))])
        offset+=len(a)+len(pieces[-1])
    mp3('foley',np.concatenate(pieces),44100,112)


if __name__=='__main__':
    voices()
    foley()
    music()
    (OUT/'clips.json').write_text(json.dumps(sheet,indent=1)+'\n')
