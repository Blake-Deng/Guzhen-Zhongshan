import numpy as np
import soundfile as sf
from pathlib import Path
import json
from timeline import BLACK,FPS,FRAMES,LAST,MUTE,event
r=48000
T=FRAMES/FPS
N=int(r*T)
time=np.arange(N)/r
voices=np.zeros((N,2))
foley=sf.read('foley.wav')[0]
original=sf.read('groove.wav')[0]
def shorten(a,where,amount,width):
 k=round(where*r)
 n=round(amount*r)
 w=round(width*r)
 d=(.5-.5*np.cos(np.linspace(0,np.pi,w)))[:,None]
 return np.concatenate([a[:k],a[k:k+w]*(1-d)+a[k+n:k+n+w]*d,a[k+n+w:]])
def padded(a):
 return np.pad(a,((0,N-len(a)),(0,0)))
# Drop two intervening steps. Retain the footfalls at the threshold,
# on the shop floor and at the reversal, without changing their pitch.
foley=shorten(foley,.91,4/24,.036)
foley=shorten(foley,2.11,26/24,.047)
foley=shorten(foley,15.38,6/24,.032)
foley=padded(foley)
bed=foley[int(7.24*r):int(9.24*r)].copy()
foley[17*r:19*r]+=bed*np.minimum(1,np.arange(2*r)/(.70*r))[:,None]
foley[19*r:]+=bed[r:]*np.linspace(1,0,r)[:,None]
# Remove two beats at the start, then trim the rest before the punchline.
groove=shorten(original,2.265,1.15,.033)
groove=shorten(groove,11.65,.1,.04)
groove=shorten(groove,15.91,.25,.037)
groove=padded(groove)
rng=np.random.default_rng(390)
fx=np.zeros_like(voices)
speaker={'K':np.zeros(N),'L':np.zeros(N)}
def place(dst,a,t,gain,pan=0):
 i=round(t*r)
 a=a[:len(dst)-i]*gain
 dst[i:i+len(a)]+=a[:,None]*np.sqrt([1-pan,1+pan])
cues=[
 ('K',0.28,2.29,'讲价绝招，转身就走！'),
 ('K',3.98,6.12,'靓姐，呢盏有冇暖光㗎？'),
 ('L',6.21,7.88,'有呀，三千蚊。'),
 ('K',7.94,8.785,'千五蚊？'),
 ('L',8.83,9.49,'唔得！'),
 ('L',10.56,11.97,'靓仔，返嚟呀！'),
 ('K',12.14,12.98,'肯卖喇？'),
 ('L',13.24,14.75,'你漏咗部手机呀！'),
 ('K',15.485,16.805,'咁……最平几多？'),
 ('L',16.92,17.754,'三千。'),
 ('K',LAST,MUTE/FPS,'黐黐哋㗎，你真系……')]
def stamp(t):
 v=round(t*1000)
 return f'00:00:{v//1000:02d},{v%1000:03d}'
srt=''
for i,(who,t,end,txt) in enumerate(cues):
 s,sr=sf.read('line%d.wav'%i)
 a,b=np.flatnonzero(abs(s)>.008)[[0,-1]]
 s=s[max(0,a-1650):b+1760]
 u=np.arange(0,len(s)-1,sr/r)
 s=np.interp(u,np.arange(len(s)),s)
 s-=s.mean()
 # Gentle low-end rolloff, speech compression and a slight presence lift.
 k=np.fft.rfftfreq(len(s),1/r)
 s=np.fft.irfft(np.fft.rfft(s)*(1-np.exp(-(k/89)**3))*(1+.145*np.exp(-((k-2900)/1150)**2)),n=len(s))
 s*=.148/np.sqrt(np.mean(s**2))
 s=.69*np.tanh(s/.65)
 onset=t-.063
 print(i,round(onset+.068,3),round(onset+(len(s)/r)-.064,3),txt)
 t0=round(onset*r)
 speaker[who][t0:t0+len(s)]+=s
 pan=(.18 if who=='L' else -.12) if i!=0 else 0.
 if i in [8,9]:pan=[-.12,.31][i-8]
 if i==10:
  pan=-.035
  s*=.94
 place(voices,s,onset,1,pan)
 for j in range(24):
  delay=.026+.163*rng.random()
  place(voices,s,onset+delay,(.022 if i!=5 else .048)*np.exp(-delay*12),rng.uniform(-1,1))
 srt+=f'{i+1}\n{stamp(t)} --> {stamp(end)}\n{txt}\n\n'
srt+='12\n'+stamp(MUTE/FPS)+' --> '+stamp(BLACK/FPS)+'\n［消音］\n'
Path('dialogue.srt').write_text(srt)
Path('dialogue.json').write_text(json.dumps(cues,ensure_ascii=False))
lips={}
for w,s in speaker.items():
 vals=[]
 for i in range(int(48*T)):
  pos=i*1000+1100
  a=s[max(0,pos-1040):pos+930]
  val=(np.mean(a*a)**.5/.197)**.86 if len(a) else 0
  vals.append(round(np.clip((val-.054)*1.09,0,1),3))
 if w=='K':
  for i in range(MUTE*2-1,2*BLACK):
   # The unvoiced outburst has two stressed vowels with a closure between them.
   z=i-2*MUTE
   vals[i]=round(float(np.interp(z,[-1,0,2,4,7,9,10,12,14,17,19,20,22,25],[0,.12,.76,1,.84,.28,.04,.16,.79,1,.91,.73,.6,.49])),3)
 lips[w]=vals
Path('lips.json').write_text(json.dumps(lips))
def bell(start,hz,level,duration,pan=0,attack=.008,sweep=0,harm=.16):
 t=np.arange(int(r*duration))/r
 phase=np.pi*2*(hz*t+.5*sweep*t*t)
 a=(np.sin(phase)+harm*np.sin(phase*2.002)+harm*.41*np.sin(phase*3.001))*(1-np.exp(-t/attack))*np.exp(-t*4.85/duration)
 place(fx,a,event(start),level,pan)
# Entrance, colour switch, bargain cursor, false success and a phone call.
for t,hz,g in [(2.3,987,.052),(2.48,740,.045),(4.87,1174,.035),(4.99,1480,.036)]:
 bell(t,hz,g,.74,-.23)
bell(7.729,1790,.076,.072,-.06,.0005,-14200)
bell(7.757,866,.029,.25,-.06,.002,270)
bell(9.24,553,.053,.21,.11,.001,720)
bell(10.16,164,.059,.28,.2,.004,-290)
for i,hz in enumerate([554,740,1109]):bell(13.035+i*.084,hz,.067,.45,-.23,.003)
for j in range(2):
 s=15.45+j*.617
 for n,hz in enumerate([1318,988,1109]):bell(s+n*.115,hz,.087,.33,-.07,.006)
 for n in [0,1]:
  bell(s+n*.145,151,.083,.22,0,.012,-80,.51)
for n,hz in enumerate([293,207,146]):
 bell(18.68+n*.121,hz,.097,.56,0,.006,-72,.47)
duck=np.ones(N)
for _,a,b,_ in cues:
 duck=np.minimum(duck,np.interp(time,[a-.17,a-.025,b+.01,b+.23],[1,.60,.60,1]))
music=groove*duck[:,None]*.273
music[round(event(11.99)*r):round(event(12.5)*r)]*=1.95
# A quiet bass pickup under the grumble. Cut it with the voice.
start=round(17.755*r)
part=original[:round(1.68*r)].copy()
k=np.fft.rfftfreq(len(part),1/r)
part=np.fft.irfft(np.fft.rfft(part,axis=0)*(1/(1+(k/1750)**3))[:,None],axis=0)
part*=np.interp(np.arange(len(part))/r,[0,.04,.8,1.52],[.089,.086,.108,.157])[:,None]
music[start:start+len(part)]+=part
mix=voices+music+foley*1.36+fx
# A clean, 5 ms release to digital silence. No uncensored dialogue audio exists.
mix*=np.clip((MUTE/FPS-time)/.005,0,1)[:,None]
mix=.93*np.tanh(mix*1.53)
sf.write('mix.wav',mix,r,subtype='PCM_24')
