"""余烬地牢 6.1 · 灯火组曲

The existing themes in compose_quay_score.py are the A and C statements.
The B sections here change the tonal centre, meter or both. New final
phrases lead back to the home key. The last held note is never truncated.
A signed number is a diatonic scale degree, /n its beat length, _ a rest.
The digit before the colon is the bass root. No samples or network calls.
"""
import math
import sys
from tempfile import TemporaryDirectory
from pathlib import Path
import re
import subprocess
TOOLS = Path(__file__).resolve().parent
if str(TOOLS) not in sys.path:
    sys.path.insert(0, str(TOOLS))
from music_tools import require_ffmpeg
import numpy as np

# tonic, mode, pulse, beats, solo, second voice, melodic lead sheet
BRIDGES = {
    'menu': (59, 'minor', 76, 3, 'alto', 'harp',
        '0:2/1.5 1/.5 0 | 5:_/.5 2/.5 5 7 | 3:6/.5 5/.5 3/1.5 _/.5 | 4:4/2 _ | '
        '2:4/.5 5/.5 6 8 | 3:9/1.5 7/.5 5 | 1:3/2 1 | 4:4/1.5 _/1.5'),
    'rest': (65, 'lydian', 86, 4, 'harp', 'wood',
        '0:_ 0/.5 4/.5 7/2 | 1:_/.5 6/.5 5 3/2 | 5:2 4 7/1.5 8/.5 | 3:7/2 _/2 | '
        '2:_ 6/.5 4/.5 2 0 | 4:1/1.5 4/.5 6 _ | 1:5/.5 4/.5 3/2 1 | 0:0/3 _'),
    'prison': (58, 'major', 88, 3, 'alto', 'felt',
        '0:_/.5 0/.5 4 7 | 2:6/.5 4/.5 2 _ | 3:3 5 7 | 1:8/2 5 | '
        '5:9/1.5 7/.5 5 | 3:3/.5 2/.5 0/1.5 _/.5 | 4:1 4 6 | 0:7/2 _'),
    'sewers': (57, 'dorian', 104, 4, 'harp', 'alto',
        '0:7/.5 4 2/.5 0/1.5 _/.5 | 6:_/.5 1/.5 4/1.5 6/.5 8 | 3:7 5/.5 3/.5 0 2 | 4:1/2 _/2 | '
        '5:_/.5 5/.5 7/.75 9/.25 12/1.5 11/.5 | 2:9/2 6 4 | 6:3/.5 1/.5 4/1.5 6/.5 8 | 0:7/3 _'),
    'ramparts': (60, 'major', 115, 4, 'horn', 'lute',
        '0:4/.75 7/.25 9/2 7 | 5:5/1.5 4/.5 2 _ | 3:_/.5 0/.5 3 5 7 | 4:6/2.5 _/1.5 | '
        '1:8/.75 5/.25 3 1 3 | 3:5/2 7/.5 9/.5 10 | 4:8/1.5 6/.5 4 1 | 0:2/3 _'),
    'ossuary': (62, 'major', 75, 3, 'felt', 'alto',
        '0:_/.5 4/.5 7/2 | 4:6/2 _ | 5:5 4/.5 2/.5 0 | 3:3/2 _ | '
        '1:5/.5 7/.5 8/2 | 3:7/1.5 5/.5 3 | 4:_ 1 4 | 0:2/2 _'),
    'tower': (62, 'dorian', 110, 4, 'lute', 'wood',
        '0:0/.5 2/.5 5/.5 7/.5 9/2 | 1:8/.5 5/.5 3/1.5 1/.5 _ | 3:0 3/.5 5/.5 7/1.5 10/.5 | 6:8/2 _/2 | '
        '4:4/1.5 1/.5 4 6 | 2:9 6/.5 4/.5 2/2 | 5:5/.5 7/.5 9/1.5 7/.5 4 | 0:2/3 _'),
    'furnace': (62, 'minor', 90, 3, 'wood', 'harp',
        '0:4/.5 5/.5 7/1.5 _/.5 | 6:6/1.5 4/.5 1 | 3:3 5/.5 7/.5 10 | 5:9/2 _ | '
        '1:8/.5 5/.5 3 1 | 4:_/.5 1/.5 4 6 | 0:7/1.5 4/.5 2 | 2:2/2 _'),
    'arena': (50, 'phrygian', 68, 3, 'wood', 'glass',
        '0:_ 4/2 | 1:5/2 _ | 0:4/.5 2/.5 0/2 | 6:_/3 | '
        '1:_ 3/.5 5/1.5 | 4:_ 4/2 | 1:1/1.5 3/.5 1 | 0:0/2 _'),
    'ending': (67, 'lydian', 78, 4, 'felt', 'wood',
        '0:_/.5 0/.5 4/1.5 5/.5 7 | 1:6/2 5 3 | 2:2/.5 4/.5 6 9/1.5 8/.5 | 5:7/2 _/2 | '
        '3:5/.5 7/.5 10/1.5 9/.5 7 | 0:4/1.5 2/.5 0 _ | 1:1/.5 3/.5 5/1.5 6/.5 8 | 4:4/3 _'),
    'lock': (58, 'major', 98, 4, 'horn', 'harp',
        '0:4/.75 2/.25 0/1.5 _/.5 4 | 3:3 5/.5 7/.5 10/2 | 1:8/.5 5/.5 3/1.5 1/.5 _ | 4:4/2 _/2 | '
        '5:5/.75 7/.25 9/1.5 7/.5 5 | 2:6 4 2 0 | 3:3/1.5 5/.5 7 _ | 4:6/2 4 _'),
    'lock2': (60, 'dorian', 114, 4, 'lute', 'horn',
        '0:7/.5 4/.5 0 2/.5 4/.5 7 | 6:6/1.5 4/.5 1 _ | 3:_/.5 3/.5 5/.5 7/.5 10/.5 7/.5 5 | 4:4/2.5 _/1.5 | '
        '1:1 3/.5 5/.5 8/1.5 7/.5 | 3:5/.5 3/.5 0 5 3 | 4:4/1.5 1/.5 4 6 | 0:7/3 _'),
    'brood': (61, 'lydian', 83, 4, 'felt', 'glass',
        '0:_ 4/.5 7/.5 9/2 | 1:8/2 5/.5 3/.5 1 | 5:0/.5 2/.5 5/2 7 | 3:3/2.5 _/1.5 | '
        '2:4 2/.5 4/.5 6/2 | 1:8/1.5 5/.5 3 _ | 4:_/.5 4/.5 6 8/.5 6/.5 4 | 0:2/2 _/2'),
    'brood2': (54, 'minor', 92, 4, 'wood', 'water',
        '0:_/.5 2/.5 4/.5 7/.5 9/1.5 7/.5 | 5:5/1.5 2/.5 0 2 | 3:3/.5 5/.5 7 10/1.5 _/.5 | 4:8/2 6 _ | '
        '1:5/.5 3/.5 1 3/.5 5/.5 8 | 6:6/1.5 4/.5 1 _ | 4:4 1/.5 4/.5 6 8 | 0:7/3 _'),
    'standard': (57, 'minor', 114, 3, 'lute', 'alto',
        '0:7 2/.5 4/.5 7 | 6:8/1.5 6/.5 4 | 3:5/.5 3/.5 0 3 | 4:4/2 _ | '
        '2:6 4 2 | 5:5/.75 7/.25 9 12 | 4:8/1.5 4/.5 1 | 0:2/2 _'),
    'standard2': (65, 'lydian', 118, 3, 'horn', 'lute',
        '0:0/.5 2/.5 4 7 | 1:5 3/.5 1/.5 _ | 3:3/.75 5/.25 7 10 | 4:8/2 _ | '
        '5:9/.5 7/.5 5/1.5 2/.5 | 1:3/.5 5/.5 8 5 | 4:4/.75 6/.25 8 4 | 0:7/2 _'),
    'epic-boss': (58, 'major', 82, 3, 'felt', 'horn',
        '0:_/.5 0/.5 4 7 | 2:9/2 4 | 3:5/1.5 3/.5 0 | 4:1/2 _ | '
        '5:2/.5 5/.5 7/1.5 9/.5 | 1:8/1.5 5/.5 3 | 4:4/2 1 | 0:0/2 _'),
    'warden2': (62, 'dorian', 99, 3, 'alto', 'felt',
        '0:0/.5 4/.5 7/1.5 9/.5 | 1:8/1.5 5/.5 3 | 6:4/.5 6/.5 8/2 | 4:6/2 _ | '
        '3:5 7/.5 10/.5 12 | 5:9 7/.5 5/.5 2 | 4:1/.5 4/.5 6 8 | 0:7/2 _'),
    'quay-bell': (55, 'major', 77, 3, 'harp', 'alto',
        '0:7/1.5 4/.5 2 | 3:3/2 5 | 1:8/.5 5/.5 3 1 | 4:4/2 _'),
    'quay-procession': (59, 'minor', 85, 3, 'felt', 'wood',
        '0:4/.5 7/.5 9/1.5 7/.5 | 5:5/2 2 | 4:1/.5 4/.5 6/2 | 0:7/2 _'),
    'quay-warden': (58, 'major', 57, 4, 'felt', 'cello',
        '0:_ 4 2/2 | 5:0/1.5 2/.5 5 _ | 4:4/2 1 _ | 0:0/2 _/2'),
    'quay-furnace': (65, 'lydian', 69, 3, 'wood', 'felt',
        '0:4 7/1.5 9/.5 | 3:7/1.5 5/.5 3 | 4:4 1/.5 4/.5 6 | 0:7/2 _'),
}

# Written codas. The home key returns through the dominant, with smaller
# ensembles and more space between notes. The 6/8 course has its own sprint.
CODAS = {
    'menu': (62, 'major', 83, 3, 'felt', 'alto',
        '3:_/.5 3/.5 7 5 | 1:8/1.5 5/.5 3 | 5:2/.5 5/.5 7 9 | 4:6/2 _ | '
        '2:_ 4 2 | 3:3/.5 5/.5 7/.5 5/.5 3 | 4:4/1.5 1/.5 -1 | 0:0/2 _'),
    'prison': (55, 'dorian', 91, 4, 'wood', 'felt',
        '5:_/.5 5/.5 7 9/1.5 7/.5 | 3:5/.5 3/.5 0/2 _ | 6:1 4/.5 6/.5 8 6 | 4:4/2 _/2 | '
        '3:_ 3/.5 5/.5 7/1.5 5/.5 | 1:3/.5 1/.5 -2 1 _ | 4:4/2 1 -1 | 0:0/2 _/2'),
    'sewers': (62, 'major', 150, 6, 'water', 'wood',
        '0:7 4 2 0/2 _ | 1:_ 3 5 8/2 5 | 5:7/2 5 2/.5 4/.5 7 _ | 4:6/3 _/3 | '
        '3:3 0 3 5/2 7 | 2:6 4 2 4/2 _ | 4:4/.5 6/.5 8 6 4 1 _ | 0:2/3 _/3'),
    'ramparts': (57, 'dorian', 164, 6, 'harp', 'reed',
        '0:0 2 4 7/2 4 | 6:6/2 4 1/2 _ | 3:3/.5 5/.5 7 5 3 0 _ | 1:1/4 _/2 | '
        '5:5/2 7 9 12 9 | 3:10 7 5 3/2 _ | 4:4 1 4 6/2 8 | 0:7/3 _/3'),
    'ossuary': (59, 'minor', 74, 4, 'wood', 'harp',
        '0:_ 4 2/2 | 6:1/1.5 -1/.5 -3/2 | 5:0 2 5/2 | 3:3/2 _/2 | '
        '1:_ 1/.5 3/.5 5 8 | 5:7/1.5 5/.5 2 _ | 4:4 1/2 -1 | 0:0/2 _/2'),
    'tower': (65, 'lydian', 92, 5, 'glass', 'felt',
        '1:_ 3/.5 5/.5 8/2 5 | 0:7/2 4 2 _ | 3:3/1.5 5/.5 7 10 7 | 4:8/3 _/2 | '
        '2:9/.5 6/.5 4/1.5 2/.5 0 _ | 1:1 3 5/2 _ | 4:4/.5 6/.5 8/1.5 6/.5 4 1 | 0:0/3 _/2'),
    'rest': (60, 'major', 68, 3, 'lute', 'felt',
        '3:3/.5 5/.5 7 10 | 5:9/1.5 7/.5 5 | 2:_ 4/.5 2/.5 0 | 1:1/2 _ | '
        '5:2 5/.5 7/.5 9 | 3:7 5 3 | 4:1/.5 4/.5 6 4 | 0:2/2 _'),
    'furnace': (65, 'major', 177, 6, 'lute', 'alto',
        '0:0 2 4 7/2 9 | 4:8/2 6 4/2 _ | 3:5 3 0 3 5 7 | 0:4/3 _/2 2 | '
        '5:5/.5 7/.5 9 12 9/2 7 | 1:8 5 3 1/2 _ | 4:4/.5 6/.5 8 11 8 6 4 | 0:7/3 _/3 | '
        '2:_ 2 4 6/.5 9/.5 11 9 | 3:10/2 7 5 3 0 | 5:2 5 7 9/2 _ | 4:8/3 _/3 | '
        '1:5/.5 3/.5 1 3 5/2 8 | 3:7 5 3 0/2 _ | 4:1 4 6 8/2 4 | 0:7/4 _/2'),
    'ending': (62, 'major', 68, 3, 'alto', 'felt',
        '5:0 2 5 | 3:7/1.5 5/.5 3 | 1:_/.5 1/.5 3 5 | 4:4/2 _ | '
        '2:6/.5 4/.5 2/1.5 0/.5 | 5:2 5/.5 7/.5 9 | 3:7/2 5 | 4:4/2 _ | '
        '0:0/.5 4/.5 7/2 | 3:10/1.5 7/.5 5 | 2:9/2 6 | 5:7/2 _ | '
        '1:8/.5 5/.5 3 1 | 3:0/.5 3/.5 5 7 | 4:4/1.5 1/.5 -1 | 0:0/2 _')
}


SPRINT = (62, 'dorian', 113, 4, 'felt', 'harp',
    '0:_/.5 0/.5 2/.5 4/.5 7/1.5 9/.5 | 6:8 6/.5 4/.5 1 _ | 5:2/.5 5/.5 7 9/.5 7/.5 5 | 3:3/2 _/2 | '
    '4:4/.5 6/.5 8/.5 11/.5 8 6 | 2:9 6/.5 4/.5 2 _ | 6:4/.5 6/.5 8/1.5 6/.5 4 | 0:7/3 _ | '
    '3:3 5/.5 7/.5 10/1.5 7/.5 | 5:9/.5 7/.5 5 2 _ | 6:1 4 6/.5 8/.5 11 | 4:8/1.5 6/.5 4 _ | '
    '1:3/.5 5/.5 8 5/.5 3/.5 1 | 3:0/.5 3/.5 5/.5 7/.5 10 7 | 4:6/1.5 4/.5 1 4 | 0:7/2 _/2')

SR = 24000

def notes(bar):
    offset=0.
    for token in bar.split():
        degree, _, length=token.partition('/')
        length=float(length or 1)
        yield offset, int(degree) if degree!='_' else None, length
        offset+=length

def stanza(data):
    root,mode,bpm,meter,solo,reply,script=data
    bars=[]
    for line in script.split('|'):
        chord,melody=line.strip().split(':')
        assert abs(sum(n[2] for n in notes(melody))-meter)<.001, line
        bars.append((int(chord),melody))
    return root,mode,bpm,meter,solo,reply,bars

def movements(name,score,region,battle):
    root,mode,bpm,meter,solo,chords,bars=score
    assert len(chords)==len(bars)
    if name=='ramparts':root,mode,bpm=57,'dorian',172
    if name=='sewers':root=62
    if name=='tower':root=60
    if name=='standard':solo='horn'
    if name=='standard2':solo='alto'
    if name=='quay-furnace':solo='cello'
    answers={'lute':'wood','felt':'alto','harp':'wood','flute':'harp','water':'lute',
             'horn':'felt','reed':'harp','alto':'lute','cello':'felt','strings':'wood','carillon':'felt'}
    solo_c={'menu':'wood','prison':'felt','sewers':'alto','ramparts':'wood',
            'ossuary':'harp','tower':'horn','rest':'harp'}
    intro=(root,mode,bpm,meter,solo,answers[solo],list(zip(chords,bars)))
    if region:
        yield (*intro[:6],intro[-1][:8])
        yield stanza(BRIDGES[name])
        yield (*intro[:4],solo_c[name],solo,intro[-1][8:])
        yield stanza(CODAS[name])
    else:
        yield intro
        yield stanza(BRIDGES[name])
        if name in CODAS:yield stanza(CODAS[name])
        if name=='furnace':yield stanza(SPRINT)

# Partial gain, attack and slow vibrato for the wind and bowed soloists.
# The lower midrange carries the melody: game cues occupy the higher registers.
VOICES={
    'wood':    ((.92,.055,.19,.013,.03), .058, .0029),
    'flute':   ((.90,.13,.067,.023),     .075, .0035),
    'reed':    ((.84,.11,.165,.06,.037), .052, .0025),
    'horn':    ((.66,.39,.11,.045,.02),  .097, .0019),
    'cello':   ((.67,.375,.182,.11,.064),.132, .0040),
    'alto':    ((.73,.295,.125,.083,.04),.113, .0031),
    'strings': ((.65,.32,.184,.10,.053), .135, .0031),
    'bass':    ((.81,.24,.073),          .064, .0004),
    'air':     ((.68,.17,.03),           .245, .0012)}
PLUCKS={'harp':(.36,1.20),'felt':(.25,1.52),'lute':(.45,2.21),
        'water':(.19,1.91),'dulcimer':(.32,2.45)}
WEIGHTS={'harp':.99,'lute':1.08,'felt':1.03,'water':1.04,'alto':.73,'cello':.79,
         'wood':.68,'flute':.69,'horn':.78,'reed':.75,'strings':.79,'carillon':.73,
         'glass':.76,'bass':.85,'air':.84,'dulcimer':1.0}
SCALES={'lydian': [0,2,4,6,7,9,11], 'major': [0,2,4,5,7,9,11], 'dorian': [0,2,3,5,7,9,10],
        'minor': [0,2,3,5,7,8,10], 'mix': [0,2,4,5,7,9,10], 'phrygian': [0,1,3,5,7,8,10]}

def breath(length,rng,width):
    # Damped, band-limited air and bow rosin. Seeded for reproducible renders.
    raw=rng.normal(0,1,length+width-1).astype(np.float32)
    wind=np.convolve(raw,np.hanning(width).astype(np.float32),mode='valid')/width**.5
    return wind-np.roll(wind,width)

def voice(freq,length,kind,rng):
    tail=.85 if kind in ('harp','felt','glass','carillon') else .48
    t=np.arange(round((length+tail)*SR),dtype=np.float64)/SR
    angle=(2*np.pi*freq)*t
    if kind in PLUCKS:
        bright,decay=PLUCKS[kind]
        sig=np.zeros_like(t)
        # A second course, slowly separating from the fundamental, adds body
        # to plucked notes. The higher string partials decay sooner.
        for h in range(1,7):
            if freq*h>5200:break
            p=angle*h*(1+.00014*h*h)
            amp=1 if h==1 else bright/(h**1.07)
            sig+=amp*np.sin(p+.13*h)*np.exp(-t*(decay+.49*(h-1)))
        sig+=.21*np.sin(angle*1.0027+.035)*np.exp(-t*decay*.85)
        if kind=='water':sig+=.17*np.sin(2.605*angle)*np.exp(-t*4.5)
        # Plectrum attack excites the soundboard before the strings settle.
        attack={'harp':.21,'felt':.13,'lute':.29,'water':.08,'dulcimer':.20}[kind]
        size=min(len(t),int(SR*.17))
        u=t[:size]
        sig[:size]+=attack*(breath(size,rng,16)*np.exp(-u*54)+
            (.48*np.sin(2*np.pi*186*u)+.22*np.sin(2*np.pi*610*u))*np.exp(-u*41))
        # Lower strings ring sympathetically under a repeated upper note.
        if kind in ('lute','harp','felt') and freq<460:
            sig+=.088*np.sin(2.00026*angle+.33)*np.exp(-t*1.52)
        env=np.minimum(1,t/.009)*np.exp(-np.maximum(0,t-length)/(.21 if kind=='harp' else .14))
    elif kind in ('carillon','glass'):
        bell=kind=='carillon'
        partials=[(.5,.24,1.8),(1,.91,1.34),(1.19,.12,3.2),(2,.2,3.4),(2.44,.076,5.2)] if bell else [
            (1,.93,1.17),(2,.082,2.5),(3.732,.044,3.4)]
        sig=sum(gain*np.sin(angle*ratio)*np.exp(-t*rate) for ratio,gain,rate in partials if freq*ratio<4900)
        env=np.minimum(1,t/.018)*np.exp(-np.maximum(0,t-length)/.25)
    else:
        amps,attack,vib=VOICES[kind]
        attack=min(length*.4,attack*rng.uniform(.90,1.10))
        # integrate the onset bend, so the final pitch stays centered
        phase=angle + (2*np.pi*freq)*rng.uniform(-.0004,.00012)*(1.-np.exp(-18*t))
        phase+=vib*freq/5*np.sin(2*np.pi*rng.uniform(4.4,5.3)*t)*np.minimum(t/.32,1)
        sig=sum(a*np.sin(phase*k+.18*k) for k,a in enumerate(amps,1) if k*freq<4800)
        if kind in ('strings','alto','cello','air'):
            sig=.77*sig+.15*np.sin(phase*1.003-.27)+.11*np.sin(phase*.9972+.21)
        if kind in ('horn','cello','alto','strings','bass'):
            if kind!='bass':
                sig+=.029*breath(len(t),rng,23)
                # Unstable upper partials make the bow respond to pressure.
                for h,amp in ((6,.051),(7,.039),(8,.029),(9,.021),(10,.012)):
                    if h*freq<3600:sig+=amp*np.sin(phase*h+.19*h+.32*np.sin(25*t))*np.exp(-t*1.2)
                sig*=1.+rng.uniform(.026,.045)*np.sin(rng.uniform(22,32)*t)
        elif kind!='air':
            sig+=(.05+.065*np.exp(-t*5))*breath(len(t),rng,17)
        env=np.minimum(1,t/max(.006,attack))**1.55*np.exp(-np.maximum(0,t-length)/.101)
        env*=.75+.25*np.sin(np.pi*np.minimum(t/max(length,.1),1))**2
    # A short tail fade suppresses sub-sample discontinuities at the loop point.
    env[-240:]*=np.linspace(1.,0.,240)
    return (sig*env*WEIGHTS[kind]).astype(np.float32)

def percussion(kind,rng):
    t=np.arange(int(.36*SR))/SR
    if kind=='skin':
        x=np.sin(2*np.pi*(77*t+.94*(1-np.exp(-25*t))))+.12*np.sin(2*np.pi*165*t)
        return x*np.exp(-t*18)*np.minimum(1,t/.008)
    noise=rng.standard_normal(len(t))
    brush=np.convolve(noise,np.ones(5)*.2,mode='same')
    return (.26*brush+.32*np.sin(2*np.pi*370*t))*np.exp(-t*(48 if kind=='rim' else 66))*np.minimum(1,t/.004)

def accompany(name,section,bar,meter,reply,chord,tone,tap,quiet,battle):
    """New harmonies and offbeat answers. Each movement rotates the ensemble."""
    n=bar%4
    arc=[.74,.89,1.,.62][n]
    brisk=battle or name in ('tower','ramparts') or (name=='furnace' and section>=2)
    swing=(meter==6)
    # Tenths are spread between hands. The lower line rests at cadences.
    place=(0,.065,.22,.00)[(bar+section)%4]*meter
    if n!=3 or (bar==7 and not quiet):
        tone(place+.015,chord-14,meter*(.38 if brisk else .63),'bass' if brisk else 'felt',.16*arc,-.1)
        if brisk and n in (0,2):
            tone(meter*.54,chord-10,meter*.28,'lute',.095,.09)
    if n!=3 and (not quiet or n==1):
        for delay,d in [(.04,0),(.112,2)]:
            tone(delay*meter,chord-7+d,meter*.62,'air',.067*arc,.34 if d else -.38)
    figures=(
        ((.08,0),(.49,4),(.74,2)),((.15,2),(.38,4),(.68,7)),
        ((.05,0),(.32,4),(.69,2)),((.24,4),))
    pulse='harp' if section%2 else 'felt'
    if name in ('brood','sewers'): pulse='water'
    if name in ('arena','ossuary') and n in (0,3):return
    for k,(v,d) in enumerate(figures[(n+section)%4]):
        if quiet and k==1:continue
        if n==3 and k>0:continue
        tone(meter*v,chord-7+d,.67,pulse,arc*(.094 if brisk else .077),(-.38,.36)[k%2])
    # Give a reply to the solo at the end of a sung breath, never a fixed
    # harmony running under the same melody for a whole movement.
    if n in (1,3) and bar!=15 and name!='arena':
        degree=chord+(4 if n==1 else 2)
        tone(meter*(.64 if not swing else .5),degree,meter*.165,reply,.099*arc,-.37)
        if not quiet or bar==3:tone(meter*.82,degree-(2 if bar<4 else -2),meter*.15,reply,.085*arc,-.33)
    if brisk and n!=3:
        tap((.06 if n!=1 else .18)*meter,'skin',.115 if battle else .083)
        if n in (0,2):tap(meter*.54,'rim',.052)
    if name=='furnace' and section==2:
        if n==1:tap(.04,'rim',.048)
        if n==2:tone(4.76,chord-3,.52,'lute',.076,.42)
        if n==3 and bar!=15:tone(5.16,chord-5,.45,'felt',.077,-.19)


def write_mp3(audio,path,target):
    ffmpeg=require_ffmpeg()
    def encode_args():
        return ['-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0']
    # One static trim per piece, measured across its whole duration. No
    # compressor pumping in the gaps between solo lines.
    pcm=audio.astype('<f4').tobytes()
    measured=subprocess.run([ffmpeg,'-hide_banner','-loglevel','info',*encode_args(),
                             '-af','ebur128=peak=true:framelog=verbose','-f','null','-'],
                            input=pcm,capture_output=True,check=True).stderr.decode('utf-8','replace')
    report=measured.split('Summary:')[-1]
    loudness = re.search(r'I:\s*([-+.\d]+)', report)
    maximum = re.search(r'Peak:\s*([-+.\d]+)', report)
    if not loudness or not maximum:
        raise RuntimeError('无法读取响度和真峰值，已保留原来的音频文件。')
    level, peak = float(loudness.group(1)), float(maximum.group(1))
    trim = min(target-level, -8.15-peak)
    # Encode beside the destination so a failed run cannot truncate live music.
    with TemporaryDirectory(dir=path.parent) as temp:
        staged = Path(temp) / path.name
        subprocess.run([ffmpeg, '-loglevel', 'error', '-y', *encode_args(), '-af', f'volume={trim:.2f}dB',
                        '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', str(staged)],
                       input=pcm, check=True, capture_output=True)
        staged.replace(path)


def render(name,score,region,battle,chapter,out):
    suite=list(movements(name,score,region,battle))
    quiet=name in ('menu','rest','ending','arena','ossuary','quay-bell','quay-procession')
    seed=61017+sum((i+13)*ord(c) for i,c in enumerate(name))
    rng=np.random.default_rng(seed)
    clock=0.
    timeline=[]
    onsets=[]
    for section,(key,mode,bpm,meter,solo,reply,bars) in enumerate(suite):
        onsets.append(clock)
        for j,(chord,line) in enumerate(bars):
            beat=(60/bpm)*(.987,.994,.979,1.04)[j%4]
            timeline.append((clock,section,j,key,mode,meter,beat,solo,reply,chord,line))
            clock+=beat*meter
    count=round(clock*SR)
    mix=np.zeros((count,2),dtype=np.float32)
    for start,k,j,root,mode,meter,beat,solo,reply,chord,line in timeline:
        def place(sig,offset,pan,gain):
            pos=round(SR*(start+beat*offset))%count
            front=min(len(sig),count-pos)
            for channel,value in enumerate((math.sqrt((1-pan)/2),math.sqrt((1+pan)/2))):
                factor=value*gain
                mix[pos:pos+front,channel]+=sig[:front]*factor
                if front<len(sig):mix[:len(sig)-front,channel]+=sig[front:]*factor
        def tone(offset,degree,duration,kind,gain,pan=0):
            midi=root+12*(degree//7)+SCALES[mode][degree%7]
            # Stay out of the sub-bass on small speakers and reduce the
            # upper wind register without flattening its dynamics.
            midi=midi+12 if midi<33 else midi
            midi=midi-12 if midi>83 else midi
            hz=440*2**((midi-69)/12)
            weight=1./(1.+max(0,hz-450)*.00062)
            sig=voice(hz,duration*beat,kind,rng)
            place(sig,offset+rng.uniform(0,.008),pan,gain*weight*rng.uniform(.962,1.033))
        def tap(offset,kind,gain):
            place(percussion(kind,rng),offset,-.23 if kind=='rim' else .17,gain)

        if name=='quay-furnace' and k==0:solo='cello' if j<4 else 'felt' if j<8 else 'flute'
        if name=='tower' and k==0 and j%4 in (1,2):solo='harp'
        if name=='ossuary' and k==0 and j>4:solo='wood'
        if name=='furnace' and k==2 and j>=8:solo,reply='wood','lute'
        if name=='furnace' and k==3 and j>=8:solo,reply='alto','lute'
        if name=='ending' and k==2 and j>=8:solo,reply='felt','harp'
        if battle and k==0 and j>=4:
            solo={'lock':'wood','lock2':'harp','standard':'felt','standard2':'lute',
                  'brood':'cello','brood2':'felt','epic-boss':'horn','warden2':'strings'}[name]
        if name=='warden2' and k==1 and j>=4:solo='harp'
        swell=(.84,.92,1.04,.78,.89,1.,.95,.72)[j%8]
        for at,d,duration in notes(line):
            assert at+duration<=meter+.001,(name,k,j,at,duration)
            if d is None:continue
            lead=.233*swell*(1.06 if at<.65 else .94 if duration<1 else 1)
            motion=.14 if k%2==0 else -.10
            tone(at+.009,d,duration*(.82 if duration<1.1 else .91),solo,lead,motion)
        if chapter and k in (0,2):
            # Preserve each region's distinctive diegetic colors, but soften
            # high key clicks, and answer the changing melody from the wings.
            def local(at,d,length,instrument,volume,pan=0):
                if instrument in ('dulcimer','carillon'):volume*=.68
                if k==2 and instrument=='lute':instrument='harp'
                tone(at,d,length,instrument,volume,pan)
            chapter(name,j+(8 if k==2 else 0),0,chord,meter,local,tap)
            if j in (1,4,6):
                tone(meter*.08,chord-7,meter*.63,'air',.071,-.33)
                tone(meter*.13,chord-3,meter*.54,'air',.046,.34)
            if k==2 and j in (1,3,5):
                tone(meter*.69,chord+2,meter*.22,reply,.10,-.41)
        else:
            accompany(name,k,j,meter,reply,chord,tone,tap,quiet,battle)
    # Very early reflections share a virtual room, then longer, increasingly
    # diffuse, cross-channel returns follow. Circular convolution preserves the seam.
    wet=mix.copy()
    space={'prison':.74,'sewers':1.12,'ossuary':1.41,'ramparts':.53,
           'tower':1.02,'menu':.85,'rest':.63,'ending':1.18}.get(name,.84)
    for i,(lag,gain) in enumerate(((.041,.127),(.067,.104),(.118,.092),(.186,.076),
                                 (.262,.054),(.349,.041),(.468,.03),(.607,.021))):
        n=round(SR*space*lag)
        wet+=np.roll(mix[:,::-1] if i%3 else mix,n,axis=0)*gain
    # Quiet diffuse tail. The impulse train has non-commensurate delays;
    # each side receives a different room at the same reverberation time.
    for i in range(27):
        lag=.049+i*.039+rng.uniform(-.012,.012)
        delay=round(lag*SR*space)
        gain=.039*np.exp(-lag*2.65)
        wet[:,i%2]+=np.roll(mix[:,(i+1)%2],delay)*gain*(1 if i%3 else -1)
    # Smooth the sharp upper edge of metallic attacks and wind harmonics.
    wet=.5*wet+.25*np.roll(wet,1,axis=0)+.25*np.roll(wet,-1,axis=0)
    target=-21.7 if battle else -23.0 if quiet or name.startswith('quay-') else -22.35
    if name=='arena':target=-24.2
    if name=='tower':target=-22.7
    dst=Path(out)/(name+'.mp3')
    write_mp3(wet,dst,target)
    print(name,round(clock,2),'section starts',','.join(f'{x:.3f}' for x in onsets),
          flush=True)
