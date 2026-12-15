import numpy as np
import soundfile as sf
from pathlib import Path
import json
r=48000
T=19.5
N=int(r*T)
time=np.arange(N)/r
voices=np.zeros((N,2))
foley=sf.read('foley.wav')[0]
groove=sf.read('groove.wav')[0]
rng=np.random.default_rng(390)
fx=np.zeros_like(voices)
speaker={'K':np.zeros(N),'L':np.zeros(N)}
def place(dst,a,t,gain,pan=0):
 i=round(t*r)
 a=a[:len(dst)-i]*gain
 dst[i:i+len(a)]+=a[:,None]*np.sqrt([1-pan,1+pan])
cues=[
 ('K',.32,2.43,'砍价绝招，扭头就走！'),
 ('K',5.38,7.35,'姐，这灯能调色温吗？'),
 ('L',7.45,9.13,'能，暖光，三千块。'),
 ('K',9.19,10.035,'一千五？'),
 ('L',10.08,10.79,'不行！'),
 ('L',11.92,13.225,'哎，帅哥！回来！'),
 ('K',13.39,14.25,'成啦？'),
 ('L',14.49,15.98,'你手机忘拿了！'),
 ('K',17.01,18.31,'那……最低多少？'),
 ('L',18.42,19.42,'三千。')]
def stamp(t):
 v=round(t*1000)
 return f'00:00:{v//1000:02d},{v%1000:03d}'
srt=''
for i,(who,t,end,txt) in enumerate(cues):
 s,sr=sf.read('line%d.wav'%i)
 a,b=np.flatnonzero(abs(s)>.008)[[0,-1]]
 s=s[max(0,a-1650):b+1760]
 f=np.clip((len(s)/sr-.14)/(end-t-.062),.98,1.122)
 if i==5:f=1.049
 if i==4:f=1.102
 u=np.arange(0,len(s)-1,sr*f/r)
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
 place(voices,s,onset,1,pan)
 for j in range(24):
  delay=.026+.163*rng.random()
  place(voices,s,onset+delay,(.022 if i!=5 else .048)*np.exp(-delay*12),rng.uniform(-1,1))
 srt+=f'{i+1}\n{stamp(t)} --> {stamp(end)}\n{txt}\n\n'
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
 lips[w]=vals
Path('lips.json').write_text(json.dumps(lips))
def bell(start,hz,level,duration,pan=0,attack=.008,sweep=0,harm=.16):
 t=np.arange(int(r*duration))/r
 phase=np.pi*2*(hz*t+.5*sweep*t*t)
 a=(np.sin(phase)+harm*np.sin(phase*2.002)+harm*.41*np.sin(phase*3.001))*(1-np.exp(-t/attack))*np.exp(-t*4.85/duration)
 place(fx,a,start,level,pan)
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
music[int(11.99*r):int(12.5*r)]*=1.95
mix=voices+music+foley*1.36+fx
mix*=np.minimum(1,np.maximum(0,(T-time)/.096))[:,None]
mix=.93*np.tanh(mix*1.53)
sf.write('mix.wav',mix,r,subtype='PCM_24')
sf.write('check.wav',mix[::3].mean(axis=1),16000)
