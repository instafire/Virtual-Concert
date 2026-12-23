"""Render the 36-bar Crew instrumental and its seek waveform."""
import json,subprocess
import numpy as np
from scipy.signal import butter,sosfilt
S=32000;B=60/116;L=round(36*4*B*S)
mix=np.zeros((L,2))
rng=np.random.default_rng(5348)
def env(t):return np.arange(round(t*S))/S
def tone(x):return np.sin(x*np.pi*2)
def hz(k):return 440*2**((k-69)/12)
def noise(t,cut):return sosfilt(butter(2,cut,'highpass',fs=S,output='sos'),rng.normal(size=len(t)))
def play(beat,y,gain,pan=0,slap=0):
    start=int(beat*S*B)
    for n in range(3 if slap else 1):
        i=start+round(S*B*.75*n)
        if i>=L:break
        v=np.array([1-pan,1+pan])**.5
        if n==1:v=v[::-1]
        size=min(L-i,len(y))
        mix[i:i+size]+=np.outer(y[:size],v)*gain*slap**n
t=env(.55)
kick=np.tanh(tone(51*t+2.53*(1-np.exp(-67*t)))*2.25*np.exp(-13*t))+.26*noise(t,1700)*np.exp(-280*t)
snare=.71*tone(179*t+.56*(1-np.exp(-88*t)))*np.exp(-29*t)+noise(t,1050)*np.exp(-15.5*t)
clap=noise(t,1560)*sum([np.where(t>d,np.exp(-84*(t-d)),0) for d in [0,.008,.022,.034]])
hat=noise(t,6500)*np.exp(-66*t)
crash=noise(t,4800)*np.exp(-7*t)
for bar in range(36):
    b=bar*4
    section=bar//4
    sparse=section in (2,6)
    fill=bar%4==3
    root=[30,33,26,28][bar%4]
    kicks=([0,2.5] if sparse else [[0,.75,2,2.75],[0,1.5,2.25],[0,1,2,3]][section%3])
    for p in kicks:play(b+p,kick,.62)
    for p in [1,3]:
        play(b+p,snare,.314,-.061,.138)
        play(b+p+.015,clap,.183,.22)
    for i in range(8):
        play(b+.5*i+(i%2)*.036,crash if i==7 else hat,.096 if i%2 else .07,.34)
    if bar%4==0:play(b,crash,.195,-.31)
    if fill:
        for j in range(5):play(b+3.25+j*.125,snare if j%2==0 else hat,.062+.021*j,-.6+.23*j)
    # Ducked sub bass. The deep channels and rim clicks cue the dancers separately.
    for p,d,degree in [(0,1.22,0),(1.5,.41,12),(2.25,.68,0),(3.25,.55,7 if fill else 0)]:
        tt=env(d*B)
        x=tt*hz(root+degree)
        bass=np.tanh(1.35*tone(x)+.262*tone(2*x)+.139*tone(3*x))
        play(b+p,bass*np.minimum(1,tt*25)*np.minimum(1,(tt[-1]-tt)*32)*np.exp(-tt*1.5),.44)
    chord=[0,3,7,10,14] if root==30 else [0,4,7,11,14]
    for i,n in enumerate(chord):
        tt=env(B*3.9)
        x=hz(root+24+n)*tt
        wave=tone(x+.082*tone(2.003*x)*np.exp(-tt*5))+.53*tone(x*.996)+.15*tone(x*3.011)
        play(b+i*.009,wave*np.minimum(tt*17,1)*np.exp(-tt*1.91)*np.minimum(1,(tt[-1]-tt)*18),.082,-.55+.25*i,.121)
    if section in [1,3,4,5,7,8]:
        for i,n in enumerate([12,7,10 if root==30 else 11,7,12,14]):
            tt=env(.304);x=tt*hz(root+24+n+(12 if section in [4,8] else 0))
            pluck=tone(x+.228*tone(2*x)*np.exp(-tt*16))+.278*tone(x*1.006)
            play(b+[0,.76,1.5,2,2.75,3.5][i],pluck*np.exp(-tt*13),.135,-.22+.21*(i%3),.296)
    if bar%8==7:
        tt=env(B*2)
        play(b+2,noise(tt,3000)*(tt/tt[-1])**3,.14,-.18)
mix[-10000:]*=np.linspace(1,0,10000)[:,None]
out=np.tanh(mix*1.43)*.92
subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','-','-b:a','160k','assets/set5.mp3'],input=out.astype('float32').tobytes(),check=True)
meter=[min(255,round(368*np.sqrt(max(z)))) for z in np.array_split(np.mean(out**2,axis=1),640)]
with open('assets/pulse.json','w') as f:json.dump(meter,f)
print('Pulse Shift',L/S,'seconds')

