"""Two original battle instrumentals with the same 96 BPM exchange clock."""
import numpy as np, soundfile as sf,subprocess
from scipy.signal import butter,sosfilt
from pathlib import Path
R=32000
rng=np.random.default_rng(470)
S=lambda t:np.sin(2*np.pi*t)
def env(t,x):return np.exp(-x*t)
def noise(t,hp):return sosfilt(butter(2,hp,'highpass',fs=R,output='sos'),rng.normal(size=t.size))
def clip(n):return np.arange(int(n*R))/R
for style in range(2):
    mix=np.zeros(int(R*.625*36))
    def put(b,x):
        p=int((b+4)*R*.625)
        if p>=len(mix):return
        z=mix[p:p+len(x)]
        z+=x[:len(z)]
    t=clip(.49)
    kick=(.96*S(51*t+2.7*(1-env(t,31)))*env(t,9)+noise(t,3300)*env(t,128)*.16)
    snare=((.13*noise(t,1800)+.15*noise(t,4000))*env(t,15)+.28*S(196*t+1.14*(1-env(t,38)))*env(t,24))
    for i in range(4):put(i-4,.22*S((865 if i==3 else 552)*t)*env(t,19))
    for m in range(8):
        f=[46.25,46.25,55,41.20][m%4] if not style else [55,43.65,65.4,49][m%4]
        for x in ([0,1.5,2.75,3.5] if not style else [0,.75,2,2.75]):
            put(m*4+x,kick)
            tt=clip(.66 if x==0 else .433)
            tone=f*tt+.22*(1-env(tt,67))
            put(m*4+x,np.tanh(1.27*S(tone)+.24*S(2*tone)+.06*S(4*tone))*np.minimum(tt*120,1)*env(tt,3.7)*.48)
        for x in [1,3]:
            put(m*4+x,snare)
            put(m*4+x+.039,snare*.34)
        for j in range(16):
            if j%2 and j not in [7,13,15]:continue
            d=15 if j==14 else 61
            put(m*4+j*.25+(j%4)*.007,noise(t,7000)*env(t,d)*(.065 if j%2==0 else .026))
        chord=([0,3,7,10] if m%4 in [0,2] else [0,4,7,10])
        for j,x in enumerate(([0,2.5] if not style else [.5,1.5,2.25,3.5])):
            tt=clip(1.41)
            for a,n in enumerate(chord):
                freq=4*f*2**(n/12)
                tone=freq*tt
                y=(S(tone+.059*S(3*tone)*env(tt,6))+.32*S(2*tone)+.054*S(4*tone))*np.minimum(tt*103,1)*env(tt,3.4+style*1.95)
                put(m*4+x+a*.026,y*.075)
                put(m*4+x+a*.026+.75,y*.013)
        if m%2==1:
            for j,n in enumerate([12,10,7,3]):
                tt=clip(.51)
                put(m*4+3+j/4,.059*S(8*f*tt*2**(n/12))*env(tt,9))
    mix[-2500:]*=np.linspace(1,0,2500)
    sf.write('bed.wav',np.tanh(1.25*mix)*.86,R)
    subprocess.run(['ffmpeg','-v','error','-y','-i','bed.wav','-b:a','144k','assets/'+['cipher','skyline'][style]+'.mp3'],check=True)

