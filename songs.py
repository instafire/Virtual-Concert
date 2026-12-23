"""Synthesize five original 20-bar dance practice instrumentals. Run from source root."""
import numpy as np
from scipy.signal import butter, sosfilt
import subprocess,json
meters=[]
S = 32000
rng=np.random.default_rng(72207)
def env(d):return np.arange(round(S*d))/S
def sin(x):return np.sin(np.pi*2*x)
def noise(t):return rng.normal(size=len(t))
def filt(x,n,k='highpass'):return sosfilt(butter(2,n,k,fs=S,output='sos'),x)
def hz(note):return 440*2**((note-69)/12)
def saw(x):return (x%1)*2-1
for g,tempo in enumerate((96,120,128,136,108)):
 B=60/tempo
 length=round(80*B*S)
 main=np.zeros((2,length))
 def add(pos,x,gain=1,pan=0,delay=0):
  for i,a in enumerate((1-pan,1+pan)):
   for p,v in ((pos,1),(pos+.75,delay),(pos+1.5,delay**2)):
    if not v:continue
    start=round(p*B*S)%length
    n=min(len(x),length-start)
    main[i,start:start+n]+=x[:n]*gain*v*(a**.5)
    if n<len(x):main[i,:len(x)-n]+=x[n:]*gain*v*(a**.5)
 t=env(.53)
 kick=np.tanh(2.3*sin(t*(48+g)+1.7*(1-np.exp(-73*t))+.34*(1-np.exp(-318*t)))*np.exp(-(9+g)*t))+.34*noise(t)*np.exp(-240*t)
 t=env(.4)
 snare=sin((166+g*9)*t+.36*(1-np.exp(-102*t)))*np.exp(-25*t)+.56*filt(noise(t),1250)*np.exp(-15*t)
 if g in (0,1):
  snare+=.73*filt(noise(t),1500)*sum(np.where(t>n,np.exp(-(t-n)*100),0) for n in (.006,.018,.031))
 t=env(.58)
 hat=filt(noise(t),7100)*np.exp(-48*t)
 ride=filt(noise(t),5400)*np.exp(-8*t)+.33*sum(sin(t*f) for f in (1408,3192,5307))*np.exp(-11*t)
 for bar in range(20):
  d=bar*4
  fill=bar%4==3
  sec=bar//4
  root=[[33,33,29,28],[38,34,29,36],[38,43,36,33],[28,31,33,26],[35,35,40,38]][g][bar%4]
  kicks=[[0,1.75,2.5],[0,1,2,3],[0,2.67],[0,.5,2,2.75],[0,.75,1.75,2.5]][g]
  if sec%2 and g!=1:kicks=kicks+[3.5]
  for n in kicks:add(d+n,kick,.59 if g!=2 else .366)
  for n in ([1,3,3.33,3.667] if fill else [1,3]):
   add(d+n,snare,(.43 if g!=2 else .24)*(.61 if n>3 else 1),-.103,.115)
  if g in (0,4,2):
   for n in [.5,1.545,2.75]:add(d+n,snare,.099,.192)
  for j in range(8):
   pos=d+j*.5+(j%2)*[.052,.008,.157,.001,.031][g]
   add(pos,ride if (g==2 and j%2==0 or j==7 or (g==3 and sec==3)) else hat,.109 if j%2 else .088,.38)
  if bar%4==0:add(d,ride,.28,-.626)
  if fill:
   for n in range(6):add(d+3+n/6,hat,.116,-.43)
  if g==3:
   for j in range(8):
    if j==3 or (bar%2==1 and j==6):continue
    note=root+[0,0,0,0,7,5,3,0][j]
    accent=j in (0,2,7)
    t=env(B*(.76 if j==2 else .457))
    for pan in [-.66,.66]:
     f=hz(note+12)*t*(1+pan*.0055)
     sting=sum(saw(f*ratio+.013*sin(t*5)) for ratio in (1,1.498,2.009))
     z=filt(np.tanh(3.5*(sting+.238*noise(t)*np.exp(-240*t))),3450,'lowpass')
     z=filt(z,123)*np.exp(-t*(2 if accent else 8))*np.minimum(1,(t[-1]-t)*120)
     add(d+j*.5,z,.174,pan,.08)
    add(d+j*.5,sin(hz(note)*t)*np.exp(-t*7),.343)
  else:
   bass=[[0,1.75,2.5,3.5],[0,.75,1.5,2,2.75,3.5],[0,1,2,3],[0],[0,.75,1.75,2.5,3.25,3.75]][g]
   for j,n in enumerate(bass):
    interval=([0,3,7,10] if g==2 else [0,0,7,12,7,10])[j]
    f=hz(root+interval)
    t=env(B*((bass+[4])[j+1]-n)*.98)
    x=f*t+.06*(1-np.exp(-54*t))
    z=(sin(x)+.38*sin(2*x)*np.exp(-14*t)+.159*sin(3*x)*np.exp(-23*t))
    add(d+n,np.tanh(z*1.346)*np.exp(-t*(4.1 if g==2 else 1.94))*np.minimum(1,(t[-1]-t)*66),.339)
   chord=([0,3,7,10,14] if g==2 and bar%4==0 else [0,4,7,10,14] if g==2 and bar%4 in [1,3] else [0,4,7,11] if g==2 else [0,3,7,10] if root in [38,33,35,40] else [0,4,7,12])
   for n in [[0,2.5],[0,1.5,2.75],[.667,2,3.667],[],[0,1.5,3.25]][g]:
    for j,deg in enumerate(chord):
     t=env(B*[1.94,1.21,.89,0,.462][g])
     x=t*hz(root+24+deg)
     if g==1:z=filt(saw(x)+saw(x*.996)+saw(x*1.004),2200,'lowpass')*.58
     else:z=sin(x+.152*sin(x*2.001)*np.exp(-t*7))+.4*sin(x*2.006)+.19*sin(x*3.011)
     z*=np.exp(-t*(3.4 if g!=4 else 12))*np.minimum(1,t*150)*np.minimum(1,(t[-1]-t)*88)
     add(d+n+.009*j,z,.074,-.53+.26*j,.197)
   if sec in (1,2,4):
    for j,n in enumerate([.5,1,1.75,2.5,3]):
     deg=chord[([2,1,2,3,0][j]+bar)%len(chord)]
     t=env(.32)
     x=hz(root+36+deg)*t+.019*sin(5*t)
     add(d+n,sin(x+.27*sin(2*x)*np.exp(-t*7))*np.exp(-t*9),.104,.24,.32)
 out=np.tanh(main.T*1.39)*.918
 subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','-','-b:a','160k',f'assets/set{g}.mp3'],input=out.astype('float32').tobytes(),check=True)
 bins=np.array_split(np.mean(out**2,axis=1),640)
 meters.append([min(255,round(368*np.sqrt(max(chunk)))) for chunk in bins])
 print(g,tempo,round(length/S,3),round(np.mean(out**2)**.5,3))
with open('assets/sets.json','w') as file:json.dump(meters,file)

