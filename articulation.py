"""Optional vocal cue authoring. Takes the dry 24 kHz phrase WAVs used in the original mix.
The game ships with the computed tracks and does not require Python at runtime.
"""
import sys,json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample
from scipy.ndimage import gaussian_filter1d

ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path('vocals')
rate=24000
def read(k,i):
    mono,sr=sf.read(ROOT/f'{k}-{i}.wav')
    assert sr==rate and mono.ndim==1
    return mono

def analyze(z):
    # Smoothed, overlapping 40ms windows. Use spectral balance to distinguish
    # open vowels, rounded vowels and bright consonants. No speech recognition.
    hop=rate//60
    v=np.lib.stride_tricks.sliding_window_view(np.pad(z,480),960)[::hop]
    p=np.abs(np.fft.rfft(v*np.hanning(960),axis=1))**2
    def band(a,b):return np.sqrt(p[:,a//25:b//25].sum(axis=1))
    low,mid,hi,air=band(130,440),band(440,1050),band(1050,3200),band(3200,8100)
    loud=low+mid+hi+air
    power=np.clip((loud/np.percentile(loud,92)-.022)*1.4,0,1)**.61
    den=loud+.001
    jaw=power*np.clip(.22+1.37*mid/den+.23*hi/den-.49*air/den,.065,1)
    roundLip=power*np.clip(1.5*(low+.31*mid-.55*hi)/den-.21,0,1)
    wide=power*np.clip(1.86*(hi+.46*air-.28*low)/den-.108,0,1)
    x=np.stack([jaw,roundLip,wide],axis=1)
    return np.rint(gaussian_filter1d(x,1.24,axis=0)*255).astype(int).ravel().tolist()
if __name__=='__main__':
    songs=[];verses=[]
    pattern=[0,1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0,1,0,1,0,1]
    for k,bpm in enumerate([96,108,90,100]):
        b=rate*60/bpm
        z=np.zeros(round(96*b))
        for bar,phrase in enumerate(pattern):
            for half in (0,1):
                if half and bar in (3,21,23):continue
                x=read(k,phrase*2+half)
                speed=[.947,1,.98,.976][k]
                if bar in (2,20):speed*=.89
                if bar in (22,23):speed*=1.07
                x=resample(x,min(round(len(x)/speed),int(b*1.99)))
                a=round((bar*4+half*2+.025)*b)
                z[a:a+len(x)]=x[:len(z)-a]
        songs.append(analyze(z))
        z=np.zeros(240000)
        for j in range(8):
            x=read(k,4+j)
            x=resample(x,min(round(1.01*len(x)),28020))
            a=30000*j+470
            z[a:a+len(x)]=x
        verses.append(analyze(z))
    print('Cue frames across songs and verses', [len(x)//3 for x in songs+verses])
    Path('assets/articulation.json').write_text(json.dumps(dict(songs=songs,verses=verses),separators=(',',':')))

