"""Build the 50 second stereo trailer master from the original Sound stems.

The raw material lives outside version control alongside the WAV sound bank.
Requires the same Python audio packages as mix.py.
"""
from mix import METER, RATE, SOURCE, OUT, take, soften
import json
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, gaussian_filter1d

SAMPLES=50*RATE
T=np.arange(SAMPLES)/RATE
TRACKS={key:np.zeros((SAMPLES,2),np.float32) for key in ['voice','music','track','foley']}
SCORE=take('trailer')
WORDS=take('narrator',mono=True)
SHEET=json.loads((OUT/'clips.json').read_text())
BANK=take('foley-master',mono=True)
SPEECH=[(.58,4.4),(5.72,8.4),(10.08,13.16),(14.76,15.8),(16.42,17.82),
        (19.26,23.3),(25.04,29.54),(31.02,34.62),(36.04,39.16),(41.04,43.62),(44.98,48.22)]


def linear(db):
    return 10**(db/20)


def env(*points):
    x,y=zip(*points)
    return np.interp(T,x,y)


def place(stem,src,at,db=0,pan=0):
    start=round(RATE*at)
    n=min(SAMPLES-start,len(src))
    pair=src[:n] if src.ndim==2 else src[:n,None]
    TRACKS[stem][start:start+n]+=pair*linear(db)*np.sqrt([1-pan,1+pan])


def effect(key,at,db,pan=0,rate=100):
    offset,duration=SHEET[key]
    sample=BANK[round(offset*RATE):round((offset+duration)*RATE)]
    if rate!=100:
        sample=resample_poly(sample,100,rate)
    place('foley',sample,at,db-3,pan)


def dialogue():
    voice=sosfilt(butter(2,72,'highpass',fs=RATE,output='sos'),WORDS)
    # Bring out the consonants of the station announcer.
    voice+=.21*sosfilt(butter(2,[1500,7200],'bandpass',fs=RATE,output='sos'),voice)
    for a,b in SPEECH:
        a-=.17
        clip=soften(voice[round(a*RATE):round((b+.18)*RATE)],.024,.08)
        gain=-18.2-METER.integrated_loudness(clip)
        place('voice',clip,a,gain)
    # Protect the soft ending of the title against the final downbeat.
    bus_gain=env((0,0),(42.6,0),(42.96,2.7),(43.55,3.7),(43.96,0))
    TRACKS['voice']*=linear(bus_gain)[:,None]
    # Light levelling. The first transient of each consonant remains intact.
    bus=TRACKS['voice']
    peak=maximum_filter1d(np.abs(bus[:,0]),4200)
    reduction=np.minimum(1,(.34/np.maximum(.34,peak))**.55)
    bus*=gaussian_filter1d(reduction[::48],10).repeat(48)[:,None]


def bed():
    # Allow the bar accents to surface in the pauses between lines.
    duck=np.zeros(len(T))
    for a,b in SPEECH:
        p=env((a-.25,0),(a-.04,1),(b-.10,1),(b+.22,0))
        duck=np.maximum(p,duck)
    scene=env((0,2.5),(4.4,1.4),(4.78,-2.7),(20.6,-3.3),(21.2,.4),
              (27.0,.4),(27.2,-3.2),(28.7,-3.2),(29,-5),(43.6,-5),(45,.5))
    place('music',soften(SCORE[:round(46.58*RATE)],.01,.23),0)
    space=env((0,0),(14.12,0),(14.50,2),(16.12,2),(16.36,3),(17.86,3),(18.33,0),
              (40.55,0),(41,5),(42.68,5),(43.20,8),(43.51,8),(43.92,0))
    band=butter(2,[850,5800],'bandpass',fs=RATE,output='sos')
    from scipy.signal import sosfiltfilt
    TRACKS['music']-=.31*sosfiltfilt(band,TRACKS['music'],axis=0)*duck[:,None]
    TRACKS['music']*=linear(scene-duck*6.3-space)[:,None]
    rails=np.tile(take('rails-master'),(5,1))[:SAMPLES]
    breeze=np.tile(take('wind-master'),(5,1))[:SAMPLES]
    rail_level=env((0,-3),(3.7,-4),(4.9,-9),(8.9,-9),(9.5,-6),(13.6,-8),(16.5,-7),
        (18.6,-5),(23.4,-7),(24,-29),(26.6,-31),(27.3,-9),(30,-7),
        (34,-7),(39,-6),(40.5,-12),(41.6,-55),(44.45,-55),(45.13,-10),(48.32,-11),(49.85,-55))
    storm=env((0,-11),(7.9,-14),(10,-4),(13,-4),(14.7,-16),(23,-16),
        (24,-38),(27,-32),(30,-14),(33,-7),(36,-4),(38.8,-4),(40.6,-22),(41.6,-66))
    place('track',soften(rails,.06,.55)*linear(rail_level-duck*3.2)[:,None],0)
    place('track',soften(breeze,.08,.6)*linear(storm-duck*2.6)[:,None],0)


def sound_cuts():
    effect('whistle',.02,-8,.25)
    effect('pop',1.54,-9,.26)
    effect('hose',1.59,-10,-.2,131)
    effect('pick',2.7,-10,-.25,112)
    effect('pop',4.19,-5,.19)
    effect('stamp',5.17,1.4,.3)
    effect('pop',5.61,-10,.26)
    effect('hose',5.7,-9,-.2,124)
    effect('pick',6.08,-10,-.35)
    effect('bell',8.51,-3,-.24,97)
    effect('lift',12.83,-4,.04)
    effect('switch',14.96,-3,.26)
    effect('brake',17.04,-9,-.1)
    effect('bell',18.33,-2,.07,112)
    effect('pop',19.83,-5,.32)
    effect('hose',19.85,-6,-.18,118)
    effect('pick',21.02,-4,-.27,119)
    effect('slosh',21.45,-9,-.34)
    effect('pop',22.67,-6,.34)
    effect('stamp',23.94,2,-.09)
    effect('switch',24.38,-4,.23)
    effect('switch',25.50,-5,.15,89)
    effect('bell',26.61,-4,-.13)
    effect('pop',28.32,-9,.30)
    effect('whistle',29.32,-8,.06,94)
    effect('pop',32.75,-8,.33)
    effect('lift',33.74,-6,.12)
    effect('whistle',34.52,-4,.36,114)
    effect('lift',36.69,-5,.15,108)
    effect('slosh',39.21,-2,.30,121)
    effect('bloom',39.41,-8,-.2,118)
    effect('stamp',41.16,2,-.32)
    effect('bell',43.67,-1,.21)
    effect('stamp',44.22,1,-.14)
    effect('stamp',48.12,1.5,-.32,90)
    effect('bell',48.32,-2,-.17,87)


def mixdown():
    dialogue()
    bed()
    sound_cuts()
    for name,v in TRACKS.items():
        print(name,round(METER.integrated_loudness(v),1),'LUFS')
    mix=sum(TRACKS.values())
    mix*=linear(-15.8-METER.integrated_loudness(mix))
    peak=maximum_filter1d(np.max(np.abs(mix),axis=1),4200)
    gain=np.minimum(1,.79/np.maximum(.79,peak))
    mix*=gaussian_filter1d(gain[::48],6).repeat(48)[:,None]
    mix=soften(mix,.028,.34)
    sf.write(SOURCE/'reel.wav',mix,RATE,subtype='PCM_24')
    print('master',round(METER.integrated_loudness(mix),2),'LUFS',
          round(20*np.log10(np.max(np.abs(resample_poly(mix,4,1,axis=0)))),2),'dBTP')


if __name__=='__main__':
    mixdown()
