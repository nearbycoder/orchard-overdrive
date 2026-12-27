"""Check shipped media, cue bounds and the two-track fast-start release."""
import json
from pathlib import Path
import re
import subprocess

ROOT=Path(__file__).resolve().parents[1]
DOCS=ROOT/'docs'
MEDIA=DOCS/'media'
AUDIO=DOCS/'assets/audio'


def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
                     '-show_format','-show_streams',str(path)]))


def decode(path):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2','-i',str(path),
                   '-f','null','-'],check=True)


def atoms(path):
    out=[]
    with path.open('rb') as f:
        while head:=f.read(8):
            size=int.from_bytes(head[:4],'big')
            assert size>=8
            out.append(head[4:])
            f.seek(size-8,1)
        assert f.tell()==path.stat().st_size
    return out


def seconds(code):
    h,m,s=code.split(':')
    return int(h)*3600+int(m)*60+float(s)


def main():
    path=MEDIA/'trailer-720.mp4'
    v,a=probe(path)['streams']
    assert v['codec_name']=='h264' and v['pix_fmt']=='yuv420p'
    assert (v['width'],v['height'],v['r_frame_rate'])==(1280,720,'30/1')
    assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000'
    assert int(v['nb_frames'])==1500 and float(v['duration'])==float(a['duration'])==50
    index=atoms(path)
    assert index.index(b'moov')<index.index(b'mdat')
    decode(path)
    head,*cues=(MEDIA/'trailer.vtt').read_text().strip().split('\n\n')
    assert head=='WEBVTT'
    last=0
    lines=[]
    for cue in cues:
        timing,*text=cue.splitlines()
        start,_,end,*settings=timing.split()
        assert last<=seconds(start)<seconds(end)<=50
        last=seconds(end)
        lines.extend(t for t in text if not t.startswith('['))
    transcript=' '.join(lines)
    production=json.loads((ROOT/'art/sound.json').read_text())
    def normalize(line):
        return re.sub('[^a-z0-9]','',line.lower())
    script=' '.join(cue['text'] for cue in production['narrator']['transcript'])
    script=re.sub(r'\[.*?\]','',script)
    assert normalize(transcript)==normalize(script),(transcript,script)
    print('Film, fast start, full decode,',len(cues),'ordered captions and narration passed.')
    for name in ['cover','needle-wells','bellwater','sunspoke','crown-nursery','homeward','moonrise']:
        info=probe(MEDIA/(name+'.webp'))['streams'][0]
        assert (info['width'],info['height'])==((1672,941) if name=='cover' else (1280,720))
    clips=json.loads((AUDIO/'clips.json').read_text())
    durations={}
    for path in [*AUDIO.glob('*.mp3'),MEDIA/'nell.mp3']:
        info=probe(path)
        assert info['streams'][0]['codec_name']=='mp3'
        durations[path.stem]=float(info['format']['duration'])
        decode(path)
    ends={'crew':0,'foley':0}
    lines=0
    for name,clip in clips.items():
        start,length,*caption=clip
        key='crew' if caption else 'foley'
        assert start>=ends[key] and length>0
        ends[key]=start+length
        assert ends[key]<=durations[key]+.015
        if caption:
            assert caption[0] in ['Bram','Nell'] and caption[1]
            lines+=1
    assert lines==25
    assert clips['fruit'][2:]==['Nell','Hang on to your fruit!']
    assert abs(durations['nell']-clips['fruit'][1])<.07
    assert len(production)==17
    print('Cover, six screenshots,',len(durations),'MP3s,',lines,'crew lines and',
          len(clips)-lines,'effects passed.')


if __name__=='__main__':
    main()
