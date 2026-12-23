"""Optional voice authoring for Studio 7. Run with the local Kokoro v1.0 model folder as argument."""
import json, os, sys, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
import espeakng_loader, onnxruntime as ort
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
os.environ['ESPEAK_DATA_PATH']=espeakng_loader.get_data_path()
from phonemizer.backend import EspeakBackend
from articulation import analyze
folder=Path(sys.argv[1])
tmp=Path('takes')
tmp.mkdir(exist_ok=True)
backend=EspeakBackend('en-us',preserve_punctuation=True,with_stress=True)
vocab=json.loads((folder/'tokenizer.json').read_text())['model']['vocab']
opt=ort.SessionOptions()
opt.intra_op_num_threads=5
sess=ort.InferenceSession(str(folder/'model_quantized.onnx'),opt,providers=['CPUExecutionProvider'])
voices=[np.fromfile(folder/(n+'.bin'),dtype='float32').reshape(-1,1,256) for n in ['am_fenrir','af_bella','am_echo','af_heart']]
rate=24000
def speak(key,txt,actor=4,pitch=.916):
    name=tmp/(key+'.wav')
    if name.exists():return sf.read(name)[0]
    x=backend.phonemize([txt])[0]
    for a,b in [('oʊ','O'),('aɪ','I'),('aʊ','W'),('ɔɪ','Y'),('eɪ','A'),('tʃ','ʧ'),('dʒ','ʤ'),('ɜːɹ','ɜɹ'),('ɝ','ɜɹ'),('ɚ','əɹ')]:x=x.replace(a,b)
    t=[vocab[a] for a in x.strip() if a in vocab]
    voice=voices[actor] if actor<4 else voices[2]*.59+voices[0]*.41
    speed=1.111 if actor==4 else 1.13
    z=sess.run(None,dict(input_ids=np.array([[0,*t,0]],dtype='int64'),style=voice[len(t)],speed=np.array([speed],dtype='float32')))[0].ravel()
    ok=np.nonzero(abs(z)>.012)[0]
    z=z[max(ok[0]-650,0):ok[-1]+1140]
    z=signal.resample(z,min(round(len(z)/pitch),100000 if actor==4 else 27800))
    z=signal.sosfilt(signal.butter(2,80,'highpass',fs=rate,output='sos'),z)
    z+=.29*signal.sosfilt(signal.butter(2,3050,'highpass',fs=rate,output='sos'),z)
    z=np.tanh(z*(.187/np.sqrt(np.mean(z*z))))
    z[:180]*=np.linspace(0,1,180)
    z[-460:]*=np.linspace(1,0,460)
    sf.write(name,z,rate)
    return sf.read(name)[0]
def save(name,z):
    sf.write(tmp/'bus.wav',z,rate)
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(tmp/'bus.wav'),'-b:a','112k','assets/'+name+'.mp3'],check=True)
names='Kairo Vesper Rook Nyx Vale Soleil Jett Iris Mace Halo Flint Rue Nova Atlas Echo Cruz'.split()
parts={
 'intro':"Welcome to Cypher! I'm MC Knox.",
 'intro2':"Mic check! MC Knox in the house!",
 'semi1':"Four artists, one crown! Here's our first semifinal.",
 'semi2':"Who takes the last spot in the final?",
 'final':"This is it! The Cypher Cup final!",
 'rules':"Four beats each. Tightest timing wins!",
 'drop':"DJ, drop it!",
 'split':"Two rounds down!",
 'tie':"We're tied at the half!",
 'tight':"One beat could swing this!",
 'press':"Two rounds to close the gap!",
 'perfect':"Perfect timing! Every single beat!",
 'combo':"A flawless streak. No missed beats!",
 'close':"That came down to the wire!",
 'judge':"I've checked the timing. The scores are in!",
 'draw':"Dead even! Let's call that a draw!",
 'again':"Dead even! We're running it back!",
 'qualify':"That's a spot in the final!",
 'crown':"Make some noise for your Cypher Cup champion!",
 'salute':"Give it up for both corners!",
 'rush':"The crowd is on their feet!",
 'late':"Take it a little earlier next time.",
 'early':"Wait for the beat next time.",
 'win':"And the winner is...",
}
for i,name in enumerate(names):
    parts['a'+str(i)]='In amber, '+name+'!'
    parts['b'+str(i)]='In violet, '+name+'!'
    parts['lead'+str(i)]=name+' takes the lead!'
    parts['win'+str(i)]=name+' wins!'
clips={}
mix=np.zeros(600*rate)
pos=3600
for k,txt in parts.items():
    script=txt.replace('Kairo','Cairo').replace('Soleil','So-lay').replace('Nyx','Nicks').replace('MC ','Em Cee ').replace('DJ,','Dee Jay,')
    z=speak(k,script)
    clips[k]=dict(text=txt,at=pos/rate,len=len(z)/rate,mouth=analyze(z))
    for delay,gain in [(0,1),(1531,.092),(2762,.05),(4080,.022)]:
        mix[pos+delay:pos+delay+len(z)]+=z*gain
    pos+=len(z)+6700
    if len(clips)%15==0: print('Host lines',len(clips),flush=True)
save('knox',mix[:pos])
Path('assets/knox.json').write_text(json.dumps(clips,separators=(',',':')))
lines=[
 'I set the pace|you chase the train|You spill your ink|I make it rain|My suit stays sharp|my words cut clean|One step forward|I own the scene',
 'I came with the sun|you brought the shade|Watch that shadow|start to fade|You need a spark|I light the sky|Raise that roof|a little more high',
 'Fast on the runway|clear for flight|You need a map|I ride the lights|Your best verse|just missed the gate|I touched down|you showed up late',
 'You paint by numbers|I mix the dye|You trace the ground|I draw the sky|Catch that flash|you missed the shot|One more frame|is all I got',
 'Stone by stone|I built this place|Carved my name|above the gates|You call that heavy|I call that light|I hold the line|all through the night',
 'My name rings out|like Sunday bells|Your voice cuts out|when the chorus swells|I float on air|you drag your feet|I wear the glow|you take the heat',
 'One little spark|I start the show|You brought the ice|I melt the snow|Your fuse runs short|my flame burns blue|This final bar|goes out to you',
 'Quiet in the room|then I let it fly|No wasted words|no alibi|You talk in circles|I walk straight through|You got a script|I got the truth',
 'I hit the stage|the stars align|You brought a watch|I brought the time|Count down from three|here comes the sound|When I take off|you stay on the ground',
 'World on my back|feet on the floor|You hit your peak|I found one more|No shortcuts here|I climbed the wall|I hold the weight|you drop the ball',
 'Say it again|they call my name|You heard me once|it shook the frame|One little word|can fill the hall|I send it back|from wall to wall',
 'I took the wheel|you missed the turn|Smell that smoke|my tires burn|No brakes tonight|I own this lane|Check that mirror|you lost again'
]
mouths={}
for i,line in enumerate(lines,4):
    z=np.zeros(240000)
    for j,txt in enumerate(line.split('|')):
        voice=[2,1,0,3,2,3,0,1,1,0,3,2][i-4]
        pitch=[.958,1.063,1.064,.947,.92,.98,.944,1.025,.942,.90,1.08,1.068][i-4]
        q=speak(f'v{i}-{j}',txt+'!',voice,pitch)
        at=j*30000+470
        z[at:at+len(q)]+=q
        z[at+558:at+558+len(q)]+=q*.172
    save('verse'+str(i),z)
    mouths[str(i)]=analyze(z)
    print(names[i],flush=True)
Path('assets/solos.json').write_text(json.dumps(mouths,separators=(',',':')))

